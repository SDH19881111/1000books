import type { GameItem } from '@/lib/gameCatalog';
import { getRabbitLayers } from '@/lib/rabbitWardrobe';

/** 장식을 몸에 맞게 겹쳐 그린 토끼 친구입니다. 부모 상자(2:3)를 가득 채워요. */
export default function RabbitFigure({ items, locked = false }: { items: GameItem[]; locked?: boolean }) {
  const layers = getRabbitLayers(locked ? [] : items);
  const accessories = layers.slice(1).map((layer) => layer.name);
  const label = locked
    ? '아직 만나지 않은 토끼 친구'
    : accessories.length > 0
      ? `곰돌이의 작은 토끼 친구, ${accessories.join(', ')} 착용 중`
      : '곰돌이의 작은 토끼 친구';

  return (
    <div role="img" aria-label={label} className={`game-rabbit-figure ${locked ? 'game-rabbit-disabled' : ''}`}>
      {layers.map((layer) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={layer.id} src={layer.src} alt="" draggable={false} />
      ))}
    </div>
  );
}
