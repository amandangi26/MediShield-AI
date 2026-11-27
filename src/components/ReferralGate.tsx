"use client";

import { Info, Loader2, LockKeyhole, ShieldX } from "lucide-react";
import { useState, type FormEvent } from "react";
import PatientPortal from "@/components/PatientPortal";
import type { ClinicalRecord, Patient } from "@/lib/types";

interface Unlocked {
  patient: Patient;
  records: ClinicalRecord[];
  referral_summary: string | null;
  referred_by: string | null;
  referred_at: string | null;
  /** Kept in memory only, to authorise chatbot requests for this viewing session. */
  aadhaar: string;
}

function formatAadhaarInput(value: string): string {
  return value
    .replace(/\D/g, "")
    .slice(0, 12)
    .replace(/(\d{4})(?=\d)/g, "$1 ");
}

export default function ReferralGate({ token }: { token: string }) {
  const [aadhaar, setAadhaar] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [unlocked, setUnlocked] = useState<Unlocked | null>(null);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    const digits = aadhaar.replace(/\D/g, "");
    if (digits.length !== 12) {
      setError("Enter all 12 digits of the patient's Aadhaar number.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const response = await fetch("/api/referrals/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, aadhaar_number: digits }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Verification failed.");
      setUnlocked({ ...(data as Omit<Unlocked, "aadhaar">), aadhaar: digits });
      setAadhaar("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Verification failed.");
    } finally {
      setBusy(false);
    }
  }

  if (unlocked) {
    return (
      <PatientPortal
        patient={unlocked.patient}
        initialRecords={unlocked.records}
        mode="referral"
        referral={{
          summary: unlocked.referral_summary,
          referredBy: unlocked.referred_by,
          referredAt: unlocked.referred_at,
          auth: { referral_token: token, aadhaar_number: unlocked.aadhaar },
        }}
      />
    );
  }

  return (
    <main className="mx-auto max-w-md px-4 py-12">
      <div className="card p-6">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-teal-50 text-medteal">
          <LockKeyhole className="h-6 w-6" />
        </div>
        <h1 className="mt-4 text-xl font-bold">Consent Verification</h1>
        <p className="mt-1 text-sm text-slate-600">
          Enter Patient&apos;s 12-Digit Aadhaar Number to Confirm Consent &amp; Unlock Records.
        </p>

        <form onSubmit={handleSubmit} className="mt-5 space-y-3">
          <input
            className="input py-3 text-center font-mono text-lg tracking-widest"
            inputMode="numeric"
            autoComplete="off"
            placeholder="1234 5678 9012"
            value={aadhaar}
            onChange={(e) => {
              setAadhaar(formatAadhaarInput(e.target.value));
              setError(null);
            }}
            aria-label="Patient's 12-digit Aadhaar number"
            autoFocus
            required
          />

          {error && (
            <p role="alert" className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 p-3 text-sm font-medium text-red-900">
              <ShieldX className="mt-0.5 h-4 w-4 shrink-0 text-alert" />
              {error}
            </p>
          )}

          <button type="submit" className="btn btn-primary w-full py-2.5" disabled={busy}>
            {busy && <Loader2 className="h-4 w-4 animate-spin" />}
            Confirm Consent &amp; Unlock Records
          </button>
        </form>

        <p className="mt-4 flex items-start gap-2 rounded-lg bg-slate-100 p-3 text-xs text-slate-600">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-medteal" />
          Phase 2 Roadmap: Automated Aadhaar OTP patient consent verification.
        </p>
      </div>
      <p className="mt-4 text-center text-xs text-slate-500">
        No patient information is shown or downloaded until consent is confirmed.
      </p>
    </main>
  );
}
