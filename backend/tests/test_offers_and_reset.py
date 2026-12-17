"""Tests for the public offers gateway and the password-reset flow."""

from __future__ import annotations

import re
from unittest.mock import patch


def test_offers_search_returns_labelled_sample_deals(client):
    """Deals come from the synthetic catalog, clearly labelled, no errors."""
    resp = client.get("/api/offers/search", params={"query": "headphones"})
    assert resp.status_code == 200
    body = resp.json()
    assert body["offers"], "sample catalog must back the deals feed"
    assert body["provider_errors"] == []
    for offer in body["offers"]:
        assert offer["is_sample_data"] is True  # clearly labelled
        assert offer["source_type"] == "sample"
        assert offer["deal_title"], "every deal carries an offer label"
        assert offer["discount_percentage"] > 0
        assert offer["original_price"] > offer["price"]
        assert offer["expires_at"], "every deal has an offer window"


def test_offers_search_requires_a_query(client):
    assert client.get("/api/offers/search", params={"query": ""}).status_code == 422


def test_offers_search_skips_undiscounted_listings(client):
    """Ordinary listings without a showcase deal are not labelled as deals."""
    resp = client.get("/api/offers/search", params={"query": "studio reference"})
    assert resp.status_code == 200
    body = resp.json()
    # SMP-HPN-003 matches this search but carries no showcase deal.
    assert "SMP-HPN-003" not in {o["product_id"] for o in body["offers"]}
    for offer in body["offers"]:
        assert offer["discount_percentage"] and offer["discount_percentage"] > 0


def test_offers_featured_returns_labelled_sample_deals(client):
    """Featured deals are served from the sample catalog, strongest first."""
    from app.providers.sample_data import SAMPLE_PRODUCTS

    resp = client.get("/api/offers/featured")
    assert resp.status_code == 200
    body = resp.json()
    assert body["offers"], "featured deals come from the sample catalog"
    assert body["provider_errors"] == []
    for offer in body["offers"]:
        assert offer["is_sample_data"] is True  # clearly labelled
        assert offer["source_type"] == "sample"
        assert offer["price"] > 0
        assert offer["url"]
    discounts = [o["discount_percentage"] or 0.0 for o in body["offers"]]
    assert discounts == sorted(discounts, reverse=True)
    # Every figure must match the dataset entry for that product — no leaking
    # or recomputed discount values.
    deals_by_id = {
        p["id"]: p["specifications"]
        for p in SAMPLE_PRODUCTS
        if "discount_percentage" in (p.get("specifications") or {})
    }
    assert len(set(discounts)) > 1, "deals must carry their own discounts"
    for offer in body["offers"]:
        specs = deals_by_id[offer["id"]]
        assert offer["discount_percentage"] == specs["discount_percentage"]
        assert offer["original_price"] == specs["list_price"]


# ------------------------------------------------------------ reset password


class _CapturingSMTP:
    """Fake SMTP that records the outbound message body."""

    last_body: str | None = None

    def __init__(self, *args, **kwargs):
        pass

    def __enter__(self):
        return self

    def __exit__(self, *exc):
        return False

    def starttls(self):
        pass

    def login(self, user, password):
        pass

    def send_message(self, message):
        _CapturingSMTP.last_body = message.get_content()


def _register(client, email: str, password: str) -> None:
    resp = client.post(
        "/api/auth/register",
        json={
            "full_name": "Reset User",
            "email": email,
            "password": password,
            "confirm_password": password,
            "accept_terms": True,
        },
    )
    assert resp.status_code == 201, resp.text


def test_reset_password_full_flow(client):
    """forgot → email token → reset → login with the new password."""
    from app.core.config import settings

    _register(client, "reset@example.com", "OldPassw0rd1")

    previous_host = settings.smtp_host
    settings.smtp_host = "smtp.test.local"
    _CapturingSMTP.last_body = None
    try:
        with patch("app.api.auth.smtplib.SMTP", _CapturingSMTP):
            forgot = client.post(
                "/api/auth/forgot-password", json={"email": "reset@example.com"}
            )
    finally:
        settings.smtp_host = previous_host

    assert forgot.status_code == 200
    assert _CapturingSMTP.last_body, "reset email was never composed"
    match = re.search(r"token=([A-Za-z0-9_\-]+)", _CapturingSMTP.last_body)
    assert match, "reset link missing from email"
    token = match.group(1)

    reset = client.post(
        "/api/auth/reset-password",
        json={"token": token, "password": "NewPassw0rd1"},
    )
    assert reset.status_code == 200

    # Old password no longer works; new one does.
    old = client.post(
        "/api/auth/login",
        json={"email": "reset@example.com", "password": "OldPassw0rd1"},
    )
    assert old.status_code == 401
    new = client.post(
        "/api/auth/login",
        json={"email": "reset@example.com", "password": "NewPassw0rd1"},
    )
    assert new.status_code == 200

    # Tokens are single-use: replaying it must fail.
    replay = client.post(
        "/api/auth/reset-password",
        json={"token": token, "password": "AnotherPass1"},
    )
    assert replay.status_code == 400
    assert replay.json()["detail"]["code"] == "invalid_reset_token"


def test_reset_password_rejects_unknown_token(client):
    resp = client.post(
        "/api/auth/reset-password",
        json={"token": "t" * 43, "password": "NewPassw0rd1"},
    )
    assert resp.status_code == 400
    assert resp.json()["detail"]["code"] == "invalid_reset_token"


def test_reset_password_rejects_short_tokens(client):
    resp = client.post(
        "/api/auth/reset-password",
        json={"token": "short", "password": "NewPassw0rd1"},
    )
    assert resp.status_code == 422


def test_forgot_password_never_reveals_account_existence(client):
    """Same response for known and unknown emails (no enumeration)."""
    _register(client, "known@example.com", "Passw0rd123")
    known = client.post(
        "/api/auth/forgot-password", json={"email": "known@example.com"}
    )
    unknown = client.post(
        "/api/auth/forgot-password", json={"email": "ghost@example.com"}
    )
    assert known.status_code == unknown.status_code == 200
    assert known.json() == unknown.json()
