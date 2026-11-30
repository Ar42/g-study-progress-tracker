import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Card, CardHeader } from "../../../components/ui";
import { cn } from "../../../lib/cn";
import { ALGORITHMS } from "../algorithms/catalog";
import { ADAPTIVE, TAKEAWAYS, WORST_INPUT } from "../algorithms/comparison";
import { InputEditor, type AlgoInput } from "./InputEditor";

const SORTS = ALGORITHMS.filter((a) => a.kind === "sort");

const yesNo = (v: boolean | undefined) =>
  v === undefined ? <span className="text-fg-subtle">—</span> : <span className={v ? "text-success" : "text-danger"}>{v ? "Yes" : "No"}</span>;

const growthTone = (c: string) => (c.includes("n²") ? "text-danger" : c.includes("log n") ? "text-primary" : "text-success");

/** Full complexity table for every sort in the catalog. */
export function ComplexityTable({ base }: { readonly base: string }) {
  return (
    <Card className="overflow-hidden">
      <CardHeader title="Complexity table" description="The most asked exam table — try to fill it from memory, then check." />
      <div className="overflow-x-auto">
        <table className="w-full min-w-[52rem] text-sm">
          <thead className="bg-surface-2 text-left text-xs text-fg-subtle">
            <tr>
              {["Algorithm", "Best", "Average", "Worst", "Space", "Stable", "In-place", "Adaptive", "Comparison", "Worst-case input"].map((h) => (
                <th key={h} className="px-3 py-2 font-semibold whitespace-nowrap">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border text-xs">
            {SORTS.map((a) => (
              <tr key={a.id}>
                <td className="px-3 py-2 font-semibold text-fg whitespace-nowrap">
                  <Link to={`${base}/${a.id}`} className="hover:text-primary">
                    {a.name}
                  </Link>
                </td>
                {[a.complexity.best, a.complexity.average, a.complexity.worst].map((c, i) => (
                  <td key={i} className={cn("px-3 py-2 font-mono font-semibold whitespace-nowrap", growthTone(c))}>
                    {c}
                  </td>
                ))}
                <td className="px-3 py-2 font-mono text-fg-muted">{a.complexity.space}</td>
                <td className="px-3 py-2 font-semibold">{yesNo(a.complexity.stable)}</td>
                <td className="px-3 py-2 font-semibold">{yesNo(a.complexity.inPlace)}</td>
                <td className="px-3 py-2 font-semibold">{yesNo(ADAPTIVE[a.id])}</td>
                <td className="px-3 py-2 font-semibold">{yesNo(a.comparisonBased !== false)}</td>
                <td className="px-3 py-2 text-fg-muted">{WORST_INPUT[a.id] ?? "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="border-t border-border px-4 py-2.5 text-[11px] text-fg-subtle sm:px-5">
        <span className="text-success">green</span> = linear/constant · <span className="text-primary">blue</span> = n log n · <span className="text-danger">red</span> = n² · k = largest value (counting sort)
      </p>
    </Card>
  );
}

const SIZES = [10, 100, 1_000, 10_000, 1_000_000];
const fmt = (x: number) => (x >= 1e9 ? `${(x / 1e9).toFixed(1)} B` : x >= 1e6 ? `${(x / 1e6).toFixed(1)} M` : x >= 1e3 ? `${(x / 1e3).toFixed(1)} K` : String(Math.round(x)));

/** How the three growth rates explode as n grows. */
function GrowthTable() {
  const rows = [
    { label: "n + k  (counting, k ≈ n)", f: (n: number) => 2 * n, tone: "bg-emerald-500" },
    { label: "n log₂ n  (merge, quick avg)", f: (n: number) => n * Math.log2(n), tone: "bg-primary" },
    { label: "n²  (bubble, selection, insertion)", f: (n: number) => n * n, tone: "bg-rose-500" },
  ];
  const maxLog = Math.log10(1e12);
  return (
    <Card>
      <CardHeader title="Why n log n matters" description="Approximate number of basic operations. Bars use a log scale — each step right is 10× more work." />
      <div className="space-y-4 p-4 sm:p-5">
        {SIZES.map((n) => (
          <div key={n} className="space-y-1.5">
            <p className="text-xs font-semibold text-fg">n = {n.toLocaleString()}</p>
            {rows.map((r) => {
              const v = r.f(n);
              return (
                <div key={r.label} className="flex items-center gap-2 text-[11px]">
                  <span className="w-48 shrink-0 truncate text-fg-muted sm:w-56">{r.label}</span>
                  <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-surface-3">
                    <div className={cn("h-full rounded-full", r.tone)} style={{ width: `${(Math.log10(v) / maxLog) * 100}%` }} />
                  </div>
                  <span className="w-14 shrink-0 text-right font-numbers text-fg">{fmt(v)}</span>
                </div>
              );
            })}
          </div>
        ))}
        <p className="text-xs text-fg-muted">At n = 1,000,000: n² ≈ 10¹² operations (hours), n log n ≈ 2×10⁷ (a fraction of a second).</p>
      </div>
    </Card>
  );
}

const RACE_DEFAULT: AlgoInput = { values: [9, 4, 7, 1, 8, 2, 6, 3, 5], target: 0 };

/** Run every sort on the same input and compare the real counts. */
function SortRace() {
  const [input, setInput] = useState<AlgoInput>(RACE_DEFAULT);
  const results = useMemo(
    () =>
      SORTS.map((a) => {
        const steps = a.run(input.values, 0);
        return { algo: a, ...steps[steps.length - 1].stats };
      }),
    [input],
  );
  const max = Math.max(1, ...results.map((r) => r.comparisons + r.swaps));
  const presets: [string, number[]][] = [
    ["Random", RACE_DEFAULT.values as number[]],
    ["Sorted", [1, 2, 3, 4, 5, 6, 7, 8, 9]],
    ["Reverse", [9, 8, 7, 6, 5, 4, 3, 2, 1]],
    ["Nearly sorted", [1, 2, 4, 3, 5, 6, 8, 7, 9]],
  ];
  return (
    <Card>
      <CardHeader title="Same input, all sorts" description="Real counts from running each algorithm. Try Sorted vs Reverse and watch the best/worst cases appear." />
      <div className="space-y-4 p-4 sm:p-5">
        <div className="flex flex-wrap gap-2">
          {presets.map(([label, v]) => (
            <button
              key={label}
              type="button"
              onClick={() => setInput({ values: v, target: 0 })}
              className={cn(
                "h-8 cursor-pointer rounded-lg border px-3 text-xs font-semibold transition-colors",
                input.values.join() === v.join() ? "border-primary bg-primary-soft text-primary" : "border-border text-fg-muted hover:bg-surface-2",
              )}
            >
              {label}
            </button>
          ))}
        </div>
        <InputEditor key={input.values.join()} value={input} defaults={RACE_DEFAULT} withTarget={false} sortInput={false} maxValue={99} onChange={setInput} />
        <div className="space-y-2.5">
          {results.map((r) => (
            <div key={r.algo.id} className="flex items-center gap-3 text-xs">
              <span className="w-28 shrink-0 font-semibold text-fg">{r.algo.name}</span>
              <div className="flex h-4 flex-1 overflow-hidden rounded-full bg-surface-3">
                <div className="h-full bg-amber-400" style={{ width: `${(r.comparisons / max) * 100}%` }} title={`${r.comparisons} comparisons`} />
                <div className="h-full bg-rose-500" style={{ width: `${(r.swaps / max) * 100}%` }} title={`${r.swaps} swaps/writes`} />
              </div>
              <span className="w-24 shrink-0 text-right font-numbers text-fg-muted">
                {r.comparisons} / {r.swaps}
              </span>
            </div>
          ))}
        </div>
        <div className="flex flex-wrap gap-4 text-[11px] text-fg-muted">
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm bg-amber-400" /> comparisons
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm bg-rose-500" /> swaps / writes
          </span>
        </div>
      </div>
    </Card>
  );
}

export function SortingComparison({ base }: { readonly base: string }) {
  return (
    <>
      <ComplexityTable base={base} />
      <Card>
        <CardHeader title="Key points to remember" />
        <ul className="space-y-2.5 p-4 text-sm leading-relaxed text-fg-muted sm:p-5">
          {TAKEAWAYS.map((t, i) => (
            <li key={i} className="flex gap-3">
              <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-md bg-primary-soft font-numbers text-[11px] font-bold text-primary">{i + 1}</span>
              <span>{t}</span>
            </li>
          ))}
        </ul>
      </Card>
      <SortRace />
      <GrowthTable />
    </>
  );
}
