from pydantic import BaseModel
from datetime import datetime
import uuid


class BuildItemIn(BaseModel):
    product_id: int
    store_id: int
    category_id: int
    price_at_add: float


class BuildItemOut(BaseModel):
    id: int
    product_id: int
    product_name: str
    store_id: int
    store_name: str
    category_id: int
    category_name: str
    price_at_add: float
    condition: str
    external_url: str

    model_config = {"from_attributes": True}


class BuildCreate(BaseModel):
    name: str | None = None
    use_case: str | None = None
    budget: float | None = None
    session_id: str
    items: list[BuildItemIn] = []


class BuildOut(BaseModel):
    id: uuid.UUID
    name: str | None
    share_token: str
    use_case: str | None
    budget: float | None
    is_ai_generated: bool
    total_price: float
    items: list[BuildItemOut]
    created_at: datetime

    model_config = {"from_attributes": True}
