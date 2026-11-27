import { redirect } from "next/navigation";
import Navbar from "@/components/Navbar";
import { getHospitalSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await getHospitalSession();
  if (!session) redirect("/login");

  return (
    <>
      <Navbar hospitalName={session.hospital.hospital_name} city={session.hospital.city} />
      {children}
    </>
  );
}
