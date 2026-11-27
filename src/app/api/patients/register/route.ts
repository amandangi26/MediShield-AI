import { NextResponse } from "next/server";
import { grantPatientAccess, jsonError } from "@/lib/access";
import { cleanString, readBody, route } from "@/lib/api";
import { getHospitalSession } from "@/lib/auth";
import { aadhaarLast4, generateUhid, hashAadhaar, normalizeAadhaar } from "@/lib/crypto";
import { createServiceClient } from "@/lib/supabase/server";
import { PATIENT_COLUMNS, type Patient } from "@/lib/types";

const UNIQUE_VIOLATION = "23505";

/** Walk-in registration. Detects returning patients by salted Aadhaar hash. */
export const POST = route(async (request) => {
  const session = await getHospitalSession();
  if (!session) return jsonError("Please sign in as a hospital.", 401);

  const body = await readBody(request);
  const aadhaar = normalizeAadhaar(body.aadhaar_number);
  if (!aadhaar) return jsonError("Aadhaar number must be exactly 12 digits.", 400);

  const db = createServiceClient();
  const aadhaarHash = hashAadhaar(aadhaar);

  const findExisting = async () => {
    const { data, error } = await db
      .from("patients")
      .select(PATIENT_COLUMNS)
      .eq("aadhaar_hash", aadhaarHash)
      .maybeSingle();
    if (error) throw new Error(error.message);
    return data as unknown as Patient | null;
  };

  const respondExisting = async (patient: Patient) => {
    // Entering the Aadhaar number here is the patient's consent for this hospital.
    await grantPatientAccess(session.hospital.id, patient.id);
    return NextResponse.json({ status: "existing", patient });
  };

  const existing = await findExisting();
  if (existing) return respondExisting(existing);

  const fullName = cleanString(body.full_name, 120);
  if (!fullName) return jsonError("Patient's full name is required.", 400);

  let age: number | null = null;
  if (body.age !== undefined && body.age !== null && body.age !== "") {
    age = Number(body.age);
    if (!Number.isInteger(age) || age < 0 || age > 130) return jsonError("Age must be a whole number between 0 and 130.", 400);
  }

  const row = {
    full_name: fullName,
    age,
    gender: cleanString(body.gender, 20) || null,
    aadhaar_hash: aadhaarHash,
    aadhaar_last4: aadhaarLast4(aadhaar),
    abha_id: cleanString(body.abha_id, 40) || null,
    allergies: cleanString(body.allergies, 500) || "None recorded",
    registered_hospital_id: session.hospital.id,
  };

  // UHIDs are short and random, so retry on the rare collision.
  for (let attempt = 0; attempt < 8; attempt++) {
    const { data, error } = await db
      .from("patients")
      .insert({ ...row, uhid: generateUhid() })
      .select(PATIENT_COLUMNS)
      .single();

    if (!error && data) {
      return NextResponse.json({ status: "created", patient: data as unknown as Patient }, { status: 201 });
    }
    if (error?.code !== UNIQUE_VIOLATION) throw new Error(error?.message ?? "Could not register patient.");

    // Unique violation: either the same Aadhaar was registered a moment ago, or the UHID collided.
    const raced = await findExisting();
    if (raced) return respondExisting(raced);
  }

  return jsonError("Could not allocate a unique UHID. Please try again.", 503);
});
