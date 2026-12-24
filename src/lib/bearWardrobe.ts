import type { GameItem } from '@/lib/gameCatalog';

/**
 * 곰돌이가 입은 모습 그림입니다.
 * 모든 그림은 같은 기준 곰 위에 맞춰 그린 512×768 크기라서, 그대로 겹치면 몸에 딱 맞아요.
 */
const WORN_ART: Record<string, string> = {
  'outfit-basic': 'body-basic',
  'outfit-forest': 'body-forest',
  'outfit-diver': 'body-diver',
  'outfit-wizard': 'body-wizard',
  'outfit-cloud-wings': 'body-wings',
  'outfit-space-silver': 'body-silver',
  'outfit-space': 'body-space',
  'outfit-dino': 'body-dino',
  'outfit-snow-princess': 'body-princess',
  'outfit-dragon-knight': 'body-knight',
  'outfit-legend-reader': 'body-reader',
  'legend-thousand-books': 'body-queen',
  'hat-reading-ribbon': 'hat-ribbon',
  'hat-forest-leaf': 'hat-leaf',
  'hat-shell': 'hat-shell',
  'hat-fairy': 'hat-fairy',
  'hat-cloud': 'hat-cloud',
  'hat-space-helmet': 'hat-helmet',
  'hat-fossil': 'hat-fossil',
  'hat-ice-crown': 'hat-icecrown',
  'hat-dragon-helmet': 'hat-dragon',
  'hat-crown': 'hat-crown',
  'discover-golden-crown': 'hat-hidden',
  'face-glasses': 'face-glasses',
  'face-ocean-goggles': 'face-goggles',
  'face-magic-sparkle': 'face-sparkle',
  'face-rainbow': 'face-rainbow',
  'face-robot-badge': 'face-robot',
  'face-dino-explorer': 'face-dino',
  'face-knight-medal': 'face-medal',
  'face-golden-star': 'face-goldstar',
  'back-bookbag': 'bag-full',
  'backpack-mint': 'back-mintbag',
  'back-fish-bag': 'back-fishbag',
  'back-magic-wand': 'back-wand',
  'back-sky-bag': 'back-skybag',
  'back-snow-scarf': 'back-scarf',
  'reward-dragon-shield': 'back-shield',
  'reward-golden-key': 'back-key',
};

/** 귀까지 덮는 머리 장식은, 밖으로 삐져나오는 귀와 머리털을 이 그림으로 가려요. */
const HEAD_MASKS: Record<string, string> = {
  'hat-space-helmet': '/game/bear/mask-helmet.webp',
};

export function getHeadMask(items: GameItem[]) {
  const hat = items.filter((item) => item.area === 'character' && item.slot === 'hat').at(-1);
  return hat ? HEAD_MASKS[hat.id] : undefined;
}

// 뒤에 있는 것부터 차례로 겹쳐요.
const LAYER_ORDER = ['back', 'face', 'hat'];

export function getWornArtPath(itemId: string) {
  const name = WORN_ART[itemId];
  return name ? `/game/bear/${name}.webp` : undefined;
}

/** 입고 있는 아이템들을 [옷, 가방, 얼굴, 머리] 순서의 그림 목록으로 바꿉니다. */
export function getBearLayers(items: GameItem[]) {
  const outfit = items.find((item) => item.area === 'character' && item.slot === 'outfit');
  const accessories = LAYER_ORDER.flatMap((slot) =>
    items.filter((item) => item.area === 'character' && item.slot === slot).slice(-1)
  );
  const body = {
    id: outfit?.id ?? 'outfit-basic',
    name: outfit?.name ?? '기본 곰돌이',
    src: getWornArtPath(outfit?.id ?? 'outfit-basic') ?? '/game/bear/body-basic.webp',
  };
  return [
    body,
    ...accessories.flatMap((item) => {
      const src = getWornArtPath(item.id);
      return src ? [{ id: item.id, name: item.name, src }] : [];
    }),
  ];
}
