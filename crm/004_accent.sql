-- Portal look: one accent color per venue, picked by the owner in Settings (black and white is the default).
alter table public.venues add column if not exists accent text;
create or replace function public.set_accent(v uuid, c text) returns void
language plpgsql security definer set search_path = public as $$
begin
  if not is_member(v) then raise exception 'not a member of this venue'; end if;
  if c !~ '^#[0-9a-fA-F]{6}$' then raise exception 'not a color'; end if;
  update venues set accent = lower(c) where id = v;
end $$;
revoke all on function public.set_accent(uuid, text) from public, anon;
grant execute on function public.set_accent(uuid, text) to authenticated;
