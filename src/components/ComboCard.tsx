'use client';

import { useMemo } from 'react';
import { COMBO_TIERS, getBestStreak, getCurrentRun, getReadingDays } from '@/lib/readingStreak';
import { useToday } from '@/lib/useToday';
import { useBookStore } from '@/store/useBookStore';
import { useGameStore } from '@/store/useGameStore';

export default function ComboCard() {
  const today = useToday();
  const books = useBookStore((state) => state.books);
  const rewards = useGameStore((state) => state.rewardSettings.comboBookStars);
  const readingDays = useMemo(() => getReadingDays(books), [books]);
  const best = useMemo(() => getBestStreak(readingDays), [readingDays]);

  if (!today) return null;

  const streak = getCurrentRun(readingDays, today)?.length ?? 0;
  const readToday = readingDays.has(today);
  const nextTier = COMBO_TIERS.find((days) => days > streak);

  const message = !readToday
    ? streak > 0
      ? `오늘 한 권 읽으면 ${streak + 1}일 연속이에요!`
      : '오늘 한 권 읽고 콤보를 시작해요!'
    : nextTier
      ? `${nextTier - streak}일 더 읽으면 ★ ${rewards[nextTier]}책별!`
      : '모든 콤보 보상을 달성했어요!';

  return (
    <section className="glass-card rounded-2xl border border-orange-200 p-4" aria-label="연속 독서 콤보">
      <div className="flex items-center gap-3">
        <span className={`text-3xl ${readToday ? '' : 'opacity-50 grayscale'}`} aria-hidden="true">🔥</span>
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-black text-orange-700">
            {streak > 0 ? `${streak}일 연속` : '연속 독서 콤보'}
          </h2>
          <p className="text-xs text-gray-600">{message}</p>
        </div>
        <p className="shrink-0 text-right text-[11px] text-gray-500">
          최고 기록
          <span className="block text-sm font-black text-gray-700">{best}일</span>
        </p>
      </div>
      <ul className="mt-3 grid grid-cols-4 gap-2">
        {COMBO_TIERS.map((days) => {
          const reached = streak >= days;
          return (
            <li
              key={days}
              className={`rounded-xl py-2 text-center text-[11px] font-bold ${
                reached ? 'bg-orange-500 text-white' : 'bg-orange-50 text-orange-700'
              }`}
            >
              {days}일
              <span className="block">{reached ? '달성 ✓' : `★ ${rewards[days]}`}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
