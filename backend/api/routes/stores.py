from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from models.store import Store
from schemas.store import StoreOut

router = APIRouter()


@router.get("/api/stores", response_model=list[StoreOut])
async def list_stores(active_only: bool = True, db: AsyncSession = Depends(get_db)):
    stmt = select(Store).order_by(Store.name)
    if active_only:
        stmt = stmt.where(Store.is_active == True)
    results = await db.execute(stmt)
    return [StoreOut.model_validate(s) for s in results.scalars().all()]
