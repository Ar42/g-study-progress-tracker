import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { Button, Card, CardHeader } from "../../../components/ui";
import { cn } from "../../../lib/cn";
import type { QnA } from "../algorithms/types";

/** Exam-style questions; answers stay hidden until you try to recall them. */
export function QnaList({ items, title = "Most asked exam Q&A" }: { readonly items: readonly QnA[]; readonly title?: string }) {
  const [open, setOpen] = useState<ReadonlySet<number>>(new Set());
  const all = open.size === items.length;
  const toggle = (i: number) =>
    setOpen((s) => {
      const n = new Set(s);
      if (n.has(i)) n.delete(i);
      else n.add(i);
      return n;
    });

  return (
    <Card>
      <CardHeader
        title={title}
        description="Try to answer in your head first, then reveal."
        actions={
          <Button size="sm" variant="secondary" onClick={() => setOpen(all ? new Set() : new Set(items.map((_, i) => i)))}>
            {all ? "Hide all" : "Show all answers"}
          </Button>
        }
      />
      <ul className="divide-y divide-border">
        {items.map((item, i) => {
          const isOpen = open.has(i);
          return (
            <li key={i}>
              <button type="button" onClick={() => toggle(i)} aria-expanded={isOpen} className="flex w-full cursor-pointer items-start gap-3 px-4 py-3.5 text-left hover:bg-surface-2/60 sm:px-5">
                <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-md bg-primary-soft font-numbers text-[11px] font-bold text-primary">{i + 1}</span>
                <span className="flex-1 text-sm font-semibold text-fg">{item.q}</span>
                <ChevronDown className={cn("mt-0.5 size-4 shrink-0 text-fg-subtle transition-transform", isOpen && "rotate-180")} />
              </button>
              {isOpen && <p className="animate-rise px-4 pb-4 pl-12 text-sm leading-relaxed text-fg-muted sm:px-5 sm:pl-13">{item.a}</p>}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
