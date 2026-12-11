import { ChevronDown, ChevronRight, FilePlus2, FolderPlus, Users, X } from "lucide-react";
import { Button, IconButton, Input } from "../../../components/ui";
import { cn } from "../../../lib/cn";
import { normalizeLink, parseUrl } from "../../../lib/noteLinks";
import { newNode, nodeError, removeNode, type TreeNode } from "../../../lib/bulkTree";
import { NoteIcon } from "./NoteIcon";

interface BuilderProps {
  readonly nodes: readonly TreeNode[];
  readonly onChange: (nodes: TreeNode[]) => void;
  readonly showErrors: boolean;
  /** Bulk edit: tag rows that will be created as "New". */
  readonly markNew?: boolean;
}

const NewTag = () => <span className="shrink-0 rounded-full bg-success-soft px-2 py-0.5 text-[11px] font-semibold text-success">New</span>;

/** Nested editor: folders hold files and more folders, to any depth. */
export function BulkTreeBuilder({ nodes, onChange, showErrors, markNew = false }: BuilderProps) {
  const patch = (id: number, p: Partial<TreeNode>) => onChange(nodes.map((n) => (n.id === id ? { ...n, ...p } : n)));
  const add = (kind: "FOLDER" | "FILE", parent: number | null) =>
    onChange([...nodes.map((n) => (n.id === parent ? { ...n, collapsed: false } : n)), newNode(kind, parent)]);

  const renderLevel = (parent: number | null) => {
    const children = nodes.filter((n) => n.parent === parent);
    if (children.length === 0) return null;
    return (
      <ul className={cn("space-y-1.5", parent !== null && "ml-4 border-l-2 border-border pl-2")}>
        {children.map((n) => {
          const err = showErrors ? nodeError(n, nodes) : null;
          const link = normalizeLink(n.url);
          const count = nodes.filter((c) => c.parent === n.id).length;
          return (
            <li key={n.id}>
              {n.kind === "SHORTCUT" ? (
                <div className="flex items-center gap-1.5">
                  <span className="size-9 shrink-0" aria-hidden />
                  <div className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-lg border border-dashed border-border px-3 text-sm text-fg-muted">
                    <Users className="size-4 shrink-0 text-shared" />
                    <span className="truncate">{n.name || "Shared item"}</span>
                    <span className="ml-auto shrink-0 text-xs text-fg-subtle">Shared shortcut · can only be removed</span>
                  </div>
                  <IconButton label="Remove shortcut" icon={<X />} onClick={() => onChange(removeNode(nodes, n.id))} />
                </div>
              ) : n.kind === "FOLDER" ? (
                <div className="flex items-center gap-1.5">
                  <IconButton
                    label={n.collapsed ? "Expand folder" : "Collapse folder"}
                    icon={n.collapsed ? <ChevronRight /> : <ChevronDown />}
                    onClick={() => patch(n.id, { collapsed: !n.collapsed })}
                    disabled={count === 0}
                  />
                  <div className="min-w-0 flex-1">
                    <Input
                      aria-label="Folder name"
                      placeholder="Folder name"
                      value={n.name}
                      onChange={(e) => patch(n.id, { name: e.target.value })}
                      aria-invalid={Boolean(err)}
                      leading={<NoteIcon type="FOLDER" link="" className="size-4" />}
                    />
                  </div>
                  {markNew && !n.origId && <NewTag />}
                  {n.collapsed && count > 0 && <span className="shrink-0 text-xs text-fg-subtle">{count} inside</span>}
                  <IconButton label="Add folder inside" icon={<FolderPlus />} onClick={() => add("FOLDER", n.id)} />
                  <IconButton label="Add file inside" icon={<FilePlus2 />} onClick={() => add("FILE", n.id)} />
                  <IconButton label="Remove folder and its contents" icon={<X />} onClick={() => onChange(removeNode(nodes, n.id))} />
                </div>
              ) : (
                <div className="flex items-start gap-1.5">
                  {/* Same width as a folder's collapse arrow, so files line up with sibling folders. */}
                  <span className="size-9 shrink-0" aria-hidden />
                  <div className="grid min-w-0 flex-1 grid-cols-1 gap-1.5 sm:grid-cols-2">
                    <Input
                      aria-label="File URL"
                      inputMode="url"
                      placeholder="https://…"
                      value={n.url}
                      onChange={(e) => patch(n.id, { url: e.target.value })}
                      aria-invalid={Boolean(err)}
                      leading={n.url.trim() && parseUrl(link) ? <NoteIcon type="FILE" link={link} className="size-4" /> : undefined}
                    />
                    <Input
                      aria-label="File title"
                      placeholder={n.url.trim() ? "Uses the link if empty" : "Title (optional)"}
                      value={n.name}
                      onChange={(e) => patch(n.id, { name: e.target.value })}
                    />
                  </div>
                  {markNew && !n.origId && <NewTag />}
                  <IconButton label="Remove file" icon={<X />} onClick={() => onChange(removeNode(nodes, n.id))} />
                </div>
              )}
              {err && <p className="mt-1 px-1 text-xs text-danger">{err}</p>}
              {n.kind === "FOLDER" && !n.collapsed && <div className="mt-1.5">{renderLevel(n.id)}</div>}
            </li>
          );
        })}
      </ul>
    );
  };

  return (
    <div className="space-y-3">
      {renderLevel(null) ?? (
        <p className="rounded-lg border border-dashed border-border p-4 text-center text-sm text-fg-subtle">Nothing yet — add a folder or a file.</p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="soft" size="sm" icon={<FolderPlus className="size-3.5" />} onClick={() => add("FOLDER", null)}>
          Folder
        </Button>
        <Button variant="soft" size="sm" icon={<FilePlus2 className="size-3.5" />} onClick={() => add("FILE", null)}>
          File
        </Button>
        <p className="text-xs text-fg-subtle">Use the buttons on a folder to add folders or files inside it.</p>
      </div>
    </div>
  );
}
