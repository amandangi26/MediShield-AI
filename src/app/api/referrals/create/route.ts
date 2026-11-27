import { NextResponse } from "next/server";
import { authorizePatient } from "@/lib/access";
import { cleanString, readBody, route } from "@/lib/api";
import { generateReferralToken } from "@/lib/crypto";
import { createServiceClient } from "@/lib/supabase/server";

/** Creates a discharge / referral token and the URL encoded in the referral QR. */
export const POST = route(async (request) => {
  const body = await readBody(request);
  const auth = await authorizePatient(body.patient_id);
  if (!auth.ok) return auth.response;

  const token = generateReferralToken();
  const { error } = await createServiceClient().from("referral_tokens").insert({
    patient_id: auth.patient.id,
    created_by_hospital_id: auth.session.hospital.id,
    token,
    discharge_summary: cleanString(body.discharge_summary, 4000) || null,
  });
  if (error) throw new Error(error.message);

  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim().replace(/\/+$/, "");
  const baseUrl = configured || new URL(request.url).origin;

  return NextResponse.json({ token, referral_url: `${baseUrl}/referral/${token}` }, { status: 201 });
});
