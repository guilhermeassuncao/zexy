begin;
create table public.listas_jogos (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  lista text not null check (lista in ('favorito', 'seguindo')),
  jogo text not null check (char_length(jogo) between 1 and 300 and
    ((lista = 'favorito' and jogo ~ '^7[0-9]{13}$') or
     (lista = 'seguindo' and jogo ~ '^[a-z0-9-]+-switch(-2)?$'))),
  criado_em timestamptz not null default now(),
  primary key (user_id, lista, jogo)
);
alter table public.listas_jogos enable row level security;
revoke all on public.listas_jogos from anon, public, authenticated;
grant select, delete on public.listas_jogos to authenticated;
grant insert(user_id, lista, jogo) on public.listas_jogos to authenticated;
create policy ler_proprias on public.listas_jogos for select to authenticated
using ((select auth.uid()) = user_id);
create policy incluir_proprias on public.listas_jogos for insert to authenticated
with check ((select auth.uid()) = user_id);
create policy remover_proprias on public.listas_jogos for delete to authenticated
using ((select auth.uid()) = user_id);
commit;
