from pydantic import BaseModel


class CompatibilityRuleOut(BaseModel):
    id: int
    rule_code: str
    source_cat: int
    target_cat: int
    source_field: str
    target_field: str
    match_type: str
    description: str | None
    is_active: bool
    priority: int

    model_config = {"from_attributes": True}


class CompatibilityIssue(BaseModel):
    rule_code: str
    description: str
    source_value: str | None
    target_value: str | None
    is_blocker: bool = True


class CompatibilityCheckRequest(BaseModel):
    product_ids: list[int]


class CompatibilityCheckResult(BaseModel):
    compatible: bool
    issues: list[CompatibilityIssue]
    checked_pairs: int
