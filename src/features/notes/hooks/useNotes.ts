import { useCallback, useMemo } from "react";
import { toast } from "sonner";
import { NOTES_SCRIPT_VERSION, SHARED_DRIVE_SCRIPT_VERSION } from "../../../config/constants";
import { generateRowId, generateRowIds } from "../../../lib/id";
import { descendantIds, withRepairedParents } from "../../../lib/noteTree";
import { useDeleteNotesMutation, useGetNotesQuery, useSaveNoteMutation, type DriveKey } from "../../../services/studyApi";
import { useSyncStatus } from "../../../services/syncStatus";
import type { NoteItem } from "../../../types";

const EMPTY: NoteItem[] = [];

export interface BulkFileInput {
  readonly name: string;
  readonly link: string;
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
      const ids = generateRowIds("nl", files.length);
      const failed: BulkFileInput[] = [];
      let saved = 0;
      for (const [i, f] of files.entries()) {
        onItem?.(i, "uploading");
        const item: NoteItem = { id: ids[i], type: "FILE", name: f.name, link: f.link, parentId, createdAt: now, updatedAt: now };
        try {
          await saveNote({ drive, item, isNew: true }).unwrap();
          saved++;
          onItem?.(i, "done");
        } catch (e) {
          failed.push(f);
          onItem?.(i, "failed", message(e));
        }
      }
      if (failed.length === 0) toast.success(`Added ${saved} ${saved === 1 ? "file" : "files"}`);
      else toast.error(`Added ${saved} of ${files.length} files`, { description: `${failed.length} failed — copy them from the upload window to retry.` });
      return { saved, failed };
    },
    [saveNote, drive],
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
    update,
    move,
    remove,
  };
}
