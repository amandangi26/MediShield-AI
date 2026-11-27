"use client";

import { ArrowLeft, ScanLine } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useRef, useState } from "react";
import QrScanner from "@/components/QrScanner";
import { useToast } from "@/components/ToastProvider";
import { extractUhid } from "@/lib/format";

export default function ScanWristbandPage() {
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const inFlight = useRef(false);

  const handleResult = useCallback(
    async (text: string) => {
      if (inFlight.current) return;
      const uhid = extractUhid(text);
      if (!uhid) {
        toast.error("That is not a MediShield wristband. A UHID looks like MS-2026-1042.");
        return;
      }

      inFlight.current = true;
      setBusy(true);
      try {
        const response = await fetch("/api/patients/lookup", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ uhid }),
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error ?? "Lookup failed.");
        toast.success(`Wristband ${uhid} recognised.`);
        // If this patient belongs to another hospital, the portal page asks for Aadhaar consent first.
        router.push(`/dashboard/patients/${data.patient.id}`);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Lookup failed.");
        inFlight.current = false;
        setBusy(false);
      }
    },
    [router, toast]
  );

  return (
    <main className="mx-auto max-w-xl px-4 py-6 sm:px-6">
      <Link href="/dashboard" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-navy">
        <ArrowLeft className="h-4 w-4" />
        Back to dashboard
      </Link>

      <div className="card mt-3 p-5">
        <h1 className="flex items-center gap-2 text-xl font-bold">
          <ScanLine className="h-5 w-5 text-medteal" />
          Scan Patient Wristband
        </h1>
        <p className="mb-4 mt-1 text-sm text-slate-600">
          Point the camera at the QR on the patient&apos;s wristband to open their file and log care.
        </p>
        <QrScanner onResult={handleResult} busy={busy} />
      </div>
    </main>
  );
}
