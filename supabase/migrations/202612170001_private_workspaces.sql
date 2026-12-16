create table public.workspaces (
 user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
 preferences jsonb not null default '{}'::jsonb check (jsonb_typeof(preferences)='object' and octet_length(preferences::text)<=262144)
);
alter table public.workspaces enable row level security;
revoke all on public.workspaces from public, anon, authenticated;
grant select,insert,update on public.workspaces to authenticated;
create policy own_workspace on public.workspaces for all to authenticated
using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
