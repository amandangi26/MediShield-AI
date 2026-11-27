"use client";

import { ChevronRight, ScanLine, Search, UserPlus, Users } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import RegisterPatientModal from "@/components/RegisterPatientModal";
import { formatTimestamp, maskAadhaar } from "@/lib/format";
import type { Patient } from "@/lib/types";

interface Props {
  hospitalName: string;
  patients: Patient[];
}

export default function DashboardClient({ hospitalName, patients }: Props) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [registerOpen, setRegisterOpen] = useState(false);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return patients;
    return patients.filter(
      (p) =>
        p.full_name.toLowerCase().includes(q) ||
        p.uhid.toLowerCase().includes(q) ||
        p.aadhaar_last4.includes(q) ||
        (p.abha_id ?? "").toLowerCase().includes(q)
    );
  }, [patients, query]);

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-slate-500">Hospital dashboard</p>
          <h1 className="text-2xl font-bold">{hospitalName}</h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn-primary" onClick={() => setRegisterOpen(true)}>
            <UserPlus className="h-4 w-4" />
            Register New Patient
          </button>
          <Link href="/dashboard/scan" className="btn btn-navy">
            <ScanLine className="h-4 w-4" />
            Scan Wristband
          </Link>
        </div>
      </div>

      <div className="card mt-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-4">
          <div className="flex items-center gap-2 text-sm font-semibold">
            <Users className="h-4 w-4 text-medteal" />
            Registered patients
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-600">{patients.length}</span>
          </div>
          <div className="relative w-full sm:w-80">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              className="input pl-9"
              placeholder="Search name, UHID, ABHA or Aadhaar last 4"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="px-4 py-12 text-center text-sm text-slate-500">
            {patients.length === 0 ? (
              <>
                <p className="font-medium text-navy">No patients registered yet.</p>
                <p className="mt-1">Register your first walk-in patient to print a QR wristband.</p>
              </>
            ) : (
              <>
                <p className="font-medium text-navy">No patient here matches &ldquo;{query}&rdquo;.</p>
                <p className="mt-1">
                  Registered at another hospital?{" "}
                  <Link href="/dashboard/scan" className="font-semibold text-medteal hover:underline">
                    Scan the wristband or enter the UHID
                  </Link>
                  .
                </p>
              </>
            )}
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {filtered.map((patient) => (
              <li key={patient.id}>
                <Link
                  href={`/dashboard/patients/${patient.id}`}
                  className="flex items-center gap-4 px-4 py-3 hover:bg-slate-50"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-teal-50 text-sm font-bold text-medteal">
                    {patient.full_name.trim().charAt(0).toUpperCase() || "?"}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{patient.full_name}</p>
                    <p className="truncate text-xs text-slate-500">
                      {[patient.age != null ? `${patient.age} yrs` : null, patient.gender, maskAadhaar(patient.aadhaar_last4)]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>
                  <div className="hidden text-right sm:block">
                    <p className="font-mono text-sm font-semibold text-navy">{patient.uhid}</p>
                    <p className="text-xs text-slate-500">Registered {formatTimestamp(patient.created_at)}</p>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-slate-400" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>

      <RegisterPatientModal
        open={registerOpen}
        onClose={() => setRegisterOpen(false)}
        onRegistered={() => router.refresh()}
      />
    </main>
  );
}
