export const CATEGORIES = ["injection", "medicine", "blood_report", "ecg", "diet", "note"] as const;
export type Category = (typeof CATEGORIES)[number];

export const SEVERITIES = ["none", "warning", "critical"] as const;
export type Severity = (typeof SEVERITIES)[number];

export interface Hospital {
  id: string;
  hospital_name: string;
  city: string | null;
  created_at: string;
}

/** Patient as exposed to the UI. aadhaar_hash never leaves the server. */
export interface Patient {
  id: string;
  uhid: string;
  full_name: string;
  age: number | null;
  gender: string | null;
  aadhaar_last4: string;
  abha_id: string | null;
  allergies: string | null;
  registered_hospital_id: string | null;
  created_at: string;
}

export const PATIENT_COLUMNS =
  "id, uhid, full_name, age, gender, aadhaar_last4, abha_id, allergies, registered_hospital_id, created_at";

export type CaptureMode = "manual" | "voice" | "vial_scan" | "report_upload";

export interface ReportValue {
  test: string;
  value: string;
  unit?: string;
  reference_range?: string;
  status: "normal" | "abnormal";
}

export interface BiomedicalEntity {
  label: string;
  word: string;
  score: number;
}

export interface XRayPrediction {
  label: string;
  score: number;
}

export interface XRayTriageResult {
  model?: string;
  top_label?: string;
  confidence?: number;
  is_high_risk?: boolean;
  predictions?: XRayPrediction[];
  status?: string;
}

export interface HybridRecordDetails {
  structured?: Record<string, unknown>;
  unstructured_notes?: string;
  extra_attributes?: Record<string, unknown>;
  raw_input?: string;
  report_values?: ReportValue[];
  file_url?: string;
  capture_mode?: CaptureMode;
  ml_entities?: BiomedicalEntity[];
  ml_imaging_triage?: XRayTriageResult;
  [key: string]: unknown;
}

export type RecordDetails = HybridRecordDetails;

export interface ClinicalRecord {
  id: string;
  patient_id: string;
  hospital_id: string | null;
  category: Category;
  title: string;
  details: RecordDetails;
  recorded_by: string | null;
  ai_alert: string | null;
  ai_severity: Severity | null;
  created_at: string;
}

export interface ConflictResult {
  is_conflict: boolean;
  severity: Severity;
  alert_message: string;
  suggestion: string;
  /** False when Gemini could not be reached and only the rule-based check ran. */
  ai_available: boolean;
}

export interface ChatSource {
  record_id: string;
  category: string;
  content: string;
  similarity: number;
}

/** Credentials a referral viewer sends with each chat request instead of a session. */
export interface ReferralAuth {
  referral_token: string;
  aadhaar_number: string;
}

export const CATEGORY_LABELS: Record<Category, string> = {
  injection: "Injection",
  medicine: "Medicine",
  blood_report: "Blood Report",
  ecg: "ECG",
  diet: "Diet / Meal",
  note: "Ward Note",
};
