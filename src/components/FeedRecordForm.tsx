"use client";

import {
  Activity,
  AlertTriangle,
  Camera,
  CheckCircle2,
  Cpu,
  FileText,
  FileUp,
  Globe,
  Loader2,
  Mic,
  MicOff,
  OctagonAlert,
  Plus,
  RefreshCw,
  ScanLine,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useToast } from "@/components/ToastProvider";
import CameraCaptureModal from "@/components/CameraCaptureModal";
import { compressImageToBase64 } from "@/lib/image-compress";
import {
  CATEGORIES,
  CATEGORY_LABELS,
  type BiomedicalEntity,
  type CaptureMode,
  type Category,
  type ClinicalRecord,
  type ConflictResult,
  type RecordDetails,
  type ReportValue,
  type XRayTriageResult,
} from "@/lib/types";

interface FieldDef {
  key: string;
  label: string;
  placeholder?: string;
  type?: "text" | "textarea" | "select";
  options?: string[];
}

interface CategoryForm {
  titleLabel: string;
  titlePlaceholder: string;
  fields: FieldDef[];
  sample: { label: string; title: string; values: Record<string, string>; notes?: string };
}

const FORMS: Record<Category, CategoryForm> = {
  injection: {
    titleLabel: "Injection (drug + strength)",
    titlePlaceholder: "Inj. Pantoprazole 40mg IV",
    fields: [
      { key: "dosage", label: "Dosage", placeholder: "40 mg" },
      { key: "route", label: "Route", type: "select", options: ["IV", "IM", "SC", "ID"] },
      { key: "site", label: "Site", placeholder: "Left forearm cannula" },
      { key: "notes", label: "Notes", type: "textarea", placeholder: "Given slowly over 2 minutes" },
    ],
    sample: {
      label: "Sample Injection",
      title: "Inj. Pantoprazole 40mg IV",
      values: { dosage: "40 mg", route: "IV", site: "Left forearm cannula", notes: "Given before breakfast" },
      notes: "Patient tolerated well, no pain at injection site.",
    },
  },
  medicine: {
    titleLabel: "Medicine (drug + strength)",
    titlePlaceholder: "Tab. Paracetamol 650mg",
    fields: [
      { key: "dosage", label: "Dosage", placeholder: "1 tablet" },
      { key: "route", label: "Route", type: "select", options: ["Oral", "Sublingual", "Topical", "Inhaled", "Rectal"] },
      { key: "frequency", label: "Frequency", placeholder: "TDS / SOS" },
      { key: "notes", label: "Notes", type: "textarea", placeholder: "After food" },
    ],
    sample: {
      label: "Sample Medicine",
      title: "Tab. Paracetamol 650mg",
      values: { dosage: "1 tablet", route: "Oral", frequency: "SOS for fever", notes: "Temp 101°F before dose" },
      notes: "Patient reported headache with chills.",
    },
  },
  blood_report: {
    titleLabel: "Report name",
    titlePlaceholder: "CBC Blood Report",
    fields: [
      {
        key: "results_text",
        label: "Results (Test: value, separated by commas)",
        type: "textarea",
        placeholder: "Hb: 9.2 g/dL, Platelets: 95,000, WBC: 11,200",
      },
      { key: "lab", label: "Lab", placeholder: "In-house lab" },
      { key: "notes", label: "Notes", type: "textarea", placeholder: "Fasting sample" },
    ],
    sample: {
      label: "Sample Blood Report",
      title: "CBC Blood Report",
      values: { results_text: "Hb: 9.2 g/dL, Platelets: 95,000, WBC: 11,200 /cumm", lab: "In-house lab", notes: "" },
      notes: "Sample collected at 08:30 AM. Repeat CBC advised in 24 hours.",
    },
  },
  ecg: {
    titleLabel: "ECG title",
    titlePlaceholder: "12-lead ECG",
    fields: [
      { key: "heart_rate", label: "Heart rate", placeholder: "88 bpm" },
      { key: "rhythm", label: "Rhythm", placeholder: "Normal sinus rhythm" },
      { key: "findings", label: "Findings", type: "textarea", placeholder: "No ST-T changes" },
    ],
    sample: {
      label: "Sample ECG",
      title: "12-lead ECG",
      values: { heart_rate: "88 bpm", rhythm: "Normal sinus rhythm", findings: "No ST-T changes. QTc 410 ms." },
      notes: "ECG taken during bedside rounds. Compared with baseline.",
    },
  },
  diet: {
    titleLabel: "Meal",
    titlePlaceholder: "Lunch",
    fields: [
      { key: "items", label: "Items served", placeholder: "2 roti, dal, curd" },
      { key: "intake", label: "Amount eaten", type: "select", options: ["Full", "Half", "Few bites", "Refused"] },
      { key: "notes", label: "Notes", type: "textarea", placeholder: "No nausea after meal" },
    ],
    sample: {
      label: "Sample Meal",
      title: "Lunch",
      values: { items: "2 roti, moong dal, curd", intake: "Half", notes: "Mild nausea, no vomiting" },
      notes: "Dietician advised low-salt diabetic meal.",
    },
  },
  note: {
    titleLabel: "Observation Title",
    titlePlaceholder: "Shift handover observation / General observation",
    fields: [
      { key: "observation", label: "Clinical Observation", type: "textarea", placeholder: "Patient comfortable, vitals stable..." },
      { key: "shift", label: "Shift", type: "select", options: ["Morning", "Evening", "Night", "Doctor Rounds"] },
      { key: "action_taken", label: "Action Taken / Plan", placeholder: "Continued IV fluids; monitoring vitals q4h" },
    ],
    sample: {
      label: "Sample Ward Note",
      title: "Shift handover observation",
      values: {
        observation: "Patient comfortable. BP 126/82, pulse 84, SpO2 98% on room air. No fresh complaints.",
        shift: "Evening",
        action_taken: "Routine vitals monitoring, sleep medication given as prescribed.",
      },
      notes: "Attendant informed regarding tomorrow morning fasting for blood collection.",
    },
  },
};

/** "Hb: 9.2 g/dL, Platelets: 95,000" -> { Hb: "9.2 g/dL", Platelets: "95,000" } */
function parseResults(text: string): Record<string, string> {
  const results: Record<string, string> = {};
  for (const part of text.split(/[,;\n]\s*(?=[A-Za-z])/)) {
    const idx = part.indexOf(":");
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const value = part.slice(idx + 1).trim();
    if (key && value) results[key] = value;
  }
  return results;
}

interface Pending {
  category: Category;
  title: string;
  details: RecordDetails;
}

interface Props {
  patientId: string;
  onSaved: (record: ClinicalRecord) => void;
}

export default function FeedRecordForm({ patientId, onSaved }: Props) {
  const toast = useToast();
  const [category, setCategory] = useState<Category>("injection");
  const [title, setTitle] = useState("");
  const [values, setValues] = useState<Record<string, string>>({});
  const [unstructuredNotes, setUnstructuredNotes] = useState("");
  const [recordedBy, setRecordedBy] = useState("Ward Staff");
  const [captureMode, setCaptureMode] = useState<CaptureMode>("manual");
  const [aiBanner, setAiBanner] = useState<{ message: string; thumbnail?: string } | null>(null);

  const [phase, setPhase] = useState<"idle" | "checking" | "saving">("idle");
  const [conflict, setConflict] = useState<{ result: ConflictResult; pending: Pending } | null>(null);

  // --- Voice Entry State ---
  const [isRecording, setIsRecording] = useState(false);
  const [voiceLang, setVoiceLang] = useState<"en-IN" | "hi-IN">("en-IN");
  const [transcript, setTranscript] = useState("");
  const [voiceExtracting, setVoiceExtracting] = useState(false);
  const [showVoiceBox, setShowVoiceBox] = useState(false);
  const [micError, setMicError] = useState<string | null>(null);
  const recognitionRef = useRef<any>(null);

  // --- Live Camera State ---
  const [cameraModalOpen, setCameraModalOpen] = useState(false);
  const [cameraTarget, setCameraTarget] = useState<"vial" | "report">("vial");

  // --- Vial Scan State ---
  const [scanBusy, setScanBusy] = useState(false);
  const vialFileInputRef = useRef<HTMLInputElement>(null);

  // --- Report Upload State ---
  const [showReportModal, setShowReportModal] = useState(false);
  const [reportTypeSelect, setReportTypeSelect] = useState("auto");
  const [reportUploading, setReportUploading] = useState(false);
  const [reportPreview, setReportPreview] = useState<{
    fileUrl: string | null;
    reportType: "blood_report" | "ecg" | "imaging" | "other";
    title: string;
    summary: string;
    extractedValues: ReportValue[];
    unstructuredNotes: string;
    mlImagingTriage?: XRayTriageResult;
  } | null>(null);
  const reportFileInputRef = useRef<HTMLInputElement>(null);

  // --- ML Biomedical NER State ---
  const [liveMlEntities, setLiveMlEntities] = useState<BiomedicalEntity[]>([]);
  const [nerLoading, setNerLoading] = useState(false);

  async function extractLiveNer(customText?: string) {
    const textToAnalyze =
      typeof customText === "string"
        ? customText
        : [
            title,
            ...Object.values(values),
            unstructuredNotes,
          ]
            .filter(Boolean)
            .join(". ");

    if (!textToAnalyze.trim()) return;

    setNerLoading(true);
    try {
      const res = await fetch("/api/ml/biomedical-ner", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: textToAnalyze }),
      });
      const data = await res.json();
      if (Array.isArray(data.entities) && data.entities.length > 0) {
        setLiveMlEntities(data.entities);
      }
    } catch (err) {
      console.warn("Live NER extraction error:", err);
    } finally {
      setNerLoading(false);
    }
  }

  const form = FORMS[category];
  const busy = phase !== "idle" || voiceExtracting || scanBusy || reportUploading;
  const isAdministration = category === "injection" || category === "medicine";

  // Clean up speech recognition on unmount
  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {}
      }
    };
  }, []);

  function switchCategory(next: Category) {
    setCategory(next);
    setTitle("");
    setValues({});
    setUnstructuredNotes("");
    setAiBanner(null);
    setCaptureMode("manual");
    setLiveMlEntities([]);
  }

  function quickFill(next: Category) {
    setCategory(next);
    const sample = FORMS[next].sample;
    setTitle(sample.title);
    setValues({ ...sample.values });
    setUnstructuredNotes(sample.notes || "");
    setAiBanner(null);
    setCaptureMode("manual");

    // Automatically extract ML NER entities for the sample
    const sampleText = [
      sample.title,
      ...Object.values(sample.values),
      sample.notes || "",
    ].filter(Boolean).join(". ");
    void extractLiveNer(sampleText);
  }

  function buildHybridDetails(extra?: Partial<RecordDetails>): RecordDetails {
    const structured: Record<string, unknown> = {};
    for (const [key, raw] of Object.entries(values)) {
      const val = raw.trim();
      if (!val) continue;
      if (key === "results_text") {
        const results = parseResults(val);
        if (Object.keys(results).length > 0) structured.results = results;
        else structured.values = val;
      } else {
        structured[key] = val;
      }
    }

    const details: RecordDetails = {
      structured,
      unstructured_notes: unstructuredNotes.trim() || undefined,
      capture_mode: captureMode,
      ml_entities: liveMlEntities.length > 0 ? liveMlEntities : undefined,
      ...extra,
    };
    return details;
  }

  async function save(pending: Pending, alert?: ConflictResult) {
    setPhase("saving");
    try {
      const response = await fetch("/api/records/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          patient_id: patientId,
          ...pending,
          recorded_by: recordedBy.trim() || "Ward Staff",
          ...(alert ? { ai_alert: alert.alert_message, ai_severity: alert.severity } : {}),
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not save the record.");

      onSaved(data.record as ClinicalRecord);
      setConflict(null);
      setTitle("");
      setValues({});
      setUnstructuredNotes("");
      setAiBanner(null);
      setCaptureMode("manual");
      setReportPreview(null);
      setShowReportModal(false);

      if (data.embedded === false) toast.error(data.warning ?? "Saved, but not indexed for the AI chatbot.");
      else if (alert) toast.info("Logged with the AI alert attached to the record.");
      else toast.success("Saved to the patient file and indexed for AI search.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save the record.");
    } finally {
      setPhase("idle");
    }
  }

  async function triggerSafetyCheckAndSave(pending: Pending) {
    setPhase("checking");
    let result: ConflictResult;
    try {
      const response = await fetch("/api/records/check-conflict", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ patient_id: patientId, ...pending }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Safety check failed.");
      result = data as ConflictResult;
    } catch (err) {
      toast.error(
        `Safety check could not run, so nothing was saved. ${err instanceof Error ? err.message : ""}`.trim()
      );
      setPhase("idle");
      return;
    }

    if (result.is_conflict) {
      setConflict({ result, pending });
      setPhase("idle");
      return;
    }
    if (!result.ai_available) {
      toast.info("AI check was unavailable. Only the built-in duplicate-dose rule was applied to this entry.");
    }
    await save(pending);
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (busy) return;
    const pending: Pending = { category, title: title.trim(), details: buildHybridDetails() };
    if (!pending.title) return;
    await triggerSafetyCheckAndSave(pending);
  }

  // ==========================================
  // MODE 1: Voice Entry (Web Speech API + Mic Permission Prompt)
  // ==========================================
  async function toggleVoiceRecording() {
    setMicError(null);
    setShowVoiceBox(true);

    if (isRecording) {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {}
      }
      setIsRecording(false);
      return;
    }

    // 1. Explicitly prompt for mic permission via getUserMedia
    try {
      if (navigator.mediaDevices?.getUserMedia) {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        stream.getTracks().forEach((track) => track.stop());
      }
    } catch (permErr: any) {
      console.warn("Microphone access denied:", permErr);
      setMicError(
        "Microphone permission blocked. Click the lock/settings icon in your browser URL bar (left of localhost:3000), set Microphone to 'Allow', then try again."
      );
      setIsRecording(false);
      return;
    }

    const SpeechRecognition =
      typeof window !== "undefined"
        ? (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
        : null;

    if (!SpeechRecognition) {
      setMicError(
        "Web Speech Recognition API is not supported in this browser (or disabled). You can type or paste the voice note directly in the box below."
      );
      setIsRecording(false);
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.lang = voiceLang;
      recognition.continuous = true;
      recognition.interimResults = true;

      recognition.onstart = () => {
        setIsRecording(true);
        setMicError(null);
      };

      recognition.onresult = (event: any) => {
        let currentTranscript = "";
        for (let i = 0; i < event.results.length; i++) {
          currentTranscript += event.results[i][0].transcript + " ";
        }
        setTranscript(currentTranscript.trim());
      };

      recognition.onerror = (event: any) => {
        console.error("Speech recognition error:", event.error);
        if (event.error === "not-allowed" || event.error === "permission-denied") {
          setMicError(
            "Microphone permission was blocked. Click the lock/site settings icon in your browser address bar to Allow Microphone, then retry."
          );
        } else if (event.error !== "no-speech") {
          toast.error(`Microphone error: ${event.error}`);
        }
        setIsRecording(false);
      };

      recognition.onend = () => {
        setIsRecording(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (err) {
      setMicError("Could not start microphone speech recognition. You can type in the box below.");
      setIsRecording(false);
    }
  }

  async function extractVoiceWithAi() {
    if (!transcript.trim()) {
      toast.error("Please speak or enter a voice note first.");
      return;
    }
    if (isRecording && recognitionRef.current) {
      recognitionRef.current.stop();
      setIsRecording(false);
    }

    setVoiceExtracting(true);
    try {
      const response = await fetch("/api/ai/parse-voice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ transcript }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Failed to extract details from voice note.");

      const { parsed } = data;
      setCategory(parsed.category);
      setTitle(parsed.title || "");
      setValues(parsed.structured || {});
      setUnstructuredNotes(parsed.unstructured_notes || "");
      setCaptureMode("voice");
      setAiBanner({
        message: `Extracted from Voice (${voiceLang === "hi-IN" ? "Hindi/Hinglish" : "English"}). Review & confirm below before saving.`,
      });
      setShowVoiceBox(false);
      toast.success(`Voice note mapped to ${CATEGORY_LABELS[parsed.category as Category]}. Review fields below.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Voice extraction failed.");
    } finally {
      setVoiceExtracting(false);
    }
  }

  // ==========================================
  // MODE 2: Medicine / Vial Photo Scan
  // ==========================================
  async function processVialBase64(base64: string, mimeType = "image/jpeg") {
    setScanBusy(true);
    try {
      const thumbnail = `data:${mimeType};base64,${base64}`;
      toast.info("Extracting drug details from label with Gemini Vision...");
      const response = await fetch("/api/ai/parse-medicine", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image_base64: base64, mime_type: mimeType }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not scan medicine label.");

      const { parsed } = data;
      const targetCategory = parsed.category === "injection" ? "injection" : "medicine";
      setCategory(targetCategory);
      setTitle(parsed.title || "");
      setValues({
        dosage: parsed.dosage || "",
        route: parsed.route || (targetCategory === "injection" ? "IV" : "Oral"),
        notes: parsed.notes || "",
      });
      setUnstructuredNotes(parsed.unstructured_notes || "");
      setCaptureMode("vial_scan");
      setAiBanner({
        message: `Extracted from ${parsed.category === "injection" ? "Vial" : "Medication"} label. Review & confirm below.`,
        thumbnail,
      });
      toast.success(`Scanned: ${parsed.title}. Review details before saving.`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Medicine scan failed.");
    } finally {
      setScanBusy(false);
    }
  }

  async function handleVialImageSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      toast.info("Compressing image for Gemini Vision...");
      const { base64, mimeType } = await compressImageToBase64(file, 800, 0.75);
      await processVialBase64(base64, mimeType);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Medicine scan failed.");
    } finally {
      if (vialFileInputRef.current) vialFileInputRef.current.value = "";
    }
  }

  // ==========================================
  // MODE 3: Dedicated Report Upload (A4 / PDF)
  // ==========================================
  async function processReportUpload(file: File) {
    setReportUploading(true);
    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("patient_id", patientId);
      formData.append("report_type", reportTypeSelect);

      const isImagingCandidate =
        reportTypeSelect === "imaging" ||
        file.type.startsWith("image/") ||
        file.name.toLowerCase().includes("xray") ||
        file.name.toLowerCase().includes("x-ray") ||
        file.name.toLowerCase().includes("chest");

      const parsePromise = fetch("/api/ai/parse-report", {
        method: "POST",
        body: formData,
      });

      // In parallel: run Chest X-Ray ViT Triage for imaging candidates
      const triagePromise = isImagingCandidate
        ? (async () => {
            try {
              const triageFormData = new FormData();
              triageFormData.append("file", file);
              const res = await fetch("/api/ml/xray-triage", {
                method: "POST",
                body: triageFormData,
              });
              if (res.ok) return (await res.json()) as XRayTriageResult;
            } catch (err) {
              console.warn("Non-blocking X-ray ViT triage error:", err);
            }
            return null;
          })()
        : Promise.resolve(null);

      const [parseRes, triageResult] = await Promise.all([parsePromise, triagePromise]);
      const data = await parseRes.json();
      if (!parseRes.ok) throw new Error(data.error ?? "Failed to parse report.");

      const { file_url, parsed } = data;
      setReportPreview({
        fileUrl: file_url,
        reportType: parsed.report_type || (isImagingCandidate ? "imaging" : "blood_report"),
        title: parsed.title || (isImagingCandidate ? "Chest Radiograph / Imaging" : "Clinical Diagnostic Report"),
        summary: parsed.summary || "",
        extractedValues: parsed.extracted_values || [],
        unstructuredNotes: parsed.unstructured_notes || "",
        mlImagingTriage:
          triageResult && triageResult.predictions && triageResult.predictions.length > 0
            ? triageResult
            : undefined,
      });
      toast.success("Report parsed successfully. Review the extracted table below.");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Report upload failed.");
    } finally {
      setReportUploading(false);
      if (reportFileInputRef.current) reportFileInputRef.current.value = "";
    }
  }

  async function handleReportFileSelected(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    await processReportUpload(file);
  }

  function handleCameraCaptured(base64: string) {
    if (cameraTarget === "vial") {
      void processVialBase64(base64, "image/jpeg");
    } else if (cameraTarget === "report") {
      // Convert base64 to File for report upload
      const byteChars = atob(base64);
      const byteNumbers = new Array(byteChars.length);
      for (let i = 0; i < byteChars.length; i++) {
        byteNumbers[i] = byteChars.charCodeAt(i);
      }
      const byteArray = new Uint8Array(byteNumbers);
      const blob = new Blob([byteArray], { type: "image/jpeg" });
      const file = new File([blob], `camera_report_${Date.now()}.jpg`, { type: "image/jpeg" });
      void processReportUpload(file);
    }
  }

  function handleSaveReportPreview() {
    if (!reportPreview) return;
    const cat: Category = reportPreview.reportType === "ecg" ? "ecg" : "blood_report";

    const details: RecordDetails = {
      structured: {
        summary: reportPreview.summary,
        report_type: reportPreview.reportType,
      },
      unstructured_notes: reportPreview.unstructuredNotes.trim() || undefined,
      report_values: reportPreview.extractedValues,
      file_url: reportPreview.fileUrl || undefined,
      capture_mode: "report_upload",
      ml_imaging_triage: reportPreview.mlImagingTriage,
    };

    const pending: Pending = {
      category: cat,
      title: reportPreview.title.trim(),
      details,
    };

    void triggerSafetyCheckAndSave(pending);
  }

  return (
    <section className="card p-5">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-base font-semibold">Feed Data</h2>
        <span className="flex items-center gap-1 text-xs font-medium text-medteal">
          <ShieldCheck className="h-3.5 w-3.5" />
          AI checks 24 h conflict guard before saving
        </span>
      </div>

      {/* ======================================================== */}
      {/* SMART CAPTURE BAR (Voice, Vial Scan, Upload Report)     */}
      {/* ======================================================== */}
      <div className="mt-3 rounded-lg border border-teal-200 bg-teal-50/70 p-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-teal-900">
            Smart Capture Modes:
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            {/* 1. Voice Button */}
            <button
              type="button"
              onClick={toggleVoiceRecording}
              disabled={busy}
              className={`btn px-2.5 py-1 text-xs font-semibold ${
                isRecording
                  ? "bg-alert text-white animate-pulse"
                  : "bg-white text-teal-800 border border-teal-300 hover:bg-teal-100"
              }`}
              title="Browser Speech-to-Text (Zero Audio Storage)"
            >
              {isRecording ? <MicOff className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5 text-medteal" />}
              {isRecording ? "Stop Listening" : "Voice Entry"}
            </button>

            {/* 2. Vial / Medicine Scan Button */}
            <input
              type="file"
              ref={vialFileInputRef}
              onChange={handleVialImageSelected}
              accept="image/*"
              className="hidden"
            />
            <button
              type="button"
              onClick={() => {
                setCameraTarget("vial");
                setCameraModalOpen(true);
              }}
              disabled={busy}
              className="btn border border-teal-300 bg-white px-2.5 py-1 text-xs font-semibold text-teal-800 hover:bg-teal-100"
              title="Open live camera or upload photo to scan medication"
            >
              {scanBusy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Camera className="h-3.5 w-3.5 text-indigo-600" />}
              Scan Vial / Med
            </button>

            {/* 3. Upload Report Button */}
            <button
              type="button"
              onClick={() => setShowReportModal(true)}
              disabled={busy}
              className="btn border border-teal-300 bg-white px-2.5 py-1 text-xs font-semibold text-teal-800 hover:bg-teal-100"
              title="Upload lab report photo or digital PDF via Gemini Vision"
            >
              <FileUp className="h-3.5 w-3.5 text-amber-600" />
              Upload Report
            </button>
          </div>
        </div>

        {/* Live Voice Recording Sub-Panel */}
        {showVoiceBox && (
          <div className="mt-2.5 rounded-md border border-teal-200 bg-white p-3 shadow-sm">
            {micError && (
              <div className="mb-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                <div className="flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
                  <div>
                    <p className="font-semibold text-amber-950">Microphone Permission Notice</p>
                    <p className="mt-0.5">{micError}</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={toggleVoiceRecording}
                        className="btn bg-amber-600 text-white hover:bg-amber-700 py-1 px-2.5 text-[11px] font-semibold"
                      >
                        <RefreshCw className="h-3 w-3" />
                        Allow &amp; Retry Mic
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}
            <div className="flex items-center justify-between text-xs">
              <span className="flex items-center gap-1.5 font-semibold text-teal-900">
                <span className="h-2 w-2 rounded-full bg-red-500 animate-ping" />
                {isRecording ? "Listening to ward staff..." : "Recording paused"}
              </span>
              <div className="flex items-center gap-1">
                <Globe className="h-3.5 w-3.5 text-slate-400" />
                <select
                  value={voiceLang}
                  onChange={(e) => setVoiceLang(e.target.value as any)}
                  className="rounded border border-slate-300 bg-white px-1.5 py-0.5 text-[11px] text-slate-700"
                  disabled={isRecording}
                >
                  <option value="en-IN">English (India)</option>
                  <option value="hi-IN">Hindi / Hinglish</option>
                </select>
                <button
                  type="button"
                  onClick={() => setShowVoiceBox(false)}
                  className="ml-1 text-slate-400 hover:text-slate-600"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <textarea
              value={transcript}
              onChange={(e) => setTranscript(e.target.value)}
              placeholder="Live transcript appears here... (e.g., 'Inj Pantop 40 IV de diya, patient ko subah se mild nausea tha')"
              className="input mt-2 min-h-[60px] text-xs font-medium text-slate-800"
            />

            <div className="mt-2 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setTranscript("")}
                className="btn btn-outline py-1 text-xs"
                disabled={voiceExtracting || !transcript}
              >
                Clear
              </button>
              <button
                type="button"
                onClick={extractVoiceWithAi}
                className="btn btn-primary py-1 text-xs"
                disabled={voiceExtracting || !transcript.trim()}
              >
                {voiceExtracting && <Loader2 className="h-3 w-3 animate-spin" />}
                Extract with AI
              </button>
            </div>
          </div>
        )}
      </div>

      {/* AI Extraction Banner (Human-In-The-Loop Safety Preview) */}
      {aiBanner && (
        <div className="mt-3 flex items-start justify-between gap-3 rounded-lg border border-teal-300 bg-teal-50 p-3 text-sm text-teal-950">
          <div className="flex items-start gap-2.5">
            {aiBanner.thumbnail ? (
              <img
                src={aiBanner.thumbnail}
                alt="Scanned item thumbnail"
                className="h-12 w-12 rounded object-cover border border-teal-200 shadow-sm"
              />
            ) : (
              <Sparkles className="mt-0.5 h-5 w-5 text-medteal shrink-0" />
            )}
            <div>
              <p className="font-semibold text-teal-900">AI Extracted — Review & Confirm Save</p>
              <p className="text-xs text-teal-800 mt-0.5">{aiBanner.message}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setAiBanner(null)}
            className="text-teal-700 hover:text-teal-900"
            title="Dismiss banner"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Category Tabs */}
      <div className="mt-3 flex flex-wrap gap-1.5">
        {CATEGORIES.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => switchCategory(c)}
            disabled={busy}
            className={`rounded-full border px-3 py-1 text-xs font-semibold transition ${
              c === category
                ? "border-medteal bg-medteal text-white"
                : "border-slate-300 bg-white text-slate-600 hover:border-medteal hover:text-medteal"
            }`}
          >
            {CATEGORY_LABELS[c]}
          </button>
        ))}
      </div>

      {/* Quick Fill Sample */}
      <div className="mt-3 flex flex-wrap items-center gap-1.5 rounded-lg bg-slate-50 px-3 py-2">
        <span className="flex items-center gap-1 text-xs font-semibold text-slate-500">
          <Sparkles className="h-3.5 w-3.5" />
          Quick Fill Sample:
        </span>
        {CATEGORIES.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => quickFill(c)}
            disabled={busy}
            className="rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-navy hover:border-medteal hover:text-medteal"
          >
            {FORMS[c].sample.label}
          </button>
        ))}
      </div>

      {/* Main Clinical Entry Form */}
      <form onSubmit={handleSubmit} className="mt-4 space-y-3">
        <div>
          <label className="label" htmlFor="feed-title">
            {form.titleLabel} *
          </label>
          <input
            id="feed-title"
            className="input"
            placeholder={form.titlePlaceholder}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            maxLength={200}
            required
          />
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          {form.fields.map((field) => {
            const id = `feed-${field.key}`;
            const value = values[field.key] ?? "";
            const onChange = (v: string) => setValues((prev) => ({ ...prev, [field.key]: v }));
            return (
              <div key={field.key} className={field.type === "textarea" ? "sm:col-span-2" : ""}>
                <label className="label" htmlFor={id}>
                  {field.label}
                </label>
                {field.type === "textarea" ? (
                  <textarea
                    id={id}
                    className="input min-h-[64px]"
                    placeholder={field.placeholder}
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    maxLength={1500}
                  />
                ) : field.type === "select" ? (
                  <select id={id} className="input" value={value} onChange={(e) => onChange(e.target.value)}>
                    <option value="">Select</option>
                    {field.options?.map((option) => (
                      <option key={option}>{option}</option>
                    ))}
                  </select>
                ) : (
                  <input
                    id={id}
                    className="input"
                    placeholder={field.placeholder}
                    value={value}
                    onChange={(e) => onChange(e.target.value)}
                    maxLength={300}
                  />
                )}
              </div>
            );
          })}
        </div>

        {/* STEP 6: Hybrid Open / Unstructured Details on EVERY tab */}
        <div>
          <label className="label" htmlFor="feed-unstructured-notes">
            Additional / Unstructured Details (Open Notes)
          </label>
          <textarea
            id="feed-unstructured-notes"
            className="input min-h-[60px]"
            placeholder="Any extra observation, subtle symptom, patient complaint, or open context..."
            value={unstructuredNotes}
            onChange={(e) => setUnstructuredNotes(e.target.value)}
            maxLength={2500}
          />
          <p className="mt-1 text-[11px] text-slate-500">
            Everything written here is indexed in the vector store so the Clinical Assistant can answer questions about it.
          </p>
        </div>

        <div>
          <label className="label" htmlFor="feed-recorded-by">
            Recorded by
          </label>
          <input
            id="feed-recorded-by"
            className="input"
            placeholder="Nurse Anita (Night shift)"
            value={recordedBy}
            onChange={(e) => setRecordedBy(e.target.value)}
            maxLength={80}
          />
        </div>

        {/* Live Biomedical NER Preview & Trigger */}
        <div className="rounded-lg border border-slate-200 bg-slate-50/80 p-3 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-slate-700 text-[11px]">
              <Cpu className="h-3.5 w-3.5 text-medteal" />
              Biomedical ML (d4data/biomedical-ner-all)
            </span>
            <button
              type="button"
              onClick={() => void extractLiveNer()}
              disabled={nerLoading || !title.trim()}
              className="inline-flex items-center gap-1 rounded bg-white px-2 py-1 text-[11px] font-semibold text-slate-700 border border-slate-200 hover:bg-slate-100 disabled:opacity-50 transition"
            >
              {nerLoading ? (
                <Loader2 className="h-3 w-3 animate-spin text-medteal" />
              ) : (
                <Sparkles className="h-3 w-3 text-medteal" />
              )}
              Preview NER Tags
            </button>
          </div>

          {liveMlEntities.length > 0 ? (
            <div className="mt-2 flex flex-wrap gap-1.5 pt-2 border-t border-slate-200/80">
              {liveMlEntities.map((ent, i) => {
                const isMed = ent.label.toLowerCase() === "medication" || ent.label.toLowerCase() === "dosage";
                const isDisease =
                  ent.label.toLowerCase().includes("disease") ||
                  ent.label.toLowerCase().includes("symptom") ||
                  ent.label.toLowerCase().includes("disorder");

                const badgeStyle = isMed
                  ? "bg-teal-50 text-teal-800 border-teal-200"
                  : isDisease
                  ? "bg-rose-50 text-rose-800 border-rose-200"
                  : "bg-slate-100 text-slate-700 border-slate-200";

                return (
                  <span
                    key={i}
                    className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[11px] font-medium ${badgeStyle}`}
                    title={`Label: ${ent.label} · Confidence: ${Math.round(ent.score * 100)}%`}
                  >
                    <span className="opacity-70 text-[10px] uppercase font-bold">{ent.label}:</span>
                    <span className="font-semibold">{ent.word}</span>
                    <span className="opacity-60 text-[10px] font-mono">({Math.round(ent.score * 100)}%)</span>
                  </span>
                );
              })}
            </div>
          ) : (
            <p className="mt-1 text-[11px] text-slate-500">
              Auto-extracts Medications, Dosages, Signs &amp; Symptoms from input into structured tags on save.
            </p>
          )}
        </div>

        <button type="submit" className="btn btn-primary w-full py-2.5" disabled={busy || !title.trim()}>
          {busy && <Loader2 className="h-4 w-4 animate-spin" />}
          {phase === "checking" ? "Running AI safety check…" : phase === "saving" ? "Saving…" : "Check & Save Record"}
        </button>
      </form>

      {/* ======================================================== */}
      {/* MODE 3: Upload Report Modal & Editable Preview Table     */}
      {/* ======================================================== */}
      {showReportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/60 p-4">
          <div className="w-full max-w-3xl overflow-hidden rounded-xl bg-white shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3 bg-slate-50">
              <div className="flex items-center gap-2">
                <FileUp className="h-5 w-5 text-medteal" />
                <h3 className="font-bold text-slate-900">Upload Clinical / Diagnostic Report</h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowReportModal(false);
                  setReportPreview(null);
                }}
                className="text-slate-400 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-5 max-h-[80vh] overflow-y-auto space-y-4">
              {!reportPreview ? (
                <>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label className="label">Report Type Hint</label>
                      <select
                        className="input"
                        value={reportTypeSelect}
                        onChange={(e) => setReportTypeSelect(e.target.value)}
                        disabled={reportUploading}
                      >
                        <option value="auto">Auto-Detect (Recommended)</option>
                        <option value="blood_report">Blood Report / Lab Work</option>
                        <option value="ecg">12-Lead ECG</option>
                        <option value="imaging">X-Ray / CT / Ultrasound</option>
                        <option value="other">Other Diagnostic Report</option>
                      </select>
                    </div>
                    <div>
                      <label className="label">Select Input Method</label>
                      <div className="flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setCameraTarget("report");
                            setCameraModalOpen(true);
                          }}
                          disabled={reportUploading}
                          className="btn border border-teal-300 bg-teal-50 px-3 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-100 flex-1 flex items-center justify-center gap-1.5"
                        >
                          <Camera className="h-4 w-4 text-medteal" />
                          Snap with Camera
                        </button>
                        <button
                          type="button"
                          onClick={() => reportFileInputRef.current?.click()}
                          disabled={reportUploading}
                          className="btn btn-outline py-2 px-3 text-xs flex-1 flex items-center justify-center gap-1.5"
                        >
                          <Upload className="h-4 w-4 text-slate-600" />
                          Choose A4 / PDF
                        </button>
                      </div>
                      <input
                        type="file"
                        ref={reportFileInputRef}
                        onChange={handleReportFileSelected}
                        accept="image/*,application/pdf"
                        className="hidden"
                        disabled={reportUploading}
                      />
                    </div>
                  </div>

                  {reportUploading && (
                    <div className="flex flex-col items-center justify-center p-8 text-center text-sm text-slate-600">
                      <Loader2 className="h-8 w-8 animate-spin text-medteal" />
                      <p className="mt-3 font-semibold text-slate-800">
                        Uploading to Storage & Parsing Lab Tables with Gemini Vision...
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Extracting metric values, units, reference ranges, and abnormal indicators.
                      </p>
                    </div>
                  )}
                </>
              ) : (
                /* Editable Report Preview Screen */
                <div className="space-y-4">
                  <div className="rounded-lg border border-teal-200 bg-teal-50 p-3 text-xs text-teal-900">
                    <span className="font-semibold">Human-in-the-Loop Review:</span> Verify or edit any value below
                    before committing to the patient file. Abnormal results are highlighted.
                  </div>

                  <div>
                    <label className="label">Report Title</label>
                    <input
                      className="input"
                      value={reportPreview.title}
                      onChange={(e) =>
                        setReportPreview({ ...reportPreview, title: e.target.value })
                      }
                    />
                  </div>

                  {reportPreview.summary && (
                    <div className="rounded border border-slate-200 bg-slate-50 p-3 text-xs">
                      <p className="font-semibold text-slate-700">AI Clinical Summary:</p>
                      <p className="mt-0.5 text-slate-800">{reportPreview.summary}</p>
                    </div>
                  )}

                  {/* ML Imaging Triage (ViT) Card */}
                  {reportPreview.mlImagingTriage &&
                    reportPreview.mlImagingTriage.predictions &&
                    reportPreview.mlImagingTriage.predictions.length > 0 && (
                      <div className="rounded-lg border border-slate-200 bg-slate-50/90 p-3.5 text-xs shadow-sm">
                        <div className="flex flex-wrap items-center justify-between gap-1.5 border-b border-slate-200 pb-2">
                          <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                            <Activity className="h-3.5 w-3.5 text-medteal" />
                            <span>ML Imaging Triage (ViT)</span>
                            <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-mono text-slate-600">
                              vit-finetuned-chest-xray-pneumonia
                            </span>
                          </div>
                          {reportPreview.mlImagingTriage.is_high_risk ? (
                            <span className="inline-flex items-center gap-1 rounded bg-red-100 px-2 py-0.5 text-[11px] font-bold text-red-700 border border-red-300 animate-pulse">
                              <AlertTriangle className="h-3 w-3" />
                              High Risk Alert: Pneumonia
                            </span>
                          ) : (
                            <span className="rounded bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 border border-emerald-200">
                              Normal Screening
                            </span>
                          )}
                        </div>

                        {/* Probability bars */}
                        <div className="mt-2.5 space-y-1.5">
                          {reportPreview.mlImagingTriage.predictions.map((pred) => {
                            const pct = Math.round(pred.score * 100);
                            const isPneumonia = pred.label.toUpperCase().includes("PNEUMONIA");
                            return (
                              <div key={pred.label} className="space-y-0.5">
                                <div className="flex justify-between text-[11px] font-medium text-slate-700">
                                  <span>{pred.label}</span>
                                  <span className="font-mono font-semibold">{pct}%</span>
                                </div>
                                <div className="h-2 w-full rounded-full bg-slate-200 overflow-hidden">
                                  <div
                                    className={`h-full rounded-full ${
                                      isPneumonia && pct > 70
                                        ? "bg-red-500"
                                        : isPneumonia
                                        ? "bg-amber-500"
                                        : "bg-emerald-500"
                                    }`}
                                    style={{ width: `${pct}%` }}
                                  />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                        <p className="mt-2 text-[10px] text-slate-500 italic">
                          AI triage aid — requires clinician confirmation.
                        </p>
                      </div>
                    )}

                  {/* Extracted Lab Values Table */}
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="label mb-0">Extracted Values Table</label>
                      <button
                        type="button"
                        onClick={() => {
                          const newRow: ReportValue = {
                            test: "",
                            value: "",
                            unit: "",
                            reference_range: "",
                            status: "normal",
                          };
                          setReportPreview({
                            ...reportPreview,
                            extractedValues: [...reportPreview.extractedValues, newRow],
                          });
                        }}
                        className="btn btn-outline py-0.5 px-2 text-[11px]"
                      >
                        <Plus className="h-3 w-3" />
                        Add Row
                      </button>
                    </div>

                    <div className="overflow-x-auto rounded-lg border border-slate-200">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 text-[11px] font-semibold uppercase text-slate-500">
                          <tr>
                            <th className="px-2.5 py-2">Test Name</th>
                            <th className="px-2.5 py-2">Value</th>
                            <th className="px-2.5 py-2">Unit</th>
                            <th className="px-2.5 py-2">Reference Range</th>
                            <th className="px-2.5 py-2">Status</th>
                            <th className="px-2.5 py-2 w-8"></th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {reportPreview.extractedValues.map((row, idx) => {
                            const isAbnormal = row.status === "abnormal";
                            return (
                              <tr key={idx} className={isAbnormal ? "bg-red-50/70" : ""}>
                                <td className="p-1.5">
                                  <input
                                    className="input py-1 text-xs"
                                    value={row.test}
                                    onChange={(e) => {
                                      const next = [...reportPreview.extractedValues];
                                      next[idx].test = e.target.value;
                                      setReportPreview({ ...reportPreview, extractedValues: next });
                                    }}
                                  />
                                </td>
                                <td className="p-1.5">
                                  <input
                                    className="input py-1 text-xs font-semibold"
                                    value={row.value}
                                    onChange={(e) => {
                                      const next = [...reportPreview.extractedValues];
                                      next[idx].value = e.target.value;
                                      setReportPreview({ ...reportPreview, extractedValues: next });
                                    }}
                                  />
                                </td>
                                <td className="p-1.5">
                                  <input
                                    className="input py-1 text-xs"
                                    value={row.unit || ""}
                                    placeholder="e.g. g/dL"
                                    onChange={(e) => {
                                      const next = [...reportPreview.extractedValues];
                                      next[idx].unit = e.target.value;
                                      setReportPreview({ ...reportPreview, extractedValues: next });
                                    }}
                                  />
                                </td>
                                <td className="p-1.5">
                                  <input
                                    className="input py-1 text-xs"
                                    value={row.reference_range || ""}
                                    placeholder="e.g. 13-17"
                                    onChange={(e) => {
                                      const next = [...reportPreview.extractedValues];
                                      next[idx].reference_range = e.target.value;
                                      setReportPreview({ ...reportPreview, extractedValues: next });
                                    }}
                                  />
                                </td>
                                <td className="p-1.5">
                                  <select
                                    className={`input py-1 text-xs font-bold ${
                                      isAbnormal ? "text-alert bg-red-50" : "text-emerald-700"
                                    }`}
                                    value={row.status}
                                    onChange={(e) => {
                                      const next = [...reportPreview.extractedValues];
                                      next[idx].status = e.target.value as "normal" | "abnormal";
                                      setReportPreview({ ...reportPreview, extractedValues: next });
                                    }}
                                  >
                                    <option value="normal">Normal</option>
                                    <option value="abnormal">Abnormal</option>
                                  </select>
                                </td>
                                <td className="p-1.5 text-center">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const next = reportPreview.extractedValues.filter((_, i) => i !== idx);
                                      setReportPreview({ ...reportPreview, extractedValues: next });
                                    }}
                                    className="text-slate-400 hover:text-red-600"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div>
                    <label className="label">Doctor Remarks / Unstructured Notes</label>
                    <textarea
                      className="input min-h-[60px]"
                      value={reportPreview.unstructuredNotes}
                      onChange={(e) =>
                        setReportPreview({ ...reportPreview, unstructuredNotes: e.target.value })
                      }
                      placeholder="Doctor impressions, clinical remarks, or notes outside the table..."
                    />
                  </div>

                  {reportPreview.fileUrl && (
                    <div className="text-xs text-slate-500">
                      Uploaded file:{" "}
                      <a
                        href={reportPreview.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-medteal underline font-semibold"
                      >
                        View file in new tab
                      </a>
                    </div>
                  )}

                  <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                    <button
                      type="button"
                      onClick={() => setReportPreview(null)}
                      className="btn btn-outline py-2"
                      disabled={busy}
                    >
                      Back / Upload Another
                    </button>
                    <button
                      type="button"
                      onClick={handleSaveReportPreview}
                      className="btn btn-primary py-2 px-5"
                      disabled={busy || !reportPreview.title.trim()}
                    >
                      {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                      {phase === "checking"
                        ? "Running Safety Check…"
                        : phase === "saving"
                        ? "Saving…"
                        : "Confirm & Save Report"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Hard Red Safety Conflict Alert Modal */}
      {conflict && (
        <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-red-950/70 p-4">
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="conflict-title"
            className="w-full max-w-lg overflow-hidden rounded-xl border-4 border-alert bg-white shadow-2xl"
          >
            <div className="flex items-center gap-3 bg-alert px-5 py-4 text-white">
              <OctagonAlert className="h-9 w-9 shrink-0" />
              <div>
                <p className="text-xs font-bold uppercase tracking-widest opacity-90">
                  {conflict.result.severity === "critical" ? "Critical safety alert" : "Safety warning"}
                </p>
                <h3 id="conflict-title" className="text-xl font-bold leading-tight">
                  {isAdministration ? "Stop — do not administer yet" : "Review before saving"}
                </h3>
              </div>
            </div>

            <div className="space-y-4 p-5">
              <p className="text-base font-semibold leading-snug text-red-900">{conflict.result.alert_message}</p>

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm">
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Entry being logged</p>
                <p className="mt-0.5 font-semibold">{conflict.pending.title}</p>
              </div>

              {conflict.result.suggestion && (
                <div className="text-sm">
                  <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Suggested action</p>
                  <p className="mt-0.5 text-slate-700">{conflict.result.suggestion}</p>
                </div>
              )}

              <div className="space-y-2 pt-1">
                <button
                  type="button"
                  className="btn btn-navy w-full py-3 text-base"
                  onClick={() => {
                    setConflict(null);
                    toast.info(isAdministration ? "Administration cancelled. Nothing was logged." : "Entry discarded. Nothing was logged.");
                  }}
                  disabled={busy}
                  autoFocus
                >
                  {isAdministration ? "Cancel Administration (Recommended)" : "Discard Entry"}
                </button>
                <button
                  type="button"
                  className="btn w-full border border-alert bg-white text-alert hover:bg-red-50"
                  onClick={() => save(conflict.pending, conflict.result)}
                  disabled={busy}
                >
                  {busy && <Loader2 className="h-4 w-4 animate-spin" />}
                  {isAdministration ? "Override & Log Anyway" : "Save with Alert Attached"}
                </button>
                <p className="text-center text-xs text-slate-500">
                  An override is saved with this alert attached and appears under AI Safety Alerts.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
      {/* Live Camera Capture Modal */}
      <CameraCaptureModal
        open={cameraModalOpen}
        onClose={() => setCameraModalOpen(false)}
        onCapture={handleCameraCaptured}
        title={cameraTarget === "vial" ? "Scan Medicine / Vial Label" : "Snap Clinical Report Photo"}
        description={
          cameraTarget === "vial"
            ? "Position the injection vial, medicine box, or tablet strip in view and capture."
            : "Position the A4 lab report or ECG page flat and clearly illuminated."
        }
        maxDimension={cameraTarget === "vial" ? 800 : 1200}
      />
    </section>
  );
}
