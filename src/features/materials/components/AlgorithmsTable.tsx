import { Link } from "react-router-dom";
import { Card, CardHeader } from "../../../components/ui";
import { cn } from "../../../lib/cn";
import { ALGORITHMS } from "../algorithms/catalog";
import { ADAPTIVE, APPROACH, BEST_FOR, GLOSSARY, ONLINE } from "../algorithms/comparison";

const tcTone = (c: string) => (c.includes("n²") ? "text-danger" : c.includes("n log n") ? "text-primary" : "text-success");

const yesNo = (v: boolean | undefined) =>
  v === undefined ? <span className="text-fg-subtle">—</span> : <span className={cn("font-semibold", v ? "text-success" : "text-danger")}>{v ? "Yes" : "No"}</span>;

const HEAD = ["Algorithm", "Type", "Approach", "Best TC", "Avg TC", "Worst TC", "Space (MC)", "In-place", "Stable", "Adaptive", "Online", "Comparison", "Use it when"];

/** Every algorithm (search + sort) side by side: time, memory, properties and when to use. */
export function AlgorithmsTable({ base }: { readonly base: string }) {
  return (
    <Card className="overflow-hidden">
      <CardHeader title="All algorithms — differences at a glance" description="TC = time complexity, MC = memory (space) complexity. Unsure about a column? See “What these terms mean” below." />
      <div className="overflow-x-auto">
        <table className="w-full min-w-[70rem] text-xs">
          <thead className="bg-surface-2 text-left text-fg-subtle">
            <tr>
              {HEAD.map((h, i) => (
                <th key={h} className={cn("px-3 py-2 font-semibold whitespace-nowrap", i === 0 && "sticky left-0 bg-surface-2")}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {ALGORITHMS.map((a) => {
              const sort = a.kind === "sort";
              return (
                <tr key={a.id} className="hover:bg-surface-2/50">
                  <td className="sticky left-0 bg-surface px-3 py-2 font-semibold whitespace-nowrap text-fg">
                    <Link to={`${base}/${a.id}`} className="hover:text-primary">
                      {a.name}
                    </Link>
                  </td>
                  <td className="px-3 py-2 text-fg-muted capitalize">{a.kind}</td>
                  <td className="px-3 py-2 whitespace-nowrap text-fg-muted">{APPROACH[a.id]}</td>
                  {[a.complexity.best, a.complexity.average, a.complexity.worst].map((c, i) => (
                    <td key={i} className={cn("px-3 py-2 font-mono font-semibold whitespace-nowrap", tcTone(c))}>
                      {c}
                    </td>
                  ))}
                  <td className="px-3 py-2 font-mono text-fg-muted">{a.complexity.space}</td>
                  <td className="px-3 py-2">{yesNo(sort ? a.complexity.inPlace : undefined)}</td>
                  <td className="px-3 py-2">{yesNo(sort ? a.complexity.stable : undefined)}</td>
                  <td className="px-3 py-2">{yesNo(ADAPTIVE[a.id])}</td>
                  <td className="px-3 py-2">{yesNo(ONLINE[a.id])}</td>
                  <td className="px-3 py-2">{yesNo(a.comparisonBased !== false)}</td>
                  <td className="min-w-56 px-3 py-2 text-fg-muted">{BEST_FOR[a.id]}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="border-t border-border px-4 py-2.5 text-[11px] text-fg-subtle sm:px-5">
        <span className="text-success">green</span> = O(1) / log n / linear · <span className="text-primary">blue</span> = n log n · <span className="text-danger">red</span> = n² · “—” = not applicable (in-place / stable / adaptive / online are sorting properties) · k = largest value
      </p>
    </Card>
  );
}

/** Plain explanations of the column terms. */
export function TermsGlossary() {
  return (
    <Card>
      <CardHeader title="What these terms mean" description="The words exams use to compare algorithms." />
      <dl className="grid gap-px bg-border sm:grid-cols-2">
        {GLOSSARY.map((t) => (
          <div key={t.term} className="space-y-1 bg-surface p-4 sm:p-5">
            <dt className="text-sm font-semibold text-fg">{t.term}</dt>
            <dd className="text-sm leading-relaxed text-fg-muted">{t.meaning}</dd>
            <dd className="text-xs text-fg-subtle">
              <span className="font-semibold text-primary">e.g. </span>
              {t.example}
            </dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}
