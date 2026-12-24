import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { getBearLayers, getWornArtPath } from '@/lib/bearWardrobe';
import { READING_WORLDS } from '@/lib/bookEconomy';
import { GAME_ITEMS, getGameItem, type GameItem } from '@/lib/gameCatalog';
import { getRabbitArtPath, getRabbitBodyPath, getRabbitIconPath, getRabbitLayers } from '@/lib/rabbitWardrobe';
import { SCENE_SPOTS } from '@/lib/sceneSpots';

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

test('every room and yard decoration has a spot inside its scene and a picture', () => {
  const decorations = GAME_ITEMS.filter((item) => item.area === 'room' || item.area === 'yard');
  decorations.forEach((item) => {
    const spot = SCENE_SPOTS[item.id];
    assert.ok(spot, `${item.name} 자리가 없어요`);
    assert.ok(existsSync(`public${spot.src}`), `${spot.src} 파일이 없어요`);
    assert.ok(spot.left >= 0 && spot.left + spot.width <= 100, `${item.name} 자리가 옆으로 넘쳐요`);
    assert.ok(spot.top >= 0 && spot.top < 100, `${item.name} 자리가 위아래로 넘쳐요`);
  });
  assert.equal(Object.keys(SCENE_SPOTS).length, decorations.length);
});

test('every world and the rabbit view has a background picture', () => {
  const css = readFileSync('src/app/globals.css', 'utf8');
  [...READING_WORLDS.map((world) => world.id), 'rabbit-friend'].forEach((id) => {
    const match = css.match(new RegExp(`data-world='${id}'\\] \\{ background-image: url\\('([^']+)'`));
    assert.ok(match, `${id} 배경이 연결되지 않았어요`);
    assert.ok(existsSync(`public${match[1]}`), `${match[1]} 파일이 없어요`);
  });
});

test('every rabbit item has a worn picture and a card picture', () => {
  GAME_ITEMS.filter((item) => item.area === 'rabbit').forEach((item) => {
    assert.ok(existsSync(`public${getRabbitArtPath(item.id)}`), `${item.name} 그림이 없어요`);
    assert.ok(existsSync(`public${getRabbitIconPath(item.id)}`), `${item.name} 카드 그림이 없어요`);
    assert.ok(existsSync(`public${getRabbitBodyPath([item])}`), `${item.name} 몸 그림이 없어요`);
  });
  assert.deepEqual(
    getRabbitLayers(items('rabbit-bow', 'rabbit-carrot', 'rabbit-backpack')).map((layer) => layer.id),
    ['rabbit-pet', 'rabbit-backpack', 'rabbit-carrot', 'rabbit-bow']
  );
});

test('every bear, room and yard item has its own card picture', () => {
  GAME_ITEMS.filter((item) => item.area !== 'rabbit').forEach((item) => {
    assert.ok(existsSync(`public/game/icon/${item.id}.webp`), `${item.name} 카드 그림이 없어요`);
  });
});
