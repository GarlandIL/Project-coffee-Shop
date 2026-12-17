from unittest.mock import patch

from app import auth as auth_module


def _login(client, email: str, password: str) -> str:
    res = client.post("/api/auth/login", json={"email": email, "password": password})
    assert res.status_code == 200
    return res.json()["access_token"]


def test_health_endpoint(client):
    res = client.get("/api/health")
    assert res.status_code == 200
    assert res.json()["status"] == "ok"


def test_real_login_register_and_me(client):
    bad = client.post(
        "/api/auth/login",
        json={"email": "barista@roastcraft.co", "password": "wrong-password"},
    )
    assert bad.status_code == 401

    token = _login(client, "manager@roastcraft.co", "RoastManager!2026")
    me = client.get("/api/auth/me", headers={"Authorization": f"Bearer {token}"})
    assert me.status_code == 200
    assert me.json()["role"] == "manager"
    assert "post:drinks" in me.json()["permissions"]

    reg = client.post(
        "/api/auth/register",
        json={
            "full_name": "Taylor Reid",
            "email": "taylor@example.com",
            "password": "StrongPassword!1",
        },
    )
    assert reg.status_code == 201
    assert reg.json()["user"]["role"] == "customer"

    dup = client.post(
        "/api/auth/register",
        json={
            "full_name": "Taylor Reid",
            "email": "taylor@example.com",
            "password": "StrongPassword!1",
        },
    )
    assert dup.status_code == 409


def test_public_drinks_hides_ingredient_names_and_supports_filtering(client):
    res = client.get("/api/drinks")
    assert res.status_code == 200
    drinks = res.json()
    assert len(drinks) == 8
    assert "name" not in drinks[0]["recipe"][0]
    assert "origin" in drinks[0]
    assert "flavor_profile" in drinks[0]

    filtered = client.get("/api/drinks", params={"category": "tea", "temperature": "iced"})
    assert filtered.status_code == 200
    assert [d["title"] for d in filtered.json()] == ["Matcha Oat Cloud", "Spiced Cardamom Chai"]

    searched = client.get("/api/drinks", params={"search": "kyoto"})
    assert searched.status_code == 200
    assert [d["title"] for d in searched.json()] == ["Matcha Oat Cloud"]


def test_rbac_enforcement_with_real_jwts(client):
    guest_token = _login(client, "guest@roastcraft.co", "RoastGuest!2026")
    barista_token = _login(client, "barista@roastcraft.co", "RoastBarista!2026")
    manager_token = _login(client, "manager@roastcraft.co", "RoastManager!2026")

    assert client.get("/api/drinks/detail").status_code == 401
    assert client.get("/api/orders").status_code == 401
    assert client.get("/api/analytics").status_code == 401

    assert (
        client.get("/api/drinks/detail", headers={"Authorization": f"Bearer {guest_token}"}).status_code
        == 403
    )
    assert (
        client.get("/api/orders", headers={"Authorization": f"Bearer {guest_token}"}).status_code
        == 403
    )

    barista_detail = client.get(
        "/api/drinks/detail", headers={"Authorization": f"Bearer {barista_token}"}
    )
    assert barista_detail.status_code == 200
    assert "name" in barista_detail.json()[0]["recipe"][0]
    assert (
        client.get("/api/analytics", headers={"Authorization": f"Bearer {barista_token}"}).status_code
        == 403
    )

    payload = {
        "title": "Maple Pecan Cortado",
        "description": "Vermont maple syrup and toasted pecan espresso.",
        "tasting_notes": "Maple · Pecan · Velvety",
        "origin": "Tarrazu, Costa Rica",
        "image_url": "/images/cortado.jpg",
        "category": "specialty",
        "temperature": "hot",
        "price_cents": 620,
        "is_featured": True,
        "flavor_profile": {"roast": 4, "sweetness": 3, "body": 4, "acidity": 2},
        "recipe": [
            {"name": "Vermont Maple", "color": "#B5651D", "parts": 0.5},
            {"name": "Double Espresso", "color": "#4A2C2A", "parts": 2},
            {"name": "Oat Microfoam", "color": "#F5EAD8", "parts": 1.5},
        ],
    }

    assert (
        client.post(
            "/api/drinks",
            json=payload,
            headers={"Authorization": f"Bearer {barista_token}"},
        ).status_code
        == 403
    )

    created = client.post(
        "/api/drinks",
        json=payload,
        headers={"Authorization": f"Bearer {manager_token}"},
    )
    assert created.status_code == 201
    drink_id = created.json()["id"]

    assert (
        client.post(
            "/api/drinks",
            json=payload,
            headers={"Authorization": f"Bearer {manager_token}"},
        ).status_code
        == 409
    )

    updated = client.patch(
        f"/api/drinks/{drink_id}",
        json={"price_cents": 650},
        headers={"Authorization": f"Bearer {manager_token}"},
    )
    assert updated.status_code == 200
    assert updated.json()["price_cents"] == 650

    deleted = client.delete(
        f"/api/drinks/{drink_id}",
        headers={"Authorization": f"Bearer {manager_token}"},
    )
    assert deleted.status_code == 200
    assert deleted.json()["deleted_id"] == drink_id

    analytics = client.get(
        "/api/analytics", headers={"Authorization": f"Bearer {manager_token}"}
    )
    assert analytics.status_code == 200
    assert analytics.json()["total_drinks"] == 8


def test_order_checkout_public_tracking_and_barista_kds(client):
    drinks = client.get("/api/drinks").json()
    cortado = next(d for d in drinks if d["title"] == "Velvet Cortado")

    bad_temp = client.post(
        "/api/orders",
        json={
            "customer_name": "Alex",
            "drink_id": cortado["id"],
            "size": "medium",
            "temperature": "iced",
            "milk": "oat",
            "espresso_shots": 2,
            "quantity": 1,
        },
    )
    assert bad_temp.status_code == 422

    created = client.post(
        "/api/orders",
        json={
            "customer_name": "Alex",
            "drink_id": cortado["id"],
            "size": "large",
            "temperature": "hot",
            "milk": "oat",
            "espresso_shots": 3,
            "quantity": 2,
            "notes": "Extra hot",
        },
    )
    assert created.status_code == 201
    order = created.json()
    expected_total = (cortado["price_cents"] + 150 + 80 + 100) * 2
    assert order["total_cents"] == expected_total
    assert order["order_code"].startswith("RC-")

    tracked = client.get(f"/api/orders/track/{order['order_code']}")
    assert tracked.status_code == 200
    assert tracked.json()["status"] == "pending"

    barista_token = _login(client, "barista@roastcraft.co", "RoastBarista!2026")
    headers = {"Authorization": f"Bearer {barista_token}"}

    assert (
        client.patch(
            f"/api/orders/{order['id']}/status",
            json={"status": "completed"},
            headers=headers,
        ).status_code
        == 422
    )

    for next_status in ("preparing", "ready", "completed"):
        step = client.patch(
            f"/api/orders/{order['id']}/status",
            json={"status": next_status},
            headers=headers,
        )
        assert step.status_code == 200
        assert step.json()["status"] == next_status


def test_auth0_rs256_path_supported(client):
    mock_payload = {
        "sub": "auth0|staff1",
        "email": "sso@roastcraft.co",
        "name": "SSO Barista",
        "permissions": ["get:drinks-detail", "get:orders"],
    }
    with (
        patch.object(auth_module.jwt, "get_unverified_header", return_value={"alg": "RS256", "kid": "k1"}),
        patch.object(auth_module, "verify_decode_auth0_jwt", return_value=mock_payload),
    ):
        me = client.get("/api/auth/me", headers={"Authorization": "Bearer fake.rs256.jwt"})
        assert me.status_code == 200
        assert me.json()["auth_provider"] == "auth0"
        assert me.json()["role"] == "barista"
