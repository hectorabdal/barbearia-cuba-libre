-- Rode este script UMA vez no Supabase: SQL Editor → New query → colar → Run.
-- Cria a tabela onde fica o estado do enxoval, protegida para que cada
-- usuário só enxergue e altere os próprios dados.

create table if not exists public.enxoval_estado (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  dados jsonb not null,
  versao bigint not null default 1,
  atualizado_em timestamptz not null default now()
);

alter table public.enxoval_estado enable row level security;

-- acesso pela API só para usuários logados (funciona mesmo com
-- "Grant API access to new tables automatically" desmarcado)
revoke all on public.enxoval_estado from anon;
grant select, insert, update on public.enxoval_estado to authenticated;

drop policy if exists "dono le" on public.enxoval_estado;
drop policy if exists "dono insere" on public.enxoval_estado;
drop policy if exists "dono atualiza" on public.enxoval_estado;

create policy "dono le" on public.enxoval_estado
  for select to authenticated using (auth.uid() = user_id);
create policy "dono insere" on public.enxoval_estado
  for insert to authenticated with check (auth.uid() = user_id);
create policy "dono atualiza" on public.enxoval_estado
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- avisos em tempo real quando o outro aparelho grava algo
do $$
begin
  alter publication supabase_realtime add table public.enxoval_estado;
exception when duplicate_object then null;
end $$;
