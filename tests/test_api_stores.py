import pytest
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), "..", "backend"))

from models.store import Store


@pytest.mark.asyncio(loop_scope="session")
async def test_list_stores_empty(client):
    response = await client.get("/api/stores")
    assert response.status_code == 200
    assert response.json() == []


@pytest.mark.asyncio(loop_scope="session")
async def test_list_stores_returns_active(client, db):
    store = Store(id=1, name="PC Factory", is_active=True)
    db.add(store)
    await db.flush()

    response = await client.get("/api/stores")
    assert response.status_code == 200
    data = response.json()
    assert len(data) == 1
    assert data[0]["name"] == "PC Factory"
