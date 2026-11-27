import { NextResponse } from "next/server";
import { authorizePatient, authorizeReferral, isUuid, jsonError } from "@/lib/access";
import { cleanString, readBody, route } from "@/lib/api";
import { formatTimestamp } from "@/lib/format";
import { embedText, generateText } from "@/lib/gemini";
import { createServiceClient } from "@/lib/supabase/server";
import type { ChatSource, Patient } from "@/lib/types";

const NOT_RECORDED = "Not recorded in patient file.";
const MATCH_COUNT = 6;

const SYSTEM_INSTRUCTION = `You are MediShield AI Clinical Assistant. Answer the doctor's question ONLY using the provided patient records. Always cite the exact record title and timestamp in brackets (e.g., [Inj. Pantoprazole 40mg - 2026-11-27 14:15]). Never guess or extrapolate. If the requested information is not in the records, respond: '${NOT_RECORDED}'

Additional rules:
- The PATIENT header (name, age, gender, allergies) may be used for questions about those facts.
- Each record line starts with its timestamp in [YYYY-MM-DD HH:MM] (IST) followed by Category, Title, Details and AI Alert. Copy titles and timestamps exactly when citing.
- If a question has several parts, answer the parts that are in the records and say '${NOT_RECORDED}' for each part that is not.
- You may point out values or AI alerts that the records themselves show as abnormal, but do not diagnose or recommend treatment beyond what is recorded.
- Be concise: short sentences or a brief list. No preamble.`;

/** Patient-scoped RAG: embed question -> match_patient_records RPC -> grounded Gemini answer. */
export const POST = route(async (request) => {
  const body = await readBody(request);
  const message = cleanString(body.message, 1000);
  if (!message) return jsonError("message is required.", 400);

  // Authorise: hospital session, OR a valid referral token plus matching Aadhaar.
  let patient: Patient;
  if (body.referral_token !== undefined && body.referral_token !== null) {
    const referral = await authorizeReferral(body.referral_token, body.aadhaar_number);
    if (!referral.ok) return referral.response;
    if (isUuid(body.patient_id) && body.patient_id !== referral.patient.id) {
      return jsonError("This referral does not cover the requested patient.", 403);
    }
    patient = referral.patient;
  } else {
    const auth = await authorizePatient(body.patient_id);
    if (!auth.ok) return auth.response;
    patient = auth.patient;
  }

  // Retrieval is isolated to this one patient inside the SQL function itself.
  const queryEmbedding = await embedText(message, "RETRIEVAL_QUERY");
  const { data, error } = await createServiceClient().rpc("match_patient_records", {
    query_embedding: queryEmbedding,
    target_patient_id: patient.id,
    match_count: MATCH_COUNT,
  });
  if (error) throw new Error(`Vector search failed: ${error.message}`);
  const sources = ((data ?? []) as unknown as ChatSource[]).map((s) => ({
    record_id: s.record_id,
    category: s.category,
    content: s.content,
    similarity: Number(s.similarity),
  }));

  const recordsBlock = sources.length
    ? sources.map((s, i) => `${i + 1}. ${s.content}`).join("\n")
    : "(no records found for this patient)";

  const prompt = `CURRENT TIME: ${formatTimestamp(new Date())} (IST)

PATIENT: ${patient.full_name} | Age: ${patient.age ?? "not recorded"} | Gender: ${patient.gender ?? "not recorded"} | Allergies: ${patient.allergies || "None recorded"} | UHID: ${patient.uhid}

PATIENT RECORDS (most relevant to the question):
${recordsBlock}

DOCTOR'S QUESTION: ${message}`;

  const reply = (await generateText({ system: SYSTEM_INSTRUCTION, prompt, temperature: 0 })).trim();

  return NextResponse.json({ reply: reply || NOT_RECORDED, sources });
});
