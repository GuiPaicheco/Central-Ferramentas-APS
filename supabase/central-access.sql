create table if not exists public.central_access (
  email text primary key check (email ~ '^[^@[:space:]]+@betim[.]mg[.]gov[.]br$'),
  role text not null check (role in ('APS', 'DAPS')),
  active boolean not null default true
);

alter table public.central_access enable row level security;
revoke all on public.central_access from public, anon, authenticated;
grant select, insert, update on public.central_access to service_role;
