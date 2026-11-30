import { Fragment } from "react";
import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { folderHref, type MaterialFolder } from "../tree";

export function Breadcrumbs({ trail, current }: { readonly trail: readonly MaterialFolder[]; readonly current?: string }) {
  return (
    <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1">
      {trail.map((f, i) => {
        const isLast = i === trail.length - 1 && !current;
        return (
          <Fragment key={f.slug || "root"}>
            {i > 0 && <ChevronRight className="size-3.5 text-fg-subtle/70" />}
            {isLast ? (
              <span className="text-fg">{f.name}</span>
            ) : (
              <Link to={folderHref(trail.slice(0, i + 1))} className="hover:text-primary">
                {f.name}
              </Link>
            )}
          </Fragment>
        );
      })}
      {current && (
        <>
          <ChevronRight className="size-3.5 text-fg-subtle/70" />
          <span className="text-fg">{current}</span>
        </>
      )}
    </nav>
  );
}
