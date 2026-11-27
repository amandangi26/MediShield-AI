import "server-only";
import { cache } from "react";
import { createClient, createServiceClient } from "@/lib/supabase/server";
import type { Hospital } from "@/lib/types";

export interface HospitalSession {
  userId: string;
  email: string | null;
  hospital: Hospital;
}

/**
 * Returns the signed-in hospital, or null. If the auth user has no `hospitals`
 * row yet (first request after sign-up, including sign-ups that needed email
 * confirmation), it is created from the name/city captured on the sign-up form.
 * Wrapped in React cache() so a layout and its page share one lookup per request.
 */
export const getHospitalSession = cache(loadHospitalSession);

async function loadHospitalSession(): Promise<HospitalSession | null> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const db = createServiceClient();
  const { data: existing, error: readError } = await db
    .from("hospitals")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();
  if (readError) {
    throw new Error(
      `Could not read the hospitals table (${readError.message}). Has supabase/schema.sql been run?`
    );
  }
  if (existing) {
    return { userId: user.id, email: user.email ?? null, hospital: existing as unknown as Hospital };
  }

  const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
  const name =
    typeof meta.hospital_name === "string" && meta.hospital_name.trim()
      ? meta.hospital_name.trim().slice(0, 120)
      : user.email?.split("@")[0] ?? "Hospital";
  const city = typeof meta.city === "string" && meta.city.trim() ? meta.city.trim().slice(0, 80) : null;

  const { data: created, error: writeError } = await db
    .from("hospitals")
    .upsert({ id: user.id, hospital_name: name, city }, { onConflict: "id" })
    .select("*")
    .single();
  if (writeError || !created) {
    throw new Error(`Could not create the hospital profile (${writeError?.message ?? "unknown error"}).`);
  }
  return { userId: user.id, email: user.email ?? null, hospital: created as unknown as Hospital };
}
