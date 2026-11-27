"use client";

import { Check, Copy, ExternalLink, Loader2, Lock, QrCode } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useState } from "react";
import Modal from "@/components/Modal";
import { useToast } from "@/components/ToastProvider";
import type { Patient } from "@/lib/types";

interface Props {
  open: boolean;
  onClose: () => void;
  patient: Patient;
}

export default function ReferralQrModal({ open, onClose, patient }: Props) {
  const toast = useToast();
  const [summary, setSummary] = useState("");
  const [busy, setBusy] = useState(false);
  const [referralUrl, setReferralUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  function close() {
    setSummary("");
    setReferralUrl(null);
    setCopied(false);
    onClose();
  }

  async function generate() {
    if (busy) return;
    setBusy(true);
    try {
      const response = await fetch("/api/referrals/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ patient_id: patient.id, discharge_summary: summary }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not create the referral.");
      setReferralUrl(data.referral_url as string);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not create the referral.");
    } finally {
      setBusy(false);
    }
  }

  async function copy() {
    if (!referralUrl) return;
    try {
      await navigator.clipboard.writeText(referralUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Could not copy. Select the link and copy it manually.");
    }
  }

  return (
    <Modal open={open} onClose={close} title="Discharge / Referral QR">
      {referralUrl ? (
        <div className="space-y-4">
          <div className="flex flex-col items-center rounded-xl border border-slate-200 bg-white p-5">
            <QRCodeSVG value={referralUrl} size={208} level="M" marginSize={2} />
            <p className="mt-3 text-sm font-semibold">{patient.full_name}</p>
            <p className="font-mono text-xs text-slate-500">{patient.uhid}</p>
          </div>

          <div>
            <label className="label" htmlFor="referral-link">
              Referral link
            </label>
            <div className="flex gap-2">
              <input
                id="referral-link"
                className="input font-mono text-xs"
                value={referralUrl}
                readOnly
                onFocus={(e) => e.currentTarget.select()}
              />
              <button type="button" className="btn btn-outline shrink-0 px-3" onClick={copy} aria-label="Copy link">
                {copied ? <Check className="h-4 w-4 text-medteal" /> : <Copy className="h-4 w-4" />}
              </button>
            </div>
            <a
              href={referralUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-medteal hover:underline"
            >
              Open referral link in a new tab
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>

          <p className="flex gap-2 rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
            <Lock className="mt-0.5 h-4 w-4 shrink-0 text-medteal" />
            The receiving doctor must enter the patient&apos;s 12-digit Aadhaar number to unlock the records.
            The link alone shows nothing.
          </p>

          <button type="button" className="btn btn-primary w-full" onClick={close}>
            Done
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          <p className="text-sm text-slate-600">
            Create a QR for <span className="font-semibold text-navy">{patient.full_name}</span> (
            <span className="font-mono">{patient.uhid}</span>) to hand over at discharge or referral.
          </p>
          <div>
            <label className="label" htmlFor="referral-summary">
              Discharge / referral summary (optional)
            </label>
            <textarea
              id="referral-summary"
              className="input min-h-[110px]"
              placeholder="Reason for referral, condition at discharge, pending investigations…"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              maxLength={4000}
            />
          </div>
          <div className="flex gap-2">
            <button type="button" className="btn btn-outline flex-1" onClick={close}>
              Cancel
            </button>
            <button type="button" className="btn btn-primary flex-1" onClick={generate} disabled={busy}>
              {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <QrCode className="h-4 w-4" />}
              Generate Referral QR
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
