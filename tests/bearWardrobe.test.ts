import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { getBearLayers, getWornArtPath } from '@/lib/bearWardrobe';
import { GAME_ITEMS, getGameItem, getWorldItems, type GameItem } from '@/lib/gameCatalog';
import { COZY_ROOM_SPOTS } from '@/lib/roomSpots';

const items = (...ids: string[]) => ids.map((id) => getGameItem(id) as GameItem);

test('every item the bear can wear has its own picture file', () => {
  const wearable = GAME_ITEMS.filter((item) => item.area === 'character');
  const paths = wearable.map((item) => {
    const path = getWornArtPath(item.id);
    assert.ok(path, `${item.name} 입은 그림이 연결되지 않았어요`);
    assert.ok(existsSync(`public${path}`), `${path} 파일이 없어요`);
    return path;
  });
  assert.equal(new Set(paths).size, wearable.length);
});

test('layers are stacked as clothes, back, face, then hat', () => {
  const layers = getBearLayers(items('hat-shell', 'face-glasses', 'outfit-diver', 'back-bookbag'));
  assert.deepEqual(layers.map((layer) => layer.id), ['outfit-diver', 'back-bookbag', 'face-glasses', 'hat-shell']);
  assert.deepEqual(getBearLayers([]).map((layer) => layer.id), ['outfit-basic']);
});

test('every cozy room decoration has a spot inside the scene and a picture', () => {
  getWorldItems('cozy-room')
    .filter((item) => item.area === 'room' || item.area === 'yard')
    .forEach((item) => {
      const spot = COZY_ROOM_SPOTS[item.id];
      assert.ok(spot, `${item.name} 자리가 없어요`);
      assert.ok(existsSync(`public${spot.src}`), `${spot.src} 파일이 없어요`);
      assert.ok(spot.left >= 0 && spot.left + spot.width <= 100);
    });
});
