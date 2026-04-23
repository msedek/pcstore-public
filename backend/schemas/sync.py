from pydantic import BaseModel
from datetime import datetime


class SyncStatusOut(BaseModel):
    id: int
    sync_type: str
    status: str
    items_synced: int
    items_failed: int
    started_at: datetime
    finished_at: datetime | None
    error_detail: str | None

    model_config = {"from_attributes": True}
