import type { Mcq, QnA } from "./types";

export const COMPARISON_ID = "sorting-comparison";

/** Adaptive = gets faster when the input is already (nearly) sorted. */
export const ADAPTIVE: Readonly<Record<string, boolean>> = {
  "bubble-sort": true,
  "selection-sort": false,
  "insertion-sort": true,
  "merge-sort": false,
  "quick-sort": false,
  "counting-sort": false,
};

/** Which input triggers the worst case, per sort. */
export const WORST_INPUT: Readonly<Record<string, string>> = {
  "bubble-sort": "Reverse sorted",
  "selection-sort": "Any (always n²)",
  "insertion-sort": "Reverse sorted",
  "merge-sort": "None (always n log n)",
  "quick-sort": "Already sorted / reverse (end pivot)",
  "counting-sort": "Huge range k",
};

export const TAKEAWAYS: readonly string[] = [
  "Any comparison-based sort needs Ω(n log n) comparisons in the worst case (decision tree with n! leaves has height ≥ log₂ n!). Merge sort and heap sort reach it; counting sort beats it only because it does not compare.",
  "Simple O(n²) sorts: Bubble, Selection, Insertion. Of these, Insertion is the fastest in practice and the best for nearly sorted data; Selection makes the fewest swaps (≤ n − 1).",
  "Merge sort = guaranteed O(n log n) and stable, but needs O(n) extra space. Quick sort = in-place and fastest on average, but O(n²) worst case and unstable.",
  "Stable sorts: Bubble, Insertion, Merge, Counting. Unstable: Selection, Quick (and Heap).",
  "Best case O(n) only for adaptive sorts: Bubble (with swapped flag) and Insertion — on already sorted input.",
  "Already sorted input: Insertion/Bubble → O(n) best; Quick sort with first/last pivot → O(n²) worst; Merge/Selection → unchanged.",
];

export const COMPARISON_QNA: readonly QnA[] = [
  { q: "Which sorting algorithms are stable?", a: "Bubble, Insertion, Merge and Counting sort are stable. Selection sort and Quick sort (and Heap sort) are not stable." },
  { q: "Which sorting algorithms are in-place?", a: "Bubble, Selection, Insertion and Quick sort (O(log n) stack) are in-place. Merge sort (O(n) buffer) and Counting sort (O(n + k)) are not." },
  { q: "What is the lower bound for comparison-based sorting? Prove it briefly.", a: "Ω(n log n). A comparison sort is a binary decision tree; it must have at least n! leaves (one per permutation). Height h ≥ log₂(n!) = Θ(n log n) by Stirling's approximation." },
  { q: "Which sort is best for nearly sorted data?", a: "Insertion sort — it runs in O(n + d) where d is the number of inversions, so nearly sorted input is almost O(n)." },
  { q: "Which sort minimises the number of swaps / writes?", a: "Selection sort — at most n − 1 swaps." },
  { q: "Which sort would you use for linked lists? For external (disk) sorting?", a: "Merge sort for both: it needs only sequential access, merges linked lists without extra arrays, and merges sorted runs from disk efficiently." },
  { q: "Quick sort vs merge sort — which is better?", a: "Quick sort is usually faster in RAM (in-place, cache friendly, small constants) but has an O(n²) worst case and is unstable. Merge sort is guaranteed O(n log n) and stable but needs O(n) extra space." },
  { q: "Give the complexities of all major sorts (best / avg / worst / space).", a: "Bubble n / n² / n² / 1 · Selection n² / n² / n² / 1 · Insertion n / n² / n² / 1 · Merge n log n / n log n / n log n / n · Quick n log n / n log n / n² / log n · Counting n+k / n+k / n+k / n+k." },
];

export const COMPARISON_MCQ: readonly Mcq[] = [
  { q: "Which of these sorting algorithms is NOT stable?", options: ["Merge sort", "Insertion sort", "Selection sort", "Bubble sort"], answer: 2, why: "Selection sort's long-distance swap can reorder equal elements." },
  { q: "Lower bound on worst-case comparisons for any comparison-based sort:", options: ["Ω(n)", "Ω(n log n)", "Ω(n²)", "Ω(log n)"], answer: 1, why: "Decision tree with n! leaves has height ≥ log₂ n! = Θ(n log n)." },
  { q: "Which sort has the same time complexity in best, average and worst case of O(n log n)?", options: ["Quick sort", "Merge sort", "Insertion sort", "Bubble sort"], answer: 1, why: "Merge sort always splits evenly and merges in linear time." },
  { q: "For an already sorted array, which runs in O(n)?", options: ["Selection sort", "Merge sort", "Insertion sort", "Quick sort (first-element pivot)"], answer: 2, why: "Each key needs a single comparison; quick sort with first pivot degrades to O(n²)." },
  { q: "Which sort is NOT in-place?", options: ["Quick sort", "Merge sort", "Insertion sort", "Selection sort"], answer: 1, why: "Array merge sort needs an O(n) auxiliary buffer." },
  { q: "Which sort can run in linear time without comparisons?", options: ["Heap sort", "Counting sort", "Merge sort", "Quick sort"], answer: 1, why: "Counting sort runs in O(n + k) using values as indexes." },
  { q: "Which sort performs the minimum number of swaps?", options: ["Bubble sort", "Insertion sort", "Selection sort", "Quick sort"], answer: 2, why: "At most n − 1 swaps — one per pass." },
];

/** Design technique behind each algorithm. */
export const APPROACH: Readonly<Record<string, string>> = {
  "linear-search": "Brute force",
  "binary-search": "Decrease & conquer",
  "bubble-sort": "Brute force (exchange)",
  "selection-sort": "Brute force (selection)",
  "insertion-sort": "Incremental (insertion)",
  "merge-sort": "Divide & conquer",
  "quick-sort": "Divide & conquer",
  "counting-sort": "Non-comparison (counting)",
};

/** Online = can process input one item at a time as it arrives. */
export const ONLINE: Readonly<Record<string, boolean>> = {
  "bubble-sort": false,
  "selection-sort": false,
  "insertion-sort": true,
  "merge-sort": false,
  "quick-sort": false,
  "counting-sort": false,
};

/** One-line "use it when" for the big table. */
export const BEST_FOR: Readonly<Record<string, string>> = {
  "linear-search": "Unsorted / small data, linked lists, one-off search",
  "binary-search": "Sorted array searched many times",
  "bubble-sort": "Teaching; tiny or nearly sorted arrays",
  "selection-sort": "When swaps/writes are costly (≤ n−1 swaps)",
  "insertion-sort": "Small or nearly sorted data; data arriving live",
  "merge-sort": "Guaranteed n log n, stable sort, linked lists, huge files on disk",
  "quick-sort": "General in-memory sorting — fastest on average",
  "counting-sort": "Integers in a small range (marks, ages); inside radix sort",
};

export interface Term {
  readonly term: string;
  readonly meaning: string;
  readonly example: string;
}

export const GLOSSARY: readonly Term[] = [
  { term: "Time complexity (TC)", meaning: "How the number of steps grows as input size n grows, written in Big-O. It ignores constants and machine speed.", example: "Bubble sort is O(n²): double n → about 4× the work." },
  { term: "Space / memory complexity (SC / MC)", meaning: "Extra memory the algorithm needs besides the input itself (auxiliary space), also in Big-O.", example: "Merge sort needs O(n) for its temp arrays; insertion sort needs O(1)." },
  { term: "Best / Average / Worst case", meaning: "Running time on the luckiest input, on a typical random input, and on the unluckiest input of size n.", example: "Quick sort: best/avg O(n log n), worst O(n²) on already sorted input (end pivot)." },
  { term: "Big-O, Ω, Θ", meaning: "O = upper bound (at most), Ω = lower bound (at least), Θ = tight bound (exactly that order).", example: "Merge sort is Θ(n log n); any comparison sort is Ω(n log n)." },
  { term: "In-place", meaning: "Sorts inside the original array using only O(1) (or small O(log n)) extra memory — no second array.", example: "Quick, bubble, selection, insertion are in-place; merge and counting are not." },
  { term: "Stable (keeps fixed order)", meaning: "Equal elements keep their ORIGINAL relative order after sorting.", example: "Sort students by marks: two with 80 stay in roll-number order. Merge/insertion/bubble/counting are stable; selection/quick are not." },
  { term: "Adaptive", meaning: "Runs faster when the input is already (nearly) sorted.", example: "Insertion sort is O(n) on sorted input; selection sort is still O(n²)." },
  { term: "Online", meaning: "Can sort data as it arrives, one item at a time, without seeing all of it first.", example: "Insertion sort: insert each new element into the sorted part." },
  { term: "Comparison-based", meaning: "Decides order only by comparing pairs (a < b). Such sorts can never beat Ω(n log n) in the worst case.", example: "Merge/quick/bubble are comparison sorts; counting sort uses values as indexes instead." },
  { term: "Divide & conquer", meaning: "Split the problem into smaller sub-problems, solve them recursively, combine the answers.", example: "Merge sort: split → sort halves → merge." },
  { term: "Inversion", meaning: "A pair (i, j) with i < j but A[i] > A[j] — a measure of how unsorted the array is.", example: "[3, 1, 2] has 2 inversions: (3,1) and (3,2). Bubble sort's swaps = number of inversions." },
  { term: "Pivot", meaning: "The element quick sort partitions around; after partitioning it sits in its final position.", example: "Here: the leftmost element A[lo]." },
];
