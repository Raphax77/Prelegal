export interface NdaFormValues {
  partyOneName: string;
  partyTwoName: string;
  effectiveDate: string;
  purpose: string;
  governingLaw: string;
  agreementTerm: string;
  survivalPeriod: string;
}

export type NdaFieldKey = keyof NdaFormValues;

export const EMPTY_NDA_VALUES: NdaFormValues = {
  partyOneName: "",
  partyTwoName: "",
  effectiveDate: "",
  purpose: "",
  governingLaw: "",
  agreementTerm: "",
  survivalPeriod: "",
};

export interface NdaSection {
  heading: string;
  paragraphs: string[];
}

export interface NdaDocument {
  title: string;
  introduction: string;
  sections: NdaSection[];
  partyOneName: string;
  partyTwoName: string;
  disclaimer: string;
}

export interface NdaValidationResult {
  errors: Partial<Record<NdaFieldKey, string>>;
  isValid: boolean;
}

export const NDA_FIELD_KEYS: readonly NdaFieldKey[] = [
  "partyOneName",
  "partyTwoName",
  "effectiveDate",
  "purpose",
  "governingLaw",
  "agreementTerm",
  "survivalPeriod",
];

const DISCLAIMER =
  "Illustrative sample only. This document is not legal advice and may not suit your circumstances or jurisdiction. Have qualified legal counsel review and adapt it before signing or use.";

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function hasValue(value: string): boolean {
  return value.trim().length > 0;
}

export function isValidIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === value;
}

function formatDate(value: string): string {
  if (!isValidIsoDate(value)) {
    return "[Effective date]";
  }

  const [year, month, day] = value.split("-").map(Number);
  return `${MONTHS[month - 1]} ${day}, ${year}`;
}

function valueOrPrompt(value: string, prompt: string): string {
  return hasValue(value) ? value : `[${prompt}]`;
}

export function validateNdaValues(values: NdaFormValues): NdaValidationResult {
  const errors: Partial<Record<NdaFieldKey, string>> = {};

  for (const key of NDA_FIELD_KEYS) {
    if (!hasValue(values[key])) {
      errors[key] = "This field is required.";
    }
  }

  if (hasValue(values.effectiveDate) && !isValidIsoDate(values.effectiveDate)) {
    errors.effectiveDate = "Enter a valid calendar date.";
  }

  return { errors, isValid: Object.keys(errors).length === 0 };
}

export function getCompletedFieldCount(values: NdaFormValues): number {
  return NDA_FIELD_KEYS.filter((key) => {
    if (!hasValue(values[key])) {
      return false;
    }

    return key !== "effectiveDate" || isValidIsoDate(values.effectiveDate);
  }).length;
}

export function buildNdaDocument(values: NdaFormValues): NdaDocument {
  const partyOneName = valueOrPrompt(values.partyOneName, "Party A legal name");
  const partyTwoName = valueOrPrompt(values.partyTwoName, "Party B legal name");
  const effectiveDate = formatDate(values.effectiveDate);
  const purpose = valueOrPrompt(values.purpose, "Purpose of disclosure");
  const agreementTerm = valueOrPrompt(values.agreementTerm, "Agreement term");
  const survivalPeriod = valueOrPrompt(
    values.survivalPeriod,
    "Confidentiality survival period",
  );
  const governingLaw = valueOrPrompt(values.governingLaw, "Governing law");

  return {
    title: "Mutual Non-Disclosure Agreement",
    introduction: `This Mutual Non-Disclosure Agreement (the “Agreement”) is entered into as of ${effectiveDate} (the “Effective Date”) by and between ${partyOneName} and ${partyTwoName} (each a “Party” and together, the “Parties”).`,
    partyOneName,
    partyTwoName,
    disclaimer: DISCLAIMER,
    sections: [
      {
        heading: "1. Purpose",
        paragraphs: [
          `The Parties may share Confidential Information only to evaluate or pursue the following purpose: ${purpose} (the “Purpose”).`,
        ],
      },
      {
        heading: "2. Confidential information",
        paragraphs: [
          "“Confidential Information” means non-public information that one Party or its representatives discloses to the other Party in connection with the Purpose, whether disclosed orally, visually, electronically, or in writing, and whether or not marked confidential, when its nature or the circumstances of disclosure would reasonably indicate that it should be kept confidential. It includes notes or materials derived from that information.",
        ],
      },
      {
        heading: "3. Mutual duties",
        paragraphs: [
          "Each Party may receive Confidential Information and is responsible for protecting it when acting as the Receiving Party. The Receiving Party will use the information only for the Purpose, protect it with at least reasonable care, and disclose it only to its employees and professional advisers who need to know it for the Purpose and are bound by confidentiality duties. The Receiving Party is responsible for its representatives’ handling of the information.",
        ],
      },
      {
        heading: "4. Information not covered",
        paragraphs: [
          "These duties do not apply to information the Receiving Party can show was publicly available without a breach of this Agreement, was lawfully known to it without a confidentiality duty before disclosure, was independently developed without using the Confidential Information, or was lawfully received from another source without a duty to keep it confidential.",
        ],
      },
      {
        heading: "5. Required disclosure",
        paragraphs: [
          "If the Receiving Party is legally required to disclose Confidential Information, it may disclose only what is required. Where legally permitted, it will give the Disclosing Party prompt notice and reasonably cooperate with a request for protective treatment.",
        ],
      },
      {
        heading: "6. Return or destruction",
        paragraphs: [
          "Upon the Disclosing Party’s written request, the Receiving Party will return or destroy the Disclosing Party’s Confidential Information, except for copies it must retain by law or that remain in routine, inaccessible backup systems. Any retained information remains subject to this Agreement.",
        ],
      },
      {
        heading: "7. No license or commitment",
        paragraphs: [
          "Each Party keeps ownership of its own Confidential Information. This Agreement grants no intellectual-property license and does not require either Party to disclose information or enter into another transaction.",
        ],
      },
      {
        heading: "8. Term and confidentiality period",
        paragraphs: [
          `This Agreement begins on the Effective Date and remains in effect for ${agreementTerm}, unless the Parties end it earlier in writing. The confidentiality duties for information disclosed during the Agreement continue for ${survivalPeriod} after it ends.`,
        ],
      },
      {
        heading: "9. Governing law",
        paragraphs: [
          `This illustrative Agreement is governed by the laws of ${governingLaw}, without regard to its conflict-of-law rules.`,
        ],
      },
    ],
  };
}
