import { useCallback, useMemo } from "react";
import { toast } from "sonner";
import { NOTES_SCRIPT_VERSION, SHARED_DRIVE_SCRIPT_VERSION } from "../../../config/constants";
import { generateRowId, generateRowIds } from "../../../lib/id";
import { descendantIds, withRepairedParents } from "../../../lib/noteTree";
import { useDeleteNotesMutation, useGetNotesQuery, useSaveNoteMutation, type DriveKey } from "../../../services/studyApi";
import { useSyncStatus } from "../../../services/syncStatus";
import type { NoteItem } from "../../../types";
import type { EditPlan } from "../../../lib/bulkTree";

const EMPTY: NoteItem[] = [];

export interface BulkFileInput {
  readonly name: string;
  readonly link: string;
  /** Defaults to FILE. */
  readonly type?: "FOLDER" | "FILE";
  /** Index of this entry's parent folder in the same list (it must come earlier). Omitted = the target folder. */
  readonly parent?: number;
}
const message = (e: unknown) =>
  (typeof e === "object" && e && "message" in e && typeof e.message === "string" && e.message) || "Couldn't save to Google Sheet.";

/** Notes data (orphans shown at top level) plus create / edit / move / delete. */
export function useNotes(drive: DriveKey = "NOTES") {
  const { data, isLoading, isFetching, error, refetch } = useGetNotesQuery(drive);
  const scriptVersion = useSyncStatus((s) => s.scriptVersion);
  const [saveNote] = useSaveNoteMutation();
  const [deleteNotes] = useDeleteNotesMutation();

  const items = useMemo(() => withRepairedParents(data?.items ?? EMPTY), [data]);
  const writable = (scriptVersion ?? 0) >= (drive === "SHARED_NOTES" ? SHARED_DRIVE_SCRIPT_VERSION : NOTES_SCRIPT_VERSION);

  const save = useCallback(
    async (item: NoteItem, isNew: boolean, ok?: string) => {
      try {
        await saveNote({ drive, item, isNew }).unwrap();
        if (ok) toast.success(ok);
        return true;
      } catch (e) {
        toast.error(isNew ? `Couldn't add “${item.name}”` : `Couldn't save “${item.name}”`, { description: message(e) });
        return false;
      }
    },
    [saveNote, drive],
  );

  const create = useCallback(
    (fields: Pick<NoteItem, "type" | "name" | "link" | "parentId">) => {
      const now = new Date().toISOString();
      const item: NoteItem = { id: generateRowId(fields.type === "FOLDER" ? "nf" : "nl"), createdAt: now, updatedAt: now, ...fields };
      return save(item, true, fields.type === "FOLDER" ? `Folder “${item.name}” created` : `Added “${item.name}”`);
    },
    [save],
  );

  /**
   * Adds many files to one folder, one row at a time. `onItem` reports each
   * file's outcome as it happens (for a live progress list). Resolves with the
   * files that failed, so they can be retried.
   */
  const createMany = useCallback(
    async (
      files: readonly BulkFileInput[],
      parentId: string,
      onItem?: (index: number, status: "uploading" | "done" | "failed", error?: string) => void,
    ): Promise<{ saved: number; failed: BulkFileInput[] }> => {
      const now = new Date().toISOString();
      const ids = generateRowIds("nl", files.length).map((id, i) => (files[i].type === "FOLDER" ? id.replace(/^nl/, "nf") : id));
      const ok: boolean[] = [];
      const failed: BulkFileInput[] = [];
      let saved = 0;
      for (const [i, f] of files.entries()) {
        const type = f.type ?? "FILE";
        // A folder that wasn't created can't hold anything: skip its contents rather than misplace them.
        if (f.parent !== undefined && !ok[f.parent]) {
          ok[i] = false;
          failed.push(f);
          onItem?.(i, "failed", "Skipped: its folder wasn't created");
          continue;
        }
        onItem?.(i, "uploading");
        const item: NoteItem = {
          id: ids[i],
          type,
          name: f.name,
          link: type === "FOLDER" ? "" : f.link,
          parentId: f.parent === undefined ? parentId : ids[f.parent],
          createdAt: now,
          updatedAt: now,
        };
        try {
          await saveNote({ drive, item, isNew: true }).unwrap();
          saved++;
          ok[i] = true;
          onItem?.(i, "done");
        } catch (e) {
          ok[i] = false;
          failed.push(f);
          onItem?.(i, "failed", message(e));
        }
      }
      if (failed.length === 0) toast.success(`Added ${saved} ${saved === 1 ? "item" : "items"}`);
      else toast.error(`Added ${saved} of ${files.length} items`, { description: `${failed.length} failed — copy them from the upload window to retry.` });
      return { saved, failed };
    },
    [saveNote, drive],
  );

  /**
   * Bulk edit: creates first (parents before children), then updates, then
   * deletes last. If anything failed, nothing is deleted. `onStep` indexes the
   * steps in that same order: creates, updates, deletes.
   */
  const applyEdit = useCallback(
    async (plan: EditPlan, onStep?: (index: number, status: "uploading" | "done" | "failed", error?: string) => void) => {
      const now = new Date().toISOString();
      const ids = generateRowIds("nl", plan.creates.length).map((id, i) => (plan.creates[i].type === "FOLDER" ? id.replace(/^nl/, "nf") : id));
      const ok: boolean[] = [];
      let step = 0;
      let failed = 0;
      const run = async (fn: () => Promise<unknown>) => {
        const i = step++;
        onStep?.(i, "uploading");
        try {
          await fn();
          onStep?.(i, "done");
          return true;
        } catch (e) {
          failed++;
          onStep?.(i, "failed", message(e));
          return false;
        }
      };
      for (const [i, c] of plan.creates.entries()) {
        if (c.parent !== undefined && !ok[c.parent]) {
          ok[i] = false;
          failed++;
          onStep?.(step++, "failed", "Skipped: its folder wasn't created");
          continue;
        }
        const item: NoteItem = {
          id: ids[i],
          type: c.type,
          name: c.name,
          link: c.link,
          parentId: c.parent !== undefined ? ids[c.parent] : (c.parentId ?? ""),
          createdAt: now,
          updatedAt: now,
        };
        ok[i] = await run(() => saveNote({ drive, item, isNew: true }).unwrap());
      }
      for (const item of plan.updates) await run(() => saveNote({ drive, item, isNew: false }).unwrap());
      if (failed > 0) {
        for (let i = 0; i < plan.deletes.length; i++) onStep?.(step++, "failed", "Not deleted, because an earlier change failed");
      } else {
        for (const item of plan.deletes) await run(() => deleteNotes({ drive, ids: [item.id] }).unwrap());
      }
      const total = plan.creates.length + plan.updates.length + plan.deletes.length;
      if (failed === 0) toast.success(`Saved ${total} ${total === 1 ? "change" : "changes"}`);
      else toast.error("Some changes didn't save", { description: "Check the list in the edit window." });
      return failed;
    },
    [saveNote, deleteNotes, drive],
  );

  const update = useCallback(
    (item: NoteItem, changes: Partial<Pick<NoteItem, "name" | "link" | "parentId">>, ok?: string) =>
      save({ ...item, ...changes, updatedAt: new Date().toISOString() }, false, ok),
    [save],
  );

  const move = useCallback(
    (item: NoteItem, parentId: string, folderName: string) => update(item, { parentId }, `Moved “${item.name}” to ${folderName}`),
    [update],
  );

  /** Deletes an item; for a folder, everything inside it too. */
  const remove = useCallback(
    async (item: NoteItem) => {
      const ids = item.type === "FOLDER" ? [...descendantIds(items, item.id).reverse(), item.id] : [item.id];
      try {
        await deleteNotes({ drive, ids }).unwrap();
        toast.success(`Deleted “${item.name}”`);
        return true;
      } catch (e) {
        toast.error(`Couldn't delete “${item.name}”`, { description: message(e) });
        return false;
      }
    },
    [items, deleteNotes, drive],
  );

  return {
    items,
    missing: data?.missing ?? false,
    isLoading,
    isFetching,
    refetch,
    error: error ? ("message" in error ? String(error.message) : "Couldn't load notes.") : null,
    writable,
    create,
    createMany,
    applyEdit,
    update,
    move,
    remove,
  };
}
