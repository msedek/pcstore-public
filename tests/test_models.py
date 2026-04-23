import pytest
from models.category import Category
from models.product import Product
from models.store import Store
from models.product_price import ProductPrice, CONDITION_MAP


@pytest.mark.asyncio(loop_scope="session")
async def test_create_category(db):
    cat = Category(id=3, name="Procesadores", slug="procesadores", build_order=1)
    db.add(cat)
    await db.flush()
    assert cat.id == 3
    assert cat.name == "Procesadores"


@pytest.mark.asyncio(loop_scope="session")
async def test_create_product_with_jsonb_specs(db):
    cat = Category(id=99, name="Test", slug="test-cat")
    db.add(cat)
    await db.flush()

    product = Product(
        id=8914,
        category_id=99,
        name="AMD Ryzen 7 9850X3D",
        slug="amd-ryzen-7-9850x3d",
        brand="AMD",
        specs={"socket_socket_name": "AM5", "core_count_value": 8, "frequency": 4700},
    )
    db.add(product)
    await db.flush()
    assert product.specs["socket_socket_name"] == "AM5"


@pytest.mark.asyncio(loop_scope="session")
async def test_condition_map():
    assert CONDITION_MAP["https://schema.org/NewCondition"] == "new"
    assert CONDITION_MAP["https://schema.org/RefurbishedCondition"] == "refurbished"
    assert CONDITION_MAP["https://schema.org/UsedCondition"] == "open_box"
