import type { NoteItem } from "../types";
import { normalizeLink, parseUrl } from "./noteLinks";
import { descendantIds, sortNotes } from "./noteTree";

/* Helpers for the "Folders & files" bulk upload tree. */

/** One row of the tree being built. `parent` is another node's id, or null for the current folder. */
export interface TreeNode {
  readonly id: number;
  readonly parent: number | null;
  /** SHORTCUT rows (shared items) are shown read-only: they can only be kept or removed. */
  readonly kind: "FOLDER" | "FILE" | "SHORTCUT";
  /** Folder name, or file title (optional). */
  readonly name: string;
  /** Files only. */
  readonly url: string;
  readonly collapsed?: boolean;
  /** Bulk edit: the sheet row this node came from. Absent = a new item. */
  readonly origId?: string;
}

/** A flattened entry ready to upload: parents always come before their children. */
export interface TreeEntry {
  readonly type: "FOLDER" | "FILE";
  readonly name: string;
  readonly link: string;
  /** Index of the parent folder in the same list, or undefined for the current folder. */
  readonly parent?: number;
  readonly depth: number;
}

let nextId = 1_000_000;
export const newNode = (kind: "FOLDER" | "FILE", parent: number | null): TreeNode => ({ id: nextId++, parent, kind, name: "", url: "" });

const isBlank = (n: TreeNode) => !n.name.trim() && !n.url.trim();

/** Why a node can't be saved, or null. Blank files are skipped; blank folders are skipped if they hold nothing. */
export function nodeError(n: TreeNode, nodes: readonly TreeNode[]): string | null {
  if (n.kind === "SHORTCUT") return null;
  if (n.kind === "FOLDER") {
    if (n.name.trim()) return null;
    // An existing folder can't be blanked out: remove it instead.
    return n.origId || hasContent(n.id, nodes) ? "Name the folder" : null;
  }
  const url = n.url.trim();
  if (!url) return n.origId || n.name.trim() ? "Add the link" : null;
  return parseUrl(normalizeLink(url)) ? null : "That doesn't look like a web link";
}

function hasContent(id: number, nodes: readonly TreeNode[]): boolean {
  return nodes.some((c) => c.parent === id && (!isBlank(c) || hasContent(c.id, nodes)));
}

/** Depth-first, parent-first list of everything worth uploading (blank rows dropped). */
export function flattenTree(nodes: readonly TreeNode[]): TreeEntry[] {
  const out: TreeEntry[] = [];
  const walk = (parent: number | null, parentIndex: number | undefined, depth: number) => {
    for (const n of nodes.filter((x) => x.parent === parent)) {
      if (n.kind === "SHORTCUT") continue;
      if (n.kind === "FILE") {
        if (!n.url.trim()) continue;
        const link = normalizeLink(n.url);
        out.push({ type: "FILE", link, name: (n.name.trim() || link).replace(/\s+/g, " "), parent: parentIndex, depth });
      } else {
        if (!n.name.trim() && !hasContent(n.id, nodes)) continue;
        out.push({ type: "FOLDER", link: "", name: n.name.trim().replace(/\s+/g, " "), parent: parentIndex, depth });
        walk(n.id, out.length - 1, depth + 1);
      }
    }
  };
  walk(null, undefined, 0);
  return out;
}

/** Removes a node and everything under it. */
export function removeNode(nodes: readonly TreeNode[], id: number): TreeNode[] {
  const gone = new Set([id]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const n of nodes) {
      if (n.parent !== null && gone.has(n.parent) && !gone.has(n.id)) {
        gone.add(n.id);
        grew = true;
      }
    }
  }
  return nodes.filter((n) => !gone.has(n.id));
}


/** Bulk edit: the current contents of `rootId` ("" = top level) as editable tree nodes. */
export function nodesFromItems(items: readonly NoteItem[], rootId: string): TreeNode[] {
  const out: TreeNode[] = [];
  const seen = new Set<string>([rootId]);
  const walk = (parentItemId: string, parent: number | null) => {
    for (const it of sortNotes(items.filter((i) => i.parentId === parentItemId && !seen.has(i.id)))) {
      seen.add(it.id);
      const id = nextId++;
      out.push({ id, parent, kind: it.type, name: it.name, url: it.type === "FILE" ? it.link : "", origId: it.id, collapsed: parent !== null });
      if (it.type === "FOLDER") walk(it.id, id);
    }
  };
  walk(rootId, null);
  return out;
}

export interface NewEntry extends TreeEntry {
  /** Set when the parent already exists in the sheet. */
  readonly parentId?: string;
}

export interface EditPlan {
  /** New items, parents first. `parent` indexes into this list; otherwise `parentId`. */
  readonly creates: NewEntry[];
  /** Existing items whose name or link changed. */
  readonly updates: NoteItem[];
  /** Existing items removed in the editor, deepest first. */
  readonly deletes: NoteItem[];
}

const tidy = (s: string) => s.trim().replace(/\s+/g, " ");

/** Compares the edited tree with the sheet rows under `rootId`. */
export function planEdit(nodes: readonly TreeNode[], items: readonly NoteItem[], rootId: string): EditPlan {
  const byId = new Map(items.map((i) => [i.id, i]));
  const creates: NewEntry[] = [];
  const updates: NoteItem[] = [];
  const walk = (parent: number | null, parentIndex: number | undefined, parentId: string, depth: number) => {
    for (const n of nodes.filter((x) => x.parent === parent)) {
      const orig = n.origId ? byId.get(n.origId) : undefined;
      if (orig) {
        if (n.kind !== "SHORTCUT") {
          const link = n.kind === "FILE" ? normalizeLink(n.url) : orig.link;
          const name = n.kind === "FILE" ? tidy(n.name) || link : tidy(n.name);
          if (name !== orig.name || link !== orig.link) updates.push({ ...orig, name, link, updatedAt: new Date().toISOString() });
        }
        walk(n.id, undefined, orig.id, depth + 1);
        continue;
      }
      if (n.kind === "SHORTCUT") continue;
      if (n.kind === "FILE") {
        if (!n.url.trim()) continue;
        const link = normalizeLink(n.url);
        creates.push({ type: "FILE", link, name: tidy(n.name) || link, parent: parentIndex, parentId: parentIndex === undefined ? parentId : undefined, depth });
      } else {
        if (!n.name.trim() && !hasContent(n.id, nodes)) continue;
        creates.push({ type: "FOLDER", link: "", name: tidy(n.name), parent: parentIndex, parentId: parentIndex === undefined ? parentId : undefined, depth });
        walk(n.id, creates.length - 1, "", depth + 1);
      }
    }
  };
  walk(null, undefined, rootId, 0);
  const kept = new Set(nodes.map((n) => n.origId).filter(Boolean));
  const deletes = descendantIds(items, rootId)
    .reverse()
    .filter((id) => !kept.has(id))
    .map((id) => byId.get(id)!)
    .filter(Boolean);
  return { creates, updates, deletes };
}
