import "server-only";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { createClient as createSupabaseClient, type SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";

type CookieToSet = {
  name: string;
  value: string;
  options?: CookieOptions;
};

function getSupabaseUrl(): string {
  const value = process.env.NEXT_PUBLIC_SUPABASE_URL;
  if (!value) throw new Error("Missing environment variable NEXT_PUBLIC_SUPABASE_URL. See .env.example.");
  return value;
}

function getPublishableKey(): string {
  const value =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!value) {
    throw new Error(
      "Missing environment variable NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY (or NEXT_PUBLIC_SUPABASE_ANON_KEY). See .env.example."
    );
  }
  return value;
}

function getSecretKey(): string {
  const value =
    process.env.SUPABASE_SECRET_KEY ||
    process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!value) {
    throw new Error(
      "Missing environment variable SUPABASE_SECRET_KEY (or SUPABASE_SERVICE_ROLE_KEY). See .env.example."
    );
  }
  return value;
}

/** Cookie-bound client: identifies the signed-in hospital user. */
export async function createClient() {
  const cookieStore = await cookies();
  return createServerClient(
    getSupabaseUrl(),
    getPublishableKey(),
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet: CookieToSet[]) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options as any)
            );
          } catch {
            // Called from a Server Component, where cookies are read-only.
            // The middleware refreshes the session, so this is safe to ignore.
          }
        },
      },
    }
  );
}

let serviceClient: SupabaseClient | null = null;

/**
 * Service-role client: bypasses RLS. Server-only. Every caller must have
 * already authorised the request (hospital session or referral consent).
 */
export function createServiceClient(): SupabaseClient {
  if (!serviceClient) {
    serviceClient = createSupabaseClient(
      getSupabaseUrl(),
      getSecretKey(),
      { auth: { persistSession: false, autoRefreshToken: false } }
    );
  }
  return serviceClient;
}
