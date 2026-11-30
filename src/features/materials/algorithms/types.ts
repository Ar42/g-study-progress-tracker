/** A side array drawn under the bars (merge halves, counting array, output array). */
export interface AuxBuffer {
  readonly label: string;
  /** null = empty slot. */
  readonly values: readonly (number | null)[];
  /** Highlighted cell. */
  readonly active?: number;
  /** Cells before `active` are already used up (merge sort). */
  readonly consumed?: boolean;
  /** Show index numbers under the cells. */
  readonly indexed?: boolean;
}

/** One frozen moment of an algorithm run — everything the visualizer needs to draw it. */
export interface AlgoStep {
  /** The array as it looks at this moment. */
  readonly array: readonly number[];
  /** Pseudocode line (0-based) being executed. */
  readonly line: number;
  /** Plain-language explanation of what happens in this step. */
  readonly message: string;
  /** Indexes being compared right now. */
  readonly compare?: readonly number[];
  /** Indexes that were just swapped / written. */
  readonly swap?: readonly number[];
  /** Indexes already in their final sorted position. */
  readonly sorted?: readonly number[];
  /** Pivot / key / current-minimum index. */
  readonly special?: number;
  /** Index found by a search. */
  readonly found?: number;
  /** Active window [lo, hi]; everything outside is dimmed. */
  readonly range?: readonly [number, number];
  /** Named pointers drawn under the bars, e.g. { lo: 0, mid: 3, hi: 7 }. */
  readonly pointers?: Readonly<Record<string, number>>;
  /** Extra variables shown next to the bars, e.g. { key: 5, swapped: "true" }. */
  readonly vars?: Readonly<Record<string, string | number>>;
  /** Side buffers (merge sort halves). */
  readonly aux?: readonly AuxBuffer[];
  /** Counters at this point. */
  readonly stats: { readonly comparisons: number; readonly swaps: number };
}

export type AlgoKind = "search" | "sort";

export interface QnA {
  readonly q: string;
  readonly a: string;
}

export interface Mcq {
  readonly q: string;
  readonly options: readonly [string, string, string, string];
  /** Index of the correct option. */
  readonly answer: 0 | 1 | 2 | 3;
  readonly why: string;
}

export interface Complexity {
  readonly best: string;
  readonly average: string;
  readonly worst: string;
  readonly space: string;
  readonly stable?: boolean;
  readonly inPlace?: boolean;
}

export interface AlgorithmDef {
  readonly id: string;
  readonly name: string;
  readonly kind: AlgoKind;
  readonly tagline: string;
  /** Short paragraphs explaining the idea. */
  readonly idea: readonly string[];
  /** Real-life analogy that makes it click. */
  readonly analogy: string;
  readonly pseudocode: readonly string[];
  readonly complexity: Complexity;
  readonly whenToUse: readonly string[];
  readonly defaultInput: readonly number[];
  readonly defaultTarget?: number;
  /** Search input must be sorted (binary search). */
  readonly needsSorted?: boolean;
  /** Largest allowed input value (counting sort keeps it small so the count array fits). */
  readonly maxValue?: number;
  /** false for non-comparison sorts such as counting sort. */
  readonly comparisonBased?: boolean;
  readonly run: (input: readonly number[], target: number) => AlgoStep[];
  readonly qna: readonly QnA[];
  readonly mcq: readonly Mcq[];
}
