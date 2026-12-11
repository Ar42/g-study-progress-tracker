import { useMemo, useState, type DragEvent } from "react";
import { Navigate, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { AlertTriangle, ChevronRight, Copy, FilePenLine, FolderInput, FolderPlus, Home, Link2, ListPlus, Pencil, Search, SearchX, Trash2, UserMinus, Users } from "lucide-react";
import { shortcutTarget } from "../lib/noteShortcut";
import { useGetNotesQuery } from "../services/studyApi";
import { useSharing } from "../features/notes/hooks/useDriveTransfer";
import { Button, Card, ConfirmDialog, EmptyState, ErrorState, IconButton, Input, ListSkeleton, PageHeader } from "../components/ui";
import { cn } from "../lib/cn";
import { classifyLink } from "../lib/noteLinks";
import { canMoveTo, childrenOf, descendantIds, pathTo } from "../lib/noteTree";
import type { NoteItem } from "../types";
import type { DriveKey } from "../services/studyApi";
import { useNotes } from "../features/notes/hooks/useNotes";
import { NoteLink } from "../features/notes/components/NoteLink";
import { NoteIcon } from "../features/notes/components/NoteIcon";
import { NoteItemModal, type NoteEditorState } from "../features/notes/components/NoteItemModal";
import { BulkAddModal } from "../features/notes/components/BulkAddModal";
import { BulkEditModal } from "../features/notes/components/BulkEditModal";
import { TransferNoteModal } from "../features/notes/components/TransferNoteModal";
import { currentRole } from "../features/auth/session";
import { env } from "../config/env";
import { MoveNoteModal } from "../features/notes/components/MoveNoteModal";

const DRAG_TYPE = "application/x-note-id";
const NO_ITEMS: NoteItem[] = [];

export interface NotesPageProps {
  /** "NOTES" = your private My Drive, "SHARED_NOTES" = the Shared Drive. */
  readonly drive?: DriveKey;
}

export function NotesPage({ drive = "NOTES" }: NotesPageProps) {
  const shared = drive === "SHARED_NOTES";
  const label = shared ? "Shared Drive" : "My Drive";
  const { items, isLoading, isFetching, refetch, error, writable, create, createMany, applyEdit, update, move, remove } = useNotes(drive);
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkEditOpen, setBulkEditOpen] = useState(false);
  const navigate = useNavigate();
  // Sharing by reference (My Drive only, your login, server auth on).
  const canShare = drive === "NOTES" && currentRole() === "owner" && env.serverAuth;
  const sharedQuery = useGetNotesQuery("SHARED_NOTES", { skip: !canShare });
  const sharedItems = sharedQuery.data?.items ?? NO_ITEMS;
  const sharedById = useMemo(() => new Map(sharedItems.map((x) => [x.id, x])), [sharedItems]);
  const { share, unshare } = useSharing();
  const [sharing, setSharing] = useState<NoteItem | null>(null);
  const [unsharing, setUnsharing] = useState<NoteItem | null>(null);
  const [shareBusy, setShareBusy] = useState(false);
  const [transferring, setTransferring] = useState<NoteItem | null>(null);
  // Your login can copy/move between both drives; a shared login only duplicates inside the Shared Drive.
  const drives: DriveKey[] = currentRole() === "owner" && env.serverAuth ? ["NOTES", "SHARED_NOTES"] : [drive];
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState("");
  const [editor, setEditor] = useState<NoteEditorState | null>(null);
  const [moving, setMoving] = useState<NoteItem | null>(null);
  const [deleting, setDeleting] = useState<NoteItem | null>(null);
  const [dragId, setDragId] = useState<string | null>(null);
  const [overId, setOverId] = useState<string | null>(null);

  // Current folder lives in the URL (?folder=id) so Back / refresh / sharing work.
  const requested = params.get("folder") ?? "";
  const folder = items.find((i) => i.id === requested && i.type === "FOLDER") ?? null;
  const folderId = folder?.id ?? "";
  const crumbs = useMemo(() => (folder ? pathTo(items, folder.id) : []), [items, folder]);
  const folderName = folder?.name ?? label;
  const open = (id: string) => setParams(id ? { folder: id } : {});

  const q = query.trim().toLocaleLowerCase();
  const list = useMemo(() => {
    if (!q) return childrenOf(items, folderId);
    return items
      .filter((i) => i.name.toLocaleLowerCase().includes(q) || (i.type === "FILE" && i.link.toLocaleLowerCase().includes(q)))
      .sort((a, b) => (a.type === b.type ? a.name.localeCompare(b.name) : a.type === "FOLDER" ? -1 : 1));
  }, [items, folderId, q]);
  const countIn = (id: string) => items.filter((i) => i.parentId === id).length;
  const locationOf = (i: NoteItem) => pathTo(items, i.parentId).map((p) => p.name).join(" / ") || label;

  /* -------------------------------------------------------- drag & drop */
  const dragged = dragId ? items.find((i) => i.id === dragId) ?? null : null;
  const dropProps = (targetId: string, targetName: string) => ({
    onDragOver: (e: DragEvent) => {
      if (!dragged || !canMoveTo(items, dragged, targetId)) return;
      e.preventDefault();
      e.dataTransfer.dropEffect = "move";
      if (overId !== targetId) setOverId(targetId);
    },
    onDragLeave: (e: DragEvent) => {
      if (!e.currentTarget.contains(e.relatedTarget as Node | null) && overId === targetId) setOverId(null);
    },
    onDrop: (e: DragEvent) => {
      e.preventDefault();
      setOverId(null);
      setDragId(null);
      if (dragged && canMoveTo(items, dragged, targetId)) void move(dragged, targetId, targetName);
    },
  });
  const ROOT_DROP = "__root__";

  const deleteCount = deleting?.type === "FOLDER" ? descendantIds(items, deleting.id).length : 0;

  return (
    <div className="space-y-5">
      <PageHeader
        title={label}
        description={shared ? "Study resources shared with your study partner — both of you can add and edit." : "Your folders of links — notes, docs, exam dates, resources."}
        actions={
          <>
            <Button variant="secondary" icon={<FolderPlus className="size-4" />} disabled={!writable} onClick={() => setEditor({ type: "FOLDER", parentId: folderId })}>
              New folder
            </Button>
            <Button variant="secondary" icon={<ListPlus className="size-4" />} disabled={!writable} onClick={() => setBulkOpen(true)}>
              Bulk upload
            </Button>
            <Button variant="secondary" icon={<FilePenLine className="size-4" />} disabled={!writable} onClick={() => setBulkEditOpen(true)}>
              Bulk edit
            </Button>
            <Button icon={<Link2 className="size-4" />} disabled={!writable} onClick={() => setEditor({ type: "FILE", parentId: folderId })}>
              Add file
            </Button>
          </>
        }
      />

      {!isLoading && !writable && (
        <Card className="flex items-start gap-3 border-warning/30 bg-warning-soft p-4">
          <AlertTriangle className="mt-0.5 size-5 shrink-0 text-warning" />
          <p className="text-sm text-fg-muted">
            <span className="font-semibold text-fg">{label} needs the latest Code.gs.</span> Copy everything in <code className="font-mono text-xs">Code.gs</code>,
            paste it over the code in Extensions → Apps Script, then Deploy → Manage deployments → edit → Version: <em>New version</em> → Deploy.
          </p>
        </Card>
      )}

      <Card>
        {/* Breadcrumbs (also drop targets) + search */}
        <div className="flex flex-col gap-3 border-b border-border px-3 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-4">
          <nav aria-label="Folder path" className="flex min-w-0 flex-wrap items-center gap-0.5 text-sm">
            <button
              type="button"
              onClick={() => open("")}
              {...dropProps("", "top level")}
              onDragOver={(e) => {
                if (!dragged || !canMoveTo(items, dragged, "")) return;
                e.preventDefault();
                if (overId !== ROOT_DROP) setOverId(ROOT_DROP);
              }}
              className={cn(
                "inline-flex cursor-pointer items-center gap-1.5 rounded-md px-2 py-1 hover:bg-surface-2",
                !folder && !q ? "font-semibold text-fg" : "text-fg-muted",
                overId === ROOT_DROP && "bg-primary-soft ring-2 ring-primary/40",
              )}
            >
              <Home className="size-4" /> {label}
            </button>
            {!q &&
              crumbs.map((c, i) => (
                <span key={c.id} className="inline-flex min-w-0 items-center gap-0.5">
                  <ChevronRight className="size-3.5 shrink-0 text-fg-subtle" />
                  <button
                    type="button"
                    onClick={() => open(c.id)}
                    {...(i < crumbs.length - 1 ? dropProps(c.id, c.name) : {})}
                    className={cn(
                      "max-w-48 cursor-pointer truncate rounded-md px-2 py-1 hover:bg-surface-2",
                      i === crumbs.length - 1 ? "font-semibold text-fg" : "text-fg-muted",
                      overId === c.id && "bg-primary-soft ring-2 ring-primary/40",
                    )}
                  >
                    {c.name}
                  </button>
                </span>
              ))}
          </nav>
          <div className="sm:w-72">
            <Input leading={<Search />} type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={`Search ${label}…`} aria-label={`Search ${label}`} />
          </div>
        </div>

        {isLoading ? (
          <ListSkeleton rows={6} label={`Loading ${label}`} trailing={false} />
        ) : error ? (
          <ErrorState title={`Couldn't load ${label}`} message={error} onRetry={refetch} retrying={isFetching} />
        ) : list.length === 0 ? (
          q ? (
            <EmptyState icon={<SearchX />} title="Nothing matches" description="Try another word." />
          ) : (
            <EmptyState
              icon={<FolderPlus />}
              title={folder ? "This folder is empty" : "Nothing here yet"}
              description="Create a folder, or add a link to a Google Doc, PDF, video or any web page."
              action={
                writable && (
                  <div className="flex gap-2">
                    <Button variant="secondary" onClick={() => setEditor({ type: "FOLDER", parentId: folderId })}>
                      New folder
                    </Button>
                    <Button onClick={() => setEditor({ type: "FILE", parentId: folderId })}>Add file</Button>
                  </div>
                )
              }
            />
          )
        ) : (
          <ul className="divide-y divide-border">
            {list.map((i) => {
              const isShortcut = i.type === "SHORTCUT";
              // A shortcut shows the LIVE shared item (one copy, edited from anywhere).
              const target = isShortcut ? (sharedById.get(shortcutTarget(i) ?? "") ?? null) : null;
              const missing = isShortcut && !target && !sharedQuery.isLoading;
              const shown: NoteItem = target ?? i;
              const isFolder = shown.type === "FOLDER";
              const info = isFolder || missing ? null : classifyLink(shown.link);
              const folderCount = (id: string) => (target ? sharedItems.filter((x) => x.parentId === id).length : countIn(id));
              const baseSub = q ? locationOf(i) : isFolder ? `${folderCount(shown.id)} ${folderCount(shown.id) === 1 ? "item" : "items"}` : info?.host || info?.label;
              const sub = missing ? "No longer in the Shared Drive" : isShortcut ? `Shared${baseSub ? ` · ${baseSub}` : ""}` : baseSub;
              const content = (
                <>
                  <span className="relative shrink-0">
                    {missing ? <Link2 className="size-5 text-fg-subtle" aria-hidden /> : <NoteIcon type={isFolder ? "FOLDER" : "FILE"} link={shown.link} />}
                    {isShortcut && (
                      <span className="absolute -bottom-1 -right-1.5 flex size-3.5 items-center justify-center rounded-full bg-shared text-white ring-2 ring-surface" title="Shared">
                        <Users className="size-2.5" aria-hidden />
                      </span>
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className={cn("block truncate text-sm font-medium", missing ? "text-fg-subtle line-through" : "text-fg")}>{shown.name}</span>
                    <span className={cn("block truncate text-xs", missing ? "text-danger" : isShortcut ? "text-shared" : "text-fg-subtle")}>{sub}</span>
                  </span>
                </>
              );
              const rowLink = "flex min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-lg text-left px-1 py-1 outline-none focus-visible:ring-2 focus-visible:ring-primary/40";
              return (
                <li
                  key={i.id}
                  draggable={writable}
                  onDragStart={(e) => {
                    e.dataTransfer.setData(DRAG_TYPE, i.id);
                    e.dataTransfer.effectAllowed = "move";
                    setDragId(i.id);
                  }}
                  onDragEnd={() => {
                    setDragId(null);
                    setOverId(null);
                  }}
                  {...(isFolder ? dropProps(i.id, i.name) : {})}
                  className={cn(
                    "group flex items-center gap-2 px-3 py-2 transition-colors sm:px-4",
                    overId === i.id ? "bg-primary-soft ring-2 ring-inset ring-primary/40" : "hover:bg-surface-2/60",
                    dragId === i.id && "opacity-40",
                  )}
                >
                  {missing ? (
                    <div className={cn(rowLink, "cursor-default")}>{content}</div>
                  ) : isFolder ? (
                    <button
                      type="button"
                      className={rowLink}
                      // A shared folder opens in the Shared Drive, where its one live copy lives.
                      onClick={() => (target ? navigate(`/shared-drive?folder=${encodeURIComponent(target.id)}`) : open(i.id))}
                    >
                      {content}
                    </button>
                  ) : (
                    <NoteLink href={shown.link} className={rowLink} title={`Open ${info?.label ?? "link"}`}>
                      {content}
                    </NoteLink>
                  )}
                  {writable && (
                    <div className="flex shrink-0 items-center lg:opacity-0 lg:transition-opacity lg:group-hover:opacity-100 lg:focus-within:opacity-100">
                      <IconButton label={`Move ${shown.name}`} icon={<FolderInput />} size="sm" onClick={() => setMoving(i)} />
                      {isShortcut ? (
                        <IconButton label={`Stop sharing ${shown.name}`} icon={<UserMinus />} size="sm" onClick={() => setUnsharing(i)} />
                      ) : (
                        <>
                          {canShare && <IconButton label={`Share ${i.name} with your study partner`} icon={<Users />} size="sm" onClick={() => setSharing(i)} />}
                          <IconButton label={drives.length > 1 ? `Copy or move ${i.name} to another drive` : `Duplicate ${i.name}`} icon={<Copy />} size="sm" onClick={() => setTransferring(i)} />
                          <IconButton
                            label={`Edit ${i.name}`}
                            icon={<Pencil />}
                            size="sm"
                            onClick={() => setEditor({ type: i.type === "FOLDER" ? "FOLDER" : "FILE", item: i, parentId: i.parentId })}
                          />
                        </>
                      )}
                      <IconButton label={isShortcut ? `Remove shortcut to ${shown.name}` : `Delete ${i.name}`} icon={<Trash2 />} size="sm" tone="danger" onClick={() => setDeleting(i)} />
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      {writable && list.length > 0 && !q && (
        <p className="hidden px-1 text-xs text-fg-subtle lg:block">
          Tip: drag an item onto a folder or onto the path above to move it — or use the move button.
        </p>
      )}

      {editor && (
        <NoteItemModal
          state={editor}
          folderName={folderName}
          onClose={() => setEditor(null)}
          onSubmit={({ name, link }) => {
            const e = editor;
            setEditor(null);
            if (e.item) void update(e.item, { name, link }, "Saved");
            else void create({ type: e.type, name, link, parentId: e.parentId });
          }}
        />
      )}

      {transferring && (
        <TransferNoteModal item={transferring} from={drive} sourceItems={items} drives={drives} onClose={() => setTransferring(null)} />
      )}

      <ConfirmDialog
        open={sharing !== null}
        title="Share with your study partner?"
        confirmLabel="Share"
        loading={shareBusy}
        message={
          <>
            <span className="font-medium text-fg">{sharing?.name}</span>
            {sharing?.type === "FOLDER" &&
              descendantIds(items, sharing.id).length > 0 &&
              ` and the ${descendantIds(items, sharing.id).length} ${descendantIds(items, sharing.id).length === 1 ? "item" : "items"} inside it`}{" "}
            will
            live in the Shared Drive, and a shortcut stays right here. There's one copy: whatever you or your partner change shows up in both places. Your partner can
            also delete it.
          </>
        }
        onCancel={() => setSharing(null)}
        onConfirm={async () => {
          if (!sharing) return;
          setShareBusy(true);
          await share(sharing, items);
          setShareBusy(false);
          setSharing(null);
        }}
      />
      <ConfirmDialog
        open={unsharing !== null}
        title="Stop sharing?"
        confirmLabel="Stop sharing"
        loading={shareBusy}
        message={
          <>
            <span className="font-medium text-fg">{unsharing ? (sharedById.get(shortcutTarget(unsharing) ?? "")?.name ?? unsharing.name) : ""}</span> comes back into
            your private My Drive (with everything inside) and is removed from the Shared Drive. Your partner will no longer see it.
          </>
        }
        onCancel={() => setUnsharing(null)}
        onConfirm={async () => {
          if (!unsharing) return;
          setShareBusy(true);
          await unshare(unsharing, sharedById.get(shortcutTarget(unsharing) ?? "") ?? null, sharedItems);
          setShareBusy(false);
          setUnsharing(null);
        }}
      />

      {bulkEditOpen && (
        <BulkEditModal folderName={folderName} folderId={folderId} items={items} onClose={() => setBulkEditOpen(false)} onApply={applyEdit} />
      )}
      {bulkOpen && (
        <BulkAddModal folderName={folderName} onClose={() => setBulkOpen(false)} onSubmit={(files, onItem) => createMany(files, folderId, onItem)} />
      )}
      {moving && (
        <MoveNoteModal
          item={moving}
          items={items}
          rootLabel={label}
          onClose={() => setMoving(null)}
          onMove={(targetId, targetName) => {
            const m = moving;
            setMoving(null);
            void move(m, targetId, targetName);
          }}
        />
      )}

      <ConfirmDialog
        open={deleting !== null}
        tone="danger"
        title={deleting?.type === "SHORTCUT" ? "Remove shortcut?" : deleting?.type === "FOLDER" ? "Delete folder?" : "Delete file?"}
        confirmLabel={deleting?.type === "SHORTCUT" ? "Remove" : "Delete"}
        message={
          deleting?.type === "SHORTCUT" ? (
            <>Only the shortcut is removed from My Drive. The shared item stays in the Shared Drive, and your partner keeps it.</>
          ) : deleting?.type === "FOLDER" && deleteCount > 0 ? (
            <>
              <span className="font-medium text-fg">{deleting.name}</span> and the <span className="font-semibold text-fg">{deleteCount}</span>{" "}
              {deleteCount === 1 ? "item" : "items"} inside it will be removed from the {label} tab. Tip: move anything you want to keep out first.
            </>
          ) : (
            <>
              <span className="font-medium text-fg">{deleting?.name}</span> will be removed from the {label} tab. {deleting?.type === "FILE" && "The linked document itself isn't touched."}
            </>
          )
        }
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          const d = deleting;
          setDeleting(null);
          if (d) {
            if (d.type === "FOLDER" && (folderId === d.id || descendantIds(items, d.id).includes(folderId))) open(d.parentId);
            void remove(d);
          }
        }}
      />
    </div>
  );
}

/** /notes → /drive (keeps the folder in the query string). */
export function NotesRedirect() {
  const { search } = useLocation();
  return <Navigate to={`/drive${search}`} replace />;
}
