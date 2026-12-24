'use client';

import { useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import ComboCard from '@/components/ComboCard';
import Navbar from '@/components/Navbar';
import ReadingCalendar from '@/components/ReadingCalendar';
import {
  countReadingDays,
  countUndatedBooks,
  getFirstYear,
  getYearLog,
  type MonthlyEntry,
} from '@/lib/monthlyLog';
import { getReadingDays } from '@/lib/readingStreak';
import { useToday } from '@/lib/useToday';
import { useBookStore, type Book } from '@/store/useBookStore';

type View = 'calendar' | 'photo' | 'table';

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

function Cover({ book, compact = false }: { book: Book; compact?: boolean }) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  if (book.coverUrl && failedUrl !== book.coverUrl) {
    return (
      <Image
        src={book.coverUrl}
        alt=""
        width={compact ? 40 : 120}
        height={compact ? 52 : 160}
        className="h-full w-full object-cover"
        onError={() => setFailedUrl(book.coverUrl ?? null)}
        unoptimized
      />
    );
  }

  return (
    <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-pink-100 to-purple-100 p-2 text-center">
      {compact ? (
        <span aria-hidden="true">📗</span>
      ) : (
        <span className="line-clamp-4 break-keep text-xs font-bold text-purple-700">{book.title}</span>
      )}
    </div>
  );
}

function PhotoWall({ entries }: { entries: MonthlyEntry[] }) {
  return (
    <ol className="grid grid-cols-3 gap-x-3 gap-y-4">
      {entries.map(({ book, readAt }, index) => (
        <li key={book.id} className="min-w-0">
          <div className="relative aspect-[3/4] overflow-hidden rounded-xl shadow-md">
            <Cover book={book} />
            <span className="absolute left-1.5 top-1.5 flex h-6 min-w-6 items-center justify-center rounded-full bg-purple-700/90 px-1.5 text-[11px] font-bold text-white">
              {index + 1}
            </span>
          </div>
          <p className="mt-1.5 line-clamp-2 break-keep text-xs font-bold leading-snug text-gray-800">
            {book.title}
          </p>
          <p className="mt-0.5 text-[11px] text-gray-500">
            {readAt.getMonth() + 1}월 {readAt.getDate()}일
          </p>
        </li>
      ))}
    </ol>
  );
}

function LogTable({ entries }: { entries: MonthlyEntry[] }) {
  return (
    <table className="w-full table-fixed text-left">
      <thead>
        <tr className="border-b border-pink-200 text-[11px] text-gray-500">
          <th scope="col" className="w-8 py-2 font-bold">번호</th>
          <th scope="col" className="w-16 py-2 text-center font-bold">날짜</th>
          <th scope="col" className="w-12 py-2 font-bold">표지</th>
          <th scope="col" className="py-2 font-bold">제목 · 저자</th>
        </tr>
      </thead>
      <tbody>
        {entries.map(({ book, readAt }, index) => (
          <tr key={book.id} className="border-b border-pink-100 last:border-0">
            <td className="py-2 text-xs font-bold text-purple-700">{index + 1}</td>
            <td className="py-2 text-center text-xs text-gray-600">
              {readAt.getMonth() + 1}/{readAt.getDate()} ({WEEKDAYS[readAt.getDay()]})
            </td>
            <td className="py-2">
              <div className="h-12 w-9 overflow-hidden rounded-md shadow-sm">
                <Cover book={book} compact />
              </div>
            </td>
            <td className="py-2">
              <p className="line-clamp-2 break-keep text-xs font-bold text-gray-800">{book.title}</p>
              <p className="truncate text-[11px] text-gray-500">{book.author || '작가 미상'}</p>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function MonthlyLog({ today }: { today: string }) {
  const books = useBookStore((state) => state.books);
  const currentYear = Number(today.slice(0, 4));
  const currentMonth = Number(today.slice(5, 7)) - 1;
  const [year, setYear] = useState(currentYear);
  const [month, setMonth] = useState(currentMonth);
  const [view, setView] = useState<View>('calendar');

  const log = useMemo(() => getYearLog(books, year), [books, year]);
  const firstYear = useMemo(() => getFirstYear(books, currentYear), [books, currentYear]);
  const undatedCount = useMemo(() => countUndatedBooks(books), [books]);
  const readingDays = useMemo(() => getReadingDays(books), [books]);
  const entries = log.months[month];

  const isFuture = (targetMonth: number) =>
    year > currentYear || (year === currentYear && targetMonth > currentMonth);

  const changeYear = (nextYear: number) => {
    setYear(nextYear);
    if (nextYear === currentYear) setMonth((value) => Math.min(value, currentMonth));
  };

  const stats = [
    { label: `${month + 1}월에 읽은 책`, value: `${entries.length}권` },
    { label: '책 읽은 날', value: `${countReadingDays(entries)}일` },
    { label: `${year}년 누적`, value: `${log.total}권` },
  ];

  return (
    <div className="space-y-4 px-4 py-4">
      <section className="glass-card rounded-2xl p-4" aria-label="달 고르기">
        <div className="mb-3 flex items-center justify-center gap-4">
          <button
            type="button"
            aria-label="이전 해"
            disabled={year <= firstYear}
            onClick={() => changeYear(year - 1)}
            className="h-10 w-10 rounded-full bg-pink-100 font-bold text-pink-700 disabled:opacity-30"
          >
            ‹
          </button>
          <h2 className="min-w-20 text-center text-lg font-black text-gray-800">{year}년</h2>
          <button
            type="button"
            aria-label="다음 해"
            disabled={year >= currentYear}
            onClick={() => changeYear(year + 1)}
            className="h-10 w-10 rounded-full bg-pink-100 font-bold text-pink-700 disabled:opacity-30"
          >
            ›
          </button>
        </div>
        <div className="grid grid-cols-6 gap-2">
          {log.months.map((monthEntries, index) => (
            <button
              key={index}
              type="button"
              aria-pressed={month === index}
              aria-label={`${index + 1}월, ${monthEntries.length}권`}
              disabled={isFuture(index)}
              onClick={() => setMonth(index)}
              className={`flex h-12 flex-col items-center justify-center rounded-xl text-sm font-bold transition-colors disabled:opacity-35 ${
                month === index ? 'bg-purple-600 text-white shadow-md' : 'bg-white text-gray-600'
              }`}
            >
              {index + 1}월
              <span className={`text-[10px] ${month === index ? 'text-purple-100' : 'text-pink-600'}`}>
                {monthEntries.length > 0 ? `${monthEntries.length}권` : '·'}
              </span>
            </button>
          ))}
        </div>
      </section>

      <dl className="grid grid-cols-3 gap-2">
        {stats.map((stat) => (
          <div key={stat.label} className="glass-card flex flex-col-reverse rounded-2xl px-2 py-3 text-center">
            <dt className="mt-1 text-[11px] text-gray-500">{stat.label}</dt>
            <dd className="text-xl font-black text-pink-600">{stat.value}</dd>
          </div>
        ))}
      </dl>

      <ComboCard />

      <div className="flex rounded-2xl bg-pink-100/60 p-1">
        {([['calendar', '달력'], ['photo', '포토월'], ['table', '표 보기']] as const).map(([value, label]) => (
          <button
            key={value}
            type="button"
            aria-pressed={view === value}
            onClick={() => setView(value)}
            className={`h-10 flex-1 rounded-xl text-sm font-bold transition-colors ${
              view === value ? 'bg-white text-pink-600 shadow-sm' : 'text-gray-500'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <section className="glass-card rounded-2xl p-4">
        <h2 className="mb-4 font-pen text-2xl text-purple-700">
          {year}년 {month + 1}월 독서 기록장
        </h2>
        {view === 'calendar' ? (
          <ReadingCalendar
            key={`${year}-${month}`}
            year={year}
            month={month}
            today={today}
            entries={entries}
            readingDays={readingDays}
            renderBooks={(dayEntries) => <PhotoWall entries={dayEntries} />}
          />
        ) : entries.length === 0 ? (
          <p className="py-10 text-center text-sm text-gray-500">이 달에는 완독 기록이 없어요.</p>
        ) : view === 'photo' ? (
          <PhotoWall entries={entries} />
        ) : (
          <LogTable entries={entries} />
        )}
      </section>

      {undatedCount > 0 && (
        <p className="text-center text-xs text-gray-500">
          완독 날짜가 없는 책 {undatedCount}권은 기록장에 나오지 않아요.
        </p>
      )}
    </div>
  );
}

export default function MonthlyLogPage() {
  // 책 기록과 오늘 날짜는 기기에만 있으므로, 서버 화면과 어긋나지 않게 브라우저에서만 그려요.
  const today = useToday();

  return (
    <div className="min-h-screen pb-28">
      <div className="bg-gradient-to-br from-purple-300 via-pink-200 to-pink-300 px-5 pb-6 pt-12">
        <Link href="/books" className="inline-block py-1 text-sm font-bold text-purple-800">
          ‹ 내 책장
        </Link>
        <h1 className="font-pen text-3xl text-white drop-shadow">월별 기록장</h1>
      </div>
      {today && <MonthlyLog today={today} />}
      <Navbar />
    </div>
  );
}
