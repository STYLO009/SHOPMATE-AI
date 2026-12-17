"""Public deal routes backed by the synthetic sample catalog.

The catalogue is fully synthetic — there are no live Amazon/Flipkart
affiliate feeds. Every deal derives from the bundled sample dataset and is
clearly labelled (`is_sample_data: true`, `source_type: "sample"`).
"""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Optional

from fastapi import APIRouter, Query

from app.providers import get_registry
from app.providers.base import ProviderProduct
from app.schemas.offer_schema import (
    FeaturedOffer,
    FeaturedOffersResponse,
    OfferSearchResponse,
    RetailOffer,
)

router = APIRouter(prefix="/api/offers", tags=["offers"])


def _price(value: object) -> Optional[float]:
    try:
        result = float(value)  # type: ignore[arg-type]
    except (TypeError, ValueError):
        return None
    if result < 0 or result != result or result == float("inf"):
        return None
    return result


def _deal_fields(product: ProviderProduct) -> tuple[Optional[float], Optional[float], Optional[str]]:
    """Return (original_price, discount_percentage, offer_text) for a listing."""
    specs = product.specifications or {}
    original = _price(specs.get("list_price"))
    discount = _price(specs.get("discount_percentage"))
    if discount is None and original and original > product.price:
        discount = round((original - product.price) / original * 100, 1)
    raw_text = specs.get("offer_text")
    offer_text = raw_text if isinstance(raw_text, str) and raw_text.strip() else None
    return original, discount, offer_text


def _expires_at(product: ProviderProduct) -> Optional[datetime]:
    raw = (product.specifications or {}).get("offer_expires_at")
    if not raw:
        return None
    try:
        return datetime.fromisoformat(str(raw))
    except (TypeError, ValueError):
        return None


def _is_deal(original: Optional[float], discount: Optional[float], offer_text: Optional[str]) -> bool:
    return bool(offer_text) or (discount is not None and discount > 0)


def _sources(provider_name: str) -> list[str]:
    return [name for name in provider_name.split("+") if name and name != "none"]


@router.get("/search", response_model=OfferSearchResponse)
async def search_offers(
    query: str = Query(min_length=1, max_length=200),
    category: Optional[str] = Query(default=None, max_length=100),
    limit: int = Query(default=20, ge=1, le=50),
) -> OfferSearchResponse:
    """Search the synthetic catalog for discounted deals (sample data, labelled)."""
    registry = get_registry()
    result = await registry.search(
        query=query, category=category, limit=max(limit * 2, 40)
    )
    offers: list[RetailOffer] = []
    for product in result.products:
        original, discount, offer_text = _deal_fields(product)
        # This endpoint is for deals; ordinary listings without a discount
        # are not labelled as offers.
        if not _is_deal(original, discount, offer_text):
            continue
        offers.append(
            RetailOffer(
                product_id=product.provider_product_id,
                title=product.title,
                merchant=product.merchant,
                price=product.price,
                currency=product.currency,
                original_price=original,
                discount_percentage=discount,
                deal_title=offer_text,
                category=product.category,
                description=product.description,
                availability=product.availability,
                product_url=product.product_url,
                image_url=product.image_url,
                source_type=product.source_type,
                is_sample_data=product.is_sample_data,
                last_verified_at=product.last_verified_at,
                expires_at=_expires_at(product),
            )
        )
    offers.sort(key=lambda o: o.discount_percentage or 0.0, reverse=True)
    return OfferSearchResponse(
        query=query,
        offers=offers[:limit],
        providers_queried=_sources(result.provider_name),
        provider_errors=[result.error] if result.error else [],
        as_of=datetime.now(timezone.utc),
    )


@router.get("/featured", response_model=FeaturedOffersResponse)
async def featured_offers(
    limit: int = Query(default=24, ge=1, le=100),
) -> FeaturedOffersResponse:
    """Strongest current discounts in the sample catalog (labelled sample data)."""
    registry = get_registry()
    result = await registry.search(query="", limit=120)

    deals: list[tuple[float, ProviderProduct, Optional[float], Optional[str]]] = []
    for product in result.products:
        original, discount, offer_text = _deal_fields(product)
        if not _is_deal(original, discount, offer_text):
            continue
        deals.append((discount or 0.0, product, original, offer_text))

    deals.sort(key=lambda row: row[0], reverse=True)
    offers = [
        FeaturedOffer(
            id=product.provider_product_id,
            merchant=product.merchant,
            title=product.title,
            description=product.description,
            category=product.category,
            price=product.price,
            currency=product.currency,
            original_price=original,
            discount_percentage=discount,
            deal_title=offer_text,
            url=product.product_url or product.image_url or "",
            image_url=product.image_url,
            availability=product.availability,
            source_type=product.source_type,
            is_sample_data=product.is_sample_data,
            last_verified_at=product.last_verified_at,
            expires_at=_expires_at(product),
        )
        for discount, product, original, offer_text in deals[:limit]
    ]
    return FeaturedOffersResponse(
        offers=offers,
        providers_queried=_sources(result.provider_name),
        provider_errors=[result.error] if result.error else [],
        as_of=datetime.now(timezone.utc),
    )
