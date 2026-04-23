import type { BuildState, Category } from "../lib/types";

interface BuildSidebarProps {
  build: BuildState;
  categories: Category[];
  onRemoveItem?: (categoryId: number) => void;
  onGoToSummary?: () => void;
}

function ConditionBadge({ condition }: { condition?: string }) {
  if (!condition || condition === "new") return null;

  const styles: Record<string, { bg: string; label: string }> = {
    open_box: { bg: "#FF5722", label: "Open Box" },
    refurbished: { bg: "#FF9800", label: "Reacond." },
  };

  const style = styles[condition];
  if (!style) return null;

  return (
    <span
      className="inline-block rounded px-1 py-px text-white font-medium leading-none"
      style={{ fontSize: "0.6rem", letterSpacing: "0.04em", backgroundColor: style.bg }}
    >
      {style.label.toUpperCase()}
    </span>
  );
}

function TdpBar({ tdp, psuWatts }: { tdp: number; psuWatts?: number }) {
  if (!psuWatts || psuWatts <= 0) return null;

  const pct = Math.min(100, Math.round((tdp / psuWatts) * 100));
  const isWarning = pct > 80;
  const barColor = isWarning ? "#EF4444" : "#06B6D4";

  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center justify-between">
        <span
          className="text-[#525252] uppercase font-medium tracking-widest"
          style={{ fontSize: "0.65rem" }}
        >
          TDP estimado
        </span>
        <span
          className="font-mono font-bold"
          style={{ fontSize: "0.75rem", color: barColor }}
        >
          {tdp}W / {psuWatts}W
        </span>
      </div>
      <div
        className="w-full rounded-full overflow-hidden"
        style={{ height: "4px", backgroundColor: "#262626" }}
      >
        <div
          className="h-full rounded-full"
          style={{
            width: `${pct}%`,
            backgroundColor: barColor,
            transition: "width 400ms cubic-bezier(0.4, 0, 0.2, 1)",
          }}
        />
      </div>
      {isWarning && (
        <p className="text-[#EF4444]" style={{ fontSize: "0.65rem" }}>
          Fuente de poder insuficiente o al límite.
        </p>
      )}
    </div>
  );
}

export default function BuildSidebar({
  build,
  categories,
  onRemoveItem,
  onGoToSummary,
}: BuildSidebarProps) {
  const fmt = (n: number) =>
    new Intl.NumberFormat("es-CL", {
      style: "currency",
      currency: "CLP",
      maximumFractionDigits: 0,
    }).format(n);

  const orderedCategories = categories
    .filter((c) => c.build_order != null)
    .sort((a, b) => (a.build_order! - b.build_order!));

  const hasNonNew = build.items.some(
    (item) => item.condition && item.condition !== "new"
  );

  return (
    <aside
      className="flex flex-col gap-0 rounded-lg overflow-hidden"
      style={{ backgroundColor: "#161616", border: "1px solid #262626" }}
    >
      {/* Header */}
      <div
        className="flex items-center justify-between px-4 py-3"
        style={{ borderBottom: "1px solid #262626" }}
      >
        <span
          className="uppercase font-medium tracking-widest text-[#F5F5F5]"
          style={{ fontSize: "0.7rem", letterSpacing: "0.12em" }}
        >
          Tu Build
        </span>
        <span className="text-[#525252]" style={{ fontSize: "0.75rem" }}>
          {build.items.length} / {orderedCategories.length} piezas
        </span>
      </div>

      {/* Items list */}
      <div className="flex flex-col divide-y divide-[#262626]">
        {orderedCategories.map((category) => {
          const item = build.items.find((i) => i.category_id === category.id);

          return (
            <div
              key={category.id}
              className="flex items-start gap-3 px-4 py-3"
            >
              {/* Category icon placeholder */}
              <div
                className="flex items-center justify-center shrink-0 rounded"
                style={{
                  width: "28px",
                  height: "28px",
                  backgroundColor: item ? "#1E1E1E" : "#111111",
                  border: "1px solid #262626",
                  marginTop: "1px",
                }}
              >
                {item ? (
                  <svg
                    width="12"
                    height="12"
                    viewBox="0 0 12 12"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M2 6l3 3 5-5"
                      stroke="#06B6D4"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                ) : (
                  <svg
                    width="10"
                    height="10"
                    viewBox="0 0 10 10"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <circle cx="5" cy="5" r="3.5" stroke="#525252" strokeWidth="1" />
                  </svg>
                )}
              </div>

              {/* Content */}
              <div className="flex flex-col gap-0.5 flex-1 min-w-0">
                <span
                  className="text-[#525252] uppercase font-medium truncate"
                  style={{ fontSize: "0.65rem", letterSpacing: "0.06em" }}
                >
                  {category.name}
                </span>

                {item ? (
                  <>
                    <p
                      className="text-[#F5F5F5] leading-snug line-clamp-2"
                      style={{ fontSize: "0.8rem" }}
                      title={item.product_name}
                    >
                      {item.product_name}
                    </p>
                    <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                      <span
                        className="font-mono font-bold text-[#06B6D4]"
                        style={{ fontSize: "0.8rem" }}
                      >
                        {fmt(item.price)}
                      </span>
                      <ConditionBadge condition={item.condition} />
                    </div>
                    {item.store_name && (
                      <span
                        className="text-[#525252]"
                        style={{ fontSize: "0.7rem" }}
                      >
                        {item.store_name}
                      </span>
                    )}
                  </>
                ) : (
                  <span
                    className="text-[#525252]"
                    style={{ fontSize: "0.8rem" }}
                  >
                    Sin seleccionar
                  </span>
                )}
              </div>

              {/* Remove button */}
              {item && onRemoveItem && (
                <button
                  type="button"
                  onClick={() => onRemoveItem(category.id)}
                  className="shrink-0 flex items-center justify-center rounded text-[#525252] hover:text-[#EF4444] outline-none focus-visible:ring-1 focus-visible:ring-[#06B6D4]"
                  style={{
                    width: "20px",
                    height: "20px",
                    marginTop: "2px",
                    transition: "color 200ms",
                  }}
                  aria-label={`Quitar ${category.name}`}
                >
                  <svg
                    width="12"
                    height="12"
                    viewBox="0 0 12 12"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M2 2l8 8M10 2l-8 8"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                  </svg>
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* Footer */}
      <div
        className="flex flex-col gap-3 px-4 py-4 mt-auto"
        style={{ borderTop: "1px solid #262626" }}
      >
        {/* TDP bar */}
        {build.estimated_tdp > 0 && (
          <TdpBar tdp={build.estimated_tdp} psuWatts={build.psu_watts} />
        )}

        {/* Non-new items notice */}
        {hasNonNew && (
          <p
            className="text-[#FF9800] leading-tight"
            style={{ fontSize: "0.7rem" }}
          >
            Tu build incluye piezas Open Box o reacondicionadas.
          </p>
        )}

        {/* Total */}
        <div className="flex items-baseline justify-between gap-2">
          <span
            className="text-[#525252] uppercase font-medium tracking-widest"
            style={{ fontSize: "0.65rem" }}
          >
            Total
          </span>
          <span
            className="font-mono font-bold text-[#F5F5F5]"
            style={{ fontSize: "1.25rem" }}
          >
            {fmt(build.total)}
          </span>
        </div>

        {/* Go to summary CTA */}
        {onGoToSummary && (
          <button
            type="button"
            onClick={onGoToSummary}
            disabled={build.items.length === 0}
            className="w-full rounded-md py-2.5 font-medium text-center disabled:opacity-40 disabled:cursor-not-allowed outline-none focus-visible:ring-2 focus-visible:ring-[#06B6D4] focus-visible:ring-offset-2 focus-visible:ring-offset-[#161616]"
            style={{
              backgroundColor: "#06B6D4",
              color: "#0A0A0A",
              fontSize: "0.85rem",
              transition: "background-color 300ms cubic-bezier(0.4, 0, 0.2, 1)",
            }}
            onMouseEnter={(e) =>
              ((e.currentTarget as HTMLButtonElement).style.backgroundColor =
                "#0891B2")
            }
            onMouseLeave={(e) =>
              ((e.currentTarget as HTMLButtonElement).style.backgroundColor =
                "#06B6D4")
            }
          >
            Ver resumen del build
          </button>
        )}
      </div>
    </aside>
  );
}
