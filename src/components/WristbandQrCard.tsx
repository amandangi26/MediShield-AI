"use client";

import { Printer, ShieldCheck } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { maskAadhaar } from "@/lib/format";
import type { Patient } from "@/lib/types";

interface Props {
  patient: Patient;
  /** Smaller layout for the patient portal header. */
  compact?: boolean;
}

/** Printable QR wristband. The QR encodes only the UHID — no personal data. */
export default function WristbandQrCard({ patient, compact = false }: Props) {
  const hasAllergies = !!patient.allergies && !/^none/i.test(patient.allergies.trim());
  const qrSize = compact ? 104 : 148;

  return (
    <div>
      <div className="print-area flex items-center gap-4 rounded-xl border-2 border-dashed border-teal-600 bg-white p-4">
        <div className="shrink-0 rounded-lg border border-slate-200 bg-white p-2">
          <QRCodeSVG value={patient.uhid} size={qrSize} level="M" marginSize={1} />
        </div>
        <div className="min-w-0">
          <p className="flex items-center gap-1 text-[11px] font-semibold uppercase tracking-widest text-medteal">
            <ShieldCheck className="h-3.5 w-3.5" />
            MediShield wristband
          </p>
          <p className="mt-1 font-mono text-xl font-bold tracking-wide text-navy">{patient.uhid}</p>
          <p className="truncate text-sm font-semibold">{patient.full_name}</p>
          <p className="text-xs text-slate-600">
            {[patient.age != null ? `${patient.age} yrs` : null, patient.gender].filter(Boolean).join(" · ") || "—"}
          </p>
          <p className="text-xs text-slate-500">Aadhaar {maskAadhaar(patient.aadhaar_last4)}</p>
          {hasAllergies && (
            <p className="mt-1 inline-block max-w-full truncate rounded bg-amber-100 px-1.5 py-0.5 text-xs font-semibold text-amber-900">
              Allergy: {patient.allergies}
            </p>
          )}
        </div>
      </div>
      <button type="button" onClick={() => window.print()} className="no-print btn btn-outline mt-3 w-full">
        <Printer className="h-4 w-4" />
        Print Wristband
      </button>
    </div>
  );
}
