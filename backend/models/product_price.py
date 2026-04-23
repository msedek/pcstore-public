from sqlalchemy import Integer, String, Numeric, Boolean, DateTime, ForeignKey, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql import func
from typing import TYPE_CHECKING

from database import Base

if TYPE_CHECKING:
    from models.product import Product
    from models.store import Store

CONDITION_MAP = {
    "https://schema.org/NewCondition": "new",
    "https://schema.org/RefurbishedCondition": "refurbished",
    "https://schema.org/UsedCondition": "open_box",
}


class ProductPrice(Base):
    __tablename__ = "product_prices"
    __table_args__ = (UniqueConstraint("product_id", "store_id"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    product_id: Mapped[int] = mapped_column(ForeignKey("products.id"), nullable=False)
    store_id: Mapped[int] = mapped_column(ForeignKey("stores.id"), nullable=False)
    normal_price: Mapped[float] = mapped_column(Numeric(12, 2), nullable=False)
    offer_price: Mapped[float] = mapped_column(Numeric(12, 2), nullable=False)
    external_url: Mapped[str] = mapped_column(String, nullable=False)
    sku: Mapped[str | None] = mapped_column(String, nullable=True)
    condition: Mapped[str] = mapped_column(String, default="new")
    is_available: Mapped[bool] = mapped_column(Boolean, default=True)
    last_checked: Mapped[DateTime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    product: Mapped["Product"] = relationship(back_populates="prices")
    store: Mapped["Store"] = relationship(back_populates="prices")
