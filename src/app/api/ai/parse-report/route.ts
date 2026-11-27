import { NextResponse } from "next/server";
import { authorizePatient } from "@/lib/access";
import { cleanString, route } from "@/lib/api";
import { generateMultimodalJson } from "@/lib/gemini";
import { createServiceClient } from "@/lib/supabase/server";
import type { ReportValue } from "@/lib/types";

const SYSTEM_INSTRUCTION = `You are MediShield AI Diagnostic Report Parser.
Analyze the clinical laboratory, blood test, ECG, or diagnostic report (image or digital PDF).

Your task:
1. Identify the report_type: "blood_report" | "ecg" | "imaging" | "other".
2. Extract the overall report title (e.g., "Complete Blood Count (CBC)", "12-Lead ECG Report", "Lipid Profile", "Renal Function Test").
3. Provide a concise 2-3 line clinical summary of key findings.
4. Extract all quantitative/qualitative lab or diagnostic test values into a structured table:
   - test: test name (e.g., "Hemoglobin", "Platelet Count", "WBC", "Serum Creatinine", "Heart Rate")
   - value: measured value (e.g., "9.8", "95000", "11200", "1.2", "88")
   - unit: measurement unit (e.g., "g/dL", "/cumm", "mg/dL", "bpm")
   - reference_range: normal reference range from the report (e.g., "13.0 - 17.0", "150000 - 450000")
   - status: "normal" or "abnormal" (flag as "abnormal" if the value is out of reference range, elevated, or low)
5. Preserve any doctor remarks, clinical impressions, specimen notes, or text outside the table in "unstructured_notes".

Respond with JSON only, strictly in this format:
{
  "report_type": "blood_report" | "ecg" | "imaging" | "other",
  "title": string,
  "summary": string,
  "extracted_values": [
    {
      "test": string,
      "value": string,
      "unit": string,
      "reference_range": string,
      "status": "normal" | "abnormal"
    }
  ],
  "unstructured_notes": string
}`;

interface ReportParseResult {
  report_type: "blood_report" | "ecg" | "imaging" | "other";
  title: string;
  summary: string;
  extracted_values: ReportValue[];
  unstructured_notes: string;
}

export const POST = route(async (request) => {
  const formData = await request.formData();
  const file = formData.get("file") as File | null;
  const patientId = formData.get("patient_id") as string | null;
  const userReportType = cleanString(formData.get("report_type"), 50);

  if (!file) {
    return NextResponse.json({ error: "No file was uploaded." }, { status: 400 });
  }

  // Authorize access to patient
  const auth = await authorizePatient(patientId);
  if (!auth.ok) return auth.response;

  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);
  const base64Data = buffer.toString("base64");
  const mimeType = file.type || (file.name.endsWith(".pdf") ? "application/pdf" : "image/jpeg");

  // 1. Upload original file to Supabase Storage: patient-reports/<patient_id>/<timestamp>_<filename>
  const safeName = file.name.replace(/[^a-zA-Z0-9.-]/g, "_");
  const storagePath = `${auth.patient.id}/${Date.now()}_${safeName}`;
  const db = createServiceClient();

  let fileUrl: string | null = null;
  try {
    const { error: uploadError } = await db.storage
      .from("patient-reports")
      .upload(storagePath, buffer, {
        contentType: mimeType,
        upsert: true,
      });

    if (!uploadError) {
      const { data: publicData } = db.storage.from("patient-reports").getPublicUrl(storagePath);
      fileUrl = publicData?.publicUrl || null;
    } else {
      console.warn("[parse-report] storage upload warning:", uploadError.message);
    }
  } catch (err) {
    console.warn("[parse-report] storage upload failed:", err);
  }

  // 2. Call Gemini 2.5 Flash Vision / Multimodal PDF
  const prompt = `Analyze this clinical report document (${file.name}). User selected report type hint: ${
    userReportType || "Auto-Detect"
  }. Extract all structured values and abnormal flags according to the instructions.`;

  const parsed = await generateMultimodalJson<ReportParseResult>({
    system: SYSTEM_INSTRUCTION,
    prompt,
    inlineData: {
      mimeType,
      data: base64Data,
    },
    temperature: 0.1,
  });

  return NextResponse.json({
    file_url: fileUrl,
    parsed,
    timestamp: new Date().toISOString(),
  });
});
