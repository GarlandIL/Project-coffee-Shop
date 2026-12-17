import secrets
from collections import Counter
from contextlib import asynccontextmanager
from fastapi import Depends, FastAPI, HTTPException, Query, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import desc, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from .auth import (
    ROLE_PERMISSIONS,
    AuthError,
    Principal,
    create_access_token,
    get_current_principal,
    hash_password,
    require_permission,
    verify_password,
)
from .config import get_settings
from .database import Base, SessionLocal, engine, get_db
from .models import Drink, Order, User
from .schemas import (
    EXTRA_SHOT_CENTS,
    MILK_SURCHARGE_CENTS,
    SIZE_SURCHARGE_CENTS,
    VALID_STATUS_TRANSITIONS,
    AnalyticsOut,
    DrinkCategory,
    DrinkCreate,
    DrinkDetailOut,
    DrinkShortOut,
    DrinkTemperature,
    DrinkUpdate,
    FlavorProfile,
    HealthOut,
    LoginRequest,
    OrderCreate,
    OrderOut,
    OrderPublicTrackOut,
    OrderStatus,
    OrderStatusUpdate,
    RegisterRequest,
    TokenResponse,
    TopDrinkMetric,
    UserProfileOut,
)
from .seed import seed_initial_data


@asynccontextmanager
async def lifespan(_app: FastAPI):
    Base.metadata.create_all(bind=engine)
    with SessionLocal() as db:
        seed_initial_data(db)
    yield


settings = get_settings()

app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description=(
        "RoastCraft specialty coffee storefront, recipe studio, and live barista order queue API "
        "secured with JWT RBAC and optional Auth0 RS256 SSO."
    ),
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)


@app.exception_handler(AuthError)
async def auth_error_handler(_request: Request, exc: AuthError) -> JSONResponse:
    return JSONResponse(
        status_code=exc.status_code,
        content={
            "success": False,
            "error": exc.status_code,
            "code": exc.code,
            "message": exc.description,
        },
    )


def _serialize_short_drink(drink: Drink) -> DrinkShortOut:
    return DrinkShortOut(
        id=drink.id,
        title=drink.title,
        description=drink.description,
        tasting_notes=drink.tasting_notes,
        origin=drink.origin,
        image_url=drink.image_url,
        category=drink.category,
        temperature=drink.temperature,
        price_cents=drink.price_cents,
        recipe=drink.short_recipe(),
        flavor_profile=FlavorProfile(**drink.flavor_profile),
        is_featured=drink.is_featured,
        created_at=drink.created_at,
        updated_at=drink.updated_at,
    )


def _apply_drink_filters(
    stmt,
    search: str | None,
    category: DrinkCategory | None,
    temperature: DrinkTemperature | None,
):
    if category:
        stmt = stmt.where(Drink.category == category)
    if temperature and temperature != "both":
        stmt = stmt.where(Drink.temperature.in_([temperature, "both"]))
    if search:
        pattern = f"%{search.strip()}%"
        stmt = stmt.where(
            Drink.title.ilike(pattern)
            | Drink.description.ilike(pattern)
            | Drink.tasting_notes.ilike(pattern)
            | Drink.origin.ilike(pattern)
        )
    return stmt


def _generate_order_code() -> str:
    return f"RC-{secrets.randbelow(8999) + 1000}"


@app.get("/api/health", response_model=HealthOut, tags=["System"])
def health_check() -> HealthOut:
    cfg = get_settings()
    return HealthOut(
        status="ok",
        version=cfg.app_version,
        auth0_configured=bool(cfg.auth0_domain),
    )


@app.post("/api/auth/login", response_model=TokenResponse, tags=["Auth"])
def login(payload: LoginRequest, db: Session = Depends(get_db)) -> TokenResponse:
    user = db.scalar(select(User).where(User.email == payload.email))
    if user is None or not verify_password(payload.password, user.password_hash):
        raise AuthError("invalid_credentials", "Invalid email or password.", 401)

    token = create_access_token(user)
    return TokenResponse(
        access_token=token,
        user=UserProfileOut(
            id=user.id,
            email=user.email,
            full_name=user.full_name,
            role=user.role,  # type: ignore[arg-type]
            permissions=ROLE_PERMISSIONS.get(user.role, []),
            auth_provider="local_jwt",
        ),
    )


@app.post(
    "/api/auth/register",
    response_model=TokenResponse,
    status_code=status.HTTP_201_CREATED,
    tags=["Auth"],
)
def register(payload: RegisterRequest, db: Session = Depends(get_db)) -> TokenResponse:
    existing = db.scalar(select(User.id).where(User.email == payload.email))
    if existing is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    user = User(
        email=payload.email,
        full_name=payload.full_name,
        password_hash=hash_password(payload.password),
        role="customer",
    )
    db.add(user)
    db.commit()
    db.refresh(user)

    token = create_access_token(user)
    return TokenResponse(
        access_token=token,
        user=UserProfileOut(
            id=user.id,
            email=user.email,
            full_name=user.full_name,
            role="customer",
            permissions=[],
            auth_provider="local_jwt",
        ),
    )


@app.get("/api/auth/me", response_model=UserProfileOut, tags=["Auth"])
def get_me(principal: Principal = Depends(get_current_principal)) -> UserProfileOut:
    return UserProfileOut(
        id=principal.user_id,
        email=principal.email,
        full_name=principal.full_name,
        role=principal.role,  # type: ignore[arg-type]
        permissions=principal.permissions,
        auth_provider=principal.auth_provider,  # type: ignore[arg-type]
    )


@app.get("/api/drinks", response_model=list[DrinkShortOut], tags=["Drinks"])
def list_public_drinks(
    search: str | None = Query(default=None, max_length=80),
    category: DrinkCategory | None = Query(default=None),
    temperature: DrinkTemperature | None = Query(default=None),
    db: Session = Depends(get_db),
) -> list[DrinkShortOut]:
    stmt = select(Drink).order_by(desc(Drink.is_featured), Drink.id.asc())
    stmt = _apply_drink_filters(stmt, search, category, temperature)
    drinks = db.scalars(stmt).all()
    return [_serialize_short_drink(drink) for drink in drinks]


@app.get("/api/drinks/detail", response_model=list[DrinkDetailOut], tags=["Drinks"])
def list_detailed_drinks(
    search: str | None = Query(default=None, max_length=80),
    category: DrinkCategory | None = Query(default=None),
    temperature: DrinkTemperature | None = Query(default=None),
    _principal: Principal = Depends(require_permission("get:drinks-detail")),
    db: Session = Depends(get_db),
) -> list[DrinkDetailOut]:
    stmt = select(Drink).order_by(desc(Drink.is_featured), Drink.id.asc())
    stmt = _apply_drink_filters(stmt, search, category, temperature)
    drinks = db.scalars(stmt).all()
    return [DrinkDetailOut.model_validate(drink) for drink in drinks]


@app.post(
    "/api/drinks",
    response_model=DrinkDetailOut,
    status_code=status.HTTP_201_CREATED,
    tags=["Drinks"],
)
def create_drink(
    payload: DrinkCreate,
    _principal: Principal = Depends(require_permission("post:drinks")),
    db: Session = Depends(get_db),
) -> DrinkDetailOut:
    drink = Drink(
        title=payload.title,
        description=payload.description,
        tasting_notes=payload.tasting_notes,
        origin=payload.origin,
        image_url=payload.image_url,
        category=payload.category,
        temperature=payload.temperature,
        price_cents=payload.price_cents,
        recipe=[item.model_dump() for item in payload.recipe],
        flavor_profile=payload.flavor_profile.model_dump(),
        is_featured=payload.is_featured,
    )
    db.add(drink)
    try:
        db.commit()
        db.refresh(drink)
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"A drink titled '{payload.title}' already exists.",
        ) from exc

    return DrinkDetailOut.model_validate(drink)


@app.patch("/api/drinks/{drink_id}", response_model=DrinkDetailOut, tags=["Drinks"])
def update_drink(
    drink_id: int,
    payload: DrinkUpdate,
    _principal: Principal = Depends(require_permission("patch:drinks")),
    db: Session = Depends(get_db),
) -> DrinkDetailOut:
    drink = db.get(Drink, drink_id)
    if drink is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Drink not found.")

    update_data = payload.model_dump(exclude_unset=True)
    if "recipe" in update_data and payload.recipe is not None:
        update_data["recipe"] = [item.model_dump() for item in payload.recipe]
    if "flavor_profile" in update_data and payload.flavor_profile is not None:
        update_data["flavor_profile"] = payload.flavor_profile.model_dump()

    for field, value in update_data.items():
        setattr(drink, field, value)

    try:
        db.commit()
        db.refresh(drink)
    except IntegrityError as exc:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Another drink already uses that title.",
        ) from exc

    return DrinkDetailOut.model_validate(drink)


@app.delete("/api/drinks/{drink_id}", tags=["Drinks"])
def delete_drink(
    drink_id: int,
    _principal: Principal = Depends(require_permission("delete:drinks")),
    db: Session = Depends(get_db),
) -> dict[str, int | bool]:
    drink = db.get(Drink, drink_id)
    if drink is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Drink not found.")

    db.delete(drink)
    db.commit()
    return {"success": True, "deleted_id": drink_id}


@app.post(
    "/api/orders",
    response_model=OrderPublicTrackOut,
    status_code=status.HTTP_201_CREATED,
    tags=["Orders"],
)
def create_order(payload: OrderCreate, db: Session = Depends(get_db)) -> OrderPublicTrackOut:
    drink = db.get(Drink, payload.drink_id)
    if drink is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Selected drink not found.")

    if drink.temperature != "both" and payload.temperature != drink.temperature:
        raise HTTPException(
            status_code=422,
            detail=f"'{drink.title}' is only served {drink.temperature}.",
        )

    extra_shots = max(0, payload.espresso_shots - 2)
    unit_cents = (
        drink.price_cents
        + SIZE_SURCHARGE_CENTS[payload.size]
        + MILK_SURCHARGE_CENTS[payload.milk]
        + extra_shots * EXTRA_SHOT_CENTS
    )
    total_cents = unit_cents * payload.quantity

    code = _generate_order_code()
    while db.scalar(select(Order.id).where(Order.order_code == code)) is not None:
        code = _generate_order_code()

    order = Order(
        order_code=code,
        customer_name=payload.customer_name,
        drink_id=drink.id,
        drink_title=drink.title,
        size=payload.size,
        temperature=payload.temperature,
        milk=payload.milk,
        espresso_shots=payload.espresso_shots,
        quantity=payload.quantity,
        custom_recipe=drink.recipe,
        notes=payload.notes.strip(),
        total_cents=total_cents,
        status="pending",
    )
    db.add(order)
    db.commit()
    db.refresh(order)
    return OrderPublicTrackOut.model_validate(order)


@app.get("/api/orders/track/{order_code}", response_model=OrderPublicTrackOut, tags=["Orders"])
def track_order_by_code(order_code: str, db: Session = Depends(get_db)) -> OrderPublicTrackOut:
    order = db.scalar(select(Order).where(Order.order_code == order_code.strip().upper()))
    if order is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order ticket not found.")
    return OrderPublicTrackOut.model_validate(order)


@app.get("/api/orders", response_model=list[OrderOut], tags=["Orders"])
def list_orders(
    status_filter: OrderStatus | None = Query(default=None, alias="status"),
    _principal: Principal = Depends(require_permission("get:orders")),
    db: Session = Depends(get_db),
) -> list[OrderOut]:
    stmt = select(Order).order_by(desc(Order.created_at), desc(Order.id))
    if status_filter:
        stmt = stmt.where(Order.status == status_filter)
    orders = db.scalars(stmt).all()
    return [OrderOut.model_validate(order) for order in orders]


@app.patch("/api/orders/{order_id}/status", response_model=OrderOut, tags=["Orders"])
def update_order_status(
    order_id: int,
    payload: OrderStatusUpdate,
    _principal: Principal = Depends(require_permission("patch:orders")),
    db: Session = Depends(get_db),
) -> OrderOut:
    order = db.get(Order, order_id)
    if order is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Order not found.")

    if payload.status == order.status:
        return OrderOut.model_validate(order)

    allowed_next = VALID_STATUS_TRANSITIONS.get(order.status, set())
    if payload.status not in allowed_next:
        raise HTTPException(
            status_code=422,
            detail=f"Cannot transition order from '{order.status}' to '{payload.status}'.",
        )

    order.status = payload.status
    db.commit()
    db.refresh(order)
    return OrderOut.model_validate(order)


@app.get("/api/analytics", response_model=AnalyticsOut, tags=["Analytics"])
def get_analytics(
    _principal: Principal = Depends(require_permission("get:analytics")),
    db: Session = Depends(get_db),
) -> AnalyticsOut:
    drinks = db.scalars(select(Drink)).all()
    orders = db.scalars(select(Order)).all()

    non_cancelled = [o for o in orders if o.status != "cancelled"]
    total_revenue_cents = sum(o.total_cents for o in non_cancelled)
    avg_order_cents = round(total_revenue_cents / len(non_cancelled)) if non_cancelled else 0

    status_counts: dict[str, int] = {
        "pending": 0,
        "preparing": 0,
        "ready": 0,
        "completed": 0,
        "cancelled": 0,
    }
    for order in orders:
        status_counts[order.status] = status_counts.get(order.status, 0) + 1

    active_orders = status_counts["pending"] + status_counts["preparing"] + status_counts["ready"]

    drink_order_counts: Counter[str] = Counter()
    drink_revenues: Counter[str] = Counter()
    for order in non_cancelled:
        drink_order_counts[order.drink_title] += order.quantity
        drink_revenues[order.drink_title] += order.total_cents

    top_drinks = [
        TopDrinkMetric(
            drink_title=title,
            order_count=count,
            revenue_cents=drink_revenues[title],
        )
        for title, count in drink_order_counts.most_common(6)
    ]

    return AnalyticsOut(
        total_drinks=len(drinks),
        total_orders=len(orders),
        active_orders=active_orders,
        completed_orders=status_counts["completed"],
        total_revenue_cents=total_revenue_cents,
        average_order_cents=avg_order_cents,
        status_breakdown=status_counts,
        top_drinks=top_drinks,
    )
