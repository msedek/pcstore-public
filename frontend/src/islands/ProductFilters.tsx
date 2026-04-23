import { useState, useEffect } from "react";

interface ProductFiltersProps {
  brands: string[];
  onSearchChange: (search: string) => void;
  onBrandChange: (brand: string) => void;
  onSortChange: (sort: string) => void;
  currentSearch: string;
  currentBrand: string;
  currentSort: string;
}

export default function ProductFilters({
  brands,
  onSearchChange,
  onBrandChange,
  onSortChange,
  currentSearch,
  currentBrand,
  currentSort,
}: ProductFiltersProps) {
  const [localSearch, setLocalSearch] = useState(currentSearch);

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      onSearchChange(localSearch);
    }, 300);
    return () => clearTimeout(timer);
  }, [localSearch]);

  // Sync when parent resets
  useEffect(() => {
    setLocalSearch(currentSearch);
  }, [currentSearch]);

  const sortOptions = [
    { value: "price_asc", label: "Precio: menor a mayor" },
    { value: "price_desc", label: "Precio: mayor a menor" },
    { value: "name", label: "Nombre A-Z" },
    { value: "passmark", label: "Rendimiento" },
  ];

  const selectStyles: React.CSSProperties = {
    backgroundColor: "#1E1E1E",
    border: "1px solid #262626",
    color: "#F5F5F5",
    fontSize: "0.85rem",
    padding: "0.5rem 0.75rem",
    borderRadius: "0.375rem",
    outline: "none",
    appearance: "none" as const,
    backgroundImage:
      "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath d='M3 4.5l3 3 3-3' fill='none' stroke='%23525252' stroke-width='1.5' stroke-linecap='round'/%3E%3C/svg%3E\")",
    backgroundRepeat: "no-repeat",
    backgroundPosition: "right 0.75rem center",
    paddingRight: "2rem",
    cursor: "pointer",
  };

  return (
    <div className="flex flex-wrap items-center gap-3">
      {/* Search */}
      <div className="relative flex-1" style={{ minWidth: "200px" }}>
        <svg
          className="absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
          width="14"
          height="14"
          viewBox="0 0 14 14"
          fill="none"
        >
          <circle cx="6" cy="6" r="4.5" stroke="#525252" strokeWidth="1.5" />
          <path
            d="M9.5 9.5L13 13"
            stroke="#525252"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
        <input
          type="text"
          value={localSearch}
          onChange={(e) => setLocalSearch(e.target.value)}
          placeholder="Buscar producto..."
          className="w-full rounded-md outline-none focus:ring-1 focus:ring-[#06B6D4] transition-colors"
          style={{
            backgroundColor: "#1E1E1E",
            border: "1px solid #262626",
            color: "#F5F5F5",
            fontSize: "0.85rem",
            padding: "0.5rem 0.75rem 0.5rem 2.25rem",
          }}
        />
      </div>

      {/* Brand filter */}
      <select
        value={currentBrand}
        onChange={(e) => onBrandChange(e.target.value)}
        style={selectStyles}
        aria-label="Filtrar por marca"
      >
        <option value="">Todas las marcas</option>
        {brands.map((brand) => (
          <option key={brand} value={brand}>
            {brand}
          </option>
        ))}
      </select>

      {/* Sort */}
      <select
        value={currentSort}
        onChange={(e) => onSortChange(e.target.value)}
        style={selectStyles}
        aria-label="Ordenar por"
      >
        {sortOptions.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  );
}
