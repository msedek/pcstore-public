// ─── Product & Category ───────────────────────────────────────────────────────

export interface PriceOut {
  store_id: number;
  store_name: string;
  logo_url: string | null;
  normal_price: number;
  offer_price: number;
  external_url: string;
  condition: string;
  is_available: boolean;
  last_checked: string; // ISO datetime string
}

export interface ProductListItem {
  id: number;
  name: string;
  slug: string;
  brand: string | null;
  picture_url: string | null;
  category_id: number;
  passmark_score: number | null;
  best_offer_price: number | null;
  best_normal_price: number | null;
  store_count: number;
  specs_summary: Record<string, unknown>;
}

export interface ProductDetail {
  id: number;
  name: string;
  slug: string;
  brand: string | null;
  picture_url: string | null;
  description: string | null;
  category_id: number;
  specs: Record<string, unknown>;
  passmark_score: number | null;
  cinebench_s: number | null;
  cinebench_m: number | null;
  prices: PriceOut[];
}

export interface CategoryOut {
  id: number;
  name: string;
  slug: string;
  build_order: number | null;
  product_count: number;
}

// ─── Store ────────────────────────────────────────────────────────────────────

export interface StoreOut {
  id: number;
  name: string;
  logo_url: string | null;
  preferred_payment: string | null;
  website_url: string | null;
  phone: string | null;
  email: string | null;
  is_active: boolean;
  cart_supported: boolean;
}

// ─── Build ────────────────────────────────────────────────────────────────────

export interface BuildItemIn {
  product_id: number;
  store_id: number;
  category_id: number;
  price_at_add: number;
}

export interface BuildItemOut {
  id: number;
  product_id: number;
  product_name: string;
  store_id: number;
  store_name: string;
  category_id: number;
  category_name: string;
  price_at_add: number;
  condition: string;
  external_url: string;
}

export interface BuildCreate {
  name?: string | null;
  use_case?: string | null;
  budget?: number | null;
  session_id: string;
  items?: BuildItemIn[];
}

export interface BuildOut {
  id: string; // UUID
  name: string | null;
  share_token: string;
  use_case: string | null;
  budget: number | null;
  is_ai_generated: boolean;
  total_price: number;
  items: BuildItemOut[];
  created_at: string; // ISO datetime string
}

// ─── Compatibility ────────────────────────────────────────────────────────────

export interface CompatibilityIssue {
  rule_code: string;
  description: string;
  source_value: string | null;
  target_value: string | null;
  is_blocker: boolean;
}

export interface CompatibilityCheckRequest {
  product_ids: number[];
}

export interface CompatibilityCheckResult {
  compatible: boolean;
  issues: CompatibilityIssue[];
  checked_pairs: number;
}

// ─── API Helpers ──────────────────────────────────────────────────────────────

export interface ApiError {
  detail: string;
}

export type ApiResult<T> =
  | { ok: true; data: T }
  | { ok: false; error: string; status: number };

// ─── Build State (client-side) ────────────────────────────────────────────────

export interface BuildStateItem {
  product_id: number;
  product_name: string;
  category_id: number;
  store_id: number;
  store_name: string;
  price: number;
  condition?: string;
  picture_url?: string | null;
}

export interface BuildState {
  items: BuildStateItem[];
  total: number;
  estimated_tdp: number;
  psu_watts?: number;
}

// ─── Category alias for build flow ───────────────────────────────────────────

export type Category = CategoryOut;
