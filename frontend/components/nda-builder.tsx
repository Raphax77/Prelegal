"use client";

import { useEffect, useRef, useState } from "react";
import { NdaChat } from "@/components/nda-chat";
import { NdaForm } from "@/components/nda-form";
import { NdaPreview } from "@/components/nda-preview";
import { ApiError, documentsApi } from "@/lib/api";
import {
  buildNdaDocument,
  EMPTY_NDA_VALUES,
  getCompletedFieldCount,
  NDA_FIELD_KEYS,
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
  const fieldEditor = useRef<HTMLDetailsElement>(null);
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

  function updateChatValues(
    nextValues: NdaFormValues,
    valuesAtRequest: NdaFormValues,
  ) {
    setValues((current) => {
      const merged = { ...current };
      for (const field of NDA_FIELD_KEYS) {
        if (current[field] === valuesAtRequest[field]) {
          merged[field] = nextValues[field];
        }
      }
      return merged;
    });
    setSaveMessage(null);
    setSaveError(null);
  }

  function focusFirstInvalidField() {
    fieldEditor.current?.setAttribute("open", "");
    window.requestAnimationFrame(() => {
      window.document.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
    });
  }

  function handlePrint() {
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
              Describe the relationship in your own words. The assistant will gather
              missing terms and update a draft for you to review.
            </p>
          </div>
          <p className="sample-stamp">
            <span className="sample-stamp-dot" aria-hidden="true" />
            Draft for legal review
          </p>
        </section>

        {loadError && <p className="inline-error no-print" role="alert">{loadError}</p>}
        <div className="workspace">
          <div className="workspace-controls">
            <NdaChat
              values={values}
              completedFieldCount={completedFieldCount}
              onValuesChange={updateChatValues}
            />

            <div className="document-actions no-print">
              <button
                className="save-button"
                type="button"
                disabled={isSaving}
                onClick={() => void handleSave()}
              >
                {isSaving ? "Saving…" : selectedDocumentId ? "Save changes" : "Save draft"}
              </button>
              <button className="print-button" type="button" onClick={handlePrint}>
                <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
                  <path d="M5.5 6V2.75h9V6M5.5 14H3.25V7.5h13.5V14H14.5M5.5 11.25h9v6h-9z" />
                  <path d="M13.5 9.75h1" />
                </svg>
                <span>Print / save as PDF</span>
              </button>
            </div>
            {saveError && <p className="inline-error no-print" role="alert">{saveError}</p>}
            {saveMessage && <p className="save-confirmation no-print" role="status">{saveMessage}</p>}
            <p className="print-hint no-print">
              Printing includes the NDA draft only. Choose “Save as PDF” in your browser.
            </p>
            <p className="save-hint no-print">
              Only your signed-in account can open saved drafts. Drafts are cleared when the server restarts.
            </p>

            <details className="field-editor no-print" ref={fieldEditor}>
              <summary>
                <span>Review and edit fields</span>
                <span className="field-count">{completedFieldCount} of 7 complete</span>
              </summary>
              <NdaForm
                values={values}
                errors={validation.errors}
                showErrors={showErrors}
                completedFieldCount={completedFieldCount}
                onChange={updateField}
              />
            </details>
          </div>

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
