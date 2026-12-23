import type { Bi } from './types';
export type EventType = 'golden' | 'miracle' | 'santa' | 'family' | 'magic';
export const EVENTS: Record<EventType, { name: Bi; text: Bi; art: string }> = {
  golden: { name: ['黄金星星', 'Golden Star'], text: ['下一题的星星翻倍！', 'The next question is worth double stars!'], art: 'star' },
  miracle: { name: ['圣诞奇迹', 'Christmas Miracle'], text: ['每个人都得到 1 颗星！', 'Everyone receives 1 bonus star!'], art: 'snowflake' },
  santa: { name: ['圣诞老人的惊喜', "Santa's Surprise"], text: ['一位幸运的朋友可以打开魔法礼物', 'One lucky player opens a magical present'], art: 'present' },
  family: { name: ['全家挑战', 'Family Challenge'], text: ['一起完成，每个人得 2 颗星！', 'Do it together and everyone gets 2 stars!'], art: 'heart' },
  magic: { name: ['独角兽魔法', 'Unicorn Magic'], text: ['下一个答对的人会召唤彩虹庆典', 'The next correct answer calls a rainbow celebration'], art: 'rainbow' },
};
export const FAMILY_CHALLENGES: Bi[] = [
  ['一起笑十秒钟，越大声越好！', 'Laugh together for ten seconds, as loudly as you can!'],
  ['手拉手，一起唱一句圣诞歌！', 'Hold hands and sing one line of a Christmas song!'],
  ['每个人给旁边的人一个夸奖！', 'Give the person next to you a compliment!'],
  ['大家一起学企鹅拍翅膀！', 'Flap like a whole family of penguins!'],
  ['用手臂一起做一道人浪！', 'Make a wave with your arms, one after another!'],
  ['一起小声数到五，再大喊「圣诞快乐」！', 'Whisper to five together, then shout "Merry Christmas"!'],
  ['来一个全家大拥抱！', 'Have one big family hug!'],
  ['一起做最滑稽的鬼脸，保持五秒！', 'Pull your funniest faces together for five seconds!'],
];
