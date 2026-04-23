import uuid

from nanoid import generate as nanoid
from sqlalchemy import String, Numeric, Boolean, DateTime, ForeignKey, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship
from sqlalchemy.sql import func

from database import Base


def generate_share_token() -> str:
    return nanoid(size=12)


class Build(Base):
    __tablename__ = "builds"

    id: Mapped[uuid.UUID] = mapped_column(Uuid, primary_key=True, default=uuid.uuid4)
    name: Mapped[str | None] = mapped_column(String, nullable=True)
    share_token: Mapped[str] = mapped_column(String(12), unique=True, default=generate_share_token)
    use_case: Mapped[str | None] = mapped_column(String, nullable=True)
    budget: Mapped[float | None] = mapped_column(Numeric(12, 2), nullable=True)
    is_ai_generated: Mapped[bool] = mapped_column(Boolean, default=False)
    session_id: Mapped[str] = mapped_column(String, nullable=False)
    created_at: Mapped[DateTime] = mapped_column(DateTime(timezone=True), server_default=func.now())
    updated_at: Mapped[DateTime] = mapped_column(DateTime(timezone=True), server_default=func.now(), onupdate=func.now())
    exported_at: Mapped[DateTime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    items: Mapped[list["BuildItem"]] = relationship(back_populates="build", cascade="all, delete-orphan")


class BuildItem(Base):
    __tablename__ = "build_items"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    build_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("builds.id", ondelete="CASCADE"), nullable=False)
    product_id: Mapped[int] = mapped_column(ForeignKey("products.id"), nullable=False)
    store_id: Mapped[int] = mapped_column(ForeignKey("stores.id"), nullable=False)
    category_id: Mapped[int] = mapped_column(ForeignKey("categories.id"), nullable=False)
    price_at_add: Mapped[float] = mapped_column(Numeric(12, 2), nullable=False)
    added_at: Mapped[DateTime] = mapped_column(DateTime(timezone=True), server_default=func.now())

    build: Mapped["Build"] = relationship(back_populates="items")
