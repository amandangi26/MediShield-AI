"use client";

import { ArrowLeft, FileText, QrCode, Share2, TriangleAlert, UserRound } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import ClinicalRagChatbot from "@/components/ClinicalRagChatbot";
import FeedRecordForm from "@/components/FeedRecordForm";
import ReferralQrModal from "@/components/ReferralQrModal";
import SectionedRecordsView from "@/components/SectionedRecordsView";
import WristbandQrCard from "@/components/WristbandQrCard";
import { formatTimestamp, maskAadhaar } from "@/lib/format";
import type { ClinicalRecord, Patient, ReferralAuth } from "@/lib/types";

interface ReferralInfo {
  summary: string | null;
  referredBy: string | null;
  referredAt: string | null;
  auth: ReferralAuth;
}

interface Props {
  patient: Patient;
  initialRecords: ClinicalRecord[];
  /** "hospital": full portal with data entry. "referral": read-only view unlocked by Aadhaar consent. */
  mode: "hospital" | "referral";
  referral?: ReferralInfo;
}

export default function PatientPortal({ patient, initialRecords, mode, referral }: Props) {
  const [records, setRecords] = useState<ClinicalRecord[]>(initialRecords);
  const [showWristband, setShowWristband] = useState(false);
  const [referralOpen, setReferralOpen] = useState(false);

  const isHospital = mode === "hospital";
  const hasAllergies = !!patient.allergies && !/^none/i.test(patient.allergies.trim());

  return (
    <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
      {isHospital && (
        <Link href="/dashboard" className="no-print mb-3 inline-flex items-center gap-1 text-sm text-slate-500 hover:text-navy">
          <ArrowLeft className="h-4 w-4" />
          Back to dashboard
        </Link>
      )}

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className="min-w-0 space-y-6">
          {/* Patient header */}
          <section className="card p-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="flex min-w-0 items-start gap-4">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-teal-50 text-medteal">
                  <UserRound className="h-6 w-6" />
                </div>
                <div className="min-w-0">
                  <h1 className="truncate text-2xl font-bold">{patient.full_name}</h1>
                  <p className="mt-0.5 text-sm text-slate-600">
                    <span className="font-mono font-semibold text-navy">{patient.uhid}</span>
                    {patient.age != null ? ` · ${patient.age} yrs` : ""}
                    {patient.gender ? ` · ${patient.gender}` : ""}
                  </p>
                  <p className="text-xs text-slate-500">
                    Aadhaar {maskAadhaar(patient.aadhaar_last4)}
                    {patient.abha_id ? ` · ABHA ${patient.abha_id}` : ""}
                  </p>
                  <p
                    className={`mt-2 inline-flex max-w-full items-center gap-1.5 rounded-md px-2 py-1 text-xs font-semibold ${
                      hasAllergies ? "bg-amber-100 text-amber-900" : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {hasAllergies && <TriangleAlert className="h-3.5 w-3.5 shrink-0" />}
                    <span className="truncate">Allergies: {patient.allergies || "None recorded"}</span>
                  </p>
                </div>
              </div>

              {isHospital && (
                <div className="no-print flex flex-wrap gap-2">
                  <button type="button" className="btn btn-outline" onClick={() => setShowWristband((v) => !v)}>
                    <QrCode className="h-4 w-4" />
                    {showWristband ? "Hide Wristband" : "Wristband QR"}
                  </button>
                  <button type="button" className="btn btn-navy" onClick={() => setReferralOpen(true)}>
                    <Share2 className="h-4 w-4" />
                    Generate Referral QR
                  </button>
                </div>
              )}
            </div>

            {isHospital && showWristband && (
              <div className="mt-4 max-w-xl">
                <WristbandQrCard patient={patient} records={records} compact />
              </div>
            )}
          </section>

          {/* Referral context */}
          {referral && (
            <section className="card border-teal-200 p-5">
              <h2 className="flex items-center gap-2 text-base font-semibold">
                <FileText className="h-4 w-4 text-medteal" />
                Referral / Discharge Summary
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                {referral.referredBy ? `From ${referral.referredBy}` : "Referring hospital not recorded"}
                {referral.referredAt ? ` · ${formatTimestamp(referral.referredAt)}` : ""}
                {" · Aadhaar consent confirmed"}
              </p>
              <p className="mt-3 whitespace-pre-wrap text-sm text-slate-700">
                {referral.summary || "No summary was written for this referral. See the records below."}
              </p>
            </section>
          )}

          {isHospital && (
            <FeedRecordForm patientId={patient.id} onSaved={(record) => setRecords((list) => [record, ...list])} />
          )}

          <SectionedRecordsView records={records} />
        </div>

        <div className="no-print lg:sticky lg:top-[4.5rem] lg:self-start">
          <ClinicalRagChatbot patientId={patient.id} patientName={patient.full_name} referralAuth={referral?.auth} />
        </div>
      </div>

      {isHospital && (
        <ReferralQrModal open={referralOpen} onClose={() => setReferralOpen(false)} patient={patient} />
      )}
    </main>
  );
}
