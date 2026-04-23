import asyncio
import json
import logging
from datetime import datetime, timezone

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from celery_app import celery
from config import settings
from models.sync_log import SyncLog
from services.solotodo import SolotodoClient
from tasks.sync_categories import PC_CATEGORY_IDS

logger = logging.getLogger(__name__)


@celery.task(name="tasks.sync_products.sync_products", bind=True, max_retries=3)
def sync_products(self):
    loop = asyncio.new_event_loop()
    try:
        return loop.run_until_complete(_sync_products())
    finally:
        loop.close()


async def _sync_products():
    engine = create_async_engine(settings.database_url, echo=False)
    session_factory = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

    client = SolotodoClient(base_url=settings.solotodo_api_url, country_id=settings.solotodo_country_id)

    total_synced = 0
    total_failed_cats = 0
    errors = []

    for cat_id in sorted(PC_CATEGORY_IDS):
        try:
            async with session_factory() as session:
                products = await client.fetch_products(category_id=cat_id)
                cat_count = 0

                for product in products:
                    specs = product.get("specs", {})
                    await session.execute(
                        text("""
                            INSERT INTO products (id, category_id, name, slug, brand, picture_url, description, specs, passmark_score, cinebench_s, cinebench_m)
                            VALUES (:id, :category_id, :name, :slug, :brand, :picture_url, :description, CAST(:specs AS jsonb), :passmark, :cinebench_s, :cinebench_m)
                            ON CONFLICT (id) DO UPDATE SET
                                name = EXCLUDED.name,
                                slug = EXCLUDED.slug,
                                brand = EXCLUDED.brand,
                                picture_url = EXCLUDED.picture_url,
                                description = EXCLUDED.description,
                                specs = EXCLUDED.specs,
                                passmark_score = EXCLUDED.passmark_score,
                                cinebench_s = EXCLUDED.cinebench_s,
                                cinebench_m = EXCLUDED.cinebench_m,
                                updated_at = NOW()
                        """),
                        {
                            "id": product["id"],
                            "category_id": cat_id,
                            "name": product["name"],
                            "slug": f"{product.get('slug', 'product')}-{product['id']}",
                            "brand": _extract_brand(specs),
                            "picture_url": product.get("picture_url"),
                            "description": product.get("description"),
                            "specs": json.dumps(specs, ensure_ascii=False),
                            "passmark": specs.get("passmark_score"),
                            "cinebench_s": specs.get("cinebench_r20_single_score"),
                            "cinebench_m": specs.get("cinebench_r20_multi_score"),
                        },
                    )
                    cat_count += 1

                await session.commit()
                total_synced += cat_count
                logger.info(f"Category {cat_id}: synced {cat_count} products")

        except Exception as e:
            total_failed_cats += 1
            err_msg = f"Category {cat_id}: {type(e).__name__}: {str(e)[:200]}"
            errors.append(err_msg)
            logger.error(err_msg)

    # Write sync log in a separate session
    async with session_factory() as session:
        log = SyncLog(
            sync_type="product_full",
            status="success" if total_failed_cats == 0 else "partial",
            items_synced=total_synced,
            items_failed=total_failed_cats,
            started_at=datetime.now(timezone.utc),
            finished_at=datetime.now(timezone.utc),
            error_detail="\n".join(errors)[:2000] if errors else None,
        )
        session.add(log)
        await session.commit()

    await engine.dispose()
    return {"synced": total_synced, "failed": total_failed_cats}


def _extract_brand(specs: dict) -> str | None:
    return specs.get("brand_unicode") or specs.get("line_family_brand_brand_name")
