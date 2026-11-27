import { NextResponse } from "next/server";
import { authorizeReferral } from "@/lib/access";
import { readBody, route } from "@/lib/api";
import { createServiceClient } from "@/lib/supabase/server";
import type { ClinicalRecord } from "@/lib/types";

/**
 * Aadhaar consent gate. Returns 403 unless the entered Aadhaar hashes to the
 * aadhaar_hash of the patient linked to the token. Nothing about the patient
 * is returned before that check passes.
 */
export const POST = route(async (request) => {
  const body = await readBody(request);
  const referral = await authorizeReferral(body.token, body.aadhaar_number);
  if (!referral.ok) return referral.response;

  const db = createServiceClient();
  const { data: records, error } = await db
    .from("clinical_records")
    .select("*")
    .eq("patient_id", referral.patient.id)
    .order("created_at", { ascending: false })
    .limit(500);
  if (error) throw new Error(error.message);

  let referredBy: string | null = null;
  if (referral.referral.created_by_hospital_id) {
    const { data: hospital } = await db
      .from("hospitals")
      .select("hospital_name, city")
      .eq("id", referral.referral.created_by_hospital_id)
      .maybeSingle();
    if (hospital) referredBy = [hospital.hospital_name, hospital.city].filter(Boolean).join(", ");
  }

  return NextResponse.json({
    patient: referral.patient,
    records: (records ?? []) as unknown as ClinicalRecord[],
    referral_summary: referral.referral.discharge_summary,
    referred_by: referredBy,
    referred_at: referral.referral.created_at,
  });
});
