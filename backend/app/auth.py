import hashlib
import hmac
import secrets
import time
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from typing import Any
import httpx
from fastapi import Depends, Header
from jose import JWTError, jwt

from .config import get_settings
from .models import User

ROLE_PERMISSIONS: dict[str, list[str]] = {
    "customer": [],
    "barista": [
        "get:drinks-detail",
        "get:orders",
        "patch:orders",
    ],
    "manager": [
        "get:drinks-detail",
        "post:drinks",
        "patch:drinks",
        "delete:drinks",
        "get:orders",
        "patch:orders",
        "get:analytics",
    ],
}

PBKDF2_ITERATIONS = 120_000


class AuthError(Exception):
    def __init__(self, code: str, description: str, status_code: int):
        super().__init__(description)
        self.code = code
        self.description = description
        self.status_code = status_code


@dataclass
class Principal:
    user_id: int | None
    email: str
    full_name: str
    role: str
    permissions: list[str]
    auth_provider: str  # "local_jwt" | "auth0"


class JWKSCache:
    def __init__(self) -> None:
        self._keys: dict[str, Any] | None = None
        self._fetched_at: float = 0.0

    def clear(self) -> None:
        self._keys = None
        self._fetched_at = 0.0

    def get_jwks(self, domain: str, ttl_seconds: int) -> dict[str, Any]:
        now = time.monotonic()
        if self._keys is not None and (now - self._fetched_at) < ttl_seconds:
            return self._keys

        jwks_url = f"https://{domain}/.well-known/jwks.json"
        try:
            response = httpx.get(jwks_url, timeout=5.0)
            response.raise_for_status()
            data = response.json()
        except Exception as exc:
            raise AuthError(
                "jwks_unavailable",
                f"Unable to retrieve signing keys from Auth0: {exc}",
                503,
            ) from exc

        self._keys = data
        self._fetched_at = now
        return data


jwks_cache = JWKSCache()


def hash_password(password: str) -> str:
    salt = secrets.token_hex(16)
    derived = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        bytes.fromhex(salt),
        PBKDF2_ITERATIONS,
    )
    return f"pbkdf2_sha256${PBKDF2_ITERATIONS}${salt}${derived.hex()}"


def verify_password(password: str, stored_hash: str) -> bool:
    try:
        scheme, iterations_str, salt_hex, expected_hex = stored_hash.split("$", 3)
        if scheme != "pbkdf2_sha256":
            return False
        derived = hashlib.pbkdf2_hmac(
            "sha256",
            password.encode("utf-8"),
            bytes.fromhex(salt_hex),
            int(iterations_str),
        )
        return hmac.compare_digest(derived.hex(), expected_hex)
    except Exception:
        return False


def create_access_token(user: User) -> str:
    settings = get_settings()
    now = datetime.now(timezone.utc)
    expires = now + timedelta(minutes=settings.jwt_expire_minutes)
    permissions = ROLE_PERMISSIONS.get(user.role, [])
    payload = {
        "sub": f"user|{user.id}",
        "uid": user.id,
        "email": user.email,
        "name": user.full_name,
        "role": user.role,
        "permissions": permissions,
        "iss": "roastcraft-api",
        "iat": int(now.timestamp()),
        "exp": int(expires.timestamp()),
    }
    return jwt.encode(payload, settings.jwt_secret_key, algorithm=settings.jwt_algorithm)


def extract_bearer_token(authorization: str | None) -> str:
    if not authorization:
        raise AuthError(
            "authorization_header_missing",
            "Authorization header is required.",
            401,
        )

    parts = authorization.strip().split()
    if parts[0].lower() != "bearer":
        raise AuthError(
            "invalid_header",
            'Authorization header must start with "Bearer".',
            401,
        )
    if len(parts) == 1:
        raise AuthError("invalid_header", "Token missing in Authorization header.", 401)
    if len(parts) > 2:
        raise AuthError("invalid_header", "Authorization header must contain a single Bearer token.", 401)
    return parts[1]


def verify_decode_auth0_jwt(token: str) -> dict[str, Any]:
    settings = get_settings()
    if not settings.auth0_domain:
        raise AuthError("auth0_not_configured", "Auth0 is not configured on the server.", 401)

    try:
        unverified_header = jwt.get_unverified_header(token)
    except JWTError as exc:
        raise AuthError("invalid_header", "Malformed authentication token header.", 401) from exc

    kid = unverified_header.get("kid")
    if not kid:
        raise AuthError("invalid_header", "Auth0 token missing key identifier (kid).", 401)

    jwks = jwks_cache.get_jwks(settings.auth0_domain, settings.jwks_cache_ttl_seconds)
    rsa_key: dict[str, Any] = {}
    for key in jwks.get("keys", []):
        if key.get("kid") == kid:
            rsa_key = {
                "kty": key["kty"],
                "kid": key["kid"],
                "use": key["use"],
                "n": key["n"],
                "e": key["e"],
            }
            break

    if not rsa_key:
        raise AuthError("invalid_header", "Unable to find matching Auth0 signing key.", 401)

    try:
        return jwt.decode(
            token,
            rsa_key,
            algorithms=settings.auth0_algorithms_list,
            audience=settings.auth0_audience,
            issuer=f"https://{settings.auth0_domain}/",
        )
    except jwt.ExpiredSignatureError as exc:
        raise AuthError("token_expired", "Authentication token has expired.", 401) from exc
    except jwt.JWTClaimsError as exc:
        raise AuthError("invalid_claims", "Incorrect Auth0 token claims.", 401) from exc
    except JWTError as exc:
        raise AuthError("invalid_token", "Unable to verify Auth0 token.", 401) from exc


def verify_decode_local_jwt(token: str) -> dict[str, Any]:
    settings = get_settings()
    try:
        return jwt.decode(
            token,
            settings.jwt_secret_key,
            algorithms=[settings.jwt_algorithm],
            issuer="roastcraft-api",
        )
    except jwt.ExpiredSignatureError as exc:
        raise AuthError("token_expired", "Your session has expired. Please sign in again.", 401) from exc
    except JWTError as exc:
        raise AuthError("invalid_token", "Invalid authentication token.", 401) from exc


def _infer_role_from_permissions(permissions: list[str]) -> str:
    perm_set = set(permissions)
    if "post:drinks" in perm_set or "delete:drinks" in perm_set or "get:analytics" in perm_set:
        return "manager"
    if "get:drinks-detail" in perm_set or "get:orders" in perm_set:
        return "barista"
    return "customer"


def get_current_principal(
    authorization: str | None = Header(default=None),
) -> Principal:
    token = extract_bearer_token(authorization)
    try:
        header = jwt.get_unverified_header(token)
    except JWTError as exc:
        raise AuthError("invalid_header", "Unable to parse JWT header.", 401) from exc

    alg = header.get("alg", "")
    if alg == "RS256":
        payload = verify_decode_auth0_jwt(token)
        permissions = payload.get("permissions")
        if not isinstance(permissions, list):
            raise AuthError(
                "invalid_claims",
                "Permissions claim missing from Auth0 token. Enable RBAC in Auth0 API settings.",
                403,
            )
        return Principal(
            user_id=None,
            email=payload.get("email", payload.get("sub", "staff@roastcraft.co")),
            full_name=payload.get("name", "Auth0 Staff"),
            role=_infer_role_from_permissions(permissions),
            permissions=permissions,
            auth_provider="auth0",
        )

    payload = verify_decode_local_jwt(token)
    permissions = payload.get("permissions", [])
    role = payload.get("role") or _infer_role_from_permissions(permissions)
    return Principal(
        user_id=payload.get("uid"),
        email=payload.get("email", ""),
        full_name=payload.get("name", "RoastCraft Member"),
        role=role,
        permissions=permissions,
        auth_provider="local_jwt",
    )


def require_permission(permission: str):
    def _dependency(principal: Principal = Depends(get_current_principal)) -> Principal:
        if permission not in principal.permissions:
            raise AuthError(
                "forbidden",
                f"Your account role ('{principal.role}') lacks required permission '{permission}'.",
                403,
            )
        return principal

    return _dependency
