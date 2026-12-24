export const COMBO_BOOK_STAR_REWARDS: Record<number, number> = { 3: 10, 7: 30, 14: 50, 30: 100 };

export const COMBO_TIERS = Object.keys(COMBO_BOOK_STAR_REWARDS)
  .map(Number)
  .sort((a, b) => a - b);

/** 연속 독서 보상을 받은 기록. 날짜는 모두 기기 현지 날짜(YYYY-MM-DD)예요. */
export interface ComboClaim {
  days: number;
  startDay: string;
  reachedDay: string;
  bookStars: number;
}

export interface ReadingRun {
  startDay: string;
  endDay: string;
  length: number;
}

export function toDayKey(date: Date) {
  const year = String(date.getFullYear()).padStart(4, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}-${String(date.getDate()).padStart(2, '0')}`;
}

export function addDays(dayKey: string, amount: number) {
  const [year, month, day] = dayKey.split('-').map(Number);
  return toDayKey(new Date(year, month - 1, day + amount));
}

export function getReadingDays(books: { status?: string; stampedAt?: string }[]) {
  const days = new Set<string>();
  books.forEach((book) => {
    if (book.status === 'unread' || !book.stampedAt) return;
    const readAt = new Date(book.stampedAt);
    if (!Number.isNaN(readAt.getTime())) days.add(toDayKey(readAt));
  });
  return days;
}

/** 오늘까지 이어지는 연속 기록. 오늘 아직 안 읽었으면 어제까지의 기록이 유지돼요. */
export function getCurrentRun(readingDays: Set<string>, today: string): ReadingRun | null {
  const endDay = readingDays.has(today) ? today : addDays(today, -1);
  if (!readingDays.has(endDay)) return null;

  let startDay = endDay;
  let length = 1;
  while (readingDays.has(addDays(startDay, -1))) {
    startDay = addDays(startDay, -1);
    length += 1;
  }
  return { startDay, endDay, length };
}

export function getBestStreak(readingDays: Set<string>) {
  let best = 0;
  let current = 0;
  let previous = '';
  [...readingDays].sort().forEach((day) => {
    current = previous && addDays(previous, 1) === day ? current + 1 : 1;
    best = Math.max(best, current);
    previous = day;
  });
  return best;
}

/**
 * 지금 이어지는 콤보에서 새로 받을 보상을 계산해요.
 * - rewardsSince 전에 이미 달성한 단계는 소급해서 주지 않아요.
 * - 날짜가 겹치는 콤보로 같거나 더 높은 단계를 이미 받았다면 다시 주지 않아요.
 *   도장을 취소해 콤보가 잘리거나 다시 찍어도 보상이 복제되지 않게 해요.
 */
export function getNewComboClaims({
  readingDays,
  today,
  rewardsSince,
  claims,
  rewards,
}: {
  readingDays: Set<string>;
  today: string;
  rewardsSince: string | null;
  claims: ComboClaim[];
  rewards: Record<number, number>;
}): ComboClaim[] {
  const run = getCurrentRun(readingDays, today);
  if (!run) return [];

  return COMBO_TIERS.flatMap((days) => {
    if (run.length < days) return [];
    const reachedDay = addDays(run.startDay, days - 1);
    if (reachedDay < (rewardsSince ?? today)) return [];
    const alreadyClaimed = claims.some(
      (claim) =>
        claim.days >= days &&
        claim.startDay <= run.endDay &&
        claim.reachedDay >= run.startDay
    );
    if (alreadyClaimed) return [];
    return [{ days, startDay: run.startDay, reachedDay, bookStars: rewards[days] ?? 0 }];
  });
}

export function normalizeComboClaims(value: unknown): ComboClaim[] {
  if (!Array.isArray(value)) return [];
  return value.filter(isComboClaim);
}

export function isComboClaim(value: unknown): value is ComboClaim {
  if (!value || typeof value !== 'object') return false;
  const claim = value as Partial<ComboClaim>;
  return (
    typeof claim.days === 'number' &&
    typeof claim.startDay === 'string' &&
    typeof claim.reachedDay === 'string' &&
    typeof claim.bookStars === 'number'
  );
}
