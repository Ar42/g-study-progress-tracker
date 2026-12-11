import { useCallback } from "react";
import { toast } from "sonner";
import { generateRowId, generateRowIds } from "../../../lib/id";
import { descendantIds } from "../../../lib/noteTree";
import { shortcutLink } from "../../../lib/noteShortcut";
import { useDeleteNotesMutation, useSaveNoteMutation, type DriveKey } from "../../../services/studyApi";
import type { NoteItem } from "../../../types";

export type TransferMode = "copy" | "move";

const DRIVE_LABEL: Record<DriveKey, string> = { NOTES: "My Drive", SHARED_NOTES: "Shared Drive" };

const message = (e: unknown) =>
  (typeof e === "object" && e && "message" in e && typeof e.message === "string" && e.message) || "Couldn't save to Google Sheet.";

/** `item` and everything inside it, parents before children (breadth-first). */
const treeIds = (item: NoteItem, items: readonly NoteItem[]) => (item.type === "FOLDER" ? [item.id, ...descendantIds(items, item.id)] : [item.id]);

/**
 * Low-level tree operations shared by copy / move / share. Every multi-step
 * operation writes the new rows FIRST and deletes the old ones LAST, so a
 * failure can leave an extra copy but never loses anything.
 */
function useTreeOps() {
  const [saveNote] = useSaveNoteMutation();
  const [deleteNotes] = useDeleteNotesMutation();

  /**
   * Writes a copy of `item` (and its contents) into `to` under `targetParentId`.
   * Shortcuts are skipped when copying into the Shared Drive (they're private pointers).
   * On failure the partial copy is removed again and the error is rethrown.
   */
  const copyTree = useCallback(
    async (item: NoteItem, items: readonly NoteItem[], to: DriveKey, targetParentId: string, opts: { keepDates?: boolean; rename?: string } = {}) => {
      const ids = treeIds(item, items).filter((id) => !(to === "SHARED_NOTES" && items.find((i) => i.id === id)?.type === "SHORTCUT"));
      const byId = new Map(items.map((i) => [i.id, i]));
      const fresh = generateRowIds("nc", ids.length);
      const idMap = new Map(ids.map((id, k) => [id, fresh[k]]));
      const now = new Date().toISOString();
      const created: string[] = [];
      try {
        for (const id of ids) {
          const src = byId.get(id);
          if (!src) continue;
          const isRoot = id === item.id;
          const copy: NoteItem = {
            ...src,
            id: idMap.get(id)!,
            parentId: isRoot ? targetParentId : (idMap.get(src.parentId) ?? targetParentId),
            name: isRoot && opts.rename ? opts.rename : src.name,
            createdAt: opts.keepDates ? src.createdAt : now,
            updatedAt: now,
          };
          await saveNote({ drive: to, item: copy, isNew: true }).unwrap();
          created.push(copy.id);
        }
      } catch (e) {
        if (created.length) {
          await deleteNotes({ drive: to, ids: [...created].reverse() })
            .unwrap()
            .catch(() => undefined);
        }
        throw e;
      }
      return { rootId: idMap.get(item.id)!, count: ids.length, created };
    },
    [saveNote, deleteNotes],
  );

  /** Deletes `item` and everything inside it (children first). */
  const deleteTree = useCallback(
    (item: NoteItem, items: readonly NoteItem[], from: DriveKey) => deleteNotes({ drive: from, ids: treeIds(item, items).reverse() }).unwrap(),
    [deleteNotes],
  );

  const saveOne = useCallback((drive: DriveKey, item: NoteItem) => saveNote({ drive, item, isNew: true }).unwrap(), [saveNote]);
  const deleteIds = useCallback((drive: DriveKey, ids: string[]) => deleteNotes({ drive, ids }).unwrap(), [deleteNotes]);

  return { copyTree, deleteTree, saveOne, deleteIds };
}

export interface TransferArgs {
  readonly mode: TransferMode;
  readonly item: NoteItem;
  readonly sourceItems: readonly NoteItem[];
  readonly from: DriveKey;
  readonly to: DriveKey;
  readonly targetParentId: string;
}

/** Separate copy (or move) of a file / folder tree — the copy is independent of the original. */
export function useDriveTransfer() {
  const { copyTree, deleteTree } = useTreeOps();

  return useCallback(
    async ({ mode, item, sourceItems, from, to, targetParentId }: TransferArgs): Promise<boolean> => {
      const sameSpot = from === to && targetParentId === item.parentId;
      let count: number;
      try {
        ({ count } = await copyTree(item, sourceItems, to, targetParentId, {
          keepDates: mode === "move",
          rename: mode === "copy" && sameSpot ? `${item.name} (copy)` : undefined,
        }));
      } catch (e) {
        toast.error(`Couldn't ${mode} “${item.name}”`, { description: `${message(e)} Nothing was changed.` });
        return false;
      }
      if (mode === "move") {
        try {
          await deleteTree(item, sourceItems, from);
        } catch (e) {
          toast.error(`Copied “${item.name}” to ${DRIVE_LABEL[to]}, but couldn't remove the original`, {
            description: `${message(e)} You now have both — delete the original from ${DRIVE_LABEL[from]} when you're ready.`,
          });
          return true;
        }
      }
      const extra = count > 1 ? ` (${count - 1} ${count === 2 ? "item" : "items"} inside)` : "";
      toast.success(`${mode === "copy" ? "Copied" : "Moved"} “${item.name}”${extra} to ${DRIVE_LABEL[to]}`);
      return true;
    },
    [copyTree, deleteTree],
  );
}

/**
 * Sharing by reference. `share` turns a My Drive file / folder into a single
 * Shared Drive item and leaves a SHORTCUT in its place; `unshare` brings it
 * back. Either way there is only ever one live copy to edit.
 */
export function useSharing() {
  const { copyTree, deleteTree, saveOne, deleteIds } = useTreeOps();

  /** My Drive item → Shared Drive (top level), shortcut left where it was. */
  const share = useCallback(
    async (item: NoteItem, myItems: readonly NoteItem[]): Promise<boolean> => {
      let rootId: string;
      let created: string[];
      try {
        ({ rootId, created } = await copyTree(item, myItems, "SHARED_NOTES", "", { keepDates: true }));
      } catch (e) {
        toast.error(`Couldn't share “${item.name}”`, { description: `${message(e)} Nothing was changed.` });
        return false;
      }
      const now = new Date().toISOString();
      const shortcut: NoteItem = { id: generateRowId("ns"), type: "SHORTCUT", name: item.name, link: shortcutLink(rootId), parentId: item.parentId, createdAt: now, updatedAt: now };
      try {
        await saveOne("NOTES", shortcut);
      } catch (e) {
        // Undo the shared copy so the item stays exactly as it was.
        await deleteIds("SHARED_NOTES", [...created].reverse()).catch(() => undefined);
        toast.error(`Couldn't share “${item.name}”`, { description: `${message(e)} Nothing was changed.` });
        return false;
      }
      try {
        await deleteTree(item, myItems, "NOTES");
      } catch (e) {
        toast.error(`“${item.name}” is shared, but the private copy couldn't be removed`, {
          description: `${message(e)} Your private copy is still in My Drive — delete it when you're ready.`,
        });
        return true;
      }
      toast.success(`“${item.name}” is now shared`, { description: "Edits by you or your partner show up in both places." });
      return true;
    },
    [copyTree, deleteTree, saveOne, deleteIds],
  );

  /** Shortcut → bring the shared item back into My Drive at the shortcut's place; partner loses access. */
  const unshare = useCallback(
    async (shortcut: NoteItem, target: NoteItem | null, sharedItems: readonly NoteItem[]): Promise<boolean> => {
      if (!target) {
        await deleteIds("NOTES", [shortcut.id]).catch(() => undefined);
        toast.success("Removed the shortcut", { description: "The shared item no longer existed." });
        return true;
      }
      try {
        await copyTree(target, sharedItems, "NOTES", shortcut.parentId, { keepDates: true });
      } catch (e) {
        toast.error(`Couldn't stop sharing “${target.name}”`, { description: `${message(e)} Nothing was changed.` });
        return false;
      }
      try {
        await deleteIds("NOTES", [shortcut.id]);
        await deleteTree(target, sharedItems, "SHARED_NOTES");
      } catch (e) {
        toast.error(`“${target.name}” is back in My Drive, but cleanup didn't finish`, {
          description: `${message(e)} You may still see it in the Shared Drive or a leftover shortcut — delete those when ready.`,
        });
        return true;
      }
      toast.success(`Stopped sharing “${target.name}”`, { description: "It's private in My Drive again." });
      return true;
    },
    [copyTree, deleteTree, deleteIds],
  );

  return { share, unshare };
}
