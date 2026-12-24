import assert from 'node:assert/strict';
import test from 'node:test';
import { countReadingDays, countUndatedBooks, getFirstYear, getYearLog } from '@/lib/monthlyLog';
import type { Book } from '@/store/useBookStore';

function book(id: string, stampedAt?: string, status: Book['status'] = 'read'): Book {
  return {
    id, title: id, author: '', isProse: false, isEnglish: false, status, stampedAt,
    addedAt: '2026-01-01T00:00:00.000Z',
  };
}
const local = (...args: [number, number, number, number?, number?]) => new Date(...args).toISOString();

test('books are grouped by local read month, oldest first', () => {
  const log = getYearLog([
    book('late', local(2026, 5, 20)),
    book('early', local(2026, 5, 1, 0, 5)),
    book('previous-month', local(2026, 4, 31, 23, 55)),
    book('previous-year', local(2025, 11, 31, 23, 55)),
  ], 2026);

  assert.deepEqual(log.months[5].map((entry) => entry.book.id), ['early', 'late']);
  assert.deepEqual(log.months[4].map((entry) => entry.book.id), ['previous-month']);
  assert.equal(log.total, 3);
});

test('several books on one day count as one reading day', () => {
  const log = getYearLog([
    book('a', local(2026, 5, 1, 8)),
    book('b', local(2026, 5, 1, 21)),
    book('c', local(2026, 5, 2)),
  ], 2026);
  assert.equal(countReadingDays(log.months[5]), 2);
});

test('unread, undated and invalid records stay out of the log', () => {
  const books = [
    book('unread', undefined, 'unread'),
    book('undated'),
    book('invalid', 'not-a-date'),
  ];
  assert.equal(getYearLog(books, 2026).total, 0);
  assert.equal(countUndatedBooks(books), 2);
  assert.equal(getFirstYear(books, 2026), 2026);
});

test('the first year comes from the oldest read book', () => {
  assert.equal(getFirstYear([book('a', local(2024, 3, 1)), book('b', local(2026, 0, 1))], 2026), 2024);
});
