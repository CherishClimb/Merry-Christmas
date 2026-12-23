import type { AgeGroup, Bi } from './types';
export interface AvatarInfo { id: string; name: Bi; trait: Bi; bg: [string, string] }
const a = (id: string, zh: string, en: string, tz: string, te: string, c1: string, c2: string): AvatarInfo => ({ id, name: [zh, en], trait: [tz, te], bg: [c1, c2] });
export const AVATARS: AvatarInfo[] = [
  a('unicorn', '独角兽', 'Unicorn', '优雅又神奇', 'Graceful and magical', '#e9d9ff', '#a98be0'),
  a('babyunicorn', '独角兽宝宝', 'Baby unicorn', '总是咯咯笑', 'Always giggling', '#ffdcea', '#f29bbd'),
  a('polarbear', '北极熊', 'Polar bear', '最爱抱抱', 'Loves big hugs', '#cfeafc', '#6fb2dd'),
  a('reindeer', '驯鹿', 'Reindeer', '勇敢的领路人', 'A brave guide', '#ffe3bd', '#e0975a'),
  a('penguin', '企鹅', 'Penguin', '滑冰高手', 'Champion ice slider', '#d3f3f2', '#62b8bd'),
  a('rabbit', '兔子', 'Rabbit', '跳得最高', 'Jumps the highest', '#ffe0e4', '#ec9aa8'),
  a('fox', '狐狸', 'Fox', '聪明的小侦探', 'A clever detective', '#d9f0d4', '#7db77c'),
  a('snowman', '雪人', 'Snowman', '又酷又温柔', 'Cool but kind', '#cddcff', '#7391dc'),
  a('santa', '圣诞老人', 'Santa Claus', '笑声最响亮', 'The loudest laugh', '#d5ecd6', '#5a9c6d'),
  a('elf', '圣诞精灵', 'Christmas elf', '调皮的发明家', 'A cheeky inventor', '#ffe9b8', '#e8b14c'),
  a('gingerbread', '姜饼人', 'Gingerbread', '甜甜的跑步王', 'Sweet and speedy', '#ffd9d2', '#e58a7b'),
  a('panda', '熊猫', 'Panda', '冷静的美食家', 'A calm food lover', '#dcf3cf', '#86bf68'),
  a('cat', '小猫', 'Cat', '好奇心满满', 'Curious about everything', '#d9e2ff', '#8a98dd'),
  a('puppy', '小狗', 'Puppy', '最忠诚的朋友', 'The most loyal friend', '#ffe7c7', '#eaa765'),
  a('squirrel', '松鼠', 'Squirrel', '收藏小宝贝', 'Collects tiny treasures', '#e6dcff', '#9f86d6'),
];
export const AVATAR = Object.fromEntries(AVATARS.map(x => [x.id, x])) as Record<string, AvatarInfo>;
export const AGES: { id: AgeGroup; name: Bi; range: string }[] = [
  { id: 'little', name: ['小小星星', 'Little Star'], range: '2–4' },
  { id: 'explorer', name: ['小小探险家', 'Young Explorer'], range: '5–8' },
  { id: 'family', name: ['家庭成员', 'Family'], range: '9+' },
];
