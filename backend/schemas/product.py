from pydantic import BaseModel
from datetime import datetime


class PriceOut(BaseModel):
    store_id: int
    store_name: str
    logo_url: str | None
    normal_price: float
    offer_price: float
    external_url: str
    condition: str
    is_available: bool
    last_checked: datetime

    model_config = {"from_attributes": True}


class ProductListItem(BaseModel):
    id: int
    name: str
    slug: str
    brand: str | None
    picture_url: str | None
    category_id: int
    passmark_score: int | None
    best_offer_price: float | None
    best_normal_price: float | None
    store_count: int
    specs_summary: dict

    model_config = {"from_attributes": True}


class ProductDetail(BaseModel):
    id: int
    name: str
    slug: str
    brand: str | None
    picture_url: str | None
    description: str | None
    category_id: int
    specs: dict
    passmark_score: int | None
    cinebench_s: int | None
    cinebench_m: int | None
    prices: list[PriceOut]

    model_config = {"from_attributes": True}


class CategoryOut(BaseModel):
    id: int
    name: str
    slug: str
    build_order: int | None
    product_count: int = 0

    model_config = {"from_attributes": True}
