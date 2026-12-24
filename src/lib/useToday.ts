import { useSyncExternalStore } from 'react';
import { toDayKey } from './readingStreak';

function subscribe(onChange: () => void) {
  const timer = window.setInterval(onChange, 60_000);
  document.addEventListener('visibilitychange', onChange);
  return () => {
    window.clearInterval(timer);
    document.removeEventListener('visibilitychange', onChange);
  };
}

/**
 * 기기 현지 날짜(YYYY-MM-DD). 앱을 켜 둔 채 자정이 지나도 새 날짜로 바뀌어요.
 * 서버에서는 오늘을 알 수 없어서 null이에요.
 */
export function useToday() {
  return useSyncExternalStore<string | null>(subscribe, () => toDayKey(new Date()), () => null);
}
