import assert from 'node:assert/strict';
import { test } from 'node:test';
import { shareImage, storePicture } from '../src/lib/lojas.js';

const steam = 'https://shared.akamai.steamstatic.com/store_item_assets/steam/';

test('a captura da Steam nunca vai no tamanho original, que passa de 1 MB', () => {
  for (const name of [`ss_${'a1'.repeat(20)}`, '0000001864']) {
    const picture = `${steam}apps/220/${name}`;
    assert.deepEqual([180, 600, 960, 1920].map(width => storePicture(`${picture}.jpg`, width)),
      [`${picture}.600x338.jpg`, `${picture}.600x338.jpg`, `${picture}.1920x1080.jpg`, `${picture}.1920x1080.jpg`]);
  }
  assert.equal(storePicture(`${steam}apps/220/abc/capsule_616x353.jpg`, 960), `${steam}apps/220/abc/capsule_616x353.jpg`, 'a capa vem como está');
});

test('a capa de um pacote da Steam também serve para compartilhar', () => {
  for (const path of ['apps/220/a1/capsule_616x353.jpg', 'subs/817628/capsule_616x353.jpg', 'bundles/2711/a1b2/capsule_616x353.jpg']) assert.equal(shareImage(steam + path), steam + path);
  assert.equal(shareImage(`${steam}clans/1/a.jpg`), null);
});
