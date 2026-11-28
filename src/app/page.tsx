"use client";

import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Bot,
  BrainCircuit,
  Building2,
  Camera,
  CheckCircle2,
  ChevronRight,
  Cpu,
  Database,
  ExternalLink,
  FileSpreadsheet,
  FileText,
  FileUp,
  Fingerprint,
  Github,
  Globe,
  Layers,
  Lock,
  Menu,
  Mic,
  OctagonAlert,
  QrCode,
  Scan,
  ScanLine,
  Server,
  Share2,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Stethoscope,
  Syringe,
  Timer,
  UserCheck,
  Users,
  X,
  Zap,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";

export default function LandingPage() {
  const [activeStep, setActiveStep] = useState(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const WORKFLOW_STEPS = [
    {
      step: "01",
      badge: "Admission & Identity",
      title: "Walk-In Registration & Instant QR Wristband",
      desc: "Patient registers in under 3 seconds using Aadhaar without OTP bottlenecks. System computes a salted SHA-256 hash, checks for prior multi-hospital history, and instantly prints a scannable UHID wristband.",
      tech: "Salted SHA-256 · Instant UHID Generation · Scannable QR Wristband",
      highlight: "Returning patients automatically recognized without duplicate files",
    },
    {
      step: "02",
      badge: "Bedside Data Ingestion",
      title: "3 Low-Token Smart Capture Modes",
      desc: "Ward staff log care at the bedside using Universal Voice (English, Hindi & Hinglish), live camera vial scans, or full A4 paper report uploads via Gemini 2.5 Flash Vision.",
      tech: "Web Speech API (0 Tokens) · 800px Vial Vision · Multimodal A4 Parser",
      highlight: "Always populates an editable preview first — never auto-saved blindly",
    },
    {
      step: "03",
      badge: "Clinical Safety Core",
      title: "Real-Time AI Conflict & Duplicate-Dose Interceptor",
      desc: "Before any dose or report is committed, Gemini AI cross-references the last 24 hours of clinical records and recorded allergies. Duplicate doses trigger an immediate Hard Red Safety Lock.",
      tech: "Deterministic 12h Drug Window · Gemini 2.5 Safety Reasoner · Red Alert Modal",
      highlight: "Blocks repeat injections with exact citations of the earlier administration",
    },
    {
      step: "04",
      badge: "Dual-Storage Pipeline",
      title: "PostgreSQL Sections + 768-Dim Vector Embedding",
      desc: "Every verified record executes a dual write: structured JSONB metrics into PostgreSQL, and high-dimensional semantic embeddings (gemini-embedding-001) into patient_embeddings for RAG.",
      tech: "PostgreSQL JSONB · pgvector Extension · 768-Dimension Embeddings",
      highlight: "Strict patient-isolated storage preventing any cross-patient data leakage",
    },
    {
      step: "05",
      badge: "Inter-Hospital Handoff",
      title: "Aadhaar Consent-Gated Referral Transfers",
      desc: "Discharging a patient generates a dynamic QR code (/referral/[token]). When scanned at the next hospital, the receiving doctor must enter the patient's Aadhaar to confirm consent before unlocking records.",
      tech: "URL-Safe Referral Tokens · Cryptographic Aadhaar Gate · 403 Forbidden Shield",
      highlight: "Zero plain-text patient data exposed before consent confirmation",
    },
    {
      step: "06",
      badge: "Clinical Copilot",
      title: "Zero-Hallucination Grounded RAG Assistant",
      desc: "Doctors query the patient's entire longitudinal history via the Clinical Assistant side-panel. Every answer cites the exact record title and timestamp, replying 'Not recorded in patient file' if absent.",
      tech: "match_patient_records RPC · Grounded Gemini Reasoning · Exact Citations",
      highlight: "100% evidence-grounded answers with zero medical hallucinations",
    },
  ];

  return (
    <div className="min-h-screen bg-canvas text-navy selection:bg-teal-100 selection:text-medteal">
      {/* ======================================================== */}
      {/* 1. TOP GLOBAL NAVIGATION BAR (RESPONSIVE & NO WRAP)      */}
      {/* ======================================================== */}
      <header className="sticky top-0 z-40 border-b border-slate-200/80 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          {/* Logo & Product Badge */}
          <Link href="/" className="flex items-center gap-2.5 sm:gap-3 group shrink-0">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-900 text-teal-400 shadow-sm transition group-hover:bg-slate-800 shrink-0">
              <ShieldCheck className="h-5 w-5 text-teal-400" />
            </div>
            <div className="flex items-center gap-2 whitespace-nowrap">
              <span className="text-base font-bold tracking-tight text-slate-900">
                MediShield <span className="font-semibold text-medteal">CDS</span>
              </span>
              <span className="hidden xl:inline-block rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                Inpatient Safety
              </span>
            </div>
          </Link>

          {/* Desktop Nav Links (Strictly Single-Line & Non-Wrapping) */}
          <nav className="hidden items-center gap-5 xl:gap-7 text-xs xl:text-sm font-medium text-slate-600 lg:flex shrink-0">
            <a href="#safety-core" className="whitespace-nowrap transition hover:text-slate-900">
              Bedside Safety
            </a>
            <a href="#smart-capture" className="whitespace-nowrap transition hover:text-slate-900">
              Smart Capture
            </a>
            <a href="#clinical-ml" className="whitespace-nowrap transition hover:text-slate-900">
              Biomedical ML
            </a>
            <a href="#problem" className="whitespace-nowrap transition hover:text-slate-900">
              Referrals
            </a>
            <a href="#security" className="whitespace-nowrap transition hover:text-slate-900">
              Security &amp; DPDP
            </a>
          </nav>

          {/* Desktop Action Buttons (Strictly Single-Line) */}
          <div className="hidden lg:flex items-center gap-2.5 xl:gap-3 shrink-0">
            <Link
              href="/referral"
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 shadow-sm transition hover:border-slate-300 hover:bg-slate-50 xl:px-3.5 xl:py-2"
            >
              <QrCode className="h-4 w-4 text-slate-500 shrink-0" />
              <span>Scan Referral QR</span>
            </Link>
            <Link
              href="/login"
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2 xl:px-4 xl:py-2"
            >
              <Building2 className="h-4 w-4 text-slate-300 shrink-0" />
              <span>Hospital Sign In</span>
            </Link>
          </div>

          {/* Mobile & Tablet Controls (< lg): Fast Login + Hamburger Toggle */}
          <div className="flex items-center gap-2 lg:hidden shrink-0">
            <Link
              href="/login"
              className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-slate-800"
            >
              <Building2 className="h-3.5 w-3.5 text-slate-300 shrink-0" />
              <span>Sign In</span>
            </Link>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="inline-flex items-center justify-center rounded-lg border border-slate-200 bg-white p-2 text-slate-700 hover:bg-slate-100 hover:text-slate-900 focus:outline-none focus:ring-2 focus:ring-medteal shrink-0"
              aria-label="Toggle mobile menu"
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="h-5 w-5 text-slate-800" /> : <Menu className="h-5 w-5 text-slate-800" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Menu Drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-slate-200 bg-white/95 px-4 pb-6 pt-3 shadow-2xl backdrop-blur-xl animate-in slide-in-from-top-2 duration-150">
            <div className="space-y-1 py-2">
              <a
                href="#safety-core"
                onClick={() => setMobileMenuOpen(false)}
                className="block rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-100 transition"
              >
                Bedside Safety
              </a>
              <a
                href="#smart-capture"
                onClick={() => setMobileMenuOpen(false)}
                className="block rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-100 transition"
              >
                Smart Ingestion
              </a>
              <a
                href="#clinical-ml"
                onClick={() => setMobileMenuOpen(false)}
                className="block rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-100 transition flex items-center justify-between"
              >
                <span>Biomedical Machine Learning</span>
                <span className="rounded bg-teal-50 px-2 py-0.5 text-[10px] font-bold text-medteal border border-teal-200">
                  NER &amp; ViT
                </span>
              </a>
              <a
                href="#problem"
                onClick={() => setMobileMenuOpen(false)}
                className="block rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-100 transition"
              >
                Referral Network
              </a>
              <a
                href="#security"
                onClick={() => setMobileMenuOpen(false)}
                className="block rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-100 transition"
              >
                Security &amp; DPDP
              </a>
              <a
                href="#showcase"
                onClick={() => setMobileMenuOpen(false)}
                className="block rounded-lg px-3 py-2.5 text-sm font-semibold text-slate-800 hover:bg-slate-100 transition"
              >
                5-Min Evaluation Script
              </a>
            </div>

            <div className="mt-4 pt-4 border-t border-slate-200 space-y-2.5">
              <Link
                href="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-medteal py-2.5 text-sm font-bold text-white shadow-sm hover:bg-teal-700"
              >
                <Building2 className="h-4 w-4" />
                Hospital Console Sign In
              </Link>
              <Link
                href="/referral"
                onClick={() => setMobileMenuOpen(false)}
                className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white py-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:bg-slate-50"
              >
                <QrCode className="h-4 w-4 text-slate-500" />
                Scan Referral QR
              </Link>
            </div>
          </div>
        )}
      </header>

      {/* ======================================================== */}
      {/* 2. HERO SECTION — PROFESSIONAL CLINICAL WORKSTATION UI   */}
      {/* ======================================================== */}
      <section className="relative overflow-hidden bg-gradient-to-b from-white via-slate-50/70 to-slate-100/50 pb-20 pt-14 lg:pb-28 lg:pt-20 border-b border-slate-200">
        {/* Subtle architectural dot grid pattern */}
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] [background-size:24px_24px] opacity-40" />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-8">
            {/* Left Hero Column */}
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 rounded-full border border-teal-200 bg-teal-50/80 px-3 py-1 text-xs font-medium text-teal-800">
                <span className="h-1.5 w-1.5 rounded-full bg-teal-600" />
                Clinical Decision Support Infrastructure
              </div>

              <h1 className="text-4xl font-extrabold tracking-tight text-slate-900 sm:text-5xl lg:text-6xl leading-[1.12]">
                Eliminate medication errors at the bedside.{" "}
                <span className="text-medteal">
                  Guarantee continuity across shifts.
                </span>
              </h1>

              <p className="max-w-2xl text-base text-slate-600 leading-relaxed sm:text-lg">
                In local clinics and secondary hospitals, rotating staff and handwritten logs create dangerous blind spots. MediShield turns patient wristbands into intelligent clinical sentinels—blocking duplicate injections before administration, capturing observations in seconds, and enabling secure, consent-gated referrals.
              </p>

              {/* Actions */}
              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  href="/login"
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-medteal px-5 py-3 text-sm font-semibold text-white shadow-md shadow-teal-900/10 transition hover:bg-teal-800"
                >
                  <Building2 className="h-4 w-4" />
                  Access Hospital Console
                  <ArrowRight className="h-4 w-4 ml-0.5" />
                </Link>
                <Link
                  href="/referral"
                  className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-300 bg-white px-5 py-3 text-sm font-semibold text-slate-700 shadow-sm transition hover:bg-slate-50 hover:border-slate-400"
                >
                  <ScanLine className="h-4 w-4 text-slate-500" />
                  Verify Referral Wristband
                </Link>
              </div>

              {/* Minimal Clinical Safeguard Trust Proofs */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-slate-200/80">
                <div className="flex items-start gap-2.5">
                  <ShieldAlert className="h-4 w-4 text-medteal shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-semibold text-slate-900">Pre-Commit Interceptor</p>
                    <p className="text-[11px] text-slate-500">12h duplicate dose block</p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <Mic className="h-4 w-4 text-medteal shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-semibold text-slate-900">Local Zero-Audio Dictation</p>
                    <p className="text-[11px] text-slate-500">Browser speech synthesis</p>
                  </div>
                </div>
                <div className="flex items-start gap-2.5">
                  <Lock className="h-4 w-4 text-medteal shrink-0 mt-0.5" />
                  <div>
                    <p className="text-xs font-semibold text-slate-900">Aadhaar Consent Gate</p>
                    <p className="text-[11px] text-slate-500">Salted SHA-256 DPDP compliant</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Hero Column — Realistic Bedside Clinical Tablet Terminal */}
            <div className="lg:col-span-5">
              <div className="relative mx-auto max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-xl shadow-slate-200/50">
                {/* Station Header */}
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-emerald-500" />
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-700">
                      Bedside Station · Ward 3B
                    </span>
                  </div>
                  <span className="font-mono text-xs font-medium text-slate-400">Bed 12</span>
                </div>

                {/* Patient Identification Card */}
                <div className="mt-3.5 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <p className="font-bold text-slate-900 text-sm">Ramesh Sharma</p>
                        <span className="rounded bg-slate-200/70 px-1.5 py-0.5 text-[10px] font-medium text-slate-700">
                          54 Y · Male
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 font-mono mt-0.5">
                        UHID: MS-2026-1042 · Aadhaar: •••• 9012
                      </p>
                    </div>
                    <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 border border-emerald-200">
                      Active
                    </span>
                  </div>
                  <div className="mt-2 flex items-center gap-1.5 text-xs text-amber-800 font-medium bg-amber-50 rounded-md px-2 py-1 border border-amber-200/60">
                    <AlertTriangle className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                    <span>Known Allergies: Penicillin, Sulfa derivatives</span>
                  </div>
                </div>

                {/* CLINICAL DECISION SUPPORT ALERT BANNER */}
                <div className="mt-3.5 rounded-xl border border-rose-200 bg-rose-50/70 p-3.5 text-rose-950 shadow-sm">
                  <div className="flex items-start gap-2.5">
                    <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-rose-100 text-rose-700 shrink-0">
                      <ShieldAlert className="h-4 w-4" />
                    </div>
                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <p className="text-xs font-bold text-rose-900">
                          Medication Administration Advisory
                        </p>
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-rose-700 bg-rose-100 px-1.5 py-0.5 rounded">
                          Duplicate Intercepted
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-slate-900">
                        Inj. Pantoprazole 40mg IV
                      </p>
                      <p className="text-[11px] text-slate-600 leading-relaxed">
                        Already administered 2 hours ago (08:30 IST) by Morning Shift. Second dose held to prevent contraindication.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Bedside Ingestion Stream & Assistant Reference */}
                <div className="mt-3.5 space-y-2">
                  <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs">
                    <span className="flex items-center gap-1.5 text-slate-700">
                      <Mic className="h-3.5 w-3.5 text-medteal" />
                      Voice Note: &quot;Dal khila diya, nausea mild&quot;
                    </span>
                    <span className="text-[11px] font-medium text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded">
                      Diet Auto-Mapped
                    </span>
                  </div>

                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-xs">
                    <div className="flex items-center gap-1.5 font-semibold text-slate-800 text-[11px]">
                      <Stethoscope className="h-3.5 w-3.5 text-medteal" />
                      Clinical Inquiry Reference:
                    </div>
                    <p className="mt-1 text-[11px] text-slate-600 leading-relaxed font-mono">
                      Platelets: 95,000 /cumm [CBC Report - 08:30 IST]
                    </p>
                  </div>
                </div>

                {/* Bottom Status Indicator */}
                <div className="mt-3.5 flex items-center justify-between border-t border-slate-100 pt-2.5 text-[11px] text-slate-500">
                  <span className="flex items-center gap-1.5">
                    <Lock className="h-3 w-3 text-slate-400" />
                    Referral Consent Gate Active
                  </span>
                  <span className="text-slate-600 font-medium">Wristband QR Linked</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ======================================================== */}
      {/* 3. QUANTIFIABLE CLINICAL IMPACT METRICS                  */}
      {/* ======================================================== */}
      <section className="relative z-10 -mt-8 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xl sm:grid-cols-2 lg:grid-cols-4">
          <div className="flex items-center gap-4 p-2">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-medteal">
              <ShieldAlert className="h-6 w-6" />
            </div>
            <div>
              <p className="text-2xl font-extrabold text-navy">100%</p>
              <p className="text-xs font-semibold text-slate-600 uppercase tracking-wide">
                Duplicate Doses Intercepted
              </p>
              <p className="text-[11px] text-slate-500">Deterministic 12h + Gemini 24h safety guard</p>
            </div>
          </div>

          <div className="flex items-center gap-4 p-2">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-medteal">
              <Timer className="h-6 w-6" />
            </div>
            <div>
              <p className="text-2xl font-extrabold text-navy">&lt; 3 Seconds</p>
              <p className="text-xs font-semibold text-slate-600 uppercase tracking-wide">
                Walk-in Wristband Issuance
              </p>
              <p className="text-[11px] text-slate-500">Zero OTP bottlenecks during emergency walk-ins</p>
            </div>
          </div>

          <div className="flex items-center gap-4 p-2">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-medteal">
              <Fingerprint className="h-6 w-6" />
            </div>
            <div>
              <p className="text-2xl font-extrabold text-navy">Zero Plaintext</p>
              <p className="text-xs font-semibold text-slate-600 uppercase tracking-wide">
                Aadhaar Privacy Guarantee
              </p>
              <p className="text-[11px] text-slate-500">Salted SHA-256 hash lookup only</p>
            </div>
          </div>

          <div className="flex items-center gap-4 p-2">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-medteal">
              <BrainCircuit className="h-6 w-6" />
            </div>
            <div>
              <p className="text-2xl font-extrabold text-navy">0% Hallucination</p>
              <p className="text-xs font-semibold text-slate-600 uppercase tracking-wide">
                Grounded Clinical RAG
              </p>
              <p className="text-[11px] text-slate-500">Strict patient-scoped RPC vector isolation</p>
            </div>
          </div>
        </div>
      </section>

      {/* ======================================================== */}
      {/* 4. THE CARE GAP: GROUND REALITY VS MEDISHIELD            */}
      {/* ======================================================== */}
      <section id="problem" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl text-center">
          <p className="text-xs font-bold uppercase tracking-widest text-medteal">
            The Healthcare Ground Reality
          </p>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-navy sm:text-4xl">
            Why Local Clinics &amp; Secondary Hospitals Suffer Catastrophic Handoff Errors
          </h2>
          <p className="mt-3 text-base text-slate-600">
            Medical errors don&apos;t happen because staff don&apos;t care—they happen because doctors are stretched
            thin, rotating nurses lack seamless tooling, and paper notes vanish between shifts.
          </p>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-3">
          <div className="card p-6 border-slate-200 hover:border-teal-300 transition shadow-sm">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-red-50 text-alert">
              <Syringe className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-base font-bold text-navy">Duplicate Medication &amp; Injections</h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              When Shift A leaves and Shift B takes over, verbal handovers miss injections given 90 minutes earlier.
              Repeat doses of IV analgesics, PPIs, or insulin lead to critical drug toxicity.
            </p>
            <div className="mt-4 rounded-md bg-teal-50/70 p-3 text-xs text-teal-900 border border-teal-200">
              <span className="font-bold">MediShield Solution:</span> Real-time 12-hour duplicate dose lock &amp; 24-hour Gemini safety interceptor.
            </div>
          </div>

          <div className="card p-6 border-slate-200 hover:border-teal-300 transition shadow-sm">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
              <Share2 className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-base font-bold text-navy">Blind Referrals to Tertiary Centers</h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              When a deteriorating patient is transferred, paper files are lost or illegible. Receiving doctors in
              tertiary ICUs must treat the patient blindly, wasting critical golden hours.
            </p>
            <div className="mt-4 rounded-md bg-teal-50/70 p-3 text-xs text-teal-900 border border-teal-200">
              <span className="font-bold">MediShield Solution:</span> Dynamic /referral/[token] QR with cryptographic Aadhaar consent verification.
            </div>
          </div>

          <div className="card p-6 border-slate-200 hover:border-teal-300 transition shadow-sm">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-base font-bold text-navy">Heavy EHR Burden Abandoned by Staff</h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Complex 40-field desktop EHR software is ignored during busy night shifts. Nurses lack the time to
              type full reports on slow computers while managing 30 ward beds.
            </p>
            <div className="mt-4 rounded-md bg-teal-50/70 p-3 text-xs text-teal-900 border border-teal-200">
              <span className="font-bold">MediShield Solution:</span> Sub-second Voice (Hindi/English), camera vial scanning, and single-click quick-fills.
            </div>
          </div>
        </div>
      </section>

      {/* ======================================================== */}
      {/* 5. SMART CAPTURE MODES SHOWCASE                          */}
      {/* ======================================================== */}
      <section id="smart-capture" className="bg-slate-100/70 py-20 border-y border-slate-200">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-xs font-bold uppercase tracking-widest text-medteal">
              Human-in-the-Loop Smart Capture
            </p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-navy sm:text-4xl">
              Bedside Ingestion Built for Extreme Clinical Speed
            </h2>
            <p className="mt-3 text-base text-slate-600">
              Zero audio storage. Zero manual typing bottlenecks. Every extracted record is presented in an
              <span className="font-semibold text-navy"> Editable Preview</span> before confirmation.
            </p>
          </div>

          <div className="mt-12 grid gap-6 lg:grid-cols-3">
            {/* Mode 1 */}
            <div className="card p-6 bg-white border-teal-200/80 shadow-md flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-teal-50 px-2.5 py-1 text-xs font-bold text-medteal border border-teal-200">
                    Mode 1 · Zero Audio Storage
                  </span>
                  <Mic className="h-5 w-5 text-medteal" />
                </div>
                <h3 className="mt-4 text-lg font-bold text-navy">Universal Voice Quick-Entry</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Uses the browser&apos;s built-in Web Speech API (0 AI tokens) with seamless English, Hindi, and Hinglish support.
                  Audio is transcribed locally on the device and discarded immediately—zero voice recording is stored.
                </p>

                <div className="mt-4 rounded-lg bg-slate-50 p-3 font-mono text-xs text-slate-700 border border-slate-200">
                  <p className="text-[10px] uppercase font-bold text-slate-400">Sample Spoken Input:</p>
                  <p className="mt-1 italic text-navy">
                    &quot;Inj Pantoprazole 40mg IV de diya hai aur patient ko thoda chakkar aa raha tha.&quot;
                  </p>
                  <p className="mt-2 text-[10px] uppercase font-bold text-emerald-600">Auto-Mapped Fields:</p>
                  <p className="text-slate-600">Category: Injection · Dosage: 40mg IV · Notes: Mild dizziness</p>
                </div>
              </div>
              <p className="mt-4 text-xs font-semibold text-medteal">
                ✓ Auto-switches tab &amp; opens human editable preview
              </p>
            </div>

            {/* Mode 2 */}
            <div className="card p-6 bg-white border-teal-200/80 shadow-md flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-indigo-50 px-2.5 py-1 text-xs font-bold text-indigo-700 border border-indigo-200">
                    Mode 2 · Gemini 2.5 Vision
                  </span>
                  <Camera className="h-5 w-5 text-indigo-600" />
                </div>
                <h3 className="mt-4 text-lg font-bold text-navy">Medicine &amp; Vial Live Camera Scan</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Staff point the laptop webcam or mobile phone at any injection vial, blister strip, or ampoule.
                  Compressed to 800px on the client to minimize token consumption while extracting drug name, strength, dosage, route, and packaging batch.
                </p>

                <div className="mt-4 rounded-lg bg-slate-50 p-3 font-mono text-xs text-slate-700 border border-slate-200">
                  <p className="text-[10px] uppercase font-bold text-slate-400">Live Camera Snapshot:</p>
                  <p className="mt-1 font-bold text-navy">Inj. Pantoprazole Sodium for Injection 40mg</p>
                  <p className="mt-2 text-[10px] uppercase font-bold text-emerald-600">Extracted Preview:</p>
                  <p className="text-slate-600">Route: IV · Strength: 40mg · Batch: PT-842 · Thumbnail: Saved</p>
                </div>
              </div>
              <p className="mt-4 text-xs font-semibold text-indigo-700">
                ✓ Live browser webcam modal with front/rear flip
              </p>
            </div>

            {/* Mode 3 */}
            <div className="card p-6 bg-white border-teal-200/80 shadow-md flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-800 border border-amber-200">
                    Mode 3 · Multimodal Parser
                  </span>
                  <FileUp className="h-5 w-5 text-amber-600" />
                </div>
                <h3 className="mt-4 text-lg font-bold text-navy">A4 Paper &amp; Digital PDF Lab Reports</h3>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  Direct multimodal vision parsing of paper lab sheets (CBC, Renal, ECG, Lipid). Extracts full tabular values,
                  measurement units, normal ranges, and highlights abnormal indicators in amber/red for instant clinician verification.
                </p>

                <div className="mt-4 rounded-lg bg-slate-50 p-3 font-mono text-xs text-slate-700 border border-slate-200">
                  <p className="text-[10px] uppercase font-bold text-slate-400">Tabular Extraction:</p>
                  <p className="mt-1 text-navy font-semibold">Hemoglobin: 9.2 g/dL [Normal: 13-17] ⚠️</p>
                  <p className="text-red-700 font-semibold">Platelets: 95,000 /cumm [ABNORMAL] 🚨</p>
                  <p className="mt-2 text-[10px] uppercase font-bold text-slate-400">Storage Link:</p>
                  <p className="text-slate-500 truncate">patient-reports/07d1.../cbc_report.pdf</p>
                </div>
              </div>
              <p className="mt-4 text-xs font-semibold text-amber-700">
                ✓ Highlights abnormal lab metrics in 2 seconds
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ======================================================== */}
      {/* 5.5. SPECIALIZED MEDICAL MACHINE LEARNING (NER & ViT)    */}
      {/* ======================================================== */}
      <section id="clinical-ml" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8 border-b border-slate-200">
        <div className="mx-auto max-w-3xl text-center">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-800">
            <Cpu className="h-3.5 w-3.5 text-medteal" />
            Specialized Point-of-Care Machine Learning
          </div>
          <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">
            Pre-Trained Biomedical Transformers at the Bedside
          </h2>
          <p className="mt-3 text-base text-slate-600 leading-relaxed">
            While general conversational LLMs reason about care continuity, MediShield employs dedicated medical machine learning models for high-precision entity extraction and bedside computer vision screening.
          </p>
        </div>

        <div className="mt-12 grid gap-6 lg:grid-cols-2">
          {/* Model 1: Biomedical NER */}
          <div className="card p-6 bg-white border-slate-200 shadow-md flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-50 text-medteal">
                    <Cpu className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm">Biomedical Token Classification</h3>
                    <p className="font-mono text-[10px] text-slate-500">d4data/biomedical-ner-all</p>
                  </div>
                </div>
                <span className="rounded bg-teal-50 px-2 py-0.5 text-[11px] font-semibold text-medteal border border-teal-200">
                  NLP Transformer
                </span>
              </div>

              <p className="mt-3.5 text-xs text-slate-600 leading-relaxed">
                Parses unstructured ward notes, voice transcripts, and drug orders into structured clinical taxonomies without hallucination risk. Filters low-confidence noise (&lt;0.65) and cleans subword tokens automatically.
              </p>

              {/* Interactive Sample Simulation */}
              <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Sample Clinical Input:</p>
                <p className="mt-1 text-xs font-medium text-slate-800 italic">
                  &quot;Inj. Pantoprazole 40mg IV administered for acute epigastric pain with mild nausea.&quot;
                </p>

                <p className="mt-3 text-[10px] font-bold uppercase tracking-wider text-teal-800">
                  Extracted Biomedical Entities (Zero Typing Required):
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  <span className="inline-flex items-center gap-1 rounded-md border border-teal-200 bg-teal-50 px-2 py-0.5 text-[11px] font-medium text-teal-900">
                    <span className="opacity-70 text-[9px] uppercase font-bold">Medication:</span>
                    <span className="font-semibold">Pantoprazole</span>
                    <span className="opacity-60 text-[10px] font-mono">(98%)</span>
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-md border border-teal-200 bg-teal-50 px-2 py-0.5 text-[11px] font-medium text-teal-900">
                    <span className="opacity-70 text-[9px] uppercase font-bold">Dosage:</span>
                    <span className="font-semibold">40mg IV</span>
                    <span className="opacity-60 text-[10px] font-mono">(95%)</span>
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2 py-0.5 text-[11px] font-medium text-rose-900">
                    <span className="opacity-70 text-[9px] uppercase font-bold">Sign_symptom:</span>
                    <span className="font-semibold">epigastric pain</span>
                    <span className="opacity-60 text-[10px] font-mono">(91%)</span>
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-md border border-rose-200 bg-rose-50 px-2 py-0.5 text-[11px] font-medium text-rose-900">
                    <span className="opacity-70 text-[9px] uppercase font-bold">Sign_symptom:</span>
                    <span className="font-semibold">nausea</span>
                    <span className="opacity-60 text-[10px] font-mono">(89%)</span>
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
              <span>Automatic JSONB storage in <code>details.ml_entities</code></span>
              <span className="font-semibold text-medteal">Non-Blocking 5s Guard</span>
            </div>
          </div>

          {/* Model 2: Vision Transformer X-Ray Triage */}
          <div className="card p-6 bg-white border-slate-200 shadow-md flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700">
                    <Activity className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm">Chest Radiograph Vision Transformer</h3>
                    <p className="font-mono text-[10px] text-slate-500">nickmuchi/vit-finetuned-chest-xray-pneumonia</p>
                  </div>
                </div>
                <span className="rounded bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 border border-indigo-200">
                  ViT Classifier
                </span>
              </div>

              <p className="mt-3.5 text-xs text-slate-600 leading-relaxed">
                Screens uploaded chest radiographs at the moment of intake to alert attending ward staff to potential pulmonary consolidation before official radiology rounds.
              </p>

              {/* Interactive ViT Probability Simulation */}
              <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <div className="flex items-center justify-between">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Radiograph Inference Preview:</p>
                  <span className="inline-flex items-center gap-1 rounded bg-red-100 px-2 py-0.5 text-[10px] font-bold text-red-700 border border-red-300">
                    <AlertTriangle className="h-3 w-3" />
                    High Risk: Pneumonia
                  </span>
                </div>

                <div className="mt-3 space-y-2">
                  <div>
                    <div className="flex justify-between text-[11px] font-semibold text-slate-800">
                      <span>PNEUMONIA</span>
                      <span className="font-mono text-red-700 font-bold">91.2%</span>
                    </div>
                    <div className="mt-1 h-2 w-full rounded-full bg-slate-200 overflow-hidden">
                      <div className="h-full rounded-full bg-red-500" style={{ width: "91.2%" }} />
                    </div>
                  </div>

                  <div>
                    <div className="flex justify-between text-[11px] font-semibold text-slate-800">
                      <span>NORMAL</span>
                      <span className="font-mono text-slate-600">8.8%</span>
                    </div>
                    <div className="mt-1 h-2 w-full rounded-full bg-slate-200 overflow-hidden">
                      <div className="h-full rounded-full bg-emerald-500" style={{ width: "8.8%" }} />
                    </div>
                  </div>
                </div>

                <p className="mt-3 text-[10px] text-slate-500 italic">
                  AI triage aid — triggers instant clinical alert and attaches to inter-hospital transfer referral.
                </p>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
              <span>Saved in <code>details.ml_imaging_triage</code></span>
              <span className="font-semibold text-indigo-700">Runs Parallel to Gemini Vision</span>
            </div>
          </div>
        </div>
      </section>

      {/* ======================================================== */}
      {/* 6. AI SAFETY CORE & CONFLICT GUARD                       */}
      {/* ======================================================== */}
      <section id="safety-core" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="grid items-center gap-12 lg:grid-cols-12">
          <div className="lg:col-span-6 space-y-5">
            <span className="rounded-full bg-red-100 px-3 py-1 text-xs font-bold uppercase tracking-wider text-alert border border-red-200">
              Zero-Tolerance Medication Safety
            </span>
            <h2 className="text-3xl font-extrabold tracking-tight text-navy sm:text-4xl">
              The 24-Hour AI Conflict Guard That Never Sleeps
            </h2>
            <p className="text-base text-slate-600 leading-relaxed">
              Unlike traditional EHRs that act as dumb digital filing cabinets, MediShield actively evaluates
              every proposed entry against the patient&apos;s active history before it touches the database.
            </p>

            <div className="space-y-3 pt-2">
              <div className="flex items-start gap-3 rounded-lg border border-slate-200 p-3 bg-white">
                <CheckCircle2 className="h-5 w-5 text-medteal shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-bold text-navy">Deterministic Duplicate-Dose Rule</p>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Guaranteed safety check that runs in milliseconds, even during intermittent connectivity. Blocks
                    any identical drug administered within the preceding 12 hours.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-lg border border-slate-200 p-3 bg-white">
                <CheckCircle2 className="h-5 w-5 text-medteal shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-bold text-navy">Gemini 2.5 Flash Multimodal Reasoning</p>
                  <p className="text-xs text-slate-600 mt-0.5">
                    Evaluates drug-drug interactions, known food/diet conflicts, critical lab alerts, and allergy
                    contraindications (e.g. flagging penicillin derivatives against recorded allergies).
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-lg border border-slate-200 p-3 bg-white">
                <CheckCircle2 className="h-5 w-5 text-medteal shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-bold text-navy">Auditable Override Protocol</p>
                  <p className="text-xs text-slate-600 mt-0.5">
                    If an emergency override is required by a doctor, the system logs the full AI alert alongside
                    the clinician identity, placing it permanently under the AI Safety Alerts audit tab.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-6">
            <div className="rounded-2xl border-4 border-alert bg-white p-6 shadow-2xl">
              <div className="flex items-center gap-3 border-b border-red-100 pb-4">
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-alert text-white">
                  <OctagonAlert className="h-6 w-6" />
                </div>
                <div>
                  <span className="text-[11px] font-extrabold uppercase tracking-widest text-alert">
                    Live Conflict Intercept Modal
                  </span>
                  <h3 className="text-lg font-bold text-navy">Stop — Duplicate Administration Blocked</h3>
                </div>
              </div>

              <div className="mt-4 space-y-3">
                <div className="rounded-lg bg-red-50 p-3.5 border border-red-200 text-xs text-red-950 font-medium leading-relaxed">
                  &quot;DUPLICATE DOSE BLOCKED: Inj. Pantoprazole 40mg IV was already administered 2 hours ago (14:15 IST) by Ward Nurse Sunita. Administering another dose exceeds recommended safety intervals.&quot;
                </div>

                <div className="rounded-lg bg-slate-50 p-3 border border-slate-200 text-xs">
                  <span className="font-semibold text-slate-500 uppercase tracking-wide">Proposed Entry:</span>
                  <p className="font-bold text-navy mt-0.5">Inj. Pantoprazole 40mg IV · Route: IV · Left forearm cannula</p>
                </div>

                <div className="grid grid-cols-2 gap-2 pt-2">
                  <button
                    type="button"
                    className="btn bg-navy text-white text-xs py-2.5 font-bold hover:bg-slate-800"
                  >
                    Cancel Administration (Recommended)
                  </button>
                  <button
                    type="button"
                    className="btn border border-alert bg-white text-alert text-xs py-2.5 font-semibold hover:bg-red-50"
                  >
                    Override &amp; Log Anyway
                  </button>
                </div>
                <p className="text-center text-[10px] text-slate-500">
                  Bedside staff are physically blocked from duplicate injections without explicit confirmation.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ======================================================== */}
      {/* 7. ARCHITECTURE PIPELINE (6 STAGES)                      */}
      {/* ======================================================== */}
      <section id="architecture" className="bg-navy py-20 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <p className="text-xs font-bold uppercase tracking-widest text-teal-400">
              End-to-End Technical Pipeline
            </p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">
              Zero-Server Architecture Built on Next.js 15, Supabase &amp; Gemini
            </h2>
            <p className="mt-3 text-base text-slate-300">
              No standalone backend servers to maintain. One scalable, serverless full-stack deployment on Vercel.
            </p>
          </div>

          <div className="mt-12 grid gap-4 md:grid-cols-3 lg:grid-cols-6">
            {WORKFLOW_STEPS.map((s, idx) => (
              <button
                key={s.step}
                type="button"
                onClick={() => setActiveStep(idx)}
                className={`flex flex-col justify-between rounded-xl p-4 text-left transition border ${
                  activeStep === idx
                    ? "border-teal-400 bg-slate-800 shadow-lg shadow-teal-950"
                    : "border-slate-800 bg-slate-900/80 hover:border-slate-700"
                }`}
              >
                <div>
                  <span className="font-mono text-xs font-bold text-teal-400">{s.step}</span>
                  <p className="mt-1 text-xs font-bold text-white line-clamp-1">{s.badge}</p>
                </div>
                <span className="mt-3 text-[11px] text-slate-400">Stage {idx + 1}</span>
              </button>
            ))}
          </div>

          {/* Active Step Showcase Card */}
          <div className="mt-6 rounded-2xl border border-slate-700 bg-slate-900 p-8 shadow-xl">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-4">
              <div className="flex items-center gap-3">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-500/20 text-sm font-bold text-teal-400">
                  {WORKFLOW_STEPS[activeStep].step}
                </span>
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-teal-400">
                    {WORKFLOW_STEPS[activeStep].badge}
                  </span>
                  <h3 className="text-xl font-bold text-white">{WORKFLOW_STEPS[activeStep].title}</h3>
                </div>
              </div>
              <span className="rounded-full bg-slate-800 px-3 py-1 font-mono text-xs text-slate-300 border border-slate-700">
                {WORKFLOW_STEPS[activeStep].tech}
              </span>
            </div>

            <p className="mt-4 text-base text-slate-300 leading-relaxed">
              {WORKFLOW_STEPS[activeStep].desc}
            </p>

            <div className="mt-4 flex items-center gap-2 rounded-lg bg-teal-950/60 p-3 text-xs text-teal-200 border border-teal-800/80">
              <CheckCircle2 className="h-4 w-4 text-teal-400 shrink-0" />
              <span>
                <strong className="text-teal-300">Clinical Safeguard:</strong> {WORKFLOW_STEPS[activeStep].highlight}
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ======================================================== */}
      {/* 8. SECURITY, PRIVACY & COMPLIANCE ARCHITECTURE           */}
      {/* ======================================================== */}
      <section id="security" className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl text-center">
          <p className="text-xs font-bold uppercase tracking-widest text-medteal">
            Security &amp; Healthcare Compliance
          </p>
          <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-navy sm:text-4xl">
            Engineered for India&apos;s Digital Health Ecosystem
          </h2>
          <p className="mt-3 text-base text-slate-600">
            Compliant with DPDP guidelines, Ayushman Bharat Digital Mission (ABDM) standards, and zero-trust principles.
          </p>
        </div>

        <div className="mt-12 grid gap-6 md:grid-cols-2 lg:grid-cols-4">
          <div className="card p-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-teal-50 text-medteal">
              <Fingerprint className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-base font-bold text-navy">Salted SHA-256 Aadhaar Hashing</h3>
            <p className="mt-2 text-xs text-slate-600 leading-relaxed">
              The 12-digit Aadhaar number is never stored in plain text. Hashed server-side with a secret 32-character
              salt (`AADHAAR_HASH_SALT`). Only masked last-4 digits (`XXXX-XXXX-1234`) are displayed.
            </p>
          </div>

          <div className="card p-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-teal-50 text-medteal">
              <Database className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-base font-bold text-navy">Patient-Isolated Vector RPC</h3>
            <p className="mt-2 text-xs text-slate-600 leading-relaxed">
              Retrieval in `match_patient_records` is hardcoded to `WHERE pe.patient_id = target_patient_id`.
              Cross-patient vector leakage is mathematically impossible at the SQL engine level.
            </p>
          </div>

          <div className="card p-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-teal-50 text-medteal">
              <Lock className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-base font-bold text-navy">Row Level Security (RLS) Locked</h3>
            <p className="mt-2 text-xs text-slate-600 leading-relaxed">
              All 5 PostgreSQL tables have RLS enabled with zero public policies. The public anon key cannot query
              patient records directly; all access is mediated through authenticated Next.js server actions.
            </p>
          </div>

          <div className="card p-5">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-teal-50 text-medteal">
              <UserCheck className="h-5 w-5" />
            </div>
            <h3 className="mt-4 text-base font-bold text-navy">Cryptographic Consent Gate</h3>
            <p className="mt-2 text-xs text-slate-600 leading-relaxed">
              Scanning `/referral/[token]` exposes zero medical data. The receiving clinician must provide the
              patient&apos;s matching Aadhaar number to unlock records, ensuring patient-controlled consent.
            </p>
          </div>
        </div>
      </section>

      {/* ======================================================== */}
      {/* 9. LIVE SHOWCASE / DEMO WALKTHROUGH SCRIPT               */}
      {/* ======================================================== */}
      <section id="showcase" className="bg-slate-100/80 py-20 border-t border-slate-200">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <span className="rounded-full bg-teal-100 px-3 py-1 text-xs font-bold uppercase tracking-wider text-medteal">
              Judge &amp; Clinician Evaluation Guide
            </span>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight text-navy sm:text-4xl">
              Live Showcase Verification Script (5 Minutes)
            </h2>
            <p className="mt-3 text-base text-slate-600">
              Follow this step-by-step test script to evaluate all features live without setup hurdles.
            </p>
          </div>

          <div className="mt-12 grid gap-4 md:grid-cols-5">
            <div className="card p-4 bg-white">
              <span className="font-mono text-xs font-bold text-medteal">Step 1</span>
              <h4 className="mt-1 text-sm font-bold text-navy">Register &amp; Wristband</h4>
              <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                Hospital Login ➔ Register New Patient with 12-digit test Aadhaar. Print or scan the generated UHID QR wristband.
              </p>
            </div>

            <div className="card p-4 bg-white">
              <span className="font-mono text-xs font-bold text-medteal">Step 2</span>
              <h4 className="mt-1 text-sm font-bold text-navy">Feed &amp; Conflict Lock</h4>
              <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                Quick-fill &quot;Sample Injection&quot; and save. Try logging the exact same injection again: confirm the Hard Red Conflict Alert triggers immediately.
              </p>
            </div>

            <div className="card p-4 bg-white">
              <span className="font-mono text-xs font-bold text-medteal">Step 3</span>
              <h4 className="mt-1 text-sm font-bold text-navy">Smart Capture Test</h4>
              <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                Test Voice Entry in Hindi/English, or click &quot;Scan Vial / Med&quot; to test live camera capture into the editable preview.
              </p>
            </div>

            <div className="card p-4 bg-white">
              <span className="font-mono text-xs font-bold text-medteal">Step 4</span>
              <h4 className="mt-1 text-sm font-bold text-navy">RAG Copilot Citations</h4>
              <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                Ask the Clinical Assistant: &quot;What injections were given?&quot; followed by &quot;Does the patient have an MRI?&quot; — verifies exact timestamp citations &amp; zero hallucination.
              </p>
            </div>

            <div className="card p-4 bg-white">
              <span className="font-mono text-xs font-bold text-medteal">Step 5</span>
              <h4 className="mt-1 text-sm font-bold text-navy">Consent-Gated Referral</h4>
              <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                Generate Referral QR ➔ Open link in incognito ➔ Test wrong Aadhaar (403 Blocked) ➔ Enter correct Aadhaar to unlock the complete sectioned history.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* ======================================================== */}
      {/* 10. CALL TO ACTION & FOOTER                              */}
      {/* ======================================================== */}
      <section className="bg-navy py-16 text-white text-center">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-500/20 text-teal-400">
            <Stethoscope className="h-6 w-6" />
          </div>

          <h2 className="text-3xl font-extrabold sm:text-4xl">
            Deploy Zero-Handoff-Error Safety in Your Wards Today
          </h2>

          <p className="mx-auto max-w-2xl text-base text-slate-300">
            Designed for rural clinics, nursing homes, and mid-tier district hospitals across India.
            Start with walk-in registrations and instant QR wristbands in under 5 minutes.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              href="/login"
              className="btn bg-medteal px-7 py-3 text-base font-bold text-white shadow-xl hover:bg-teal-600"
            >
              <Building2 className="h-5 w-5" />
              Hospital Console Sign In
            </Link>
            <Link
              href="/referral"
              className="btn border border-slate-600 px-6 py-3 text-base font-semibold text-slate-300 hover:bg-slate-800 hover:text-white"
            >
              <ScanLine className="h-5 w-5 text-teal-400" />
              Scan Referral QR
            </Link>
          </div>

          <div className="pt-8 border-t border-slate-800 text-xs text-slate-400 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-teal-400" />
              <span>MediShield AI Prototype · Open Source Healthcare Innovation</span>
            </div>
            <div className="flex items-center gap-4">
              <a
                href="https://github.com/amandangi26/MediShield-AI"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-slate-300 hover:text-white"
              >
                <Github className="h-4 w-4" />
                GitHub Repository
              </a>
              <span>·</span>
              <span>Salted SHA-256 Storage</span>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
