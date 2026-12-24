import { Fragment } from 'react';
import type { GameItem } from '@/lib/gameCatalog';
import { getRabbitLayers } from '@/lib/rabbitWardrobe';
import { RABBIT_MOODS, type RabbitMood } from '@/lib/worldReactions';

/** 장식을 몸에 맞게 겹쳐 그린 토끼 친구입니다. 부모 상자(2:3)를 가득 채워요. */
export default function RabbitFigure({ items, locked = false, mood }: { items: GameItem[]; locked?: boolean; mood?: RabbitMood }) {
  const layers = getRabbitLayers(locked ? [] : items);
  const accessories = layers.slice(1).map((layer) => layer.name);
  const label = locked
    ? '아직 만나지 않은 토끼 친구'
    : accessories.length > 0
      ? `곰돌이의 작은 토끼 친구, ${accessories.join(', ')} 착용 중`
      : '곰돌이의 작은 토끼 친구';

  return (
    <div role="img" aria-label={label} className={`game-rabbit-figure ${locked ? 'game-rabbit-disabled' : ''}`}>
      {layers.map((layer, index) => (
        <Fragment key={layer.id}>
          {/* 투명 그림을 정확히 겹쳐야 해서 크기가 고정된 일반 img를 써요. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={layer.src}
            alt=""
            draggable={false}
          />
          {/* 표정은 몸 바로 위, 안경·모자 아래에 겹쳐요. 미리 불러 둬야 바뀔 때 깜빡이지 않아요. */}
          {index === 0 && RABBIT_MOODS.map((name) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={name}
              src={`/game/rabbit/mood-${name}.webp`}
              alt=""
              draggable={false}
              style={{ opacity: mood === name ? 1 : 0 }}
            />
          ))}
        </Fragment>
      ))}
    </div>
  );
}
