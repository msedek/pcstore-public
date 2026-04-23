import asyncio
from datetime import datetime, timezone

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from celery_app import celery
from config import settings
from models.sync_log import SyncLog
from services.solotodo import SolotodoClient


def _parse_dt(val):
    if val is None:
        return None
    if isinstance(val, datetime):
        return val
    try:
        return datetime.fromisoformat(val.replace("Z", "+00:00"))
    except (ValueError, AttributeError):
        return None


@celery.task(name="tasks.sync_stores.sync_stores", bind=True, max_retries=3)
def sync_stores(self):
    loop = asyncio.new_event_loop()
    try:
        return loop.run_until_complete(_sync_stores())
    finally:
        loop.close()


async def _sync_stores():
    engine = create_async_engine(settings.database_url, echo=False)
    session_factory = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

    client = SolotodoClient(base_url=settings.solotodo_api_url, country_id=settings.solotodo_country_id)

    async with session_factory() as session:
        log = SyncLog(sync_type="stores", status="running", started_at=datetime.now(timezone.utc))
        session.add(log)
        await session.flush()

        try:
            stores = await client.fetch_stores()
            synced = 0

            for store in stores:
                await session.execute(
                    text("""
                        INSERT INTO stores (id, name, logo_url, preferred_payment, last_scraped_at, is_active, cart_supported)
                        VALUES (:id, :name, :logo_url, :preferred_payment, :last_scraped_at, true, false)
                        ON CONFLICT (id) DO UPDATE SET
                            name = EXCLUDED.name,
                            logo_url = EXCLUDED.logo_url,
                            preferred_payment = EXCLUDED.preferred_payment,
                            last_scraped_at = EXCLUDED.last_scraped_at,
                            is_active = true
                    """),
                    {
                        "id": store["id"],
                        "name": store["name"],
                        "logo_url": store.get("logo"),
                        "preferred_payment": store.get("preferred_payment_method"),
                        "last_scraped_at": _parse_dt(store.get("last_activation")),
                    },
                )
                synced += 1

            log.status = "success"
            log.items_synced = synced
            log.finished_at = datetime.now(timezone.utc)
            await session.commit()
            return {"synced": synced}

        except Exception as e:
            await session.rollback()
            async with session_factory() as err_session:
                err_log = SyncLog(
                    sync_type="stores", status="failed",
                    started_at=log.started_at,
                    finished_at=datetime.now(timezone.utc),
                    error_detail=str(e)[:2000],
                )
                err_session.add(err_log)
                await err_session.commit()
            raise

    await engine.dispose()
