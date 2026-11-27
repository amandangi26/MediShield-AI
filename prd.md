````markdown
# Product Requirements Document (PRD): MediShield AI Rapid Prototype

**Target Build Architecture:** Serverless Full-Stack Next.js (App Router) + Supabase (PostgreSQL, `pgvector`, Auth) + Google Gemini API  
**Purpose:** Working end-to-end prototype for live showcase demonstrating walk-in Aadhaar/ABHA patient registration, QR wristband data feeding, AI duplicate-dose/conflict alerting, dual-storage RAG (SQL + `pgvector`), and QR-based hospital referrals with an Aadhaar consent gate.  
**Audience:** AI Coding Agents (Claude Code, Antigravity) & Full-Stack Engineers.

---

## 1. Executive Summary & Core Goals

In local clinics and mid-tier hospitals, doctors are often present for only 2–3 hours per day, leaving rotating nurses and compounders to manage critical medications, injections, and meals. When shifts change or patients are referred to another hospital, manual records fail—leading to duplicate injections, missed doses, and blind handoffs.

This prototype solves these gaps in a **single serverless Next.js web application** (no separate backend server required) with five core capabilities:
1. **Hospital Auth & Dashboard:** Clinics/hospitals register and sign in via Supabase Auth.
2. **Walk-In Patient Registration & QR Wristband:** Register patients with Aadhaar (and optional ABHA ID) without eKYC/OTP bottlenecks, generating a unique UHID and scannable QR wristband. Returning patients are automatically detected via hashed Aadhaar lookup.
3. **Scan-to-Feed Data + AI Conflict Guard + Dual Write:** Nurses/doctors scan a patient's QR wristband to log injections, medicines, blood reports, ECGs, or meals. Before saving, Gemini AI checks the last 24 hours of records for duplicate doses or conflicts and triggers a **Hard Red Alert**. Every saved record is written to both PostgreSQL (structured sections) and `pgvector` (embeddings for RAG).
4. **Discharge / Referral QR + Aadhaar Consent Gate:** Generating a discharge/referral produces a dynamic QR code (`/referral/[token]`). Scanning it requires the receiving doctor to enter the patient's Aadhaar number to confirm consent before unlocking the patient's history.
5. **Sectioned Patient Portal + Zero-Hallucination RAG Chatbot:** Unlocked records are organized into clean tabs (Reports, Medications & Injections, Diet & Notes, AI Alerts) paired with a patient-scoped RAG chatbot that cites exact record timestamps and never hallucinates.

---

## 2. Technology Stack & Environment Variables

### 2.1 Tech Stack
* **Framework:** Next.js 15+ (App Router, TypeScript) — handles both UI and serverless API routes (`src/app/api/**`).
* **Styling & UI:** Tailwind CSS, `lucide-react` icons.
* **Database, Vector Store & Auth:** Supabase (`@supabase/supabase-js`, `@supabase/ssr`) with PostgreSQL + `pgvector` extension.
* **AI & Embeddings:** Google Gemini API (`@google/genai` or `@google/generative-ai`):
  * Reasoning / Conflict Detection / RAG Chat: `gemini-2.5-flash`
  * Embeddings: `text-embedding-004` (768 dimensions)
* **QR Generation & Scanning:** `qrcode.react` (generate wristband & referral QRs), `html5-qrcode` (webcam/mobile browser QR scanner).
* **Deployment Target:** Vercel (zero-config serverless hosting).

### 2.2 Required Environment Variables (`.env.local`)
```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_supabase_service_role_key
GEMINI_API_KEY=your_google_gemini_api_key
AADHAAR_HASH_SALT=your_random_32_char_secret_salt
NEXT_PUBLIC_APP_URL=http://localhost:3000
```
*Security Rule:* `SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, and `AADHAAR_HASH_SALT` must **only** be accessed inside Next.js Server Components or `/api/**` route handlers—never exposed to the client browser.

---

## 3. Database Schema & Vector RPC (`supabase/schema.sql`)

Execute the following SQL in the Supabase SQL Editor as Step 1 of the build:

```sql
-- 1. Enable pgvector extension
create extension if not exists vector;

-- 2. Hospitals (linked to Supabase Auth users)
create table if not exists hospitals (
  id uuid primary key references auth.users(id) on delete cascade,
  hospital_name text not null,
  city text,
  created_at timestamptz default now()
);

-- 3. Patients (Unique UHID + Salted SHA-256 Aadhaar Hash)
create table if not exists patients (
  id uuid primary key default gen_random_uuid(),
  uhid text unique not null,                  -- e.g., "MS-2026-1042" (Encoded in Wristband QR)
  full_name text not null,
  age int,
  gender text,
  aadhaar_hash text unique not null,          -- SHA-256(aadhaar + salt); NEVER store plain Aadhaar
  aadhaar_last4 text not null,                -- Displayed as XXXX-XXXX-1234
  abha_id text,                               -- Optional ABHA number
  allergies text default 'None recorded',
  registered_hospital_id uuid references hospitals(id),
  created_at timestamptz default now()
);

-- 4. Clinical Records (Sectioned Data: Reports, Injections, Medicines, Diet)
create table if not exists clinical_records (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references patients(id) on delete cascade,
  hospital_id uuid references hospitals(id),
  category text not null check (category in ('injection', 'medicine', 'blood_report', 'ecg', 'diet', 'note')),
  title text not null,                        -- e.g., "Inj. Pantoprazole 40mg IV" or "CBC Blood Report"
  details jsonb not null default '{}'::jsonb, -- Structured fields: dosage, route, lab values, notes
  recorded_by text default 'Ward Staff',
  ai_alert text,                              -- Populated if Gemini detected a conflict/warning
  ai_severity text check (ai_severity in ('none', 'warning', 'critical')) default 'none',
  created_at timestamptz default now()
);

-- 5. Patient Embeddings (Strictly Scoped Vector Store for RAG)
create table if not exists patient_embeddings (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references patients(id) on delete cascade,
  record_id uuid not null references clinical_records(id) on delete cascade,
  category text not null,
  content text not null,                      -- Human-readable summary with timestamp & category
  embedding vector(768) not null,             -- Gemini text-embedding-004 output
  created_at timestamptz default now()
);

-- Index for fast vector similarity search
create index if not exists patient_embeddings_patient_idx on patient_embeddings(patient_id);

-- 6. Referral / Discharge QR Tokens
create table if not exists referral_tokens (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references patients(id) on delete cascade,
  created_by_hospital_id uuid references hospitals(id),
  token text unique not null,                 -- Used in URL: /referral/[token]
  discharge_summary text,
  is_active boolean default true,
  created_at timestamptz default now()
);

-- 7. Patient-Scoped Vector Search RPC (Zero Cross-Patient Data Leakage)
create or replace function match_patient_records (
  query_embedding vector(768),
  target_patient_id uuid,
  match_count int default 6
)
returns table (
  record_id uuid,
  category text,
  content text,
  similarity float
)
language sql stable
as $$
  select
    pe.record_id,
    pe.category,
    pe.content,
    1 - (pe.embedding <=> query_embedding) as similarity
  from patient_embeddings pe
  where pe.patient_id = target_patient_id
  order by pe.embedding <=> query_embedding
  limit match_count;
$$;
```

---

## 4. Application Routes & Folder Structure

```text
src/
├── app/
│   ├── layout.tsx                        # Root layout, clinical Inter font, toast provider
│   ├── page.tsx                          # Landing page with "Hospital Login" & "Scan Referral QR" CTAs
│   ├── login/page.tsx                    # Hospital Login / Registration (Supabase Auth)
│   ├── dashboard/
│   │   ├── page.tsx                      # Hospital Dashboard: Patient list, Register button, Scan Wristband button
│   │   ├── scan/page.tsx                 # Live QR Wristband Scanner + Manual UHID Fallback
│   │   └── patients/[id]/page.tsx        # Patient Portal: Wristband QR, Feed Data, Sectioned Tabs, Referral QR, RAG Chat
│   ├── referral/
│   │   └── [token]/page.tsx              # Public Referral Route: Aadhaar Consent Gate -> Unlocked Sectioned View + RAG Chat
│   └── api/
│       ├── patients/
│       │   ├── register/route.ts         # Walk-in Aadhaar/ABHA registration + returning patient check
│       │   └── lookup/route.ts           # Lookup patient by UHID or Aadhaar hash (requires Aadhaar confirm for history)
│       ├── records/
│       │   ├── check-conflict/route.ts   # Gemini 24h AI conflict & duplicate-dose check
│       │   └── create/route.ts           # Dual write: clinical_records + Gemini embedding -> patient_embeddings
│       ├── referrals/
│       │   ├── create/route.ts           # Generate referral token & QR URL
│       │   └── verify/route.ts           # Verify Aadhaar hash against token's patient -> return unlocked records
│       └── chat/
│           └── route.ts                  # Patient-scoped RAG chatbot (embed query -> RPC -> grounded Gemini answer)
├── components/
│   ├── Navbar.tsx
│   ├── RegisterPatientModal.tsx
│   ├── WristbandQrCard.tsx               # Printable/viewable QR Wristband with UHID
│   ├── QrScanner.tsx                     # html5-qrcode camera wrapper + manual UHID input
│   ├── FeedRecordForm.tsx                # Category-specific form + Hard Red Conflict Alert modal
│   ├── SectionedRecordsView.tsx          # Tabs: All | Reports (Blood/ECG) | Meds & Injections | Diet & Notes | AI Alerts
│   ├── ReferralQrModal.tsx               # Generates & displays /referral/[token] QR + copyable link
│   └── ClinicalRagChatbot.tsx            # Interactive side-panel chatbot with source citations
└── lib/
    ├── supabase/
    │   ├── client.ts                     # Browser Supabase client
    │   └── server.ts                     # Server & Service-Role Supabase client
    ├── crypto.ts                         # SHA-256 Aadhaar hashing helper (server-only)
    └── gemini.ts                         # Gemini text generation & 768-dim embedding helpers
```

---

## 5. Detailed Functional & API Specifications

### 5.1 Walk-In Patient Registration & Returning Patient Lookup
* **Endpoint:** `POST /api/patients/register`
* **Input:** `{ full_name, age, gender, aadhaar_number, abha_id?, allergies? }`
* **Behavior:**
  1. Validate 12-digit `aadhaar_number` (strip spaces/dashes).
  2. Compute `aadhaar_hash = sha256(aadhaar_number + process.env.AADHAAR_HASH_SALT)` and extract `aadhaar_last4`.
  3. Query `patients` by `aadhaar_hash`:
     * **If patient already exists:** Return `{ status: "existing", patient }` so the UI displays: *"Existing Patient Found (UHID: MS-2026-XXXX) — Aadhaar Confirmed. Loading previous multi-hospital history."*
     * **If new patient:** Generate unique `uhid` (`MS-2026-` + 4 random digits), insert into `patients`, and return `{ status: "created", patient }`.
* **UI:** Immediately displays the **Wristband QR Card** encoding the patient's `uhid` (with a button to jump directly to `/dashboard/patients/[id]`).

### 5.2 Scan-to-Feed Data + AI Conflict Check + Dual Write (DB + Vector DB)
* **Step A — Conflict Pre-Check (`POST /api/records/check-conflict`)**
  * **Input:** `{ patient_id, category, title, details }`
  * **Behavior:**
    1. Fetch the patient's `allergies` and all `clinical_records` from the last 24 hours.
    2. Call Gemini (`gemini-2.5-flash`) with `responseMimeType: "application/json"`:
       * *System Instruction:* Analyze the proposed new entry against the patient's last 24-hour history and allergies. Flag: (a) duplicate injection or medicine administered within 12 hours, (b) drug-drug or drug-food interaction, or (c) critical abnormal lab/ECG values.
       * *Required JSON Output:* `{ "is_conflict": boolean, "severity": "none" | "warning" | "critical", "alert_message": string, "suggestion": string }`
  * **UI Handling:** If `is_conflict === true`, display a prominent **Hard Red Safety Alert Modal** showing the exact conflict (e.g., *"DUPLICATE DOSE BLOCKED: Inj. Pantoprazole 40mg was already administered 2 hours ago"*). Give the staff member two buttons: **Cancel Administration (Recommended)** or **Override & Log Anyway** (which saves the record with `ai_alert` attached).
* **Step B — Dual Write (`POST /api/records/create`)**
  * **Input:** `{ patient_id, category, title, details, recorded_by, ai_alert?, ai_severity? }`
  * **Behavior:**
    1. Insert structured row into `clinical_records`.
    2. Build a clean, timestamped summary string:
       `"[YYYY-MM-DD HH:MM] Category: {category.toUpperCase()} | Title: {title} | Details: {JSON.stringify(details)} | AI Alert: {ai_alert || 'None'}"`
    3. Generate a 768-dim vector embedding using Gemini `text-embedding-004`.
    4. Insert `{ patient_id, record_id, category, content, embedding }` into `patient_embeddings`.

### 5.3 Sectioned Patient View (`SectionedRecordsView.tsx`)
Display records in clean, filterable tabs so doctors never have to dig through raw lists:
* **Tab 1: Reports** (`blood_report`, `ecg`) — displays structured key-value metrics clearly.
* **Tab 2: Medications & Injections** (`injection`, `medicine`) — shows exact administration timestamps and dosage badges.
* **Tab 3: Diet & Ward Notes** (`diet`, `note`) — tracks meals eaten and observations.
* **Tab 4: AI Safety Alerts** — filters all records where `ai_severity !== 'none'`.

### 5.4 Discharge / Referral QR + Aadhaar Consent Gate
* **Create Referral (`POST /api/referrals/create`):**
  * Generates a cryptographically random URL-safe `token`, inserts into `referral_tokens`, and returns `{ token, referral_url: "${NEXT_PUBLIC_APP_URL}/referral/${token}" }`.
  * UI renders the QR code via `qrcode.react` plus a clickable link for easy laptop demoing.
* **Verify & Unlock (`/referral/[token]` + `POST /api/referrals/verify`):**
  * Visiting `/referral/[token]` initially renders **only** a clean Consent Verification Gate (no private patient data exposed before verification).
  * Prompts the receiving doctor: *"Enter Patient's 12-Digit Aadhaar Number to Confirm Consent & Unlock Records."*
  * Displays an info badge: *"Phase 2 Roadmap: Automated Aadhaar OTP patient consent verification."*
  * `POST /api/referrals/verify` hashes the entered Aadhaar and compares it against the `aadhaar_hash` of the patient linked to `token`.
  * **If mismatch:** Return `403` with *"Aadhaar verification failed. Patient consent not confirmed."*
  * **If match:** Return `{ patient, records, referral_summary }` and unlock the full **Sectioned Patient View + Clinical RAG Chatbot** on the page.

### 5.5 Grounded Patient-Specific RAG Chatbot (`POST /api/chat`)
* **Input:** `{ patient_id, message, referral_token?, aadhaar_number? }` (verify session auth OR valid referral token + Aadhaar match).
* **Behavior:**
  1. Embed `message` using Gemini `text-embedding-004`.
  2. Call Supabase RPC `match_patient_records(query_embedding, patient_id, 6)` so retrieval is **strictly isolated to that single patient**.
  3. Also include patient demographics (`full_name`, `age`, `allergies`) as header context.
  4. Call Gemini (`gemini-2.5-flash`) with strict grounding prompt:
     > *"You are MediShield AI Clinical Assistant. Answer the doctor's question ONLY using the provided patient records. Always cite the exact record title and timestamp in brackets (e.g., [Inj. Pantoprazole 40mg - 2026-11-27 14:15]). Never guess or extrapolate. If the requested information is not in the records, respond: 'Not recorded in patient file.'"*
  5. Return `{ reply, sources }`.

---

## 6. UI/UX Design Guidelines
* **Color Palette:** Clinical Navy (`#0F172A`), Medical Teal (`#0F766E`), Clean Slate Background (`#F8FAFC`), White Cards (`#FFFFFF`), and Alert Red (`#DC2626`) reserved strictly for conflict warnings and duplicate-dose locks.
* **Demo Ergonomics:**
  * Every QR scanner screen must include a **"Or enter UHID manually"** input fallback in case the laptop webcam is unavailable during the live presentation.
  * Include a **"Quick Fill Sample"** button on the Feed Data form (e.g., *"Sample Injection"*, *"Sample Blood Report"*) so data entry during the live demo takes 2 seconds.

---

## 7. Step-by-Step Build Plan for the Coding Agent

Execute and verify these 6 milestones in strict order:

* **Milestone 1: Project Initialization & Database Setup**
  * Initialize Next.js (App Router, TypeScript, Tailwind CSS) and install `@supabase/supabase-js`, `@supabase/ssr`, `@google/genai`, `lucide-react`, `qrcode.react`, `html5-qrcode`.
  * Create `supabase/schema.sql`, `.env.example`, `src/lib/supabase/*`, `src/lib/crypto.ts`, and `src/lib/gemini.ts`.
* **Milestone 2: Hospital Auth & Dashboard Shell**
  * Build `/login` (Hospital Sign Up / Sign In via Supabase Auth, creating a `hospitals` row on sign up).
  * Build `/dashboard` showing registered patients, quick search, and "Register New Patient" / "Scan Wristband" actions.
* **Milestone 3: Walk-In Patient Registration & QR Wristband**
  * Implement `POST /api/patients/register` (with SHA-256 hashing and returning-patient detection).
  * Build `RegisterPatientModal.tsx` and `WristbandQrCard.tsx`.
* **Milestone 4: Scan-to-Feed, AI Conflict Check & Dual Write (SQL + pgvector)**
  * Build `/dashboard/scan` (`QrScanner.tsx`) and `/dashboard/patients/[id]` (`SectionedRecordsView.tsx` + `FeedRecordForm.tsx`).
  * Implement `POST /api/records/check-conflict` (Gemini JSON conflict check + Red Alert Modal) and `POST /api/records/create` (SQL insert + 768-dim embedding insert).
* **Milestone 5: Patient-Specific Grounded RAG Chatbot**
  * Implement `POST /api/chat` calling `match_patient_records` RPC and grounded Gemini response.
  * Wire `ClinicalRagChatbot.tsx` into the Patient Dashboard side panel with suggested quick-prompt buttons (e.g., *"Last 24h injections?"*, *"Any abnormal reports or alerts?"*).
* **Milestone 6: Referral / Discharge QR & Aadhaar Consent Gate**
  * Implement `POST /api/referrals/create` and `POST /api/referrals/verify`.
  * Build `ReferralQrModal.tsx` and `/referral/[token]/page.tsx` with the Aadhaar Consent Gate unlocking the sectioned view and RAG chatbot.

---

## 8. End-to-End Verification Checklist (Live Showcase Script)

Before finishing, verify all 5 demo steps pass cleanly without console errors:
1. **Register & Wristband:** Register a new patient with a 12-digit test Aadhaar → confirm `patients` table stores only `aadhaar_hash` and `aadhaar_last4`, and Wristband QR renders with a unique `uhid`.
2. **Feed & Duplicate-Dose Red Alert:** Log `"Inj. Pantoprazole 40mg IV"` → verify row exists in both `clinical_records` and `patient_embeddings`. Attempt to log `"Inj. Pantoprazole 40mg IV"` again → confirm **Hard Red Conflict Modal** triggers immediately.
3. **Sectioned View & RAG Chat:** Log a Blood Report (e.g., `"Hb: 9.2 g/dL, Platelets: 95,000"`). Ask the RAG chatbot *"What injections were given and is there any abnormal blood report?"* → confirm cited, accurate answer. Ask *"Does the patient have any MRI scan?"* → confirm it replies *"Not recorded in patient file."*
4. **Referral QR & Aadhaar Gate:** Click **Generate Referral QR** → open `/referral/[token]` in an incognito tab → enter a wrong Aadhaar (verify `403` blocked) → enter the correct Aadhaar (verify full sectioned portal + RAG chatbot unlocks).
5. **Returning Patient Continuity:** Go to Register New Patient → enter the same patient's Aadhaar again → confirm the system detects the existing patient and loads their prior history instead of creating a duplicate.
````