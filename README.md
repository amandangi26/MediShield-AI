# MediShield AI — Rapid Prototype

QR wristbands, AI duplicate-dose alerts, and Aadhaar-consent-gated referrals for clinics and mid-tier hospitals. One serverless Next.js app (App Router) on Supabase (Postgres, `pgvector`, Auth) and the Google Gemini API.

## Setup (about 10 minutes)

1. **Install dependencies** (Node 20 or newer):

   ```bash
   npm install
   ```

2. **Create a Supabase project**, then open the SQL Editor and run the whole of `supabase/schema.sql`.

3. **Turn off email confirmation for the demo:** Supabase Dashboard → Authentication → Sign In / Providers → Email → disable "Confirm email". With it left on, a newly registered hospital must click the emailed link before signing in.

4. **Configure environment variables:**

   ```bash
   cp .env.example .env.local
   ```

   Fill in the Supabase URL, anon key and service-role key (Project Settings → API), a Gemini API key, and a random `AADHAAR_HASH_SALT` (for example `openssl rand -hex 16`). Do not change the salt once patients are registered: every stored Aadhaar hash depends on it.

5. **Run:**

   ```bash
   npm run dev
   ```

   Open http://localhost:3000.

To deploy, import the repository into Vercel, add the same environment variables, and set `NEXT_PUBLIC_APP_URL` to the deployed URL so referral QR codes point at it.

## Live showcase script

1. **Register and wristband.** Hospital Login → Register Hospital → Register New Patient with a 12-digit test Aadhaar. The wristband QR appears with a new UHID. In Supabase, `patients` holds only `aadhaar_hash` and `aadhaar_last4`.
2. **Feed and duplicate-dose alert.** Open the patient → Quick Fill "Sample Injection" → Check & Save. A row appears in both `clinical_records` and `patient_embeddings`. Click "Sample Injection" and save again: the red alert modal blocks it.
3. **Sectioned view and chatbot.** Quick Fill "Sample Blood Report" and save (Gemini may flag the low platelets; choose "Save with Alert Attached"). Ask the assistant "What injections were given and is there any abnormal blood report?" and then "Does the patient have any MRI scan?" — the second answer is "Not recorded in patient file."
4. **Referral and Aadhaar gate.** Generate Referral QR → open the link in an incognito window → a wrong Aadhaar is rejected (HTTP 403) → the correct Aadhaar unlocks the sectioned records and chatbot.
5. **Returning patient.** Register New Patient with the same Aadhaar: the app reports the existing UHID and opens the prior history instead of creating a duplicate.

Every scanner screen has a manual entry box in case the webcam is unavailable. To scan a referral QR with a phone, `NEXT_PUBLIC_APP_URL` must be an address the phone can reach (the deployed URL, or your laptop's LAN address), and phone cameras only work in the browser over HTTPS or localhost.

## Where this build differs from the PRD

- **Embedding model.** The PRD names `text-embedding-004`, which Google has retired. The default is `gemini-embedding-001`, requested at the same 768 dimensions, so the schema is unchanged. Set `GEMINI_EMBEDDING_MODEL` to override, but never mix models in one database. `GEMINI_MODEL` overrides `gemini-2.5-flash` the same way.
- **Row Level Security.** `schema.sql` enables RLS on all five tables with no policies. The app only touches data through server routes using the service-role key, so without this the public anon key could read patient tables directly.
- **Rule-based duplicate guard.** Alongside Gemini, `check-conflict` runs a deterministic check for the same drug within 12 hours. The duplicate-dose alert therefore fires even if Gemini is slow, down, or inconsistent, and quotes the exact earlier time from the database. If the safety check cannot run at all, nothing is saved.
- **Cross-hospital access.** A hospital sees its own patients immediately. Opening a patient registered elsewhere (by scanning their wristband) asks for the patient's Aadhaar first; that consent is remembered for 12 hours in a signed, httpOnly cookie. Re-registering a returning patient counts as the same consent.
- **Hospital row creation.** The `hospitals` row is created server-side on the first authenticated request, from the name and city entered at sign-up, so it also works when email confirmation is on.
- **Extra pieces.** `/referral` (scanner page behind the landing page's "Scan Referral QR" button), `AadhaarConfirmGate`, `PatientPortal`, `ReferralGate`, `Modal`, `ToastProvider`, and `src/lib/{auth,access,api,records,format,types}.ts`.
- **Timestamps** are shown and embedded in IST (`Asia/Kolkata`), so record cards and chatbot citations match.

## Known limits of the prototype

- Aadhaar entry is not eKYC: knowing the number is treated as consent. OTP verification is the Phase 2 roadmap item shown on the consent gate.
- There is no rate limiting on the Aadhaar gate or the AI routes. Add it before any real-world use.
- UHIDs use four random digits (10,000 per year), as specified. Widen this for production.
- AI alerts support staff; they do not replace clinical judgement.
