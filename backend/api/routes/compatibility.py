from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from database import get_db
from models.compatibility_rule import CompatibilityRule
from schemas.compatibility import (
    CompatibilityCheckRequest,
    CompatibilityCheckResult,
    CompatibilityRuleOut,
)
from services.compatibility import check_compatibility

router = APIRouter(prefix="/api/compatibility", tags=["compatibility"])


@router.get("/rules", response_model=list[CompatibilityRuleOut])
async def list_rules(db: AsyncSession = Depends(get_db)):
    """List all compatibility rules."""
    result = await db.execute(
        select(CompatibilityRule).order_by(CompatibilityRule.priority.desc())
    )
    return result.scalars().all()


@router.post("/check", response_model=CompatibilityCheckResult)
async def check(
    body: CompatibilityCheckRequest,
    db: AsyncSession = Depends(get_db),
):
    """Check compatibility between a list of products."""
    if not body.product_ids:
        raise HTTPException(status_code=422, detail="product_ids must not be empty")
    return await check_compatibility(body.product_ids, db)
