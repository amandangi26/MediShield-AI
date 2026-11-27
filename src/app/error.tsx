"use client";

import { AlertTriangle } from "lucide-react";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main className="flex min-h-screen items-center justify-center px-4">
      <div className="card max-w-lg p-6 text-center">
        <AlertTriangle className="mx-auto h-8 w-8 text-amber-500" />
        <h1 className="mt-3 text-lg font-semibold">Something went wrong</h1>
        <p className="mt-2 text-sm text-slate-600">
          {process.env.NODE_ENV === "development"
            ? error.message
            : "The page could not be loaded. Please try again."}
        </p>
        <p className="mt-2 text-xs text-slate-500">
          First run? Check that <code>.env.local</code> is filled in and <code>supabase/schema.sql</code> has
          been run in your Supabase project.
        </p>
        <button type="button" onClick={reset} className="btn btn-primary mt-5">
          Try again
        </button>
      </div>
    </main>
  );
}
