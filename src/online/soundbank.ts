import type { ZhDe } from './china-questions';

/**
 * Questions of "魔法声音猜猜猜 / Was hörst du?".
 *
 * DRAFT: the approved list of 24 questions has not arrived yet. These 24 use the recordings that are already in the game.
 * To put in the approved list, replace the rows below; nothing else has to change.
 * `clip` is a sound id from src/data/sounds.ts. The first option is the right one, the order on screen is random.
 */
export type SoundCat = 'animals' | 'home' | 'nature' | 'food' | 'christmas';
export interface SoundOpt { e: string; t: ZhDe }
export interface SoundQuestion { id: string; clip: string; cat: SoundCat; /** Questions sharing a kind of sound never follow each other. */ like: string; opts: [SoundOpt, SoundOpt, SoundOpt, SoundOpt] }

const o = (s: string): SoundOpt => { const [e, zh, de] = s.split('|'); return { e: e!, t: [zh!, de!] }; };
const q = (clip: string, cat: SoundCat, like: string, a: string, b: string, c: string, d: string): SoundQuestion => ({ id: clip, clip, cat, like, opts: [o(a), o(b), o(c), o(d)] });

export const SOUND_BANK: SoundQuestion[] = [
  q('cat', 'animals', 'cry', '🐱|小猫|Katze', '👶|哭闹的宝宝|Weinendes Baby', '🎻|小提琴|Geige', '🚪|吱呀作响的门|Quietschende Tür'),
  q('cow', 'animals', 'deep', '🐄|奶牛|Kuh', '🚢|轮船汽笛|Schiffshorn', '🎺|大号|Tuba', '🐘|大象|Elefant'),
  q('pig', 'animals', 'grunt', '🐷|小猪|Schwein', '😴|打呼噜|Schnarchen', '🚜|拖拉机|Traktor', '🐻|熊|Bär'),
  q('duck', 'animals', 'quack', '🦆|鸭子|Enten', '🐸|青蛙|Frosch', '🤡|小丑喇叭|Clownshupe', '🐵|猴子|Affe'),
  q('elephant', 'animals', 'blare', '🐘|大象|Elefant', '🎺|小号|Trompete', '🚂|火车汽笛|Zugpfeife', '🦁|狮子|Löwe'),
  q('lion', 'animals', 'deep', '🦁|狮子|Löwe', '🏍️|摩托车|Motorrad', '⛈️|打雷|Donner', '🚜|拖拉机|Traktor'),
  q('frog', 'animals', 'quack', '🐸|青蛙|Frosch', '🦆|鸭子|Ente', '🦗|蟋蟀|Grille', '🚪|吱呀作响的门|Knarrende Tür'),
  q('horse', 'animals', 'cry', '🐴|马|Pferd', '🐘|大象|Elefant', '🤣|哈哈大笑|Lautes Lachen', '🐺|狼|Wolf'),
  q('toothbrush', 'home', 'scrub', '🪥|刷牙|Zähneputzen', '🪚|锯木头|Sägen', '🧹|扫地|Fegen', '🥕|擦胡萝卜丝|Möhren raspeln'),
  q('doorbell', 'home', 'ring', '🚪|门铃|Türklingel', '📱|手机铃声|Handy', '🎹|钢琴|Klavier', '🚲|自行车铃|Fahrradklingel'),
  q('clock', 'home', 'tick', '🕰️|滴答的时钟|Tickende Uhr', '🚰|滴水的水龙头|Tropfender Wasserhahn', '👠|高跟鞋|Stöckelschuhe', '⌨️|打字|Tippen am Computer'),
  q('toilet', 'home', 'water', '🚽|冲马桶|Klospülung', '🌧️|下大雨|Starker Regen', '🌊|海浪|Meereswellen', '🏊|游泳池|Schwimmbad'),
  q('knock', 'home', 'beat', '🚪|敲门|Klopfen an der Tür', '🥁|打鼓|Trommel', '🏀|拍篮球|Basketball', '🐎|马蹄声|Pferdehufe'),
  q('snore', 'home', 'grunt', '😴|打呼噜|Schnarchen', '🐷|小猪|Schwein', '🪚|锯木头|Säge', '🐻|熊|Bär'),
  q('rain', 'nature', 'water', '🌧️|下雨|Regen', '🍳|煎鸡蛋|Ei in der Pfanne', '👏|鼓掌|Applaus', '🔥|篝火|Lagerfeuer'),
  q('thunder', 'nature', 'boom', '⛈️|打雷|Donner', '🎳|保龄球|Bowlingkugel', '🎆|烟花|Feuerwerk', '✈️|飞机|Flugzeug'),
  q('waves', 'nature', 'water', '🌊|海浪|Meereswellen', '🚽|冲马桶|Klospülung', '🚗|高速公路|Autobahn', '👏|鼓掌|Applaus'),
  q('bird', 'nature', 'chirp', '🐦|小鸟|Vogel', '🎶|吹口哨|Pfeifen', '🐭|小老鼠|Maus', '🧸|会叫的玩具|Quietschtier'),
  q('crunch', 'food', 'crackle', '🥔|吃薯片|Chips essen', '🍂|踩落叶|Schritte im Laub', '❄️|踩雪|Schritte im Schnee', '🔥|篝火|Lagerfeuer'),
  q('sleighbells', 'christmas', 'ring', '🛷|雪橇铃|Schlittenglöckchen', '🔑|一串钥匙|Schlüsselbund', '🪙|硬币|Münzen', '🥂|碰杯|Klirrende Gläser'),
  q('churchbells', 'christmas', 'ring', '⛪|教堂钟声|Kirchenglocken', '🐄|牛铃|Kuhglocke', '🍳|敲锅|Kochtöpfe', '🚲|自行车铃|Fahrradklingel'),
  q('paper', 'christmas', 'crackle', '🎁|揉包装纸|Geschenkpapier knüllen', '🔥|篝火|Lagerfeuer', '🍿|爆米花|Popcorn', '🍂|踩落叶|Schritte im Laub'),
  q('fire', 'christmas', 'crackle', '🔥|壁炉柴火|Kaminfeuer', '🌧️|下雨|Regen', '🍿|爆米花|Popcorn', '🎁|揉包装纸|Geschenkpapier'),
  q('fireworks', 'christmas', 'boom', '🎆|烟花|Feuerwerk', '⛈️|打雷|Donner', '🥁|打鼓|Trommel', '🎈|爆气球|Platzende Luftballons'),
];
