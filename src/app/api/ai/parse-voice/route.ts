import { NextResponse } from "next/server";
import { cleanString, readBody, route } from "@/lib/api";
import { formatTimestamp } from "@/lib/format";
import { generateJson } from "@/lib/gemini";
import type { Category } from "@/lib/types";

const SYSTEM_INSTRUCTION = `You are MediShield AI, an intelligent clinical assistant for hospitals in India.
Analyze the transcribed doctor or nurse voice note (which may be spoken in English, Hindi, or Hinglish) alongside the current timestamp.

Your task:
1. Auto-detect the best category from strictly: ["injection", "medicine", "blood_report", "ecg", "diet", "note"].
2. Extract a clinical title (e.g., "Inj. Pantoprazole 40mg IV", "Tab. Paracetamol 650mg", "CBC Blood Report", "Lunch - Dal Chawal", "Ward Observation").
3. Map standard fields for that category into a "structured" object:
   - injection: { "dosage": string, "route": string, "site": string, "notes": string }
   - medicine: { "dosage": string, "route": string, "frequency": string, "notes": string }
   - blood_report: { "results_text": string, "lab": string, "notes": string }
   - ecg: { "heart_rate": string, "rhythm": string, "findings": string }
   - diet: { "items": string, "intake": string, "notes": string }
   - note: { "observation": string, "shift": string, "action_taken": string }
4. Preserve ALL remaining, subtle, contextual, or uncertain details in "unstructured_notes" and "extra_attributes" (e.g., "Patient reported mild dizziness after meal", "Attendant asked for doctor"). NEVER drop any detail.

Respond with JSON only, strictly in this format:
{
  "category": "injection" | "medicine" | "blood_report" | "ecg" | "diet" | "note",
  "title": string,
  "structured": { [key: string]: string },
  "unstructured_notes": string,
  "extra_attributes": { [key: string]: string }
}`;

interface VoiceParseResult {
  category: Category;
  title: string;
  structured: Record<string, string>;
  unstructured_notes: string;
  extra_attributes: Record<string, string>;
}

export const POST = route(async (request) => {
  const body = await readBody(request);
  const transcript = cleanString(body.transcript, 4000);
  if (!transcript) {
    return NextResponse.json({ error: "transcript is required" }, { status: 400 });
  }

  const now = new Date();
  const prompt = `CURRENT TIMESTAMP: ${formatTimestamp(now)} (IST)

VOICE TRANSCRIPT:
"${transcript}"`;

  const parsed = await generateJson<VoiceParseResult>({
    system: SYSTEM_INSTRUCTION,
    prompt,
    temperature: 0.1,
  });

  return NextResponse.json({
    parsed,
    raw_input: transcript,
    timestamp: now.toISOString(),
  });
});
