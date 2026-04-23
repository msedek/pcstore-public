import asyncio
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


def _parse_dt(val):
    if val is None:
        return None
    if isinstance(val, datetime):
        return val
    try:
        return datetime.fromisoformat(val.replace("Z", "+00:00"))
    except (ValueError, AttributeError):
        return None


@celery.task(name="tasks.sync_prices.sync_prices", bind=True, max_retries=3)
def sync_prices(self):
    loop = asyncio.new_event_loop()
    try:
        return loop.run_until_complete(_sync_prices())
    finally:
        loop.close()


async def _sync_prices():
    engine = create_async_engine(settings.database_url, echo=False)
    session_factory = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

    client = SolotodoClient(base_url=settings.solotodo_api_url, country_id=settings.solotodo_country_id)

    total_synced = 0
    total_skipped = 0
    total_failed_cats = 0
    errors = []

    for cat_id in sorted(PC_CATEGORY_IDS):
        try:
            async with session_factory() as session:
                entities = await client.fetch_entities(category_id=cat_id)
                cat_count = 0

                for entity in entities:
                    if not entity.get("product_id") or not entity.get("store_id"):
                        total_skipped += 1
                        continue

                    try:
                        async with session.begin_nested():
                            await session.execute(
                                text("""
                                    INSERT INTO product_prices (product_id, store_id, normal_price, offer_price, external_url, sku, condition, is_available, last_checked)
                                    VALUES (:product_id, :store_id, :normal_price, :offer_price, :external_url, :sku, :condition, :is_available, :last_checked)
                                    ON CONFLICT (product_id, store_id) DO UPDATE SET
                                        normal_price = EXCLUDED.normal_price,
                                        offer_price = EXCLUDED.offer_price,
                                        external_url = EXCLUDED.external_url,
                                        sku = EXCLUDED.sku,
                                        condition = EXCLUDED.condition,
                                        is_available = EXCLUDED.is_available,
                                        last_checked = EXCLUDED.last_checked
                                """),
                                {
                                    "product_id": entity["product_id"],
                                    "store_id": entity["store_id"],
                                    "normal_price": entity["normal_price"],
                                    "offer_price": entity["offer_price"],
                                    "external_url": entity["external_url"],
                                    "sku": entity.get("sku"),
                                    "condition": entity["condition"],
                                    "is_available": entity["is_available"],
                                    "last_checked": _parse_dt(entity.get("last_checked")) or datetime.now(timezone.utc),
                                },
                            )
                        cat_count += 1
                    except Exception:
                        total_skipped += 1

                await session.commit()
                total_synced += cat_count
                logger.info(f"Category {cat_id}: synced {cat_count} prices, skipped {total_skipped}")

        except Exception as e:
            total_failed_cats += 1
            err_msg = f"Category {cat_id}: {type(e).__name__}: {str(e)[:200]}"
            errors.append(err_msg)
            logger.error(err_msg)

    async with session_factory() as session:
        log = SyncLog(
            sync_type="price_update",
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
    return {"synced": total_synced, "skipped": total_skipped, "failed_cats": total_failed_cats}
