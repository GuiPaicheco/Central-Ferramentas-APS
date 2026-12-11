create role central_aps_app login nosuperuser nocreatedb nocreaterole noinherit noreplication nobypassrls;
create schema central_aps;
revoke all on schema central_aps from public, anon, authenticated, service_role;
create table central_aps.access_accounts (
  email text primary key check (email ~ '^[^@[:space:]]+@betim[.]mg[.]gov[.]br$' and email = lower(email)),
  role text not null check (role in ('APS', 'DAPS')),
  active boolean not null default true
);
alter table central_aps.access_accounts enable row level security;
grant usage on schema central_aps to central_aps_app;
grant select, insert, update on central_aps.access_accounts to central_aps_app;
create policy central_read on central_aps.access_accounts for select to central_aps_app using (true);
create policy central_insert on central_aps.access_accounts for insert to central_aps_app with check (true);
create policy central_update on central_aps.access_accounts for update to central_aps_app using (true) with check (true);
