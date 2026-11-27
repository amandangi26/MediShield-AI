-- MediShield AI — database schema
-- Run this whole file once in the Supabase SQL Editor (it is safe to re-run).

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

create index if not exists clinical_records_patient_time_idx
  on clinical_records(patient_id, created_at desc);

-- 5. Patient Embeddings (Strictly Scoped Vector Store for RAG)
create table if not exists patient_embeddings (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references patients(id) on delete cascade,
  record_id uuid not null references clinical_records(id) on delete cascade,
  category text not null,
  content text not null,                      -- Human-readable summary with timestamp & category
  embedding vector(768) not null,             -- 768-dim Gemini embedding
  created_at timestamptz default now()
);

-- Index for fast patient-scoped lookups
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

-- 8. Lock the tables down (addition to the PRD schema).
-- The app reads and writes exclusively through server-side API routes using the
-- service-role key, which bypasses RLS. Enabling RLS with no policies means the
-- public anon key (which ships to every browser) cannot read patient data directly.
alter table hospitals          enable row level security;
alter table patients           enable row level security;
alter table clinical_records   enable row level security;
alter table patient_embeddings enable row level security;
alter table referral_tokens    enable row level security;

-- 9. Explicitly grant permissions to service_role, authenticated, and anon roles
grant usage on schema public to postgres, anon, authenticated, service_role;
grant all privileges on all tables in schema public to postgres, anon, authenticated, service_role;
grant all privileges on all sequences in schema public to postgres, anon, authenticated, service_role;
grant all privileges on all routines in schema public to postgres, anon, authenticated, service_role;

alter default privileges in schema public grant all on tables to postgres, anon, authenticated, service_role;
alter default privileges in schema public grant all on sequences to postgres, anon, authenticated, service_role;
alter default privileges in schema public grant all on routines to postgres, anon, authenticated, service_role;
