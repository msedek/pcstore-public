from fastapi import APIRouter, Depends, Query, HTTPException
from sqlalchemy import select, func
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from models.product import Product
from models.product_price import ProductPrice
from models.store import Store
from schemas.product import ProductListItem, ProductDetail, PriceOut

router = APIRouter()


@router.get("/api/products/compare", response_model=list[ProductDetail])
async def compare_products(ids: str = Query(..., description="Comma-separated product IDs"), db: AsyncSession = Depends(get_db)):
    product_ids = [int(x.strip()) for x in ids.split(",") if x.strip().isdigit()]
    if len(product_ids) < 2 or len(product_ids) > 4:
        raise HTTPException(status_code=400, detail="Provide 2-4 product IDs")

    results = []
    for pid in product_ids:
        result = await db.execute(select(Product).where(Product.id == pid))
        product = result.scalar_one_or_none()
        if not product:
            continue

        price_stmt = (
            select(ProductPrice, Store)
            .join(Store, ProductPrice.store_id == Store.id)
            .where(ProductPrice.product_id == pid)
            .where(ProductPrice.is_available == True)
            .order_by(ProductPrice.offer_price)
        )
        price_results = await db.execute(price_stmt)

        prices = [
            PriceOut(
                store_id=price.store_id, store_name=store.name, logo_url=store.logo_url,
                normal_price=float(price.normal_price), offer_price=float(price.offer_price),
                external_url=price.external_url, condition=price.condition,
                is_available=price.is_available, last_checked=price.last_checked,
            )
            for price, store in price_results.all()
        ]

        results.append(ProductDetail(
            id=product.id, name=product.name, slug=product.slug, brand=product.brand,
            picture_url=product.picture_url, description=product.description,
            category_id=product.category_id, specs=product.specs,
            passmark_score=product.passmark_score, cinebench_s=product.cinebench_s,
            cinebench_m=product.cinebench_m, prices=prices,
        ))

    return results


@router.get("/api/products", response_model=list[ProductListItem])
async def list_products(
    category: int | None = None,
    brand: str | None = None,
    min_price: float | None = None,
    max_price: float | None = None,
    search: str | None = None,
    sort: str = "offer_price",
    page: int = Query(1, ge=1),
    page_size: int = Query(50, ge=1, le=200),
    db: AsyncSession = Depends(get_db),
):
    price_sub = (
        select(
            ProductPrice.product_id,
            func.min(ProductPrice.offer_price).label("best_offer_price"),
            func.min(ProductPrice.normal_price).label("best_normal_price"),
            func.count(ProductPrice.store_id).label("store_count"),
        )
        .where(ProductPrice.is_available == True)
        .group_by(ProductPrice.product_id)
        .subquery()
    )

    stmt = (
        select(Product, price_sub.c.best_offer_price, price_sub.c.best_normal_price, price_sub.c.store_count)
        .outerjoin(price_sub, Product.id == price_sub.c.product_id)
    )

    if category:
        stmt = stmt.where(Product.category_id == category)
    if brand:
        stmt = stmt.where(Product.brand.ilike(f"%{brand}%"))
    if search:
        stmt = stmt.where(Product.name.ilike(f"%{search}%"))
    if min_price is not None:
        stmt = stmt.where(price_sub.c.best_offer_price >= min_price)
    if max_price is not None:
        stmt = stmt.where(price_sub.c.best_offer_price <= max_price)

    stmt = stmt.where(price_sub.c.store_count > 0)

    if sort == "offer_price":
        stmt = stmt.order_by(price_sub.c.best_offer_price.asc().nulls_last())
    elif sort == "-offer_price":
        stmt = stmt.order_by(price_sub.c.best_offer_price.desc().nulls_last())
    elif sort == "passmark":
        stmt = stmt.order_by(Product.passmark_score.desc().nulls_last())
    elif sort == "name":
        stmt = stmt.order_by(Product.name)

    offset = (page - 1) * page_size
    stmt = stmt.offset(offset).limit(page_size)

    results = await db.execute(stmt)
    items = []
    for product, best_offer, best_normal, store_count in results.all():
        items.append(ProductListItem(
            id=product.id,
            name=product.name,
            slug=product.slug,
            brand=product.brand,
            picture_url=product.picture_url,
            category_id=product.category_id,
            passmark_score=product.passmark_score,
            best_offer_price=float(best_offer) if best_offer else None,
            best_normal_price=float(best_normal) if best_normal else None,
            store_count=store_count or 0,
            specs_summary=_extract_specs_summary(product.specs, product.category_id),
        ))

    return items


@router.get("/api/products/{product_id}", response_model=ProductDetail)
async def get_product(product_id: int, db: AsyncSession = Depends(get_db)):
    result = await db.execute(select(Product).where(Product.id == product_id))
    product = result.scalar_one_or_none()
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")

    price_stmt = (
        select(ProductPrice, Store)
        .join(Store, ProductPrice.store_id == Store.id)
        .where(ProductPrice.product_id == product_id)
        .where(ProductPrice.is_available == True)
        .order_by(ProductPrice.offer_price)
    )
    price_results = await db.execute(price_stmt)

    prices = [
        PriceOut(
            store_id=price.store_id,
            store_name=store.name,
            logo_url=store.logo_url,
            normal_price=float(price.normal_price),
            offer_price=float(price.offer_price),
            external_url=price.external_url,
            condition=price.condition,
            is_available=price.is_available,
            last_checked=price.last_checked,
        )
        for price, store in price_results.all()
    ]

    return ProductDetail(
        id=product.id, name=product.name, slug=product.slug, brand=product.brand,
        picture_url=product.picture_url, description=product.description,
        category_id=product.category_id, specs=product.specs,
        passmark_score=product.passmark_score, cinebench_s=product.cinebench_s,
        cinebench_m=product.cinebench_m, prices=prices,
    )


@router.get("/api/products/{product_id}/prices", response_model=list[PriceOut])
async def get_product_prices(product_id: int, db: AsyncSession = Depends(get_db)):
    stmt = (
        select(ProductPrice, Store)
        .join(Store, ProductPrice.store_id == Store.id)
        .where(ProductPrice.product_id == product_id)
        .where(ProductPrice.is_available == True)
        .order_by(ProductPrice.offer_price)
    )
    results = await db.execute(stmt)

    return [
        PriceOut(
            store_id=price.store_id, store_name=store.name, logo_url=store.logo_url,
            normal_price=float(price.normal_price), offer_price=float(price.offer_price),
            external_url=price.external_url, condition=price.condition,
            is_available=price.is_available, last_checked=price.last_checked,
        )
        for price, store in results.all()
    ]


SPECS_SUMMARY_FIELDS = {
    3: ["socket_socket_name", "core_count_value", "thread_count_value", "frequency", "max_turbo_frequency", "tdp"],
    5: ["chipset_northbridge_name", "chipset_northbridge_family_socket_socket_name", "memory_slots_mtype_itype_type_name", "memory_slots_quantity", "format_format_name"],
    7: ["memory_slots_mtype_itype_type_name", "memory_slots_mtype_itype_format_name"],
    2: ["gpu_model_name", "memory_quantity_value", "memory_type_name", "tdp"],
    8: ["capacity_value", "type_name"],
    39: ["capacity_value", "interface_name"],
    9: ["wattage_value", "certification_name", "modularity_name"],
    10: ["format_format_name", "max_gpu_length", "max_cooler_height"],
    12: ["type_name", "height"],
    4: ["panel_type_name", "size_value", "resolution_name", "refresh_rate_value"],
}


def _extract_specs_summary(specs: dict, category_id: int) -> dict:
    fields = SPECS_SUMMARY_FIELDS.get(category_id, [])
    return {f: specs.get(f) for f in fields if specs.get(f) is not None}
