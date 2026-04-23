from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from models.build import Build, BuildItem
from models.product import Product
from models.product_price import ProductPrice
from models.store import Store
from models.category import Category
from schemas.build import BuildCreate, BuildOut, BuildItemOut

router = APIRouter()


@router.post("/api/builds", response_model=BuildOut)
async def create_build(data: BuildCreate, db: AsyncSession = Depends(get_db)):
    build = Build(
        name=data.name,
        use_case=data.use_case,
        budget=data.budget,
        session_id=data.session_id,
    )
    db.add(build)
    await db.flush()

    for item in data.items:
        build_item = BuildItem(
            build_id=build.id,
            product_id=item.product_id,
            store_id=item.store_id,
            category_id=item.category_id,
            price_at_add=item.price_at_add,
        )
        db.add(build_item)

    await db.commit()
    return await _build_to_out(build, db)


@router.get("/api/builds/{share_token}", response_model=BuildOut)
async def get_build(share_token: str, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Build).where(Build.share_token == share_token))
    build = result.scalar_one_or_none()
    if not build:
        raise HTTPException(status_code=404, detail="Build not found")
    return await _build_to_out(build, db)


async def _build_to_out(build: Build, db: AsyncSession) -> BuildOut:
    stmt = (
        select(BuildItem, Product, Store, Category)
        .join(Product, BuildItem.product_id == Product.id)
        .join(Store, BuildItem.store_id == Store.id)
        .join(Category, BuildItem.category_id == Category.id)
        .where(BuildItem.build_id == build.id)
        .order_by(Category.build_order.nulls_last())
    )
    results = await db.execute(stmt)

    items = []
    total = 0.0
    for bi, product, store, category in results.all():
        price_result = await db.execute(
            select(ProductPrice.condition, ProductPrice.external_url)
            .where(ProductPrice.product_id == bi.product_id, ProductPrice.store_id == bi.store_id)
        )
        price_data = price_result.first()

        items.append(BuildItemOut(
            id=bi.id,
            product_id=product.id,
            product_name=product.name,
            store_id=store.id,
            store_name=store.name,
            category_id=category.id,
            category_name=category.name,
            price_at_add=float(bi.price_at_add),
            condition=price_data.condition if price_data else "new",
            external_url=price_data.external_url if price_data else "",
        ))
        total += float(bi.price_at_add)

    return BuildOut(
        id=build.id,
        name=build.name,
        share_token=build.share_token,
        use_case=build.use_case,
        budget=float(build.budget) if build.budget else None,
        is_ai_generated=build.is_ai_generated,
        total_price=total,
        items=items,
        created_at=build.created_at,
    )
