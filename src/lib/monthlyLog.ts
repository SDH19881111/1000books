import type { Book } from '@/store/useBookStore';

export interface MonthlyEntry {
  book: Book;
  /** 완독 시각. 기기의 현지 시간으로 해석해요. */
  readAt: Date;
}

export interface YearLog {
  /** 0(1월) ~ 11(12월) 순서의 월별 기록. 각 달은 읽은 순서대로 정렬돼 있어요. */
  months: MonthlyEntry[][];
  total: number;
}

function toEntry(book: Book): MonthlyEntry | null {
  if (book.status !== 'read' || !book.stampedAt) return null;
  const readAt = new Date(book.stampedAt);
  return Number.isNaN(readAt.getTime()) ? null : { book, readAt };
}

function toEntries(books: Book[]) {
  return books.map(toEntry).filter((entry): entry is MonthlyEntry => entry !== null);
}

export function getYearLog(books: Book[], year: number): YearLog {
  const months: MonthlyEntry[][] = Array.from({ length: 12 }, () => []);
  const entries = toEntries(books)
    .filter((entry) => entry.readAt.getFullYear() === year)
    .sort((left, right) => left.readAt.getTime() - right.readAt.getTime());

  entries.forEach((entry) => months[entry.readAt.getMonth()].push(entry));
  return { months, total: entries.length };
}

export function countReadingDays(entries: MonthlyEntry[]) {
  return new Set(entries.map((entry) => entry.readAt.toDateString())).size;
}

/** 기록이 있는 가장 이른 해. 기록이 없으면 올해예요. */
export function getFirstYear(books: Book[], currentYear: number) {
  return toEntries(books).reduce(
    (first, entry) => Math.min(first, entry.readAt.getFullYear()),
    currentYear
  );
}

/** 완독했지만 날짜가 없어 어느 달에도 넣을 수 없는 책의 수 */
export function countUndatedBooks(books: Book[]) {
  return books.filter((book) => book.status === 'read' && !toEntry(book)).length;
}
