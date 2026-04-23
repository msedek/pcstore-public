import json
from typing import Any

from redis.asyncio import Redis


class CacheService:
    PREFIX = "pcstore"

    def __init__(self, redis: Redis):
        self.redis = redis

    def _key(self, key: str) -> str:
        return f"{self.PREFIX}:{key}"

    async def get(self, key: str) -> Any | None:
        data = await self.redis.get(self._key(key))
        if data is None:
            return None
        return json.loads(data)

    async def set(self, key: str, value: Any, ttl: int = 3600) -> None:
        await self.redis.set(self._key(key), json.dumps(value), ex=ttl)

    async def invalidate(self, pattern: str) -> None:
        full_pattern = self._key(pattern)
        cursor, keys = await self.redis.scan(match=full_pattern)
        if keys:
            await self.redis.delete(*keys)
