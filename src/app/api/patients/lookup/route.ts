import { NextResponse } from "next/server";
import { grantPatientAccess, hasPatientAccess, jsonError } from "@/lib/access";
import { readBody, route } from "@/lib/api";
import { getHospitalSession } from "@/lib/auth";
import { hashAadhaar, hashesMatch, normalizeAadhaar } from "@/lib/crypto";
import { extractUhid } from "@/lib/format";
import { createServiceClient } from "@/lib/supabase/server";
import { PATIENT_COLUMNS, type Patient } from "@/lib/types";

type PatientRow = Patient & { aadhaar_hash: string };

function strip(row: PatientRow): Patient {
  const { aadhaar_hash: _hash, ...patient } = row;
  void _hash;
  return patient;
}

/**
 * Find a patient by wristband UHID and/or Aadhaar number.
 *
 *  { uhid }                  -> the registering hospital gets the patient straight away;
 *                               any other hospital gets { requires_aadhaar_confirm: true }
 *                               and no personal details.
 *  { uhid, aadhaar_number }  -> confirms consent for that patient and unlocks the history.
 *  { aadhaar_number }        -> finds a returning patient by Aadhaar hash and unlocks.
 */
export const POST = route(async (request) => {
  const session = await getHospitalSession();
  if (!session) return jsonError("Please sign in as a hospital.", 401);

  const body = await readBody(request);
  const uhid = typeof body.uhid === "string" ? extractUhid(body.uhid) : null;
  const hasAadhaar = body.aadhaar_number !== undefined && body.aadhaar_number !== null && body.aadhaar_number !== "";
  const aadhaar = hasAadhaar ? normalizeAadhaar(body.aadhaar_number) : null;

  if (hasAadhaar && !aadhaar) return jsonError("Aadhaar number must be exactly 12 digits.", 400);
  if (!uhid && !aadhaar) {
    return jsonError("Provide a UHID like MS-2026-1042 or a 12-digit Aadhaar number.", 400);
  }

  const db = createServiceClient();
  const query = db.from("patients").select(`${PATIENT_COLUMNS}, aadhaar_hash`);
  const { data, error } = uhid
    ? await query.eq("uhid", uhid).maybeSingle()
    : await query.eq("aadhaar_hash", hashAadhaar(aadhaar!)).maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) return jsonError(uhid ? `No patient found with UHID ${uhid}.` : "No patient found for this Aadhaar number.", 404);

  const row = data as unknown as PatientRow;

  if (aadhaar) {
    if (!hashesMatch(hashAadhaar(aadhaar), row.aadhaar_hash)) {
      return jsonError("Aadhaar verification failed. Patient consent not confirmed.", 403);
    }
    await grantPatientAccess(session.hospital.id, row.id);
    return NextResponse.json({ patient: strip(row), requires_aadhaar_confirm: false });
  }

  if (await hasPatientAccess(session.hospital.id, row)) {
    return NextResponse.json({ patient: strip(row), requires_aadhaar_confirm: false });
  }

  // Another hospital's patient: reveal only what is printed on the wristband.
  return NextResponse.json({
    patient: { id: row.id, uhid: row.uhid },
    requires_aadhaar_confirm: true,
  });
});
