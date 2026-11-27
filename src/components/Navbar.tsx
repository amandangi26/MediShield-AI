"use client";

import { Building2, LogOut, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

interface NavbarProps {
  /** Omit on public pages (referral view). */
  hospitalName?: string;
  city?: string | null;
}

export default function Navbar({ hospitalName, city }: NavbarProps) {
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  async function signOut() {
    setSigningOut(true);
    await createClient().auth.signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <header className="no-print sticky top-0 z-30 bg-navy text-white shadow">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between px-4 sm:px-6">
        <Link href={hospitalName ? "/dashboard" : "/"} className="flex items-center gap-2 font-bold">
          <ShieldCheck className="h-5 w-5 text-teal-400" />
          MediShield AI
        </Link>

        {hospitalName ? (
          <div className="flex items-center gap-4 text-sm">
            <span className="hidden items-center gap-2 text-slate-300 sm:flex">
              <Building2 className="h-4 w-4" />
              {hospitalName}
              {city ? `, ${city}` : ""}
            </span>
            <button
              type="button"
              onClick={signOut}
              disabled={signingOut}
              className="flex items-center gap-1.5 rounded-md px-2 py-1 text-slate-300 hover:bg-slate-800 hover:text-white disabled:opacity-60"
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </button>
          </div>
        ) : (
          <Link href="/login" className="text-sm text-slate-300 hover:text-white">
            Hospital Login
          </Link>
        )}
      </div>
    </header>
  );
}
