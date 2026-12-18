-- Sign-in links are emailed by the venue's own reply robot (no outside email service).
alter table public.outbox drop constraint outbox_kind_check;
alter table public.outbox add constraint outbox_kind_check check (kind in ('email','new_email','tour_move','tour_cancel','pause','resume','login_link'));
drop policy outbox_add on public.outbox;
create policy outbox_add on public.outbox for insert to authenticated
  with check (is_member(venue_id) and status = 'queued' and created_by = auth.uid() and kind <> 'login_link');
-- name and colors for the sign-in page (nothing private)
create or replace function public.venue_public(s text) returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('name', name, 'brand', brand - 'phone' - 'address' - 'owner' - 'human') from venues where slug = s
$$;
grant execute on function public.venue_public(text) to anon, authenticated;
-- used only by the crm-auth function (service role)
create or replace function public.auth_member(e text, s text) returns jsonb language sql stable security definer set search_path = public, auth as $$
  select jsonb_build_object('venue_id', v.id, 'engine_url', v.engine_url, 'name', v.name, 'user_id', u.id)
  from auth.users u join venue_members m on m.user_id = u.id join venues v on v.id = m.venue_id
  where lower(u.email) = lower(e) order by (v.slug = s) desc, v.created_at limit 1
$$;
create or replace function public.auth_add_member(v uuid, k text, uid uuid) returns boolean language plpgsql security definer set search_path = public as $$
begin
  if not robot_ok(v, k) then return false; end if;
  insert into venue_members (venue_id, user_id) values (v, uid) on conflict do nothing;
  return true;
end $$;
create or replace function public.auth_user_id(e text) returns uuid language sql stable security definer set search_path = auth as $$
  select id from auth.users where lower(email) = lower(e) limit 1
$$;
revoke execute on function public.auth_member(text,text), public.auth_add_member(uuid,text,uuid), public.auth_user_id(text) from public, anon, authenticated;
grant execute on function public.auth_member(text,text), public.auth_add_member(uuid,text,uuid), public.auth_user_id(text) to service_role;
