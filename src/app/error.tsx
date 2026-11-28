"use client";

import { AlertTriangle, RefreshCw } from "lucide-react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center px-4 bg-canvas text-navy">
      <div className="card max-w-lg p-6 text-center shadow-xl border-amber-200">
        <AlertTriangle className="mx-auto h-10 w-10 text-amber-500" />
        <h1 className="mt-3 text-lg font-bold text-navy">Application Error</h1>

        <div className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-left">
          <p className="text-xs font-bold uppercase tracking-wider text-red-700">Error Details</p>
          <p className="mt-1 font-mono text-xs text-red-950 font-semibold break-words">
            {error.message || "An unexpected error occurred."}
          </p>
          {error.digest && (
            <p className="mt-1 text-[10px] text-slate-500 font-mono">Digest: {error.digest}</p>
          )}
        </div>

        <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-3 text-left text-xs text-slate-600 space-y-1.5">
          <p className="font-semibold text-slate-800">First Time Deploying to Production?</p>
          <p>
            1. Ensure all environment variables from <code>.env.example</code> are added in your hosting dashboard (e.g. Vercel Project Settings ➔ Environment Variables).
          </p>
          <p>
            2. In Vercel, click <strong>Deployments ➔ Redeploy</strong> after adding variables so the new build receives them.
          </p>
          <p>
            3. Ensure <code>supabase/schema.sql</code> and the <code>GRANT</code> statements were executed in your Supabase SQL editor.
          </p>
        </div>

        <button type="button" onClick={reset} className="btn btn-primary mt-5 w-full">
          <RefreshCw className="h-4 w-4" />
          Try again
        </button>
      </div>
    </main>
  );
}
