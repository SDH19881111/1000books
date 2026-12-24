export interface RoomSpot {
  src: string;
  /** 장면 크기에 대한 비율(%)이에요. */
  left: number;
  top: number;
  width: number;
  depth: number;
  shadow: 'floor' | 'flat' | 'none';
}

const spot = (
  name: string, left: number, top: number, width: number, depth: number,
  shadow: RoomSpot['shadow'] = 'floor'
): RoomSpot => ({ src: `/game/room/${name}.webp`, left, top, width, depth, shadow });

/** 포근한 독서방 배경에서 가구마다 어울리는 자리입니다. 곰돌이는 depth 10에 서요. */
export const COZY_ROOM_SPOTS: Record<string, RoomSpot> = {
  'room-rug': spot('rug', 31, 72.5, 52, 1, 'flat'),
  'room-shelf': spot('shelf', 3, 52, 31, 2),
  'legend-cozy-library': spot('library', 70, 51, 28, 2),
  'reward-cozy-mug': spot('mug', 14, 46.8, 8, 3, 'none'),
  'yard-flowers': spot('flowers', 2, 77, 21, 12),
  'discover-cozy-cat': spot('cat', 79, 68, 18, 12),
  'reward-cozy-cushion': spot('cushion', 21, 85, 14, 13),
  'reward-cozy-bird': spot('bird', 83, 84, 13, 14),
  'discover-cozy-cookie': spot('cookie', 72, 91, 7, 15),
};
