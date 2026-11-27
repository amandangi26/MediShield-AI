"use client";

import {
  Activity,
  AlertTriangle,
  ClipboardList,
  ExternalLink,
  FileText,
  FlaskConical,
  Mic,
  Pill,
  ScanLine,
  ShieldAlert,
  StickyNote,
  Syringe,
  Upload,
  Utensils,
  type LucideIcon,
} from "lucide-react";
import { useMemo, useState } from "react";
import { formatTimestamp, humanizeKey } from "@/lib/format";
import {
  CATEGORY_LABELS,
  type Category,
  type ClinicalRecord,
  type ReportValue,
} from "@/lib/types";

type TabId = "all" | "reports" | "meds" | "diet" | "alerts";

const TABS: { id: TabId; label: string; match: (r: ClinicalRecord) => boolean }[] = [
  { id: "all", label: "All", match: () => true },
  { id: "reports", label: "Reports", match: (r) => r.category === "blood_report" || r.category === "ecg" },
  { id: "meds", label: "Medications & Injections", match: (r) => r.category === "injection" || r.category === "medicine" },
  { id: "diet", label: "Diet & Ward Notes", match: (r) => r.category === "diet" || r.category === "note" },
  { id: "alerts", label: "AI Safety Alerts", match: (r) => !!r.ai_severity && r.ai_severity !== "none" },
];

const ICONS: Record<Category, LucideIcon> = {
  injection: Syringe,
  medicine: Pill,
  blood_report: FlaskConical,
  ecg: Activity,
  diet: Utensils,
  note: StickyNote,
};

const EMPTY_TEXT: Record<TabId, string> = {
  all: "No records yet. Use Feed Data to log the first entry.",
  reports: "No blood reports or ECGs recorded.",
  meds: "No medicines or injections recorded.",
  diet: "No meals or ward notes recorded.",
  alerts: "No AI safety alerts on this patient's file.",
};

/** Keys shown as badges on medication cards instead of in the detail list. */
const BADGE_KEYS = ["dosage", "route", "frequency"];

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function display(value: unknown): string {
  if (value === null || value === undefined) return "—";
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  return JSON.stringify(value);
}

function RecordCard({ record }: { record: ClinicalRecord }) {
  const Icon = ICONS[record.category] ?? ClipboardList;
  const rawDetails = isPlainObject(record.details) ? record.details : {};
  
  // Unpack hybrid schema
  const structured = isPlainObject(rawDetails.structured) ? rawDetails.structured : rawDetails;
  const unstructuredNotes = typeof rawDetails.unstructured_notes === "string" ? rawDetails.unstructured_notes : null;
  const reportValues = Array.isArray(rawDetails.report_values) ? (rawDetails.report_values as ReportValue[]) : [];
  const fileUrl = typeof rawDetails.file_url === "string" ? rawDetails.file_url : null;
  const captureMode = typeof rawDetails.capture_mode === "string" ? rawDetails.capture_mode : null;

  const isMed = record.category === "injection" || record.category === "medicine";
  const hasAlert = !!record.ai_severity && record.ai_severity !== "none";

  const metrics = isPlainObject(structured.results) ? Object.entries(structured.results) : [];
  const badges = isMed ? BADGE_KEYS.filter((k) => structured[k]).map((k) => display(structured[k])) : [];

  const ignoredKeys = new Set([
    "results",
    "structured",
    "unstructured_notes",
    "extra_attributes",
    "raw_input",
    "report_values",
    "file_url",
    "capture_mode",
    ...(isMed ? BADGE_KEYS : []),
  ]);

  const rest = Object.entries(structured).filter(
    ([key, value]) => !ignoredKeys.has(key) && value !== "" && value !== null && value !== undefined
  );

  return (
    <li className={`rounded-lg border bg-white p-4 ${hasAlert ? "border-red-300" : "border-slate-200"}`}>
      <div className="flex items-start gap-3">
        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-teal-50 text-medteal">
          <Icon className="h-4 w-4" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h3 className="font-semibold leading-snug">{record.title}</h3>
            {badges.map((badge) => (
              <span key={badge} className="rounded-full bg-teal-50 px-2 py-0.5 text-xs font-semibold text-medteal">
                {badge}
              </span>
            ))}
            {captureMode && captureMode !== "manual" && (
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                {captureMode === "voice" && <Mic className="h-3 w-3 text-teal-600" />}
                {captureMode === "vial_scan" && <ScanLine className="h-3 w-3 text-indigo-600" />}
                {captureMode === "report_upload" && <FileText className="h-3 w-3 text-amber-600" />}
                {captureMode.replace("_", " ")}
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            <span className="font-mono font-semibold text-slate-700">{formatTimestamp(record.created_at)}</span>
            {" · "}
            {CATEGORY_LABELS[record.category] ?? record.category}
            {" · "}
            {record.recorded_by || "Ward Staff"}
          </p>

          {metrics.length > 0 && (
            <dl className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {metrics.map(([key, value]) => (
                <div key={key} className="rounded-md border border-slate-200 bg-slate-50 px-3 py-2">
                  <dt className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{key}</dt>
                  <dd className="text-sm font-semibold">{display(value)}</dd>
                </div>
              ))}
            </dl>
          )}

          {/* Extracted Lab / Diagnostic Report Values Table */}
          {reportValues.length > 0 && (
            <div className="mt-3 overflow-x-auto rounded-lg border border-slate-200">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-3 py-2">Test / Metric</th>
                    <th className="px-3 py-2">Result</th>
                    <th className="px-3 py-2">Unit</th>
                    <th className="px-3 py-2">Reference Range</th>
                    <th className="px-3 py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {reportValues.map((rv, idx) => {
                    const isAbnormal = rv.status === "abnormal";
                    return (
                      <tr key={idx} className={isAbnormal ? "bg-red-50/60 text-red-950 font-medium" : "hover:bg-slate-50"}>
                        <td className="px-3 py-2 font-medium">{rv.test}</td>
                        <td className="px-3 py-2 font-mono font-semibold">{rv.value}</td>
                        <td className="px-3 py-2 text-slate-500">{rv.unit || "—"}</td>
                        <td className="px-3 py-2 text-slate-500">{rv.reference_range || "—"}</td>
                        <td className="px-3 py-2">
                          <span
                            className={`inline-flex items-center gap-0.5 rounded px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                              isAbnormal
                                ? "bg-red-100 text-red-700 border border-red-200"
                                : "bg-emerald-50 text-emerald-700"
                            }`}
                          >
                            {isAbnormal && <AlertTriangle className="h-2.5 w-2.5" />}
                            {rv.status}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          {/* Rest of structured attributes */}
          {rest.length > 0 && (
            <dl className="mt-2 space-y-0.5 text-sm">
              {rest.map(([key, value]) => (
                <div key={key} className="flex gap-2">
                  <dt className="shrink-0 text-slate-500">{humanizeKey(key)}:</dt>
                  <dd className="min-w-0 break-words">{display(value)}</dd>
                </div>
              ))}
            </dl>
          )}

          {/* Open / Unstructured Clinical Notes */}
          {unstructuredNotes && (
            <div className="mt-2 rounded-md border border-slate-200 bg-slate-50/70 p-2.5 text-xs text-slate-700">
              <span className="font-semibold text-slate-900">Notes / Open Observations:</span>{" "}
              {unstructuredNotes}
            </div>
          )}

          {/* Original File Link (PDF or A4 scan) */}
          {fileUrl && (
            <div className="mt-2.5">
              <a
                href={fileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-medteal hover:underline"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                View Original Uploaded Report
              </a>
            </div>
          )}

          {hasAlert && (
            <div className="mt-3 flex gap-2 rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-900">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-alert" />
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-alert">
                  AI {record.ai_severity === "critical" ? "critical alert" : "warning"} — logged with override
                </p>
                <p className="mt-0.5">{record.ai_alert}</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </li>
  );
}

export default function SectionedRecordsView({ records }: { records: ClinicalRecord[] }) {
  const [tab, setTab] = useState<TabId>("all");

  const counts = useMemo(() => {
    const result = {} as Record<TabId, number>;
    for (const t of TABS) result[t.id] = records.filter(t.match).length;
    return result;
  }, [records]);

  const active = TABS.find((t) => t.id === tab) ?? TABS[0];
  const visible = records.filter(active.match);

  return (
    <section className="card">
      <div className="flex gap-1 overflow-x-auto border-b border-slate-200 px-2 pt-2" role="tablist">
        {TABS.map((t) => {
          const selected = t.id === tab;
          const isAlertTab = t.id === "alerts" && counts.alerts > 0;
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setTab(t.id)}
              className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap border-b-2 px-3 py-2 text-sm font-semibold transition ${
                selected ? "border-medteal text-medteal" : "border-transparent text-slate-500 hover:text-navy"
              }`}
            >
              {t.label}
              <span
                className={`rounded-full px-1.5 py-0.5 text-[11px] ${
                  isAlertTab ? "bg-alert text-white" : "bg-slate-100 text-slate-600"
                }`}
              >
                {counts[t.id]}
              </span>
            </button>
          );
        })}
      </div>

      <div className="p-4">
        {visible.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500">{EMPTY_TEXT[tab]}</p>
        ) : (
          <ul className="space-y-3">
            {visible.map((record) => (
              <RecordCard key={record.id} record={record} />
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
