'use client';

import { useEffect, useMemo, useRef, useState, type RefObject } from 'react';
import { MotionConfig, motion, type PanInfo } from 'framer-motion';
import BearFigure from '@/components/BearFigure';
import Navbar from '@/components/Navbar';
import RabbitFigure from '@/components/RabbitFigure';
import SceneFriend from '@/components/SceneFriend';
import {
  READING_WORLDS,
  SHOP_BOOK_STAR_BUDGET,
  getCurrentReadingWorld,
  getNextReadingWorld,
  getReadingWorld,
} from '@/lib/bookEconomy';
import {
  GAME_ITEMS,
  GameItem,
  SHOP_ITEM_COUNT,
  getDecorItems,
  getDecorTab,
  getGameItem,
  getItemRequiredBooks,
  getItemWorld,
  type DecorTab,
} from '@/lib/gameCatalog';
import { getRabbitIconPath } from '@/lib/rabbitWardrobe';
import { SCENE_SPOTS, type SceneSpot } from '@/lib/sceneSpots';
import {
  ITEM_REACTIONS,
  MOTIONS,
  getBearTap,
  getRabbitTap,
  type BearMood,
  type RabbitMood,
  type ReactionMotion,
} from '@/lib/worldReactions';
import { useBookStore } from '@/store/useBookStore';
import {
  DEFAULT_ITEM_TRANSFORM,
  MAX_ITEM_SCALE,
  MIN_ITEM_SCALE,
  useGameStore,
} from '@/store/useGameStore';
import type { ItemTransform, PurchaseResult } from '@/store/useGameStore';

type ItemFilter = 'owned' | 'shop';

const DECOR_TABS: { id: DecorTab; emoji: string; label: string }[] = [
  { id: 'bear', emoji: '🐻', label: '곰 꾸미기' },
  { id: 'rabbit', emoji: '🐰', label: '토끼 꾸미기' },
  { id: 'room', emoji: '🏠', label: '방 꾸미기' },
];

const BEAR_SLOTS = [
  ['all', '전체'],
  ['outfit', '옷'],
  ['hat', '모자'],
  ['face', '얼굴'],
  ['back', '가방·소품'],
] as const;

/** 받침에 맞춰 '을/를', '으로/로'를 붙여요. 아이가 읽는 문장이라 '을(를)'보다 자연스럽게 보여줘요. */
function withObjectParticle(word: string) {
  const code = word.charCodeAt(word.length - 1) - 0xac00;
  if (code < 0 || code > 11171) return `${word}을(를)`;
  return `${word}${code % 28 === 0 ? '를' : '을'}`;
}

function withDirectionParticle(word: string) {
  const code = word.charCodeAt(word.length - 1) - 0xac00;
  if (code < 0 || code > 11171) return `${word}(으)로`;
  const jong = code % 28;
  return `${word}${jong === 0 || jong === 8 ? '로' : '으로'}`;
}

/** 지금 장면에서 일어나는 반응이에요. who는 'bear', 'rabbit' 또는 아이템 id입니다. */
interface SceneReaction {
  id: number;
  who: string;
  motion: ReactionMotion;
  say: string;
  fx: string;
  bearMood?: BearMood;
  rabbitMood?: RabbitMood;
  carrot?: boolean;
}

const REACTION_MS = 2800;

interface SceneSize {
  width: number;
  height: number;
}

interface AdjustableSpriteProps {
  itemId: string;
  spot: SceneSpot;
  editMode: boolean;
  selected: boolean;
  sceneRef: RefObject<HTMLElement | null>;
  sceneSize: SceneSize;
  transform: ItemTransform;
  reaction: SceneReaction | null;
  lit: boolean;
  onReact: (itemId: string) => void;
  onSelect: (itemId: string) => void;
  onTransformChange: (itemId: string, transform: ItemTransform) => void;
}

function AdjustableSprite({
  itemId,
  spot,
  editMode,
  selected,
  sceneRef,
  sceneSize,
  transform,
  reaction,
  lit,
  onReact,
  onSelect,
  onTransformChange,
}: AdjustableSpriteProps) {
  const item = getGameItem(itemId);
  const label = item?.name ?? '꾸미기 아이템';

  const handleDragEnd = (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
    if (sceneSize.width <= 1 || sceneSize.height <= 1) return;
    onTransformChange(itemId, {
      x: transform.x + info.offset.x / sceneSize.width,
      y: transform.y + info.offset.y / sceneSize.height,
      scale: transform.scale,
    });
  };

  return (
    <motion.button
      type="button"
      data-layout-item={itemId}
      aria-label={editMode ? `${label} 위치 조정` : `${label} 눌러 보기`}
      aria-pressed={editMode ? selected : undefined}
      drag={editMode}
      dragConstraints={sceneRef}
      dragElastic={0}
      dragMomentum={false}
      onClick={() => (editMode ? onSelect(itemId) : onReact(itemId))}
      onDragStart={() => onSelect(itemId)}
      onDragEnd={handleDragEnd}
      className={`game-editable-item game-room-item game-room-shadow-${spot.shadow} ${selected ? 'game-editable-selected' : ''}`}
      style={{
        x: transform.x * sceneSize.width,
        y: transform.y * sceneSize.height,
        scale: transform.scale,
        left: `${spot.left}%`,
        top: `${spot.top}%`,
        width: `${spot.width}%`,
        zIndex: spot.depth,
      }}
    >
      <motion.span
        key={reaction?.id ?? 0}
        animate={reaction ? MOTIONS[reaction.motion] : undefined}
        className={`game-item-motion ${lit ? 'game-item-lit' : ''} ${reaction?.motion === 'glow' ? 'game-item-glow' : ''} ${reaction?.motion === 'swing' ? 'game-item-hanging' : ''}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={spot.src} alt={label} draggable={false} className="game-room-image" />
      </motion.span>
    </motion.button>
  );
}

function itemStatusLabel(item: GameItem, readCount: number) {
  const requiredBooks = getItemRequiredBooks(item);
  if (readCount < requiredBooks) return `🔒 ${requiredBooks}권에 열림`;
  if (item.source === 'discovery') return '🎁 행운 발견';
  if (item.source === 'legendary') return `🏆 ${item.unlockAt}권 세계 완성`;
  if (item.source === 'milestone') return `📚 ${item.unlockAt}권 독서 보상`;
  if (item.currency === 'hearts') return `♥ ${item.price}`;
  if (item.currency === 'bookStars') return `★ ${item.price}`;
  return '기본 아이템';
}

function purchaseFailureMessage(
  result: PurchaseResult,
  item: GameItem,
  bookStarsPerBook: number
) {
  if (result === 'locked') {
    return `🔒 ${getItemRequiredBooks(item)}권을 읽으면 살 수 있어요.`;
  }
  if (result === 'needs-rabbit') return '🐰 먼저 토끼 친구를 만나주세요.';
  if (result === 'insufficient-hearts') return '♥ 하트가 부족해요.';
  if (result === 'insufficient-book-stars') {
    return `★ 책별이 부족해요. 책 한 권마다 ${bookStarsPerBook}책별을 얻어요.`;
  }
  return '지금은 얻을 수 없는 아이템이에요.';
}

export default function WorldPage() {
  const books = useBookStore((state) => state.books);
  const readCount = books.filter((book) => book.status === 'read').length;
  const currentWorld = getCurrentReadingWorld(readCount);
  const nextWorld = getNextReadingWorld(readCount);

  const [view, setView] = useState<DecorTab>('bear');
  const [bearSlot, setBearSlot] = useState<(typeof BEAR_SLOTS)[number][0]>('all');
  const [filter, setFilter] = useState<ItemFilter>('owned');
  const [selectedWorldId, setSelectedWorldId] = useState<string | null>(null);
  const [message, setMessage] = useState('책을 읽으면 책별을 얻어요!');
  const [layoutEditMode, setLayoutEditMode] = useState(false);
  const [selectedLayoutItemId, setSelectedLayoutItemId] = useState<string | null>(null);
  const [sceneSize, setSceneSize] = useState<SceneSize>({ width: 1, height: 1 });
  const sceneRef = useRef<HTMLElement>(null);
  const [reaction, setReaction] = useState<SceneReaction | null>(null);
  const [litItemIds, setLitItemIds] = useState<string[]>([]);
  const [blinking, setBlinking] = useState(false);
  const reactionCount = useRef(0);

  const bookStars = useGameStore((state) => state.bookStars);
  const bookStarDebt = useGameStore((state) => state.bookStarDebt);
  const hearts = useGameStore((state) => state.hearts);
  const bookStarsPerBook = useGameStore((state) => state.rewardSettings.bookStarsPerBook);
  const rabbitAdopted = useGameStore((state) => state.rabbitAdopted);
  const ownedItemIds = useGameStore((state) => state.ownedItemIds);
  const equippedBearItems = useGameStore((state) => state.equippedBearItems);
  const equippedRabbitItems = useGameStore((state) => state.equippedRabbitItems);
  const itemTransforms = useGameStore((state) => state.itemTransforms);
  const unseenItemIds = useGameStore((state) => state.unseenItemIds);
  const markItemsSeen = useGameStore((state) => state.markItemsSeen);
  const purchaseItem = useGameStore((state) => state.purchaseItem);
  const toggleEquippedItem = useGameStore((state) => state.toggleEquippedItem);
  const setItemTransform = useGameStore((state) => state.setItemTransform);

  useEffect(() => {
    setMessage(`책 한 권을 읽으면 ${bookStarsPerBook}책별을 얻어요!`);
  }, [bookStarsPerBook]);

  useEffect(() => {
    if (!reaction) return;
    const timer = setTimeout(() => setReaction(null), REACTION_MS);
    return () => clearTimeout(timer);
  }, [reaction]);

  // 가만히 있을 때도 가끔 눈을 깜빡여요.
  useEffect(() => {
    let closeTimer: ReturnType<typeof setTimeout>;
    const timer = setInterval(() => {
      setBlinking(true);
      closeTimer = setTimeout(() => setBlinking(false), 170);
    }, 4200);
    return () => {
      clearInterval(timer);
      clearTimeout(closeTimer);
    };
  }, []);

  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene) return;

    const updateSceneSize = () => {
      const bounds = scene.getBoundingClientRect();
      setSceneSize({ width: bounds.width, height: bounds.height });
    };

    updateSceneSize();
    const observer = new ResizeObserver(updateSceneSize);
    observer.observe(scene);
    return () => observer.disconnect();
  }, []);

  const selectedWorld = getReadingWorld(selectedWorldId ?? currentWorld.id) ?? currentWorld;
  const selectedLayoutItem = selectedLayoutItemId
    ? getGameItem(selectedLayoutItemId)
    : undefined;
  // 지금 읽음 상태인 책만 셉니다. (지웠거나 도장을 취소한 책은 빼요.)
  const proseCount = books.filter((book) => book.status === 'read' && book.isProse).length;
  const englishCount = books.filter((book) => book.status === 'read' && book.isEnglish).length;

  const unseenItems = unseenItemIds
    .map((itemId) => getGameItem(itemId))
    .filter((item): item is GameItem => Boolean(item));

  const visibleItems = useMemo(() => {
    const tabItems = getDecorItems(view, selectedWorld.id).filter(
      (item) => view !== 'bear' || bearSlot === 'all' || item.slot === bearSlot
    );
    if (filter === 'owned') return tabItems.filter((item) => ownedItemIds.includes(item.id));
    return tabItems
      .filter((item) => item.source !== 'starter' && !ownedItemIds.includes(item.id))
      // 먼저 얻을 수 있는 것부터 보여요.
      .sort((a, b) => getItemRequiredBooks(a) - getItemRequiredBooks(b));
  }, [bearSlot, filter, ownedItemIds, selectedWorld.id, view]);

  const tabItems = getDecorItems(view, selectedWorld.id);
  const tabOwnedCount = tabItems.filter((item) => ownedItemIds.includes(item.id)).length;

  // 곰돌이가 입은 것은 어느 세계에서든 보이고,
  // 방·마당 장식은 그 아이템이 속한 세계에서만 보여요.
  const equippedItems = GAME_ITEMS.filter(
    (item) => equippedBearItems.includes(item.id) && ownedItemIds.includes(item.id)
  );
  const wornRabbitItems = GAME_ITEMS.filter(
    (item) => equippedRabbitItems.includes(item.id) && ownedItemIds.includes(item.id)
  );
  const wornItems = equippedItems.filter((item) => item.area === 'character');
  const sceneWorldItems = equippedItems.filter(
    (item) => (item.area === 'room' || item.area === 'yard') && item.worldId === selectedWorld.id
  );
  const getSavedTransform = (itemId: string) =>
    itemTransforms[itemId] ?? DEFAULT_ITEM_TRANSFORM;

  const react = (next: Omit<SceneReaction, 'id'>) => {
    reactionCount.current += 1;
    setReaction({ ...next, id: reactionCount.current });
  };
  const tapBear = () => {
    const { say, mood, fx } = getBearTap(reactionCount.current);
    react({ who: 'bear', motion: 'hop', say, fx, bearMood: mood });
  };
  const strokeBear = () =>
    react({ who: 'bear', motion: 'squash', say: '쓰담쓰담, 기분 좋아~', fx: '💗', bearMood: 'love' });
  const tapRabbit = () => {
    const { say, mood, fx } = getRabbitTap(reactionCount.current);
    react({ who: 'rabbit', motion: 'hop', say, fx, rabbitMood: mood });
  };
  const strokeRabbit = () =>
    react({ who: 'rabbit', motion: 'squash', say: '귀 쓰다듬어 주는 거 좋아!', fx: '💗', rabbitMood: 'blink' });
  const feedRabbit = () =>
    react({ who: 'rabbit', motion: 'squash', say: '냠냠! 당근 최고!', fx: '🧡', rabbitMood: 'munch', bearMood: 'happy', carrot: true });
  const reactItem = (itemId: string) => {
    const item = getGameItem(itemId);
    const itemReaction = ITEM_REACTIONS[itemId];
    if (!item || !itemReaction) return;
    if (itemReaction.motion === 'light') {
      const turnOn = !litItemIds.includes(itemId);
      setLitItemIds((ids) => (turnOn ? [...ids, itemId] : ids.filter((id) => id !== itemId)));
      react({
        who: itemId,
        motion: 'light',
        say: turnOn ? '반짝! 환하게 켜졌어요.' : '쉿, 불을 껐어요.',
        fx: turnOn ? itemReaction.fx : '',
      });
      return;
    }
    // 동물 친구가 인사하면 곰돌이도 함께 웃어요.
    react({ who: itemId, ...itemReaction, bearMood: itemReaction.motion === 'friend' ? 'happy' : undefined });
  };
  const sceneBearMood = reaction?.bearMood ?? (blinking ? 'blink' : undefined);
  const sceneRabbitMood = reaction?.rabbitMood ?? (blinking ? 'blink' : undefined);

  /** 말풍선과 떠오르는 그림이 나올 자리(장면 안의 %)입니다. */
  const getReactionAnchor = (who: string) => {
    if (who === 'rabbit') return { x: 76, top: 48 };
    if (who === 'bear') {
      if (view === 'bear') return { x: 50, top: 22 };
      return view === 'rabbit' ? { x: 32, top: 38 } : { x: 57, top: 38 };
    }
    const spot = SCENE_SPOTS[who];
    if (!spot) return { x: 50, top: 40 };
    const transform = getSavedTransform(who);
    return {
      x: spot.left + spot.width / 2 + transform.x * 100,
      top: spot.top + transform.y * 100,
    };
  };
  const reactionAnchor = reaction ? getReactionAnchor(reaction.who) : null;

  const handleViewChange = (nextView: DecorTab) => {
    setReaction(null);
    setView(nextView);
    setLayoutEditMode(false);
    setSelectedLayoutItemId(null);
  };

  const handleLayoutEditToggle = () => {
    const nextEditing = !layoutEditMode;
    setLayoutEditMode(nextEditing);
    if (!nextEditing) setSelectedLayoutItemId(null);
    setMessage(nextEditing
      ? '배치할 아이템을 누르고 끌어보세요. 위치와 크기는 자동 저장돼요.'
      : '아이템 배치를 저장했어요.');
  };

  const adjustSelectedItemScale = (amount: number) => {
    if (!selectedLayoutItemId) return;
    const transform = getSavedTransform(selectedLayoutItemId);
    const scale = Math.min(MAX_ITEM_SCALE, Math.max(MIN_ITEM_SCALE, transform.scale + amount));
    setItemTransform(selectedLayoutItemId, { ...transform, scale });
  };

  const resetSelectedItemTransform = () => {
    if (!selectedLayoutItemId) return;
    setItemTransform(selectedLayoutItemId, { ...DEFAULT_ITEM_TRANSFORM });
    setMessage(`${selectedLayoutItem?.name ?? '아이템'} 위치를 처음 상태로 돌렸어요.`);
  };

  const handleWorld = (worldId: string) => {
    const world = getReadingWorld(worldId);
    if (!world) return;
    if (readCount < world.unlockAt) {
      setMessage(`🔒 ${world.name}은 ${world.unlockAt}권을 읽으면 열려요.`);
      return;
    }
    setSelectedWorldId(world.id);
    setView('room');
    setLayoutEditMode(false);
    setSelectedLayoutItemId(null);
    setMessage(`${world.emoji} ${world.name} 방을 보고 있어요.`);
  };

  const handleItem = (item: GameItem) => {
    const owned = ownedItemIds.includes(item.id);

    if (!owned) {
      if (item.source === 'milestone' || item.source === 'legendary') {
        setMessage(`📚 ${item.unlockAt}권을 완독하면 자동으로 열려요.`);
        return;
      }
      if (item.source === 'discovery') {
        setMessage('🎁 책을 읽는 동안 보물상자에서 행운으로 발견할 수 있어요.');
        return;
      }

      const result = purchaseItem(item.id, readCount);
      if (result === 'purchased' || result === 'owned') {
        // 산 아이템은 바로 착용되므로 보유 목록으로 넘어가서 '사용 중'을 보여줘요.
        setFilter('owned');
        setMessage(item.id === 'rabbit-pet'
          ? '🐰 토끼 친구가 가족이 되었어요!'
          : `🎁 ${withObjectParticle(item.name)} 사서 바로 사용했어요!`);
      } else {
        setMessage(purchaseFailureMessage(result, item, bookStarsPerBook));
      }
      return;
    }

    if (item.id === 'rabbit-pet') {
      setMessage('🐰 토끼 친구는 곰 옆에서 함께 지내요.');
      return;
    }

    const isEquipped = item.area === 'rabbit'
      ? equippedRabbitItems.includes(item.id)
      : equippedBearItems.includes(item.id);
    if (item.id === 'outfit-basic' && isEquipped) {
      setMessage('🐻 기본 곰돌이를 입고 있어요. 다른 옷을 누르면 갈아입어요.');
      return;
    }

    toggleEquippedItem(item.id);
    if (selectedLayoutItemId === item.id) setSelectedLayoutItemId(null);
    if (item.area === 'character' && item.slot === 'outfit') {
      setMessage(isEquipped
        ? '🐻 기본 곰돌이로 갈아입었어요.'
        : `${withDirectionParticle(item.name)} 갈아입었어요!`);
      return;
    }
    setMessage(isEquipped ? `${withObjectParticle(item.name)} 벗었어요.` : `${withObjectParticle(item.name)} 사용했어요!`);
  };

  const renderWorldItem = (item: GameItem) => {
    const spot = SCENE_SPOTS[item.id];
    return spot && (
      <AdjustableSprite
        key={item.id}
        itemId={item.id}
        spot={spot}
        editMode={layoutEditMode}
        selected={selectedLayoutItemId === item.id}
        sceneRef={sceneRef}
        sceneSize={sceneSize}
        transform={getSavedTransform(item.id)}
        reaction={reaction?.who === item.id ? reaction : null}
        lit={litItemIds.includes(item.id)}
        onReact={reactItem}
        onSelect={setSelectedLayoutItemId}
        onTransformChange={setItemTransform}
      />
    );
  };

  return (
    <div className="min-h-screen pb-28">
      <header className="bg-gradient-to-br from-indigo-400 via-purple-300 to-pink-300 px-4 pb-5 pt-10 text-white">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-bold text-purple-100">나만의 1,000권 독서 세계</p>
            <h1 className="font-pen text-4xl drop-shadow">책별 마을</h1>
          </div>
          <div className="flex gap-2 text-xs font-black">
            <div className="rounded-2xl bg-white/25 px-3 py-2 backdrop-blur-sm">★ {bookStars}</div>
            <div className="rounded-2xl bg-pink-500/30 px-3 py-2 backdrop-blur-sm">♥ {hearts}</div>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-2 text-[11px] font-bold text-purple-800">
          <span className="rounded-full bg-white/70 px-2.5 py-1">📚 완독 {readCount}권</span>
          <span className="rounded-full bg-amber-50/90 px-2.5 py-1">📖 줄글 {proseCount}권</span>
          <span className="rounded-full bg-sky-50/90 px-2.5 py-1">🔤 영어 {englishCount}권</span>
        </div>
        {bookStarDebt > 0 && (
          <p className="mt-2 rounded-xl bg-white/20 px-3 py-2 text-[10px] font-bold">
            지운 책이나 취소한 도장 때문에 {bookStarDebt}책별을 갚아야 해요. 다음에 책을 읽으면 먼저 갚아져요.
          </p>
        )}
      </header>

      <main className="space-y-4 px-3 py-4">
        <nav aria-label="꾸미기 종류" className="grid grid-cols-3 gap-1.5 rounded-3xl bg-white/80 p-1.5 shadow-sm">
          {DECOR_TABS.map((tab) => {
            const selected = view === tab.id;
            const hasNew = unseenItems.some((item) => getDecorTab(item) === tab.id);
            return (
              <button
                key={tab.id}
                type="button"
                aria-pressed={selected}
                onClick={() => handleViewChange(tab.id)}
                className={`relative rounded-2xl px-1 py-2.5 text-center transition-colors ${
                  selected ? 'bg-purple-600 text-white shadow-md' : 'text-gray-500 hover:bg-purple-50'
                }`}
              >
                <span aria-hidden className="block text-2xl leading-none">{tab.emoji}</span>
                <strong className="mt-1 block text-xs">{tab.label}</strong>
                {hasNew && (
                  <span className="absolute right-1.5 top-1.5 rounded-full bg-amber-400 px-1.5 py-0.5 text-[9px] font-black text-white">NEW</span>
                )}
              </button>
            );
          })}
        </nav>

        {view === 'room' && (
          <>
        <section className="rounded-3xl border border-amber-100 bg-white/80 p-3 shadow-sm">
          <div className="flex items-center justify-between gap-3">
            <div>
              <p className="text-[10px] font-bold text-amber-500">{currentWorld.emoji} 현재 세계</p>
              <h2 className="text-sm font-black text-gray-700">{currentWorld.name}</h2>
            </div>
            <p className="text-right text-[10px] font-bold text-gray-400">
              1권 = {bookStarsPerBook}책별<br />
              상점 {SHOP_ITEM_COUNT}개 = {SHOP_BOOK_STAR_BUDGET.toLocaleString()}책별
            </p>
          </div>
          {nextWorld ? (
            <p className="mt-2 text-[10px] text-purple-500">
              다음 {nextWorld.emoji} {nextWorld.name}까지 {nextWorld.unlockAt - readCount}권
            </p>
          ) : (
            <p className="mt-2 text-[10px] font-bold text-amber-500">🏆 1,000권 모든 세계가 열렸어요!</p>
          )}
        </section>

        <section aria-label="배경 선택" className="-mx-3 overflow-x-auto px-3 pb-1">
          <div className="flex w-max gap-2">
            {READING_WORLDS.map((world) => {
              const unlocked = readCount >= world.unlockAt;
              const selected = world.id === selectedWorld.id;
              return (
                <button
                  key={world.id}
                  type="button"
                  aria-pressed={selected}
                  aria-disabled={!unlocked}
                  onClick={() => handleWorld(world.id)}
                  className={`w-24 rounded-2xl border px-2 py-2 text-left transition-colors ${
                    selected
                      ? 'border-purple-300 bg-purple-100 text-purple-700'
                      : unlocked
                        ? 'border-white bg-white/80 text-gray-600'
                        : 'border-gray-100 bg-gray-100/80 text-gray-400'
                  }`}
                >
                  <span className={`block text-xl ${unlocked ? '' : 'grayscale'}`}>{unlocked ? world.emoji : '🔒'}</span>
                  <strong className="mt-1 block text-[10px] leading-tight">{world.name}</strong>
                  <span className="mt-1 block text-[9px]">{world.startBook}~{world.endBook}권</span>
                </button>
              );
            })}
          </div>
        </section>
          </>
        )}

        {/* 기기에서 "동작 줄이기"를 켜면 움직임을 줄여요. */}
        <MotionConfig reducedMotion="user">
        <section
          ref={sceneRef}
          aria-label={view === 'rabbit' ? '곰돌이와 토끼 친구' : view === 'bear' ? '곰돌이 옷 입히기' : `${selectedWorld.name} 배경`}
          data-world={view === 'rabbit' ? 'rabbit-friend' : selectedWorld.id}
          className={`game-world-scene ${layoutEditMode ? 'game-world-editing' : ''}`}
        >
          <div className="game-world-landmark" aria-hidden>
            <span>{view === 'rabbit' ? '🐰' : view === 'bear' ? '🐻' : selectedWorld.emoji}</span>
            <small>{view === 'rabbit' ? '토끼 친구' : view === 'bear' ? '곰돌이' : selectedWorld.name}</small>
          </div>

          {view === 'room' && sceneWorldItems.map(renderWorldItem)}

          <motion.div
            // 배치 편집 중에는 곰돌이를 멈춰서 가구를 편하게 옮길 수 있게 해요.
            animate={layoutEditMode ? { y: 0 } : { y: [0, -4, 0] }}
            transition={layoutEditMode ? { duration: 0.2 } : { duration: 3, repeat: Infinity, ease: 'easeInOut' }}
            className={`game-bear-wrap ${view === 'rabbit' ? 'game-bear-with-rabbit' : view === 'bear' ? 'game-bear-closeup' : ''}`}
          >
            <SceneFriend
              name="곰돌이"
              hitClassName="game-bear-hit"
              motionName={reaction?.who === 'bear' ? reaction.motion : reaction?.bearMood ? 'hop' : undefined}
              reactionKey={reaction?.bearMood ? reaction.id : 0}
              disabled={layoutEditMode}
              onTap={tapBear}
              onStroke={strokeBear}
            >
              <BearFigure items={wornItems} mood={sceneBearMood} />
            </SceneFriend>
          </motion.div>

          {view === 'rabbit' && (
            <motion.div
              animate={rabbitAdopted ? { y: [0, -3, 0] } : undefined}
              transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
              className="game-rabbit-wrap game-rabbit-focus"
            >
              <SceneFriend
                name="토끼"
                hitClassName="game-rabbit-hit"
                motionName={reaction?.who === 'rabbit' ? reaction.motion : undefined}
                reactionKey={reaction?.who === 'rabbit' ? reaction.id : 0}
                disabled={!rabbitAdopted}
                onTap={tapRabbit}
                onStroke={strokeRabbit}
              >
                <RabbitFigure items={wornRabbitItems} locked={!rabbitAdopted} mood={sceneRabbitMood} />
              </SceneFriend>
              {!rabbitAdopted && (
                <div className="game-rabbit-locked"><strong>{readCount < 100 ? '🔒 100권' : '♥ 5'}</strong></div>
              )}
            </motion.div>
          )}

          {reaction && reactionAnchor && (
            <div key={reaction.id} className="game-reaction">
              {reaction.carrot && (
                <motion.div
                  aria-hidden
                  initial={{ left: '40%', top: '96%', rotate: -40, scale: 1 }}
                  animate={{ left: '71%', top: '66%', rotate: 0, scale: [1, 1, 0.2], opacity: [1, 1, 0] }}
                  transition={{ duration: 0.8 }}
                  className="game-reaction-carrot"
                >
                  🥕
                </motion.div>
              )}
              {reaction.fx && [-13, -5, 4, 12].map((offset, index) => (
                <motion.span
                  key={offset}
                  aria-hidden
                  initial={{ opacity: 0, y: 0, scale: 0.6 }}
                  animate={{ opacity: [0, 1, 0], y: -58 - index * 9, scale: 1 }}
                  transition={{ duration: 1.5, delay: 0.1 + index * 0.12 }}
                  className="game-reaction-fx"
                  style={{ left: `${reactionAnchor.x + offset}%`, top: `${reactionAnchor.top + 8}%` }}
                >
                  {reaction.fx}
                </motion.span>
              ))}
              <motion.p
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ duration: 0.18 }}
                className="game-reaction-bubble"
                // 장면 밖으로 나가지 않게, 위쪽 장식은 말풍선을 맨 위에 붙여요.
                style={{
                  left: `${Math.min(Math.max(reactionAnchor.x - 32, 2), 34)}%`,
                  bottom: `${100 - Math.max(reactionAnchor.top - 2, 17)}%`,
                }}
              >
                <span>{reaction.say}</span>
              </motion.p>
            </div>
          )}
        </section>
        </MotionConfig>

        <p className="sr-only" role="status">{reaction?.say}</p>

        {!layoutEditMode && (
          <section aria-label="함께 놀기" className="flex flex-wrap items-center justify-center gap-2">
            {view === 'room' ? (
              <p className="rounded-full bg-white/80 px-4 py-2 text-[11px] font-bold text-purple-500">👆 장식과 동물 친구를 눌러 보세요!</p>
            ) : (
              <>
                {view === 'rabbit' && rabbitAdopted && (
                  <>
                    <button type="button" onClick={feedRabbit} className="game-play-button">🥕 당근 주기</button>
                    <button type="button" onClick={strokeRabbit} className="game-play-button">🤚 토끼 쓰다듬기</button>
                  </>
                )}
                {view === 'bear' && (
                  <button type="button" onClick={tapBear} className="game-play-button">👋 인사하기</button>
                )}
                <button type="button" onClick={strokeBear} className="game-play-button">🤚 곰돌이 쓰다듬기</button>
              </>
            )}
          </section>
        )}

        {/* 옮길 수 있는 것은 방 장식뿐이라 방 탭에서만 배치 편집을 보여 줘요. */}
        {view === 'room' && (
        <section className={`game-layout-editor ${layoutEditMode ? 'game-layout-editor-active' : ''}`}>
          <div className="flex items-center justify-between gap-3">
            <div>
              <strong className="text-xs text-purple-700">아이템 위치 조정</strong>
              <p className="mt-0.5 text-[10px] text-purple-400">
                {layoutEditMode ? '아이템을 선택하고 끌어서 배치해요.' : '배치 편집을 켜면 위치와 크기를 바꿀 수 있어요.'}
              </p>
            </div>
            <button
              type="button"
              onClick={handleLayoutEditToggle}
              className="whitespace-nowrap rounded-xl bg-purple-600 px-3 py-2 text-[11px] font-black text-white shadow-sm"
            >
              {layoutEditMode ? '편집 완료' : '배치 편집'}
            </button>
          </div>

          {layoutEditMode && (
            <div className="mt-2 flex min-h-10 items-center justify-between gap-2 rounded-xl bg-white/85 px-2 py-1.5">
              {selectedLayoutItem ? (
                <>
                  <span className="min-w-0 flex-1 truncate text-[11px] font-bold text-gray-600">
                    {selectedLayoutItem.name} · {Math.round(getSavedTransform(selectedLayoutItem.id).scale * 100)}%
                  </span>
                  <button
                    type="button"
                    aria-label="아이템 작게"
                    onClick={() => adjustSelectedItemScale(-0.1)}
                    disabled={getSavedTransform(selectedLayoutItem.id).scale <= MIN_ITEM_SCALE}
                    className="game-layout-control"
                  >
                    −
                  </button>
                  <button
                    type="button"
                    aria-label="아이템 크게"
                    onClick={() => adjustSelectedItemScale(0.1)}
                    disabled={getSavedTransform(selectedLayoutItem.id).scale >= MAX_ITEM_SCALE}
                    className="game-layout-control"
                  >
                    +
                  </button>
                  <button
                    type="button"
                    onClick={resetSelectedItemTransform}
                    className="rounded-lg bg-purple-50 px-2 py-1.5 text-[10px] font-black text-purple-600"
                  >
                    원래 위치
                  </button>
                </>
              ) : (
                <p className="w-full text-center text-[10px] font-bold text-purple-400">
                  장면에 놓인 아이템을 먼저 선택해주세요.
                </p>
              )}
            </div>
          )}
        </section>
        )}

        {unseenItems.length > 0 && (
          <section
            aria-label="새로 받은 아이템"
            className="rounded-2xl border border-amber-200 bg-amber-50 px-3 py-2.5 shadow-sm"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <strong className="block text-xs text-amber-700">🎁 책을 읽어서 새 아이템을 받았어요!</strong>
                <p className="mt-1 text-[11px] font-bold text-amber-600">
                  {unseenItems
                    .map((item) => `${getItemWorld(item).emoji} ${item.name}`)
                    .join(' · ')}
                </p>
                <p className="mt-1 text-[10px] text-amber-500">위쪽에 NEW가 붙은 탭의 &apos;보유&apos;에서 눌러서 꾸며 보세요.</p>
              </div>
              <button
                type="button"
                onClick={markItemsSeen}
                className="whitespace-nowrap rounded-xl bg-amber-400 px-2.5 py-1.5 text-[10px] font-black text-white"
              >
                확인했어요
              </button>
            </div>
          </section>
        )}

        <p role="status" className="rounded-2xl bg-white/80 px-3 py-2 text-center text-xs font-bold text-purple-600 shadow-sm">
          {message}
        </p>

        <section className="glass-card rounded-3xl border border-purple-100 p-3">
          <div className="mb-3 flex items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-black text-gray-700">
                {view === 'rabbit' ? '토끼 친구 장식' : view === 'bear' ? '곰돌이 옷장' : `${selectedWorld.name} 장식`}
                <span className="ml-1.5 text-[11px] text-purple-400">{tabOwnedCount}/{tabItems.length}</span>
              </h2>
              <p className="text-[10px] text-gray-400">
                {view === 'rabbit'
                  ? '토끼에게 어울리는 장식만 모았어요.'
                  : view === 'bear'
                    ? '모든 세계의 옷과 소품을 한곳에 모았어요.'
                    : '이 방에 놓을 수 있는 장식만 보여요.'}
              </p>
            </div>
            <div className="flex rounded-xl bg-gray-100 p-1 text-[10px] font-bold">
              {([
                ['owned', '보유'],
                ['shop', '상점·보상'],
              ] as const).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  onClick={() => setFilter(value)}
                  className={`rounded-lg px-2.5 py-1.5 ${filter === value ? 'bg-white text-purple-600 shadow-sm' : 'text-gray-400'}`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {view === 'bear' && (
            <div role="group" aria-label="옷장 칸" className="mb-3 flex flex-wrap gap-1.5">
              {BEAR_SLOTS.map(([slot, label]) => (
                <button
                  key={slot}
                  type="button"
                  aria-pressed={bearSlot === slot}
                  onClick={() => setBearSlot(slot)}
                  className={`whitespace-nowrap rounded-full px-3 py-1.5 text-[11px] font-bold ${
                    bearSlot === slot ? 'bg-purple-600 text-white' : 'bg-purple-50 text-purple-500'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          )}

          {visibleItems.length === 0 ? (
            <div className="rounded-2xl bg-purple-50 py-8 text-center text-xs text-purple-400">
              {filter === 'owned' ? '아직 가진 것이 없어요. 상점·보상을 구경해 보세요!' : '여기 있는 것은 모두 모았어요!'}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              {visibleItems.map((item) => {
                const owned = ownedItemIds.includes(item.id);
                const equipped = item.area === 'rabbit'
                  ? equippedRabbitItems.includes(item.id)
                  : equippedBearItems.includes(item.id);
                const itemWorld = getItemWorld(item);
                const itemLocked = !owned && readCount < getItemRequiredBooks(item);
                return (
                  <motion.button
                    key={item.id}
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    onClick={() => handleItem(item)}
                    className={`relative flex min-h-24 items-center gap-2 overflow-hidden rounded-2xl border p-2 text-left transition-colors ${
                      equipped
                        ? 'border-purple-300 bg-purple-50'
                        : 'border-gray-100 bg-white/80 hover:bg-pink-50'
                    }`}
                  >
                    {itemLocked && <span className="absolute right-2 top-2 text-xs">🔒</span>}
                    {owned && unseenItemIds.includes(item.id) && (
                      <span className="absolute right-2 top-2 rounded-full bg-amber-400 px-1.5 py-0.5 text-[9px] font-black text-white">NEW</span>
                    )}
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={item.area === 'rabbit' ? getRabbitIconPath(item.id) : `/game/icon/${item.id}.webp`}
                      alt=""
                      loading="lazy"
                      className="game-item-icon"
                    />
                    <span className="min-w-0 flex-1">
                      <strong className="block text-xs text-gray-700">{item.name}</strong>
                      <span className="mt-0.5 block text-[9px] text-gray-400">{itemWorld.emoji} {itemWorld.name}</span>
                      <span className="mt-1 block text-[10px] font-bold text-purple-500">
                        {equipped ? '✓ 사용 중' : owned ? '사용하기' : itemStatusLabel(item, readCount)}
                      </span>
                    </span>
                  </motion.button>
                );
              })}
            </div>
          )}
        </section>
      </main>

      <Navbar />
    </div>
  );
}
