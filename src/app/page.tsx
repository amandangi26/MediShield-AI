import { Bot, Building2, QrCode, ScanLine, ShieldAlert, ShieldCheck } from "lucide-react";
import Link from "next/link";

const FEATURES = [
  {
    icon: QrCode,
    title: "QR wristband at registration",
    body: "Walk-in registration with Aadhaar (and optional ABHA) issues a UHID and a scannable wristband in seconds. Returning patients are recognised automatically.",
  },
  {
    icon: ShieldAlert,
    title: "AI duplicate-dose guard",
    body: "Every injection, medicine, report or meal is checked against the last 24 hours before it is saved. Duplicates and conflicts stop the entry with a hard red alert.",
  },
  {
    icon: ScanLine,
    title: "Consent-gated referrals",
    body: "A discharge or referral QR opens the patient's history at the next hospital only after the patient's Aadhaar number confirms consent.",
  },
  {
    icon: Bot,
    title: "Grounded clinical chatbot",
    body: "Ask about one patient's file and get answers that cite the exact record and timestamp, or a plain “Not recorded in patient file.”",
  },
];

export default function LandingPage() {
  return (
    <main className="min-h-screen">
      <section className="bg-navy text-white">
        <div className="mx-auto max-w-6xl px-6 pb-20 pt-8">
          <div className="flex items-center gap-2 text-lg font-bold">
            <ShieldCheck className="h-6 w-6 text-teal-400" />
            MediShield AI
          </div>

          <div className="mt-16 max-w-3xl">
            <p className="text-sm font-semibold uppercase tracking-widest text-teal-400">
              For clinics and mid-tier hospitals
            </p>
            <h1 className="mt-3 text-4xl font-bold leading-tight sm:text-5xl">
              No duplicate injections. No blind handoffs.
            </h1>
            <p className="mt-5 text-lg leading-relaxed text-slate-300">
              When the doctor is on the ward for two hours and the nursing shift changes three times, the
              patient&apos;s wristband carries the record. Scan it to log care, get warned before a repeat
              dose, and hand the full history to the next hospital with the patient&apos;s consent.
            </p>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link href="/login" className="btn bg-medteal px-6 py-3 text-base text-white hover:bg-teal-600">
                <Building2 className="h-5 w-5" />
                Hospital Login
              </Link>
              <Link
                href="/referral"
                className="btn border border-slate-600 px-6 py-3 text-base text-white hover:bg-slate-800"
              >
                <ScanLine className="h-5 w-5" />
                Scan Referral QR
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto -mt-10 max-w-6xl px-6 pb-16">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map(({ icon: Icon, title, body }) => (
            <div key={title} className="card p-5">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-teal-50 text-medteal">
                <Icon className="h-5 w-5" />
              </div>
              <h2 className="mt-4 text-base font-semibold">{title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{body}</p>
            </div>
          ))}
        </div>
        <p className="mt-10 text-center text-xs text-slate-500">
          Prototype for demonstration. Aadhaar numbers are stored only as a salted SHA-256 hash plus the last
          four digits. Not a substitute for clinical judgement.
        </p>
      </section>
    </main>
  );
}
