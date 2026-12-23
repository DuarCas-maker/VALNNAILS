begin;
do $$ begin
if exists(select 1 from public.valn_categories where id not in ('category-0','category-1','category-2','category-3','category-4','category-5','category-6','category-7')) or exists(select 1 from public.valn_categories where image_id is not null) or exists(select 1 from public.valn_services where unit is not null) or exists(select 1 from public.valn_appointment_lines where unit is not null) or exists(select 1 from public.valn_record_lines where unit is not null) then raise exception 'Catalog data exists; retain compatible schema and code'; end if;
end $$;
create or replace function public.valn_read_state() returns jsonb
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
create or replace function public.valn_commit(p_state jsonb, p_commit_id text) returns bigint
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

  insert into public.valn_employees (id, name, active, position, color)
  select v.id, v.name, v.active, v.position, v.color from jsonb_populate_recordset(null::public.valn_employees, p_state->'employees') v order by v.position
  on conflict (id) do update set name=excluded.name, active=excluded.active, position=excluded.position, color=coalesce(excluded.color,public.valn_employees.color);

  insert into public.valn_appointments (id, booking_key, name, phone, email, starts_at, ends_at, status, conflicts, google_event_id, created_at, updated_at, position)
  select v.id, v.booking_key, v.name, v.phone, v.email, v.starts_at, v.ends_at, v.status, v.conflicts, v.google_event_id, v.created_at, v.updated_at, v.position from jsonb_populate_recordset(null::public.valn_appointments, p_state->'appointments') v order by v.position
  on conflict (id) do update set booking_key=excluded.booking_key, name=excluded.name, phone=excluded.phone, email=coalesce(excluded.email,public.valn_appointments.email), starts_at=excluded.starts_at, ends_at=excluded.ends_at, status=excluded.status, conflicts=excluded.conflicts, google_event_id=excluded.google_event_id, created_at=excluded.created_at, updated_at=excluded.updated_at, position=excluded.position;

  insert into public.valn_records (id, appointment_id, name, phone, service_date, collected_cop, status, created_at, updated_at, position)
  select v.id, v.appointment_id, v.name, v.phone, v.service_date, v.collected_cop, v.status, v.created_at, v.updated_at, v.position from jsonb_populate_recordset(null::public.valn_records, p_state->'records') v order by v.position
  on conflict (id) do update set appointment_id=excluded.appointment_id, name=excluded.name, phone=excluded.phone, service_date=excluded.service_date, collected_cop=excluded.collected_cop, status=excluded.status, created_at=excluded.created_at, updated_at=excluded.updated_at, position=excluded.position;

  insert into public.valn_appointment_lines (id, appointment_id, service_id, category, name, base_cop, duration_min, employee_id, position, quantity)
  select v.id, v.appointment_id, v.service_id, v.category, v.name, v.base_cop, v.duration_min, v.employee_id, v.position, v.quantity from jsonb_populate_recordset(null::public.valn_appointment_lines, p_state->'appointment_lines') v order by v.position
  on conflict (id) do update set appointment_id=excluded.appointment_id, service_id=excluded.service_id, category=excluded.category, name=excluded.name, base_cop=excluded.base_cop, duration_min=excluded.duration_min, employee_id=excluded.employee_id, position=excluded.position, quantity=coalesce(excluded.quantity,public.valn_appointment_lines.quantity);

  insert into public.valn_record_lines (id, record_id, service_id, category, name, base_cop, duration_min, employee_id, extra_cop, position, quantity)
  select v.id, v.record_id, v.service_id, v.category, v.name, v.base_cop, v.duration_min, v.employee_id, v.extra_cop, v.position, v.quantity from jsonb_populate_recordset(null::public.valn_record_lines, p_state->'record_lines') v order by v.position
  on conflict (id) do update set record_id=excluded.record_id, service_id=excluded.service_id, category=excluded.category, name=excluded.name, base_cop=excluded.base_cop, duration_min=excluded.duration_min, employee_id=excluded.employee_id, extra_cop=excluded.extra_cop, position=excluded.position, quantity=coalesce(excluded.quantity,public.valn_record_lines.quantity);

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

alter table public.valn_services drop constraint valn_services_category_fkey;
alter table public.valn_services drop constraint valn_services_unit_check;
alter table public.valn_services drop column unit;
alter table public.valn_services add constraint valn_services_category_check check(category in ('Polygel','Soft gel','Semipermanente','Base rubber','Tradicional','Ondulado de pestañas','Depilación','Remiendos'));
alter table public.valn_appointment_lines drop constraint valn_appointment_lines_quantity_check;
alter table public.valn_appointment_lines drop constraint valn_appointment_lines_category_check;
alter table public.valn_appointment_lines drop constraint valn_appointment_lines_category_fkey;
alter table public.valn_appointment_lines drop column unit;
alter table public.valn_appointment_lines add constraint valn_appointment_lines_check check(quantity between 1 and 20 and (category='Remiendos' or quantity=1));
alter table public.valn_appointment_lines add constraint valn_appointment_lines_category_check check(category in ('Polygel','Soft gel','Semipermanente','Base rubber','Tradicional','Ondulado de pestañas','Depilación','Remiendos'));
alter table public.valn_record_lines drop constraint valn_record_lines_quantity_check;
alter table public.valn_record_lines drop constraint valn_record_lines_category_check;
alter table public.valn_record_lines drop constraint valn_record_lines_category_fkey;
alter table public.valn_record_lines drop column unit;
alter table public.valn_record_lines add constraint valn_record_lines_check check(quantity between 1 and 20 and (category='Remiendos' or quantity=1));
alter table public.valn_record_lines add constraint valn_record_lines_category_check check(category in ('Polygel','Soft gel','Semipermanente','Base rubber','Tradicional','Ondulado de pestañas','Depilación','Remiendos'));
drop table public.valn_categories;
drop function public.valn_valid_unit(jsonb);

commit;
