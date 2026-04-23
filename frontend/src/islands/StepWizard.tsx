import type { CategoryOut, BuildStateItem } from "../lib/types";

interface StepWizardProps {
  categories: CategoryOut[];
  currentCategoryId: number | null;
  selectedItems: BuildStateItem[];
  onStepClick: (categoryId: number) => void;
}

export default function StepWizard({
  categories,
  currentCategoryId,
  selectedItems,
  onStepClick,
}: StepWizardProps) {
  const orderedCategories = categories
    .filter((c) => c.build_order != null)
    .sort((a, b) => a.build_order! - b.build_order!);

  return (
    <nav
      className="flex items-center gap-0 overflow-x-auto pb-2"
      aria-label="Pasos del configurador"
      style={{ scrollbarWidth: "thin" }}
    >
      {orderedCategories.map((cat, idx) => {
        const isActive = cat.id === currentCategoryId;
        const isCompleted = selectedItems.some(
          (item) => item.category_id === cat.id,
        );
        const stepNumber = idx + 1;

        return (
          <div key={cat.id} className="flex items-center shrink-0">
            {/* Connector line */}
            {idx > 0 && (
              <div
                className="h-px"
                style={{
                  width: "24px",
                  backgroundColor: isCompleted ? "#06B6D4" : "#262626",
                  transition: "background-color 300ms",
                }}
              />
            )}

            <button
              type="button"
              onClick={() => onStepClick(cat.id)}
              className={[
                "flex items-center gap-2 px-3 py-2 rounded-md outline-none",
                "focus-visible:ring-2 focus-visible:ring-[#06B6D4] focus-visible:ring-offset-2 focus-visible:ring-offset-[#0A0A0A]",
                "transition-all duration-200",
              ].join(" ")}
              style={{
                backgroundColor: isActive ? "#1E1E1E" : "transparent",
                border: isActive
                  ? "1px solid #06B6D4"
                  : "1px solid transparent",
              }}
              aria-current={isActive ? "step" : undefined}
            >
              {/* Step circle */}
              <span
                className="flex items-center justify-center shrink-0 rounded-full font-mono font-bold"
                style={{
                  width: "24px",
                  height: "24px",
                  fontSize: "0.7rem",
                  backgroundColor: isCompleted
                    ? "#06B6D4"
                    : isActive
                      ? "#1E1E1E"
                      : "#161616",
                  color: isCompleted
                    ? "#0A0A0A"
                    : isActive
                      ? "#06B6D4"
                      : "#525252",
                  border: isCompleted
                    ? "none"
                    : isActive
                      ? "1px solid #06B6D4"
                      : "1px solid #262626",
                  transition: "all 300ms",
                }}
              >
                {isCompleted ? (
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
                ) : (
                  stepNumber
                )}
              </span>

              {/* Label */}
              <span
                className="whitespace-nowrap"
                style={{
                  fontSize: "0.8rem",
                  fontWeight: isActive ? 600 : 500,
                  color: isActive
                    ? "#F5F5F5"
                    : isCompleted
                      ? "#06B6D4"
                      : "#525252",
                  transition: "color 200ms",
                }}
              >
                {cat.name}
              </span>
            </button>
          </div>
        );
      })}
    </nav>
  );
}
