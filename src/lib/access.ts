import "server-only";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getHospitalSession, type HospitalSession } from "@/lib/auth";
import { hashAadhaar, hashesMatch, normalizeAadhaar, signPayload } from "@/lib/crypto";
import { createServiceClient } from "@/lib/supabase/server";
import { PATIENT_COLUMNS, type Patient } from "@/lib/types";

/*
 * Who may see a patient's history?
 *  - the hospital that registered the patient, always;
 *  - any other signed-in hospital, once the patient's Aadhaar number has been
 *    entered there (walk-in re-registration or the confirm prompt). That consent
 *    is remembered for 12 hours in a signed, httpOnly cookie;
 *  - anyone holding a referral link, on each request that carries the matching
 *    Aadhaar number.
 */

const GRANT_COOKIE = "ms_patient_grants";
const GRANT_TTL_SECONDS = 12 * 60 * 60;
const MAX_GRANTS = 50;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_RE.test(value);
}

export function jsonError(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

interface GrantPayload {
  h: string; // hospital id
  p: string[]; // patient ids
  exp: number;
}

async function readGrants(hospitalId: string): Promise<string[]> {
  const raw = (await cookies()).get(GRANT_COOKIE)?.value;
  if (!raw) return [];
  const [payload, signature] = raw.split(".");
  if (!payload || !signature || signPayload(payload) !== signature) return [];
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as unknown as GrantPayload;
    if (data.h !== hospitalId || data.exp < Date.now() || !Array.isArray(data.p)) return [];
    return data.p;
  } catch {
    return [];
  }
}

/** Records Aadhaar-confirmed access. Only callable from route handlers. */
export async function grantPatientAccess(hospitalId: string, patientId: string): Promise<void> {
  const current = await readGrants(hospitalId);
  const next = [patientId, ...current.filter((id) => id !== patientId)].slice(0, MAX_GRANTS);
  const payload = Buffer.from(
    JSON.stringify({ h: hospitalId, p: next, exp: Date.now() + GRANT_TTL_SECONDS * 1000 } satisfies GrantPayload)
  ).toString("base64url");
  (await cookies()).set(GRANT_COOKIE, `${payload}.${signPayload(payload)}`, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: GRANT_TTL_SECONDS,
  });
}

export async function hasPatientAccess(
  hospitalId: string,
  patient: Pick<Patient, "id" | "registered_hospital_id">
): Promise<boolean> {
  if (patient.registered_hospital_id === hospitalId) return true;
  return (await readGrants(hospitalId)).includes(patient.id);
}

type Authorized = { ok: true; session: HospitalSession; patient: Patient };
type Denied = { ok: false; response: NextResponse };

/** Gate for hospital-session API routes that act on one patient. */
export async function authorizePatient(patientId: unknown): Promise<Authorized | Denied> {
  const session = await getHospitalSession();
  if (!session) return { ok: false, response: jsonError("Please sign in as a hospital.", 401) };
  if (!isUuid(patientId)) return { ok: false, response: jsonError("A valid patient_id is required.", 400) };

  const { data: patient, error } = await createServiceClient()
    .from("patients")
    .select(PATIENT_COLUMNS)
    .eq("id", patientId)
    .maybeSingle();
  if (error) return { ok: false, response: jsonError(error.message, 500) };
  if (!patient) return { ok: false, response: jsonError("Patient not found.", 404) };

  const typed = patient as unknown as Patient;
  if (!(await hasPatientAccess(session.hospital.id, typed))) {
    return {
      ok: false,
      response: jsonError("Confirm the patient's Aadhaar number to access this record.", 403),
    };
  }
  return { ok: true, session, patient: typed };
}

type ReferralOk = {
  ok: true;
  patient: Patient;
  referral: { id: string; discharge_summary: string | null; created_at: string; created_by_hospital_id: string | null };
};

/** Consent gate for referral links: token must be active and the Aadhaar must match its patient. */
export async function authorizeReferral(token: unknown, aadhaarInput: unknown): Promise<ReferralOk | Denied> {
  if (typeof token !== "string" || token.length < 16 || token.length > 128) {
    return { ok: false, response: jsonError("Referral link is invalid or has been deactivated.", 404) };
  }
  const aadhaar = normalizeAadhaar(aadhaarInput);
  if (!aadhaar) {
    return { ok: false, response: jsonError("Enter the patient's 12-digit Aadhaar number.", 400) };
  }

  const db = createServiceClient();
  const { data: referral, error } = await db
    .from("referral_tokens")
    .select("id, patient_id, discharge_summary, created_at, created_by_hospital_id, is_active")
    .eq("token", token)
    .maybeSingle();
  if (error) return { ok: false, response: jsonError(error.message, 500) };
  if (!referral || !referral.is_active) {
    return { ok: false, response: jsonError("Referral link is invalid or has been deactivated.", 404) };
  }

  const { data: patient, error: patientError } = await db
    .from("patients")
    .select(`${PATIENT_COLUMNS}, aadhaar_hash`)
    .eq("id", referral.patient_id)
    .maybeSingle();
  if (patientError) return { ok: false, response: jsonError(patientError.message, 500) };

  const row = patient as unknown as (Patient & { aadhaar_hash: string }) | null;
  if (!row || !hashesMatch(hashAadhaar(aadhaar), row.aadhaar_hash)) {
    return {
      ok: false,
      response: jsonError("Aadhaar verification failed. Patient consent not confirmed.", 403),
    };
  }

  const { aadhaar_hash: _hash, ...safePatient } = row;
  void _hash;
  return {
    ok: true,
    patient: safePatient,
    referral: {
      id: referral.id,
      discharge_summary: referral.discharge_summary,
      created_at: referral.created_at,
      created_by_hospital_id: referral.created_by_hospital_id,
    },
  };
}
