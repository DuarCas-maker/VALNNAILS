-- DESTRUCTIVE: local disposable test database only. Remote execution needs separate approval.
-- Keep a DB+Storage backup and close application writes before any production rollback.
drop function if exists public.valn_commit(jsonb,text);
drop function if exists public.valn_read_state();
drop function if exists public.valn_health();
drop table if exists public.valn_payments;
drop table if exists public.valn_record_lines;
drop table if exists public.valn_appointment_lines;
drop table if exists public.valn_audit;
drop table if exists public.valn_busy;
drop table if exists public.valn_records;
drop table if exists public.valn_appointments;
drop table if exists public.valn_employees;
drop table if exists public.valn_services;
drop table if exists public.valn_meta;
delete from storage.buckets where id='valnnails-receipts';
-- Intentionally retain the restricted ACL on rls_auto_enable(): never broaden
-- access to a privileged platform function as part of an application rollback.
