import { redirect } from "next/navigation";
import DashboardClient from "@/components/DashboardClient";
import { getHospitalSession } from "@/lib/auth";
import { createServiceClient } from "@/lib/supabase/server";
import { PATIENT_COLUMNS, type Patient } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = await getHospitalSession();
  if (!session) redirect("/login");

  let patients: Patient[] = [];
  try {
    const { data, error } = await createServiceClient()
      .from("patients")
      .select(PATIENT_COLUMNS)
      .eq("registered_hospital_id", session.hospital.id)
      .order("created_at", { ascending: false })
      .limit(200);
    if (error) {
      console.error("[DashboardPage] load patients error:", error);
    } else {
      patients = (data ?? []) as unknown as Patient[];
    }
  } catch (err) {
    console.error("[DashboardPage] load patients exception:", err);
  }

  return <DashboardClient hospitalName={session.hospital.hospital_name} patients={patients} />;
}
