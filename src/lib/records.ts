import "server-only";
import { cleanString } from "@/lib/api";
import { formatTimestamp } from "@/lib/format";
import {
  CATEGORIES,
  SEVERITIES,
  type Category,
  type RecordDetails,
  type ReportValue,
  type Severity,
} from "@/lib/types";

export interface RecordInput {
  category: Category;
  title: string;
  details: RecordDetails;
}

/** Validates the fields shared by check-conflict and create. Returns an error string on failure. */
export function parseRecordInput(body: Record<string, unknown>): RecordInput | string {
  const category = body.category;
  if (typeof category !== "string" || !(CATEGORIES as readonly string[]).includes(category)) {
    return `category must be one of: ${CATEGORIES.join(", ")}.`;
  }
  const title = cleanString(body.title, 200);
  if (!title) return "title is required.";

  const details = body.details ?? {};
  if (typeof details !== "object" || Array.isArray(details)) return "details must be an object.";
  if (JSON.stringify(details).length > 20000) return "details is too large.";

  return { category: category as Category, title, details: details as RecordDetails };
}

export function parseSeverity(value: unknown): Severity {
  return typeof value === "string" && (SEVERITIES as readonly string[]).includes(value)
    ? (value as Severity)
    : "none";
}

/**
 * The text that is embedded for RAG.
 * Combines: [Timestamp] [Category] [Title] | Structured fields | Extracted report values (with abnormal flags) | Additional/Unstructured notes & extra_attributes.
 */
export function buildEmbeddingContent(record: {
  created_at: string;
  category: string;
  title: string;
  details: RecordDetails;
  ai_alert: string | null;
}): string {
  const parts: string[] = [
    `[${formatTimestamp(record.created_at)}] Category: ${record.category.toUpperCase()} | Title: ${record.title}`,
  ];

  const details = (record.details || {}) as RecordDetails;

  // 1. Structured fields:
  const structured = (details.structured as Record<string, unknown>) || details;
  const structuredEntries = Object.entries(structured).filter(
    ([k, v]) =>
      k !== "structured" &&
      k !== "unstructured_notes" &&
      k !== "extra_attributes" &&
      k !== "raw_input" &&
      k !== "report_values" &&
      k !== "file_url" &&
      k !== "capture_mode" &&
      v !== undefined &&
      v !== null &&
      v !== ""
  );
  if (structuredEntries.length > 0) {
    parts.push(`Structured: ${JSON.stringify(Object.fromEntries(structuredEntries))}`);
  }

  // 2. Extracted report values:
  const reportValues = Array.isArray(details.report_values)
    ? (details.report_values as ReportValue[])
    : [];
  if (reportValues.length > 0) {
    const formattedReport = reportValues
      .map(
        (rv) =>
          `${rv.test}: ${rv.value}${rv.unit ? ` ${rv.unit}` : ""}${
            rv.reference_range ? ` (Ref: ${rv.reference_range})` : ""
          }${rv.status === "abnormal" ? " [ABNORMAL]" : ""}`
      )
      .join(", ");
    parts.push(`Lab/Report Values: ${formattedReport}`);
  }

  // 3. Unstructured notes & extra attributes:
  if (
    details.unstructured_notes &&
    typeof details.unstructured_notes === "string" &&
    details.unstructured_notes.trim()
  ) {
    parts.push(`Notes & Observations: ${details.unstructured_notes.trim()}`);
  }
  if (details.extra_attributes && typeof details.extra_attributes === "object") {
    parts.push(`Extra Attributes: ${JSON.stringify(details.extra_attributes)}`);
  }
  if (details.raw_input && typeof details.raw_input === "string") {
    parts.push(`Raw Input: ${details.raw_input}`);
  }

  // 4. ML Extracted Entities & ViT Imaging Triage:
  if (Array.isArray(details.ml_entities) && details.ml_entities.length > 0) {
    const entityStr = details.ml_entities.map((e) => `${e.label}: ${e.word}`).join(", ");
    parts.push(`Biomedical Entities: ${entityStr}`);
  }
  if (details.ml_imaging_triage && typeof details.ml_imaging_triage === "object") {
    const triage = details.ml_imaging_triage;
    parts.push(
      `Chest X-Ray ViT Triage: ${triage.top_label || "Unknown"} (Confidence: ${
        triage.confidence || "N/A"
      }, High-Risk: ${triage.is_high_risk ? "YES" : "NO"})`
    );
  }

  // 5. AI Alert:
  parts.push(`AI Alert: ${record.ai_alert || "None"}`);

  return parts.join(" | ");
}

/**
 * Reduces a drug entry to a comparable key, so that "Inj. Pantoprazole 40mg IV"
 * and "pantoprazole 40 mg" are recognised as the same dose.
 */
export function normalizeDrugTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/\b(inj|injection|tab|tablet|cap|capsule|syp|syrup|iv|im|sc|po|oral|stat)\b\.?/g, " ")
    .replace(/[^a-z0-9]/g, "");
}
