import { useState, useEffect } from "react";
import type {
  BuildState,
  Category,
  CompatibilityCheckResult,
  CompatibilityIssue,
  BuildOut,
} from "../lib/types";
import { compatibilityApi, buildsApi } from "../lib/api";

interface Props {
  buildState: BuildState;
  categories: Category[];
  onBack: () => void;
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

function CompatibilityPanel({
  result,
  loading,
  error,
}: {
  result: CompatibilityCheckResult | null;
  loading: boolean;
  error: string | null;
}) {
  if (loading) {
    return (
      <div
        className="rounded-lg px-4 py-3 flex items-center gap-3"
        style={{ backgroundColor: "#161616", border: "1px solid #262626" }}
      >
        <div
          className="shrink-0 rounded-full animate-pulse"
          style={{ width: "8px", height: "8px", backgroundColor: "#525252" }}
        />
        <span className="text-[#525252]" style={{ fontSize: "0.8rem" }}>
          Verificando compatibilidad…
        </span>
      </div>
    );
  }

  if (error) {
    return (
      <div
        className="rounded-lg px-4 py-3"
        style={{ backgroundColor: "#161616", border: "1px solid #EF4444" }}
      >
        <p className="text-[#EF4444]" style={{ fontSize: "0.8rem" }}>
          No se pudo verificar compatibilidad: {error}
        </p>
      </div>
    );
  }

  if (!result) return null;

  const blockers = result.issues.filter((i) => i.is_blocker);
  const warnings = result.issues.filter((i) => !i.is_blocker);

  const borderColor = result.compatible ? "#22C55E" : "#EF4444";
  const dotColor = result.compatible ? "#22C55E" : "#EF4444";
  const statusLabel = result.compatible
    ? "Compatible"
    : `${blockers.length} problema${blockers.length !== 1 ? "s" : ""} de compatibilidad`;

  return (
    <div
      className="rounded-lg overflow-hidden"
      style={{ border: `1px solid ${borderColor}` }}
    >
      {/* Header */}
      <div
        className="flex items-center gap-3 px-4 py-3"
        style={{ backgroundColor: "#161616" }}
      >
        <div
          className="shrink-0 rounded-full"
          style={{ width: "8px", height: "8px", backgroundColor: dotColor }}
        />
        <span
          className="font-medium"
          style={{ fontSize: "0.85rem", color: dotColor }}
        >
          {statusLabel}
        </span>
        {result.checked_pairs > 0 && (
          <span
            className="ml-auto text-[#525252]"
            style={{ fontSize: "0.7rem" }}
          >
            {result.checked_pairs} par{result.checked_pairs !== 1 ? "es" : ""} verificado{result.checked_pairs !== 1 ? "s" : ""}
          </span>
        )}
      </div>

      {/* Issues list */}
      {result.issues.length > 0 && (
        <div
          className="flex flex-col divide-y divide-[#262626]"
          style={{ borderTop: "1px solid #262626" }}
        >
          {blockers.map((issue, idx) => (
            <IssueRow key={`blocker-${idx}`} issue={issue} />
          ))}
          {warnings.map((issue, idx) => (
            <IssueRow key={`warn-${idx}`} issue={issue} />
          ))}
        </div>
      )}

      {result.compatible && result.issues.length === 0 && (
        <div
          className="px-4 py-3"
          style={{ borderTop: "1px solid #262626", backgroundColor: "#0D1A0D" }}
        >
          <p className="text-[#22C55E]" style={{ fontSize: "0.8rem" }}>
            Todos los componentes son compatibles entre sí.
          </p>
        </div>
      )}
    </div>
  );
}

function IssueRow({ issue }: { issue: CompatibilityIssue }) {
  const color = issue.is_blocker ? "#EF4444" : "#FF9800";
  const icon = issue.is_blocker ? "✕" : "⚠";

  return (
    <div className="flex gap-3 px-4 py-3" style={{ backgroundColor: "#161616" }}>
      <span
        className="shrink-0 font-mono font-bold"
        style={{ fontSize: "0.75rem", color, marginTop: "1px" }}
      >
        {icon}
      </span>
      <div className="flex flex-col gap-0.5">
        <p style={{ fontSize: "0.8rem", color: "#F5F5F5" }}>{issue.description}</p>
        {(issue.source_value || issue.target_value) && (
          <p className="text-[#525252] font-mono" style={{ fontSize: "0.7rem" }}>
            {issue.source_value}
            {issue.source_value && issue.target_value ? " · " : ""}
            {issue.target_value}
          </p>
        )}
      </div>
    </div>
  );
}

export default function BuildSummary({ buildState, categories, onBack }: Props) {
  const [compatResult, setCompatResult] = useState<CompatibilityCheckResult | null>(null);
  const [compatLoading, setCompatLoading] = useState(false);
  const [compatError, setCompatError] = useState<string | null>(null);

  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [shareLoading, setShareLoading] = useState(false);
  const [shareError, setShareError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const fmt = (n: number) =>
    new Intl.NumberFormat("es-CL", {
      style: "currency",
      currency: "CLP",
      maximumFractionDigits: 0,
    }).format(n);

  const orderedCategories = categories
    .filter((c) => c.build_order != null)
    .sort((a, b) => (a.build_order! - b.build_order!));

  // Run compatibility check on mount if there are ≥2 items
  useEffect(() => {
    if (buildState.items.length < 2) return;

    const productIds = buildState.items.map((i) => i.product_id);
    setCompatLoading(true);
    setCompatError(null);

    compatibilityApi
      .check({ product_ids: productIds })
      .then((res) => {
        if (res.ok) {
          setCompatResult(res.data);
        } else {
          setCompatError(res.error);
        }
      })
      .finally(() => setCompatLoading(false));
  }, []);

  async function handleShare() {
    setShareLoading(true);
    setShareError(null);

    // Generate a simple session id for this build
    const sessionId = `summary-${Date.now()}`;

    const payload = {
      session_id: sessionId,
      items: buildState.items.map((item) => ({
        product_id: item.product_id,
        store_id: item.store_id,
        category_id: item.category_id,
        price_at_add: item.price,
      })),
    };

    const res = await buildsApi.create(payload);

    if (res.ok) {
      const url = `${window.location.origin}/build/${res.data.share_token}`;
      setShareUrl(url);
    } else {
      setShareError(res.error);
    }
    setShareLoading(false);
  }

  async function handleCopy() {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback: select text
    }
  }

  const hasNonNew = buildState.items.some(
    (item) => item.condition && item.condition !== "new"
  );

  return (
    <div className="flex flex-col gap-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <button
          type="button"
          onClick={onBack}
          className="flex items-center gap-2 text-[#525252] hover:text-[#F5F5F5] outline-none focus-visible:ring-1 focus-visible:ring-[#06B6D4] rounded"
          style={{ fontSize: "0.8rem", transition: "color 200ms" }}
        >
          <svg
            width="14"
            height="14"
            viewBox="0 0 14 14"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <path
              d="M11 7H3M7 3L3 7l4 4"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          Volver a editar
        </button>
        <h1
          className="text-[#F5F5F5] font-semibold"
          style={{ fontSize: "1.1rem" }}
        >
          Resumen del Build
        </h1>
      </div>

      {/* Parts list */}
      <div
        className="rounded-lg overflow-hidden"
        style={{ backgroundColor: "#161616", border: "1px solid #262626" }}
      >
        <div
          className="px-4 py-3"
          style={{ borderBottom: "1px solid #262626" }}
        >
          <span
            className="uppercase font-medium tracking-widest text-[#525252]"
            style={{ fontSize: "0.65rem", letterSpacing: "0.12em" }}
          >
            Componentes
          </span>
        </div>

        <div className="flex flex-col divide-y divide-[#262626]">
          {orderedCategories.map((category) => {
            const item = buildState.items.find((i) => i.category_id === category.id);

            return (
              <div
                key={category.id}
                className="flex items-start gap-4 px-4 py-3"
              >
                {/* Category label */}
                <div className="shrink-0" style={{ minWidth: "120px" }}>
                  <span
                    className="text-[#525252] uppercase font-medium"
                    style={{ fontSize: "0.65rem", letterSpacing: "0.06em" }}
                  >
                    {category.name}
                  </span>
                </div>

                {/* Product info */}
                {item ? (
                  <div className="flex flex-1 items-start justify-between gap-3 min-w-0">
                    <div className="flex flex-col gap-0.5 min-w-0">
                      <span
                        className="text-[#F5F5F5] leading-snug"
                        style={{ fontSize: "0.85rem" }}
                      >
                        {item.product_name}
                      </span>
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <ConditionBadge condition={item.condition} />
                        {item.store_name && (
                          <span
                            className="text-[#525252]"
                            style={{ fontSize: "0.7rem" }}
                          >
                            {item.store_name}
                          </span>
                        )}
                      </div>
                    </div>
                    <span
                      className="font-mono font-bold text-[#06B6D4] shrink-0"
                      style={{ fontSize: "0.9rem" }}
                    >
                      {fmt(item.price)}
                    </span>
                  </div>
                ) : (
                  <span className="text-[#525252]" style={{ fontSize: "0.85rem" }}>
                    Sin seleccionar
                  </span>
                )}
              </div>
            );
          })}
        </div>

        {/* Total */}
        <div
          className="flex items-baseline justify-between px-4 py-4"
          style={{ borderTop: "1px solid #262626", backgroundColor: "#0E0E0E" }}
        >
          <span
            className="text-[#525252] uppercase font-medium tracking-widest"
            style={{ fontSize: "0.65rem" }}
          >
            Total
          </span>
          <span
            className="font-mono font-bold text-[#F5F5F5]"
            style={{ fontSize: "1.4rem" }}
          >
            {fmt(buildState.total)}
          </span>
        </div>
      </div>

      {/* Non-new notice */}
      {hasNonNew && (
        <p
          className="text-[#FF9800] leading-tight"
          style={{ fontSize: "0.75rem" }}
        >
          Este build incluye piezas Open Box o reacondicionadas. Verificá las
          garantías antes de comprar.
        </p>
      )}

      {/* Compatibility */}
      {buildState.items.length >= 2 && (
        <div className="flex flex-col gap-2">
          <span
            className="text-[#525252] uppercase font-medium tracking-widest"
            style={{ fontSize: "0.65rem", letterSpacing: "0.12em" }}
          >
            Compatibilidad
          </span>
          <CompatibilityPanel
            result={compatResult}
            loading={compatLoading}
            error={compatError}
          />
        </div>
      )}

      {/* Share */}
      <div
        className="rounded-lg px-4 py-4 flex flex-col gap-3"
        style={{ backgroundColor: "#161616", border: "1px solid #262626" }}
      >
        <div className="flex flex-col gap-1">
          <span
            className="text-[#F5F5F5] font-medium"
            style={{ fontSize: "0.9rem" }}
          >
            Compartir build
          </span>
          <span className="text-[#525252]" style={{ fontSize: "0.8rem" }}>
            Generá un link para compartir este build con cualquier persona.
          </span>
        </div>

        {!shareUrl ? (
          <div className="flex flex-col gap-2">
            <button
              type="button"
              onClick={handleShare}
              disabled={shareLoading || buildState.items.length === 0}
              className="flex items-center justify-center gap-2 rounded-md py-2.5 font-medium disabled:opacity-40 disabled:cursor-not-allowed outline-none focus-visible:ring-2 focus-visible:ring-[#06B6D4] focus-visible:ring-offset-2 focus-visible:ring-offset-[#161616]"
              style={{
                backgroundColor: "#06B6D4",
                color: "#0A0A0A",
                fontSize: "0.85rem",
                transition: "background-color 300ms",
              }}
              onMouseEnter={(e) =>
                !shareLoading &&
                ((e.currentTarget as HTMLButtonElement).style.backgroundColor = "#0891B2")
              }
              onMouseLeave={(e) =>
                ((e.currentTarget as HTMLButtonElement).style.backgroundColor = "#06B6D4")
              }
            >
              {shareLoading ? (
                <>
                  <svg
                    className="animate-spin"
                    width="14"
                    height="14"
                    viewBox="0 0 14 14"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <circle
                      cx="7"
                      cy="7"
                      r="5"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeDasharray="20"
                      strokeDashoffset="10"
                    />
                  </svg>
                  Guardando…
                </>
              ) : (
                <>
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 14 14"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M10 5a2 2 0 100-4 2 2 0 000 4zM4 8a2 2 0 100-4 2 2 0 000 4zM10 13a2 2 0 100-4 2 2 0 000 4zM6 7.5l2.5-1.5M8.5 9.5L6 8"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                    />
                  </svg>
                  Generar link para compartir
                </>
              )}
            </button>
            {shareError && (
              <p className="text-[#EF4444]" style={{ fontSize: "0.75rem" }}>
                Error: {shareError}
              </p>
            )}
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            <div
              className="flex items-center gap-2 rounded-md px-3 py-2.5"
              style={{ backgroundColor: "#0E0E0E", border: "1px solid #262626" }}
            >
              <span
                className="flex-1 font-mono text-[#06B6D4] truncate"
                style={{ fontSize: "0.75rem" }}
              >
                {shareUrl}
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="shrink-0 rounded px-2.5 py-1 font-medium text-[#0A0A0A] outline-none focus-visible:ring-1 focus-visible:ring-[#06B6D4]"
                style={{
                  backgroundColor: copied ? "#22C55E" : "#06B6D4",
                  fontSize: "0.75rem",
                  transition: "background-color 200ms",
                }}
              >
                {copied ? "Copiado" : "Copiar"}
              </button>
            </div>
            <p className="text-[#525252]" style={{ fontSize: "0.7rem" }}>
              Cualquier persona con este link puede ver tu build.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
