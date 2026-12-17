from datetime import datetime, timezone
from sqlalchemy import Boolean, DateTime, ForeignKey, Integer, JSON, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from .database import Base


def _utcnow() -> datetime:
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    email: Mapped[str] = mapped_column(String(160), unique=True, nullable=False, index=True)
    full_name: Mapped[str] = mapped_column(String(100), nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[str] = mapped_column(String(24), nullable=False, default="customer", index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)


class Drink(Base):
    __tablename__ = "drinks"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    title: Mapped[str] = mapped_column(String(120), unique=True, nullable=False, index=True)
    description: Mapped[str] = mapped_column(Text, nullable=False, default="")
    tasting_notes: Mapped[str] = mapped_column(String(180), nullable=False, default="")
    origin: Mapped[str] = mapped_column(String(100), nullable=False, default="House Blend")
    image_url: Mapped[str] = mapped_column(String(240), nullable=False, default="/images/cortado.jpg")
    category: Mapped[str] = mapped_column(String(32), nullable=False, default="espresso", index=True)
    temperature: Mapped[str] = mapped_column(String(16), nullable=False, default="hot")
    price_cents: Mapped[int] = mapped_column(Integer, nullable=False, default=550)
    recipe: Mapped[list[dict]] = mapped_column(JSON, nullable=False)
    flavor_profile: Mapped[dict] = mapped_column(
        JSON,
        nullable=False,
        default=lambda: {"roast": 3, "sweetness": 3, "body": 3, "acidity": 2},
    )
    is_featured: Mapped[bool] = mapped_column(Boolean, nullable=False, default=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_utcnow, onupdate=_utcnow, nullable=False
    )

    orders: Mapped[list["Order"]] = relationship("Order", back_populates="drink")

    def short_recipe(self) -> list[dict]:
        return [{"color": item["color"], "parts": item["parts"]} for item in self.recipe]


class Order(Base):
    __tablename__ = "orders"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    order_code: Mapped[str] = mapped_column(String(16), unique=True, nullable=False, index=True)
    customer_name: Mapped[str] = mapped_column(String(80), nullable=False)
    drink_id: Mapped[int | None] = mapped_column(
        Integer, ForeignKey("drinks.id", ondelete="SET NULL"), nullable=True
    )
    drink_title: Mapped[str] = mapped_column(String(120), nullable=False)
    size: Mapped[str] = mapped_column(String(16), nullable=False, default="medium")
    temperature: Mapped[str] = mapped_column(String(16), nullable=False, default="hot")
    milk: Mapped[str] = mapped_column(String(32), nullable=False, default="whole")
    espresso_shots: Mapped[int] = mapped_column(Integer, nullable=False, default=2)
    quantity: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    custom_recipe: Mapped[list[dict]] = mapped_column(JSON, nullable=False)
    notes: Mapped[str] = mapped_column(String(240), nullable=False, default="")
    total_cents: Mapped[int] = mapped_column(Integer, nullable=False)
    status: Mapped[str] = mapped_column(String(24), nullable=False, default="pending", index=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=_utcnow, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=_utcnow, onupdate=_utcnow, nullable=False
    )

    drink: Mapped[Drink | None] = relationship("Drink", back_populates="orders")
