import assert from 'node:assert/strict';
import test from 'node:test';
import {
  addDays, type ComboClaim, COMBO_BOOK_STAR_REWARDS, getBestStreak, getCurrentRun,
  getNewComboClaims, getReadingDays, toDayKey,
} from '@/lib/readingStreak';
import { migratePersistedGameState, useGameStore } from '@/store/useGameStore';

const range = (start: string, length: number) =>
  new Set(Array.from({ length }, (_, index) => addDays(start, index)));

function claimsOn(days: Set<string>, today: string, claims: ComboClaim[] = [], rewardsSince = '2026-01-01') {
  return getNewComboClaims({ readingDays: days, today, rewardsSince, claims, rewards: COMBO_BOOK_STAR_REWARDS });
}

test('reading days use the local date, and unread or invalid books do not count', () => {
  const days = getReadingDays([
    { status: 'read', stampedAt: new Date(2026, 0, 31, 0, 1).toISOString() },
    { status: 'read', stampedAt: new Date(2026, 0, 31, 23, 59).toISOString() },
    { status: 'unread', stampedAt: new Date(2026, 1, 2).toISOString() },
    { status: 'read', stampedAt: 'bad' },
    { status: 'read' },
  ]);
  assert.deepEqual([...days], ['2026-01-31']);
});

test('a streak crosses months and years and survives until the end of today', () => {
  const days = range('2025-12-30', 5);
  assert.equal(getCurrentRun(days, '2026-01-03')?.length, 5);
  assert.equal(getCurrentRun(days, '2026-01-04')?.length, 5);
  assert.equal(getCurrentRun(days, '2026-01-05'), null);
  assert.equal(addDays('2028-02-28', 1), '2028-02-29');
});

test('best streak looks at every run', () => {
  assert.equal(getBestStreak(new Set([...range('2026-03-01', 4), ...range('2026-04-01', 2)])), 4);
  assert.equal(getBestStreak(new Set()), 0);
});

test('a 30-day run pays each tier exactly once, on the day it is reached', () => {
  let claims: ComboClaim[] = [];
  const paidOn: Record<number, number> = {};
  for (let day = 1; day <= 35; day += 1) {
    const today = addDays('2026-03-01', day - 1);
    const days = range('2026-03-01', day);
    const added = claimsOn(days, today, claims);
    added.forEach((claim) => { paidOn[day] = claim.bookStars; });
    claims = [...claims, ...added];
    assert.deepEqual(claimsOn(days, today, claims), []);
  }
  assert.deepEqual(paidOn, { 3: 10, 7: 30, 14: 50, 30: 100 });
});

test('a new run after a break can earn rewards again', () => {
  const claims = claimsOn(range('2026-03-01', 3), '2026-03-03');
  const later = claimsOn(new Set([...range('2026-03-01', 3), ...range('2026-03-05', 3)]), '2026-03-07', claims);
  assert.deepEqual(later.map((claim) => claim.days), [3]);
});

test('removing stamps cannot turn a paid run into a second reward', () => {
  const claims: ComboClaim[] = [
    { days: 3, startDay: '2026-03-01', reachedDay: '2026-03-03', bookStars: 10 },
    { days: 7, startDay: '2026-03-01', reachedDay: '2026-03-07', bookStars: 30 },
  ];
  assert.deepEqual(claimsOn(range('2026-03-02', 6), '2026-03-07', claims), []);
  assert.deepEqual(claimsOn(range('2026-03-05', 3), '2026-03-07', claims), []);
});

test('tiers reached before the feature started are not paid, later tiers are', () => {
  assert.deepEqual(claimsOn(range('2026-03-01', 6), '2026-03-06', [], '2026-03-06'), []);
  assert.deepEqual(
    claimsOn(range('2026-03-01', 7), '2026-03-07', [], '2026-03-06').map((claim) => claim.days),
    [7]
  );
});

test('syncing pays a combo once, and undoing then restamping does not pay it again', () => {
  const today = toDayKey(new Date());
  const books = [2, 1, 0].map((ago) => ({
    id: `combo-${ago}`, isProse: false, isEnglish: false,
    stampedAt: new Date(`${addDays(today, -ago)}T12:00:00`).toISOString(),
  }));
  const base = migratePersistedGameState({ bookStars: 0 }, 6);
  assert.equal(base.comboRewardsSince, null);
  assert.deepEqual(base.rewardSettings.comboBookStars, COMBO_BOOK_STAR_REWARDS);
  useGameStore.setState({ ...base, comboRewardsSince: addDays(today, -10) });

  const sync = useGameStore.getState().syncReadingProgress;
  sync(books.slice(0, 2));
  assert.equal(useGameStore.getState().bookStars, 20);
  sync(books);
  assert.equal(useGameStore.getState().bookStars, 40);
  sync(books.slice(0, 2));
  sync(books);
  assert.equal(useGameStore.getState().bookStars, 40);
  assert.equal(useGameStore.getState().comboClaims.length, 1);
});
