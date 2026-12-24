'use client';

import { useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useBookStore } from '@/store/useBookStore';
import { useGameStore } from '@/store/useGameStore';
import { getCurrentRun, getNewComboClaims, getReadingDays, toDayKey } from '@/lib/readingStreak';
import ConfettiEffect from './ConfettiEffect';

interface StampButtonProps {
  bookId: string;
  isRead: boolean;
  onMilestone?: (milestone: number) => void;
  /** 도장을 찍은 직후 호출돼요. 목록이 카드를 잠깐 더 보여줘서 칭찬 팝업과 취소 버튼이 보이게 해요. */
  onStamped?: (bookId: string) => void;
  /** 취소를 누르거나 취소 시간이 끝나면 호출돼요. */
  onUndoWindowEnd?: (bookId: string) => void;
}

export const UNDO_WINDOW_MS = 5000;

export default function StampButton({ bookId, isRead, onMilestone, onStamped, onUndoWindowEnd }: StampButtonProps) {
  const [showPraise, setShowPraise] = useState(false);
  const [confettiTrigger, setConfettiTrigger] = useState(false);
  const [showUndo, setShowUndo] = useState(false);
  const [undoTimer, setUndoTimer] = useState<ReturnType<typeof setTimeout> | null>(null);
  const [starGain, setStarGain] = useState({ gained: 0, debtPaid: 0, streak: 0, comboBonus: 0 });

  const stampBook = useBookStore((s) => s.stampBook);
  const unstampBook = useBookStore((s) => s.unstampBook);
  const lastPraiseMessage = useBookStore((s) => s.lastPraiseMessage);

  const handleStamp = useCallback(() => {
    if (isRead) return;

    // 팝업에는 실제로 늘어날 책별을 보여줘요. 도장 취소·책 삭제로 생긴 빚이 있으면 먼저 갚아요.
    const game = useGameStore.getState();
    const granted = game.bookRewardLedger[bookId]?.bookStarsGranted ??
      game.rewardSettings.bookStarsPerBook;
    const result = stampBook(bookId);

    // 실제 지급은 GameProgressSync가 하고, 여기서는 같은 계산으로 미리 보여주기만 해요.
    const today = toDayKey(new Date());
    const readingDays = getReadingDays(useBookStore.getState().books);
    const comboBonus = getNewComboClaims({
      readingDays,
      today,
      rewardsSince: game.comboRewardsSince,
      claims: game.comboClaims,
      rewards: game.rewardSettings.comboBookStars,
    }).reduce((total, claim) => total + claim.bookStars, 0);
    const debtPaid = Math.min(game.bookStarDebt, granted + comboBonus);
    setStarGain({
      gained: granted + comboBonus - debtPaid,
      debtPaid,
      streak: getCurrentRun(readingDays, today)?.length ?? 0,
      comboBonus,
    });

    onStamped?.(bookId);
    setShowPraise(true);
    setConfettiTrigger(true);
    setShowUndo(true);

    setTimeout(() => setShowPraise(false), comboBonus > 0 ? 4000 : 2500);
    setTimeout(() => setConfettiTrigger(false), 100);

    if (result.isNewMilestone && result.milestone) {
      setTimeout(() => onMilestone?.(result.milestone!), 800);
    }

    if (undoTimer) clearTimeout(undoTimer);
    const timer = setTimeout(() => {
      setShowUndo(false);
      onUndoWindowEnd?.(bookId);
    }, UNDO_WINDOW_MS);
    setUndoTimer(timer);
  }, [isRead, bookId, stampBook, onMilestone, onStamped, onUndoWindowEnd, undoTimer]);

  const handleUndo = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    if (undoTimer) clearTimeout(undoTimer);
    unstampBook(bookId);
    setShowUndo(false);
    setShowPraise(false);
    onUndoWindowEnd?.(bookId);
  }, [bookId, unstampBook, undoTimer, onUndoWindowEnd]);

  return (
    <div className="relative flex flex-col items-center">
      <ConfettiEffect trigger={confettiTrigger} />

      {/* 도장 버튼 */}
      <motion.button
        whileTap={{ scale: isRead ? 1 : 0.85 }}
        whileHover={{ scale: isRead ? 1 : 1.1 }}
        onClick={handleStamp}
        disabled={isRead}
        className={`relative w-14 h-14 rounded-full flex items-center justify-center text-2xl shadow-lg transition-all duration-300 ${
          isRead
            ? 'bg-gradient-to-br from-pink-300 to-rose-400 shadow-pink-200 cursor-default'
            : 'bg-white border-3 border-dashed border-pink-300 hover:border-pink-400 hover:shadow-pink-200 cursor-pointer'
        }`}
      >
        <AnimatePresence mode="wait">
          {isRead ? (
            <motion.span
              key="stamped"
              initial={{ scale: 0, rotate: -30 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={{ type: 'spring', stiffness: 400, damping: 15 }}
              className="text-3xl filter drop-shadow-sm"
            >
              ✅
            </motion.span>
          ) : (
            <motion.span
              key="empty"
              className="text-2xl opacity-50"
            >
              📖
            </motion.span>
          )}
        </AnimatePresence>
      </motion.button>

      {/* 칭찬 메시지 팝업 */}
      <AnimatePresence>
        {showPraise && (
          <motion.div
            initial={{ opacity: 0, y: 10, scale: 0.8 }}
            animate={{ opacity: 1, y: -60, scale: 1 }}
            exit={{ opacity: 0, y: -80, scale: 0.8 }}
            transition={{ type: 'spring', stiffness: 300 }}
            className="absolute z-50 whitespace-nowrap bg-white rounded-2xl px-3 py-1.5 text-sm font-bold text-pink-600 shadow-lg shadow-pink-100 border border-pink-200"
          >
            <span className="block">{lastPraiseMessage}</span>
            <span className="block text-center text-xs text-amber-500">
              ★ +{starGain.gained}책별
            </span>
            {starGain.streak >= 2 && (
              <span className="block text-center text-xs text-orange-600">
                🔥 {starGain.streak}일 연속!
                {starGain.comboBonus > 0 && ` 보너스 ★${starGain.comboBonus} 포함`}
              </span>
            )}
            {starGain.debtPaid > 0 && (
              <span className="block text-center text-[10px] text-gray-400">
                지운 책의 {starGain.debtPaid}책별을 먼저 갚았어요
              </span>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* 실행 취소 버튼 */}
      <AnimatePresence>
        {showUndo && (
          <motion.button
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.8 }}
            onClick={handleUndo}
            className="mt-1 rounded-full bg-gray-100 px-2.5 py-1 text-xs font-bold text-gray-500 hover:text-pink-500 transition-colors whitespace-nowrap"
          >
            ↩ 취소
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}
