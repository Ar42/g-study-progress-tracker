import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, Check, X } from "lucide-react";
import { Button, Modal, Spinner } from "../../../components/ui";
import { cn } from "../../../lib/cn";
import { nodeError, nodesFromItems, planEdit, type EditPlan, type TreeNode } from "../../../lib/bulkTree";
import type { NoteItem } from "../../../types";
import { BulkTreeBuilder } from "./BulkTreeBuilder";
import { NoteIcon } from "./NoteIcon";

type StepStatus = "pending" | "uploading" | "done" | "failed";

interface Step {
  readonly action: "Add" | "Edit" | "Delete";
  readonly type: NoteItem["type"];
  readonly name: string;
  readonly link: string;
  readonly depth: number;
}

export interface BulkEditModalProps {
  readonly folderName: string;
  /** The folder being edited ("" = top level). */
  readonly folderId: string;
  /** Every item in this drive. */
  readonly items: readonly NoteItem[];
  readonly onClose: () => void;
  readonly onApply: (plan: EditPlan, onStep: (index: number, status: "uploading" | "done" | "failed", error?: string) => void) => Promise<number>;
}

function stepsOf(plan: EditPlan): Step[] {
  return [
    ...plan.creates.map((c) => ({ action: "Add" as const, type: c.type, name: c.name, link: c.link, depth: c.depth })),
    ...plan.updates.map((u) => ({ action: "Edit" as const, type: u.type, name: u.name, link: u.link, depth: 0 })),
    ...plan.deletes.map((d) => ({ action: "Delete" as const, type: d.type, name: d.name, link: d.link, depth: 0 })),
  ];
}

/**
 * Edit everything under a folder at once, as a tree: rename folders, change
 * file links and titles, add folders/files at any depth, remove items. Saving
 * adds first, edits next, deletes last (and deletes nothing if anything failed).
 */
export function BulkEditModal({ folderName, folderId, items, onClose, onApply }: BulkEditModalProps) {
  const [nodes, setNodes] = useState<TreeNode[]>(() => nodesFromItems(items, folderId));
  const [submitted, setSubmitted] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [run, setRun] = useState<{ phase: "saving" | "finished"; steps: Step[]; status: StepStatus[]; errors: (string | undefined)[] } | null>(null);
  const saving = run?.phase === "saving";

  const plan = useMemo(() => planEdit(nodes, items, folderId), [nodes, items, folderId]);
  const total = plan.creates.length + plan.updates.length + plan.deletes.length;
  const valid = nodes.every((n) => !nodeError(n, nodes));

  useEffect(() => {
    if (!saving) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [saving]);

  const start = async () => {
    setConfirming(false);
    const steps = stepsOf(plan);
    setRun({ phase: "saving", steps, status: steps.map(() => "pending"), errors: steps.map(() => undefined) });
    await onApply(plan, (i, status, error) =>
      setRun((r) => {
        if (!r) return r;
        const s = [...r.status];
        const e = [...r.errors];
        s[i] = status;
        e[i] = error;
        return { ...r, status: s, errors: e };
      }),
    );
    setRun((r) => (r ? { ...r, phase: "finished" } : r));
  };

  const save = () => {
    setSubmitted(true);
    if (!valid || total === 0) return;
    if (plan.deletes.length > 0) setConfirming(true);
    else void start();
  };

  const close = () => {
    if (!saving) onClose();
  };

  const summary = [
    plan.creates.length && `${plan.creates.length} new`,
    plan.updates.length && `${plan.updates.length} edited`,
    plan.deletes.length && `${plan.deletes.length} deleted`,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <Modal
      open
      onClose={close}
      size="xl"
      dismissible={!saving}
      title="Bulk edit"
      description={`Everything inside ${folderName}`}
      footer={
        run ? (
          <Button onClick={close} disabled={saving}>
            {saving ? "Saving…" : "Done"}
          </Button>
        ) : confirming ? (
          <>
            <Button variant="secondary" onClick={() => setConfirming(false)}>
              Back to editing
            </Button>
            <Button variant="danger" onClick={() => void start()}>
              Save and delete {plan.deletes.length}
            </Button>
          </>
        ) : (
          <>
            <span className="mr-auto text-xs text-fg-subtle">{summary || "No changes yet"}</span>
            <Button variant="secondary" onClick={close}>
              Cancel
            </Button>
            <Button onClick={save} disabled={total === 0}>
              Save {total || ""} {total === 1 ? "change" : "changes"}
            </Button>
          </>
        )
      }
    >
      {run ? (
        <StepProgress steps={run.steps} status={run.status} errors={run.errors} finished={run.phase === "finished"} />
      ) : confirming ? (
        <div className="space-y-3">
          <div className="flex items-start gap-3 rounded-lg border border-danger/30 bg-danger-soft p-3 text-sm">
            <AlertTriangle className="mt-0.5 size-5 shrink-0 text-danger" />
            <p className="text-fg">
              {plan.deletes.length === 1 ? "This item will" : `These ${plan.deletes.length} items will`} be <b>permanently deleted</b>
              {plan.creates.length + plan.updates.length > 0 && " after your other changes are saved"}. If any other change fails, nothing is deleted.
            </p>
          </div>
          <ul className="max-h-72 divide-y divide-border overflow-y-auto rounded-lg border border-border">
            {plan.deletes.map((d) => (
              <li key={d.id} className="flex items-center gap-2.5 px-3 py-2 text-sm">
                <NoteIcon type={d.type === "FOLDER" ? "FOLDER" : "FILE"} link={d.link} className="size-4 shrink-0" />
                <span className="truncate text-fg">{d.name}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : nodes.length === 0 && items.every((i) => i.parentId !== folderId) ? (
        <div className="space-y-3">
          <p className="text-sm text-fg-muted">This folder is empty — add folders and files below.</p>
          <BulkTreeBuilder nodes={nodes} onChange={setNodes} showErrors={submitted} markNew />
        </div>
      ) : (
        <BulkTreeBuilder nodes={nodes} onChange={setNodes} showErrors={submitted} markNew />
      )}
    </Modal>
  );
}

function StepProgress({ steps, status, errors, finished }: { steps: Step[]; status: StepStatus[]; errors: (string | undefined)[]; finished: boolean }) {
  const done = status.filter((s) => s === "done").length;
  const failed = status.filter((s) => s === "failed").length;
  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <div className="flex items-baseline justify-between gap-3 text-sm">
          <span className="font-semibold text-fg">{finished ? (failed ? "Finished with some failures" : "All changes saved") : "Saving…"}</span>
          <span className="font-numbers text-fg-muted">
            <span className="text-fg">{done + failed}</span>/{steps.length}
            {failed > 0 && <span className="ml-2 text-danger">{failed} failed</span>}
          </span>
        </div>
        <div className="flex h-2 w-full overflow-hidden rounded-full bg-surface-3" role="progressbar" aria-label="Save progress" aria-valuemin={0} aria-valuemax={steps.length} aria-valuenow={done + failed}>
          <div className="h-full bg-success transition-[width]" style={{ width: `${(done / steps.length) * 100}%` }} />
          <div className="h-full bg-danger transition-[width]" style={{ width: `${(failed / steps.length) * 100}%` }} />
        </div>
        {!finished && <p className="text-xs text-fg-subtle">Keep this window open until it finishes.</p>}
      </div>
      <ul className="max-h-96 divide-y divide-border overflow-y-auto rounded-lg border border-border">
        {steps.map((s, i) => {
          const st = status[i];
          return (
            <li
              key={i}
              style={{ paddingLeft: `${0.75 + s.depth * 1.25}rem` }}
              className={cn("flex items-center gap-2.5 py-2 pr-3", st === "done" && "bg-success-soft", st === "failed" && "bg-danger-soft")}
            >
              <span className="flex size-5 shrink-0 items-center justify-center">
                {st === "done" ? (
                  <Check className="size-4 text-success" aria-label="Saved" />
                ) : st === "failed" ? (
                  <X className="size-4 text-danger" aria-label="Failed" />
                ) : st === "uploading" ? (
                  <Spinner className="text-primary" />
                ) : (
                  <span className="size-1.5 rounded-full bg-fg-subtle/40" aria-label="Waiting" />
                )}
              </span>
              <span
                className={cn(
                  "w-14 shrink-0 text-[11px] font-semibold uppercase tracking-wide",
                  s.action === "Add" ? "text-success" : s.action === "Delete" ? "text-danger" : "text-primary",
                )}
              >
                {s.action}
              </span>
              <NoteIcon type={s.type === "FOLDER" ? "FOLDER" : "FILE"} link={s.link} className="size-4 shrink-0" />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm text-fg">{s.name}</span>
                {st === "failed" && errors[i] && <span className="block truncate text-xs text-danger/80">{errors[i]}</span>}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
