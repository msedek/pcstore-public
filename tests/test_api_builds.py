import pytest
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'backend'))

from models.category import Category
from models.product import Product
from models.store import Store
from models.product_price import ProductPrice


@pytest.mark.asyncio(loop_scope="session")
async def test_create_build(client, db):
    cat = Category(id=3, name="Procesadores", slug="proc-build-test2", build_order=1)
    db.add(cat)
    product = Product(id=200, category_id=3, name="Test CPU", slug="test-cpu-build2", specs={})
    db.add(product)
    store = Store(id=20, name="TestStore2", is_active=True)
    db.add(store)
    await db.flush()

    price = ProductPrice(
        product_id=200, store_id=20, normal_price=500000, offer_price=480000,
        external_url="https://test.cl/cpu", is_available=True,
    )
    db.add(price)
    await db.flush()

    response = await client.post("/api/builds", json={
        "name": "Mi PC Gamer",
        "session_id": "test-session-123",
        "items": [{"product_id": 200, "store_id": 20, "category_id": 3, "price_at_add": 480000}],
    })
    assert response.status_code == 200
    data = response.json()
    assert data["name"] == "Mi PC Gamer"
    assert data["total_price"] == 480000
    assert len(data["items"]) == 1
    assert len(data["share_token"]) == 12


@pytest.mark.asyncio(loop_scope="session")
async def test_get_build_by_share_token_not_found(client):
    response = await client.get("/api/builds/nonexistent12")
    assert response.status_code == 404
