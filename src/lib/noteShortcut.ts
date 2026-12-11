import type { NoteItem } from "../types";

/**
 * A My Drive SHORTCUT points at an item that lives (once) in the Shared Drive:
 * its Link cell holds "shared:<id>". Edits made from either place change that
 * one shared item — nothing is duplicated.
 */
const PREFIX = "shared:";

export const shortcutLink = (sharedId: string) => `${PREFIX}${sharedId}`;

/** The Shared Drive item id a shortcut points at, or null. */
export function shortcutTarget(item: Pick<NoteItem, "type" | "link">): string | null {
  return item.type === "SHORTCUT" && item.link.startsWith(PREFIX) ? item.link.slice(PREFIX.length) : null;
}
