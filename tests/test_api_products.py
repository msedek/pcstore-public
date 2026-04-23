import pytest
import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'backend'))

from models.category import Category
from models.product import Product
from models.store import Store
from models.product_price import ProductPrice


@pytest.mark.asyncio(loop_scope="session")
async def test_list_products_empty(client):
    response = await client.get("/api/products")
    assert response.status_code == 200
    assert response.json() == []


@pytest.mark.asyncio(loop_scope="session")
async def test_list_products_with_prices(client, db):
    cat = Category(id=3, name="Procesadores", slug="procesadores-prod-test", build_order=1)
    db.add(cat)
    await db.flush()

    product = Product(
        id=100, category_id=3, name="Test CPU", slug="test-cpu-prod",
        brand="AMD", specs={"socket_socket_name": "AM5", "core_count_value": 8},
    )
    db.add(product)
    store = Store(id=10, name="TestStore", is_active=True)
    db.add(store)
    await db.flush()

    price = ProductPrice(
        product_id=100, store_id=10, normal_price=600000, offer_price=580000,
        external_url="https://test.cl/product", is_available=True,
    )
    db.add(price)
    await db.flush()

    response = await client.get("/api/products?category=3")
    assert response.status_code == 200
    data = response.json()
    assert len(data) == 1
    assert data[0]['name'] == 'Test CPU'
    assert data[0]['best_offer_price'] == 580000


@pytest.mark.asyncio(loop_scope="session")
async def test_get_product_not_found(client):
    response = await client.get("/api/products/99999")
    assert response.status_code == 404
