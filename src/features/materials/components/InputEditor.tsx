import { useState } from "react";
import { RotateCcw, Shuffle } from "lucide-react";
import { Button, Field, Input } from "../../../components/ui";

const MIN_ITEMS = 2;
const MAX_ITEMS = 16;
const DEFAULT_MAX_VALUE = 999;

export interface AlgoInput {
  readonly values: readonly number[];
  readonly target: number;
}

/** Parses "5, 3 8;1" → [5, 3, 8, 1] or returns an error message. */
function parseValues(text: string, max: number): number[] | string {
  const parts = text.split(/[\s,;]+/).filter(Boolean);
  if (parts.length < MIN_ITEMS) return `Enter at least ${MIN_ITEMS} numbers.`;
  if (parts.length > MAX_ITEMS) return `Use at most ${MAX_ITEMS} numbers so the bars stay readable.`;
  const nums = parts.map(Number);
  if (nums.some((n) => !Number.isInteger(n) || n < 0 || n > max)) return `Only whole numbers from 0 to ${max}.`;
  return nums;
}

function randomValues(max: number, count = 8 + Math.floor(Math.random() * 4)): number[] {
  return Array.from({ length: count }, () => Math.floor(Math.random() * (Math.min(max, 99) + 1)));
}

export interface InputEditorProps {
  readonly value: AlgoInput;
  readonly defaults: AlgoInput;
  readonly withTarget: boolean;
  readonly sortInput: boolean;
  readonly maxValue?: number;
  readonly onChange: (next: AlgoInput) => void;
}

export function InputEditor({ value, defaults, withTarget, sortInput, maxValue = DEFAULT_MAX_VALUE, onChange }: InputEditorProps) {
  const [text, setText] = useState(value.values.join(", "));
  const [target, setTarget] = useState(String(value.target));
  const [error, setError] = useState<string | null>(null);

  const commit = (values: number[], t: number) => {
    const v = sortInput ? [...values].sort((a, b) => a - b) : values;
    setText(v.join(", "));
    setTarget(String(t));
    setError(null);
    onChange({ values: v, target: t });
  };

  const apply = () => {
    const parsed = parseValues(text, maxValue);
    if (typeof parsed === "string") return setError(parsed);
    const t = Number(target);
    if (withTarget && (!Number.isInteger(t) || target.trim() === "")) return setError("Target must be a whole number.");
    commit(parsed, withTarget ? t : 0);
  };

  const random = () => {
    const v = randomValues(maxValue);
    // Pick a target that is usually present, sometimes absent, so both paths get practised.
    const t = Math.random() < 0.8 ? v[Math.floor(Math.random() * v.length)] : 100 + Math.floor(Math.random() * 50);
    commit(v, t);
  };

  return (
    <form
      className="flex flex-col gap-3 sm:flex-row sm:items-start"
      onSubmit={(e) => {
        e.preventDefault();
        apply();
      }}
    >
      <Field label="Input array" hint={sortInput ? "Will be sorted automatically — binary search needs sorted data." : `${MIN_ITEMS}–${MAX_ITEMS} numbers from 0 to ${maxValue}, comma or space separated.`} error={error ?? undefined} className="flex-1">
        <Input value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g. 5, 3, 8, 1" inputMode="numeric" />
      </Field>
      {withTarget && (
        <Field label="Target" className="sm:w-28">
          <Input value={target} onChange={(e) => setTarget(e.target.value)} inputMode="numeric" />
        </Field>
      )}
      <div className="flex flex-wrap gap-2 sm:mt-5.5">
        <Button type="submit">Apply</Button>
        <Button variant="secondary" icon={<Shuffle className="size-4" />} onClick={random}>
          Random
        </Button>
        <Button variant="ghost" icon={<RotateCcw className="size-4" />} onClick={() => commit([...defaults.values], defaults.target)} aria-label="Reset to the default input">
          Reset
        </Button>
      </div>
    </form>
  );
}
