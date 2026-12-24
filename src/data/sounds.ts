import type { SoundItem } from './types';

/** Audio lives in public/sounds under neutral names (see SOUND_FILE), sources are listed in public/sounds/CREDITS.md */
const s = (id: string, zh: string, en: string, hz: string, he: string, art = id): SoundItem =>
  ({ id, answer: [zh, en], hint: [hz, he], art });

export const SOUNDS: SoundItem[] = [
  s('cat', '小猫', 'A cat', '它爱追毛线球', 'It loves chasing balls of yarn'),
  s('dog', '小狗', 'A dog', '它见到你会摇尾巴', 'It wags its tail when it sees you'),
  s('cow', '奶牛', 'A cow', '它给我们牛奶', 'It gives us milk'),
  s('pig', '小猪', 'A pig', '它有一条卷卷的尾巴', 'It has a curly tail'),
  s('duck', '鸭子', 'Ducks', '它走路摇摇摆摆', 'It waddles when it walks'),
  s('horse', '马', 'A horse', '它跑得很快', 'It can gallop very fast'),
  s('elephant', '大象', 'An elephant', '它有长长的鼻子', 'It has a very long nose'),
  s('rooster', '公鸡', 'A rooster', '它每天早上叫大家起床', 'It wakes everyone up in the morning'),
  s('sheep', '绵羊', 'Sheep', '它的毛可以织围巾', 'Its wool can become a scarf'),
  s('lion', '狮子', 'A lion', '它是动物之王', 'The king of the animals'),
  s('bird', '小鸟', 'A bird', '它住在树上', 'It lives in a tree'),
  s('frog', '青蛙', 'A frog', '它是绿色的，会跳', 'It is green and jumps'),
  s('sleighbells', '圣诞雪橇铃', 'Christmas sleigh bells', '有人坐着雪橇来了', 'Somebody is arriving by sleigh'),
  s('churchbells', '教堂钟声', 'Church bells', '它住在高高的塔上', 'They live in a tall tower'),
  s('paper', '揉包装纸', 'Crumpling wrapping paper', '拆完礼物后满地都是', 'It covers the floor after presents'),
  s('present', '拆礼物', 'Opening a present', '圣诞节最期待的时刻', 'The best moment of Christmas'),
  s('doorbell', '门铃', 'A doorbell', '有客人来了', 'A guest is here'),
  s('knock', '敲门', 'Knocking on a door', '咚咚咚，谁呀？', 'Who could that be?'),
  s('carhorn', '汽车喇叭', 'A car horn', '马路上能听到', 'You hear it on the road'),
  s('train', '火车', 'A train', '它在轨道上跑', 'It runs on rails'),
  s('airplane', '飞机', 'An airplane', '抬头看看天空', 'Look up at the sky'),
  s('clock', '时钟', 'A ticking clock', '它有手却没有手指', 'It has hands but no fingers'),
  s('rain', '下雨', 'Rain', '记得带伞', 'Bring an umbrella'),
  s('thunder', '打雷', 'Thunder', '先看到闪光，再听到它', 'First a flash, then this'),
  s('waves', '海浪', 'Ocean waves', '夏天在沙滩上', 'Think of summer on the beach'),
  s('toothbrush', '刷牙', 'Brushing teeth', '睡觉前要做的事', 'You do this before bed'),
  s('sneeze', '打喷嚏', 'A sneeze', '祝你健康！', 'Bless you!'),
  s('snore', '打呼噜', 'Snoring', '晚饭后沙发上常有', 'Often heard on the sofa after dinner'),
  s('laugh', '哈哈大笑', 'Laughing', '听到好笑的笑话时', 'After a very good joke'),
  s('fart', '放屁', 'A funny fart', '不是我！', 'It was not me!'),
  s('toilet', '冲马桶', 'A toilet flushing', '记得洗手', 'Remember to wash your hands'),
  s('crunch', '吃薯片', 'Eating crunchy potato chips', '又香又脆的零食', 'A very crispy snack'),
  s('fire', '壁炉柴火', 'A crackling fire', '冬天里让人暖暖的', 'It keeps you cosy in winter'),
  s('fireworks', '烟花', 'Fireworks', '新年夜的天空', 'The sky on New Year\'s Eve'),
  s('applause', '鼓掌', 'Applause', '表演结束时', 'At the end of a great show'),
  s('alarm', '闹钟', 'An alarm clock', '还想再睡五分钟', 'Just five more minutes, please'),
];

/** File names say nothing about the sound, so nobody can read the answer anywhere. The list is in public/sounds/CREDITS.md. */
export const SOUND_FILE: Record<string, string> = { cat: 's05', dog: 's12', cow: 's19', pig: 's26', duck: 's33', horse: 's04', elephant: 's11', rooster: 's18', sheep: 's25', lion: 's32', bird: 's03', frog: 's10', sleighbells: 's17', churchbells: 's24', paper: 's31', present: 's02', doorbell: 's09', knock: 's16', carhorn: 's23', train: 's30', airplane: 's01', clock: 's08', rain: 's15', thunder: 's22', waves: 's29', toothbrush: 's36', sneeze: 's07', snore: 's14', laugh: 's21', fart: 's28', toilet: 's35', crunch: 's06', fire: 's13', fireworks: 's20', applause: 's27', alarm: 's34' };
/** Evens out how loud the recordings feel (measured after ITU-R BS.1770, target -16 LUFS). */
export const SOUND_GAIN: Record<string, number> = { cat: 0.95, dog: 0.94, cow: 0.92, pig: 0.91, duck: 0.99, horse: 0.94, elephant: 0.93, rooster: 0.93, sheep: 1.04, lion: 0.93, bird: 0.97, frog: 1.12, sleighbells: 1.01, churchbells: 0.97, paper: 1.26, present: 1.9, doorbell: 0.94, knock: 0.89, carhorn: 0.95, train: 0.95, airplane: 0.79, clock: 1.9, rain: 1.1, thunder: 0.93, waves: 0.94, toothbrush: 0.98, sneeze: 0.93, snore: 0.93, laugh: 0.94, fart: 1.22, toilet: 0.92, crunch: 1.55, fire: 0.82, fireworks: 0.93, applause: 1.04, alarm: 0.95 };
