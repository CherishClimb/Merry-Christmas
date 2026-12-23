import type { Bi, GameId } from './types';
export interface AwardInfo { id: string; name: Bi; note: Bi; game?: GameId }
const a = (id: string, zh: string, en: string, nz: string, ne: string, game?: GameId): AwardInfo => ({ id, name: [zh, en], note: [nz, ne], game });
export const AWARDS: AwardInfo[] = [
  a('champion', '圣诞总冠军', 'Christmas Champion', '收集了最多的星星', 'Collected the most stars'),
  a('brain', '最强大脑', 'Brilliant Brain', '谜语高手', 'Star of the riddles', 'riddle'),
  a('listener', '超级顺风耳', 'Super Listener', '什么声音都逃不过', 'No sound gets past these ears', 'sound'),
  a('reflexes', '闪电反应王', 'Lightning Reflexes', '独角兽也骗不到', 'Too quick for the unicorn', 'says'),
  a('hunter', '寻宝大师', 'Treasure Hunter', '总能找到宝贝', 'Finds treasure anywhere', 'hunt'),
  a('comedian', '全家开心果', 'Family Comedian', '大家都指向了你', 'Everyone pointed at you', 'likely'),
  a('friend', '独角兽好朋友', "Unicorn's Best Friend", '魔法总是找到你', 'Magic always finds you'),
  a('magicstar', '魔法小明星', 'Little Magic Star', '最闪亮的小朋友', 'The brightest little one'),
  a('heart', '最暖心队员', 'Golden Heart', '让每个人都很温暖', 'Makes everyone feel warm'),
  a('explorer', '圣诞探险家', 'Christmas Explorer', '勇敢尝试每一个挑战', 'Tried every challenge'),
  a('snowflake', '雪花之星', 'Snowflake Star', '独一无二，闪闪发光', 'One of a kind'),
  a('helper', '圣诞小助手', "Santa's Little Helper", '总是愿意帮忙', 'Always ready to help'),
];
