import { useEffect } from "react";
import { ChevronLeft, ChevronRight, RotateCcw, SkipForward } from "lucide-react";
import { Button, IconButton } from "../../../components/ui";
import type { StepPlayer } from "../hooks/useStepPlayer";

/** Manual stepping: Prev / Next buttons or the ← / → keys, plus a slider to scrub. */
export function PlayerControls({ player, total }: { readonly player: StepPlayer; readonly total: number }) {
  const { index, next, prev, goTo, last, atEnd } = player;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
      if (e.key === "ArrowRight") next();
      else if (e.key === "ArrowLeft") prev();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [next, prev]);

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <span className="font-numbers text-xs text-fg-subtle tabular-nums">
          {index + 1}/{total}
        </span>
        <input
          type="range"
          min={0}
          max={last}
          value={index}
          onChange={(e) => goTo(Number(e.target.value))}
          aria-label="Step"
          className="h-1.5 flex-1 cursor-pointer accent-(--c-primary)"
        />
      </div>
      <div className="flex items-center justify-between gap-2">
        <IconButton label="Back to first step" icon={<RotateCcw />} onClick={() => goTo(0)} disabled={index === 0} />
        <div className="flex items-center gap-2">
          <Button variant="secondary" icon={<ChevronLeft className="size-4" />} onClick={prev} disabled={index === 0} className="w-28">
            Prev
          </Button>
          <Button onClick={next} disabled={atEnd} className="w-28 flex-row-reverse">
            <ChevronRight className="size-4" />
            Next
          </Button>
        </div>
        <IconButton label="Jump to last step" icon={<SkipForward />} onClick={() => goTo(last)} disabled={atEnd} />
      </div>
    </div>
  );
}
