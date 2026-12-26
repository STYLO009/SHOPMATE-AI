"""Basket (cart) + order endpoints — the sample checkout flow.

Flow: add sample products to the basket → review quantities → place an order.
Placing an order freezes the basket lines into `OrderItem` snapshots, clears
the basket and returns a receipt. No payment is ever processed: every order
is a demo order (`is_sample_order=True`) and the receipt is labelled as such.
"""

import logging
import secrets
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.database.connection import get_db
from app.models.order import BasketItem, Order, OrderItem
from app.models.product import Product
from app.models.user import User
from app.schemas.order_schema import (
    BasketItemAdd,
    BasketItemOut,
    BasketItemUpdate,
    BasketOut,
    CancelOrderRequest,
    OrderOut,
    PlaceOrderRequest,
)
from app.schemas.product_schema import ProductOut
from app.services import product_service

logger = logging.getLogger("shopmate.api.orders")
router = APIRouter(prefix="/api", tags=["basket-orders"])

# Free shipping on the demo storefront (declared, not invented per order).
SHIPPING_FLAT = 0.0
# Availability states we refuse to sell (mirrors the sample dataset values).
_UNAVAILABLE = {"out_of_stock", "discontinued"}


# --- helpers ----------------------------------------------------------------

def _basket_lines(db: Session, user_id: str) -> list[BasketItem]:
    return list(
        db.scalars(
            select(BasketItem)
            .where(BasketItem.user_id == user_id)
            .order_by(BasketItem.added_at)
        ).all()
    )


def _item_out(item: BasketItem) -> BasketItemOut:
    return BasketItemOut(
        id=item.id,
        product=ProductOut.model_validate(item.product),
        quantity=item.quantity,
        line_total=round(item.product.price * item.quantity, 2),
        added_at=item.added_at,
    )


def _basket_out(lines: list[BasketItem]) -> BasketOut:
    items = [_item_out(i) for i in lines]
    currency = items[0].product.currency if items else "INR"
    return BasketOut(
        items=items,
        total_items=sum(i.quantity for i in items),
        subtotal=round(sum(i.line_total for i in items), 2),
        currency=currency,
    )


async def _get_product(db: Session, product_id: str) -> Product:
    """Resolve by internal id or provider id (e.g. SMP-LAP-001).

    Falls back to the provider catalogue + persist, so a product can be
    basketed before any search has written it to the database.
    """
    product = await product_service.resolve_product(db, product_id)
    if product is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "product_not_found", "message": "No product matches that id."},
        )
    return product


def _receipt_no() -> str:
    """Readable demo receipt number, e.g. SM-20261226-8F3K2Q."""
    day = datetime.now(timezone.utc).strftime("%Y%m%d")
    return f"SM-{day}-{secrets.token_hex(3).upper()}"


# --- basket -----------------------------------------------------------------

@router.get("/basket", response_model=BasketOut)
def get_basket(user: User = Depends(get_current_user),
               db: Session = Depends(get_db)):
    return _basket_out(_basket_lines(db, user.id))


@router.post("/basket/items", response_model=BasketOut,
             status_code=status.HTTP_201_CREATED)
async def add_to_basket(payload: BasketItemAdd,
                        user: User = Depends(get_current_user),
                        db: Session = Depends(get_db)):
    """Add a product (or increase its quantity if already in the basket)."""
    product = await _get_product(db, payload.product_id)

    line = db.scalar(
        select(BasketItem).where(
            BasketItem.user_id == user.id,
            BasketItem.product_id == product.id,
        )
    )
    if line is None:
        db.add(BasketItem(user_id=user.id, product_id=product.id,
                          quantity=payload.quantity))
    else:
        line.quantity = min(line.quantity + payload.quantity, 99)
    db.commit()
    return _basket_out(_basket_lines(db, user.id))


@router.patch("/basket/items/{product_id}", response_model=BasketOut)
async def set_basket_quantity(product_id: str, payload: BasketItemUpdate,
                              user: User = Depends(get_current_user),
                              db: Session = Depends(get_db)):
    """Set an item's quantity; 0 removes the line."""
    product = await _get_product(db, product_id)
    line = db.scalar(
        select(BasketItem).where(
            BasketItem.user_id == user.id,
            BasketItem.product_id == product.id,
        )
    )
    if line is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "not_in_basket", "message": "That product is not in your basket."},
        )
    if payload.quantity == 0:
        db.delete(line)
    else:
        line.quantity = payload.quantity
    db.commit()
    return _basket_out(_basket_lines(db, user.id))


@router.delete("/basket/items/{product_id}", response_model=BasketOut)
async def remove_from_basket(product_id: str,
                             user: User = Depends(get_current_user),
                             db: Session = Depends(get_db)):
    product = await _get_product(db, product_id)
    line = db.scalar(
        select(BasketItem).where(
            BasketItem.user_id == user.id,
            BasketItem.product_id == product.id,
        )
    )
    if line is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "not_in_basket", "message": "That product is not in your basket."},
        )
    db.delete(line)
    db.commit()
    return _basket_out(_basket_lines(db, user.id))


@router.delete("/basket", response_model=BasketOut)
def clear_basket(user: User = Depends(get_current_user),
                 db: Session = Depends(get_db)):
    for line in _basket_lines(db, user.id):
        db.delete(line)
    db.commit()
    return BasketOut(items=[], total_items=0, subtotal=0.0)


# --- orders / receipt -------------------------------------------------------

def _order_out(order: Order) -> OrderOut:
    return OrderOut.model_validate(order)


def _find_order(db: Session, order_id: str, user: User) -> Order:
    """Look up one order by id OR receipt number, scoped to the owner."""
    order = db.get(Order, order_id)
    if order is None:
        order = db.scalar(select(Order).where(Order.receipt_no == order_id))
    if order is None or order.user_id != user.id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail={"code": "order_not_found", "message": "No such order."},
        )
    return order


@router.post("/orders", response_model=OrderOut,
             status_code=status.HTTP_201_CREATED)
def place_order(payload: PlaceOrderRequest,
                user: User = Depends(get_current_user),
                db: Session = Depends(get_db)):
    """Freeze the basket into a demo order, clear it, return the receipt."""
    lines = _basket_lines(db, user.id)
    if not lines:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={"code": "empty_basket", "message": "Your basket is empty."},
        )

    unavailable = [
        i.product.title for i in lines if i.product.availability in _UNAVAILABLE
    ]
    if unavailable:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={
                "code": "item_unavailable",
                "message": "These items are out of stock: " + ", ".join(unavailable),
            },
        )

    subtotal = round(sum(i.product.price * i.quantity for i in lines), 2)
    currency = lines[0].product.currency
    shipping = SHIPPING_FLAT
    payment_method = (payload.payment_method or "cod").strip().lower()

    order = Order(
        user_id=user.id,
        receipt_no=_receipt_no(),
        status="placed",
        subtotal=subtotal,
        shipping=shipping,
        total=round(subtotal + shipping, 2),
        currency=currency,
        payment_method=payment_method,
        shipping_address=(payload.shipping_address or "").strip() or None,
        is_sample_order=True,
    )
    db.add(order)
    db.flush()

    for line in lines:
        db.add(
            OrderItem(
                order_id=order.id,
                product_id=line.product.id,
                title=line.product.title,
                merchant=line.product.merchant,
                image_url=line.product.image_url,
                unit_price=line.product.price,
                quantity=line.quantity,
                currency=line.product.currency,
            )
        )
        db.delete(line)  # basket is emptied by placing the order

    db.commit()
    db.refresh(order)
    logger.info("sample_order_placed receipt=%s user=%s items=%d",
                order.receipt_no, user.id, len(order.items))
    return _order_out(order)


@router.get("/orders", response_model=list[OrderOut])
def list_orders(user: User = Depends(get_current_user),
                db: Session = Depends(get_db)):
    orders = db.scalars(
        select(Order).where(Order.user_id == user.id)
        .order_by(Order.created_at.desc())
    ).all()
    return [_order_out(o) for o in orders]


@router.get("/orders/{order_id}", response_model=OrderOut)
def get_order(order_id: str, user: User = Depends(get_current_user),
              db: Session = Depends(get_db)):
    """One receipt — accept the order id or the human receipt number."""
    return _order_out(_find_order(db, order_id, user))


@router.post("/orders/{order_id}/cancel", response_model=OrderOut)
def cancel_order(order_id: str, payload: CancelOrderRequest,
                 user: User = Depends(get_current_user),
                 db: Session = Depends(get_db)):
    """Cancel a placed order, recording the buyer's reason (the issue).

    Only freshly placed orders are cancellable; the reason is stored on the
    receipt so the cancellation trail stays readable. No payment was ever
    taken, so nothing is refunded — this is a demo storefront.
    """
    order = _find_order(db, order_id, user)
    if order.status == "cancelled":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={"code": "already_cancelled",
                    "message": "This order has already been cancelled."},
        )
    if order.status != "placed":
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={"code": "cannot_cancel",
                    "message": f"A '{order.status}' order can no longer be cancelled."},
        )

    reason = payload.reason.strip()
    if not reason:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail={"code": "reason_required",
                    "message": "Tell us why you are cancelling the order."},
        )

    order.status = "cancelled"
    order.cancel_reason = reason[:500]
    order.cancelled_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(order)
    logger.info("sample_order_cancelled receipt=%s user=%s reason=%r",
                order.receipt_no, user.id, order.cancel_reason)
    return _order_out(order)
