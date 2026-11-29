import { Folder, Link2 } from "lucide-react";
import { cn } from "../../../lib/cn";
import { classifyLink } from "../../../lib/noteLinks";
import { BrandIcon } from "./BrandIcons";

/** Folder icon, or the app's own icon for the kind of link (Docs, Sheets, Drive, YouTube, PDF…). */
export function NoteIcon({ type, link, className }: { readonly type: "FOLDER" | "FILE"; readonly link?: string; readonly className?: string }) {
  if (type === "FOLDER") return <Folder className={cn("size-5 shrink-0 fill-primary/15 text-primary", className)} aria-hidden />;
  const { kind } = classifyLink(link ?? "");
  if (kind === "web") return <Link2 className={cn("size-5 shrink-0 text-fg-muted", className)} aria-hidden />;
  return <BrandIcon kind={kind} className={cn("size-5 shrink-0", className)} />;
}
