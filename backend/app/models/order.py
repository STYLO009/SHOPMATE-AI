"""Basket (cart) and order models.

The basket holds pending items for the signed-in user; placing an order
freezes the basket lines into immutable `OrderItem` snapshots (title, price
and merchant are copied at purchase time) so a later catalogue price change
can never rewrite an old receipt.

Every order created through this API is a SAMPLE / DEMO order — no payment
is ever taken and the receipt is clearly labelled as such.
"""

import uuid
from datetime import datetime

from sqlalchemy import (
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    UniqueConstraint,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database.connection import Base


def _uuid() -> str:
    return str(uuid.uuid4())


class BasketItem(Base):
    """One product sitting in the user's basket (cart)."""

    __tablename__ = "basket_items"
    __table_args__ = (UniqueConstraint("user_id", "product_id",
                                       name="uq_basket_user_product"),)

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    user_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False
    )
    product_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("products.id", ondelete="CASCADE"), index=True, nullable=False
    )
    quantity: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    added_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )

    product = relationship("Product", lazy="joined")


class Order(Base):
    """A placed (sample) order — header for its frozen line items."""

    __tablename__ = "orders"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    user_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False
    )
    # Human-facing receipt number, e.g. "SM-20261226-8F3K2Q".
    receipt_no: Mapped[str] = mapped_column(String(32), unique=True, index=True, nullable=False)
    # "placed" | "processing" | "shipped" | "delivered" | "cancelled"
    status: Mapped[str] = mapped_column(String(32), default="placed", nullable=False)
    subtotal: Mapped[float] = mapped_column(Float, nullable=False)
    shipping: Mapped[float] = mapped_column(Float, default=0.0, nullable=False)
    total: Mapped[float] = mapped_column(Float, nullable=False)
    currency: Mapped[str] = mapped_column(String(8), default="INR", nullable=False)
    # Demo checkout fields — never charged.
    payment_method: Mapped[str] = mapped_column(String(32), default="cod", nullable=False)
    shipping_address: Mapped[str | None] = mapped_column(String(512), nullable=True)
    is_sample_order: Mapped[bool] = mapped_column(default=True, nullable=False)
    # Cancellation ("issue") — set when the buyer cancels a placed order.
    cancel_reason: Mapped[str | None] = mapped_column(String(500), nullable=True)
    cancelled_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), index=True, nullable=False
    )

    items = relationship("OrderItem", back_populates="order",
                         cascade="all, delete-orphan", lazy="selectin")


class OrderItem(Base):
    """Frozen basket line copied into the order at placement time."""

    __tablename__ = "order_items"

    id: Mapped[str] = mapped_column(String(36), primary_key=True, default=_uuid)
    order_id: Mapped[str] = mapped_column(
        String(36), ForeignKey("orders.id", ondelete="CASCADE"), index=True, nullable=False
    )
    # SET NULL keeps the receipt readable if a catalogue row is ever deleted.
    product_id: Mapped[str | None] = mapped_column(
        String(36), ForeignKey("products.id", ondelete="SET NULL"), nullable=True
    )
    # Snapshots at purchase time:
    title: Mapped[str] = mapped_column(String(512), nullable=False)
    merchant: Mapped[str] = mapped_column(String(128), default="unknown", nullable=False)
    image_url: Mapped[str | None] = mapped_column(String(1024), nullable=True)
    unit_price: Mapped[float] = mapped_column(Float, nullable=False)
    quantity: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    currency: Mapped[str] = mapped_column(String(8), default="INR", nullable=False)

    order = relationship("Order", back_populates="items")

    @property
    def line_total(self) -> float:
        return round(self.unit_price * self.quantity, 2)
