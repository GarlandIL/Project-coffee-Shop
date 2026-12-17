import re
from datetime import datetime
from typing import Literal
from pydantic import BaseModel, ConfigDict, Field, field_validator

DrinkCategory = Literal["espresso", "milk", "tea", "cold", "specialty"]
DrinkTemperature = Literal["hot", "iced", "both"]
OrderSize = Literal["small", "medium", "large"]
OrderTemperature = Literal["hot", "iced"]
OrderMilk = Literal["whole", "oat", "almond", "none"]
OrderStatus = Literal["pending", "preparing", "ready", "completed", "cancelled"]
UserRole = Literal["customer", "barista", "manager"]

COLOR_PATTERN = re.compile(r"^(#[0-9a-fA-F]{3,8}|[a-zA-Z]{3,24})$")
EMAIL_PATTERN = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")

SIZE_SURCHARGE_CENTS: dict[str, int] = {
    "small": 0,
    "medium": 75,
    "large": 150,
}

MILK_SURCHARGE_CENTS: dict[str, int] = {
    "whole": 0,
    "none": 0,
    "oat": 80,
    "almond": 80,
}

EXTRA_SHOT_CENTS = 100  # per shot above 2

VALID_STATUS_TRANSITIONS: dict[str, set[str]] = {
    "pending": {"preparing", "cancelled"},
    "preparing": {"ready", "cancelled"},
    "ready": {"completed"},
    "completed": set(),
    "cancelled": set(),
}


class FlavorProfile(BaseModel):
    roast: int = Field(default=3, ge=1, le=5)
    sweetness: int = Field(default=3, ge=1, le=5)
    body: int = Field(default=3, ge=1, le=5)
    acidity: int = Field(default=2, ge=1, le=5)


class Ingredient(BaseModel):
    name: str = Field(..., min_length=1, max_length=60)
    color: str = Field(..., min_length=3, max_length=24)
    parts: float = Field(..., gt=0, le=10)

    @field_validator("name")
    @classmethod
    def strip_name(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Ingredient name cannot be blank.")
        return cleaned

    @field_validator("color")
    @classmethod
    def validate_color(cls, v: str) -> str:
        cleaned = v.strip()
        if not COLOR_PATTERN.match(cleaned):
            raise ValueError("Color must be a hex code (e.g. #6F4E37) or CSS color name.")
        return cleaned


class ShortIngredient(BaseModel):
    color: str
    parts: float


class DrinkCreate(BaseModel):
    title: str = Field(..., min_length=2, max_length=120)
    description: str = Field(default="", max_length=500)
    tasting_notes: str = Field(default="", max_length=180)
    origin: str = Field(default="House Blend", max_length=100)
    image_url: str = Field(default="/images/cortado.jpg", max_length=240)
    category: DrinkCategory = "espresso"
    temperature: DrinkTemperature = "hot"
    price_cents: int = Field(..., ge=100, le=5000)
    recipe: list[Ingredient] = Field(..., min_length=1, max_length=8)
    flavor_profile: FlavorProfile = Field(default_factory=FlavorProfile)
    is_featured: bool = False

    @field_validator("title")
    @classmethod
    def strip_title(cls, v: str) -> str:
        cleaned = v.strip()
        if len(cleaned) < 2:
            raise ValueError("Drink title must be at least 2 characters.")
        return cleaned


class DrinkUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=2, max_length=120)
    description: str | None = Field(default=None, max_length=500)
    tasting_notes: str | None = Field(default=None, max_length=180)
    origin: str | None = Field(default=None, max_length=100)
    image_url: str | None = Field(default=None, max_length=240)
    category: DrinkCategory | None = None
    temperature: DrinkTemperature | None = None
    price_cents: int | None = Field(default=None, ge=100, le=5000)
    recipe: list[Ingredient] | None = Field(default=None, min_length=1, max_length=8)
    flavor_profile: FlavorProfile | None = None
    is_featured: bool | None = None

    @field_validator("title")
    @classmethod
    def strip_title(cls, v: str | None) -> str | None:
        if v is None:
            return None
        cleaned = v.strip()
        if len(cleaned) < 2:
            raise ValueError("Drink title must be at least 2 characters.")
        return cleaned


class DrinkShortOut(BaseModel):
    id: int
    title: str
    description: str
    tasting_notes: str
    origin: str
    image_url: str
    category: DrinkCategory
    temperature: DrinkTemperature
    price_cents: int
    recipe: list[ShortIngredient]
    flavor_profile: FlavorProfile
    is_featured: bool
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class DrinkDetailOut(BaseModel):
    id: int
    title: str
    description: str
    tasting_notes: str
    origin: str
    image_url: str
    category: DrinkCategory
    temperature: DrinkTemperature
    price_cents: int
    recipe: list[Ingredient]
    flavor_profile: FlavorProfile
    is_featured: bool
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class OrderCreate(BaseModel):
    customer_name: str = Field(..., min_length=1, max_length=80)
    drink_id: int = Field(..., ge=1)
    size: OrderSize = "medium"
    temperature: OrderTemperature = "hot"
    milk: OrderMilk = "whole"
    espresso_shots: int = Field(default=2, ge=1, le=4)
    quantity: int = Field(default=1, ge=1, le=10)
    notes: str = Field(default="", max_length=240)

    @field_validator("customer_name")
    @classmethod
    def strip_customer(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Customer name cannot be blank.")
        return cleaned


class OrderStatusUpdate(BaseModel):
    status: OrderStatus


class OrderOut(BaseModel):
    id: int
    order_code: str
    customer_name: str
    drink_id: int | None
    drink_title: str
    size: OrderSize
    temperature: OrderTemperature
    milk: OrderMilk
    espresso_shots: int
    quantity: int
    custom_recipe: list[Ingredient]
    notes: str
    total_cents: int
    status: OrderStatus
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class OrderPublicTrackOut(BaseModel):
    id: int
    order_code: str
    customer_name: str
    drink_title: str
    size: OrderSize
    temperature: OrderTemperature
    milk: OrderMilk
    espresso_shots: int
    quantity: int
    notes: str
    total_cents: int
    status: OrderStatus
    created_at: datetime
    updated_at: datetime

    model_config = ConfigDict(from_attributes=True)


class TopDrinkMetric(BaseModel):
    drink_title: str
    order_count: int
    revenue_cents: int


class AnalyticsOut(BaseModel):
    total_drinks: int
    total_orders: int
    active_orders: int
    completed_orders: int
    total_revenue_cents: int
    average_order_cents: int
    status_breakdown: dict[str, int]
    top_drinks: list[TopDrinkMetric]


class LoginRequest(BaseModel):
    email: str
    password: str = Field(..., min_length=6, max_length=128)

    @field_validator("email")
    @classmethod
    def normalize_email(cls, v: str) -> str:
        cleaned = v.strip().lower()
        if not EMAIL_PATTERN.match(cleaned):
            raise ValueError("Enter a valid email address.")
        return cleaned


class RegisterRequest(LoginRequest):
    full_name: str = Field(..., min_length=2, max_length=100)

    @field_validator("full_name")
    @classmethod
    def strip_full_name(cls, v: str) -> str:
        cleaned = v.strip()
        if len(cleaned) < 2:
            raise ValueError("Full name must be at least 2 characters.")
        return cleaned


class UserProfileOut(BaseModel):
    id: int | None = None
    email: str
    full_name: str
    role: UserRole
    permissions: list[str]
    auth_provider: Literal["local_jwt", "auth0"]


class TokenResponse(BaseModel):
    access_token: str
    token_type: Literal["bearer"] = "bearer"
    user: UserProfileOut


class HealthOut(BaseModel):
    status: str
    version: str
    auth0_configured: bool
