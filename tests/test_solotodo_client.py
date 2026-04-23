import pytest
from unittest.mock import AsyncMock, patch

import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'backend'))

from services.solotodo import SolotodoClient


@pytest.mark.asyncio(loop_scope="session")
async def test_fetch_categories():
    mock_data = [
        {"id": 3, "name": "Procesadores", "slug": "procesadores", "budget_ordering": 2},
        {"id": 5, "name": "Placas madre", "slug": "placas_madre", "budget_ordering": 3},
    ]

    client = SolotodoClient(base_url="https://publicapi.solotodo.com", country_id=1)
    with patch.object(client, "_get", new_callable=AsyncMock, return_value=mock_data):
        categories = await client.fetch_categories()

    assert len(categories) == 2
    assert categories[0]["id"] == 3


@pytest.mark.asyncio(loop_scope="session")
async def test_fetch_products_paginated():
    page1 = {
        "count": 3,
        "next": "https://publicapi.solotodo.com/products/?page=2",
        "results": [{"id": 1, "name": "Product 1", "specs": {}}],
    }
    page2 = {
        "count": 3,
        "next": None,
        "results": [
            {"id": 2, "name": "Product 2", "specs": {}},
            {"id": 3, "name": "Product 3", "specs": {}},
        ],
    }

    client = SolotodoClient(base_url="https://publicapi.solotodo.com", country_id=1)
    with patch.object(client, "_get", new_callable=AsyncMock, side_effect=[page1, page2]):
        products = await client.fetch_products(category_id=3)

    assert len(products) == 3
    assert products[2]["id"] == 3


@pytest.mark.asyncio(loop_scope="session")
async def test_fetch_entities_maps_condition():
    entities_response = {
        "count": 1,
        "next": None,
        "results": [{
            "id": 100,
            "product": {"id": 8914, "name": "Test"},
            "store": "https://publicapi.solotodo.com/stores/34/",
            "external_url": "https://tienda.example.com/product/123",
            "sku": "SKU123",
            "condition": "https://schema.org/RefurbishedCondition",
            "active_registry": {
                "normal_price": "600000.00",
                "offer_price": "580000.00",
                "is_available": True,
                "timestamp": "2026-03-30T04:00:00Z",
            },
        }],
    }

    client = SolotodoClient(base_url="https://publicapi.solotodo.com", country_id=1)
    with patch.object(client, "_get", new_callable=AsyncMock, return_value=entities_response):
        entities = await client.fetch_entities(category_id=3)

    assert len(entities) == 1
    assert entities[0]["condition"] == "refurbished"
    assert entities[0]["store_id"] == 34
    assert entities[0]["offer_price"] == 580000.00
