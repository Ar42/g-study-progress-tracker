import { Card, CardHeader } from "../../../components/ui";
import { cn } from "../../../lib/cn";
import type { AlgorithmDef } from "../algorithms/types";

const tone = (c: string) => (c.includes("n²") ? "text-danger" : c.includes("log n") && !c.includes("n log") ? "text-success" : c === "O(1)" ? "text-success" : c.includes("n log n") ? "text-primary" : "text-fg");

export function AlgorithmOverview({ algo }: { readonly algo: AlgorithmDef }) {
  const c = algo.complexity;
  const rows: [string, string][] = [
    ["Best", c.best],
    ["Average", c.average],
    ["Worst", c.worst],
    ["Space", c.space],
  ];
  return (
    <Card>
      <CardHeader title="Understand the idea" />
      <div className="grid gap-5 p-4 sm:p-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,20rem)]">
        <div className="space-y-3 text-sm leading-relaxed text-fg-muted">
          {algo.idea.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
          <p className="rounded-xl border-l-4 border-primary bg-primary-soft px-3.5 py-2.5 text-fg">
            <b className="text-primary">Think of it like: </b>
            {algo.analogy}
          </p>
          <div>
            <p className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-fg-subtle">When to use</p>
            <ul className="list-disc space-y-1 pl-5">
              {algo.whenToUse.map((w) => (
                <li key={w}>{w}</li>
              ))}
            </ul>
          </div>
        </div>
        <div className="space-y-3">
          <div className="overflow-hidden rounded-xl border border-border">
            <table className="w-full text-sm">
              <tbody className="divide-y divide-border">
                {rows.map(([k, v]) => (
                  <tr key={k}>
                    <th className="bg-surface-2 px-3 py-2 text-left text-xs font-semibold text-fg-subtle">{k}</th>
                    <td className={cn("px-3 py-2 font-mono text-xs font-semibold", k === "Space" ? "text-fg" : tone(v))}>{v}</td>
                  </tr>
                ))}
                {c.stable !== undefined && (
                  <tr>
                    <th className="bg-surface-2 px-3 py-2 text-left text-xs font-semibold text-fg-subtle">Stable</th>
                    <td className={cn("px-3 py-2 text-xs font-semibold", c.stable ? "text-success" : "text-danger")}>{c.stable ? "Yes" : "No"}</td>
                  </tr>
                )}
                {c.inPlace !== undefined && (
                  <tr>
                    <th className="bg-surface-2 px-3 py-2 text-left text-xs font-semibold text-fg-subtle">In-place</th>
                    <td className={cn("px-3 py-2 text-xs font-semibold", c.inPlace ? "text-success" : "text-danger")}>{c.inPlace ? "Yes" : "No"}</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </Card>
  );
}
