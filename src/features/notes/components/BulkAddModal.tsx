import { useEffect, useState, type ClipboardEvent } from "react";
import { Check, Copy, Plus, X } from "lucide-react";
import { toast } from "sonner";
import { Button, Field, IconButton, Input, Modal, SegmentedControl, Spinner, Textarea } from "../../../components/ui";
import { cn } from "../../../lib/cn";
import { normalizeLink, parseUrl } from "../../../lib/noteLinks";
import { flattenTree, newNode, nodeError, type TreeNode } from "../../../lib/bulkTree";
import { BulkTreeBuilder } from "./BulkTreeBuilder";
import { NoteIcon } from "./NoteIcon";

export interface BulkFile {
  readonly name: string;
  readonly link: string;
  /** Defaults to FILE. */
  readonly type?: "FOLDER" | "FILE";
  /** Index of the parent folder in the same list; omitted = the current folder. */
  readonly parent?: number;
  /** Nesting level, for display. */
  readonly depth?: number;
}

export type BulkItemStatus = "uploading" | "done" | "failed";

export interface BulkAddModalProps {
  /** The folder you're in — everything is added here. */
  readonly folderName: string;
  readonly onClose: () => void;
  /** Saves the files one by one, reporting each outcome through `onItem`. */
  readonly onSubmit: (files: BulkFile[], onItem: (index: number, status: BulkItemStatus, error?: string) => void) => Promise<unknown>;
}

interface Row {
  readonly id: number;
  readonly url: string;
  readonly title: string;
}

type ItemStatus = "pending" | BulkItemStatus;

interface UploadState {
  readonly phase: "uploading" | "finished";
  readonly files: BulkFile[];
  readonly status: ItemStatus[];
  readonly errors: (string | undefined)[];
}

type Mode = "rows" | "comma" | "tree";

const ROWS_PER_ADD = 4;
let nextId = 0;
const blankRows = (n: number): Row[] => Array.from({ length: n }, () => ({ id: nextId++, url: "", title: "" }));

/** Comma-separated links (new lines also separate). Each link is its own title. */
function parseCommaLinks(text: string): { files: BulkFile[]; invalid: string[] } {
  const parts = text
    .split(/[,\n\r]+/)
    .map((p) => p.trim())
    .filter(Boolean);
  const files: BulkFile[] = [];
  const invalid: string[] = [];
  for (const p of parts) {
    const link = normalizeLink(p);
    if (parseUrl(link)) files.push({ name: link, link });
    else invalid.push(p);
  }
  return { files, invalid };
}

/** Why a row can't be saved, or null. Empty rows are simply skipped. */
function rowError(r: Row): string | null {
  const url = r.url.trim();
  if (!url) return r.title.trim() ? "Add the link" : null;
  return parseUrl(normalizeLink(url)) ? null : "That doesn't look like a web link";
}

/**
 * Bulk upload into the current folder, either as rows of URL + optional title
 * or as comma-separated URLs. While saving it shows live progress (5/12), marks
 * each file done or failed, blocks closing / warns before leaving the page, and
 * finally offers the failed links as comma-separated text to copy and retry.
 */
export function BulkAddModal({ folderName, onClose, onSubmit }: BulkAddModalProps) {
  const [mode, setMode] = useState<Mode>("rows");
  const [rows, setRows] = useState<Row[]>(() => blankRows(ROWS_PER_ADD));
  const [commaText, setCommaText] = useState("");
  const [tree, setTree] = useState<TreeNode[]>(() => [newNode("FOLDER", null)]);
  const [submitted, setSubmitted] = useState(false);
  const [upload, setUpload] = useState<UploadState | null>(null);
  const uploading = upload?.phase === "uploading";

  // Leaving or reloading the page mid-upload would stop the remaining files: ask first.
  useEffect(() => {
    if (!uploading) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [uploading]);

  const filled = rows.filter((r) => r.url.trim() || r.title.trim());
  const errors = new Map(rows.map((r) => [r.id, rowError(r)]));
  const comma = parseCommaLinks(commaText);
  const treeEntries = flattenTree(tree);
  const count = mode === "rows" ? filled.length : mode === "comma" ? comma.files.length : treeEntries.length;
  const valid =
    mode === "rows"
      ? filled.length > 0 && filled.every((r) => !errors.get(r.id))
      : mode === "comma"
        ? comma.files.length > 0 && comma.invalid.length === 0
        : treeEntries.length > 0 && tree.every((n) => !nodeError(n, tree));

  const patch = (id: number, p: Partial<Row>) => setRows((rs) => rs.map((r) => (r.id === id ? { ...r, ...p } : r)));

  // Pasting several lines into a URL box fills that row and the ones below (adding rows as needed).
  const onPasteUrl = (index: number, e: ClipboardEvent<HTMLInputElement>) => {
    const lines = e.clipboardData
      .getData("text")
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length < 2) return;
    e.preventDefault();
    setRows((rs) => {
      const next = [...rs];
      while (next.length < index + lines.length) next.push(...blankRows(ROWS_PER_ADD));
      lines.forEach((url, i) => (next[index + i] = { ...next[index + i], url }));
      return next;
    });
  };

  const submit = async () => {
    setSubmitted(true);
    if (!valid) return;
    const files: BulkFile[] =
      mode === "tree"
        ? treeEntries
        : mode === "comma"
        ? comma.files
        : filled.map((r) => {
            const link = normalizeLink(r.url);
            return { link, name: (r.title.trim() || link).replace(/\s+/g, " ") };
          });
    setUpload({ phase: "uploading", files, status: files.map(() => "pending"), errors: files.map(() => undefined) });
    await onSubmit(files, (index, status, error) =>
      setUpload((u) => {
        if (!u) return u;
        const status2 = [...u.status];
        const errors2 = [...u.errors];
        status2[index] = status;
        errors2[index] = error;
        return { ...u, status: status2, errors: errors2 };
      }),
    );
    setUpload((u) => (u ? { ...u, phase: "finished" } : u));
  };

  // Closing is blocked while files are still being saved.
  const close = () => {
    if (!uploading) onClose();
  };

  return (
    <Modal
      open
      onClose={close}
      size={mode === "tree" ? "xl" : "lg"}
      dismissible={!uploading}
      title="Bulk upload"
      description={`Into ${folderName}`}
      footer={
        upload ? (
          <Button onClick={close} disabled={uploading}>
            {uploading ? "Uploading…" : "Done"}
          </Button>
        ) : (
          <>
            <Button variant="secondary" onClick={close}>
              Cancel
            </Button>
            <Button onClick={() => void submit()} disabled={count === 0}>
              Upload {count || ""} {mode === "tree" ? (count === 1 ? "item" : "items") : count === 1 ? "file" : "files"}
            </Button>
          </>
        )
      }
    >
      {upload ? (
        <UploadProgress state={upload} />
      ) : (
        <div className="space-y-3">
          <SegmentedControl<Mode>
            ariaLabel="How to enter links"
            value={mode}
            onChange={setMode}
            segments={[
              { value: "rows", label: "URL + title" },
              { value: "comma", label: "Comma-separated URLs" },
              { value: "tree", label: "Folders & files" },
            ]}
          />

          {mode === "tree" && <BulkTreeBuilder nodes={tree} onChange={setTree} showErrors={submitted} />}

          {mode === "tree" ? null : mode === "comma" ? (
            <>
              <Field
                label="URLs"
                htmlFor="bulk-comma"
                hint="Separate links with commas (new lines work too). Each link is used as its own title."
                error={
                  submitted && comma.invalid.length > 0
                    ? `Not valid links: ${comma.invalid.slice(0, 3).join(", ")}${comma.invalid.length > 3 ? "…" : ""}`
                    : submitted && comma.files.length === 0
                      ? "Add at least one link"
                      : undefined
                }
              >
                <Textarea
                  id="bulk-comma"
                  rows={6}
                  autoFocus
                  value={commaText}
                  onChange={(e) => setCommaText(e.target.value)}
                  placeholder="https://docs.google.com/document/d/…, https://youtu.be/…, https://example.com/notes.pdf"
                  className="font-mono text-xs"
                />
              </Field>
              {comma.files.length > 0 && (
                <ul className="max-h-48 divide-y divide-border overflow-y-auto rounded-lg border border-border">
                  {comma.files.map((f, i) => (
                    <li key={i} className="flex items-center gap-2.5 px-3 py-2">
                      <NoteIcon type="FILE" link={f.link} className="size-4 shrink-0" />
                      <span className="truncate text-xs text-fg-muted">{f.link}</span>
                    </li>
                  ))}
                </ul>
              )}
            </>
          ) : (
            <>
              <div className="hidden grid-cols-[1fr_1fr_2.25rem] gap-2 px-1 text-xs font-semibold uppercase tracking-wide text-fg-subtle sm:grid">
                <span>URL</span>
                <span>
                  Title <span className="font-normal normal-case tracking-normal">(optional)</span>
                </span>
              </div>

              <div className="space-y-2">
                {rows.map((r, i) => {
                  const err = submitted ? errors.get(r.id) : null;
                  const link = normalizeLink(r.url);
                  const showIcon = Boolean(r.url.trim() && parseUrl(link));
                  return (
                    <div key={r.id}>
                      <div className="grid grid-cols-1 gap-2 rounded-lg border border-border p-2 sm:grid-cols-[1fr_1fr_2.25rem] sm:border-0 sm:p-0">
                        <Input
                          aria-label={`URL ${i + 1}`}
                          inputMode="url"
                          placeholder="https://…"
                          value={r.url}
                          onChange={(e) => patch(r.id, { url: e.target.value })}
                          onPaste={(e) => onPasteUrl(i, e)}
                          aria-invalid={Boolean(err)}
                          leading={showIcon ? <NoteIcon type="FILE" link={link} className="size-4" /> : undefined}
                        />
                        <Input
                          aria-label={`Title ${i + 1}`}
                          placeholder={r.url.trim() ? "Uses the link if empty" : "Title (optional)"}
                          value={r.title}
                          onChange={(e) => patch(r.id, { title: e.target.value })}
                        />
                        <IconButton
                          label={`Remove row ${i + 1}`}
                          icon={<X />}
                          onClick={() => setRows((rs) => (rs.length > 1 ? rs.filter((x) => x.id !== r.id) : blankRows(1)))}
                          className="justify-self-end"
                        />
                      </div>
                      {err && <p className="mt-1 px-1 text-xs text-danger">{err}</p>}
                    </div>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <Button variant="soft" size="sm" icon={<Plus className="size-3.5" />} onClick={() => setRows((rs) => [...rs, ...blankRows(ROWS_PER_ADD)])}>
                  Add {ROWS_PER_ADD} more
                </Button>
                <p className="text-xs text-fg-subtle">Empty rows are skipped. Tip: paste several links into a URL box to fill rows at once.</p>
              </div>
            </>
          )}
        </div>
      )}
    </Modal>
  );
}

/** Live list while uploading, then the result with the failed links ready to copy. */
function UploadProgress({ state }: { readonly state: UploadState }) {
  const total = state.files.length;
  const done = state.status.filter((s) => s === "done").length;
  const failed = state.status.filter((s) => s === "failed").length;
  const processed = done + failed;
  const finished = state.phase === "finished";
  const failedLinks = state.files
    .filter((f, i) => state.status[i] === "failed" && f.link)
    .map((f) => f.link)
    .join(", ");

  const copy = () =>
    navigator.clipboard.writeText(failedLinks).then(
      () => toast.success("Failed links copied"),
      () => toast.error("Couldn't copy. Select the text and copy it manually."),
    );

  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <div className="flex items-baseline justify-between gap-3 text-sm">
          <span className="font-semibold text-fg">{finished ? (failed ? "Finished with some failures" : "All uploaded") : "Uploading…"}</span>
          <span className="font-numbers text-fg-muted">
            <span className="text-fg">{processed}</span>/{total}
            {failed > 0 && <span className="ml-2 text-danger">{failed} failed</span>}
          </span>
        </div>
        <div
          className="flex h-2 w-full overflow-hidden rounded-full bg-surface-3"
          role="progressbar"
          aria-label="Upload progress"
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={processed}
        >
          <div className="h-full bg-success transition-[width]" style={{ width: `${(done / total) * 100}%` }} />
          <div className="h-full bg-danger transition-[width]" style={{ width: `${(failed / total) * 100}%` }} />
        </div>
        {!finished && <p className="text-xs text-fg-subtle">Keep this window open until it finishes.</p>}
      </div>

      <ul className="max-h-72 divide-y divide-border overflow-y-auto rounded-lg border border-border">
        {state.files.map((f, i) => {
          const st = state.status[i];
          return (
            <li key={i} style={{ paddingLeft: `${0.75 + (f.depth ?? 0) * 1.25}rem` }} className={cn("flex items-center gap-2.5 px-3 py-2", st === "done" && "bg-success-soft", st === "failed" && "bg-danger-soft")}>
              <span className="flex size-5 shrink-0 items-center justify-center">
                {st === "done" ? (
                  <Check className="size-4 text-success" aria-label="Uploaded" />
                ) : st === "failed" ? (
                  <X className="size-4 text-danger" aria-label="Failed" />
                ) : st === "uploading" ? (
                  <Spinner className="text-primary" />
                ) : (
                  <span className="size-1.5 rounded-full bg-fg-subtle/40" aria-label="Waiting" />
                )}
              </span>
              <NoteIcon type={f.type ?? "FILE"} link={f.link} className="size-4 shrink-0" />
              <span className="min-w-0 flex-1">
                <span className={cn("block truncate text-sm", st === "done" ? "text-success" : st === "failed" ? "text-danger" : "text-fg")}>{f.name}</span>
                {f.link && f.name !== f.link && <span className="block truncate text-xs text-fg-subtle">{f.link}</span>}
                {st === "failed" && state.errors[i] && <span className="block truncate text-xs text-danger/80">{state.errors[i]}</span>}
              </span>
            </li>
          );
        })}
      </ul>

      {finished && failed > 0 && (
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-semibold uppercase tracking-wide text-danger">Failed links</p>
            <Button size="sm" variant="secondary" icon={<Copy className="size-3.5" />} onClick={() => void copy()}>
              Copy
            </Button>
          </div>
          <Textarea readOnly rows={3} value={failedLinks} onFocus={(e) => e.target.select()} className="font-mono text-xs" aria-label="Failed links" />
          <p className="text-xs text-fg-subtle">Paste them into “Comma-separated URLs” to try again.</p>
        </div>
      )}
    </div>
  );
}
