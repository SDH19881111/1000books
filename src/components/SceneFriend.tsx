'use client';

import { useRef, type PointerEvent, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { MOTIONS, type ReactionMotion } from '@/lib/worldReactions';

/** 이만큼(px) 문지르면 쓰다듬은 것으로 봐요. */
const STROKE_DISTANCE = 70;

interface SceneFriendProps {
  name: string;
  hitClassName: string;
  motionName?: ReactionMotion;
  reactionKey: number;
  disabled?: boolean;
  onTap: () => void;
  onStroke: () => void;
  children: ReactNode;
}

/** 누르거나 쓰다듬을 수 있는 곰돌이·토끼예요. 그림의 빈 곳은 눌리지 않아서 뒤의 장식도 누를 수 있어요. */
export default function SceneFriend({
  name, hitClassName, motionName, reactionKey, disabled, onTap, onStroke, children,
}: SceneFriendProps) {
  const stroke = useRef({ x: 0, y: 0, distance: 0, down: false, done: false });

  const handleMove = (event: PointerEvent) => {
    const current = stroke.current;
    if (!current.down || current.done) return;
    current.distance += Math.hypot(event.clientX - current.x, event.clientY - current.y);
    current.x = event.clientX;
    current.y = event.clientY;
    if (current.distance > STROKE_DISTANCE) {
      current.done = true;
      onStroke();
    }
  };
  const release = () => { stroke.current.down = false; };

  return (
    <>
      <motion.div
        key={reactionKey}
        animate={motionName ? MOTIONS[motionName] : undefined}
        className="game-reaction-body"
      >
        {children}
      </motion.div>
      <button
        type="button"
        aria-label={`${name} 부르기`}
        disabled={disabled}
        className={`game-friend-hit ${hitClassName}`}
        onPointerDown={(event) => {
          // 문지르다 몸 밖으로 조금 나가도 이어지게 해요.
          event.currentTarget.setPointerCapture(event.pointerId);
          stroke.current = { x: event.clientX, y: event.clientY, distance: 0, down: true, done: false };
        }}
        onPointerMove={handleMove}
        onPointerUp={release}
        onPointerCancel={release}
        onClick={() => {
          // 쓰다듬고 손을 뗄 때 '누르기'까지 겹쳐 일어나지 않게 해요.
          if (stroke.current.done) {
            stroke.current.done = false;
            return;
          }
          onTap();
        }}
      />
    </>
  );
}
