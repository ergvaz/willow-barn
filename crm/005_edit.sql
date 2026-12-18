-- Venue portal, everything editable: a couple's details, couples added by hand, booked weddings, the venue's own calendar.
-- Safe to run again.

-- new requests the robot runs for the owner
alter table public.outbox drop constraint if exists outbox_kind_check;
alter table public.outbox add constraint outbox_kind_check check (kind in ('email','new_email','tour_move','tour_cancel','pause','resume','login_link','ask',
  'wedding','wed_add','cal_add','cal_edit','cal_del'));

-- owner edits a couple's details: these fields only (status and notes as before)
create or replace function public.crm_patch_lead(v uuid, lead text, patch jsonb, note text default null)
returns void language plpgsql security definer set search_path = public as $$
declare clean jsonb := '{}'::jsonb; k text; val text;
begin
  if not is_member(v) then raise exception 'not allowed'; end if;
  for k in select jsonb_object_keys(coalesce(patch,'{}'::jsonb)) loop
    if k in ('status','paused','outcome','name','partner','email','phone','date','guests','budget','type','source') then
      val := left(coalesce(patch->>k, ''), 200);
      if k = 'email' and val <> '' and val !~* '^[^\s@]+@[^\s@]+\.[a-z]{2,}$' then raise exception 'That email address doesn''t look right'; end if;
      if k = 'email' then val := lower(trim(val)); end if;
      if k = 'date' and val <> '' and val !~ '^\d{4}-\d{2}-\d{2}$' then raise exception 'Pick a date'; end if;
      clean := clean || jsonb_build_object(k, val);
    end if;
  end loop;
  update leads set data = data || clean, notes = coalesce(note, notes) where venue_id = v and id = lead;
end $$;

-- owner adds a couple by hand (a phone call, a walk-in). The owner has them: the assistant stays quiet until handed back.
create or replace function public.crm_add_lead(v uuid, d jsonb)
returns text language plpgsql security definer set search_path = public as $$
declare id text := 'P' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 11); clean jsonb := '{}'::jsonb; k text; val text;
begin
  if not is_member(v) then raise exception 'not allowed'; end if;
  for k in select jsonb_object_keys(coalesce(d,'{}'::jsonb)) loop
    if k in ('name','partner','email','phone','date','guests','budget','type','source','status') then clean := clean || jsonb_build_object(k, left(coalesce(d->>k, ''), 200)); end if;
  end loop;
  if coalesce(clean->>'name', '') = '' and coalesce(clean->>'email', '') = '' then raise exception 'Add a name or an email'; end if;
  if coalesce(clean->>'email', '') <> '' then
    if (clean->>'email') !~* '^[^\s@]+@[^\s@]+\.[a-z]{2,}$' then raise exception 'That email address doesn''t look right'; end if;
    clean := clean || jsonb_build_object('email', lower(trim(clean->>'email')));
    if exists (select 1 from leads where venue_id = v and lower(email) = clean->>'email') then raise exception 'That couple is already in your leads'; end if;
  end if;
  if coalesce(clean->>'date', '') <> '' and (clean->>'date') !~ '^\d{4}-\d{2}-\d{2}$' then raise exception 'Pick a date'; end if;
  clean := jsonb_build_object('status', 'Inquiry', 'source', 'Added by you') || clean
    || jsonb_build_object('paused', 'owner', 'followups', 99, 'created', (extract(epoch from now()) * 1000)::bigint, 'lastNote', 'Added by you in Staygent');
  insert into leads (venue_id, id, data) values (v, id, clean);
  return id;
end $$;
revoke execute on function public.crm_add_lead(uuid, jsonb) from anon, public;
grant execute on function public.crm_add_lead(uuid, jsonb) to authenticated;
