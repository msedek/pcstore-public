from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from models.sync_log import SyncLog
from schemas.sync import SyncStatusOut

router = APIRouter()


@router.get("/api/sync/status", response_model=list[SyncStatusOut])
async def sync_status(limit: int = 10, db: AsyncSession = Depends(get_db)):
    stmt = select(SyncLog).order_by(SyncLog.started_at.desc()).limit(limit)
    results = await db.execute(stmt)
    return [SyncStatusOut.model_validate(log) for log in results.scalars().all()]


@router.post("/api/sync/trigger")
async def trigger_sync(sync_type: str = "all"):
    from tasks.sync_categories import sync_categories
    from tasks.sync_stores import sync_stores
    from tasks.sync_products import sync_products
    from tasks.sync_prices import sync_prices

    tasks = []
    if sync_type in ("all", "categories"):
        tasks.append(sync_categories.delay())
    if sync_type in ("all", "stores"):
        tasks.append(sync_stores.delay())
    if sync_type in ("all", "products"):
        tasks.append(sync_products.delay())
    if sync_type in ("all", "prices"):
        tasks.append(sync_prices.delay())

    return {"triggered": len(tasks), "sync_type": sync_type}
