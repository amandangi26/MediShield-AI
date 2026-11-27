import { NextResponse } from "next/server";
import { authorizePatient, jsonError } from "@/lib/access";
import { cleanString, readBody, route } from "@/lib/api";
import { embedText } from "@/lib/gemini";
import { buildEmbeddingContent, parseRecordInput, parseSeverity } from "@/lib/records";
import { createServiceClient } from "@/lib/supabase/server";
import type { ClinicalRecord } from "@/lib/types";

/** Dual write: structured row in clinical_records, then its embedding in patient_embeddings. */
export const POST = route(async (request) => {
  const body = await readBody(request);
  const auth = await authorizePatient(body.patient_id);
  if (!auth.ok) return auth.response;

  const input = parseRecordInput(body);
  if (typeof input === "string") return jsonError(input, 400);

  const aiAlert = cleanString(body.ai_alert, 1000) || null;
  let aiSeverity = parseSeverity(body.ai_severity);
  if (!aiAlert) aiSeverity = "none";
  else if (aiSeverity === "none") aiSeverity = "warning";

  const db = createServiceClient();

  // 1. Structured write.
  const { data: inserted, error: insertError } = await db
    .from("clinical_records")
    .insert({
      patient_id: auth.patient.id,
      hospital_id: auth.session.hospital.id,
      category: input.category,
      title: input.title,
      details: input.details,
      recorded_by: cleanString(body.recorded_by, 80) || "Ward Staff",
      ai_alert: aiAlert,
      ai_severity: aiSeverity,
    })
    .select("*")
    .single();
  if (insertError || !inserted) throw new Error(insertError?.message ?? "Could not save the record.");
  const record = inserted as unknown as ClinicalRecord;

  // 2. Vector write. The clinical record is already safe in SQL, so a failure here
  //    is reported to the caller rather than rolling the record back.
  let embedded = true;
  let warning: string | undefined;
  try {
    const content = buildEmbeddingContent(record);
    const embedding = await embedText(content, "RETRIEVAL_DOCUMENT");
    const { error: embedError } = await db.from("patient_embeddings").insert({
      patient_id: record.patient_id,
      record_id: record.id,
      category: record.category,
      content,
      embedding,
    });
    if (embedError) throw new Error(embedError.message);
  } catch (err) {
    embedded = false;
    warning =
      "Record saved, but it could not be indexed for the AI chatbot: " +
      (err instanceof Error ? err.message : "embedding failed");
    console.error("[records/create] embedding failed for record", record.id, err);
  }

  return NextResponse.json({ record, embedded, warning }, { status: 201 });
});
