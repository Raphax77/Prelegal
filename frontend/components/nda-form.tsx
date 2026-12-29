import type { FormEvent } from "react";
import type {
  NdaFieldKey,
  NdaFormValues,
} from "@/lib/nda-document";

interface NdaFormProps {
  values: NdaFormValues;
  errors: Partial<Record<NdaFieldKey, string>>;
  showErrors: boolean;
  completedFieldCount: number;
  onChange: (field: NdaFieldKey, value: string) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onSave: () => void;
  isSaving: boolean;
  saveMessage: string | null;
  saveError: string | null;
  hasSavedDocument: boolean;
}

interface TextFieldProps {
  name: NdaFieldKey;
  label: string;
  value: string;
  error?: string;
  hint?: string;
  type?: "text" | "date";
  maxLength?: number;
  onChange: (field: NdaFieldKey, value: string) => void;
}

function TextField({
  name,
  label,
  value,
  error,
  hint,
  type = "text",
  maxLength,
  onChange,
}: TextFieldProps) {
  const id = `nda-${name}`;
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  const describedBy = [hintId, errorId].filter(Boolean).join(" ") || undefined;

  return (
    <div className={`field${error ? " field--invalid" : ""}`}>
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        name={name}
        type={type}
        value={value}
        maxLength={maxLength}
        required
        aria-required="true"
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        onChange={(event) => onChange(name, event.currentTarget.value)}
      />
      {hint && <span className="field-hint" id={hintId}>{hint}</span>}
      {error && <span className="field-error" id={errorId}>{error}</span>}
    </div>
  );
}

export function NdaForm({
  values,
  errors,
  showErrors,
  completedFieldCount,
  onChange,
  onSubmit,
  onSave,
  isSaving,
  saveMessage,
  saveError,
  hasSavedDocument,
}: NdaFormProps) {
  const visibleErrors = showErrors ? errors : {};
  const hasErrors = showErrors && Object.keys(errors).length > 0;

  return (
    <form className="form-panel" noValidate onSubmit={onSubmit}>
      <div className="form-heading-row">
        <div>
          <p className="section-kicker">Your details</p>
          <h2 id="form-heading">Set the terms</h2>
        </div>
        <span className="field-count" aria-live="polite">
          {completedFieldCount} of 7 complete
        </span>
      </div>
      <p className="form-intro">
        These details shape the draft on the right. Save it to return to it later while this server is running.
      </p>

      {hasErrors && (
        <p className="validation-summary" role="alert">
          Complete the highlighted fields before saving or printing.
        </p>
      )}

      <div className="field-stack">
        <TextField
          name="partyOneName"
          label="Party A legal name"
          value={values.partyOneName}
          error={visibleErrors.partyOneName}
          hint="Use the full legal name of the person or organization."
          maxLength={200}
          onChange={onChange}
        />
        <TextField
          name="partyTwoName"
          label="Party B legal name"
          value={values.partyTwoName}
          error={visibleErrors.partyTwoName}
          hint="Use the full legal name of the person or organization."
          maxLength={200}
          onChange={onChange}
        />
        <TextField
          name="effectiveDate"
          label="Effective date"
          type="date"
          value={values.effectiveDate}
          error={visibleErrors.effectiveDate}
          onChange={onChange}
        />
        <div className={`field${visibleErrors.purpose ? " field--invalid" : ""}`}>
          <label htmlFor="nda-purpose">Purpose of disclosure</label>
          <textarea
            id="nda-purpose"
            name="purpose"
            rows={3}
            value={values.purpose}
            maxLength={4000}
            required
            aria-required="true"
            aria-invalid={Boolean(visibleErrors.purpose)}
            aria-describedby={visibleErrors.purpose ? "nda-purpose-error" : "nda-purpose-hint"}
            onChange={(event) => onChange("purpose", event.currentTarget.value)}
          />
          <span className="field-hint" id="nda-purpose-hint">
            Describe why the parties may share information. Keep it specific.
          </span>
          {visibleErrors.purpose && (
            <span className="field-error" id="nda-purpose-error">{visibleErrors.purpose}</span>
          )}
          <span className="character-count">{values.purpose.length} / 4,000</span>
        </div>
        <TextField
          name="governingLaw"
          label="Governing law"
          value={values.governingLaw}
          error={visibleErrors.governingLaw}
          hint="Enter the jurisdiction the parties have chosen."
          maxLength={200}
          onChange={onChange}
        />
        <TextField
          name="agreementTerm"
          label="Agreement term"
          value={values.agreementTerm}
          error={visibleErrors.agreementTerm}
          hint="For example, 2 years. This value is not legally checked."
          maxLength={120}
          onChange={onChange}
        />
        <TextField
          name="survivalPeriod"
          label="Confidentiality survival period"
          value={values.survivalPeriod}
          error={visibleErrors.survivalPeriod}
          hint="For example, 5 years after the agreement ends."
          maxLength={120}
          onChange={onChange}
        />
      </div>

      {saveError && <p className="inline-error" role="alert">{saveError}</p>}
      {saveMessage && <p className="save-confirmation" role="status">{saveMessage}</p>}
      <div className="document-actions no-print">
        <button className="save-button" type="button" disabled={isSaving} onClick={onSave}>
          {isSaving ? "Saving…" : hasSavedDocument ? "Save changes" : "Save draft"}
        </button>
        <button className="print-button" type="submit">
          <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
            <path d="M5.5 6V2.75h9V6M5.5 14H3.25V7.5h13.5V14H14.5M5.5 11.25h9v6h-9z" />
            <path d="M13.5 9.75h1" />
          </svg>
          <span>Print / save as PDF</span>
        </button>
      </div>
      <p className="print-hint no-print">
        Your browser’s print dialog will open. Choose “Save as PDF” to keep a local copy.
      </p>
      <p className="save-hint no-print">
        Only your signed-in account can open its saved drafts. All drafts are cleared on server restart.
      </p>
    </form>
  );
}
