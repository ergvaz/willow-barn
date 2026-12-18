-- Venue portal: the robot's hourly snapshot (weddings, reviews, calendar, tour times, what the assistant knows) and owner requests to Staygent.
alter table public.venues add column if not exists info jsonb not null default '{}'::jsonb;
alter table public.outbox drop constraint outbox_kind_check;
alter table public.outbox add constraint outbox_kind_check check (kind in ('email','new_email','tour_move','tour_cancel','pause','resume','login_link','ask'));
create or replace function public.venue_public(s text) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('name', name, 'brand', brand - 'phone' - 'address' - 'owner' - 'human') from venues where slug = s
$$;
-- the robot can now send its snapshot (op info)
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
