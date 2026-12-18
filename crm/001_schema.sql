-- Staygent venue CRM: one database for every venue. Each venue only sees its own rows.
create extension if not exists pgcrypto;

create table public.venues (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null,
  name text not null,
  brand jsonb not null default '{}'::jsonb,      -- colors, logo, font, website (from the setup page)
  engine_url text,                               -- the venue's reply robot web app (/exec)
  tz text not null default 'America/New_York',
  robot_seen_at timestamptz,
  created_at timestamptz not null default now()
);
-- robot keys live apart so no page can ever read them
create table public.venue_keys (
  venue_id uuid primary key references public.venues(id) on delete cascade,
  key_hash text not null
);
create table public.venue_members (
  venue_id uuid references public.venues(id) on delete cascade,
  user_id uuid references auth.users(id) on delete cascade,
  role text not null default 'owner',
  primary key (venue_id, user_id)
);
create table public.leads (
  venue_id uuid references public.venues(id) on delete cascade,
  id text not null,
  data jsonb not null default '{}'::jsonb,       -- every field the reply robot keeps for a couple
  name text, email text, phone text, status text, event_date text, guests text,
  tour_at timestamptz, created_at timestamptz, hot_at timestamptz,
  last_in_at timestamptz, last_out_at timestamptz, owner_seen_at timestamptz,
  notes text not null default '',
  updated_at timestamptz not null default now(),
  primary key (venue_id, id)
);
create index leads_recent on public.leads (venue_id, greatest(last_in_at, created_at) desc);
create table public.messages (
  venue_id uuid references public.venues(id) on delete cascade,
  id text not null,                              -- Gmail message id
  lead_id text not null,
  thread_id text,
  dir text not null check (dir in ('in','out')), -- in = from the couple, out = from the venue
  by text,                                       -- robot | owner | couple | crm
  from_addr text, to_addr text, subject text,
  body text, html text,
  at timestamptz not null,
  primary key (venue_id, id)
);
create index messages_lead on public.messages (venue_id, lead_id, at);
create table public.outbox (
  id uuid primary key default gen_random_uuid(),
  venue_id uuid not null references public.venues(id) on delete cascade,
  lead_id text,
  kind text not null check (kind in ('email','new_email','tour_move','tour_cancel','pause','resume')),
  payload jsonb not null default '{}'::jsonb,
  status text not null default 'queued' check (status in ('queued','sending','sent','failed')),
  error text, result jsonb,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  claimed_at timestamptz, done_at timestamptz
);
create index outbox_queue on public.outbox (venue_id, status, created_at);

-- keep the quick columns in step with data
create or replace function public.leads_sync() returns trigger language plpgsql as $$
declare d jsonb := new.data;
begin
  new.name := nullif(d->>'name',''); new.email := nullif(d->>'email',''); new.phone := nullif(d->>'phone','');
  new.status := coalesce(nullif(d->>'status',''),'Inquiry'); new.event_date := nullif(d->>'date',''); new.guests := nullif(d->>'guests','');
  new.tour_at := case when (d->>'tourAt') ~ '^\d{10,}$' then to_timestamp((d->>'tourAt')::bigint/1000.0) end;
  new.created_at := case when (d->>'created') ~ '^\d{10,}$' then to_timestamp((d->>'created')::bigint/1000.0)
                         when (d->>'created') ~ '^\d{4}-' then (d->>'created')::timestamptz else coalesce(old.created_at, now()) end;
  new.hot_at := case when (d->>'hot') ~ '^\d{10,}$' then to_timestamp((d->>'hot')::bigint/1000.0) end;
  new.updated_at := now();
  return new;
exception when others then
  new.updated_at := now(); return new;
end $$;
create trigger leads_sync before insert or update of data on public.leads for each row execute function public.leads_sync();

-- who may see what
create or replace function public.is_member(v uuid) returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from venue_members where venue_id = v and user_id = auth.uid())
$$;
alter table public.venues enable row level security;
alter table public.venue_keys enable row level security;
alter table public.venue_members enable row level security;
alter table public.leads enable row level security;
alter table public.messages enable row level security;
alter table public.outbox enable row level security;
create policy venues_read on public.venues for select to authenticated using (is_member(id));
create policy members_read on public.venue_members for select to authenticated using (user_id = auth.uid());
create policy leads_read on public.leads for select to authenticated using (is_member(venue_id));
create policy msgs_read on public.messages for select to authenticated using (is_member(venue_id));
create policy outbox_read on public.outbox for select to authenticated using (is_member(venue_id));
create policy outbox_add on public.outbox for insert to authenticated
  with check (is_member(venue_id) and status = 'queued' and created_by = auth.uid());
revoke all on public.venue_keys from anon, authenticated;
revoke insert, update, delete on public.venues, public.venue_members, public.leads, public.messages from anon, authenticated;
revoke update, delete on public.outbox from anon, authenticated;
revoke all on public.venues, public.venue_members, public.leads, public.messages, public.outbox from anon;

-- owner edits from the CRM: only these fields
create or replace function public.crm_patch_lead(v uuid, lead text, patch jsonb, note text default null)
returns void language plpgsql security definer set search_path = public as $$
declare clean jsonb := '{}'::jsonb; k text;
begin
  if not is_member(v) then raise exception 'not allowed'; end if;
  for k in select jsonb_object_keys(coalesce(patch,'{}'::jsonb)) loop
    if k in ('status','paused','outcome','name','partner','phone','date','guests','budget','type') then clean := clean || jsonb_build_object(k, patch->k); end if;
  end loop;
  update leads set data = data || clean, notes = coalesce(note, notes) where venue_id = v and id = lead;
end $$;
create or replace function public.crm_seen(v uuid, lead text) returns void language sql security definer set search_path = public as $$
  update leads set owner_seen_at = now() where venue_id = v and id = lead and is_member(v)
$$;
revoke execute on function public.crm_patch_lead(uuid,text,jsonb,text), public.crm_seen(uuid,text) from anon, public;
grant execute on function public.crm_patch_lead(uuid,text,jsonb,text), public.crm_seen(uuid,text) to authenticated;

-- the reply robot (Apps Script in the venue's Google account) talks only through these, with its own key
create or replace function public.robot_ok(v uuid, k text) returns boolean language sql stable security definer set search_path = public, extensions as $$
  select exists (select 1 from venue_keys where venue_id = v and key_hash = encode(extensions.digest(k, 'sha256'), 'hex'))
$$;
create or replace function public.robot(v uuid, k text, op text, arg jsonb default '{}'::jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare r jsonb; x jsonb;
begin
  if not robot_ok(v, k) then raise exception 'bad robot key'; end if;
  update venues set robot_seen_at = now() where id = v;
  if op = 'leads' then
    select coalesce(jsonb_agg(jsonb_build_object('id', id, 'data', data, 'notes', notes) order by created_at), '[]'::jsonb) into r from leads where venue_id = v;
    return r;
  elsif op = 'lead' then
    select jsonb_build_object('id', id, 'data', data, 'notes', notes) into r from leads where venue_id = v and id = arg->>'id';
    return r;
  elsif op = 'put' then          -- arg: [{id, data}] merge (new leads are created)
    for x in select * from jsonb_array_elements(arg) loop
      insert into leads (venue_id, id, data) values (v, x->>'id', x->'data')
      on conflict (venue_id, id) do update set data = leads.data || excluded.data;
    end loop;
    return jsonb_build_object('ok', true);
  elsif op = 'msgs' then         -- arg: [{id, lead_id, thread_id, dir, by, from_addr, to_addr, subject, body, html, at(ms)}]
    insert into messages (venue_id, id, lead_id, thread_id, dir, by, from_addr, to_addr, subject, body, html, at)
    select v, m->>'id', m->>'lead_id', m->>'thread_id', m->>'dir', m->>'by', m->>'from_addr', m->>'to_addr', m->>'subject', m->>'body', m->>'html', to_timestamp((m->>'at')::bigint/1000.0)
    from jsonb_array_elements(arg) m
    on conflict (venue_id, id) do update set lead_id = excluded.lead_id, body = coalesce(excluded.body, messages.body), html = coalesce(excluded.html, messages.html), by = coalesce(excluded.by, messages.by);
    update leads l set last_in_at = s.li, last_out_at = s.lo from (
      select lead_id, max(at) filter (where dir='in') li, max(at) filter (where dir='out') lo from messages where venue_id = v and lead_id in (select m->>'lead_id' from jsonb_array_elements(arg) m) group by lead_id) s
      where l.venue_id = v and l.id = s.lead_id;
    return jsonb_build_object('ok', true);
  elsif op = 'claim' then        -- jobs the owner asked for in the CRM
    with j as (select id from outbox where venue_id = v and (status = 'queued' or (status = 'sending' and claimed_at < now() - interval '5 minutes')) order by created_at limit 20 for update skip locked),
         u as (update outbox o set status = 'sending', claimed_at = now() from j where o.id = j.id returning o.id, o.lead_id, o.kind, o.payload, o.created_at)
    select coalesce(jsonb_agg(jsonb_build_object('id', id, 'lead_id', lead_id, 'kind', kind, 'payload', payload) order by created_at), '[]'::jsonb) into r from u;
    return r;
  elsif op = 'done' then         -- arg: {id, ok, result, error}
    update outbox set status = case when (arg->>'ok')::boolean then 'sent' else 'failed' end, result = arg->'result', error = arg->>'error', done_at = now()
      where venue_id = v and id = (arg->>'id')::uuid;
    return jsonb_build_object('ok', true);
  elsif op = 'info' then         -- arg: the robot's hourly snapshot for the venue portal
    update venues set info = coalesce(arg, '{}'::jsonb) where id = v;
    return jsonb_build_object('ok', true);
  elsif op = 'brand' then        -- arg: {name, brand, engine_url, tz}
    update venues set name = coalesce(arg->>'name', name), brand = coalesce(arg->'brand', brand), engine_url = coalesce(arg->>'engine_url', engine_url), tz = coalesce(arg->>'tz', tz) where id = v;
    return jsonb_build_object('ok', true);
  end if;
  raise exception 'unknown op %', op;
end $$;
revoke execute on function public.robot(uuid,text,text,jsonb), public.robot_ok(uuid,text) from public;
grant execute on function public.robot(uuid,text,text,jsonb) to anon, authenticated;

-- live updates in the CRM
alter publication supabase_realtime add table public.leads, public.messages, public.outbox;
