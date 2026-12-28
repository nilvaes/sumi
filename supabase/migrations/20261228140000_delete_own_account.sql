-- Sumi — let signed-in users delete their own account (2026-12-28)
--
-- Safe to run on the existing project (idempotent).

-- "Delete account" in Settings. Runs as the signed-in user, so the app doesn't
-- need a secret key for it. SECURITY DEFINER because users can't touch auth.users
-- themselves; it takes no arguments and only ever deletes the caller's own row.
-- Bookmarks, sessions and identities go with it (on delete cascade).
-- Supabase's advisor flags it as callable by signed-in users: that's the point.
create or replace function public.delete_own_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := (select auth.uid());
begin
  if uid is null then
    raise exception 'not signed in' using errcode = '42501';
  end if;
  delete from auth.users where id = uid;
end;
$$;

revoke execute on function public.delete_own_account() from public, anon;
grant execute on function public.delete_own_account() to authenticated;
