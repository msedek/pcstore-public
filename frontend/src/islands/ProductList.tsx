import { useState, useEffect, useCallback } from "react";
import type { ProductListItem, BuildStateItem } from "../lib/types";
import { productsApi, compatibilityApi } from "../lib/api";
import type { ProductListParams } from "../lib/api";
import ProductCard from "./ProductCard";

interface ProductListProps {
  categoryId: number;
  search: string;
  brand: string;
  sort: string;
  selectedProductIds: number[];
  onSelectProduct: (product: ProductListItem) => void;
  onBrandsLoaded: (brands: string[]) => void;
}

export default function ProductList({
  categoryId,
  search,
  brand,
  sort,
  selectedProductIds,
  onSelectProduct,
  onBrandsLoaded,
}: ProductListProps) {
  const [products, setProducts] = useState<ProductListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [compatibleIds, setCompatibleIds] = useState<Set<number> | null>(null);
  const [checkingCompat, setCheckingCompat] = useState(false);

  // Fetch products for this category
  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setError(null);

    const params: ProductListParams = {
      category_id: categoryId,
      in_stock: true,
      size: 100,
    };
    if (search) params.search = search;
    if (brand) params.brand = brand;
    if (sort) params.sort = sort as ProductListParams["sort"];

    const result = await productsApi.list(params);

    if (result.ok) {
      setProducts(result.data);

      // Extract unique brands for the filter
      const brands = [
        ...new Set(
          result.data
            .map((p) => p.brand)
            .filter((b): b is string => b != null && b !== ""),
        ),
      ].sort();
      onBrandsLoaded(brands);
    } else {
      setError(result.error);
      setProducts([]);
    }

    setLoading(false);
  }, [categoryId, search, brand, sort]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  // Check compatibility when we have selected products
  useEffect(() => {
    if (selectedProductIds.length === 0) {
      setCompatibleIds(null);
      return;
    }

    let cancelled = false;
    const checkCompat = async () => {
      setCheckingCompat(true);

      // We check all selected + each candidate product
      // For efficiency, batch check: just check existing selections
      const result = await compatibilityApi.check({
        product_ids: selectedProductIds,
      });

      if (!cancelled) {
        if (result.ok && result.data.compatible) {
          // If current build is compatible, all products are potentially valid
          // We don't have an options endpoint, so we show all products
          setCompatibleIds(null);
        } else if (result.ok && !result.data.compatible) {
          // Build has issues -- still show all but we could filter in the future
          setCompatibleIds(null);
        }
        setCheckingCompat(false);
      }
    };

    checkCompat();
    return () => {
      cancelled = true;
    };
  }, [selectedProductIds]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-16">
        <div className="flex flex-col items-center gap-3">
          <div
            className="w-8 h-8 rounded-full border-2 border-t-transparent animate-spin"
            style={{ borderColor: "#06B6D4", borderTopColor: "transparent" }}
          />
          <span
            className="text-[#525252]"
            style={{ fontSize: "0.85rem" }}
          >
            Cargando productos...
          </span>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div
        className="flex flex-col items-center gap-3 py-16 text-center"
      >
        <svg
          width="32"
          height="32"
          viewBox="0 0 32 32"
          fill="none"
        >
          <circle cx="16" cy="16" r="14" stroke="#EF4444" strokeWidth="1.5" />
          <path
            d="M16 10v8M16 22h.01"
            stroke="#EF4444"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
        <p className="text-[#EF4444]" style={{ fontSize: "0.9rem" }}>
          Error al cargar productos
        </p>
        <p className="text-[#525252]" style={{ fontSize: "0.8rem" }}>
          {error}
        </p>
        <button
          type="button"
          onClick={fetchProducts}
          className="mt-2 px-4 py-2 rounded-md font-medium text-sm"
          style={{
            backgroundColor: "#1E1E1E",
            border: "1px solid #262626",
            color: "#F5F5F5",
          }}
        >
          Reintentar
        </button>
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 py-16 text-center">
        <svg
          width="32"
          height="32"
          viewBox="0 0 32 32"
          fill="none"
        >
          <rect
            x="4"
            y="8"
            width="24"
            height="16"
            rx="2"
            stroke="#525252"
            strokeWidth="1.5"
          />
          <path
            d="M12 16h8"
            stroke="#525252"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
        <p className="text-[#525252]" style={{ fontSize: "0.9rem" }}>
          No se encontraron productos
        </p>
        <p className="text-[#525252]" style={{ fontSize: "0.8rem" }}>
          Probá ajustando los filtros de búsqueda.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {/* Result count */}
      <div className="flex items-center justify-between">
        <span className="text-[#525252]" style={{ fontSize: "0.8rem" }}>
          {products.length} producto{products.length !== 1 ? "s" : ""}
        </span>
        {checkingCompat && (
          <span
            className="flex items-center gap-1.5 text-[#06B6D4]"
            style={{ fontSize: "0.75rem" }}
          >
            <div
              className="w-3 h-3 rounded-full border border-t-transparent animate-spin"
              style={{
                borderColor: "#06B6D4",
                borderTopColor: "transparent",
              }}
            />
            Verificando compatibilidad...
          </span>
        )}
      </div>

      {/* Product grid */}
      <div className="grid gap-3" style={{
        gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
      }}>
        {products.map((product) => (
          <ProductCard
            key={product.id}
            product={product}
            onSelect={onSelectProduct}
            isSelected={selectedProductIds.includes(product.id)}
          />
        ))}
      </div>
    </div>
  );
}
