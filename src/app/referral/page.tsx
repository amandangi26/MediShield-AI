"use client";

import { ScanLine } from "lucide-react";
import { useRouter } from "next/navigation";
import { useCallback } from "react";
import Navbar from "@/components/Navbar";
import QrScanner from "@/components/QrScanner";
import { useToast } from "@/components/ToastProvider";

/** Accepts a full referral URL (from the QR) or a bare token, and returns the token. */
function extractToken(text: string): string | null {
  const trimmed = text.trim();
  const fromUrl = trimmed.match(/\/referral\/([A-Za-z0-9_-]{16,128})/);
  if (fromUrl) return fromUrl[1];
  return /^[A-Za-z0-9_-]{16,128}$/.test(trimmed) ? trimmed : null;
}

export default function ScanReferralPage() {
  const router = useRouter();
  const toast = useToast();

  const handleResult = useCallback(
    (text: string) => {
      const token = extractToken(text);
      if (!token) {
        toast.error("That is not a MediShield referral QR or link.");
        return;
      }
      router.push(`/referral/${token}`);
    },
    [router, toast]
  );

  return (
    <>
      <Navbar />
      <main className="mx-auto max-w-xl px-4 py-6 sm:px-6">
        <div className="card p-5">
          <h1 className="flex items-center gap-2 text-xl font-bold">
            <ScanLine className="h-5 w-5 text-medteal" />
            Scan Referral QR
          </h1>
          <p className="mb-4 mt-1 text-sm text-slate-600">
            Scan the discharge or referral QR the patient brought. You will be asked for the patient&apos;s
            Aadhaar number before any records are shown.
          </p>
          <QrScanner
            onResult={handleResult}
            manualLabel="Or paste the referral link"
            manualPlaceholder="https://…/referral/…"
            manualButton="Open Referral"
          />
        </div>
      </main>
    </>
  );
}
