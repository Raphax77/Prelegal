"use client";

import type { ReactNode } from "react";
import { useAuth } from "@/components/auth-provider";
import { AppShell } from "@/components/app-shell";

export function AuthGate({ children }: { children: ReactNode }) {
  const { user, loading, connectionError, refresh } = useAuth();

  if (loading) {
    return (
      <main className="auth-loading" aria-live="polite">
        Checking your workspace…
      </main>
    );
  }

  if (connectionError) {
    return (
      <main className="auth-loading">
        <p role="alert">{connectionError}</p>
        <button className="button-secondary" type="button" onClick={() => void refresh()}>
          Try again
        </button>
      </main>
    );
  }

  if (!user) {
    return (
      <main className="auth-loading">
        <h1>Sign in to your workspace</h1>
        <p>Your saved NDA drafts are available after you sign in.</p>
        <p className="auth-gate-links">
          <a href="/signin/">Sign in</a>
          <a href="/signup/">Create an account</a>
        </p>
      </main>
    );
  }

  return <AppShell>{children}</AppShell>;
}
