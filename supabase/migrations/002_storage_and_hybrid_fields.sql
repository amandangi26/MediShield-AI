-- MediShield AI Migration: Storage bucket & Hybrid Schema alignment
-- Run this in the Supabase SQL Editor.

-- 1. Ensure patient-reports storage bucket exists and is public for viewing
insert into storage.buckets (id, name, public)
values ('patient-reports', 'patient-reports', true)
on conflict (id) do update set public = true;

-- 2. Storage RLS Policies for patient-reports
create policy "Service role full access on patient-reports"
on storage.objects for all
to service_role
using (bucket_id = 'patient-reports')
with check (bucket_id = 'patient-reports');

create policy "Allow read access on patient-reports"
on storage.objects for select
to public
using (bucket_id = 'patient-reports');

-- 3. Fast index on capture_mode inside clinical_records.details JSONB
create index if not exists idx_clinical_records_capture_mode
on clinical_records ((details->>'capture_mode'));

-- 4. Document Hybrid JSONB structure on clinical_records.details
comment on column clinical_records.details is 'Hybrid schema: {
  structured: { ...tab-specific fields... },
  unstructured_notes: text,
  extra_attributes: { key: value },
  raw_input: text,
  report_values: [ { test, value, unit, reference_range, status } ],
  file_url: text,
  capture_mode: "manual" | "voice" | "vial_scan" | "report_upload"
}';
