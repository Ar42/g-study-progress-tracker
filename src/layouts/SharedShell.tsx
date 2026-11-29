import { useEffect } from "react";
import { Link, Outlet, useNavigate } from "react-router-dom";
import { ArrowLeft, LogOut, Users } from "lucide-react";
import { Button, IconButton } from "../components/ui";
import { currentRole, logout } from "../features/auth/session";
import { useGetNotesQuery } from "../services/studyApi";
import { SyncIndicator } from "./SyncIndicator";
import { ThemeToggle } from "./ThemeToggle";

/**
 * Layout for the Shared Drive. It loads ONLY the "Shared Drive" tab — none of
 * the owner's data is requested here (and the server refuses it for a shared
 * session anyway). A different accent colour (data-zone="shared") makes it
 * obvious which space you're in.
 */
export function SharedShell() {
  const navigate = useNavigate();
  const isOwner = currentRole() === "owner";
  const { isFetching, refetch } = useGetNotesQuery("SHARED_NOTES");

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute("data-zone", "shared");
    return () => root.removeAttribute("data-zone");
  }, []);

  const signOut = () => {
    logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className="min-h-dvh">
      <header className="sticky top-0 z-30 border-b border-border bg-bg/80 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between gap-3 px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-fg [&_svg]:size-5">
              <Users />
            </span>
            <span className="min-w-0 leading-tight">
              <span className="block text-[15px] font-semibold tracking-tight text-fg">Shared Drive</span>
              <span className="block truncate text-[11px] text-fg-subtle">Study resources, shared</span>
            </span>
          </div>
          <div className="flex items-center gap-1">
            <SyncIndicator fetching={isFetching} onSync={() => void refetch()} />
            <ThemeToggle />
            {isOwner ? (
              <Button variant="secondary" size="sm" icon={<ArrowLeft className="size-3.5" />} onClick={() => navigate("/")}>
                <span className="hidden sm:inline">My tracker</span>
              </Button>
            ) : (
              <IconButton label="Sign out" icon={<LogOut />} onClick={signOut} />
            )}
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
        <Outlet />
        {isOwner && (
          <p className="mt-8 text-center text-xs text-fg-subtle">
            You're in the shared space. Everything here is visible to your study partner. <Link to="/" className="font-semibold text-primary hover:underline">Back to your tracker</Link>
          </p>
        )}
      </main>
    </div>
  );
}
