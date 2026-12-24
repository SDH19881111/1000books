import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import {
  BOOK_STAR_MILESTONES,
  BOOK_STARS_PER_BOOK,
  getCurrentReadingWorld,
} from '@/lib/bookEconomy';
import {
  DEFAULT_REWARD_SETTINGS,
  RewardSettings,
  getConfiguredMilestoneBookStars,
  normalizeRewardSettings,
} from '@/lib/rewardSettings';
import {
  GAME_ITEMS,
  STARTER_ITEM_IDS,
  getGameItem,
  getItemRequiredBooks,
} from '@/lib/gameCatalog';

import {
  type ComboClaim,
  getNewComboClaims,
  getReadingDays,
  normalizeComboClaims,
  toDayKey,
} from '@/lib/readingStreak';

export const GAME_STORAGE_KEY = '1000books-game-storage';
export const GAME_STORAGE_VERSION = 9;

export interface RewardableBook {
  id: string;
  /** 같은 책을 지웠다가 다시 넣었는지 알아보는 열쇠(제목·지은이). */
  bookKey?: string;
  isProse: boolean;
  isEnglish: boolean;
  stampedAt?: string;
}

export interface BookRewardRecord {
  bookRewardedAt: string;
  bookKey?: string;
  bookStarActive: boolean;
  bookStarsGranted?: number;
  bookStarRevokedAt?: string;
  proseCreditedAt?: string;
  proseHeartsGranted?: number;
  englishCreditedAt?: string;
  englishHeartsGranted?: number;
  discoveryRolledAt?: string;
  discoveredItemId?: string;
}

export interface ItemTransform {
  x: number;
  y: number;
  scale: number;
}

export const DEFAULT_ITEM_TRANSFORM: ItemTransform = { x: 0, y: 0, scale: 1 };
export const MIN_ITEM_SCALE = 0.7;
export const MAX_ITEM_SCALE = 1.5;
const MAX_ITEM_OFFSET = 0.75;

export interface BookRewardResult {
  bookStarsGranted: number;
  bookStarsRevoked: number;
  heartsGranted: number;
  proseCredited: boolean;
  englishCredited: boolean;
}

export interface RewardLedgerState {
  bookStars: number;
  bookStarDebt: number;
  hearts: number;
  bookRewardLedger: Record<string, BookRewardRecord>;
  claimedHeartMilestones: string[];
  claimedBookStarMilestones: number[];
  claimedBookStarRewards: Record<number, number>;
}

export interface RewardLedgerUpdate {
  state: RewardLedgerState;
  result: BookRewardResult;
}

export type GameCurrency = 'bookStars' | 'hearts';

export interface CurrencyAdjustment {
  id: string;
  currency: GameCurrency;
  amount: number;
  reason: string;
  balanceAfter: number;
  createdAt: string;
}

export type CurrencyAdjustmentResult =
  | 'adjusted'
  | 'invalid-amount'
  | 'reason-required'
  | 'insufficient-balance';

export type PurchaseResult =
  | 'purchased'
  | 'owned'
  | 'locked'
  | 'not-for-sale'
  | 'needs-rabbit'
  | 'insufficient-book-stars'
  | 'insufficient-hearts';

interface GameStore extends RewardLedgerState {
  rewardSettings: RewardSettings;
  currencyAdjustments: CurrencyAdjustment[];
  rabbitAdopted: boolean;
  ownedItemIds: string[];
  equippedBearItems: string[];
  equippedRabbitItems: string[];
  itemTransforms: Record<string, ItemTransform>;
  // 독서 보상·행운 발견으로 자동으로 받았지만 아직 아이가 확인하지 않은 아이템
  unseenItemIds: string[];
  comboClaims: ComboClaim[];
  /** 콤보 보상을 주기 시작한 날. 그 전에 달성한 단계는 소급하지 않아요. */
  comboRewardsSince: string | null;

  syncReadingProgress: (books: RewardableBook[]) => void;
  updateRewardSettings: (settings: RewardSettings) => void;
  resetRewardSettings: () => void;
  adjustCurrency: (
    currency: GameCurrency,
    amount: number,
    reason: string
  ) => CurrencyAdjustmentResult;
  purchaseItem: (itemId: string, readCount: number) => PurchaseResult;
  toggleEquippedItem: (itemId: string) => void;
  setItemTransform: (itemId: string, transform: ItemTransform) => void;
  markItemsSeen: () => void;
}

const EMPTY_REWARD_RESULT: BookRewardResult = {
  bookStarsGranted: 0,
  bookStarsRevoked: 0,
  heartsGranted: 0,
  proseCredited: false,
  englishCredited: false,
};

function getCreditedCount(
  ledger: Record<string, BookRewardRecord>,
  field: 'proseCreditedAt' | 'englishCreditedAt'
) {
  return Object.values(ledger).filter((record) => Boolean(record[field])).length;
}

/** 제목·지은이로 같은 책인지 알아보는 열쇠를 만들어요. 띄어쓰기와 대소문자는 무시해요. */
export function makeBookKey(title: string, author = '') {
  const normalize = (value: string) => value.toLowerCase().replace(/\s+/g, '');
  return `${normalize(title)}|${normalize(author)}`;
}

/** 지웠다가 다시 넣은 같은 책이 이미 하트 계산에 들어갔는지 확인해요. */
function isCreditedUnderOtherId(
  ledger: Record<string, BookRewardRecord>,
  bookId: string,
  bookKey: string | undefined,
  field: 'proseCreditedAt' | 'englishCreditedAt'
) {
  if (!bookKey) return false;
  return Object.entries(ledger).some(
    ([id, record]) => id !== bookId && record.bookKey === bookKey && Boolean(record[field])
  );
}

function creditBookStars(state: RewardLedgerState, amount: number) {
  const debtPaid = Math.min(state.bookStarDebt, amount);
  return {
    bookStars: state.bookStars + amount - debtPaid,
    bookStarDebt: state.bookStarDebt - debtPaid,
  };
}

function revokeBookStars(state: RewardLedgerState, amount: number) {
  const starsRemoved = Math.min(state.bookStars, amount);
  return {
    bookStars: state.bookStars - starsRemoved,
    bookStarDebt: state.bookStarDebt + amount - starsRemoved,
  };
}

function rewardLedgerFromStore(state: GameStore): RewardLedgerState {
  return {
    bookStars: state.bookStars,
    bookStarDebt: state.bookStarDebt,
    hearts: state.hearts,
    bookRewardLedger: state.bookRewardLedger,
    claimedHeartMilestones: state.claimedHeartMilestones,
    claimedBookStarMilestones: state.claimedBookStarMilestones,
    claimedBookStarRewards: state.claimedBookStarRewards,
  };
}

export function calculateBookRewardUpdate(
  state: RewardLedgerState,
  book: RewardableBook,
  now = new Date().toISOString(),
  rewardSettings = DEFAULT_REWARD_SETTINGS
): RewardLedgerUpdate {
  const existingRecord = state.bookRewardLedger[book.id];
  const shouldGrantBookStars = !existingRecord || !existingRecord.bookStarActive;
  const bookStarsGranted = existingRecord?.bookStarsGranted ?? rewardSettings.bookStarsPerBook;
  const nextRecord: BookRewardRecord = existingRecord
    ? {
        ...existingRecord,
        bookStarActive: true,
        bookStarsGranted,
        bookStarRevokedAt: undefined,
      }
    : {
        bookRewardedAt: now,
        bookStarActive: true,
        bookStarsGranted,
      };
  if (book.bookKey) nextRecord.bookKey = book.bookKey;
  const proseAlreadyCounted = isCreditedUnderOtherId(
    state.bookRewardLedger, book.id, book.bookKey, 'proseCreditedAt'
  );
  const englishAlreadyCounted = isCreditedUnderOtherId(
    state.bookRewardLedger, book.id, book.bookKey, 'englishCreditedAt'
  );

  let heartsGranted = 0;
  let proseCredited = false;
  let englishCredited = false;
  const claimedHeartMilestones = [...state.claimedHeartMilestones];

  if (book.isProse && !nextRecord.proseCreditedAt && !proseAlreadyCounted) {
    const nextCount = getCreditedCount(state.bookRewardLedger, 'proseCreditedAt') + 1;
    nextRecord.proseCreditedAt = now;
    proseCredited = true;

    if (nextCount % rewardSettings.proseBooksPerHeart === 0) {
      const milestoneKey = `prose:${nextCount}`;
      if (!claimedHeartMilestones.includes(milestoneKey)) {
        claimedHeartMilestones.push(milestoneKey);
        nextRecord.proseHeartsGranted = rewardSettings.proseHeartsPerReward;
        heartsGranted += rewardSettings.proseHeartsPerReward;
      }
    }
  }

  if (book.isEnglish && !nextRecord.englishCreditedAt && !englishAlreadyCounted) {
    const nextCount = getCreditedCount(state.bookRewardLedger, 'englishCreditedAt') + 1;
    nextRecord.englishCreditedAt = now;
    englishCredited = true;

    if (nextCount % rewardSettings.englishBooksPerHeart === 0) {
      const milestoneKey = `english:${nextCount}`;
      if (!claimedHeartMilestones.includes(milestoneKey)) {
        claimedHeartMilestones.push(milestoneKey);
        nextRecord.englishHeartsGranted = rewardSettings.englishHeartsPerReward;
        heartsGranted += rewardSettings.englishHeartsPerReward;
      }
    }
  }

  // 예전 기록에도 책 열쇠를 채워 둬야 지웠다 다시 넣은 책을 알아볼 수 있어요.
  const needsBookKey = Boolean(book.bookKey && existingRecord?.bookKey !== book.bookKey);
  if (!shouldGrantBookStars && !proseCredited && !englishCredited && !needsBookKey) {
    return { state, result: EMPTY_REWARD_RESULT };
  }

  const wallet = shouldGrantBookStars
    ? creditBookStars(state, bookStarsGranted)
    : { bookStars: state.bookStars, bookStarDebt: state.bookStarDebt };

  return {
    state: {
      ...state,
      ...wallet,
      hearts: state.hearts + heartsGranted,
      bookRewardLedger: {
        ...state.bookRewardLedger,
        [book.id]: nextRecord,
      },
      claimedHeartMilestones,
    },
    result: {
      bookStarsGranted: shouldGrantBookStars ? bookStarsGranted : 0,
      bookStarsRevoked: 0,
      heartsGranted,
      proseCredited,
      englishCredited,
    },
  };
}

export function calculateBookRewardRevocation(
  state: RewardLedgerState,
  bookId: string,
  now = new Date().toISOString()
): RewardLedgerUpdate {
  const record = state.bookRewardLedger[bookId];
  if (!record?.bookStarActive) {
    return { state, result: EMPTY_REWARD_RESULT };
  }

  const bookStarsGranted = record.bookStarsGranted ?? BOOK_STARS_PER_BOOK;
  const wallet = revokeBookStars(state, bookStarsGranted);
  return {
    state: {
      ...state,
      ...wallet,
      bookRewardLedger: {
        ...state.bookRewardLedger,
        [bookId]: {
          ...record,
          bookStarActive: false,
          bookStarRevokedAt: now,
        },
      },
    },
    result: {
      ...EMPTY_REWARD_RESULT,
      bookStarsRevoked: bookStarsGranted,
    },
  };
}

function hashString(value: string) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

function sortReadBooks(books: RewardableBook[]) {
  return [...books].sort((left, right) => {
    const timeDifference = (left.stampedAt ?? '').localeCompare(right.stampedAt ?? '');
    return timeDifference || left.id.localeCompare(right.id);
  });
}

function normalizeStringArray(value: unknown, fallback: string[] = []) {
  return Array.isArray(value)
    ? value.filter((item): item is string => typeof item === 'string')
    : fallback;
}

function normalizeEquippedRabbitItems(value: unknown) {
  return normalizeStringArray(value).reduce<string[]>((equippedItems, itemId) => {
    const item = getGameItem(itemId);
    if (!item || item.area !== 'rabbit' || item.id === 'rabbit-pet') return equippedItems;

    return [
      ...equippedItems.filter((equippedId) => getGameItem(equippedId)?.slot !== item.slot),
      itemId,
    ];
  }, []);
}

function clamp(value: number, minimum: number, maximum: number) {
  return Math.min(maximum, Math.max(minimum, value));
}

function normalizeItemTransform(value: unknown): ItemTransform {
  if (!value || typeof value !== 'object') return { ...DEFAULT_ITEM_TRANSFORM };
  const transform = value as Partial<ItemTransform>;
  const rawX = typeof transform.x === 'number' && Number.isFinite(transform.x) ? transform.x : 0;
  const rawY = typeof transform.y === 'number' && Number.isFinite(transform.y) ? transform.y : 0;
  const rawScale = typeof transform.scale === 'number' && Number.isFinite(transform.scale)
    ? transform.scale
    : 1;

  // v2에 저장된 값이 픽셀 좌표라면 장면 크기 비율로 변환합니다.
  const normalizedX = Math.abs(rawX) <= 1 ? rawX : rawX / 360;
  const normalizedY = Math.abs(rawY) <= 1 ? rawY : rawY / 360;

  return {
    x: clamp(normalizedX, -MAX_ITEM_OFFSET, MAX_ITEM_OFFSET),
    y: clamp(normalizedY, -MAX_ITEM_OFFSET, MAX_ITEM_OFFSET),
    scale: clamp(rawScale, MIN_ITEM_SCALE, MAX_ITEM_SCALE),
  };
}

function normalizeItemTransforms(value: unknown) {
  if (!value || typeof value !== 'object') return {};

  return Object.fromEntries(
    Object.entries(value).map(([itemId, transform]) => [
      itemId,
      normalizeItemTransform(transform),
    ])
  );
}

function normalizeCurrencyAdjustments(value: unknown): CurrencyAdjustment[] {
  if (!Array.isArray(value)) return [];

  return value
    .filter((adjustment): adjustment is CurrencyAdjustment => {
      if (!adjustment || typeof adjustment !== 'object') return false;
      const entry = adjustment as Partial<CurrencyAdjustment>;
      return (
        typeof entry.id === 'string' &&
        (entry.currency === 'bookStars' || entry.currency === 'hearts') &&
        typeof entry.amount === 'number' &&
        Number.isFinite(entry.amount) &&
        typeof entry.reason === 'string' &&
        typeof entry.balanceAfter === 'number' &&
        Number.isFinite(entry.balanceAfter) &&
        typeof entry.createdAt === 'string'
      );
    })
    .slice(-100);
}

interface EquipmentState {
  equippedBearItems: string[];
  equippedRabbitItems: string[];
}

function isBearOutfit(itemId: string) {
  const item = getGameItem(itemId);
  return item?.area === 'character' && item.slot === 'outfit';
}

/**
 * 아이템을 착용(또는 토글)한 뒤의 착용 목록을 계산합니다.
 * - 토끼 장식은 같은 위치(slot)끼리 한 개만 유지합니다.
 * - 곰 의상·모자·얼굴·등 장식도 같은 위치끼리 한 개만 착용합니다.
 */
export function calculateEquipment(
  state: EquipmentState,
  itemId: string,
  mode: 'toggle' | 'equip' = 'toggle'
): EquipmentState {
  const unchanged = {
    equippedBearItems: state.equippedBearItems,
    equippedRabbitItems: state.equippedRabbitItems,
  };
  const item = getGameItem(itemId);
  if (!item || item.id === 'rabbit-pet') return unchanged;

  const isRabbitItem = item.area === 'rabbit';
  const equippedItems = isRabbitItem ? state.equippedRabbitItems : state.equippedBearItems;
  const isEquipped = equippedItems.includes(itemId);
  if (isEquipped && mode === 'equip') return unchanged;

  const replacementIds = isRabbitItem
    ? GAME_ITEMS
        .filter(
          (candidate) =>
            candidate.area === 'rabbit' &&
            candidate.slot === item.slot &&
            candidate.id !== 'rabbit-pet'
        )
        .map((candidate) => candidate.id)
    : item.area === 'character'
      ? GAME_ITEMS
          .filter((candidate) => candidate.area === 'character' && candidate.slot === item.slot)
          .map((candidate) => candidate.id)
      : [];

  let nextEquipped = isEquipped
    ? equippedItems.filter((id) => id !== itemId)
    : [...equippedItems.filter((id) => !replacementIds.includes(id)), itemId];

  // 의상을 벗으면 기본 곰돌이로 돌아갑니다.
  if (!isRabbitItem && isBearOutfit(item.id) && !nextEquipped.some(isBearOutfit)) {
    nextEquipped = [...nextEquipped, 'outfit-basic'];
  }

  return isRabbitItem
    ? { ...unchanged, equippedRabbitItems: nextEquipped }
    : { ...unchanged, equippedBearItems: nextEquipped };
}

function normalizeEquippedBearItems(value: unknown) {
  const items = Array.from(new Set(normalizeStringArray(value, ['outfit-basic'])))
    .filter((itemId) => Boolean(getGameItem(itemId)));
  const outfits = items.filter(isBearOutfit);
  const keptOutfit = outfits[outfits.length - 1] ?? 'outfit-basic';
  const others = items.filter((itemId, index) => {
    if (isBearOutfit(itemId)) return false;
    const item = getGameItem(itemId);
    if (item?.area !== 'character') return true;
    // 같은 위치 장식이 여러 개면 마지막에 착용한 것만 남겨요.
    return !items.slice(index + 1).some((laterId) => {
      const later = getGameItem(laterId);
      return later?.area === 'character' && later.slot === item.slot;
    });
  });
  return [...others, keptOutfit];
}

// v8은 곰돌이 장식과 포근한 독서방, v9는 나머지 마을과 토끼 장식을 새 그림에 맞춰 다시 놓았어요.
// 예전 위치 값은 새 자리와 맞지 않아서 지우고, v8에서 옮긴 독서방 가구 위치만 남깁니다.
function dropOutdatedTransforms(transforms: Record<string, ItemTransform>, version: number) {
  if (version >= 9) return transforms;
  return Object.fromEntries(
    Object.entries(transforms).filter(([itemId]) => {
      const item = getGameItem(itemId);
      return version === 8 &&
        item?.worldId === 'cozy-room' &&
        (item.area === 'room' || item.area === 'yard');
    })
  );
}

export function migratePersistedGameState(persistedState: unknown, version = GAME_STORAGE_VERSION) {
  const state = (persistedState ?? {}) as Partial<GameStore>;
  const itemTransforms = normalizeItemTransforms(state.itemTransforms);
  const rawLedger = state.bookRewardLedger ?? {};
  const bookRewardLedger = Object.fromEntries(
    Object.entries(rawLedger).map(([bookId, record]) => [
      bookId,
      {
        ...record,
        bookStarActive: record.bookStarActive ?? true,
        bookStarsGranted: typeof record.bookStarsGranted === 'number'
          ? Math.max(0, record.bookStarsGranted)
          : BOOK_STARS_PER_BOOK,
      },
    ])
  );
  const ownedItemIds = Array.from(new Set([
    ...STARTER_ITEM_IDS,
    ...normalizeStringArray(state.ownedItemIds),
  ]));
  const claimedBookStarMilestones = Array.isArray(state.claimedBookStarMilestones)
    ? state.claimedBookStarMilestones.filter(
        (milestone): milestone is number => typeof milestone === 'number'
      )
    : [];
  const rawClaimedBookStarRewards = state.claimedBookStarRewards &&
    typeof state.claimedBookStarRewards === 'object'
    ? state.claimedBookStarRewards
    : {};
  const claimedBookStarRewards = Object.fromEntries(
    claimedBookStarMilestones.map((milestone) => [
      milestone,
      typeof rawClaimedBookStarRewards[milestone] === 'number'
        ? Math.max(0, rawClaimedBookStarRewards[milestone])
        : DEFAULT_REWARD_SETTINGS.milestoneBookStars[milestone] ?? 0,
    ])
  );

  return {
    ...state,
    bookStars: typeof state.bookStars === 'number' ? Math.max(0, state.bookStars) : 0,
    bookStarDebt: typeof state.bookStarDebt === 'number' ? Math.max(0, state.bookStarDebt) : 0,
    hearts: typeof state.hearts === 'number' ? Math.max(0, state.hearts) : 0,
    rewardSettings: normalizeRewardSettings(state.rewardSettings),
    currencyAdjustments: normalizeCurrencyAdjustments(state.currencyAdjustments),
    bookRewardLedger,
    claimedHeartMilestones: normalizeStringArray(state.claimedHeartMilestones),
    claimedBookStarMilestones,
    claimedBookStarRewards,
    rabbitAdopted: state.rabbitAdopted ?? false,
    ownedItemIds,
    equippedBearItems: normalizeEquippedBearItems(state.equippedBearItems),
    equippedRabbitItems: normalizeEquippedRabbitItems(state.equippedRabbitItems),
    itemTransforms: dropOutdatedTransforms(itemTransforms, version),
    unseenItemIds: normalizeStringArray(state.unseenItemIds),
    comboClaims: normalizeComboClaims(state.comboClaims),
    comboRewardsSince: typeof state.comboRewardsSince === 'string' ? state.comboRewardsSince : null,
  } as GameStore;
}

export const useGameStore = create<GameStore>()(
  persist(
    (set, get) => ({
      bookStars: 0,
      bookStarDebt: 0,
      hearts: 0,
      rewardSettings: normalizeRewardSettings(DEFAULT_REWARD_SETTINGS),
      currencyAdjustments: [],
      bookRewardLedger: {},
      claimedHeartMilestones: [],
      claimedBookStarMilestones: [],
      claimedBookStarRewards: {},
      rabbitAdopted: false,
      ownedItemIds: STARTER_ITEM_IDS,
      equippedBearItems: ['outfit-basic'],
      equippedRabbitItems: [],
      itemTransforms: {},
      unseenItemIds: [],
      comboClaims: [],
      comboRewardsSince: null,

      syncReadingProgress: (books) => {
        const currentState = get();
        const now = new Date().toISOString();
        const sortedBooks = sortReadBooks(books);
        const readBookIds = new Set(sortedBooks.map((book) => book.id));
        let rewardState = rewardLedgerFromStore(currentState);
        let ownedItemIds = [...currentState.ownedItemIds];

        sortedBooks.forEach((book, index) => {
          rewardState = calculateBookRewardUpdate(
            rewardState,
            book,
            now,
            currentState.rewardSettings
          ).state;
          const record = rewardState.bookRewardLedger[book.id];
          if (record.discoveryRolledAt) return;

          const ordinal = index + 1;
          const world = getCurrentReadingWorld(ordinal - 1);
          const positionInWorld = ordinal - world.unlockAt;
          const availableDiscoveries = GAME_ITEMS.filter(
            (item) =>
              item.source === 'discovery' &&
              item.worldId === world.id &&
              !ownedItemIds.includes(item.id)
          );
          const roll = hashString(`${book.id}:${world.id}`);
          const guaranteedDiscovery = positionInWorld === 50 || positionInWorld === 100;
          const shouldDiscover = availableDiscoveries.length > 0 &&
            (roll % 100 < 8 || guaranteedDiscovery);
          const discoveredItem = shouldDiscover
            ? availableDiscoveries[roll % availableDiscoveries.length]
            : undefined;

          rewardState = {
            ...rewardState,
            bookRewardLedger: {
              ...rewardState.bookRewardLedger,
              [book.id]: {
                ...record,
                discoveryRolledAt: now,
                discoveredItemId: discoveredItem?.id,
              },
            },
          };
          if (discoveredItem) ownedItemIds.push(discoveredItem.id);
        });

        Object.entries(rewardState.bookRewardLedger).forEach(([bookId, record]) => {
          if (record.bookStarActive && !readBookIds.has(bookId)) {
            rewardState = calculateBookRewardRevocation(rewardState, bookId, now).state;
          }
        });

        const claimedBookStarMilestones = [...rewardState.claimedBookStarMilestones];
        const claimedBookStarRewards = { ...rewardState.claimedBookStarRewards };
        BOOK_STAR_MILESTONES.forEach((milestone) => {
          if (sortedBooks.length < milestone || claimedBookStarMilestones.includes(milestone)) return;
          const milestoneReward = getConfiguredMilestoneBookStars(
            currentState.rewardSettings,
            milestone
          );
          const wallet = creditBookStars(
            rewardState,
            milestoneReward
          );
          rewardState = { ...rewardState, ...wallet };
          claimedBookStarMilestones.push(milestone);
          claimedBookStarRewards[milestone] = milestoneReward;
        });
        rewardState = {
          ...rewardState,
          claimedBookStarMilestones,
          claimedBookStarRewards,
        };

        const today = toDayKey(new Date());
        const comboRewardsSince = currentState.comboRewardsSince ?? today;
        const newComboClaims = getNewComboClaims({
          readingDays: getReadingDays(sortedBooks),
          today,
          rewardsSince: comboRewardsSince,
          claims: currentState.comboClaims,
          rewards: currentState.rewardSettings.comboBookStars,
        });
        newComboClaims.forEach((claim) => {
          rewardState = { ...rewardState, ...creditBookStars(rewardState, claim.bookStars) };
        });

        const automaticRewardIds = GAME_ITEMS
          .filter(
            (item) =>
              (item.source === 'milestone' || item.source === 'legendary') &&
              (item.unlockAt ?? Number.POSITIVE_INFINITY) <= sortedBooks.length &&
              !ownedItemIds.includes(item.id)
          )
          .map((item) => item.id);
        ownedItemIds = Array.from(new Set([...ownedItemIds, ...automaticRewardIds]));
        const newlyReceivedIds = ownedItemIds.filter(
          (itemId) => !currentState.ownedItemIds.includes(itemId)
        );

        set({
          ...rewardState,
          comboRewardsSince,
          comboClaims: [...currentState.comboClaims, ...newComboClaims],
          ownedItemIds,
          unseenItemIds: newlyReceivedIds.length > 0
            ? Array.from(new Set([...currentState.unseenItemIds, ...newlyReceivedIds]))
            : currentState.unseenItemIds,
        });
      },

      updateRewardSettings: (settings) => {
        set({ rewardSettings: normalizeRewardSettings(settings) });
      },

      resetRewardSettings: () => {
        set({ rewardSettings: normalizeRewardSettings(DEFAULT_REWARD_SETTINGS) });
      },

      adjustCurrency: (currency, amount, reason) => {
        const normalizedAmount = Math.trunc(amount);
        const normalizedReason = reason.trim();
        if (!Number.isFinite(amount) || normalizedAmount === 0) return 'invalid-amount';
        if (!normalizedReason) return 'reason-required';

        const state = get();
        const currentBalance = currency === 'bookStars' ? state.bookStars : state.hearts;
        const nextBalance = currentBalance + normalizedAmount;
        if (nextBalance < 0) return 'insufficient-balance';

        const adjustment: CurrencyAdjustment = {
          id: `adjustment_${Date.now()}_${Math.random().toString(36).slice(2)}`,
          currency,
          amount: normalizedAmount,
          reason: normalizedReason,
          balanceAfter: nextBalance,
          createdAt: new Date().toISOString(),
        };

        set({
          [currency]: nextBalance,
          currencyAdjustments: [...state.currencyAdjustments, adjustment].slice(-100),
        } as Pick<GameStore, GameCurrency | 'currencyAdjustments'>);
        return 'adjusted';
      },

      purchaseItem: (itemId, readCount) => {
        const state = get();
        const item = getGameItem(itemId);

        if (!item || !item.currency || item.price === undefined) return 'not-for-sale';
        if (state.ownedItemIds.includes(itemId)) return 'owned';
        if (readCount < getItemRequiredBooks(item)) return 'locked';
        if (item.source !== 'shop' && item.source !== 'heart-shop') return 'not-for-sale';
        if (item.area === 'rabbit' && item.id !== 'rabbit-pet' && !state.rabbitAdopted) {
          return 'needs-rabbit';
        }

        if (item.currency === 'bookStars') {
          if (state.bookStars < item.price) return 'insufficient-book-stars';
          set({
            bookStars: state.bookStars - item.price,
            ownedItemIds: [...state.ownedItemIds, itemId],
            // 산 아이템은 바로 착용해서 장면에서 보이게 합니다.
            ...calculateEquipment(state, itemId, 'equip'),
          });
          return 'purchased';
        }

        if (state.hearts < item.price) return 'insufficient-hearts';
        const adoptedState = {
          ...state,
          rabbitAdopted: item.id === 'rabbit-pet' ? true : state.rabbitAdopted,
        };
        set({
          hearts: state.hearts - item.price,
          rabbitAdopted: adoptedState.rabbitAdopted,
          ownedItemIds: [...state.ownedItemIds, itemId],
          ...calculateEquipment(adoptedState, itemId, 'equip'),
        });
        return 'purchased';
      },

      toggleEquippedItem: (itemId) => {
        const state = get();
        if (!state.ownedItemIds.includes(itemId)) return;
        const next = calculateEquipment(state, itemId, 'toggle');
        set({
          equippedBearItems: next.equippedBearItems,
          equippedRabbitItems: next.equippedRabbitItems,
        });
      },

      setItemTransform: (itemId, transform) => {
        set((state) => ({
          itemTransforms: {
            ...state.itemTransforms,
            [itemId]: normalizeItemTransform(transform),
          },
        }));
      },

      markItemsSeen: () => {
        if (get().unseenItemIds.length === 0) return;
        set({ unseenItemIds: [] });
      },
    }),
    {
      name: GAME_STORAGE_KEY,
      version: GAME_STORAGE_VERSION,
      migrate: migratePersistedGameState,
      skipHydration: true,
    }
  )
);
