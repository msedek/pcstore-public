import type {
  ProductListItem,
  ProductDetail,
  CategoryOut,
  StoreOut,
  BuildCreate,
  BuildOut,
  CompatibilityCheckRequest,
  CompatibilityCheckResult,
  ApiResult,
} from './types';

// In the browser, requests go through nginx to /api/*
// In SSR/build contexts, fall back to direct backend URL
const API_BASE =
  typeof window !== 'undefined'
    ? ''
    : (import.meta.env.PUBLIC_API_URL ?? 'http://localhost:8000');

async function request<T>(
  path: string,
  init?: RequestInit,
): Promise<ApiResult<T>> {
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      headers: { 'Content-Type': 'application/json', ...init?.headers },
      ...init,
    });

    if (!res.ok) {
      let detail = `HTTP ${res.status}`;
      try {
        const body = await res.json();
        if (body?.detail) detail = String(body.detail);
      } catch {}
      return { ok: false, error: detail, status: res.status };
    }

    const data: T = await res.json();
    return { ok: true, data };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Network error';
    return { ok: false, error: message, status: 0 };
  }
}

// ─── Categories ───────────────────────────────────────────────────────────────

export const categoriesApi = {
  list(): Promise<ApiResult<CategoryOut[]>> {
    return request<CategoryOut[]>('/api/categories');
  },
};

// ─── Products ─────────────────────────────────────────────────────────────────

export interface ProductListParams {
  category_id?: number;
  search?: string;
  brand?: string;
  min_price?: number;
  max_price?: number;
  in_stock?: boolean;
  sort?: 'price_asc' | 'price_desc' | 'name' | 'passmark';
  page?: number;
  size?: number;
}

export const productsApi = {
  list(params: ProductListParams = {}): Promise<ApiResult<ProductListItem[]>> {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== null) qs.set(k, String(v));
    }
    const query = qs.toString() ? `?${qs}` : '';
    return request<ProductListItem[]>(`/api/products${query}`);
  },

  detail(slug: string): Promise<ApiResult<ProductDetail>> {
    return request<ProductDetail>(`/api/products/${slug}`);
  },

  compare(ids: number[]): Promise<ApiResult<ProductDetail[]>> {
    return request<ProductDetail[]>(`/api/products/compare?ids=${ids.join(',')}`);
  },
};

// ─── Stores ───────────────────────────────────────────────────────────────────

export const storesApi = {
  list(): Promise<ApiResult<StoreOut[]>> {
    return request<StoreOut[]>('/api/stores');
  },
};

// ─── Builds ───────────────────────────────────────────────────────────────────

export const buildsApi = {
  create(payload: BuildCreate): Promise<ApiResult<BuildOut>> {
    return request<BuildOut>('/api/builds', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  get(id: string): Promise<ApiResult<BuildOut>> {
    return request<BuildOut>(`/api/builds/${id}`);
  },

  getByToken(token: string): Promise<ApiResult<BuildOut>> {
    return request<BuildOut>(`/api/builds/share/${token}`);
  },

  addItem(
    id: string,
    item: { product_id: number; store_id: number; category_id: number; price_at_add: number },
  ): Promise<ApiResult<BuildOut>> {
    return request<BuildOut>(`/api/builds/${id}/items`, {
      method: 'POST',
      body: JSON.stringify(item),
    });
  },

  removeItem(buildId: string, itemId: number): Promise<ApiResult<BuildOut>> {
    return request<BuildOut>(`/api/builds/${buildId}/items/${itemId}`, {
      method: 'DELETE',
    });
  },
};

// ─── Compatibility ────────────────────────────────────────────────────────────

export const compatibilityApi = {
  check(payload: CompatibilityCheckRequest): Promise<ApiResult<CompatibilityCheckResult>> {
    return request<CompatibilityCheckResult>('/api/compatibility/check', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};
