"""Basket / order / receipt schemas (sample checkout — no real payment)."""

from datetime import datetime
from typing import Optional

from pydantic import BaseModel, Field

from app.schemas.product_schema import ProductOut


# --- basket -----------------------------------------------------------------

class BasketItemAdd(BaseModel):
    product_id: str = Field(min_length=1, max_length=200)
    quantity: int = Field(default=1, ge=1, le=99)


class BasketItemUpdate(BaseModel):
    quantity: int = Field(ge=0, le=99)  # 0 removes the line


class BasketItemOut(BaseModel):
    id: str
    product: ProductOut
    quantity: int
    line_total: float
    added_at: datetime

    model_config = {"from_attributes": True}


class BasketOut(BaseModel):
    items: list[BasketItemOut]
    total_items: int
    subtotal: float
    currency: str = "INR"


# --- orders / receipt -------------------------------------------------------

class PlaceOrderRequest(BaseModel):
    shipping_address: Optional[str] = Field(default=None, max_length=512)
    # "cod" | "upi" | "card" — demo only, nothing is charged.
    payment_method: str = Field(default="cod", max_length=32)


class CancelOrderRequest(BaseModel):
    """Why the buyer is cancelling — stored on the receipt as the issue."""

    reason: str = Field(min_length=1, max_length=500)


class OrderItemOut(BaseModel):
    id: str
    product_id: Optional[str] = None
    title: str
    merchant: str
    image_url: Optional[str] = None
    unit_price: float
    quantity: int
    line_total: float
    currency: str = "INR"

    model_config = {"from_attributes": True}


class OrderOut(BaseModel):
    id: str
    receipt_no: str
    status: str
    subtotal: float
    shipping: float
    total: float
    currency: str = "INR"
    payment_method: str
    shipping_address: Optional[str] = None
    is_sample_order: bool = True
    cancel_reason: Optional[str] = None
    cancelled_at: Optional[datetime] = None
    created_at: datetime
    items: list[OrderItemOut]

    model_config = {"from_attributes": True}
