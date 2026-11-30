import { useCallback, useState } from "react";

/** Manual stepping through a fixed number of frames. Resets to the first frame whenever `resetKey` changes. */
export function useStepPlayer(total: number, resetKey: unknown) {
  const [index, setIndex] = useState(0);
  const [prevKey, setPrevKey] = useState(resetKey);

  // Reset during render when the run changes (avoids a stale frame flash).
  if (prevKey !== resetKey) {
    setPrevKey(resetKey);
    setIndex(0);
  }

  const last = Math.max(0, total - 1);
  const atEnd = index >= last;

  const next = useCallback(() => setIndex((i) => Math.min(i + 1, last)), [last]);
  const prev = useCallback(() => setIndex((i) => Math.max(i - 1, 0)), []);
  const goTo = useCallback((i: number) => setIndex(Math.max(0, Math.min(i, last))), [last]);

  return { index, next, prev, goTo, atEnd, last };
}

export type StepPlayer = ReturnType<typeof useStepPlayer>;
