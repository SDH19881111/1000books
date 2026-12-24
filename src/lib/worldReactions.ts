import type { TargetAndTransition } from 'framer-motion';

/** 눌렀을 때 움직이는 모양이에요. friend는 곰돌이와 인사하는 동물 친구, light는 켜고 끄는 조명입니다. */
export type ReactionMotion =
  | 'hop' | 'squash' | 'sway' | 'swing' | 'spin' | 'shake'
  | 'float' | 'launch' | 'glow' | 'light' | 'friend';

export type BearMood = 'happy' | 'surprised' | 'blink' | 'love';
export type RabbitMood = 'happy' | 'surprised' | 'blink' | 'munch';

export const BEAR_MOODS: BearMood[] = ['happy', 'surprised', 'blink', 'love'];
export const RABBIT_MOODS: RabbitMood[] = ['happy', 'surprised', 'blink', 'munch'];

export interface ItemReaction {
  motion: ReactionMotion;
  /** 말풍선 글이에요. 조명은 켜짐·꺼짐에 따라 따로 말해요. */
  say: string;
  /** 위로 떠오르는 작은 그림이에요. */
  fx: string;
}

const HOP: TargetAndTransition = { y: [0, -22, 0, -10, 0], scaleY: [1, 1.04, 0.95, 1.02, 1], transition: { duration: 0.8 } };

export const MOTIONS: Record<ReactionMotion, TargetAndTransition> = {
  hop: HOP,
  friend: HOP,
  squash: { scaleX: [1, 1.12, 0.95, 1.04, 1], scaleY: [1, 0.84, 1.08, 0.97, 1], transition: { duration: 0.7 } },
  sway: { rotate: [0, -5, 5, -3, 2, 0], transition: { duration: 1.1 } },
  swing: { rotate: [0, -11, 10, -8, 6, -3, 0], transition: { duration: 2.2, ease: 'easeInOut' } },
  spin: { rotate: [0, 360], scale: [1, 1.12, 1], transition: { duration: 0.9 } },
  shake: { x: [0, -5, 5, -5, 5, -2, 0], rotate: [0, -3, 3, -3, 3, 0, 0], transition: { duration: 0.7 } },
  float: { y: [0, -26, -20, -26, 0], rotate: [0, 3, -3, 2, 0], transition: { duration: 2.2, ease: 'easeInOut' } },
  launch: { y: [0, 3, -70, -70, 0], opacity: [1, 1, 1, 0.9, 1], transition: { duration: 2, times: [0, 0.2, 0.55, 0.65, 1] } },
  glow: { scale: [1, 1.06, 1], transition: { duration: 0.9 } },
  light: { scale: [1, 1.08, 1], transition: { duration: 0.45 } },
};

export const ITEM_REACTIONS: Record<string, ItemReaction> = {
  'room-rug': { motion: 'squash', say: '푹신푹신, 딸기 향이 나요!', fx: '🍓' },
  'yard-flowers': { motion: 'sway', say: '꽃들이 살랑살랑 인사해요.', fx: '🌸' },
  'room-shelf': { motion: 'sway', say: '오늘은 어떤 책을 꺼내 볼까?', fx: '📚' },
  'reward-cozy-cushion': { motion: 'squash', say: '폭신! 여기서 책 읽으면 딱 좋아요.', fx: '⭐' },
  'reward-cozy-mug': { motion: 'sway', say: '따끈따끈, 달콤한 코코아예요.', fx: '☁️' },
  'reward-cozy-bird': { motion: 'friend', say: '짹짹! 같이 책 읽자!', fx: '🎵' },
  'discover-cozy-cookie': { motion: 'spin', say: '바삭! 별 모양 쿠키예요.', fx: '🍪' },
  'discover-cozy-cat': { motion: 'friend', say: '야옹~ 나도 책이 좋아.', fx: '🐾' },
  'legend-cozy-library': { motion: 'glow', say: '도서관에 불이 켜졌어요!', fx: '📖' },
  'room-acorn-lamp': { motion: 'light', say: '', fx: '✨' },
  'yard-firefly-lantern': { motion: 'light', say: '', fx: '✨' },
  'yard-treehouse': { motion: 'sway', say: '똑똑! 나무집에 누가 있을까?', fx: '🍃' },
  'reward-forest-fox': { motion: 'friend', say: '안녕! 재미있는 이야기 들려줄까?', fx: '📖' },
  'yard-tree': { motion: 'sway', say: '사락사락, 나뭇잎이 이야기해요.', fx: '🍃' },
  'reward-forest-book': { motion: 'hop', say: '숲의 비밀이 반짝 새어 나왔어요!', fx: '🌿' },
  'discover-forest-rabbit': { motion: 'friend', say: '깡충! 만나서 반가워!', fx: '🌿' },
  'discover-forest-mushroom': { motion: 'squash', say: '뽀용! 별빛 가루가 날려요.', fx: '✨' },
  'legend-forest-spirit': { motion: 'friend', say: '숲에 온 걸 환영해요.', fx: '🍃' },
  'room-coral-lamp': { motion: 'light', say: '', fx: '🫧' },
  'yard-bubble-fountain': { motion: 'squash', say: '보글보글, 방울이 퐁퐁!', fx: '🫧' },
  'reward-ocean-turtle': { motion: 'friend', say: '천천히 읽어도 괜찮아~', fx: '🫧' },
  'reward-ocean-pearl': { motion: 'light', say: '', fx: '✨' },
  'reward-ocean-book': { motion: 'hop', say: '철썩! 파도 소리가 들려요.', fx: '🌊' },
  'discover-ocean-dolphin': { motion: 'friend', say: '끼익끼익! 나랑 점프하자!', fx: '💦' },
  'discover-ocean-treasure': { motion: 'shake', say: '덜컹! 보물이 반짝반짝해요.', fx: '🪙' },
  'legend-ocean-whale': { motion: 'friend', say: '푸우우~ 물줄기 발사!', fx: '💦' },
  'room-magic-castle': { motion: 'glow', say: '성의 창문에 불이 켜졌어요!', fx: '✨' },
  'yard-magic-crystal': { motion: 'light', say: '', fx: '💜' },
  'reward-magic-owl': { motion: 'friend', say: '부엉! 밤에는 마법책이 제맛이지.', fx: '🌙' },
  'reward-magic-potion': { motion: 'shake', say: '보글보글, 무지개 거품이다!', fx: '🌈' },
  'reward-magic-book': { motion: 'spin', say: '수리수리 마수리!', fx: '✨' },
  'discover-magic-frog': { motion: 'friend', say: '개굴! 사실 나는 왕자야.', fx: '👑' },
  'discover-magic-mirror': { motion: 'glow', say: '거울아, 거울아! 책을 좋아하는 아이는 누구?', fx: '✨' },
  'legend-magic-dragon': { motion: 'friend', say: '크앙~ 놀랐지? 나는 착한 용이야.', fx: '💜' },
  'room-cloud-bed': { motion: 'squash', say: '폭신폭신, 잠이 솔솔 와요.', fx: '💤' },
  'yard-swing': { motion: 'swing', say: '흔들흔들, 구름 그네예요!', fx: '☁️' },
  'reward-cloud-bird': { motion: 'friend', say: '포로롱! 하늘을 날아 볼래?', fx: '🎵' },
  'yard-swing-reward': { motion: 'swing', say: '슈웅~ 별까지 닿겠어요!', fx: '⭐' },
  'reward-cloud-star': { motion: 'light', say: '', fx: '⭐' },
  'discover-cloud-rainbow': { motion: 'glow', say: '무지개를 찾았다! 소원을 빌어요.', fx: '🌈' },
  'discover-cloud-balloon': { motion: 'float', say: '둥실둥실, 하늘로 떠올라요!', fx: '☁️' },
  'legend-cloud-castle': { motion: 'glow', say: '구름 성에 불이 켜졌어요!', fx: '☁️' },
  'room-planet-lamp': { motion: 'light', say: '', fx: '🪐' },
  'room-moon-rug': { motion: 'squash', say: '폴짝! 달 위를 걷는 것 같아요.', fx: '🌙' },
  'yard-rocket-garden': { motion: 'launch', say: '3, 2, 1... 발사!', fx: '🔥' },
  'reward-space-alien': { motion: 'friend', say: '삐리삐리! 지구 책 재미있다!', fx: '👽' },
  'reward-space-book': { motion: 'hop', say: '은하수가 쏟아져 나와요!', fx: '🌌' },
  'discover-space-ufo': { motion: 'float', say: '위이잉~ 외계인이 인사하러 왔어요.', fx: '🛸' },
  'discover-space-comet': { motion: 'launch', say: '슈우웅! 소원을 빌어요!', fx: '🌠' },
  'legend-space-robot': { motion: 'friend', say: '삐빅! 독서 친구, 반갑습니다.', fx: '⚙️' },
  'room-fossil-display': { motion: 'shake', say: '달그락! 화석이 움직인 것 같아요.', fx: '🦴' },
  'yard-dino-tree': { motion: 'sway', say: '아주아주 오래된 나무예요.', fx: '🌿' },
  'yard-dino-friend': { motion: 'friend', say: '크아앙! 아니, 안녕!', fx: '🦕' },
  'reward-dino-egg': { motion: 'shake', say: '톡톡! 안에서 소리가 나요.', fx: '🥚' },
  'reward-dino-footprint': { motion: 'squash', say: '쿵! 내 발보다 훨씬 커요.', fx: '🐾' },
  'reward-dino-book': { motion: 'hop', say: '공룡 이름을 몇 개나 알아요?', fx: '🦖' },
  'discover-dino-amber': { motion: 'light', say: '', fx: '✨' },
  'discover-dino-baby': { motion: 'friend', say: '삐약? 까꿍! 나 태어났어!', fx: '🥚' },
  'legend-dino-king': { motion: 'friend', say: '에헴, 공룡 나라에 잘 왔도다!', fx: '👑' },
  'room-snow-rug': { motion: 'squash', say: '사박사박, 눈 밟는 느낌이에요.', fx: '❄️' },
  'room-ice-lantern': { motion: 'light', say: '', fx: '❄️' },
  'yard-snowman': { motion: 'friend', say: '시원한 책 한 권 읽을래?', fx: '⛄' },
  'reward-snow-penguin': { motion: 'friend', say: '뒤뚱뒤뚱! 같이 미끄럼 타자!', fx: '❄️' },
  'reward-snow-globe': { motion: 'shake', say: '흔들흔들, 눈이 펑펑 내려요!', fx: '❄️' },
  'reward-snow-book': { motion: 'hop', say: '겨울 이야기가 소복소복 쌓였어요.', fx: '❄️' },
  'discover-snow-fox': { motion: 'friend', say: '내 꼬리 폭신하지?', fx: '🤍' },
  'discover-snow-diamond': { motion: 'glow', say: '반짝! 눈이 부셔요.', fx: '💎' },
  'legend-ice-palace': { motion: 'glow', say: '얼음 궁전에 불이 켜졌어요!', fx: '❄️' },
  'yard-dragon-tower': { motion: 'sway', say: '저 멀리 용이 보여요!', fx: '🚩' },
  'room-dragon-egg': { motion: 'shake', say: '꿈틀! 곧 태어나려나 봐요.', fx: '🥚' },
  'yard-baby-dragon': { motion: 'friend', say: '뿌우~ 아직 작은 불만 나와.', fx: '🔥' },
  'reward-dragon-flame': { motion: 'light', say: '', fx: '🔥' },
  'reward-dragon-book': { motion: 'hop', say: '용의 전설이 시작돼요!', fx: '📖' },
  'discover-dragon-map': { motion: 'sway', say: '어디로 모험을 떠나 볼까?', fx: '🗺️' },
  'discover-dragon-gem': { motion: 'light', say: '', fx: '❤️' },
  'legend-dragon-friend': { motion: 'friend', say: '내 등에 타 볼래? 꽉 잡아!', fx: '⭐' },
  'room-golden-shelf': { motion: 'glow', say: '책들이 황금빛으로 빛나요!', fx: '📚' },
  'yard-golden-fountain': { motion: 'squash', say: '퐁퐁! 황금별이 솟아나요.', fx: '⭐' },
  'room-golden-throne': { motion: 'glow', say: '천 권의 임금님, 앉으세요!', fx: '👑' },
  'reward-golden-star': { motion: 'light', say: '', fx: '⭐' },
  'reward-golden-book': { motion: 'hop', say: '여기에 네 이야기도 적혀 있어요.', fx: '✨' },
  'discover-golden-feather': { motion: 'sway', say: '사각사각, 이야기를 써 볼까?', fx: '🪶' },
};

const BEAR_TAPS: { say: string; mood: BearMood; fx: string }[] = [
  { say: '안녕! 보고 싶었어!', mood: 'happy', fx: '💛' },
  { say: '깜짝이야! 나 불렀어?', mood: 'surprised', fx: '❗' },
  { say: '헤헤, 간지러워~', mood: 'happy', fx: '🎵' },
  { say: '오늘도 같이 책 읽자!', mood: 'happy', fx: '📖' },
  { say: '너는 정말 멋진 친구야.', mood: 'love', fx: '⭐' },
];

const RABBIT_TAPS: { say: string; mood: RabbitMood; fx: string }[] = [
  { say: '깡충! 안녕!', mood: 'happy', fx: '🌸' },
  { say: '앗, 깜짝이야!', mood: 'surprised', fx: '❗' },
  { say: '오늘은 뭐 하고 놀까?', mood: 'happy', fx: '🎵' },
];

/** 누를 때마다 차례로 다른 말을 해요. */
export const getBearTap = (count: number) => BEAR_TAPS[count % BEAR_TAPS.length];
export const getRabbitTap = (count: number) => RABBIT_TAPS[count % RABBIT_TAPS.length];
