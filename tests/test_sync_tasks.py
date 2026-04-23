import pytest
from unittest.mock import AsyncMock, patch

import sys, os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'backend'))

from tasks.sync_categories import PC_CATEGORY_IDS, BUILD_ORDER


def test_pc_category_ids_contains_expected():
    assert 3 in PC_CATEGORY_IDS   # Procesadores
    assert 5 in PC_CATEGORY_IDS   # Placas madre
    assert 2 in PC_CATEGORY_IDS   # Tarjetas de video
    assert 7 in PC_CATEGORY_IDS   # RAM
    assert 10 in PC_CATEGORY_IDS  # Gabinetes


def test_build_order_mapping():
    assert BUILD_ORDER[3] == 1   # CPU first
    assert BUILD_ORDER[5] == 2   # Mobo second
    assert BUILD_ORDER[7] == 3   # RAM third
    assert BUILD_ORDER[2] == 4   # GPU fourth
