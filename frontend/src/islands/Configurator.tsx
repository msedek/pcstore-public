import { useState, useEffect, useCallback } from "react";
import type {
  CategoryOut,
  BuildState,
  BuildStateItem,
  ProductListItem,
  CompatibilityIssue,
} from "../lib/types";
import { categoriesApi, compatibilityApi } from "../lib/api";
import StepWizard from "./StepWizard";
import ProductFilters from "./ProductFilters";
import ProductList from "./ProductList";
import BuildSidebar from "./BuildSidebar";

function emptyBuild(): BuildState {
  return { items: [], total: 0, estimated_tdp: 0, psu_watts: undefined };
}

export default function Configurator() {
  // ─── State ──────────────────────────────────────────────────────────────────
  const [categories, setCategories] = useState<CategoryOut[]>([]);
  const [currentCategoryId, setCurrentCategoryId] = useState<number | null>(
    null,
  );
  const [build, setBuild] = useState<BuildState>(emptyBuild);
  const [brands, setBrands] = useState<string[]>([]);
  const [search, setSearch] = useState("");
  const [brand, setBrand] = useState("");
  const [sort, setSort] = useState("price_asc");
  const [compatIssues, setCompatIssues] = useState<CompatibilityIssue[]>([]);
  const [loadingCategories, setLoadingCategories] = useState(true);

  // ─── Load categories on mount ───────────────────────────────────────────────
  useEffect(() => {
    const load = async () => {
      const result = await categoriesApi.list();
      if (result.ok) {
        const ordered = result.data
          .filter((c) => c.build_order != null)
          .sort((a, b) => a.build_order! - b.build_order!);
        setCategories(ordered);
        if (ordered.length > 0) {
          setCurrentCategoryId(ordered[0].id);
        }
      }
      setLoadingCategories(false);
    };
    load();
  }, []);

  // ─── Compatibility check after each selection ───────────────────────────────
  useEffect(() => {
    if (build.items.length < 2) {
      setCompatIssues([]);
      return;
    }

    let cancelled = false;
    const check = async () => {
      const ids = build.items.map((i) => i.product_id);
      const result = await compatibilityApi.check({ product_ids: ids });
      if (!cancelled && result.ok) {
        setCompatIssues(result.data.issues);
      }
    };
    check();
    return () => {
      cancelled = true;
    };
  }, [build.items]);

  // ─── Handlers ───────────────────────────────────────────────────────────────

  const handleSelectProduct = useCallback(
    (product: ProductListItem) => {
      if (currentCategoryId == null) return;

      setBuild((prev) => {
        // Remove existing item in same category
        const filtered = prev.items.filter(
          (i) => i.category_id !== currentCategoryId,
        );

        // Check if clicking on the same product (deselect)
        const existingItem = prev.items.find(
          (i) =>
            i.category_id === currentCategoryId &&
            i.product_id === product.id,
        );
        if (existingItem) {
          const total = filtered.reduce((sum, i) => sum + i.price, 0);
          return { ...prev, items: filtered, total };
        }

        const newItem: BuildStateItem = {
          product_id: product.id,
          product_name: product.name,
          category_id: currentCategoryId,
          store_id: 0, // Will be resolved when user selects store
          store_name: "",
          price: product.best_offer_price ?? 0,
          picture_url: product.picture_url,
        };

        const items = [...filtered, newItem];
        const total = items.reduce((sum, i) => sum + i.price, 0);
        return { ...prev, items, total };
      });

      // Auto-advance to next step
      advanceToNextStep();
    },
    [currentCategoryId, categories],
  );

  const advanceToNextStep = useCallback(() => {
    if (currentCategoryId == null) return;
    const ordered = categories.filter((c) => c.build_order != null)
      .sort((a, b) => a.build_order! - b.build_order!);
    const currentIdx = ordered.findIndex((c) => c.id === currentCategoryId);
    if (currentIdx >= 0 && currentIdx < ordered.length - 1) {
      const nextCategory = ordered[currentIdx + 1];
      setCurrentCategoryId(nextCategory.id);
      resetFilters();
    }
  }, [currentCategoryId, categories]);

  const handleStepClick = useCallback((categoryId: number) => {
    setCurrentCategoryId(categoryId);
    resetFilters();
  }, []);

  const handleRemoveItem = useCallback((categoryId: number) => {
    setBuild((prev) => {
      const items = prev.items.filter((i) => i.category_id !== categoryId);
      const total = items.reduce((sum, i) => sum + i.price, 0);
      return { ...prev, items, total };
    });
  }, []);

  const resetFilters = () => {
    setSearch("");
    setBrand("");
    setSort("price_asc");
    setBrands([]);
  };

  const handleGoToSummary = useCallback(() => {
    // Navigate to build summary (future feature)
    window.location.href = "/build/summary";
  }, []);

  // ─── Selected product IDs for current category ─────────────────────────────
  const selectedProductIds = build.items
    .filter((i) => i.category_id === currentCategoryId)
    .map((i) => i.product_id);

  const allSelectedProductIds = build.items.map((i) => i.product_id);

  const currentCategory = categories.find((c) => c.id === currentCategoryId);

  // ─── Render ─────────────────────────────────────────────────────────────────

  if (loadingCategories) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="flex flex-col items-center gap-3">
          <div
            className="w-10 h-10 rounded-full border-2 border-t-transparent animate-spin"
            style={{ borderColor: "#06B6D4", borderTopColor: "transparent" }}
          />
          <span className="text-[#525252]" style={{ fontSize: "0.9rem" }}>
            Cargando configurador...
          </span>
        </div>
      </div>
    );
  }

  if (categories.length === 0) {
    return (
      <div className="flex flex-col items-center gap-4 py-24 text-center">
        <p className="text-[#525252]" style={{ fontSize: "1rem" }}>
          No hay categorías disponibles para configurar.
        </p>
        <a
          href="/"
          className="px-4 py-2 rounded-md font-medium"
          style={{
            backgroundColor: "#06B6D4",
            color: "#0A0A0A",
            fontSize: "0.85rem",
            textDecoration: "none",
          }}
        >
          Volver al inicio
        </a>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Step wizard */}
      <StepWizard
        categories={categories}
        currentCategoryId={currentCategoryId}
        selectedItems={build.items}
        onStepClick={handleStepClick}
      />

      {/* Compatibility warnings */}
      {compatIssues.length > 0 && (
        <div
          className="flex flex-col gap-2 p-4 rounded-lg"
          style={{
            backgroundColor: "rgba(239, 68, 68, 0.08)",
            border: "1px solid rgba(239, 68, 68, 0.3)",
          }}
        >
          <div className="flex items-center gap-2">
            <svg
              width="16"
              height="16"
              viewBox="0 0 16 16"
              fill="none"
            >
              <path
                d="M8 1l7 13H1L8 1z"
                stroke="#EF4444"
                strokeWidth="1.5"
                strokeLinejoin="round"
              />
              <path
                d="M8 6v3M8 11.5h.01"
                stroke="#EF4444"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
            <span
              className="font-medium text-[#EF4444]"
              style={{ fontSize: "0.85rem" }}
            >
              Problemas de compatibilidad detectados
            </span>
          </div>
          {compatIssues.map((issue, idx) => (
            <p
              key={idx}
              className="pl-6"
              style={{
                fontSize: "0.8rem",
                color: issue.is_blocker ? "#EF4444" : "#FF9800",
              }}
            >
              {issue.is_blocker ? "[BLOQUEANTE] " : "[ADVERTENCIA] "}
              {issue.description}
            </p>
          ))}
        </div>
      )}

      {/* Main content area */}
      <div className="flex gap-6" style={{ alignItems: "flex-start" }}>
        {/* Left: Filters + Product list */}
        <div className="flex flex-col gap-4 flex-1 min-w-0">
          {/* Category title */}
          <div className="flex items-center gap-3">
            <h2
              className="font-semibold text-[#F5F5F5]"
              style={{ fontSize: "1.2rem" }}
            >
              {currentCategory?.name ?? "Seleccioná una categoría"}
            </h2>
            {currentCategory && (
              <span
                className="text-[#525252]"
                style={{ fontSize: "0.8rem" }}
              >
                Paso{" "}
                {categories.findIndex((c) => c.id === currentCategoryId) + 1} de{" "}
                {categories.length}
              </span>
            )}
          </div>

          {/* Filters */}
          <ProductFilters
            brands={brands}
            onSearchChange={setSearch}
            onBrandChange={setBrand}
            onSortChange={setSort}
            currentSearch={search}
            currentBrand={brand}
            currentSort={sort}
          />

          {/* Product list */}
          {currentCategoryId != null && (
            <ProductList
              categoryId={currentCategoryId}
              search={search}
              brand={brand}
              sort={sort}
              selectedProductIds={selectedProductIds}
              onSelectProduct={handleSelectProduct}
              onBrandsLoaded={setBrands}
            />
          )}
        </div>

        {/* Right: Build sidebar */}
        <div
          className="shrink-0 sticky"
          style={{ width: "320px", top: "76px" }}
        >
          <BuildSidebar
            build={build}
            categories={categories}
            onRemoveItem={handleRemoveItem}
            onGoToSummary={handleGoToSummary}
          />
        </div>
      </div>
    </div>
  );
}
