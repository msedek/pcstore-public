from pydantic import BaseModel


class StoreOut(BaseModel):
    id: int
    name: str
    logo_url: str | None
    preferred_payment: str | None
    website_url: str | None
    phone: str | None
    email: str | None
    is_active: bool
    cart_supported: bool

    model_config = {"from_attributes": True}
