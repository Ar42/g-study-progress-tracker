import type { ReactNode } from "react";
import type { LinkKind } from "../../../lib/noteLinks";

/**
 * Full-colour app icons for the kinds of links My Drive recognises, drawn in
 * each app's own colours so a file's type is clear at a glance.
 * All are 24×24 and sized by the parent via className.
 */

/** A page with a folded corner (the Docs/Sheets/Slides/Forms shape). */
function Page({ color, fold, children }: { readonly color: string; readonly fold: string; readonly children: ReactNode }) {
  return (
    <>
      <path d="M6 1.5h8.5L20 7v14a1.5 1.5 0 0 1-1.5 1.5h-12A1.5 1.5 0 0 1 4.5 21V3A1.5 1.5 0 0 1 6 1.5z" fill={color} />
      <path d="M14.5 1.5V5.5A1.5 1.5 0 0 0 16 7h4z" fill={fold} />
      {children}
    </>
  );
}

const ICONS: Partial<Record<LinkKind, ReactNode>> = {
  gdoc: (
    <Page color="#4285F4" fold="#A1C2FA">
      <path d="M8 11h8M8 13.75h8M8 16.5h8M8 19.25h5" stroke="#fff" strokeWidth="1.3" strokeLinecap="round" />
    </Page>
  ),
  gsheet: (
    <Page color="#0F9D58" fold="#87CEAC">
      <path d="M7.75 10.5h8.5v8.75h-8.5zM7.75 13.4h8.5M7.75 16.3h8.5M11 10.5v8.75" stroke="#fff" strokeWidth="1.2" fill="none" />
    </Page>
  ),
  gslide: (
    <Page color="#F4B400" fold="#FADA80">
      <rect x="7.5" y="11" width="9" height="7" rx="0.8" fill="#fff" />
      <rect x="9" y="12.5" width="6" height="4" fill="#F4B400" />
    </Page>
  ),
  gform: (
    <Page color="#7248B9" fold="#B7A4DC">
      <circle cx="8.5" cy="11.5" r="0.9" fill="#fff" />
      <circle cx="8.5" cy="14.5" r="0.9" fill="#fff" />
      <circle cx="8.5" cy="17.5" r="0.9" fill="#fff" />
      <path d="M10.75 11.5h5M10.75 14.5h5M10.75 17.5h5" stroke="#fff" strokeWidth="1.3" strokeLinecap="round" />
    </Page>
  ),
  gdrawing: (
    <Page color="#DB4437" fold="#F0A29B">
      <circle cx="10" cy="13" r="2.3" fill="#fff" />
      <path d="M12.5 19h4.5l-2.25-4z" fill="#fff" />
    </Page>
  ),
  gdrive: (
    <>
      <path d="M8.3 2.5h7.4l7.3 12.6h-7.4z" fill="#FFBA00" />
      <path d="M8.3 2.5 1 15.1l3.7 6.4L12 8.9z" fill="#00AC47" />
      <path d="M4.7 21.5h14.6l3.7-6.4H8.4z" fill="#2684FC" />
    </>
  ),
  gfolder: (
    <>
      <path d="M2.5 6A1.5 1.5 0 0 1 4 4.5h5.2l2 2.2H20A1.5 1.5 0 0 1 21.5 8.2V18A1.5 1.5 0 0 1 20 19.5H4A1.5 1.5 0 0 1 2.5 18z" fill="#5F6368" />
      <path d="M10.6 9.6h2.8l2.8 4.8h-2.8z" fill="#FFBA00" />
      <path d="M10.6 9.6 7.8 14.4l1.4 2.4 2.8-4.8z" fill="#00AC47" />
      <path d="M9.2 16.8h5.6l1.4-2.4h-5.6z" fill="#2684FC" />
    </>
  ),
  gsites: (
    <Page color="#3F51B5" fold="#9FA8DA">
      <rect x="7.5" y="10.5" width="9" height="8.5" rx="0.8" fill="#fff" />
      <path d="M7.5 13h9" stroke="#3F51B5" strokeWidth="1.2" />
    </Page>
  ),
  gcalendar: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="2" fill="#fff" stroke="#DADCE0" />
      <path d="M3 5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v3H3z" fill="#4285F4" />
      <text x="12" y="18.2" textAnchor="middle" fontSize="8.5" fontWeight="700" fontFamily="Arial, sans-serif" fill="#4285F4">
        31
      </text>
    </>
  ),
  gmeet: (
    <>
      <rect x="2" y="6" width="13.5" height="12" rx="2" fill="#00832D" />
      <path d="M15.5 10.2 21.2 6.5a.5.5 0 0 1 .8.4v10.2a.5.5 0 0 1-.8.4l-5.7-3.7z" fill="#00AC47" />
      <rect x="2" y="6" width="5" height="12" rx="2" fill="#2684FC" opacity=".9" />
    </>
  ),
  gkeep: (
    <>
      <path d="M6 1.5h8.5L20 7v14a1.5 1.5 0 0 1-1.5 1.5h-12A1.5 1.5 0 0 1 4.5 21V3A1.5 1.5 0 0 1 6 1.5z" fill="#FBBC04" />
      <path d="M14.5 1.5V5.5A1.5 1.5 0 0 0 16 7h4z" fill="#F29900" />
      <circle cx="12" cy="12.5" r="3" fill="#fff" />
      <rect x="10.75" y="15.75" width="2.5" height="2.5" rx=".5" fill="#fff" />
    </>
  ),
  gclassroom: (
    <>
      <rect x="2" y="4" width="20" height="16" rx="2" fill="#F4B400" />
      <rect x="3.5" y="5.5" width="17" height="13" rx="1" fill="#0F9D58" />
      <circle cx="12" cy="10.5" r="2" fill="#fff" />
      <circle cx="7.5" cy="11.5" r="1.4" fill="#57BB8A" />
      <circle cx="16.5" cy="11.5" r="1.4" fill="#57BB8A" />
      <path d="M8.5 16.5a3.5 3.5 0 0 1 7 0z" fill="#fff" />
      <path d="M13 18.5h5" stroke="#fff" strokeWidth="1.2" />
    </>
  ),
  gmaps: (
    <>
      <path d="M12 1.5a7.5 7.5 0 0 0-7.5 7.5c0 5.6 7.5 13.5 7.5 13.5S19.5 14.6 19.5 9A7.5 7.5 0 0 0 12 1.5z" fill="#EA4335" />
      <path d="M6.2 4.2 12 9 4.5 9a7.4 7.4 0 0 1 1.7-4.8z" fill="#4285F4" opacity=".9" />
      <circle cx="12" cy="9" r="2.8" fill="#fff" />
    </>
  ),
  gcolab: (
    <>
      <path d="M11 7.8a4.7 4.7 0 1 0 0 8.4" fill="none" stroke="#F9AB00" strokeWidth="3" strokeLinecap="round" />
      <path d="M13 7.8a4.7 4.7 0 1 1 0 8.4" fill="none" stroke="#E8710A" strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  youtube: (
    <>
      <rect x="1.5" y="5" width="21" height="14.5" rx="4" fill="#FF0000" />
      <path d="M10 8.9v6.7l5.8-3.35z" fill="#fff" />
    </>
  ),
  pdf: (
    <Page color="#DB4437" fold="#F0A29B">
      <text x="12.25" y="17.6" textAnchor="middle" fontSize="5.4" fontWeight="700" fontFamily="Arial, sans-serif" fill="#fff">
        PDF
      </text>
    </Page>
  ),
};

/** The coloured icon for a link kind, or null when there's no brand icon (plain web links). */
export function BrandIcon({ kind, className }: { readonly kind: LinkKind; readonly className?: string }) {
  const icon = ICONS[kind];
  if (!icon) return null;
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden focusable="false">
      {icon}
    </svg>
  );
}
