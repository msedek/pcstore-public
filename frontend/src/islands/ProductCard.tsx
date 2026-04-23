import { useState } from "react";
import type { ProductListItem } from "../lib/types";

interface ProductCardProps {
  product: ProductListItem;
  onSelect: (product: ProductListItem) => void;
  isSelected?: boolean;
}

function ConditionBadge({ condition }: { condition: string }) {
  if (condition === "new") return null;

  const styles: Record<string, { bg: string; label: string }> = {
    open_box: { bg: "#FF5722", label: "Open Box" },
    refurbished: { bg: "#FF9800", label: "Reacondicionado" },
  };

  const style = styles[condition];
  if (!style) return null;

  return (
    <span
      className="inline-block rounded px-1.5 py-0.5 text-white font-medium leading-none"
      style={{ fontSize: "0.65rem", letterSpacing: "0.04em", backgroundColor: style.bg }}
    >
      {style.label.toUpperCase()}
    </span>
  );
}

function PriceDisplay({
  offerPrice,
  normalPrice,
}: {
  offerPrice: number;
  normalPrice: number;
}) {
  const hasDiscount = normalPrice > offerPrice;
  const fmt = (n: number) =>
    new Intl.NumberFormat("es-CL", {
      style: "currency",
      currency: "CLP",
      maximumFractionDigits: 0,
    }).format(n);

  return (
    <div className="flex flex-col gap-0.5">
      <span
        className="font-mono font-bold text-[#06B6D4]"
        style={{ fontSize: "1.1rem" }}
      >
        {fmt(offerPrice)}
      </span>
      {hasDiscount && (
        <span
          className="font-mono text-[#525252] line-through"
          style={{ fontSize: "0.8rem" }}
        >
          {fmt(normalPrice)}
        </span>
      )}
    </div>
  );
}

export default function ProductCard({
  product,
  onSelect,
  isSelected = false,
}: ProductCardProps) {
  const [imgError, setImgError] = useState(false);

  const borderColor = isSelected ? "#06B6D4" : "#262626";

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => onSelect(product)}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && onSelect(product)}
      className="group relative flex flex-col rounded-lg cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-[#06B6D4] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0A0A0A]"
      style={{
        backgroundColor: "#161616",
        border: `1px solid ${borderColor}`,
        transition: "border-color 300ms cubic-bezier(0.4, 0, 0.2, 1)",
      }}
      onMouseEnter={(e) =>
        ((e.currentTarget as HTMLDivElement).style.borderColor = "#06B6D4")
      }
      onMouseLeave={(e) =>
        ((e.currentTarget as HTMLDivElement).style.borderColor = borderColor)
      }
    >
      {/* Selected indicator */}
      {isSelected && (
        <div
          className="absolute top-2 right-2 z-10 flex items-center justify-center w-5 h-5 rounded-full"
          style={{ backgroundColor: "#06B6D4" }}
        >
          <svg
            width="11"
            height="8"
            viewBox="0 0 11 8"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M1 3.5L4 6.5L10 1"
              stroke="#0A0A0A"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      )}

      {/* Product image */}
      <div
        className="relative w-full flex items-center justify-center overflow-hidden rounded-t-lg"
        style={{ height: "140px", backgroundColor: "#1E1E1E" }}
      >
        {!imgError && product.picture_url ? (
          <img
            src={product.picture_url}
            alt={product.name}
            className="object-contain w-full h-full p-3"
            style={{ maxHeight: "140px" }}
            onError={() => setImgError(true)}
          />
        ) : (
          <div className="flex items-center justify-center w-full h-full">
            <svg
              width="40"
              height="40"
              viewBox="0 0 40 40"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <rect
                x="6"
                y="10"
                width="28"
                height="20"
                rx="2"
                stroke="#525252"
                strokeWidth="1.5"
              />
              <path
                d="M14 20h12M20 14v12"
                stroke="#525252"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
          </div>
        )}
      </div>

      {/* Card content */}
      <div className="flex flex-col flex-1 gap-2 p-3">
        {/* Brand + condition badge */}
        <div className="flex items-center gap-2 flex-wrap">
          {product.brand && (
            <span
              className="text-[#525252] uppercase font-medium"
              style={{ fontSize: "0.7rem", letterSpacing: "0.08em" }}
            >
              {product.brand}
            </span>
          )}
          <ConditionBadge condition={product.best_price?.condition ?? "new"} />
        </div>

        {/* Product name */}
        <p
          className="text-[#F5F5F5] font-medium leading-snug line-clamp-2"
          style={{ fontSize: "0.875rem" }}
          title={product.name}
        >
          {product.name}
        </p>

        {/* Key specs */}
        {product.key_specs && product.key_specs.length > 0 && (
          <ul className="flex flex-col gap-0.5">
            {product.key_specs.slice(0, 3).map((spec, i) => (
              <li
                key={i}
                className="text-[#525252] font-mono leading-tight"
                style={{ fontSize: "0.75rem" }}
              >
                {spec}
              </li>
            ))}
          </ul>
        )}

        {/* Spacer */}
        <div className="flex-1" />

        {/* Price + store count */}
        <div className="flex items-end justify-between gap-2 pt-1 border-t border-[#262626]">
          {product.best_price ? (
            <PriceDisplay
              offerPrice={product.best_price.offer_price}
              normalPrice={product.best_price.normal_price}
            />
          ) : (
            <span
              className="text-[#525252] font-mono"
              style={{ fontSize: "0.85rem" }}
            >
              Sin precio
            </span>
          )}

          {product.store_count != null && product.store_count > 0 && (
            <span
              className="text-[#525252] text-right leading-tight shrink-0"
              style={{ fontSize: "0.7rem" }}
            >
              {product.store_count}{" "}
              {product.store_count === 1 ? "tienda" : "tiendas"}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
