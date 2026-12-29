"use client";

import { useState, type FormEvent } from "react";
import { ApiError } from "@/lib/api";
import { useAuth } from "@/components/auth-provider";

type AuthMode = "signin" | "signup";

export function AuthScreen({ mode }: { mode: AuthMode }) {
  const { user, loading, signIn, signUp } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const isSignup = mode === "signup";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      if (isSignup) {
        await signUp(email, password);
      } else {
        await signIn(email, password);
      }
      window.location.assign("/");
    } catch (caught) {
      setError(
        caught instanceof ApiError
          ? caught.message
          : "The workspace is not responding. Try again in a moment.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="page-shell auth-page">
      <div className="auth-layout">
        <section className="auth-intro" aria-labelledby="auth-heading">
          <a className="brand-lockup auth-brand" href="/" aria-label="Prelegal home">
            <span className="brand-mark" aria-hidden="true">P</span>
            <span className="brand-name">Prelegal</span>
          </a>
          <h1 id="auth-heading">
            {isSignup ? "A clearer place to draft." : "Return to your drafts."}
          </h1>
          <p>
            Build a mutual NDA, review the language beside your details, and keep your drafts together while this workspace is running.
          </p>
          <p className="auth-storage-notice">
            This temporary workspace clears accounts and saved drafts whenever the server restarts.
          </p>
        </section>

        <section className="auth-form-panel" aria-labelledby="form-title">
          <p className="section-kicker">Your workspace</p>
          <h2 id="form-title">{isSignup ? "Create an account" : "Sign in"}</h2>
          {user ? (
            <div className="already-signed-in">
              <p>You are signed in as {user.email}.</p>
              <a className="auth-submit" href="/">Continue to your NDA drafts</a>
            </div>
          ) : loading ? (
            <p className="auth-loading-message" aria-live="polite">
              Checking your current session…
            </p>
          ) : (
            <form className="auth-form" onSubmit={handleSubmit}>
              <label className="auth-field">
                <span>Email address</span>
                <input
                  type="email"
                  name="email"
                  autoComplete="email"
                  required
                  maxLength={254}
                  value={email}
                  onChange={(event) => setEmail(event.currentTarget.value)}
                />
              </label>
              <label className="auth-field">
                <span>Password</span>
                <input
                  type="password"
                  name="password"
                  autoComplete={isSignup ? "new-password" : "current-password"}
                  required
                  minLength={8}
                  maxLength={72}
                  value={password}
                  onChange={(event) => setPassword(event.currentTarget.value)}
                />
              </label>
              {isSignup && (
                <p className="auth-hint">
                  Use at least 8 characters. Passwords are limited to 72 UTF-8 bytes.
                </p>
              )}
              {error && <p className="inline-error" role="alert">{error}</p>}
              <button className="auth-submit" type="submit" disabled={submitting}>
                {submitting
                  ? isSignup ? "Creating account…" : "Signing in…"
                  : isSignup ? "Create account" : "Sign in"}
              </button>
            </form>
          )}
          <p className="auth-switch">
            {isSignup ? "Already have an account?" : "New to Prelegal?"}{" "}
            <a href={isSignup ? "/signin/" : "/signup/"}>
              {isSignup ? "Sign in" : "Create an account"}
            </a>
          </p>
        </section>
      </div>
    </main>
  );
}
