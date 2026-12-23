begin;

-- Cada jogo seguido é consultado a cada verificação dos avisos. Sem um limite, uma única conta
-- atrasaria os avisos de todas e encheria o banco.
create or replace function public.listas_jogos_limite() returns trigger
language plpgsql security definer set search_path = '' as $$
declare dono uuid;
begin
  for dono in select distinct user_id from novos order by user_id loop
    perform pg_advisory_xact_lock(hashtextextended(dono::text, 1));
    if exists (select from public.listas_jogos where user_id = dono group by lista having count(*) > 300) then
      raise exception 'Limite de 300 jogos por lista' using errcode = 'P0001';
    end if;
  end loop;
  return null;
end;
$$;
revoke all on function public.listas_jogos_limite() from public, anon, authenticated, service_role;

create or replace trigger listas_jogos_limite after insert on public.listas_jogos
referencing new table as novos for each statement execute function public.listas_jogos_limite();

commit;
