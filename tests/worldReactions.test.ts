import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import test from 'node:test';
import { GAME_ITEMS } from '@/lib/gameCatalog';
import { BEAR_MOODS, ITEM_REACTIONS, MOTIONS, RABBIT_MOODS, getBearTap, getRabbitTap } from '@/lib/worldReactions';

test('every room and yard decoration reacts when it is tapped', () => {
  const decorations = GAME_ITEMS.filter((item) => item.area === 'room' || item.area === 'yard');
  decorations.forEach((item) => {
    const reaction = ITEM_REACTIONS[item.id];
    assert.ok(reaction, `${item.name} 반응이 없어요`);
    assert.ok(MOTIONS[reaction.motion]);
    assert.ok(reaction.fx);
    assert.ok(reaction.motion === 'light' || reaction.say, `${item.name} 말이 없어요`);
  });
  assert.equal(Object.keys(ITEM_REACTIONS).length, decorations.length);
});

test('every mood of the bear and the rabbit has a picture', () => {
  BEAR_MOODS.forEach((mood) => assert.ok(existsSync(`public/game/bear/mood-${mood}.webp`), mood));
  RABBIT_MOODS.forEach((mood) => assert.ok(existsSync(`public/game/rabbit/mood-${mood}.webp`), mood));
});

test('repeated taps cycle through different words', () => {
  assert.notEqual(getBearTap(0).say, getBearTap(1).say);
  assert.notEqual(getRabbitTap(0).say, getRabbitTap(1).say);
  assert.ok(getBearTap(999).say && getRabbitTap(999).say);
});
