"""Basket → place order → receipt tests (sample checkout, no payment)."""

import re


def _add(auth_client, product_id="SMP-LAP-001", quantity=1):
    return auth_client.post(
        "/api/basket/items", json={"product_id": product_id, "quantity": quantity}
    )


def test_basket_starts_empty(auth_client):
    resp = auth_client.get("/api/basket")
    assert resp.status_code == 200
    body = resp.json()
    assert body["items"] == []
    assert body["total_items"] == 0
    assert body["subtotal"] == 0.0


def test_add_to_basket_and_totals(auth_client):
    resp = _add(auth_client, "SMP-LAP-001", quantity=2)
    assert resp.status_code == 201
    body = resp.json()
    assert body["total_items"] == 2
    assert len(body["items"]) == 1
    item = body["items"][0]
    assert item["product"]["provider_product_id"] == "SMP-LAP-001"
    assert item["quantity"] == 2
    assert item["line_total"] == round(item["product"]["price"] * 2, 2)
    assert body["subtotal"] == item["line_total"]


def test_add_same_product_increments_quantity(auth_client):
    _add(auth_client, "SMP-PHN-001", quantity=1)
    body = _add(auth_client, "SMP-PHN-001", quantity=2).json()
    assert len(body["items"]) == 1
    assert body["items"][0]["quantity"] == 3


def test_add_accepts_provider_id(auth_client):
    resp = _add(auth_client, "SMP-HPN-001")
    assert resp.status_code == 201
    assert resp.json()["items"][0]["product"]["provider_product_id"] == "SMP-HPN-001"


def test_add_unknown_product_404(auth_client):
    resp = _add(auth_client, "SMP-XXX-999")
    assert resp.status_code == 404
    assert resp.json()["detail"]["code"] == "product_not_found"


def test_requires_auth():
    from fastapi.testclient import TestClient
    from app.main import app

    with TestClient(app) as c:
        assert c.get("/api/basket").status_code == 401
        assert c.post("/api/orders", json={}).status_code == 401
        assert c.post("/api/orders/SM-20260101-ABCDEF/cancel",
                      json={"reason": "x"}).status_code == 401


def test_update_quantity_and_remove(auth_client):
    _add(auth_client, "SMP-TAB-001")
    resp = auth_client.patch("/api/basket/items/SMP-TAB-001", json={"quantity": 5})
    assert resp.status_code == 200
    assert resp.json()["items"][0]["quantity"] == 5

    resp = auth_client.patch("/api/basket/items/SMP-TAB-001", json={"quantity": 0})
    assert resp.status_code == 200
    assert resp.json()["items"] == []


def test_remove_line(auth_client):
    _add(auth_client, "SMP-CAM-001")
    resp = auth_client.delete("/api/basket/items/SMP-CAM-001")
    assert resp.status_code == 200
    assert resp.json()["items"] == []
    # second remove is a 404
    assert auth_client.delete("/api/basket/items/SMP-CAM-001").status_code == 404


def test_clear_basket(auth_client):
    _add(auth_client, "SMP-LAP-002")
    _add(auth_client, "SMP-PHN-002")
    resp = auth_client.delete("/api/basket")
    assert resp.status_code == 200
    assert resp.json()["items"] == []


def test_place_order_empty_basket_409(auth_client):
    resp = auth_client.post("/api/orders", json={})
    assert resp.status_code == 409
    assert resp.json()["detail"]["code"] == "empty_basket"


def test_place_order_creates_receipt_and_clears_basket(auth_client):
    _add(auth_client, "SMP-LAP-001", quantity=1)
    _add(auth_client, "SMP-HPN-002", quantity=2)

    resp = auth_client.post(
        "/api/orders",
        json={"shipping_address": "221B Baker Street", "payment_method": "upi"},
    )
    assert resp.status_code == 201
    order = resp.json()

    # Receipt shape
    assert re.fullmatch(r"SM-\d{8}-[0-9A-F]{6}", order["receipt_no"])
    assert order["status"] == "placed"
    assert order["is_sample_order"] is True
    assert order["payment_method"] == "upi"
    assert order["shipping_address"] == "221B Baker Street"
    assert len(order["items"]) == 2

    # Totals: subtotal == sum of line totals, total == subtotal + shipping.
    lines = [i["line_total"] for i in order["items"]]
    assert order["subtotal"] == round(sum(lines), 2)
    assert order["total"] == round(order["subtotal"] + order["shipping"], 2)
    for item in order["items"]:
        assert item["unit_price"] > 0
        assert item["quantity"] >= 1
        assert item["line_total"] == round(item["unit_price"] * item["quantity"], 2)

    # Basket is emptied by placing the order.
    assert auth_client.get("/api/basket").json()["items"] == []


def test_order_list_and_receipt_lookup(auth_client):
    _add(auth_client, "SMP-PHN-003")
    order = auth_client.post("/api/orders", json={}).json()

    listing = auth_client.get("/api/orders")
    assert listing.status_code == 200
    assert len(listing.json()) == 1

    # Receipt lookup by id AND by receipt number.
    by_id = auth_client.get(f"/api/orders/{order['id']}")
    by_no = auth_client.get(f"/api/orders/{order['receipt_no']}")
    assert by_id.status_code == 200
    assert by_no.status_code == 200
    assert by_id.json()["receipt_no"] == order["receipt_no"]
    assert by_no.json()["id"] == order["id"]


def test_orders_are_scoped_to_the_owner(second_user_client, auth_client):
    _add(auth_client, "SMP-LAP-004")
    order = auth_client.post("/api/orders", json={}).json()

    # Another user sees no orders and cannot read this receipt.
    assert second_user_client.get("/api/orders").json() == []
    assert second_user_client.get(f"/api/orders/{order['id']}").status_code == 404
    # Nor can they see the basket.
    assert second_user_client.get("/api/basket").json()["items"] == []


def test_out_of_stock_item_blocks_checkout(auth_client):
    # SMP-HPN-005 is out_of_stock in the sample dataset.
    resp = _add(auth_client, "SMP-HPN-005")
    # It may already be rejected at add time or at checkout — either way the
    # order must not be placed.
    if resp.status_code == 201:
        placed = auth_client.post("/api/orders", json={})
        assert placed.status_code == 409
        assert placed.json()["detail"]["code"] == "item_unavailable"
    else:
        assert resp.status_code == 409


# --- cancellation (with reason / issue) -------------------------------------

def _place(auth_client, product_id="SMP-LAP-001"):
    _add(auth_client, product_id)
    resp = auth_client.post("/api/orders", json={})
    assert resp.status_code == 201, resp.text
    return resp.json()


def test_cancel_order_records_reason(auth_client):
    order = _place(auth_client)

    resp = auth_client.post(
        f"/api/orders/{order['id']}/cancel",
        json={"reason": "  Ordered by mistake  "},
    )
    assert resp.status_code == 200
    cancelled = resp.json()
    assert cancelled["status"] == "cancelled"
    assert cancelled["cancel_reason"] == "Ordered by mistake"  # stripped
    assert cancelled["cancelled_at"] is not None
    # Nothing about the receipt lines changes on cancellation.
    assert len(cancelled["items"]) == len(order["items"])
    assert cancelled["total"] == order["total"]

    # The receipt (by id AND by number) now shows the cancellation trail.
    assert auth_client.get(f"/api/orders/{order['id']}").json()["status"] == "cancelled"
    by_no = auth_client.get(f"/api/orders/{order['receipt_no']}").json()
    assert by_no["cancel_reason"] == "Ordered by mistake"
    assert by_no["cancelled_at"] is not None

    # It shows up as cancelled in the history listing.
    listed = auth_client.get("/api/orders").json()
    assert listed[0]["status"] == "cancelled"


def test_cancel_by_receipt_number(auth_client):
    order = _place(auth_client, "SMP-PHN-001")
    resp = auth_client.post(
        f"/api/orders/{order['receipt_no']}/cancel",
        json={"reason": "Found a better price"},
    )
    assert resp.status_code == 200
    assert resp.json()["id"] == order["id"]
    assert resp.json()["status"] == "cancelled"


def test_cancel_twice_is_409(auth_client):
    order = _place(auth_client)
    first = auth_client.post(
        f"/api/orders/{order['id']}/cancel", json={"reason": "Changed my mind"}
    )
    assert first.status_code == 200

    second = auth_client.post(
        f"/api/orders/{order['id']}/cancel", json={"reason": "Again"}
    )
    assert second.status_code == 409
    assert second.json()["detail"]["code"] == "already_cancelled"
    # Reason from the FIRST cancel is preserved, not overwritten.
    assert auth_client.get(f"/api/orders/{order['id']}").json()["cancel_reason"] == (
        "Changed my mind"
    )


def test_cancel_requires_a_reason(auth_client):
    order = _place(auth_client)

    # Missing / too-long / whitespace-only reasons are rejected.
    assert auth_client.post(f"/api/orders/{order['id']}/cancel", json={}).status_code == 422
    assert auth_client.post(
        f"/api/orders/{order['id']}/cancel", json={"reason": ""}
    ).status_code == 422
    ws = auth_client.post(
        f"/api/orders/{order['id']}/cancel", json={"reason": "   "}
    )
    assert ws.status_code == 422
    assert ws.json()["detail"]["code"] == "reason_required"

    # Order is untouched after the failed attempts.
    assert auth_client.get(f"/api/orders/{order['id']}").json()["status"] == "placed"


def test_cancel_unknown_order_404(auth_client):
    resp = auth_client.post(
        "/api/orders/SM-19990101-DEADBE/cancel", json={"reason": "x"}
    )
    assert resp.status_code == 404
    assert resp.json()["detail"]["code"] == "order_not_found"


def test_cancel_other_users_order_404(second_user_client, auth_client):
    order = _place(auth_client)
    resp = second_user_client.post(
        f"/api/orders/{order['id']}/cancel", json={"reason": "not mine"}
    )
    assert resp.status_code == 404
    # The owner's order is untouched.
    assert auth_client.get(f"/api/orders/{order['id']}").json()["status"] == "placed"


def test_cancelled_order_cannot_be_cancelled_again_by_status(auth_client):
    """Any non-'placed' status (e.g. future 'shipped') refuses cancellation."""
    order = _place(auth_client)
    # Simulate a shipped order directly, then attempt cancellation.
    from app.database.connection import SessionLocal
    from app.models.order import Order as OrderModel

    with SessionLocal() as db:
        row = db.get(OrderModel, order["id"])
        row.status = "shipped"
        db.commit()

    resp = auth_client.post(
        f"/api/orders/{order['id']}/cancel", json={"reason": "too late"}
    )
    assert resp.status_code == 409
    assert resp.json()["detail"]["code"] == "cannot_cancel"
