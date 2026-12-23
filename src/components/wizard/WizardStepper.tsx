import { Check } from "lucide-react";
import { cx } from "../../lib/cx.ts";
import { WIZARD_STEPS, type WizardStepIndex } from "../../lib/wizardDraft.ts";

export function WizardStepper({
  currentStep,
  highestReachedStep,
  onSelectStep,
}: {
  currentStep: WizardStepIndex;
  highestReachedStep: WizardStepIndex;
  onSelectStep: (step: WizardStepIndex) => void;
}) {
  const activeMeta = WIZARD_STEPS[currentStep]!;

  return (
    <nav
      aria-label="Kemajuan 5 langkah pembina website"
      className="rounded-2xl border border-[#DDD9D0] bg-white px-4 py-3 shadow-[0_1px_3px_rgba(24,24,27,0.04)] sm:px-6"
    >
      {/* Desktop / Tablet horizontal side-by-side stepper matching mockup */}
      <ol className="hidden items-center justify-between gap-2 lg:flex">
        {WIZARD_STEPS.map((item, idx) => {
          const isCurrent = item.index === currentStep;
          const isCompleted = item.index < currentStep;
          const isClickable = item.index <= highestReachedStep;

          return (
            <li key={item.number} className="flex min-w-0 flex-1 items-center last:flex-none">
              <button
                type="button"
                disabled={!isClickable}
                aria-current={isCurrent ? "step" : undefined}
                onClick={() => {
                  if (isClickable) onSelectStep(item.index);
                }}
                className={cx(
                  "flex items-center gap-2.5 rounded-xl px-1.5 py-1 text-left transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-[#0B7A5C]",
                  isClickable ? "cursor-pointer" : "cursor-not-allowed opacity-70",
                )}
              >
                <span
                  className={cx(
                    "grid size-7 shrink-0 place-items-center rounded-full text-xs font-bold transition-all",
                    isCurrent
                      ? "bg-[#0B7A5C] text-white ring-4 ring-[#0B7A5C]/15"
                      : isCompleted
                        ? "bg-[#059669] text-white"
                        : "border border-[#D4D0C7] bg-[#FAF9F6] text-[#52525B]",
                  )}
                >
                  {isCompleted ? <Check size={13} strokeWidth={3} aria-hidden="true" /> : item.number}
                </span>
                <span
                  className={cx(
                    "text-xs font-semibold whitespace-nowrap",
                    isCurrent
                      ? "font-bold text-[#0B7A5C]"
                      : isCompleted
                        ? "text-[#18181B]"
                        : "text-[#71717A]",
                  )}
                >
                  {item.shortLabel}
                </span>
              </button>

              {idx < WIZARD_STEPS.length - 1 ? (
                <div
                  aria-hidden="true"
                  className={cx(
                    "mx-2 h-px flex-1",
                    item.index < currentStep ? "bg-[#059669]" : "bg-[#E2DFD7]",
                  )}
                />
              ) : null}
            </li>
          );
        })}
      </ol>

      {/* Mobile / Small Tablet compact stepper */}
      <div className="lg:hidden">
        <ol className="grid grid-cols-5 gap-1.5">
          {WIZARD_STEPS.map((item) => {
            const isCurrent = item.index === currentStep;
            const isCompleted = item.index < currentStep;
            const isClickable = item.index <= highestReachedStep;

            return (
              <li key={item.number} className="flex justify-center">
                <button
                  type="button"
                  disabled={!isClickable}
                  aria-current={isCurrent ? "step" : undefined}
                  onClick={() => {
                    if (isClickable) onSelectStep(item.index);
                  }}
                  className={cx(
                    "grid size-8 place-items-center rounded-full text-xs font-bold transition-all",
                    isCurrent
                      ? "bg-[#0B7A5C] text-white ring-4 ring-[#0B7A5C]/15"
                      : isCompleted
                        ? "bg-[#059669] text-white"
                        : "border border-[#DDD9D0] bg-[#FAF9F6] text-[#52525B]",
                  )}
                >
                  {isCompleted ? <Check size={13} strokeWidth={3} aria-hidden="true" /> : item.number}
                </button>
              </li>
            );
          })}
        </ol>
        <div className="mt-2.5 flex items-center justify-between border-t border-[#EFECE6] pt-2 text-xs">
          <span className="font-bold text-[#0B7A5C]">
            Langkah {activeMeta.number}: {activeMeta.shortLabel}
          </span>
          <span className="font-medium text-[#52525B]">
            {Math.round(((currentStep + 1) / WIZARD_STEPS.length) * 100)}% selesai
          </span>
        </div>
      </div>
    </nav>
  );
}
