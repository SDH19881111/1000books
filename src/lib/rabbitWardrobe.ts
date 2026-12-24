import type { GameItem } from '@/lib/gameCatalog';

// 뒤에 있는 것부터 차례로 겹쳐요.
const LAYER_ORDER = ['rabbit-back', 'rabbit-neck', 'rabbit-prop', 'rabbit-face', 'rabbit-head'];

export function getRabbitArtPath(itemId: string) {
  return `/game/rabbit/${itemId === 'rabbit-pet' ? 'rabbit-base' : itemId}.webp`;
}

/** 상점과 보관함 카드에 보여 줄 토끼 장식 그림이에요. */
export function getRabbitIconPath(itemId: string) {
  return `/game/rabbit/icon-${itemId}.webp`;
}

/** 물건을 들면 팔 자세가 달라져서, 그 물건을 든 몸 그림을 바탕으로 써요. */
export function getRabbitBodyPath(items: GameItem[]) {
  const prop = items.filter((item) => item.area === 'rabbit' && item.slot === 'rabbit-prop').at(-1);
  return prop ? `/game/rabbit/${prop.id}-body.webp` : getRabbitArtPath('rabbit-pet');
}

/** 토끼와 토끼가 하고 있는 장식을 겹칠 순서대로 돌려줍니다. */
export function getRabbitLayers(items: GameItem[]) {
  return [
    { id: 'rabbit-pet', name: '토끼 친구', src: getRabbitBodyPath(items) },
    ...LAYER_ORDER.flatMap((slot) =>
      items.filter((item) => item.area === 'rabbit' && item.slot === slot).slice(-1)
    ).map((item) => ({ id: item.id, name: item.name, src: getRabbitArtPath(item.id) })),
  ];
}
