"use client";

import { useEffect, useState } from "react";
import { ApiError, documentsApi, type SavedDocumentSummary } from "@/lib/api";

function formatDate(value: string): string {
  return new Date(value).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function DocumentHistory() {
  const [documents, setDocuments] = useState<SavedDocumentSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  async function loadDocuments() {
    setLoading(true);
    setError(null);
    try {
      setDocuments(await documentsApi.list());
    } catch (caught) {
      setError(
        caught instanceof ApiError ? caught.message : "Could not load saved drafts.",
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadDocuments();
  }, []);

  async function deleteDocument(document: SavedDocumentSummary) {
    if (!window.confirm(`Delete the draft for ${document.title}?`)) return;
    setDeletingId(document.id);
    setError(null);
    try {
      await documentsApi.remove(document.id);
      setDocuments((current) => current.filter((item) => item.id !== document.id));
    } catch (caught) {
      setError(
        caught instanceof ApiError ? caught.message : "Could not delete this draft.",
      );
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <main className="documents-page">
      <header className="documents-heading">
        <div>
          <p className="hero-kicker">Your workspace</p>
          <h1>My drafts</h1>
          <p>Open a saved NDA to continue editing or print a copy.</p>
        </div>
        <a className="new-document-link" href="/">Start a new NDA</a>
      </header>

      <section className="history-list" aria-labelledby="history-title">
        <h2 id="history-title">Saved NDA drafts</h2>
        {loading && <p className="draft-loading" aria-live="polite">Loading saved drafts…</p>}
        {error && <p className="inline-error" role="alert">{error}</p>}
        {!loading && !error && documents.length === 0 && (
          <div className="history-empty">
            <h3>No saved drafts yet</h3>
            <p>When you save an NDA, it will appear here for this account.</p>
            <a href="/">Create your first draft</a>
          </div>
        )}
        {!loading && documents.length > 0 && (
          <ul className="document-list">
            {documents.map((document) => (
              <li className="document-row" key={document.id}>
                <div className="document-row-copy">
                  <h3>{document.title}</h3>
                  <p>Created {formatDate(document.createdAt)}</p>
                  {document.updatedAt !== document.createdAt && (
                    <p>Updated {formatDate(document.updatedAt)}</p>
                  )}
                </div>
                <div className="document-row-actions">
                  <a
                    className="history-open"
                    href={`/?document=${encodeURIComponent(document.id)}`}
                  >
                    Open draft
                  </a>
                  <button
                    className="delete-button"
                    type="button"
                    disabled={deletingId === document.id}
                    onClick={() => void deleteDocument(document)}
                  >
                    {deletingId === document.id ? "Deleting…" : "Delete"}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
      <p className="documents-note">
        Drafts are private to your signed-in account and are cleared when the server restarts.
      </p>
    </main>
  );
}
