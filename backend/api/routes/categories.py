from fastapi import APIRouter, Depends
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from models.category import Category
from models.product import Product
from schemas.product import CategoryOut

router = APIRouter()


@router.get("/api/categories", response_model=list[CategoryOut])
async def list_categories(db: AsyncSession = Depends(get_db)):
    stmt = (
        select(
            Category,
            func.count(Product.id).label("product_count"),
        )
        .outerjoin(Product, Product.category_id == Category.id)
        .group_by(Category.id)
        .order_by(Category.build_order.nulls_last(), Category.name)
    )
    results = await db.execute(stmt)

    return [
        CategoryOut(
            id=cat.id,
            name=cat.name,
            slug=cat.slug,
            build_order=cat.build_order,
            product_count=count,
        )
        for cat, count in results.all()
    ]
