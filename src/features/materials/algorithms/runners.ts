import type { AlgoStep } from "./types";

type Frame = Omit<AlgoStep, "array" | "stats">;

/** Collects snapshots while an algorithm runs on a working copy of the array. */
function recorder(input: readonly number[]) {
  const a = [...input];
  const steps: AlgoStep[] = [];
  const stats = { comparisons: 0, swaps: 0 };
  const sorted = new Set<number>();
  return {
    a,
    stats,
    sorted,
    push(frame: Frame) {
      steps.push({
        ...frame,
        sorted: frame.sorted ?? [...sorted],
        array: [...a],
        stats: { ...stats },
      });
    },
    swap(i: number, j: number) {
      [a[i], a[j]] = [a[j], a[i]];
      stats.swaps++;
    },
    steps,
  };
}

const range = (from: number, to: number) => Array.from({ length: Math.max(0, to - from + 1) }, (_, k) => from + k);

/* ------------------------------------------------------------------ searches */

export function linearSearch(input: readonly number[], target: number): AlgoStep[] {
  const r = recorder(input);
  const n = r.a.length;
  r.push({ line: 0, message: `Start at the first element. We look for ${target} by checking every element one by one, left to right.`, vars: { target } });
  for (let i = 0; i < n; i++) {
    r.stats.comparisons++;
    const hit = r.a[i] === target;
    r.push({
      line: 1,
      compare: [i],
      pointers: { i },
      vars: { target, "A[i]": r.a[i] },
      range: [i, n - 1],
      message: hit
        ? `Compare A[${i}] = ${r.a[i]} with ${target} → equal!`
        : `Compare A[${i}] = ${r.a[i]} with ${target} → not equal, move to the next index.`,
    });
    if (hit) {
      r.push({ line: 2, found: i, pointers: { i }, vars: { target, result: i }, message: `Found ${target} at index ${i} after ${r.stats.comparisons} comparison(s). Return ${i}.` });
      return r.steps;
    }
  }
  r.push({ line: 3, range: [n, n], vars: { target, result: -1 }, message: `Reached the end without a match — ${target} is not in the array. Return -1 (${r.stats.comparisons} comparisons, the worst case).` });
  return r.steps;
}

export function binarySearch(input: readonly number[], target: number): AlgoStep[] {
  const r = recorder(input);
  let lo = 0;
  let hi = r.a.length - 1;
  r.push({ line: 0, range: [lo, hi], pointers: { lo, hi }, vars: { target }, message: `The array is sorted. Set lo = 0 and hi = ${hi}: the target, if present, is somewhere in A[lo..hi].` });
  while (lo <= hi) {
    r.push({ line: 1, range: [lo, hi], pointers: { lo, hi }, vars: { target }, message: `lo (${lo}) ≤ hi (${hi}), so the search space still has ${hi - lo + 1} element(s). Keep going.` });
    const mid = Math.floor((lo + hi) / 2);
    r.push({ line: 2, range: [lo, hi], special: mid, pointers: { lo, mid, hi }, vars: { target, mid }, message: `mid = ⌊(${lo} + ${hi}) / 2⌋ = ${mid}. Look at the middle element A[${mid}] = ${r.a[mid]}.` });
    r.stats.comparisons++;
    if (r.a[mid] === target) {
      r.push({ line: 3, found: mid, pointers: { lo, mid, hi }, vars: { target, result: mid }, message: `A[${mid}] = ${target} — found it after only ${r.stats.comparisons} comparison(s). Return ${mid}.` });
      return r.steps;
    }
    if (r.a[mid] < target) {
      r.push({ line: 4, compare: [mid], range: [lo, hi], pointers: { lo, mid, hi }, vars: { target }, message: `A[${mid}] = ${r.a[mid]} < ${target}. Since the array is sorted, everything left of mid is also smaller — discard the left half: lo = ${mid + 1}.` });
      lo = mid + 1;
    } else {
      r.push({ line: 5, compare: [mid], range: [lo, hi], pointers: { lo, mid, hi }, vars: { target }, message: `A[${mid}] = ${r.a[mid]} > ${target}. Everything right of mid is also bigger — discard the right half: hi = ${mid - 1}.` });
      hi = mid - 1;
    }
  }
  r.push({ line: 6, range: [lo, lo - 1], pointers: { lo, hi }, vars: { target, result: -1 }, message: `lo (${lo}) > hi (${hi}): the search space is empty, so ${target} is not present. Return -1.` });
  return r.steps;
}

/* ------------------------------------------------------------------ sorts */

export function bubbleSort(input: readonly number[]): AlgoStep[] {
  const r = recorder(input);
  const n = r.a.length;
  r.push({ line: 0, message: `Bubble sort makes passes over the array. In each pass, neighbours that are out of order are swapped, so the largest remaining value "bubbles" to the end.` });
  for (let i = 0; i < n - 1; i++) {
    let swapped = false;
    r.push({ line: 1, range: [0, n - 1 - i], vars: { pass: i + 1, swapped: "false" }, message: `Pass ${i + 1}: compare neighbours in A[0..${n - 1 - i}]. The last ${i} element(s) are already in place.` });
    for (let j = 0; j < n - 1 - i; j++) {
      r.stats.comparisons++;
      const out = r.a[j] > r.a[j + 1];
      r.push({
        line: 3,
        compare: [j, j + 1],
        range: [0, n - 1 - i],
        pointers: { j, "j+1": j + 1 },
        vars: { pass: i + 1, swapped: String(swapped) },
        message: out ? `${r.a[j]} > ${r.a[j + 1]} — they are in the wrong order, so swap them.` : `${r.a[j]} ≤ ${r.a[j + 1]} — already in order, no swap.`,
      });
      if (out) {
        r.swap(j, j + 1);
        swapped = true;
        r.push({ line: 4, swap: [j, j + 1], range: [0, n - 1 - i], pointers: { j, "j+1": j + 1 }, vars: { pass: i + 1, swapped: "true" }, message: `Swapped → now ${r.a[j]}, ${r.a[j + 1]}.` });
      }
    }
    r.sorted.add(n - 1 - i);
    r.push({ line: 2, vars: { pass: i + 1, swapped: String(swapped) }, message: `End of pass ${i + 1}: ${r.a[n - 1 - i]} is the largest of the unsorted part and is now fixed at index ${n - 1 - i}.` });
    if (!swapped) {
      range(0, n - 1).forEach((k) => r.sorted.add(k));
      r.push({ line: 5, vars: { pass: i + 1, swapped: "false" }, message: `No swaps happened in this pass, so the array is already sorted — stop early. (This is why the best case is O(n).)` });
      return r.steps;
    }
  }
  range(0, n - 1).forEach((k) => r.sorted.add(k));
  r.push({ line: 0, message: `All passes done. The array is sorted with ${r.stats.comparisons} comparisons and ${r.stats.swaps} swaps.` });
  return r.steps;
}

export function selectionSort(input: readonly number[]): AlgoStep[] {
  const r = recorder(input);
  const n = r.a.length;
  r.push({ line: 0, message: `Selection sort splits the array into a sorted left part and an unsorted right part. Each round it finds the minimum of the unsorted part and puts it at the front.` });
  for (let i = 0; i < n - 1; i++) {
    let min = i;
    r.push({ line: 1, special: min, range: [i, n - 1], pointers: { i, min }, vars: { "A[min]": r.a[min] }, message: `Round ${i + 1}: assume the minimum of A[${i}..${n - 1}] is A[${i}] = ${r.a[i]}.` });
    for (let j = i + 1; j < n; j++) {
      r.stats.comparisons++;
      const smaller = r.a[j] < r.a[min];
      r.push({
        line: 3,
        compare: [j, min],
        special: min,
        range: [i, n - 1],
        pointers: { i, j, min },
        vars: { "A[min]": r.a[min] },
        message: smaller ? `${r.a[j]} < ${r.a[min]} → new minimum found at index ${j}.` : `${r.a[j]} ≥ ${r.a[min]} → minimum stays ${r.a[min]}.`,
      });
      if (smaller) min = j;
    }
    if (min !== i) {
      r.swap(i, min);
      r.sorted.add(i);
      r.push({ line: 4, swap: [i, min], pointers: { i, min }, message: `Swap the minimum into position ${i}: A[${i}] = ${r.a[i]} is now final.` });
    } else {
      r.sorted.add(i);
      r.push({ line: 4, pointers: { i }, message: `The minimum is already at index ${i} — no swap needed. A[${i}] = ${r.a[i]} is final.` });
    }
  }
  r.sorted.add(n - 1);
  r.push({ line: 0, message: `Only one element is left, so it must be the largest. Sorted with ${r.stats.comparisons} comparisons and only ${r.stats.swaps} swap(s) — selection sort does at most n−1 swaps.` });
  return r.steps;
}

export function insertionSort(input: readonly number[]): AlgoStep[] {
  const r = recorder(input);
  const n = r.a.length;
  const prefix = (to: number) => range(0, to);
  r.push({ line: 0, sorted: [0], message: `Insertion sort grows a sorted prefix. A single element A[0] is trivially sorted; we insert every next element into its correct place, like sorting cards in your hand.` });
  for (let i = 1; i < n; i++) {
    const key = r.a[i];
    let j = i - 1;
    r.push({ line: 1, special: i, sorted: prefix(i - 1), pointers: { i, j }, vars: { key }, message: `Pick key = A[${i}] = ${key}. Insert it into the sorted part A[0..${i - 1}].` });
    while (j >= 0) {
      r.stats.comparisons++;
      if (r.a[j] > key) {
        r.push({ line: 2, compare: [j], sorted: prefix(i - 1), pointers: { j }, vars: { key }, message: `A[${j}] = ${r.a[j]} > key ${key} → shift it one place right.` });
        r.a[j + 1] = r.a[j];
        r.stats.swaps++;
        r.push({ line: 3, swap: [j + 1], sorted: prefix(i - 1), pointers: { j }, vars: { key }, message: `A[${j + 1}] = ${r.a[j + 1]} (shifted). Move j left to ${j - 1}.` });
        j--;
      } else {
        r.push({ line: 2, compare: [j], sorted: prefix(i - 1), pointers: { j }, vars: { key }, message: `A[${j}] = ${r.a[j]} ≤ key ${key} → stop shifting; the key belongs right after it.` });
        break;
      }
    }
    r.a[j + 1] = key;
    r.push({ line: 4, swap: [j + 1], sorted: prefix(i), pointers: { "j+1": j + 1 }, vars: { key }, message: `Place key ${key} at index ${j + 1}. Now A[0..${i}] is sorted.` });
  }
  r.push({ line: 0, sorted: prefix(n - 1), message: `Every element has been inserted. Sorted with ${r.stats.comparisons} comparisons and ${r.stats.swaps} shifts.` });
  return r.steps;
}

export function mergeSort(input: readonly number[]): AlgoStep[] {
  const r = recorder(input);
  const n = r.a.length;
  r.push({ line: 0, message: `Merge sort is divide and conquer: split the array in half, sort each half recursively, then merge the two sorted halves.` });

  const sort = (l: number, h: number, depth: number) => {
    if (l >= h) {
      r.push({ line: 1, range: [l, l], pointers: { l }, vars: { depth }, message: `A[${l}..${h}] has one element — already sorted (base case).` });
      return;
    }
    const m = Math.floor((l + h) / 2);
    r.push({ line: 2, range: [l, h], pointers: { l, m, r: h }, vars: { depth }, message: `Split A[${l}..${h}] at m = ${m} into A[${l}..${m}] and A[${m + 1}..${h}].` });
    sort(l, m, depth + 1);
    sort(m + 1, h, depth + 1);

    const L = r.a.slice(l, m + 1);
    const R = r.a.slice(m + 1, h + 1);
    r.push({ line: 4, range: [l, h], vars: { depth }, aux: [{ label: "Left", values: L }, { label: "Right", values: R }], message: `Both halves are sorted. Copy them out and merge [${L.join(", ")}] with [${R.join(", ")}].` });
    let i = 0;
    let j = 0;
    let k = l;
    while (i < L.length && j < R.length) {
      r.stats.comparisons++;
      const takeLeft = L[i] <= R[j];
      const aux = [{ label: "Left", values: L, active: i, consumed: true }, { label: "Right", values: R, active: j, consumed: true }];
      r.push({ line: 5, range: [l, h], pointers: { k }, vars: { depth }, aux, message: `Compare Left ${L[i]} with Right ${R[j]} → ${takeLeft ? L[i] : R[j]} is smaller${takeLeft && L[i] === R[j] ? " (tie → take Left, keeps it stable)" : ""}.` });
      r.a[k] = takeLeft ? L[i++] : R[j++];
      r.stats.swaps++;
      r.push({ line: 6, swap: [k], range: [l, h], pointers: { k }, vars: { depth }, aux, message: `Write ${r.a[k]} into A[${k}].` });
      k++;
    }
    while (i < L.length || j < R.length) {
      const fromLeft = i < L.length;
      r.a[k] = fromLeft ? L[i++] : R[j++];
      r.stats.swaps++;
      r.push({ line: 7, swap: [k], range: [l, h], pointers: { k }, vars: { depth }, aux: [{ label: "Left", values: L, active: i, consumed: true }, { label: "Right", values: R, active: j, consumed: true }], message: `${fromLeft ? "Right" : "Left"} half is used up — copy the leftover ${r.a[k]} into A[${k}].` });
      k++;
    }
    if (l === 0 && h === n - 1) range(0, n - 1).forEach((x) => r.sorted.add(x));
    r.push({ line: 7, range: [l, h], vars: { depth }, message: `A[${l}..${h}] is now merged and sorted: [${r.a.slice(l, h + 1).join(", ")}].` });
  };
  sort(0, n - 1, 0);
  range(0, n - 1).forEach((x) => r.sorted.add(x));
  r.push({ line: 0, message: `Done. Merge sort always takes O(n log n): about log₂n levels of splitting, and each level does O(n) merge work. ${r.stats.comparisons} comparisons here.` });
  return r.steps;
}

export function quickSort(input: readonly number[]): AlgoStep[] {
  const r = recorder(input);
  r.push({ line: 0, message: `Quick sort: pivot = the LEFTMOST element. Pointer i starts just after the pivot and walks right, pointer j starts at the end and walks left. They swap misplaced elements until they cross; then the pivot is swapped into place at j.` });

  const sort = (lo: number, hi: number) => {
    if (lo >= hi) {
      if (lo === hi) r.sorted.add(lo);
      r.push({ line: 1, range: [lo, Math.max(lo, hi)], message: lo === hi ? `A[${lo}] alone is already in its final place (base case).` : `Empty range — nothing to sort (base case).` });
      return;
    }
    const pivot = r.a[lo];
    let i = lo + 1;
    let j = hi;
    const base = { special: lo, range: [lo, hi] as const };
    r.push({ ...base, line: 2, pointers: { pivot: lo, i, j }, vars: { pivot, i, j }, message: `Partition A[${lo}..${hi}]: pivot = A[${lo}] = ${pivot}. Set i = ${i} (right after the pivot) and j = ${j} (the last index).` });

    while (i <= j) {
      r.push({ ...base, line: 3, pointers: { i, j }, vars: { pivot, i, j }, message: `i (${i}) ≤ j (${j}) — the pointers have not crossed yet, keep scanning.` });
      // Move i right over elements that belong on the left.
      while (i <= hi) {
        r.stats.comparisons++;
        const ok = r.a[i] <= pivot;
        r.push({ ...base, line: 4, compare: [i], pointers: { i, j }, vars: { pivot, i, j }, message: ok ? `A[${i}] = ${r.a[i]} ≤ ${pivot} → it's on the correct (left) side, move i right.` : `A[${i}] = ${r.a[i]} > ${pivot} → i stops here: this element belongs on the right.` });
        if (!ok) break;
        i++;
      }
      if (i > hi) r.push({ ...base, line: 4, pointers: { j }, vars: { pivot, i, j }, message: `i ran past the end (${i}) — every element is ≤ pivot.` });
      // Move j left over elements that belong on the right.
      while (true) {
        r.stats.comparisons++;
        const ok = r.a[j] > pivot;
        r.push({ ...base, line: 5, compare: [j], pointers: { i, j }, vars: { pivot, i, j }, message: ok ? `A[${j}] = ${r.a[j]} > ${pivot} → it's on the correct (right) side, move j left.` : `A[${j}] = ${r.a[j]} ≤ ${pivot} → j stops here: this element belongs on the left.` });
        if (!ok) break;
        j--;
      }
      if (i < j) {
        r.swap(i, j);
        r.push({ ...base, line: 6, swap: [i, j], pointers: { i, j }, vars: { pivot, i, j }, message: `i < j, so both elements are on the wrong side — swap A[${i}] and A[${j}]. Now ${r.a[i]} is left and ${r.a[j]} is right.` });
      } else {
        r.push({ ...base, line: 6, pointers: { i, j }, vars: { pivot, i, j }, message: `i (${i}) ≥ j (${j}) — the pointers crossed, no swap. Partition scanning is finished.` });
      }
    }
    const p = j;
    if (p !== lo) r.swap(lo, p);
    r.sorted.add(p);
    r.push({ line: 7, swap: [lo, p], range: [lo, hi], pointers: { p }, vars: { pivot }, message: `Swap the pivot A[${lo}] with A[j] = A[${p}]. Pivot ${pivot} is now in its FINAL position ${p} — everything left is ≤ ${pivot}, everything right is > ${pivot}.` });
    r.push({ line: 8, range: [lo, hi], pointers: { p }, message: `Recurse on the left part A[${lo}..${p - 1}] and the right part A[${p + 1}..${hi}].` });
    sort(lo, p - 1);
    sort(p + 1, hi);
  };
  sort(0, r.a.length - 1);
  range(0, r.a.length - 1).forEach((x) => r.sorted.add(x));
  r.push({ line: 0, message: `Done with ${r.stats.comparisons} comparisons and ${r.stats.swaps} swaps. Average O(n log n); worst O(n²) when the pivot is always the smallest/largest (e.g. already sorted input with the leftmost element as pivot).` });
  return r.steps;
}

export function countingSort(input: readonly number[]): AlgoStep[] {
  const r = recorder(input);
  const n = r.a.length;
  const k = Math.max(...r.a);
  const C: number[] = Array.from({ length: k + 1 }, () => 0);
  const B: (number | null)[] = Array.from({ length: n }, () => null);
  const bufs = (cActive?: number, bActive?: number) => [
    { label: `Count C[0..${k}]`, values: [...C], active: cActive, indexed: true },
    { label: "Output B", values: [...B], active: bActive, indexed: true },
  ];

  r.push({ line: 0, vars: { n, k }, aux: bufs(), message: `Counting sort does NOT compare elements. The largest value is k = ${k}, so we make a count array C of size k + 1 = ${k + 1} (one slot per possible value) and an empty output array B of size n = ${n}.` });
  r.push({ line: 1, vars: { n, k }, aux: bufs(), message: `Initialise every C[v] to 0.` });

  for (let i = 0; i < n; i++) {
    C[r.a[i]]++;
    r.push({ line: 2, compare: [i], pointers: { i }, vars: { "A[i]": r.a[i] }, aux: bufs(r.a[i]), message: `A[${i}] = ${r.a[i]} → C[${r.a[i]}]++ → C[${r.a[i]}] = ${C[r.a[i]]}. (C[v] now counts how many times v appears.)` });
  }

  r.push({ line: 3, aux: bufs(), message: `Counting done. Now make C cumulative: C[v] = C[v] + C[v−1]. After this, C[v] tells how many elements are ≤ v — i.e. the position just AFTER where the last v must go.` });
  for (let v = 1; v <= k; v++) {
    const before = C[v];
    C[v] += C[v - 1];
    r.push({ line: 3, aux: bufs(v), vars: { v }, message: `C[${v}] = ${before} + C[${v - 1}] (${C[v - 1]}) = ${C[v]} → ${C[v]} element(s) are ≤ ${v}.` });
  }

  r.push({ line: 4, aux: bufs(), message: `Place elements into B, scanning A from RIGHT to LEFT (i = n−1 down to 0). Going right-to-left is what makes counting sort STABLE.` });
  for (let i = n - 1; i >= 0; i--) {
    const v = r.a[i];
    C[v]--;
    r.push({ line: 5, compare: [i], pointers: { i }, vars: { "A[i]": v }, aux: bufs(v), message: `A[${i}] = ${v}: decrement C[${v}] → ${C[v]}. That is ${v}'s position in B.` });
    B[C[v]] = v;
    r.stats.swaps++;
    r.push({ line: 6, compare: [i], pointers: { i }, vars: { "A[i]": v }, aux: bufs(v, C[v]), message: `B[${C[v]}] ← ${v}.` });
  }

  for (let i = 0; i < n; i++) r.a[i] = B[i] as number;
  range(0, n - 1).forEach((x) => r.sorted.add(x));
  r.push({ line: 7, aux: bufs(), message: `Copy B back into A — sorted in O(n + k) = O(${n} + ${k}) time with 0 comparisons. It is fast only when k (the value range) is not much bigger than n.` });
  return r.steps;
}
