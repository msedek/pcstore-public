"""
Unit tests for the compatibility engine.
9 tests covering rule evaluation, edge cases, and API endpoints.
"""
import sys
import os
sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'backend'))

import pytest

from models.category import Category
from models.compatibility_rule import CompatibilityRule
from models.product import Product
from services.compatibility import _get_spec_value, _values_match, check_compatibility


# ---------------------------------------------------------------------------
# Pure-logic unit tests (no DB)
# ---------------------------------------------------------------------------


def test_get_spec_value_present():
    specs = {"socket_unicode": "AM4", "core_count_value": 8}
    assert _get_spec_value(specs, "socket_unicode") == "AM4"


def test_get_spec_value_missing():
    assert _get_spec_value({}, "socket_unicode") is None


def test_values_match_exact_true():
    assert _values_match("exact", "AM4", "AM4") is True


def test_values_match_exact_false():
    assert _values_match("exact", "AM4", "AM5") is False


def test_values_match_exact_case_insensitive():
    assert _values_match("exact", "am4", "AM4") is True


def test_values_match_none_treated_as_compatible():
    # Missing data should NOT produce an issue
    assert _values_match("exact", None, "AM4") is True
    assert _values_match("exact", "AM4", None) is True


def test_values_match_contains_true():
    assert _values_match("contains", "DDR4-3200", "DDR4") is True


def test_values_match_contains_false():
    assert _values_match("contains", "DDR5-4800", "DDR4") is False


# ---------------------------------------------------------------------------
# Integration test with real DB (uses conftest fixtures)
# ---------------------------------------------------------------------------


@pytest.mark.asyncio(loop_scope="session")
async def test_check_compatibility_socket_mismatch(db):
    """
    CPU with socket AM4 + Motherboard with socket AM5 -> should produce an issue.
    """
    # Categories
    cat_cpu = Category(id=300, name="Procesadores", slug="proc-compat-test", build_order=1)
    cat_mb = Category(id=500, name="Placas madre", slug="mb-compat-test", build_order=2)
    db.add(cat_cpu)
    db.add(cat_mb)
    await db.flush()

    # Products
    cpu = Product(
        id=90001,
        category_id=300,
        name="Test CPU AM4",
        slug="test-cpu-am4",
        specs={"socket_unicode": "AM4"},
    )
    mb = Product(
        id=90002,
        category_id=500,
        name="Test MB AM5",
        slug="test-mb-am5",
        specs={"chipset_northbridge_family_socket_unicode": "AM5"},
    )
    db.add(cpu)
    db.add(mb)

    # Rule
    rule = CompatibilityRule(
        rule_code="CPU_MB_SOCKET_TEST",
        source_cat=300,
        target_cat=500,
        source_field="socket_unicode",
        target_field="chipset_northbridge_family_socket_unicode",
        match_type="exact",
        description="Socket must match",
        is_active=True,
        priority=100,
    )
    db.add(rule)
    await db.flush()

    result = await check_compatibility([90001, 90002], db)

    assert result.compatible is False
    assert len(result.issues) == 1
    assert result.issues[0].rule_code == "CPU_MB_SOCKET_TEST"
    assert result.issues[0].source_value == "AM4"
    assert result.issues[0].target_value == "AM5"
