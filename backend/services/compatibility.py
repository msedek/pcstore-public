from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from models.compatibility_rule import CompatibilityRule
from models.product import Product
from schemas.compatibility import CompatibilityCheckResult, CompatibilityIssue


def _get_spec_value(specs: dict, field: str) -> str | None:
    """Extract a value from specs dict by field name."""
    val = specs.get(field)
    if val is None:
        return None
    return str(val)


def _values_match(match_type: str, source_val: str | None, target_val: str | None) -> bool:
    """Evaluate whether source and target values satisfy the match_type rule."""
    if source_val is None or target_val is None:
        # Cannot evaluate - treat as compatible (no data to conflict)
        return True

    if match_type == "exact":
        return source_val.strip().lower() == target_val.strip().lower()
    elif match_type == "contains":
        return target_val.strip().lower() in source_val.strip().lower()
    elif match_type == "prefix":
        s = source_val.strip().lower()
        t = target_val.strip().lower()
        return s.startswith(t) or t.startswith(s)
    else:
        # Unknown match_type - treat as compatible
        return True


async def check_compatibility(
    product_ids: list[int],
    db: AsyncSession,
) -> CompatibilityCheckResult:
    """
    Given a list of product IDs, load all active rules and evaluate
    every applicable (source_cat, target_cat) pair among the products.
    Returns a CompatibilityCheckResult with any issues found.
    """
    if len(product_ids) < 2:
        return CompatibilityCheckResult(compatible=True, issues=[], checked_pairs=0)

    # Load products
    result = await db.execute(select(Product).where(Product.id.in_(product_ids)))
    products = {p.id: p for p in result.scalars().all()}

    # Load active rules ordered by priority desc
    rules_result = await db.execute(
        select(CompatibilityRule)
        .where(CompatibilityRule.is_active == True)  # noqa: E712
        .order_by(CompatibilityRule.priority.desc())
    )
    rules = rules_result.scalars().all()

    issues: list[CompatibilityIssue] = []
    checked_pairs = 0

    # Build a lookup: category_id -> list of products
    by_cat: dict[int, list[Product]] = {}
    for p in products.values():
        by_cat.setdefault(p.category_id, []).append(p)

    for rule in rules:
        source_products = by_cat.get(rule.source_cat, [])
        target_products = by_cat.get(rule.target_cat, [])

        if not source_products or not target_products:
            continue

        # Evaluate all pairs between source and target categories
        for sp in source_products:
            for tp in target_products:
                checked_pairs += 1
                source_val = _get_spec_value(sp.specs, rule.source_field)
                target_val = _get_spec_value(tp.specs, rule.target_field)

                if not _values_match(rule.match_type, source_val, target_val):
                    issues.append(CompatibilityIssue(
                        rule_code=rule.rule_code,
                        description=rule.description or f"Incompatible: {rule.source_field} vs {rule.target_field}",
                        source_value=source_val,
                        target_value=target_val,
                        is_blocker=True,
                    ))

    return CompatibilityCheckResult(
        compatible=len(issues) == 0,
        issues=issues,
        checked_pairs=checked_pairs,
    )
