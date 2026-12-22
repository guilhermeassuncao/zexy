begin;

create table public.telegram_conexoes (
  user_id uuid primary key references auth.users(id) on delete cascade,
  chat_id bigint not null unique check (chat_id > 0)
);

create table public.telegram_codigos (
  user_id uuid primary key references auth.users(id) on delete cascade,
  codigo uuid not null unique default gen_random_uuid(),
  expira_em timestamptz not null default (now() + interval '10 minutes')
);

create table public.telegram_avisos (
  user_id uuid not null references auth.users(id) on delete cascade,
  jogo text not null,
  promocao_em timestamptz not null,
  reservado_em timestamptz not null default now(),
  enviado_em timestamptz,
  primary key (user_id, jogo, promocao_em)
);

alter table public.telegram_conexoes enable row level security;
alter table public.telegram_codigos enable row level security;
alter table public.telegram_avisos enable row level security;
revoke all on public.telegram_conexoes, public.telegram_codigos, public.telegram_avisos
  from public, anon, authenticated, service_role;
grant select on public.listas_jogos, public.telegram_conexoes to service_role;
grant select, insert, update, delete on public.telegram_avisos to service_role;

create view public.telegram_seguimentos with (security_invoker = true) as
select l.user_id, l.jogo, c.chat_id
from public.listas_jogos l join public.telegram_conexoes c using (user_id)
where l.lista = 'seguindo';
revoke all on public.telegram_seguimentos from public, anon, authenticated, service_role;
grant select on public.telegram_seguimentos to service_role;

create function public.telegram_conectado() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select from public.telegram_conexoes where user_id = (select auth.uid()));
$$;

create function public.telegram_iniciar() returns uuid
language plpgsql security definer set search_path = '' as $$
declare dono uuid := auth.uid(); novo uuid;
begin
  if dono is null then raise exception 'Login necessário'; end if;
  perform pg_advisory_xact_lock(hashtextextended(dono::text, 0));
  if exists (select from public.telegram_conexoes where user_id = dono) then return null; end if;
  insert into public.telegram_codigos (user_id) values (dono)
  on conflict (user_id) do update set codigo = excluded.codigo, expira_em = excluded.expira_em
  returning codigo into novo;
  return novo;
end;
$$;

create function public.telegram_desconectar() returns void
language plpgsql security definer set search_path = '' as $$
declare dono uuid := auth.uid();
begin
  if dono is null then raise exception 'Login necessário'; end if;
  perform pg_advisory_xact_lock(hashtextextended(dono::text, 0));
  delete from public.telegram_codigos where user_id = dono;
  delete from public.telegram_conexoes where user_id = dono;
end;
$$;

create function public.telegram_vincular(p_codigo uuid, p_chat bigint) returns boolean
language plpgsql security definer set search_path = '' as $$
declare dono uuid;
begin
  select user_id into dono from public.telegram_codigos where codigo = p_codigo and expira_em > now();
  if dono is null or p_chat is null or p_chat <= 0 then return false; end if;
  perform pg_advisory_xact_lock(hashtextextended(dono::text, 0));
  delete from public.telegram_codigos where user_id = dono and codigo = p_codigo and expira_em > now();
  if not found then return false; end if;
  insert into public.telegram_conexoes (user_id, chat_id) values (dono, p_chat) on conflict do nothing;
  return found;
end;
$$;

revoke all on function public.telegram_conectado(), public.telegram_iniciar(), public.telegram_desconectar(),
  public.telegram_vincular(uuid, bigint) from public, anon, authenticated, service_role;
grant execute on function public.telegram_conectado(), public.telegram_iniciar(), public.telegram_desconectar()
  to authenticated;
grant execute on function public.telegram_vincular(uuid, bigint) to service_role;

commit;
