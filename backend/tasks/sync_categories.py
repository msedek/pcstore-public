import asyncio
import json
from datetime import datetime, timezone

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

from celery_app import celery
from config import settings
from models.sync_log import SyncLog
from services.solotodo import SolotodoClient

PC_CATEGORY_IDS = {2, 3, 4, 5, 7, 8, 9, 10, 12, 39, 40, 41}

BUILD_ORDER = {3: 1, 5: 2, 7: 3, 2: 4, 8: 5, 39: 5, 9: 6, 10: 7, 12: 8, 4: 8, 40: 8, 41: 8}


@celery.task(name="tasks.sync_categories.sync_categories", bind=True, max_retries=3)
def sync_categories(self):
    loop = asyncio.new_event_loop()
    try:
        return loop.run_until_complete(_sync_categories())
    finally:
        loop.close()


async def _sync_categories():
    engine = create_async_engine(settings.database_url, echo=False)
    session_factory = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)

    client = SolotodoClient(base_url=settings.solotodo_api_url, country_id=settings.solotodo_country_id)

    async with session_factory() as session:
        log = SyncLog(sync_type="categories", status="running", started_at=datetime.now(timezone.utc))
        session.add(log)
        await session.flush()

        try:
            categories = await client.fetch_categories()
            synced = 0

            for cat in categories:
                if cat["id"] not in PC_CATEGORY_IDS:
                    continue

                await session.execute(
                    text("""
                        INSERT INTO categories (id, name, slug, build_order)
                        VALUES (:id, :name, :slug, :build_order)
                        ON CONFLICT (id) DO UPDATE SET
                            name = EXCLUDED.name,
                            slug = EXCLUDED.slug,
                            build_order = EXCLUDED.build_order,
                            updated_at = NOW()
                    """),
                    {
                        "id": cat["id"],
                        "name": cat["name"],
                        "slug": cat["slug"],
                        "build_order": BUILD_ORDER.get(cat["id"]),
                    },
                )
                synced += 1

            log.status = "success"
            log.items_synced = synced
            log.finished_at = datetime.now(timezone.utc)
            await session.commit()
            return {"synced": synced}

        except Exception as e:
            log.status = "failed"
            log.error_detail = str(e)
            log.finished_at = datetime.now(timezone.utc)
            await session.commit()
            raise

    await engine.dispose()
