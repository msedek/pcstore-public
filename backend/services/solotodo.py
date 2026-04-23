import re
from typing import Any

import httpx

from models.product_price import CONDITION_MAP


class SolotodoClient:
    def __init__(self, base_url: str, country_id: int, timeout: float = 30.0):
        self.base_url = base_url.rstrip("/")
        self.country_id = country_id
        self.timeout = timeout

    async def _get(self, url: str, params: dict | None = None) -> Any:
        async with httpx.AsyncClient(timeout=self.timeout) as client:
            response = await client.get(url, params=params)
            response.raise_for_status()
            return response.json()

    async def fetch_categories(self) -> list[dict]:
        return await self._get(f"{self.base_url}/categories/")

    async def fetch_stores(self) -> list[dict]:
        return await self._get(f"{self.base_url}/stores/", params={"countries": self.country_id})

    async def fetch_products(self, category_id: int) -> list[dict]:
        results = []
        url = f"{self.base_url}/products/"
        params = {"categories": category_id, "countries": self.country_id, "page_size": 100}

        while url:
            data = await self._get(url, params=params)
            results.extend(data.get("results", []))
            url = data.get("next")
            params = None  # next URL already includes params

        return results

    async def fetch_entities(self, category_id: int) -> list[dict]:
        raw_results = []
        url = f"{self.base_url}/entities/"
        params = {
            "categories": category_id,
            "countries": self.country_id,
            "is_available": "true",
            "page_size": 100,
        }

        while url:
            data = await self._get(url, params=params)
            raw_results.extend(data.get("results", []))
            url = data.get("next")
            params = None

        return [self._parse_entity(e) for e in raw_results if e.get("active_registry")]

    def _parse_entity(self, entity: dict) -> dict:
        registry = entity["active_registry"]
        store_url = entity.get("store", "")
        store_id = self._extract_id_from_url(store_url)
        product = entity.get("product") or {}

        return {
            "entity_id": entity["id"],
            "product_id": product.get("id"),
            "store_id": store_id,
            "external_url": entity.get("external_url", ""),
            "sku": entity.get("sku"),
            "condition": CONDITION_MAP.get(entity.get("condition", ""), "new"),
            "normal_price": float(registry.get("normal_price", 0)),
            "offer_price": float(registry.get("offer_price", 0)),
            "is_available": registry.get("is_available", False),
            "last_checked": registry.get("timestamp"),
        }

    @staticmethod
    def _extract_id_from_url(url: str) -> int | None:
        match = re.search(r"/(\d+)/?$", url)
        return int(match.group(1)) if match else None
