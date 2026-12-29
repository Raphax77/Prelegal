"use client";

import { useState, type ReactNode } from "react";
import { useAuth } from "@/components/auth-provider";

export function AppShell({ children }: { children: ReactNode }) {
  const { user, signOut } = useAuth();
  const [signOutError, setSignOutError] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    setSigningOut(true);
    setSignOutError(null);
    try {
      await signOut();
      window.location.assign("/signin/");
    } catch {
      setSignOutError("Sign out could not reach the server. Try again.");
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <div className="page-shell app-shell">
      <header className="topbar no-print">
        <a className="brand-lockup" href="/" aria-label="Prelegal workspace">
          <span className="brand-mark" aria-hidden="true">P</span>
          <span className="brand-name">Prelegal</span>
        </a>
        <nav className="app-nav" aria-label="Workspace">
          <a href="/">New NDA</a>
          <a href="/documents/">My drafts</a>
        </nav>
        <div className="account-controls">
          <span className="account-email">{user?.email}</span>
          <button
            className="signout-button"
            type="button"
            disabled={signingOut}
            onClick={() => void handleSignOut()}
          >
            {signingOut ? "Signing out…" : "Sign out"}
          </button>
        </div>
      </header>
      {signOutError && <p className="inline-error no-print" role="alert">{signOutError}</p>}
      <aside className="runtime-notice no-print" role="note">
        <strong>Temporary workspace.</strong> Accounts and saved drafts are cleared when the server restarts.
      </aside>
      {children}
    </div>
  );
}
