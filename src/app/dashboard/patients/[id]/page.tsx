import { notFound, redirect } from "next/navigation";
import AadhaarConfirmGate from "@/components/AadhaarConfirmGate";
import PatientPortal from "@/components/PatientPortal";
import { hasPatientAccess, isUuid } from "@/lib/access";
import { getHospitalSession } from "@/lib/auth";
import { createServiceClient } from "@/lib/supabase/server";
import { PATIENT_COLUMNS, type ClinicalRecord, type Patient } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function PatientPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const session = await getHospitalSession();
  if (!session) redirect("/login");
  if (!isUuid(id)) notFound();

  const db = createServiceClient();
  const { data: patientRow, error: patientError } = await db
    .from("patients")
    .select(PATIENT_COLUMNS)
    .eq("id", id)
    .maybeSingle();
  if (patientError) throw new Error(`Could not load patient: ${patientError.message}`);
  if (!patientRow) notFound();
  const patient = patientRow as unknown as Patient;

  // Patients registered elsewhere stay locked until their Aadhaar is confirmed here.
  if (!(await hasPatientAccess(session.hospital.id, patient))) {
    return <AadhaarConfirmGate uhid={patient.uhid} />;
  }

  const { data: records, error: recordsError } = await db
    .from("clinical_records")
    .select("*")
    .eq("patient_id", patient.id)
    .order("created_at", { ascending: false })
    .limit(500);
  if (recordsError) throw new Error(`Could not load records: ${recordsError.message}`);

  return <PatientPortal patient={patient} initialRecords={(records ?? []) as unknown as ClinicalRecord[]} mode="hospital" />;
}
