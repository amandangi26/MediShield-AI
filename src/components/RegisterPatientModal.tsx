"use client";

import { ArrowRight, CheckCircle2, History, Loader2 } from "lucide-react";
import Link from "next/link";
import { useState, type FormEvent } from "react";
import Modal from "@/components/Modal";
import { useToast } from "@/components/ToastProvider";
import WristbandQrCard from "@/components/WristbandQrCard";
import type { Patient } from "@/lib/types";

interface Props {
  open: boolean;
  onClose: () => void;
  onRegistered?: (patient: Patient) => void;
}

interface Result {
  status: "created" | "existing";
  patient: Patient;
}

const EMPTY = { full_name: "", age: "", gender: "", aadhaar_number: "", abha_id: "", allergies: "" };

/** Formats typing as "1234 5678 9012". */
function formatAadhaarInput(value: string): string {
  return value
    .replace(/\D/g, "")
    .slice(0, 12)
    .replace(/(\d{4})(?=\d)/g, "$1 ");
}

export default function RegisterPatientModal({ open, onClose, onRegistered }: Props) {
  const toast = useToast();
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Result | null>(null);

  const set = (key: keyof typeof EMPTY, value: string) => setForm((f) => ({ ...f, [key]: value }));

  function close() {
    setForm(EMPTY);
    setResult(null);
    onClose();
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    if (form.aadhaar_number.replace(/\D/g, "").length !== 12) {
      toast.error("Aadhaar number must be exactly 12 digits.");
      return;
    }
    setBusy(true);
    try {
      const response = await fetch("/api/patients/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, age: form.age === "" ? null : Number(form.age) }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Registration failed.");
      setResult(data as Result);
      onRegistered?.(data.patient as Patient);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Registration failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal open={open} onClose={close} title={result ? "Patient Wristband" : "Register Walk-In Patient"}>
      {result ? (
        <div className="space-y-4">
          {result.status === "existing" ? (
            <div className="no-print flex gap-3 rounded-lg border border-teal-200 bg-teal-50 p-3 text-sm text-teal-900">
              <History className="mt-0.5 h-5 w-5 shrink-0" />
              <p>
                <span className="font-semibold">
                  Existing Patient Found (UHID: {result.patient.uhid}) — Aadhaar Confirmed.
                </span>{" "}
                Loading previous multi-hospital history. No duplicate record was created.
              </p>
            </div>
          ) : (
            <div className="no-print flex gap-3 rounded-lg border border-teal-200 bg-teal-50 p-3 text-sm text-teal-900">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0" />
              <p>
                <span className="font-semibold">Patient registered.</span> UHID {result.patient.uhid} issued.
                Print the wristband and attach it to the patient.
              </p>
            </div>
          )}

          <WristbandQrCard patient={result.patient} />

          <div className="no-print flex gap-2">
            <button
              type="button"
              className="btn btn-outline flex-1"
              onClick={() => {
                setForm(EMPTY);
                setResult(null);
              }}
            >
              Register Another
            </button>
            <Link href={`/dashboard/patients/${result.patient.id}`} className="btn btn-primary flex-1">
              {result.status === "existing" ? "Open Patient History" : "Open Patient Portal"}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label" htmlFor="reg-aadhaar">
              Aadhaar number *
            </label>
            <input
              id="reg-aadhaar"
              className="input font-mono tracking-wider"
              inputMode="numeric"
              autoComplete="off"
              placeholder="1234 5678 9012"
              value={form.aadhaar_number}
              onChange={(e) => set("aadhaar_number", formatAadhaarInput(e.target.value))}
              required
            />
            <p className="mt-1 text-xs text-slate-500">
              Stored only as a salted hash plus the last 4 digits. A returning patient is detected
              automatically.
            </p>
          </div>

          <div>
            <label className="label" htmlFor="reg-name">
              Full name *
            </label>
            <input
              id="reg-name"
              className="input"
              placeholder="Ramesh Kumar"
              value={form.full_name}
              onChange={(e) => set("full_name", e.target.value)}
              maxLength={120}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label" htmlFor="reg-age">
                Age
              </label>
              <input
                id="reg-age"
                className="input"
                type="number"
                min={0}
                max={130}
                placeholder="54"
                value={form.age}
                onChange={(e) => set("age", e.target.value)}
              />
            </div>
            <div>
              <label className="label" htmlFor="reg-gender">
                Gender
              </label>
              <select
                id="reg-gender"
                className="input"
                value={form.gender}
                onChange={(e) => set("gender", e.target.value)}
              >
                <option value="">Select</option>
                <option>Male</option>
                <option>Female</option>
                <option>Other</option>
              </select>
            </div>
          </div>

          <div>
            <label className="label" htmlFor="reg-abha">
              ABHA ID (optional)
            </label>
            <input
              id="reg-abha"
              className="input"
              placeholder="14-digit ABHA number"
              value={form.abha_id}
              onChange={(e) => set("abha_id", e.target.value)}
              maxLength={40}
            />
          </div>

          <div>
            <label className="label" htmlFor="reg-allergies">
              Known allergies (optional)
            </label>
            <input
              id="reg-allergies"
              className="input"
              placeholder="e.g. Penicillin, sulfa drugs"
              value={form.allergies}
              onChange={(e) => set("allergies", e.target.value)}
              maxLength={500}
            />
          </div>

          <div className="flex gap-2 pt-1">
            <button type="button" className="btn btn-outline flex-1" onClick={close}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary flex-1" disabled={busy}>
              {busy && <Loader2 className="h-4 w-4 animate-spin" />}
              Register &amp; Generate Wristband
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}
