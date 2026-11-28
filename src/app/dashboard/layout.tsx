import { redirect } from "next/navigation";
import Navbar from "@/components/Navbar";
import { getHospitalSession } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  let session;
  try {
    session = await getHospitalSession();
  } catch (err: any) {
    return (
      <main className="flex min-h-screen items-center justify-center px-4 bg-canvas text-navy">
        <div className="card max-w-lg p-6 text-center shadow-lg border-amber-300">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-50 text-amber-600 text-xl font-bold">
            ⚠️
          </div>
          <h1 className="mt-3 text-lg font-bold text-navy">Production Configuration Error</h1>
          <div className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-left">
            <p className="text-xs font-bold uppercase tracking-wider text-red-700">Exact Error Details</p>
            <p className="mt-1 font-mono text-xs text-red-950 font-semibold break-words">
              {err?.message || "Could not initialize hospital session"}
            </p>
          </div>
          <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-3 text-left text-xs text-slate-600 space-y-1.5">
            <p className="font-semibold text-slate-800">Production Checklist:</p>
            <p>
              1. In your hosting dashboard (e.g. <strong>Vercel ➔ Project Settings ➔ Environment Variables</strong>), verify these keys exist:
            </p>
            <ul className="list-disc pl-4 space-y-0.5 font-mono text-[11px] text-slate-700">
              <li>NEXT_PUBLIC_SUPABASE_URL</li>
              <li>NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</li>
              <li>SUPABASE_SECRET_KEY</li>
              <li>GEMINI_API_KEY</li>
              <li>AADHAAR_HASH_SALT</li>
            </ul>
            <p>
              2. <strong>Crucial:</strong> In Vercel, after saving environment variables, go to <strong>Deployments ➔ Click latest ➔ Redeploy</strong> (variables do not apply without redeploying).
            </p>
            <p>
              3. In Supabase SQL editor, ensure both <code>supabase/schema.sql</code> and the <code>GRANT</code> statements were executed.
            </p>
          </div>
          <a href="/login" className="btn btn-primary mt-5 w-full">
            Back to Hospital Login
          </a>
        </div>
      </main>
    );
  }

  if (!session) redirect("/login");

  return (
    <>
      <Navbar hospitalName={session.hospital.hospital_name} city={session.hospital.city} />
      {children}
    </>
  );
}
