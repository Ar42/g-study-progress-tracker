import { cn } from "../../../lib/cn";
import type { AlgoStep } from "../algorithms/types";

/** Colour legend shared by the bars and the legend row. Literal classes so Tailwind sees them. */
const BAR_STATES = {
  idle: { bar: "bg-primary/55", label: "Unsorted / waiting" },
  compare: { bar: "bg-amber-400", label: "Comparing" },
  swap: { bar: "bg-rose-500", label: "Swapped / written" },
  special: { bar: "bg-violet-500", label: "Pivot · key · min · mid" },
  sorted: { bar: "bg-emerald-500", label: "Final position" },
  found: { bar: "bg-emerald-500 ring-4 ring-emerald-400/40", label: "Found" },
  dim: { bar: "bg-fg-subtle/20", label: "Out of range / discarded" },
} as const;

type BarState = keyof typeof BAR_STATES;

function stateOf(step: AlgoStep, i: number): BarState {
  if (step.found === i) return "found";
  if (step.swap?.includes(i)) return "swap";
  if (step.compare?.includes(i)) return "compare";
  if (step.special === i) return "special";
  if (step.sorted?.includes(i)) return "sorted";
  if (step.range && (i < step.range[0] || i > step.range[1])) return "dim";
  return "idle";
}

export function ArrayBars({ step }: { readonly step: AlgoStep }) {
  const max = Math.max(1, ...step.array);
  // Group pointer names by index: { 3: ["lo", "mid"] }.
  const ptrs: Record<number, string[]> = {};
  for (const [name, idx] of Object.entries(step.pointers ?? {})) (ptrs[idx] ??= []).push(name);

  return (
    <div className="w-full">
      <div className="flex h-56 items-end gap-1 sm:h-64 sm:gap-1.5">
        {step.array.map((v, i) => {
          const s = stateOf(step, i);
          return (
            <div key={i} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1">
              <span className={cn("font-numbers text-[10px] font-semibold sm:text-xs", s === "dim" ? "text-fg-subtle/60" : "text-fg")}>{v}</span>
              <div
                className={cn("w-full rounded-t-md transition-all duration-300 ease-out", BAR_STATES[s].bar)}
                style={{ height: `${Math.max(4, (v / max) * 100)}%` }}
              />
            </div>
          );
        })}
      </div>
      {/* index row */}
      <div className="mt-1 flex gap-1 sm:gap-1.5">
        {step.array.map((_, i) => (
          <div key={i} className="min-w-0 flex-1 text-center font-numbers text-[10px] text-fg-subtle">
            {i}
          </div>
        ))}
      </div>
      {/* pointer row */}
      <div className="mt-0.5 flex min-h-8 gap-1 sm:gap-1.5">
        {step.array.map((_, i) => (
          <div key={i} className="flex min-w-0 flex-1 flex-col items-center">
            {ptrs[i] && (
              <>
                <span className="text-[10px] leading-none text-primary">▲</span>
                <span className="truncate text-[10px] font-bold text-primary">{ptrs[i].join(",")}</span>
              </>
            )}
          </div>
        ))}
      </div>
      {step.aux && step.aux.length > 0 && (
        <div className="mt-2 flex flex-wrap gap-4">
          {step.aux.map((buf) => (
            <div key={buf.label} className="space-y-1">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-fg-subtle">{buf.label}</p>
              <div className="flex flex-wrap gap-1">
                {buf.values.map((v, k) => (
                  <div key={k} className="flex flex-col items-center gap-0.5">
                    <span
                      className={cn(
                        "grid size-8 place-items-center rounded-md border font-numbers text-xs font-semibold transition-colors",
                        k === buf.active
                          ? "border-amber-400 bg-amber-400/25 text-fg"
                          : buf.consumed && buf.active !== undefined && k < buf.active
                            ? "border-border bg-surface-2 text-fg-subtle/50 line-through"
                            : v === null
                              ? "border-dashed border-border text-fg-subtle/50"
                              : "border-border bg-surface-2 text-fg",
                      )}
                    >
                      {v ?? "–"}
                    </span>
                    {buf.indexed && <span className="font-numbers text-[10px] text-fg-subtle">{k}</span>}
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function BarLegend({ kind }: { readonly kind: "search" | "sort" }) {
  const keys: BarState[] = kind === "search" ? ["idle", "compare", "special", "found", "dim"] : ["idle", "compare", "swap", "special", "sorted", "dim"];
  return (
    <div className="flex flex-wrap gap-x-4 gap-y-1.5">
      {keys.map((k) => (
        <span key={k} className="inline-flex items-center gap-1.5 text-[11px] text-fg-muted">
          <span className={cn("size-2.5 rounded-sm", BAR_STATES[k].bar.split(" ")[0])} />
          {BAR_STATES[k].label}
        </span>
      ))}
    </div>
  );
}
