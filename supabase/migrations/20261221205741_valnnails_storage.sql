-- VALNNAILS: backend-only relational storage. Reviewed remote approval required.
-- No client records or demo imports. One application writer with persistent journal.
create table public.valn_meta (
  singleton boolean primary key check (singleton),
  schema_version integer not null check (schema_version = 1),
  revision bigint not null check (revision >= 0),
  settings jsonb not null check (jsonb_typeof(settings) = 'object' and (settings->>'capacity')::integer between 0 and 50 and (not (settings->>'enabled')::boolean or (settings->>'capacity')::integer > 0)),
  last_sync_at timestamptz,
  sync_error text,
  last_commit text
);
alter table public.valn_meta enable row level security;
revoke all on public.valn_meta from public, anon, authenticated;
revoke all on public.valn_meta from service_role;
grant select, update on public.valn_meta to service_role;

create table public.valn_services (
  id text primary key check (length(id) between 1 and 80),
  category text not null,
  name text not null check (length(name) between 2 and 80),
  base_cop numeric(12,0) not null check (base_cop between 0 and 1000000000),
  duration_min integer not null check (duration_min between 5 and 600),
  active boolean not null,
  position integer not null check (position >= 0)
);
alter table public.valn_services enable row level security;
revoke all on public.valn_services from public, anon, authenticated;
revoke all on public.valn_services from service_role;
grant select, insert, update on public.valn_services to service_role;

create table public.valn_employees (
  id text primary key check (length(id) between 1 and 80),
  name text not null check (length(name) between 2 and 80),
  active boolean not null,
  position integer not null check (position >= 0)
);
alter table public.valn_employees enable row level security;
revoke all on public.valn_employees from public, anon, authenticated;
revoke all on public.valn_employees from service_role;
grant select, insert, update on public.valn_employees to service_role;

create table public.valn_appointments (
  id uuid primary key,
  booking_key uuid not null unique,
  name text not null check (length(name) between 2 and 100),
  phone text not null check (phone ~ '^\+?[1-9][0-9]{6,14}$'),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status text not null check (status in ('confirmed','cancelled','completed')),
  conflicts jsonb not null check (jsonb_typeof(conflicts) = 'array'),
  google_event_id text not null unique,
  created_at timestamptz not null,
  updated_at timestamptz not null,
  position integer not null check (position >= 0),
  check (ends_at > starts_at)
);
alter table public.valn_appointments enable row level security;
revoke all on public.valn_appointments from public, anon, authenticated;
revoke all on public.valn_appointments from service_role;
grant select, insert, update on public.valn_appointments to service_role;

create table public.valn_records (
  id uuid primary key,
  appointment_id uuid references public.valn_appointments(id) on delete restrict,
  name text not null check (length(name) between 2 and 100),
  phone text not null check (phone ~ '^\+?[1-9][0-9]{6,14}$'),
  service_date date not null,
  collected_cop numeric(12,0) not null check (collected_cop between 0 and 1000000000),
  status text not null check (status in ('active','annulled')),
  created_at timestamptz not null,
  updated_at timestamptz not null,
  position integer not null check (position >= 0)
);
alter table public.valn_records enable row level security;
revoke all on public.valn_records from public, anon, authenticated;
revoke all on public.valn_records from service_role;
grant select, insert, update on public.valn_records to service_role;

create table public.valn_appointment_lines (
  id uuid primary key,
  appointment_id uuid not null references public.valn_appointments(id) on delete restrict,
  service_id text not null references public.valn_services(id) on delete restrict,
  category text not null,
  name text not null,
  base_cop numeric(12,0) not null check (base_cop between 0 and 1000000000),
  duration_min integer not null check (duration_min between 5 and 600),
  employee_id text references public.valn_employees(id) on delete restrict,
  position integer not null check (position >= 0)
);
alter table public.valn_appointment_lines enable row level security;
revoke all on public.valn_appointment_lines from public, anon, authenticated;
revoke all on public.valn_appointment_lines from service_role;
grant select, insert, update, delete on public.valn_appointment_lines to service_role;

create table public.valn_record_lines (
  id uuid primary key,
  record_id uuid not null references public.valn_records(id) on delete restrict,
  service_id text not null references public.valn_services(id) on delete restrict,
  category text not null,
  name text not null,
  base_cop numeric(12,0) not null check (base_cop between 0 and 1000000000),
  duration_min integer not null check (duration_min between 5 and 600),
  employee_id text references public.valn_employees(id) on delete restrict,
  extra_cop numeric(12,0) not null check (extra_cop between 0 and 1000000000),
  total_cop numeric(12,0) generated always as (base_cop + extra_cop) stored,
  position integer not null check (position >= 0)
);
alter table public.valn_record_lines enable row level security;
revoke all on public.valn_record_lines from public, anon, authenticated;
revoke all on public.valn_record_lines from service_role;
grant select, insert, update, delete on public.valn_record_lines to service_role;

create table public.valn_payments (
  id uuid primary key,
  appointment_id uuid references public.valn_appointments(id) on delete restrict,
  record_id uuid references public.valn_records(id) on delete restrict,
  amount_cop numeric(12,0) not null check (amount_cop between 0 and 1000000000),
  receipt_id uuid unique,
  status text not null check (status in ('pending','verified','rejected')),
  created_at timestamptz not null,
  updated_at timestamptz not null,
  position integer not null check (position >= 0),
  check (appointment_id is not null or record_id is not null)
);
alter table public.valn_payments enable row level security;
revoke all on public.valn_payments from public, anon, authenticated;
revoke all on public.valn_payments from service_role;
grant select, insert, update on public.valn_payments to service_role;

create table public.valn_audit (
  id uuid primary key,
  entity text not null,
  entity_id text not null,
  action text not null,
  before_value text not null,
  after_value text not null,
  actor text not null,
  at timestamptz not null,
  position integer not null check (position >= 0)
);
alter table public.valn_audit enable row level security;
revoke all on public.valn_audit from public, anon, authenticated;
revoke all on public.valn_audit from service_role;
grant select, insert on public.valn_audit to service_role;

create table public.valn_busy (
  id text primary key,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  position integer not null check (position >= 0),
  check (ends_at > starts_at)
);
alter table public.valn_busy enable row level security;
revoke all on public.valn_busy from public, anon, authenticated;
revoke all on public.valn_busy from service_role;
grant select, insert, update, delete on public.valn_busy to service_role;

create index valn_appointments_start on public.valn_appointments(starts_at) where status='confirmed';
create index valn_appointment_lines_parent on public.valn_appointment_lines(appointment_id, position);
create index valn_appointment_lines_employee on public.valn_appointment_lines(employee_id);
create index valn_record_lines_parent on public.valn_record_lines(record_id, position);
create index valn_record_lines_employee on public.valn_record_lines(employee_id);
create index valn_appointment_lines_service on public.valn_appointment_lines(service_id);
create index valn_record_lines_service on public.valn_record_lines(service_id);
create index valn_records_appointment on public.valn_records(appointment_id);
create unique index valn_record_per_appointment on public.valn_records(appointment_id) where status='active' and appointment_id is not null;
create index valn_payments_appointment on public.valn_payments(appointment_id);
create index valn_payments_record on public.valn_payments(record_id);
create index valn_audit_entity on public.valn_audit(entity, entity_id, at);
create index valn_records_date on public.valn_records(service_date);

alter table public.valn_services add check (category in ('Polygel','Soft gel','Semipermanente','Base rubber','Tradicional','Ondulado de pestañas','Depilación'));
alter table public.valn_appointment_lines add check (category in ('Polygel','Soft gel','Semipermanente','Base rubber','Tradicional','Ondulado de pestañas','Depilación'));
alter table public.valn_record_lines add check (category in ('Polygel','Soft gel','Semipermanente','Base rubber','Tradicional','Ondulado de pestañas','Depilación'));

insert into public.valn_meta(singleton,schema_version,revision,settings) values (true,1,0,'{"name":"VALNNAILS","capacity":0,"enabled":false,"leadHours":24,"horizonDays":7,"stepMin":30,"bufferMin":15,"weekly":[{"day":1,"intervals":[]},{"day":2,"intervals":[]},{"day":3,"intervals":[]},{"day":4,"intervals":[]},{"day":5,"intervals":[]},{"day":6,"intervals":[]},{"day":7,"intervals":[]}],"blocks":[]}'::jsonb);
insert into public.valn_services(id,category,name,base_cop,duration_min,active,position) values
  ('polygel-bano','Polygel','Baño o mantenimiento',100000,150,true,0),
  ('polygel-montura','Polygel','Montura',120000,150,true,1),
  ('soft-mantenimiento','Soft gel','Mantenimiento',80000,150,true,2),
  ('soft-montura','Soft gel','Montura',100000,150,true,3),
  ('semi-manos','Semipermanente','Manos',50000,90,true,4),
  ('semi-pies','Semipermanente','Pies',50000,90,true,5),
  ('semi-ambos','Semipermanente','Manos y pies',100000,180,true,6),
  ('rubber','Base rubber','Base rubber',90000,90,true,7),
  ('tradicional-manos','Tradicional','Manos',25000,60,true,8),
  ('tradicional-pies','Tradicional','Pies',40000,60,true,9),
  ('tradicional-ambos','Tradicional','Manos y pies',65000,120,true,10),
  ('pestanas','Ondulado de pestañas','Ondulado de pestañas',50000,60,true,11),
  ('depilacion-cejas','Depilación','Cejas',12000,10,true,12),
  ('depilacion-bigote','Depilación','Bigote',8000,5,true,13),
  ('depilacion-piernas','Depilación','Piernas',50000,30,true,14),
  ('depilacion-axilas','Depilación','Axilas',20000,15,true,15),
  ('depilacion-bikini','Depilación','Bikini',70000,60,true,16);

create function public.valn_health() returns jsonb
language sql stable security invoker set search_path='' as $$
  select jsonb_build_object('schemaVersion',schema_version,'revision',revision) from public.valn_meta where singleton;
$$;

create function public.valn_read_state() returns jsonb
language sql stable security invoker set search_path='' as $$
  select jsonb_build_object('meta',(select to_jsonb(m)-'last_commit' from public.valn_meta m where singleton),
    'services', coalesce((select jsonb_agg(to_jsonb(t) order by t.position) from public.valn_services t),'[]'::jsonb),
    'employees', coalesce((select jsonb_agg(to_jsonb(t) order by t.position) from public.valn_employees t),'[]'::jsonb),
    'appointments', coalesce((select jsonb_agg(to_jsonb(t) order by t.position) from public.valn_appointments t),'[]'::jsonb),
    'records', coalesce((select jsonb_agg(to_jsonb(t) order by t.position) from public.valn_records t),'[]'::jsonb),
    'appointment_lines', coalesce((select jsonb_agg(to_jsonb(t) order by t.position, t.id) from public.valn_appointment_lines t),'[]'::jsonb),
    'record_lines', coalesce((select jsonb_agg(to_jsonb(t) order by t.position, t.id) from public.valn_record_lines t),'[]'::jsonb),
    'payments', coalesce((select jsonb_agg(to_jsonb(t) order by t.position) from public.valn_payments t),'[]'::jsonb),
    'audit', coalesce((select jsonb_agg(to_jsonb(t) order by t.position) from public.valn_audit t),'[]'::jsonb),
    'busy', coalesce((select jsonb_agg(to_jsonb(t) order by t.position) from public.valn_busy t),'[]'::jsonb));
$$;

create function public.valn_commit(p_state jsonb, p_commit_id text) returns bigint
language plpgsql security invoker set search_path='' as $$
declare current_revision bigint; previous_commit text; next_revision bigint;
begin
  if p_commit_id is null or p_commit_id !~ '^[a-f0-9]{64}$' or p_state is null then
    raise exception 'Invalid commit' using errcode='22023';
  end if;
  select revision,last_commit into strict current_revision,previous_commit from public.valn_meta where singleton for update;
  next_revision := (p_state->'meta'->>'revision')::bigint;
  if next_revision=current_revision and p_commit_id=previous_commit then return current_revision; end if;
  if next_revision is null or next_revision<>current_revision+1 or (p_state->'meta'->>'schema_version')::integer<>1 then
    raise exception 'Revision conflict' using errcode='40001';
  end if;
  if jsonb_typeof(p_state->'services') is distinct from 'array' then raise exception 'Missing services' using errcode='22023'; end if;
  if jsonb_typeof(p_state->'employees') is distinct from 'array' then raise exception 'Missing employees' using errcode='22023'; end if;
  if jsonb_typeof(p_state->'appointments') is distinct from 'array' then raise exception 'Missing appointments' using errcode='22023'; end if;
  if jsonb_typeof(p_state->'records') is distinct from 'array' then raise exception 'Missing records' using errcode='22023'; end if;
  if jsonb_typeof(p_state->'appointment_lines') is distinct from 'array' then raise exception 'Missing appointment_lines' using errcode='22023'; end if;
  if jsonb_typeof(p_state->'record_lines') is distinct from 'array' then raise exception 'Missing record_lines' using errcode='22023'; end if;
  if jsonb_typeof(p_state->'payments') is distinct from 'array' then raise exception 'Missing payments' using errcode='22023'; end if;
  if jsonb_typeof(p_state->'audit') is distinct from 'array' then raise exception 'Missing audit' using errcode='22023'; end if;
  if jsonb_typeof(p_state->'busy') is distinct from 'array' then raise exception 'Missing busy' using errcode='22023'; end if;
  if exists (select 1 from public.valn_services t where not exists (select 1 from jsonb_array_elements(p_state->'services') v where v->>'id'=t.id::text)) then
    raise exception 'Historical entities cannot be removed' using errcode='23514';
  end if;
  if exists (select 1 from public.valn_employees t where not exists (select 1 from jsonb_array_elements(p_state->'employees') v where v->>'id'=t.id::text)) then
    raise exception 'Historical entities cannot be removed' using errcode='23514';
  end if;
  if exists (select 1 from public.valn_appointments t where not exists (select 1 from jsonb_array_elements(p_state->'appointments') v where v->>'id'=t.id::text)) then
    raise exception 'Historical entities cannot be removed' using errcode='23514';
  end if;
  if exists (select 1 from public.valn_records t where not exists (select 1 from jsonb_array_elements(p_state->'records') v where v->>'id'=t.id::text)) then
    raise exception 'Historical entities cannot be removed' using errcode='23514';
  end if;
  if exists (select 1 from public.valn_payments t where not exists (select 1 from jsonb_array_elements(p_state->'payments') v where v->>'id'=t.id::text)) then
    raise exception 'Historical entities cannot be removed' using errcode='23514';
  end if;
  if exists (select 1 from public.valn_audit t where not exists (select 1 from jsonb_array_elements(p_state->'audit') v where v->>'id'=t.id::text)) then
    raise exception 'Historical entities cannot be removed' using errcode='23514';
  end if;
  if exists (select 1 from public.valn_audit a join jsonb_populate_recordset(null::public.valn_audit,p_state->'audit') v on v.id=a.id where a is distinct from v) then
    raise exception 'Audit is immutable' using errcode='23514';
  end if;
  delete from public.valn_appointment_lines t where not exists (select 1 from jsonb_array_elements(p_state->'appointment_lines') v where v->>'id'=t.id::text);
  delete from public.valn_record_lines t where not exists (select 1 from jsonb_array_elements(p_state->'record_lines') v where v->>'id'=t.id::text);
  delete from public.valn_busy t where not exists (select 1 from jsonb_array_elements(p_state->'busy') v where v->>'id'=t.id::text);

  insert into public.valn_services (id, category, name, base_cop, duration_min, active, position)
  select v.id, v.category, v.name, v.base_cop, v.duration_min, v.active, v.position from jsonb_populate_recordset(null::public.valn_services, p_state->'services') v order by v.position
  on conflict (id) do update set category=excluded.category, name=excluded.name, base_cop=excluded.base_cop, duration_min=excluded.duration_min, active=excluded.active, position=excluded.position;

  insert into public.valn_employees (id, name, active, position)
  select v.id, v.name, v.active, v.position from jsonb_populate_recordset(null::public.valn_employees, p_state->'employees') v order by v.position
  on conflict (id) do update set name=excluded.name, active=excluded.active, position=excluded.position;

  insert into public.valn_appointments (id, booking_key, name, phone, starts_at, ends_at, status, conflicts, google_event_id, created_at, updated_at, position)
  select v.id, v.booking_key, v.name, v.phone, v.starts_at, v.ends_at, v.status, v.conflicts, v.google_event_id, v.created_at, v.updated_at, v.position from jsonb_populate_recordset(null::public.valn_appointments, p_state->'appointments') v order by v.position
  on conflict (id) do update set booking_key=excluded.booking_key, name=excluded.name, phone=excluded.phone, starts_at=excluded.starts_at, ends_at=excluded.ends_at, status=excluded.status, conflicts=excluded.conflicts, google_event_id=excluded.google_event_id, created_at=excluded.created_at, updated_at=excluded.updated_at, position=excluded.position;

  insert into public.valn_records (id, appointment_id, name, phone, service_date, collected_cop, status, created_at, updated_at, position)
  select v.id, v.appointment_id, v.name, v.phone, v.service_date, v.collected_cop, v.status, v.created_at, v.updated_at, v.position from jsonb_populate_recordset(null::public.valn_records, p_state->'records') v order by v.position
  on conflict (id) do update set appointment_id=excluded.appointment_id, name=excluded.name, phone=excluded.phone, service_date=excluded.service_date, collected_cop=excluded.collected_cop, status=excluded.status, created_at=excluded.created_at, updated_at=excluded.updated_at, position=excluded.position;

  insert into public.valn_appointment_lines (id, appointment_id, service_id, category, name, base_cop, duration_min, employee_id, position)
  select v.id, v.appointment_id, v.service_id, v.category, v.name, v.base_cop, v.duration_min, v.employee_id, v.position from jsonb_populate_recordset(null::public.valn_appointment_lines, p_state->'appointment_lines') v order by v.position
  on conflict (id) do update set appointment_id=excluded.appointment_id, service_id=excluded.service_id, category=excluded.category, name=excluded.name, base_cop=excluded.base_cop, duration_min=excluded.duration_min, employee_id=excluded.employee_id, position=excluded.position;

  insert into public.valn_record_lines (id, record_id, service_id, category, name, base_cop, duration_min, employee_id, extra_cop, position)
  select v.id, v.record_id, v.service_id, v.category, v.name, v.base_cop, v.duration_min, v.employee_id, v.extra_cop, v.position from jsonb_populate_recordset(null::public.valn_record_lines, p_state->'record_lines') v order by v.position
  on conflict (id) do update set record_id=excluded.record_id, service_id=excluded.service_id, category=excluded.category, name=excluded.name, base_cop=excluded.base_cop, duration_min=excluded.duration_min, employee_id=excluded.employee_id, extra_cop=excluded.extra_cop, position=excluded.position;

  insert into public.valn_payments (id, appointment_id, record_id, amount_cop, receipt_id, status, created_at, updated_at, position)
  select v.id, v.appointment_id, v.record_id, v.amount_cop, v.receipt_id, v.status, v.created_at, v.updated_at, v.position from jsonb_populate_recordset(null::public.valn_payments, p_state->'payments') v order by v.position
  on conflict (id) do update set appointment_id=excluded.appointment_id, record_id=excluded.record_id, amount_cop=excluded.amount_cop, receipt_id=excluded.receipt_id, status=excluded.status, created_at=excluded.created_at, updated_at=excluded.updated_at, position=excluded.position;

  insert into public.valn_audit (id, entity, entity_id, action, before_value, after_value, actor, at, position)
  select v.id, v.entity, v.entity_id, v.action, v.before_value, v.after_value, v.actor, v.at, v.position from jsonb_populate_recordset(null::public.valn_audit, p_state->'audit') v order by v.position
  on conflict (id) do nothing;

  insert into public.valn_busy (id, starts_at, ends_at, position)
  select v.id, v.starts_at, v.ends_at, v.position from jsonb_populate_recordset(null::public.valn_busy, p_state->'busy') v order by v.position
  on conflict (id) do update set starts_at=excluded.starts_at, ends_at=excluded.ends_at, position=excluded.position;

  update public.valn_meta set
    revision=next_revision, schema_version=(p_state->'meta'->>'schema_version')::integer,
    settings=p_state->'meta'->'settings', last_sync_at=(p_state->'meta'->>'last_sync_at')::timestamptz,
    sync_error=p_state->'meta'->>'sync_error', last_commit=p_commit_id where singleton;
  return next_revision;
end;
$$;

revoke all on function public.valn_health() from public,anon,authenticated;
revoke all on function public.valn_read_state() from public,anon,authenticated;
revoke all on function public.valn_commit(jsonb,text) from public,anon,authenticated;
grant execute on function public.valn_health(), public.valn_read_state(), public.valn_commit(jsonb,text) to service_role;

-- Private files are served through the application's authenticated receipt route.
-- No anon/authenticated Storage policies are created.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('valnnails-receipts','valnnails-receipts',false,5242880,array['image/jpeg','image/png','image/webp']);

-- Existing platform event-trigger helper: retain its behavior and owner access.
do $hardening$ begin
  if to_regprocedure('public.rls_auto_enable()') is not null then
    revoke execute on function public.rls_auto_enable() from public,anon,authenticated;
  end if;
end $hardening$;
notify pgrst, 'reload schema';
