"use client";

import { useState, type FormEvent } from "react";
import { NdaForm } from "@/components/nda-form";
import { NdaPreview } from "@/components/nda-preview";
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
  const validation = validateNdaValues(values);
  const ndaDocument = buildNdaDocument(values);
  const completedFieldCount = getCompletedFieldCount(values);

  function updateField(field: NdaFieldKey, value: string) {
    setValues((current) => ({ ...current, [field]: value }));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setShowErrors(true);

    if (!validation.isValid) {
      window.requestAnimationFrame(() => {
        window.document
          .querySelector<HTMLElement>('[aria-invalid="true"]')
          ?.focus();
      });
      return;
    }

    window.print();
  }

  return (
    <div className="page-shell">
      <header className="topbar no-print">
        <a className="brand-lockup" href="#top" aria-label="Prelegal home">
          <span className="brand-mark" aria-hidden="true">
            P
          </span>
          <span className="brand-name">Prelegal</span>
        </a>
        <p className="privacy-indicator">
          <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
            <path d="M10 2.5 16 5v4.4c0 3.6-2.4 6.6-6 8.1-3.6-1.5-6-4.5-6-8.1V5z" />
            <path d="m7.5 9.8 1.7 1.7 3.5-3.7" />
          </svg>
          Your entries stay in this tab
        </p>
      </header>

      <main id="top">
        <section className="hero no-print" aria-labelledby="page-title">
          <div className="hero-copy">
            <p className="hero-kicker">Mutual NDA builder</p>
            <h1 id="page-title">Put both sides on the same page.</h1>
            <p className="hero-description">
              Enter the basics, review an illustrative draft, then save a PDF. This
              app keeps entries in page memory; it does not send them to a server or
              save them in browser storage.
            </p>
          </div>
          <p className="sample-stamp">
            <span className="sample-stamp-dot" aria-hidden="true" />
            Sample document — not legal advice
          </p>
        </section>

        <div className="workspace">
          <NdaForm
            values={values}
            errors={validation.errors}
            showErrors={showErrors}
            completedFieldCount={completedFieldCount}
            onChange={updateField}
            onSubmit={handleSubmit}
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
          Prelegal provides an illustrative starting point only. Ask qualified
          legal counsel to review and adapt any agreement before use.
        </p>
        <span>Nothing entered here is uploaded or saved by this app.</span>
      </footer>
    </div>
  );
}
