import { redirect } from "next/navigation";
import DashboardClient from "@/components/DashboardClient";
import { getHospitalSession } from "@/lib/auth";
import { createServiceClient } from "@/lib/supabase/server";
import { PATIENT_COLUMNS, type Patient } from "@/lib/types";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const session = await getHospitalSession();
  if (!session) redirect("/login");

  const { data, error } = await createServiceClient()
    .from("patients")
    .select(PATIENT_COLUMNS)
    .eq("registered_hospital_id", session.hospital.id)
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) throw new Error(`Could not load patients: ${error.message}`);

  return <DashboardClient hospitalName={session.hospital.hospital_name} patients={(data ?? []) as unknown as Patient[]} />;
}
