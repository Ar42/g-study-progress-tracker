/** Static study-material folders. Add a folder here and it appears in the browser. */
export interface MaterialFolder {
  readonly slug: string;
  readonly name: string;
  readonly description?: string;
  readonly children?: readonly MaterialFolder[];
  /** Which built-in content lives in this folder. */
  readonly content?: "algorithms";
}

export const MATERIALS_ROOT: MaterialFolder = {
  slug: "",
  name: "Study",
  children: [
    {
      slug: "it",
      name: "IT",
      description: "Computer science & IT topics",
      children: [
        {
          slug: "dsa",
          name: "DSA",
          description: "Data structures & algorithms",
          children: [{ slug: "algorithms", name: "Algorithms", description: "Searching & sorting, step by step", content: "algorithms" }],
        },
      ],
    },
  ],
};

export const MATERIALS_BASE = "/materials";

export interface Resolved {
  /** Folders from root to the deepest matched one. */
  readonly trail: readonly MaterialFolder[];
  /** Segments that did not match a folder (e.g. an algorithm id). */
  readonly rest: readonly string[];
}

export function resolvePath(splat: string | undefined): Resolved {
  const segs = (splat ?? "").split("/").filter(Boolean);
  const trail: MaterialFolder[] = [MATERIALS_ROOT];
  let i = 0;
  for (; i < segs.length; i++) {
    const next = trail[trail.length - 1].children?.find((c) => c.slug === segs[i]);
    if (!next) break;
    trail.push(next);
  }
  return { trail, rest: segs.slice(i) };
}

export const folderHref = (trail: readonly MaterialFolder[]) =>
  [MATERIALS_BASE, ...trail.slice(1).map((f) => f.slug)].join("/");
