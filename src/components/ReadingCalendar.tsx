'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { MonthlyEntry } from '@/lib/monthlyLog';
import { addDays, toDayKey } from '@/lib/readingStreak';

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

function DaySheet({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className="mx-auto mb-0 mt-auto max-h-[80vh] w-full max-w-md overflow-y-auto rounded-t-3xl bg-white p-0 shadow-2xl backdrop:bg-black/40"
    >
      <div className="p-5 pb-8">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-lg font-black text-gray-800">{title}</h2>
          <button
            type="button"
            aria-label="닫기"
            onClick={onClose}
            className="h-10 w-10 shrink-0 rounded-full bg-gray-100 font-bold text-gray-600"
          >
            ✕
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

interface ReadingCalendarProps {
  year: number;
  /** 0(1월) ~ 11(12월) */
  month: number;
  today: string;
  entries: MonthlyEntry[];
  readingDays: Set<string>;
  renderBooks: (entries: MonthlyEntry[]) => ReactNode;
}

export default function ReadingCalendar({
  year, month, today, entries, readingDays, renderBooks,
}: ReadingCalendarProps) {
  const [selectedDay, setSelectedDay] = useState<string | null>(null);
  const firstWeekday = new Date(year, month, 1).getDay();
  const dayCount = new Date(year, month + 1, 0).getDate();

  const entriesByDay = new Map<string, MonthlyEntry[]>();
  entries.forEach((entry) => {
    const key = toDayKey(entry.readAt);
    entriesByDay.set(key, [...(entriesByDay.get(key) ?? []), entry]);
  });
  const selectedEntries = selectedDay ? entriesByDay.get(selectedDay) : undefined;

  return (
    <>
      <div className="mb-2 grid grid-cols-7 text-center text-xs font-bold text-gray-500" aria-hidden="true">
        {WEEKDAYS.map((weekday) => <span key={weekday}>{weekday}</span>)}
      </div>
      <ol className="grid grid-cols-7 gap-y-2">
        {Array.from({ length: dayCount }, (_, index) => {
          const day = index + 1;
          const key = toDayKey(new Date(year, month, day));
          const weekday = (firstWeekday + index) % 7;
          const count = entriesByDay.get(key)?.length ?? 0;
          const joinsPrevious = count > 0 && readingDays.has(addDays(key, -1));
          const joinsNext = count > 0 && readingDays.has(addDays(key, 1));
          const dayNumber = (
            <span
              className={`flex h-6 min-w-6 items-center justify-center rounded-full text-xs ${
                key === today ? 'bg-purple-600 font-black text-white' : 'font-bold text-gray-700'
              }`}
            >
              {day}
            </span>
          );

          return (
            <li
              key={key}
              style={index === 0 ? { gridColumnStart: firstWeekday + 1 } : undefined}
              aria-current={key === today ? 'date' : undefined}
              className={`h-14 ${joinsPrevious || joinsNext ? 'bg-orange-100' : ''} ${
                !joinsPrevious || weekday === 0 ? 'rounded-l-2xl' : ''
              } ${!joinsNext || weekday === 6 ? 'rounded-r-2xl' : ''}`}
            >
              {count > 0 ? (
                <button
                  type="button"
                  aria-label={`${month + 1}월 ${day}일, ${count}권 읽음`}
                  onClick={() => setSelectedDay(key)}
                  className="flex h-full w-full flex-col items-center justify-center gap-0.5"
                >
                  {dayNumber}
                  <span className="rounded-full bg-pink-600 px-1.5 py-0.5 text-[11px] font-bold leading-none text-white">
                    {count}권
                  </span>
                </button>
              ) : (
                <div className="flex h-full flex-col items-center pt-1.5 opacity-60">{dayNumber}</div>
              )}
            </li>
          );
        })}
      </ol>
      <p className="mt-4 text-center text-[11px] text-gray-500">
        권수를 누르면 읽은 책이 보여요. 주황색 띠는 연속으로 읽은 날이에요.
      </p>

      {selectedDay && selectedEntries && (
        <DaySheet
          key={selectedDay}
          title={`${month + 1}월 ${Number(selectedDay.slice(-2))}일에 읽은 책 ${selectedEntries.length}권`}
          onClose={() => setSelectedDay(null)}
        >
          {renderBooks(selectedEntries)}
        </DaySheet>
      )}
    </>
  );
}
