"use client";

import { ArrowLeft, Loader2, Lock } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useToast } from "@/components/ToastProvider";

/**
 * Shown when a hospital opens a patient that another hospital registered.
 * Entering the patient's Aadhaar confirms consent and unlocks the history.
 */
export default function AadhaarConfirmGate({ uhid }: { uhid: string }) {
  const router = useRouter();
  const toast = useToast();
  const [aadhaar, setAadhaar] = useState("");
  const [busy, setBusy] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    try {
      const response = await fetch("/api/patients/lookup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ uhid, aadhaar_number: aadhaar }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Verification failed.");
      toast.success("Aadhaar confirmed. Loading multi-hospital history.");
      router.refresh();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Verification failed.");
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto max-w-md px-4 py-10">
      <Link href="/dashboard" className="inline-flex items-center gap-1 text-sm text-slate-500 hover:text-navy">
        <ArrowLeft className="h-4 w-4" />
        Back to dashboard
      </Link>
      <div className="card mt-3 p-6">
        <div className="flex h-11 w-11 items-center justify-center rounded-full bg-teal-50 text-medteal">
          <Lock className="h-5 w-5" />
        </div>
        <h1 className="mt-4 text-xl font-bold">Confirm patient consent</h1>
        <p className="mt-1 text-sm text-slate-600">
          Wristband <span className="font-mono font-semibold text-navy">{uhid}</span> was issued by another
          hospital. Enter the patient&apos;s 12-digit Aadhaar number to open their history here.
        </p>
        <form onSubmit={handleSubmit} className="mt-5 space-y-3">
          <input
            className="input font-mono tracking-wider"
            inputMode="numeric"
            autoComplete="off"
            placeholder="1234 5678 9012"
            value={aadhaar}
            onChange={(e) => setAadhaar(e.target.value.replace(/[^\d\s-]/g, "").slice(0, 14))}
            aria-label="Patient's Aadhaar number"
            required
          />
          <button type="submit" className="btn btn-primary w-full py-2.5" disabled={busy}>
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            Confirm &amp; Open History
          </button>
        </form>
      </div>
    </main>
  );
}
