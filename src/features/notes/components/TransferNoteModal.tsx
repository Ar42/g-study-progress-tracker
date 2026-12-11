import { useMemo, useState } from "react";
import { AlertTriangle, ArrowLeft, Home, Users } from "lucide-react";
import { Button, Modal, SegmentedControl } from "../../../components/ui";
import { cn } from "../../../lib/cn";
import { childrenOf, descendantIds } from "../../../lib/noteTree";
import { useGetNotesQuery, type DriveKey } from "../../../services/studyApi";
import type { NoteItem } from "../../../types";
import { useDriveTransfer, type TransferMode } from "../hooks/useDriveTransfer";
import { NoteIcon } from "./NoteIcon";

const LABEL: Record<DriveKey, string> = { NOTES: "My Drive", SHARED_NOTES: "Shared Drive" };

interface FolderRow {
  readonly id: string;
  readonly name: string;
  readonly depth: number;
}

function folderRows(items: readonly NoteItem[], parentId = "", depth = 1): FolderRow[] {
  return childrenOf(items, parentId)
    .filter((i) => i.type === "FOLDER")
    .flatMap((f) => [{ id: f.id, name: f.name, depth }, ...folderRows(items, f.id, depth + 1)]);
}

export interface TransferNoteModalProps {
  readonly item: NoteItem;
  /** Drive the item is in, and everything in it. */
  readonly from: DriveKey;
  readonly sourceItems: readonly NoteItem[];
  /** Drives you may send to (the Shared Drive only exists with server auth). */
  readonly drives: readonly DriveKey[];
  readonly onClose: () => void;
}

/**
 * Copy or move a file / folder (with everything inside) to a folder in either
 * drive. Two steps: choose, then confirm — the confirmation spells out who will
 * be able to see it when the Shared Drive is involved.
 */
export function TransferNoteModal({ item, from, sourceItems, drives, onClose }: TransferNoteModalProps) {
  const other = drives.find((d) => d !== from);
  const [mode, setMode] = useState<TransferMode>("copy");
  const [to, setTo] = useState<DriveKey>(other ?? from);
  const [target, setTarget] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const transfer = useDriveTransfer();

  const sameDrive = to === from;
  // Moving within the same drive is the regular "Move" button; here it's copy only.
  const effectiveMode: TransferMode = sameDrive ? "copy" : mode;
  const dest = useGetNotesQuery(to, { skip: sameDrive });
  const destItems = useMemo(() => (sameDrive ? sourceItems : (dest.data?.items ?? [])), [sameDrive, sourceItems, dest.data]);
  const rows = useMemo<FolderRow[]>(() => [{ id: "", name: `${LABEL[to]} (top level)`, depth: 0 }, ...folderRows(destItems)], [destItems, to]);

  // Copying a folder into itself (same drive) would loop forever.
  const blocked = useMemo(
    () => (sameDrive && item.type === "FOLDER" ? new Set([item.id, ...descendantIds(sourceItems, item.id)]) : new Set<string>()),
    [sameDrive, item, sourceItems],
  );
  const chosen = rows.find((r) => r.id === target) ?? null;
  const inside = item.type === "FOLDER" ? descendantIds(sourceItems, item.id).length : 0;
  const what = `“${item.name}”${inside ? ` and ${inside} ${inside === 1 ? "item" : "items"} inside it` : ""}`;
  const verb = effectiveMode === "copy" ? "Copy" : "Move";

  const run = async () => {
    if (!chosen) return;
    setBusy(true);
    const ok = await transfer({ mode: effectiveMode, item, sourceItems, from, to, targetParentId: chosen.id });
    setBusy(false);
    if (ok) onClose();
  };

  const pickDrive = (d: DriveKey) => {
    setTo(d);
    setTarget(null);
  };

  return (
    <Modal
      open
      onClose={onClose}
      size="md"
      dismissible={!busy}
      title={confirming ? `${verb} to ${LABEL[to]}?` : `Copy or move “${item.name}”`}
      description={confirming ? undefined : "Choose what to do and where"}
      footer={
        confirming ? (
          <>
            <Button variant="secondary" icon={<ArrowLeft className="size-4" />} onClick={() => setConfirming(false)} disabled={busy}>
              Back
            </Button>
            <Button onClick={() => void run()} loading={busy}>
              Yes, {verb.toLowerCase()}
            </Button>
          </>
        ) : (
          <>
            <Button variant="secondary" onClick={onClose}>
              Cancel
            </Button>
            <Button disabled={!chosen} onClick={() => setConfirming(true)}>
              {verb} here
            </Button>
          </>
        )
      }
    >
      {confirming && chosen ? (
        <div className="space-y-4 text-sm">
          <p className="text-fg-muted">
            {verb} <span className="font-semibold text-fg">{what}</span> from {LABEL[from]} to{" "}
            <span className="font-semibold text-fg">
              {LABEL[to]}
              {chosen.depth > 0 && ` / ${chosen.name}`}
            </span>
            .
          </p>
          {effectiveMode === "move" && <p className="text-fg-muted">It will be removed from {LABEL[from]} once the copy is saved.</p>}
          {to === "SHARED_NOTES" && from !== "SHARED_NOTES" && (
            <p className="flex items-start gap-2 rounded-lg border border-warning/30 bg-warning-soft p-3 text-fg-muted">
              <Users className="mt-0.5 size-4 shrink-0 text-warning" />
              Your study partner will be able to see, edit and delete it.
            </p>
          )}
          {from === "SHARED_NOTES" && effectiveMode === "move" && to !== "SHARED_NOTES" && (
            <p className="flex items-start gap-2 rounded-lg border border-warning/30 bg-warning-soft p-3 text-fg-muted">
              <AlertTriangle className="mt-0.5 size-4 shrink-0 text-warning" />
              Your study partner will no longer see it.
            </p>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {drives.length > 1 && (
              <SegmentedControl<DriveKey>
                ariaLabel="Destination drive"
                value={to}
                onChange={pickDrive}
                segments={drives.map((d) => ({ value: d, label: d === from ? `${LABEL[d]} (here)` : LABEL[d] }))}
              />
            )}
            <SegmentedControl<TransferMode>
              ariaLabel="Copy or move"
              value={effectiveMode}
              onChange={setMode}
              segments={sameDrive ? [{ value: "copy", label: "Duplicate" }] : [
                { value: "copy", label: "Copy" },
                { value: "move", label: "Move" },
              ]}
            />
          </div>

          {!sameDrive && dest.isLoading ? (
            <p className="py-6 text-center text-sm text-fg-subtle">Loading {LABEL[to]}…</p>
          ) : !sameDrive && dest.error ? (
            <p className="py-6 text-center text-sm text-danger">Couldn't load {LABEL[to]}.</p>
          ) : (
            <ul role="listbox" aria-label="Folders" className="max-h-[45vh] space-y-0.5 overflow-y-auto">
              {rows.map((r) => {
                const disabled = blocked.has(r.id);
                return (
                  <li key={r.id || "root"}>
                    <button
                      type="button"
                      role="option"
                      aria-selected={target === r.id}
                      disabled={disabled}
                      onClick={() => setTarget(r.id)}
                      style={{ paddingLeft: `${0.75 + r.depth * 1.1}rem` }}
                      className={cn(
                        "flex w-full cursor-pointer items-center gap-2.5 rounded-lg py-2 pr-3 text-left text-sm transition-colors disabled:cursor-not-allowed",
                        target === r.id ? "bg-primary-soft font-semibold text-primary" : "text-fg hover:bg-surface-2",
                        disabled && "opacity-40 hover:bg-transparent",
                      )}
                    >
                      {r.depth === 0 ? <Home className="size-4 shrink-0 text-fg-subtle" /> : <NoteIcon type="FOLDER" className="size-4" />}
                      <span className="min-w-0 flex-1 truncate">{r.name}</span>
                      {r.id === item.parentId && sameDrive && <span className="text-xs text-fg-subtle">current</span>}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </Modal>
  );
}
