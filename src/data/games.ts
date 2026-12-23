import type { Bi, GameId } from './types';

export interface GameInfo { id: GameId; name: Bi; points: number; rules: Bi[]; gem: Bi; gemColor: [string, string, string] }

/** Adventure order. */
export const GAMES: GameInfo[] = [
  { id: 'sound', name: ['魔法声音猜猜猜', 'Guess the Sound'], points: 2, gem: ['蓝宝石', 'Sapphire'], gemColor: ['#cfeaff', '#4b9bf0', '#1c4fae'],
    rules: [['按下魔法铃铛，听神秘的声音', 'Press the magic bell and listen'], ['大家一起大声猜！', 'Everyone guesses out loud'], ['每猜对一次得 2 颗星', '2 stars for every correct guess']] },
  { id: 'riddle', name: ['圣诞脑筋急转弯', 'Christmas Riddles'], points: 3, gem: ['紫水晶', 'Amethyst'], gemColor: ['#f0ddff', '#a865e8', '#5f2aa6'],
    rules: [['主持人把谜语读出来', 'The host reads the riddle aloud'], ['想不出来？可以看提示', 'Stuck? Ask for a hint'], ['每答对一次得 3 颗星', '3 stars for every correct answer']] },
  { id: 'says', name: ['独角兽说', 'Unicorn Says'], points: 1, gem: ['祖母绿', 'Emerald'], gemColor: ['#d3ffe2', '#35bd7a', '#0d6d46'],
    rules: [['听到「独角兽说」才能做动作', 'Only move if it starts with "Unicorn says"'], ['没有听到？一动也不要动！', 'No "Unicorn says"? Stay still!'], ['做对了得 1 颗星，没有人出局', '1 star if you got it right. Nobody is ever out']] },
  { id: 'hunt', name: ['圣诞寻宝', 'Christmas Treasure Hunt'], points: 2, gem: ['黄宝石', 'Topaz'], gemColor: ['#fff3c4', '#f6b73a', '#b56a0b'],
    rules: [['在家里找到独角兽想要的东西', 'Find what the unicorn asks for'], ['慢慢走，不用跑；坐着的人可以用手指', 'Walk, no running. Seated players can point'], ['每个找到的人得 2 颗星', '2 stars for everyone who finds something']] },
  { id: 'likely', name: ['谁最有可能', "Who's Most Likely To"], points: 2, gem: ['红宝石', 'Ruby'], gemColor: ['#ffd6de', '#ee4b6a', '#9d1236'],
    rules: [['先听问题，再倒数三、二、一', 'Hear the question, then count 3, 2, 1'], ['大家同时指向一个人', 'Everyone points at the same moment'], ['被指得最多的人得 2 颗星', 'The most pointed-at person gets 2 stars']] },
];
export const GAME: Record<GameId, GameInfo> = Object.fromEntries(GAMES.map(g => [g.id, g])) as Record<GameId, GameInfo>;
export const GAME_IDS = GAMES.map(g => g.id);
