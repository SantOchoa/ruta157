-- Ejecuta este archivo completo en Supabase > SQL Editor.
-- ANTES: cambia TU_CORREO@gmail.com por tu correo de Google (en minúsculas). Solo ese correo podrá usar la base.
create table if not exists public.registros (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  id text not null,
  kind text not null,
  data jsonb not null,
  ts bigint not null,
  deleted boolean not null default false,
  synced_at timestamptz not null default now(),
  primary key (user_id, id)
);
create index if not exists registros_sync on public.registros (user_id, synced_at);

alter table public.registros enable row level security;
drop policy if exists "solo yo" on public.registros;
create policy "solo yo" on public.registros for all to authenticated
  using (user_id = auth.uid() and (auth.jwt() ->> 'email') = 'santiagop200611@gmail.com')
  with check (user_id = auth.uid() and (auth.jwt() ->> 'email') = 'santiagop200611@gmail.com');
grant select, insert, update, delete on public.registros to authenticated;

-- Un cambio viejo (guardado sin internet) no pisa uno más nuevo
create or replace function public.registros_guard() returns trigger language plpgsql as $$
begin
  if tg_op = 'UPDATE' and new.ts < old.ts then return null; end if;
  new.synced_at := clock_timestamp();
  return new;
end $$;
drop trigger if exists registros_guard on public.registros;
create trigger registros_guard before insert or update on public.registros
  for each row execute function public.registros_guard();

-- Actualización en tiempo real entre teléfono y computador
do $$ begin
  alter publication supabase_realtime add table public.registros;
exception when duplicate_object then null; end $$;
