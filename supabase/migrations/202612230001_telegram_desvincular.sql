begin;

-- Desliga os avisos a partir da conversa: o /stop do bot e o envio recusado porque a pessoa bloqueou o bot.
-- Os avisos já enviados ficam, para uma nova conexão não repetir a mesma promoção.
create or replace function public.telegram_desvincular(p_chat bigint) returns boolean
language plpgsql security definer set search_path = '' as $$
declare dono uuid;
begin
  select user_id into dono from public.telegram_conexoes where chat_id = p_chat;
  if dono is null then return false; end if;
  perform pg_advisory_xact_lock(hashtextextended(dono::text, 0));
  delete from public.telegram_conexoes where user_id = dono and chat_id = p_chat;
  if not found then return false; end if;
  delete from public.telegram_avisos where user_id = dono and enviado_em is null;
  return true;
end;
$$;

revoke all on function public.telegram_desvincular(bigint) from public, anon, authenticated, service_role;
grant execute on function public.telegram_desvincular(bigint) to service_role;

commit;
