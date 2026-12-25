import assert from 'node:assert/strict';
import test from 'node:test';
import { giftCards } from '../src/lib/cartoes/index.ts';
import { guides } from '../src/lib/guias/index.ts';

// O dono só quer a loja oficial de cada marca e as lojas em que o Zexy é afiliado: Shopee e Mercado Livre (25/12/2026).
// Quando sair o afiliado de uma destas, tire o nome dela daqui.
const withoutAffiliate = /kabum|nuuvem|hype ?games|americanas|magalu|terabyte|pichau|amazon\.com|na amazon|gcm games/i;
const texts = value => typeof value === 'string' ? [value] : value && typeof value === 'object' ? Object.values(value).flatMap(texts) : [];

test('as páginas de gift card e de console não citam loja sem afiliado', () => {
  for (const page of [...giftCards, ...guides]) for (const text of texts(page)) assert.doesNotMatch(text, withoutAffiliate, `${page.slug}: "${text}"`);
});
