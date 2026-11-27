import { NextResponse } from "next/server";
import { authorizePatient, jsonError } from "@/lib/access";
import { readBody, route } from "@/lib/api";
import { formatTimestamp, timeAgo } from "@/lib/format";
import { generateJson } from "@/lib/gemini";
import { normalizeDrugTitle, parseRecordInput, parseSeverity, type RecordInput } from "@/lib/records";
import { createServiceClient } from "@/lib/supabase/server";
import type { ClinicalRecord, ConflictResult } from "@/lib/types";

const DAY_MS = 24 * 60 * 60 * 1000;
const DUPLICATE_WINDOW_MS = 12 * 60 * 60 * 1000;

const SYSTEM_INSTRUCTION = `You are MediShield AI, a bedside medication-safety checker for hospital ward staff in India.
Analyze the PROPOSED NEW ENTRY against the patient's allergies and their clinical records from the last 24 hours.

Flag a conflict when any of these apply:
(a) Duplicate dose: the same injection or medicine (same drug, even if written differently) was already administered within the last 12 hours.
(b) Interaction: a clinically significant drug-drug or drug-food interaction with something in the history, or the drug conflicts with a recorded allergy.
(c) Critical values: the new entry is a blood report or ECG containing critically abnormal values.

Rules:
- Base your answer only on the data provided. Do not invent history.
- Routine, safe entries (meals, notes, a first dose, normal reports) are NOT conflicts.
- severity: "critical" for duplicate doses, allergy conflicts, dangerous interactions and critical lab/ECG values; "warning" for moderate concerns; "none" when there is no conflict.
- alert_message: one or two short sentences a nurse can act on, naming the drug or value and the time of the earlier record where relevant. For a duplicate dose, start with "DUPLICATE DOSE BLOCKED:".
- suggestion: one short, practical next step.

Respond with JSON only, exactly in this shape:
{"is_conflict": boolean, "severity": "none" | "warning" | "critical", "alert_message": string, "suggestion": string}`;

type RecentRecord = Pick<
  ClinicalRecord,
  "id" | "category" | "title" | "details" | "recorded_by" | "ai_alert" | "created_at"
>;

/** Deterministic duplicate-dose guard. Runs even if Gemini is unreachable. */
function findDuplicateDose(input: RecordInput, recent: RecentRecord[], now: Date): RecentRecord | null {
  if (input.category !== "injection" && input.category !== "medicine") return null;
  const key = normalizeDrugTitle(input.title);
  if (!key) return null;
  return (
    recent.find(
      (r) =>
        (r.category === "injection" || r.category === "medicine") &&
        now.getTime() - new Date(r.created_at).getTime() <= DUPLICATE_WINDOW_MS &&
        normalizeDrugTitle(r.title) === key
    ) ?? null
  );
}

function buildPrompt(input: RecordInput, allergies: string | null, recent: RecentRecord[], now: Date): string {
  const history = recent.length
    ? recent
        .map(
          (r) =>
            `- [${formatTimestamp(r.created_at)} | ${timeAgo(r.created_at, now)}] ${r.category.toUpperCase()}: ${r.title} | details: ${JSON.stringify(r.details)}`
        )
        .join("\n")
    : "(no records in the last 24 hours)";

  return `CURRENT TIME: ${formatTimestamp(now)} (IST)

PATIENT ALLERGIES: ${allergies || "None recorded"}

RECORDS FROM THE LAST 24 HOURS (newest first):
${history}

PROPOSED NEW ENTRY:
category: ${input.category}
title: ${input.title}
details: ${JSON.stringify(input.details)}`;
}

export const POST = route(async (request) => {
  const body = await readBody(request);
  const auth = await authorizePatient(body.patient_id);
  if (!auth.ok) return auth.response;

  const input = parseRecordInput(body);
  if (typeof input === "string") return jsonError(input, 400);

  const now = new Date();
  const { data, error } = await createServiceClient()
    .from("clinical_records")
    .select("id, category, title, details, recorded_by, ai_alert, created_at")
    .eq("patient_id", auth.patient.id)
    .gte("created_at", new Date(now.getTime() - DAY_MS).toISOString())
    .order("created_at", { ascending: false })
    .limit(100);
  if (error) throw new Error(error.message);
  const recent = (data ?? []) as unknown as RecentRecord[];

  const duplicate = findDuplicateDose(input, recent, now);

  let ai: Omit<ConflictResult, "ai_available"> | null = null;
  try {
    const raw = await generateJson<Record<string, unknown>>({
      system: SYSTEM_INSTRUCTION,
      prompt: buildPrompt(input, auth.patient.allergies, recent, now),
      temperature: 0,
    });
    const isConflict = raw.is_conflict === true;
    const severity = parseSeverity(raw.severity);
    ai = {
      is_conflict: isConflict,
      severity: isConflict ? (severity === "none" ? "warning" : severity) : "none",
      alert_message: typeof raw.alert_message === "string" ? raw.alert_message.trim() : "",
      suggestion: typeof raw.suggestion === "string" ? raw.suggestion.trim() : "",
    };
  } catch (err) {
    console.error("[check-conflict] Gemini check failed:", err);
  }

  let result: ConflictResult;
  if (duplicate) {
    // The rule-based hit always wins, with exact names and times from the database.
    result = {
      is_conflict: true,
      severity: "critical",
      alert_message:
        `DUPLICATE DOSE BLOCKED: ${duplicate.title} was already administered ${timeAgo(duplicate.created_at, now)} ` +
        `(${formatTimestamp(duplicate.created_at)}) by ${duplicate.recorded_by || "ward staff"}.`,
      suggestion:
        (ai?.is_conflict && ai.suggestion) ||
        "Do not administer. Confirm the dosing schedule with the treating doctor before giving another dose.",
      ai_available: ai !== null,
    };
  } else if (ai) {
    result = {
      ...ai,
      alert_message:
        ai.is_conflict && !ai.alert_message ? "Potential safety conflict detected with recent records." : ai.alert_message,
      ai_available: true,
    };
  } else {
    result = {
      is_conflict: false,
      severity: "none",
      alert_message: "",
      suggestion: "",
      ai_available: false,
    };
  }

  return NextResponse.json(result);
});
