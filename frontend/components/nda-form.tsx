import type { NdaFieldKey, NdaFormValues } from "@/lib/nda-document";

interface NdaFormProps {
  values: NdaFormValues;
  errors: Partial<Record<NdaFieldKey, string>>;
  showErrors: boolean;
  completedFieldCount: number;
  onChange: (field: NdaFieldKey, value: string) => void;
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
}: NdaFormProps) {
  const visibleErrors = showErrors ? errors : {};
  const hasErrors = showErrors && Object.keys(errors).length > 0;

  return (
    <section className="form-panel" aria-labelledby="form-heading">
      <div className="form-heading-row">
        <div>
          <p className="section-kicker">Field review</p>
          <h2 id="form-heading">Edit NDA details</h2>
        </div>
        <span className="field-count" aria-live="polite">
          {completedFieldCount} of 7 complete
        </span>
      </div>
      <p className="form-intro">
        Check the extracted terms and correct anything that needs changing.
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
    </section>
  );
}
