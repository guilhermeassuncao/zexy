begin;

-- Permite seguir jogos da Steam. A PlayStation já fica liberada para quando ela entrar no site.
alter table public.listas_jogos
  drop constraint if exists listas_jogos_check,
  drop constraint if exists listas_jogos_jogo_check,
  add constraint listas_jogos_jogo_check check (char_length(jogo) between 1 and 300 and
    ((lista = 'favorito' and jogo ~ '^7[0-9]{13}$') or
     (lista = 'seguindo' and jogo ~ '^[a-z0-9-]+-(switch(-2)?|xbox|steam|playstation)$')));

commit;
