import { useEffect, useMemo, useRef, useState } from "react";
import { Lightbulb } from "lucide-react";
import { Card, CardHeader } from "../../../components/ui";
import { cn } from "../../../lib/cn";
import type { AlgorithmDef } from "../algorithms/types";
import { useStepPlayer } from "../hooks/useStepPlayer";
import { ArrayBars, BarLegend } from "./ArrayBars";
import { InputEditor, type AlgoInput } from "./InputEditor";
import { PlayerControls } from "./PlayerControls";

/** Editable input → recorded steps → bars + pseudocode + narration, all in sync. */
export function AlgorithmVisualizer({ algo }: { readonly algo: AlgorithmDef }) {
  const defaults: AlgoInput = useMemo(
    () => ({
      values: algo.needsSorted ? [...algo.defaultInput].sort((a, b) => a - b) : algo.defaultInput,
      target: algo.defaultTarget ?? 0,
    }),
    [algo],
  );
  const [input, setInput] = useState<AlgoInput>(defaults);
  const steps = useMemo(() => algo.run(input.values, input.target), [algo, input]);
  const player = useStepPlayer(steps.length, steps);
  const step = steps[player.index];

  return (
    <Card>
      <CardHeader title="Visualize it" description="Click Next / Prev (or press → / ←) to move one step at a time." />
      <div className="space-y-5 p-4 sm:p-5">
        <InputEditor key={algo.id} value={input} defaults={defaults} withTarget={algo.kind === "search"} sortInput={!!algo.needsSorted} maxValue={algo.maxValue} onChange={setInput} />

        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,20rem)]">
          <div className="space-y-4">
            <div className="rounded-xl border border-border bg-surface-2/40 p-3 sm:p-4">
              <ArrayBars step={step} />
              <VarsRow step={step} />
            </div>
            <BarLegend kind={algo.kind} />
            <Narration index={player.index} message={step.message} />
            <PlayerControls player={player} total={steps.length} />
          </div>
          <div className="space-y-4">
            <Pseudocode lines={algo.pseudocode} active={step.line} />
            <StepLog messages={steps.map((s) => s.message)} index={player.index} onPick={player.goTo} />
          </div>
        </div>
      </div>
    </Card>
  );
}

function VarsRow({ step }: { readonly step: ReturnType<AlgorithmDef["run"]>[number] }) {
  const entries = Object.entries(step.vars ?? {});
  return (
    <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-border pt-2 text-xs">
      {entries.map(([k, v]) => (
        <span key={k} className="text-fg-muted">
          {k} = <b className="font-numbers text-fg">{v}</b>
        </span>
      ))}
      <span className="ml-auto text-fg-subtle">
        comparisons <b className="font-numbers text-fg">{step.stats.comparisons}</b> · swaps/writes <b className="font-numbers text-fg">{step.stats.swaps}</b>
      </span>
    </div>
  );
}

function Narration({ index, message }: { readonly index: number; readonly message: string }) {
  return (
    <div key={index} className="flex animate-rise gap-3 rounded-xl border border-primary/25 bg-primary-soft p-3.5">
      <Lightbulb className="mt-0.5 size-4 shrink-0 text-primary" />
      <p className="text-sm leading-relaxed text-fg">
        <span className="mr-1.5 font-semibold text-primary">Step {index + 1}.</span>
        {message}
      </p>
    </div>
  );
}

export function Pseudocode({ lines, active }: { readonly lines: readonly string[]; readonly active?: number }) {
  return (
    <div className="overflow-hidden rounded-xl border border-border bg-surface-2">
      <p className="border-b border-border px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-fg-subtle">Pseudocode</p>
      <ol className="overflow-x-auto py-1.5 font-mono text-xs leading-6">
        {lines.map((l, i) => (
          <li
            key={i}
            className={cn(
              "flex gap-3 whitespace-pre px-3 transition-colors",
              i === active ? "bg-amber-400/20 font-semibold text-fg" : "text-fg-muted",
            )}
          >
            <span className="w-4 shrink-0 text-right text-fg-subtle/70">{i + 1}</span>
            {l}
          </li>
        ))}
      </ol>
    </div>
  );
}

function StepLog({ messages, index, onPick }: { readonly messages: readonly string[]; readonly index: number; readonly onPick: (i: number) => void }) {
  const box = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const el = box.current?.querySelector<HTMLElement>(`[data-i="${index}"]`);
    if (el && box.current) box.current.scrollTop = el.offsetTop - box.current.clientHeight / 2;
  }, [index]);
  return (
    <div className="overflow-hidden rounded-xl border border-border">
      <p className="border-b border-border px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-fg-subtle">All steps · click to jump</p>
      <ol ref={box} className="relative max-h-72 overflow-y-auto">
        {messages.map((m, i) => (
          <li key={i} data-i={i}>
            <button
              type="button"
              onClick={() => onPick(i)}
              className={cn(
                "flex w-full cursor-pointer gap-2 px-3 py-1.5 text-left text-xs leading-snug transition-colors",
                i === index ? "bg-primary-soft text-fg" : i < index ? "text-fg-muted hover:bg-surface-2" : "text-fg-subtle/70 hover:bg-surface-2",
              )}
            >
              <span className="w-5 shrink-0 text-right font-numbers text-fg-subtle">{i + 1}</span>
              <span>{m}</span>
            </button>
          </li>
        ))}
      </ol>
    </div>
  );
}
