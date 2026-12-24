export interface SceneSpot {
  src: string;
  /** 장면 크기에 대한 비율(%)이에요. */
  left: number;
  top: number;
  width: number;
  depth: number;
  shadow: 'floor' | 'flat' | 'none';
}

const spot = (
  file: string, left: number, top: number, width: number, depth: number,
  shadow: SceneSpot['shadow'] = 'floor'
): SceneSpot => ({ src: `/game/${file}.webp`, left, top, width, depth, shadow });

/**
 * 배경 그림마다 장식이 어울리는 자리입니다. 곰돌이는 depth 10에 서요.
 * 포근한 독서방을 뺀 값은 그림 작업 폴더의 scene.py가 만들어 준 숫자예요.
 */
export const SCENE_SPOTS: Record<string, SceneSpot> = {
  // cozy-room
  'room-rug': spot('room/rug', 31, 72.5, 52, 1, 'flat'),
  'room-shelf': spot('room/shelf', 3, 52, 31, 2),
  'legend-cozy-library': spot('room/library', 70, 51, 28, 2),
  'reward-cozy-mug': spot('room/mug', 14, 46.8, 8, 3, 'none'),
  'yard-flowers': spot('room/flowers', 2, 77, 21, 12),
  'discover-cozy-cat': spot('room/cat', 79, 68, 18, 12),
  'reward-cozy-cushion': spot('room/cushion', 21, 85, 14, 13),
  'reward-cozy-bird': spot('room/bird', 83, 84, 13, 14),
  'discover-cozy-cookie': spot('room/cookie', 72, 91, 7, 15),
  // story-forest
  'yard-tree': spot('scene/yard-tree', 0, 42.1, 34, 2),
  'yard-treehouse': spot('scene/yard-treehouse', 69, 43.5, 30, 2),
  'yard-firefly-lantern': spot('scene/yard-firefly-lantern', 35, 22.1, 10, 1, 'none'),
  'room-acorn-lamp': spot('scene/room-acorn-lamp', 29, 66.2, 10, 4),
  'reward-forest-fox': spot('scene/reward-forest-fox', 2, 73.1, 19, 12),
  'discover-forest-mushroom': spot('scene/discover-forest-mushroom', 22, 82.9, 16, 13),
  'discover-forest-rabbit': spot('scene/discover-forest-rabbit', 69, 82.5, 12, 14),
  'legend-forest-spirit': spot('scene/legend-forest-spirit', 79, 65.9, 20, 12),
  'reward-forest-book': spot('scene/reward-forest-book', 82, 88.9, 11, 15),
  // ocean-library
  'room-coral-lamp': spot('scene/room-coral-lamp', 3, 52.5, 24, 2),
  'yard-bubble-fountain': spot('scene/yard-bubble-fountain', 71, 49.5, 26, 2),
  'discover-ocean-dolphin': spot('scene/discover-ocean-dolphin', 6, 25.5, 22, 1, 'none'),
  'legend-ocean-whale': spot('scene/legend-ocean-whale', 68, 19.7, 28, 1, 'none'),
  'reward-ocean-turtle': spot('scene/reward-ocean-turtle', 2, 73.7, 20, 12),
  'reward-ocean-pearl': spot('scene/reward-ocean-pearl', 23, 83.6, 15, 13),
  'discover-ocean-treasure': spot('scene/discover-ocean-treasure', 79, 75.7, 19, 12),
  'reward-ocean-book': spot('scene/reward-ocean-book', 68, 88.6, 11, 14),
  // magic-kingdom
  'room-magic-castle': spot('scene/room-magic-castle', 1, 42.8, 31, 2),
  'yard-magic-crystal': spot('scene/yard-magic-crystal', 74, 52.9, 22, 2),
  'discover-magic-mirror': spot('scene/discover-magic-mirror', 30, 69.8, 10, 4),
  'discover-magic-frog': spot('scene/discover-magic-frog', 3, 75.7, 17, 12),
  'reward-magic-book': spot('scene/reward-magic-book', 22, 85.8, 13, 13),
  'reward-magic-potion': spot('scene/reward-magic-potion', 69, 86.8, 10, 14),
  'legend-magic-dragon': spot('scene/legend-magic-dragon', 78, 76.8, 20, 13),
  'reward-magic-owl': spot('scene/reward-magic-owl', 83, 66.0, 15, 11),
  // cloud-village
  'discover-cloud-rainbow': spot('scene/discover-cloud-rainbow', 33, 12.3, 33, 1, 'none'),
  'discover-cloud-balloon': spot('scene/discover-cloud-balloon', 4, 15.5, 14, 1, 'none'),
  'legend-cloud-castle': spot('scene/legend-cloud-castle', 69, 10.7, 29, 1, 'none'),
  'room-cloud-bed': spot('scene/room-cloud-bed', 1, 57.3, 31, 2),
  'yard-swing': spot('scene/yard-swing', 16, 36.9, 15, 1, 'none'),
  'yard-swing-reward': spot('scene/yard-swing-reward', 73, 50.2, 25, 2),
  'reward-cloud-bird': spot('scene/reward-cloud-bird', 80, 77.8, 17, 12),
  'reward-cloud-star': spot('scene/reward-cloud-star', 20, 86.7, 12, 13),
  // space-library
  'room-moon-rug': spot('scene/room-moon-rug', 31, 61.7, 54, 1, 'flat'),
  'yard-rocket-garden': spot('scene/yard-rocket-garden', 3, 48.5, 20, 2),
  'room-planet-lamp': spot('scene/room-planet-lamp', 76, 56.1, 18, 2),
  'discover-space-ufo': spot('scene/discover-space-ufo', 4, 20.2, 23, 1, 'none'),
  'discover-space-comet': spot('scene/discover-space-comet', 72, 30.1, 17, 1, 'none'),
  'reward-space-alien': spot('scene/reward-space-alien', 4, 74.1, 16, 12),
  'reward-space-book': spot('scene/reward-space-book', 21, 88.3, 12, 13),
  'legend-space-robot': spot('scene/legend-space-robot', 79, 70.9, 19, 12),
  // dino-booktown
  'yard-dino-tree': spot('scene/yard-dino-tree', 0, 43.7, 33, 2),
  'room-fossil-display': spot('scene/room-fossil-display', 74, 50.1, 23, 2),
  'reward-dino-footprint': spot('scene/reward-dino-footprint', 28, 70.8, 11, 4),
  'discover-dino-baby': spot('scene/discover-dino-baby', 2, 75.5, 17, 12),
  'reward-dino-egg': spot('scene/reward-dino-egg', 20, 85.4, 12, 13),
  'discover-dino-amber': spot('scene/discover-dino-amber', 5, 90.0, 9, 14),
  'yard-dino-friend': spot('scene/yard-dino-friend', 83, 68.7, 16, 11),
  'legend-dino-king': spot('scene/legend-dino-king', 76, 78.6, 23, 13),
  'reward-dino-book': spot('scene/reward-dino-book', 66, 89.9, 10, 14),
  // snow-kingdom
  'room-snow-rug': spot('scene/room-snow-rug', 32, 59.7, 50, 1, 'flat'),
  'legend-ice-palace': spot('scene/legend-ice-palace', 67, 42.1, 32, 2),
  'yard-snowman': spot('scene/yard-snowman', 3, 54.9, 22, 2),
  'room-ice-lantern': spot('scene/room-ice-lantern', 27, 65.7, 10, 4),
  'reward-snow-penguin': spot('scene/reward-snow-penguin', 3, 78.2, 16, 12),
  'reward-snow-book': spot('scene/reward-snow-book', 20, 87.6, 12, 13),
  'reward-snow-globe': spot('scene/reward-snow-globe', 83, 63.6, 14, 11),
  'discover-snow-fox': spot('scene/discover-snow-fox', 80, 75.4, 19, 12),
  'discover-snow-diamond': spot('scene/discover-snow-diamond', 69, 90.0, 10, 14),
  // dragon-kingdom
  'yard-dragon-tower': spot('scene/yard-dragon-tower', 3, 45.8, 24, 2),
  'legend-dragon-friend': spot('scene/legend-dragon-friend', 66, 49.9, 33, 2),
  'reward-dragon-flame': spot('scene/reward-dragon-flame', 28, 67.7, 9, 4),
  'yard-baby-dragon': spot('scene/yard-baby-dragon', 1, 74.0, 20, 12),
  'room-dragon-egg': spot('scene/room-dragon-egg', 22, 85.4, 13, 13),
  'discover-dragon-map': spot('scene/discover-dragon-map', 79, 77.7, 17, 12),
  'discover-dragon-gem': spot('scene/discover-dragon-gem', 86, 86.6, 10, 14),
  'reward-dragon-book': spot('scene/reward-dragon-book', 70, 88.6, 12, 13),
  // golden-library
  'room-golden-shelf': spot('scene/room-golden-shelf', 1, 42.8, 30, 2),
  'yard-golden-fountain': spot('scene/yard-golden-fountain', 72, 51.3, 26, 2),
  'room-golden-throne': spot('scene/room-golden-throne', 2, 75.1, 20, 12),
  'reward-golden-star': spot('scene/reward-golden-star', 23, 85.7, 13, 13),
  'reward-golden-book': spot('scene/reward-golden-book', 79, 79.1, 17, 12),
  'discover-golden-feather': spot('scene/discover-golden-feather', 69, 86.9, 11, 14),
};
