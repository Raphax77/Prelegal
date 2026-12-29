"use client";

import { useEffect, useState, type FormEvent } from "react";
import { NdaForm } from "@/components/nda-form";
import { NdaPreview } from "@/components/nda-preview";
import { ApiError, documentsApi } from "@/lib/api";
import {
  buildNdaDocument,
  EMPTY_NDA_VALUES,
  getCompletedFieldCount,
  validateNdaValues,
  type NdaFieldKey,
  type NdaFormValues,
} from "@/lib/nda-document";

export function NdaBuilder() {
  const [values, setValues] = useState<NdaFormValues>({ ...EMPTY_NDA_VALUES });
  const [showErrors, setShowErrors] = useState(false);
  const [selectedDocumentId, setSelectedDocumentId] = useState<string | null>(null);
  const [isLoadingDocument, setIsLoadingDocument] = useState(false);
  const [routeReady, setRouteReady] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const validation = validateNdaValues(values);
  const ndaDocument = buildNdaDocument(values);
  const completedFieldCount = getCompletedFieldCount(values);

  useEffect(() => {
    const documentId = new URLSearchParams(window.location.search).get("document");
    if (!documentId) {
      setRouteReady(true);
      return;
    }

    let active = true;
    setIsLoadingDocument(true);
    setLoadError(null);
    documentsApi
      .get(documentId)
      .then((document) => {
        if (!active) return;
        setValues(document.values);
        setSelectedDocumentId(document.id);
        setSaveMessage("Saved draft loaded.");
      })
      .catch((error: unknown) => {
        if (!active) return;
        setLoadError(
          error instanceof ApiError ? error.message : "Could not load this saved draft.",
        );
      })
      .finally(() => {
        if (active) {
          setIsLoadingDocument(false);
          setRouteReady(true);
        }
      });

    return () => {
      active = false;
    };
  }, []);

  function updateField(field: NdaFieldKey, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
    setSaveMessage(null);
    setSaveError(null);
  }

  function focusFirstInvalidField() {
    window.requestAnimationFrame(() => {
      window.document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
    });
  }

  function handlePrint(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setShowErrors(true);
    if (!validation.isValid) {
      focusFirstInvalidField();
      return;
    }
    window.print();
  }

  async function handleSave() {
    setShowErrors(true);
    if (!validation.isValid) {
      focusFirstInvalidField();
      return;
    }

    setIsSaving(true);
    setSaveMessage(null);
    setSaveError(null);
    try {
      const savedDocument = selectedDocumentId
        ? await documentsApi.update(selectedDocumentId, values)
        : await documentsApi.create(values);
      setSelectedDocumentId(savedDocument.id);
      setSaveMessage("Draft saved to My drafts.");
    } catch (error) {
      setSaveError(
        error instanceof ApiError ? error.message : "Could not save this draft. Try again.",
      );
    } finally {
      setIsSaving(false);
    }
  }

  if (!routeReady || isLoadingDocument) {
    return (
      <main className="auth-loading" aria-live="polite" aria-busy="true">
        {isLoadingDocument ? "Loading saved draft…" : "Preparing your workspace…"}
      </main>
    );
  }

  return (
    <>
      <main id="top">
        <section className="hero no-print" aria-labelledby="page-title">
          <div className="hero-copy">
            <p className="hero-kicker">Mutual NDA workspace</p>
            <h1 id="page-title">Put both sides on the same page.</h1>
            <p className="hero-description">
              Add the key terms, review the draft beside your details, and save it to your workspace.
            </p>
          </div>
          <p className="sample-stamp">
            <span className="sample-stamp-dot" aria-hidden="true" />
            Draft for legal review
          </p>
        </section>

        {loadError && <p className="inline-error no-print" role="alert">{loadError}</p>}
        <div className="workspace">
          <NdaForm
            values={values}
            errors={validation.errors}
            showErrors={showErrors}
            completedFieldCount={completedFieldCount}
            onChange={updateField}
            onSubmit={handlePrint}
            onSave={() => void handleSave()}
            isSaving={isSaving}
            saveMessage={saveMessage}
            saveError={saveError}
            hasSavedDocument={Boolean(selectedDocumentId)}
          />

          <section className="preview-panel" aria-labelledby="preview-heading">
            <div className="preview-heading no-print">
              <div>
                <p className="section-kicker">The document</p>
                <h2 id="preview-heading">Live preview</h2>
              </div>
              <span className="preview-state">
                {validation.isValid ? "Ready to print" : "Draft in progress"}
              </span>
            </div>
            <NdaPreview document={ndaDocument} />
          </section>
        </div>
      </main>

      <footer className="page-footer no-print">
        <p>
          This is a draft, not legal advice. Have qualified legal counsel review and adapt it before signing or use.
        </p>
        <span>Saved drafts are cleared when the server restarts.</span>
      </footer>
    </>
  );
}
