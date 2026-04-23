import json
import pytest
from unittest.mock import AsyncMock

import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'backend'))

from services.cache import CacheService


@pytest.mark.asyncio(loop_scope="session")
async def test_get_returns_cached_value():
    mock_redis = AsyncMock()
    mock_redis.get.return_value = json.dumps({"id": 1, "name": "test"})
    cache = CacheService(mock_redis)
    result = await cache.get("products:3")
    assert result == {"id": 1, "name": "test"}
    mock_redis.get.assert_called_once_with("pcstore:products:3")


@pytest.mark.asyncio(loop_scope="session")
async def test_get_returns_none_on_miss():
    mock_redis = AsyncMock()
    mock_redis.get.return_value = None
    cache = CacheService(mock_redis)
    result = await cache.get("products:3")
    assert result is None


@pytest.mark.asyncio(loop_scope="session")
async def test_set_with_ttl():
    mock_redis = AsyncMock()
    cache = CacheService(mock_redis)
    await cache.set("products:3", [{"id": 1}], ttl=3600)
    mock_redis.set.assert_called_once_with("pcstore:products:3", json.dumps([{"id": 1}]), ex=3600)


@pytest.mark.asyncio(loop_scope="session")
async def test_invalidate_pattern():
    mock_redis = AsyncMock()
    mock_redis.scan.return_value = (0, [b"pcstore:products:3", b"pcstore:products:5"])
    cache = CacheService(mock_redis)
    await cache.invalidate("products:*")
    mock_redis.delete.assert_called_once_with(b"pcstore:products:3", b"pcstore:products:5")
