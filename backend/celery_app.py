from celery import Celery
from celery.schedules import crontab

from config import settings

celery = Celery("pcstore", broker=settings.redis_url)

celery.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="America/Santiago",
    enable_utc=True,
    task_track_started=True,
    task_acks_late=True,
    worker_prefetch_multiplier=1,
)

celery.conf.beat_schedule = {
    "sync-categories-weekly": {
        "task": "tasks.sync_categories.sync_categories",
        "schedule": crontab(hour=3, minute=0, day_of_week="monday"),
    },
    "sync-stores-weekly": {
        "task": "tasks.sync_stores.sync_stores",
        "schedule": crontab(hour=3, minute=30, day_of_week="monday"),
    },
    "sync-products-daily": {
        "task": "tasks.sync_products.sync_products",
        "schedule": crontab(hour=4, minute=0),
    },
    "sync-prices-6h": {
        "task": "tasks.sync_prices.sync_prices",
        "schedule": crontab(hour="0,6,12,18", minute=0),
    },
}

celery.conf.include = [
    "tasks.sync_categories",
    "tasks.sync_stores",
    "tasks.sync_products",
    "tasks.sync_prices",
]
