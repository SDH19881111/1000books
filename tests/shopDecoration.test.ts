import assert from 'node:assert/strict';
import test from 'node:test';
import {
  calculateEquipment,
  migratePersistedGameState,
  useGameStore,
} from '@/store/useGameStore';
import { getGameItem } from '@/lib/gameCatalog';

function resetStore(overrides: Partial<ReturnType<typeof useGameStore.getState>> = {}) {
  useGameStore.setState({
    bookStars: 0,
    bookStarDebt: 0,
    hearts: 0,
    bookRewardLedger: {},
    claimedHeartMilestones: [],
    claimedBookStarMilestones: [],
    claimedBookStarRewards: {},
    rabbitAdopted: false,
    ownedItemIds: ['outfit-basic'],
    equippedBearItems: ['outfit-basic'],
    equippedRabbitItems: [],
    itemTransforms: {},
    unseenItemIds: [],
    ...overrides,
  });
}

function readBooks(count: number) {
  return Array.from({ length: count }, (_, index) => ({
    id: `book-${index}`,
    isProse: false,
    isEnglish: false,
    stampedAt: `2026-01-01T00:00:${String(index % 60).padStart(2, '0')}.${String(index).padStart(3, '0')}Z`,
  }));
}

test('a purchased item is worn right away', () => {
  resetStore({ bookStars: 500 });
  const result = useGameStore.getState().purchaseItem('hat-reading-ribbon', 10);
  assert.equal(result, 'purchased');
  assert.ok(useGameStore.getState().equippedBearItems.includes('hat-reading-ribbon'));
  assert.equal(useGameStore.getState().bookStars, 440);
});

test('the bear wears one outfit at a time, with or without body art', () => {
  resetStore({
    ownedItemIds: ['outfit-basic', 'outfit-forest', 'outfit-wizard'],
    equippedBearItems: ['outfit-basic', 'hat-reading-ribbon'],
  });
  const store = useGameStore.getState();
  store.toggleEquippedItem('outfit-forest');
  assert.deepEqual(useGameStore.getState().equippedBearItems, ['hat-reading-ribbon', 'outfit-forest']);

  useGameStore.getState().toggleEquippedItem('outfit-wizard');
  assert.deepEqual(useGameStore.getState().equippedBearItems, ['hat-reading-ribbon', 'outfit-wizard']);

  useGameStore.getState().toggleEquippedItem('outfit-wizard');
  assert.deepEqual(useGameStore.getState().equippedBearItems, ['hat-reading-ribbon', 'outfit-basic']);
});

test('calculateEquipment returns only equipment lists', () => {
  const next = calculateEquipment(
    { equippedBearItems: ['outfit-basic'], equippedRabbitItems: [] },
    'rabbit-pet',
    'equip'
  );
  assert.deepEqual(Object.keys(next).sort(), ['equippedBearItems', 'equippedRabbitItems']);
});

test('saved data with several outfits keeps only the last one', () => {
  const migrated = migratePersistedGameState({
    equippedBearItems: ['outfit-basic', 'outfit-forest', 'face-glasses', 'outfit-diver'],
  });
  assert.deepEqual(migrated.equippedBearItems, ['face-glasses', 'outfit-diver']);
  assert.deepEqual(migrated.unseenItemIds, []);
});

test('items received by reading are flagged as new until seen', () => {
  resetStore();
  useGameStore.getState().syncReadingProgress(readBooks(25));
  const unseen = useGameStore.getState().unseenItemIds;
  assert.ok(unseen.includes('reward-cozy-cushion'), '25권 보상이 새 아이템으로 표시돼야 해요');
  unseen.forEach((itemId) => assert.ok(getGameItem(itemId)));

  useGameStore.getState().markItemsSeen();
  assert.deepEqual(useGameStore.getState().unseenItemIds, []);

  useGameStore.getState().syncReadingProgress(readBooks(25));
  assert.deepEqual(useGameStore.getState().unseenItemIds, [], '같은 책으로 다시 동기화해도 새로 생기지 않아요');
});

test('old scene positions of bear accessories are reset when they move onto the bear', () => {
  const saved = {
    'hat-reading-ribbon': { x: 0.2, y: 0.1, scale: 1.2 },
    'hat-crown': { x: 0.05, y: 0, scale: 1 },
    'room-rug': { x: -0.1, y: 0, scale: 1 },
  };
  const fromOld = migratePersistedGameState({ itemTransforms: saved }, 5);
  assert.deepEqual(Object.keys(fromOld.itemTransforms).sort(), ['hat-crown', 'room-rug']);
  const fromNew = migratePersistedGameState({ itemTransforms: saved }, 6);
  assert.deepEqual(Object.keys(fromNew.itemTransforms).sort(), ['hat-crown', 'hat-reading-ribbon', 'room-rug']);
});
