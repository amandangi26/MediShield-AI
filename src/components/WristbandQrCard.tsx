"use client";

import {
  CheckCircle2,
  CheckSquare,
  Clock,
  Plus,
  Printer,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Square,
  Trash2,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useEffect, useState } from "react";
import { formatTimestamp, maskAadhaar } from "@/lib/format";
import type { ClinicalRecord, Patient } from "@/lib/types";

export interface ShiftChecklistItem {
  id: string;
  label: string;
  categoryHint?: "medicine" | "injection" | "diet" | "blood_report" | "vitals" | "other";
  completed: boolean;
  completedAt?: string;
  isCustom?: boolean;
}

const DEFAULT_ITEMS: ShiftChecklistItem[] = [
  { id: "med", label: "Medicine / Oral Dose", categoryHint: "medicine", completed: false },
  { id: "inj", label: "IV / IM Injection", categoryHint: "injection", completed: false },
  { id: "diet", label: "Diet / Meal Given", categoryHint: "diet", completed: false },
  { id: "report", label: "Diagnostic / Blood Report", categoryHint: "blood_report", completed: false },
  { id: "vitals", label: "Vitals Monitored (BP / Temp / SpO2)", categoryHint: "vitals", completed: false },
  { id: "cannula", label: "IV Cannula Site Inspected", categoryHint: "other", completed: false },
];

interface Props {
  patient: Patient;
  records?: ClinicalRecord[];
  /** Smaller layout for the patient portal header. */
  compact?: boolean;
}

/**
 * Printable QR wristband with Nursing Shift Handover Checklist.
 * Allows current shift nurses to check off completed tasks (Medicine, Injection, Diet, Reports, etc.),
 * add custom task fields, and prints the handover status directly on the wristband / bed-tag.
 */
export default function WristbandQrCard({ patient, records = [], compact = false }: Props) {
  const hasAllergies = !!patient.allergies && !/^none/i.test(patient.allergies.trim());
  const qrSize = compact ? 104 : 140;

  const storageKey = `medishield_shift_checklist_${patient.id}`;
  const [items, setItems] = useState<ShiftChecklistItem[]>(DEFAULT_ITEMS);
  const [newFieldLabel, setNewFieldLabel] = useState("");
  const [hydrated, setHydrated] = useState(false);

  // Load persisted checklist from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setItems(parsed);
        }
      }
    } catch (err) {
      console.warn("Could not load shift checklist from storage:", err);
    }
    setHydrated(true);
  }, [storageKey]);

  // Save checklist whenever items change
  function updateItems(next: ShiftChecklistItem[]) {
    setItems(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch (err) {
      console.warn("Could not save shift checklist to storage:", err);
    }
  }

  // Toggle checkbox state
  function toggleItem(id: string) {
    const timeStr = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    const next = items.map((item) => {
      if (item.id === id) {
        const nextCompleted = !item.completed;
        return {
          ...item,
          completed: nextCompleted,
          completedAt: nextCompleted ? timeStr : undefined,
        };
      }
      return item;
    });
    updateItems(next);
  }

  // Add new custom task field
  function handleAddField(e: React.FormEvent) {
    e.preventDefault();
    const clean = newFieldLabel.trim();
    if (!clean) return;

    const newItem: ShiftChecklistItem = {
      id: `custom_${Date.now()}`,
      label: clean,
      categoryHint: "other",
      completed: false,
      isCustom: true,
    };

    updateItems([...items, newItem]);
    setNewFieldLabel("");
  }

  // Remove a custom field
  function handleRemoveCustomField(id: string) {
    updateItems(items.filter((item) => item.id !== id));
  }

  // 1-Click Auto-sync from today's saved records
  function syncFromClinicalLogs() {
    if (!records || records.length === 0) return;

    const timeStr = new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    const hasInjection = records.some((r) => r.category === "injection");
    const hasMedicine = records.some((r) => r.category === "medicine");
    const hasDiet = records.some((r) => r.category === "diet");
    const hasReport = records.some((r) => r.category === "blood_report" || r.category === "ecg");

    const next = items.map((item) => {
      if (item.categoryHint === "injection" && hasInjection && !item.completed) {
        return { ...item, completed: true, completedAt: timeStr };
      }
      if (item.categoryHint === "medicine" && hasMedicine && !item.completed) {
        return { ...item, completed: true, completedAt: timeStr };
      }
      if (item.categoryHint === "diet" && hasDiet && !item.completed) {
        return { ...item, completed: true, completedAt: timeStr };
      }
      if (item.categoryHint === "blood_report" && hasReport && !item.completed) {
        return { ...item, completed: true, completedAt: timeStr };
      }
      return item;
    });

    updateItems(next);
  }

  // Reset all checkboxes for the next shift handover
  function resetForNextShift() {
    if (confirm("Reset checklist for next shift? Custom fields will be retained, but completion checkmarks will be cleared.")) {
      const next = items.map((item) => ({ ...item, completed: false, completedAt: undefined }));
      updateItems(next);
    }
  }

  const completedCount = items.filter((i) => i.completed).length;
  const totalCount = items.length;
  const progressPct = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  return (
    <div className="space-y-4">
      {/* ======================================================== */}
      {/* PRINT AREA (Printed on Wristband / Bedside Tag)          */}
      {/* ======================================================== */}
      <div className="print-area rounded-xl border-2 border-dashed border-teal-600 bg-white p-4 shadow-sm">
        {/* Top Demographics Bar */}
        <div className="flex items-start gap-4">
          <div className="shrink-0 rounded-lg border border-slate-200 bg-white p-2">
            <QRCodeSVG value={patient.uhid} size={qrSize} level="M" marginSize={1} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1 text-[11px] font-bold uppercase tracking-widest text-medteal">
              <ShieldCheck className="h-3.5 w-3.5 text-medteal" />
              MediShield Bedside Wristband
            </p>
            <p className="mt-0.5 font-mono text-xl font-extrabold tracking-wide text-navy">
              {patient.uhid}
            </p>
            <p className="truncate text-base font-bold text-slate-900">{patient.full_name}</p>
            <p className="text-xs text-slate-600">
              {[patient.age != null ? `${patient.age} yrs` : null, patient.gender].filter(Boolean).join(" · ") || "—"}
            </p>
            <p className="text-xs text-slate-500 font-mono">Aadhaar {maskAadhaar(patient.aadhaar_last4)}</p>
            {hasAllergies && (
              <p className="mt-1 inline-block max-w-full truncate rounded bg-amber-100 px-1.5 py-0.5 text-xs font-bold text-amber-950 border border-amber-300">
                ⚠️ Allergy: {patient.allergies}
              </p>
            )}
          </div>
        </div>

        {/* Divider with Handover Status Heading */}
        <div className="mt-3.5 border-t border-slate-300 pt-3">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-extrabold uppercase tracking-wider text-slate-800">
              Nursing Shift Handover Status · Next Shift Verification
            </p>
            <span className="font-mono text-[10px] text-slate-500 font-bold">
              {completedCount}/{totalCount} Completed
            </span>
          </div>

          {/* Checklist Grid (Rendered in Print View) */}
          <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs">
            {items.map((item) => (
              <div
                key={item.id}
                className={`flex items-center gap-1.5 rounded px-2 py-1 border ${
                  item.completed
                    ? "bg-teal-50/80 border-teal-300 text-teal-950 font-semibold"
                    : "bg-slate-50 border-slate-200 text-slate-600"
                }`}
              >
                <span className="shrink-0 font-mono text-sm font-bold">
                  {item.completed ? "☑" : "☐"}
                </span>
                <span className="truncate">{item.label}</span>
                {item.completed && item.completedAt && (
                  <span className="ml-auto text-[10px] text-teal-800 font-mono shrink-0">
                    {item.completedAt}
                  </span>
                )}
              </div>
            ))}
          </div>

          <p className="mt-2.5 text-[9px] text-slate-400 italic">
            Scan wristband QR before medication administration to verify patient identity and 24h conflict guard.
          </p>
        </div>
      </div>

      {/* ======================================================== */}
      {/* SCREEN INTERACTIVE CONTROLS (Hidden during printing)     */}
      {/* ======================================================== */}
      <div className="no-print rounded-xl border border-slate-200 bg-slate-50/90 p-4 shadow-sm space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800 flex items-center gap-1.5">
              <CheckSquare className="h-4 w-4 text-medteal" />
              Nurse Shift Handover Tracker
            </h4>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Tick tasks completed during your shift so the incoming nurse sees what is done and pending.
            </p>
          </div>

          {/* Quick Actions */}
          <div className="flex items-center gap-1.5">
            {records.length > 0 && (
              <button
                type="button"
                onClick={syncFromClinicalLogs}
                className="inline-flex items-center gap-1 rounded bg-teal-100/70 px-2 py-1 text-[11px] font-semibold text-teal-900 border border-teal-300 hover:bg-teal-200/70 transition"
                title="Auto-tick items matching today's saved records"
              >
                <Sparkles className="h-3 w-3 text-medteal" />
                Sync from Logs
              </button>
            )}
            <button
              type="button"
              onClick={resetForNextShift}
              className="inline-flex items-center gap-1 rounded bg-white px-2 py-1 text-[11px] font-medium text-slate-700 border border-slate-300 hover:bg-slate-100 transition"
              title="Clear all checkboxes for next shift"
            >
              <RotateCcw className="h-3 w-3 text-slate-500" />
              Reset Shift
            </button>
          </div>
        </div>

        {/* Progress bar */}
        <div>
          <div className="flex justify-between text-[11px] font-medium text-slate-700 mb-1">
            <span>Shift Handover Progress</span>
            <span className="font-bold text-medteal">
              {completedCount} of {totalCount} Done ({progressPct}%)
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full bg-slate-200 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                progressPct === 100 ? "bg-emerald-500" : "bg-medteal"
              }`}
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        {/* Interactive Checkbox List */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {items.map((item) => (
            <div
              key={item.id}
              onClick={() => toggleItem(item.id)}
              className={`flex items-center justify-between rounded-lg border p-2.5 cursor-pointer transition select-none ${
                item.completed
                  ? "bg-teal-50 border-teal-300 text-teal-950 shadow-xs"
                  : "bg-white border-slate-200 text-slate-700 hover:border-slate-300"
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {item.completed ? (
                  <CheckSquare className="h-4 w-4 text-medteal shrink-0" />
                ) : (
                  <Square className="h-4 w-4 text-slate-400 shrink-0" />
                )}
                <span
                  className={`text-xs truncate ${
                    item.completed ? "font-bold text-slate-900" : "font-medium"
                  }`}
                >
                  {item.label}
                </span>
              </div>

              <div className="flex items-center gap-1.5 shrink-0 ml-2">
                {item.completed && item.completedAt ? (
                  <span className="text-[10px] font-mono text-teal-800 bg-teal-100 px-1.5 py-0.5 rounded">
                    {item.completedAt}
                  </span>
                ) : (
                  <span className="text-[10px] text-slate-400">Pending</span>
                )}
                {item.isCustom && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRemoveCustomField(item.id);
                    }}
                    className="text-slate-400 hover:text-red-600 p-0.5"
                    title="Remove custom task"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Add More Fields Form */}
        <form onSubmit={handleAddField} className="flex gap-2 pt-1 border-t border-slate-200">
          <input
            type="text"
            className="input text-xs py-1.5 flex-1"
            placeholder="Add custom task (e.g. Dressing Change, Insulin Check, Pre-op Fasting...)"
            value={newFieldLabel}
            onChange={(e) => setNewFieldLabel(e.target.value)}
            maxLength={60}
          />
          <button
            type="submit"
            disabled={!newFieldLabel.trim()}
            className="btn btn-outline text-xs py-1.5 px-3 shrink-0 disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5 text-medteal" />
            Add Field
          </button>
        </form>

        {/* Print Wristband Trigger */}
        <button
          type="button"
          onClick={() => window.print()}
          className="btn btn-primary w-full py-2.5 text-xs font-bold shadow-sm"
        >
          <Printer className="h-4 w-4" />
          Print Wristband &amp; Shift Handover Tag
        </button>
      </div>
    </div>
  );
}
