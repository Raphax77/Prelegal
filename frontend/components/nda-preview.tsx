import type { NdaDocument } from "@/lib/nda-document";

interface NdaPreviewProps {
  document: NdaDocument;
}

export function NdaPreview({ document }: NdaPreviewProps) {
  return (
    <article className="document-paper" aria-label="Mutual NDA document preview">
      <header className="document-header">
        <p className="document-kicker">Prelegal / illustrative sample</p>
        <h1>{document.title}</h1>
        <p className="document-introduction">{document.introduction}</p>
      </header>

      {document.sections.map((section) => (
        <section className="document-section" key={section.heading}>
          <h2>{section.heading}</h2>
          {section.paragraphs.map((paragraph, index) => (
            <p key={`${section.heading}-${index}`}>{paragraph}</p>
          ))}
        </section>
      ))}

      <section className="signature-section" aria-labelledby="signature-heading">
        <h2 id="signature-heading">Signatures</h2>
        <p>
          The Parties indicate their agreement by signing below through their
          authorized representatives.
        </p>
        <div className="signature-grid">
          {[document.partyOneName, document.partyTwoName].map((party, index) => (
            <div className="signature-party" key={`${party}-${index}`}>
              <p className="signature-party-name">
                {index === 0 ? "Party A" : "Party B"}: {party}
              </p>
              <div className="signature-line" />
              <span>Signature</span>
              <div className="signature-line signature-line--short" />
              <span>Printed name and title</span>
              <div className="signature-line signature-line--short" />
              <span>Date</span>
            </div>
          ))}
        </div>
      </section>

      <footer className="document-disclaimer" aria-label="Draft and legal review notice">
        <p>
          <strong>Draft only — subject to legal review.</strong> {document.disclaimer}
        </p>
      </footer>
    </article>
  );
}
