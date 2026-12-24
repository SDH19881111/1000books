import { Fragment } from 'react';
import type { GameItem } from '@/lib/gameCatalog';
import { getBearLayers, getHeadMask } from '@/lib/bearWardrobe';
import { BEAR_MOODS, type BearMood } from '@/lib/worldReactions';

/** 옷·가방·안경·모자를 몸에 맞게 겹쳐 그린 곰돌이입니다. 부모 상자(2:3)를 가득 채워요. */
export default function BearFigure({ items, mood }: { items: GameItem[]; mood?: BearMood }) {
  const layers = getBearLayers(items);
  const headMask = getHeadMask(items);
  const label = layers.length > 1
    ? `${layers[0].name}, ${layers.slice(1).map((layer) => layer.name).join(', ')} 착용 중`
    : layers[0].name;

  return (
    <div role="img" aria-label={label} className="game-bear-figure">
      {layers.map((layer, index) => (
        <Fragment key={layer.id}>
          {/* 투명 그림을 정확히 겹쳐야 해서 크기가 고정된 일반 img를 써요. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={layer.src}
            alt=""
            draggable={false}
            style={index === 0 && headMask
              ? { maskImage: `url(${headMask})`, maskSize: '100% 100%' }
              : undefined}
          />
          {/* 표정은 몸 바로 위, 안경·모자 아래에 겹쳐요. 미리 불러 둬야 바뀔 때 깜빡이지 않아요. */}
          {index === 0 && BEAR_MOODS.map((name) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              key={name}
              src={`/game/bear/mood-${name}.webp`}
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
