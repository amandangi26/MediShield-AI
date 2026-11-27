import { NextResponse } from "next/server";
import { cleanString, readBody, route } from "@/lib/api";
import { generateMultimodalJson } from "@/lib/gemini";

const SYSTEM_INSTRUCTION = `You are MediShield AI, a hospital medication scanner.
Analyze the photo of a medicine strip, box, tablet blister pack, or injection vial.

Your task:
1. Determine whether it is an "injection" or "medicine".
2. Extract:
   - title: drug name + strength (e.g., "Inj. Pantoprazole 40mg IV" or "Tab. Paracetamol 650mg")
   - dosage: standard unit dosage (e.g., "40 mg", "1 tablet", "500 mg")
   - route: for injection ("IV", "IM", "SC") or medicine ("Oral", "Sublingual", "Topical", "Inhaled")
   - notes: key administration guidance or warnings
   - unstructured_notes: manufacturer, expiry date, batch number, composition, or storage instructions visible on label
   - extra_attributes: any other visible metadata (e.g., {"batch": "...", "expiry": "..."})

Respond with JSON only, strictly in this format:
{
  "category": "injection" | "medicine",
  "title": string,
  "dosage": string,
  "route": string,
  "notes": string,
  "unstructured_notes": string,
  "extra_attributes": { [key: string]: string }
}`;

interface MedicineParseResult {
  category: "injection" | "medicine";
  title: string;
  dosage: string;
  route: string;
  notes: string;
  unstructured_notes: string;
  extra_attributes: Record<string, string>;
}

export const POST = route(async (request) => {
  const body = await readBody(request);
  const imageBase64 = cleanString(body.image_base64, 5000000);
  const mimeType = cleanString(body.mime_type, 100) || "image/jpeg";

  if (!imageBase64) {
    return NextResponse.json({ error: "image_base64 is required" }, { status: 400 });
  }

  const prompt = `Analyze this medicine/vial packaging and extract the drug details according to the instructions.`;

  const parsed = await generateMultimodalJson<MedicineParseResult>({
    system: SYSTEM_INSTRUCTION,
    prompt,
    inlineData: {
      mimeType,
      data: imageBase64,
    },
    temperature: 0.1,
  });

  return NextResponse.json({
    parsed,
    timestamp: new Date().toISOString(),
  });
});
