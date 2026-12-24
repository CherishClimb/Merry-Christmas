import type { Bi } from '../data/types';
import { RIDDLES } from '../data/riddles';
import { ACTIONS } from '../data/actions';
import { TREASURES } from '../data/treasures';

export interface Opt { t: Bi; art?: string; /** A large emoji instead of a drawing. */ e?: string }
/** `opts[0]` is always the correct answer here; the order is shuffled when a round is planned. */
export interface Quiz { id: string; tier: 1 | 2 | 3; q: Bi; opts: Opt[]; show?: string[]; fx?: 'sil' | 'zoom' | 'mem' | 'sum' }
export interface Perform { id: string; text: Bi; seated: Bi }

const L: Record<string, string> = {
  dog: '小狗|Dog', cat: '小猫|Cat', cow: '奶牛|Cow', pig: '小猪|Pig', duck: '鸭子|Duck', horse: '马|Horse', elephant: '大象|Elephant', rooster: '公鸡|Rooster', sheep: '绵羊|Sheep', lion: '狮子|Lion', bird: '小鸟|Bird', frog: '青蛙|Frog', giraffe: '长颈鹿|Giraffe', snail: '蜗牛|Snail', butterfly: '蝴蝶|Butterfly', fish: '鱼|Fish', turtle: '乌龟|Turtle', owl: '猫头鹰|Owl', kangaroo: '袋鼠|Kangaroo', spider: '蜘蛛|Spider', penguin: '企鹅|Penguin', reindeer: '驯鹿|Reindeer', crocodile: '鳄鱼|Crocodile', shark: '鲨鱼|Shark', dinosaur: '恐龙|Dinosaur',
  snowman: '雪人|Snowman', santa: '圣诞老人|Santa Claus', gingerbread: '姜饼人|Gingerbread man', tree: '圣诞树|Christmas tree', present: '礼物|Present', snowflake: '雪花|Snowflake', stocking: '圣诞袜|Christmas stocking', bell: '铃铛|Bell', sleighbells: '雪橇铃|Sleigh bells', star: '星星|Star', heart: '爱心|Heart', rainbow: '彩虹|Rainbow',
  banana: '香蕉|Banana', apple: '苹果|Apple', cookie: '饼干|Cookie', egg: '鸡蛋|Egg', cake: '蛋糕|Cake', umbrella: '雨伞|Umbrella', moon: '月亮|Moon', ball: '球|Ball', bed: '床|Bed', ice: '冰|Ice', comb: '梳子|Comb', water: '水|Water', towel: '毛巾|Towel', clock: '时钟|Clock', candle: '蜡烛|Candle', shadow: '影子|Shadow', bottle: '瓶子|Bottle', book: '书|Book', mirror: '镜子|Mirror', stairs: '楼梯|Stairs', chair: '椅子|Chair', needle: '缝衣针|Sewing needle', piano: '钢琴|Piano', cloud: '云|Cloud', glove: '手套|Glove', name: '你的名字|Your name', hole: '洞|A hole', silence: '安静|Silence', footprints: '脚印|Footsteps', map: '地图|A map', sponge: '海绵|Sponge', echo: '回声|An echo', match: '火柴|The match', fire: '壁炉的火|Fireplace', stamp: '邮票|Postage stamp', train: '火车|Train', airplane: '飞机|Airplane', carhorn: '汽车|Car', toothbrush: '牙刷|Toothbrush', doorbell: '门铃|Doorbell', medal: '奖牌|Medal', rain: '下雨|Rain', thunder: '打雷|Thunder',
};
const two = (s: string): Bi => { const [a, b] = s.split('|'); return [a!, b!]; };
/** "comb" uses the picture and its name, "comb:zh|en" the picture with another name, "zh|en" is text only. */
const opt = (s: string): Opt => { if (L[s]) return { t: two(L[s]!), art: s }; const m = /^([a-z]+):(.+)$/.exec(s); return m ? { t: two(m[2]!), art: m[1] } : { t: two(s) }; };
const TIER = { easy: 1, family: 2, tricky: 3 } as const;

/** The original riddles, each with the right answer first and three playful wrong ones. */
const WRONG: Record<string, string[]> = {
  banana: ['banana', 'apple', 'cookie', 'moon'], snowman: ['snowman', 'santa', 'tree', 'penguin'], giraffe: ['giraffe', 'elephant', 'horse', 'turtle'], umbrella: ['umbrella', 'glove', 'book', 'bed'], elephant: ['elephant', 'fish', 'cat', 'penguin'],
  snail: ['snail', 'frog', 'spider', 'duck'], tree: ['tree', 'candle', 'stairs', 'giraffe'], santa: ['santa', 'gingerbread', 'snowman', 'reindeer'], moon: ['moon', 'ball', 'banana', 'clock'], penguin: ['penguin', 'owl', 'duck', 'rooster'], butterfly: ['butterfly', 'bird', 'snail', 'frog'], ball: ['ball', 'egg', 'cookie', 'cake'],
  dogcount: ['八条|Eight', '四条|Four', '六条|Six', '十条|Ten'], countstars: ['五颗|Five', '四颗|Four', '六颗|Six', '三颗|Three'], oddfruit: ['ball', 'apple', 'banana', 'cookie'], bed: ['bed', 'horse', 'piano', 'spider'], ice: ['ice', 'cookie', 'candle', 'ball'], fishswim: ['fish', 'cat', 'horse', 'rooster'], reindeer: ['reindeer', 'elephant', 'dog', 'snail'], present: ['present', 'cookie', 'book', 'clock'],
  comb: ['comb', 'crocodile', 'shark', 'dinosaur'], water: ['water', 'comb', 'mirror', 'egg'], towel: ['towel', 'umbrella', 'fire', 'mirror'], clock: ['clock', 'snowman', 'piano', 'book'], candle: ['candle', 'tree', 'giraffe', 'stairs'], shadow: ['shadow', 'dog', 'cat', 'cloud'], egg: ['egg', 'bottle', 'mirror', 'bell'], bottle: ['bottle', 'giraffe', 'clock', 'glove'], book: ['book', 'piano', 'owl', 'bell'], mirror: ['mirror', 'book', 'dog', 'clock'],
  stairs: ['stairs', 'ball', 'airplane', 'snail'], chair: ['chair', 'horse', 'giraffe', 'spider'], snowflake: ['snowflake', 'egg', 'apple', 'cookie'], stocking: ['stocking', 'glove', 'cookie', 'umbrella'], bell: ['bell', 'piano', 'owl', 'candle'], gingerbread: ['gingerbread', 'snowman', 'santa', 'reindeer'], needle: ['needle', 'fish', 'owl', 'candle'], piano: ['piano', 'penguin', 'cow', 'bell'], turtle: ['turtle', 'kangaroo', 'frog', 'elephant'], owl: ['owl', 'rooster', 'penguin', 'duck'], kangaroo: ['kangaroo', 'giraffe', 'elephant', 'cat'],
  patternnext: ['tree', 'star', 'bell', 'present'], oddanimal: ['fish:鱼，它没有腿|The fish, it has no legs', 'cat', 'dog', 'horse'], candles: ['五根|Five', '三根|Three', '四根|Four', '六根|Six'], spider: ['十二条|Twelve', '八条|Eight', '十条|Ten', '十四条|Fourteen'], cloud: ['cloud', 'butterfly', 'airplane', 'fish'], glove: ['glove', 'comb', 'stocking', 'snowman'],
  name: ['name', 'shadow', 'book', 'bed'], hole: ['hole', 'cookie', 'ball', 'snowman'], age: ['cake:你的年龄|Your age', 'airplane', 'stairs', 'moon'], silence: ['silence', 'egg', 'mirror', 'bell'], footsteps: ['footprints', 'cookie', 'present', 'candle'], map: ['map', 'mirror', 'cloud', 'moon:月亮上|The moon'], sponge: ['sponge', 'umbrella', 'bottle', 'glove'], echo: ['echo', 'mirror', 'shadow', 'owl'], tomorrow: ['calendar:明天|Tomorrow', 'train', 'santa', 'doorbell'],
  heavier: ['scale:一样重|They weigh the same', '羽毛|The feathers', '石头|The stones', '要看风有多大|It depends on the wind'], roosteregg: ['rooster:公鸡不会下蛋|Roosters do not lay eggs', '往左滚|To the left', '往右滚|To the right', '直接滚进煎锅|Straight into the frying pan'], applestake: ['两个|Two', '三个|Three', '五个|Five', '一个也没有|None'], matchfirst: ['match', 'candle', 'fire', '油灯|The lamp'], candlesleft: ['三根|Three', '七根|Seven', '十根|Ten', '一根也没有|None'], months: ['十二个月都有|All twelve', '只有一个|Only one', '四个|Four', '六个|Six'],
  raceplace: ['第二名|Second', '第一名|First', '第三名|Third', '最后一名|Last'], fishtank: ['十条|Ten', '八条|Eight', '两条|Two', '十二条|Twelve'], sisters: ['五个|Five', '八个|Eight', '四个|Four', '九个|Nine'], snowmanfear: ['fire:暖炉|A heater', 'glove', 'ball', 'book'], letterbox: ['stamp', 'airplane', 'map', 'train'],
};
const FULL: Record<string, Bi> = { // a few need the choices to make sense
  countstars: ['数一数，这里有几颗星星？', 'Count them! How many stars can you see?'],
};
const converted: Quiz[] = RIDDLES.filter(r => WRONG[r.id]).map(r => ({ id: r.id, tier: TIER[r.level], q: FULL[r.id] ?? r.q, opts: WRONG[r.id]!.map(opt), ...(r.show && !['oddfruit', 'oddanimal'].includes(r.id) ? { show: r.show } : {}) }));

const SHADOW: Bi = ['这是谁的影子？', 'Whose shadow is this?'], CLOSE: Bi = ['离得太近啦！这是什么？', 'That is very close! What is it?'], ODD: Bi = ['哪一个和其他的不一样？', 'Which one does not belong?'], MEMORY: Bi = ['刚才出现过哪一个？', 'Which one did you just see?'], GONE: Bi = ['哪一个刚才没有出现？', 'Which one was not there?'];
const sil = (id: string, ...w: string[]): Quiz => ({ id: `sil${id}`, tier: 1, q: SHADOW, fx: 'sil', show: [id], opts: [id, ...w].map(opt) });
const zoom = (id: string, ...w: string[]): Quiz => ({ id: `zoom${id}`, tier: 1, q: CLOSE, fx: 'zoom', show: [id], opts: [id, ...w].map(opt) });
const odd = (id: string, zh: string, en: string, ...w: string[]): Quiz => ({ id: `odd${id}`, tier: 1, q: ODD, opts: [opt(`${id}:${zh}|${en}`), ...w.map(opt)] });
const mem = (id: string, q: Bi, show: string[], ...o: string[]): Quiz => ({ id: `mem${id}`, tier: 2, q, fx: 'mem', show, opts: o.map(opt) });
const sum = (id: string, tier: 1 | 2 | 3, zh: string, en: string, show: string[], ...o: string[]): Quiz => ({ id: `sum${id}`, tier, q: [zh, en], fx: 'sum', show, opts: o.map(opt) });
const ask = (id: string, tier: 1 | 2 | 3, zh: string, en: string, ...o: string[]): Quiz => ({ id: `ask${id}`, tier, q: [zh, en], opts: o.map(opt) });

export const QUIZ: Quiz[] = [...converted,
  sil('elephant', 'horse', 'cow', 'pig'), sil('giraffe', 'horse', 'snail', 'duck'), sil('duck', 'rooster', 'owl', 'fish'), sil('umbrella', 'tree', 'bell', 'ice'), sil('kangaroo', 'cat', 'horse', 'frog'), sil('butterfly', 'bird', 'spider', 'fish'), sil('tree', 'candle', 'star', 'stairs'), sil('snail', 'turtle', 'frog', 'cookie'), sil('glove', 'bottle', 'bell', 'tree'), sil('turtle', 'snail', 'fish', 'sheep'), sil('airplane', 'train', 'bird', 'fish'), sil('stocking', 'glove', 'bell', 'bottle'),
  zoom('cat', 'dog', 'owl', 'sheep'), zoom('lion', 'horse', 'dog', 'reindeer'), zoom('cookie', 'ball', 'moon', 'cake'), zoom('clock', 'mirror', 'ball', 'medal'), zoom('snowman', 'egg', 'moon', 'sheep'), zoom('cow', 'pig', 'piano', 'penguin'), zoom('santa', 'gingerbread', 'snowman', 'reindeer'), zoom('present', 'book', 'stocking', 'ball'),
  odd('airplane', '飞机，它不是动物', 'The airplane, not an animal', 'cow', 'pig', 'horse'), odd('piano', '钢琴，它不能吃', 'The piano, you cannot eat it', 'apple', 'banana', 'cake'), odd('chair', '椅子，它不在天上', 'The chair, not in the sky', 'cloud', 'moon', 'rainbow'), odd('turtle', '乌龟，它没有羽毛', 'The turtle, it has no feathers', 'owl', 'duck', 'rooster'), odd('bed', '床，它不会开走', 'The bed, it goes nowhere', 'train', 'airplane', 'carhorn'), odd('banana', '香蕉，和圣诞节没关系', 'The banana, not very Christmassy', 'tree', 'stocking', 'santa'),
  mem('one', MEMORY, ['cat', 'star', 'umbrella', 'cake'], 'umbrella', 'glove', 'frog', 'train'), mem('two', MEMORY, ['bell', 'snowman', 'apple', 'fish'], 'snowman', 'santa', 'banana', 'owl'), mem('three', GONE, ['present', 'reindeer', 'moon', 'cookie'], 'candle', 'present', 'moon', 'cookie'), mem('four', GONE, ['dog', 'ball', 'tree', 'heart'], 'cat', 'dog', 'ball', 'tree'), mem('five', MEMORY, ['penguin', 'clock', 'chair', 'rainbow', 'egg'], 'clock', 'mirror', 'bed', 'duck'), mem('six', GONE, ['lion', 'glove', 'airplane', 'cake', 'star'], 'stocking', 'glove', 'lion', 'airplane'),
  sum('melt', 2, '看图猜一猜，会变成什么？', 'Picture puzzle: what do you get?', ['snowman', 'fire'], 'water:一滩水|A puddle', 'ice', 'cake', 'candle'), sum('storm', 1, '看图猜一猜，这时你需要什么？', 'Picture puzzle: what do you need now?', ['cloud', 'thunder', 'rain'], 'umbrella', 'towel', 'book', 'ball'), sum('night', 1, '看图猜一猜，接下来去哪里？', 'Picture puzzle: where do you go next?', ['toothbrush', 'moon'], 'bed', 'stairs', 'train', 'hole'), sum('santa', 1, '看图猜一猜，谁要来了？', 'Picture puzzle: who is coming?', ['sleighbells', 'reindeer', 'present'], 'santa', 'snowman', 'owl', 'pig'), sum('egg', 2, '看图猜一猜，等一等会怎样？', 'Picture puzzle: what happens after a while?', ['egg', 'clock'], 'rooster', 'frog', 'cookie', 'snail'), sum('birthday', 2, '看图猜一猜，这是什么日子？', 'Picture puzzle: what day is it?', ['cake', 'candle', 'present'], '生日|A birthday', '复活节|Easter', '新年|New Year', '星期一|Monday'),
  ask('legs', 2, '谁的腿最多？', 'Who has the most legs?', 'spider', 'horse', 'duck', 'cat'), ask('milk', 1, '谁给我们牛奶？', 'Who gives us milk?', 'cow', 'pig', 'owl', 'fish'), ask('slow', 1, '赛跑时谁会最后一个到？', 'Who would finish a race last?', 'snail', 'horse', 'dog', 'lion'), ask('tall', 1, '谁长得最高？', 'Who is the tallest?', 'giraffe', 'lion', 'sheep', 'pig'), ask('snowarms', 3, '一片雪花通常有几个角？', 'How many arms does a snowflake usually have?', '六个|Six', '四个|Four', '五个|Five', '九个|Nine'), ask('carrot', 2, '驯鹿最想吃雪人身上的什么？', 'What would a reindeer love to eat from a snowman?', '胡萝卜鼻子|The carrot nose', '帽子|The hat', '纽扣|The buttons', '围巾|The scarf'), ask('chimney', 2, '圣诞老人传说中从哪里进屋？', 'How does Santa get into the house in the stories?', '烟囱|Down the chimney', '冰箱|Through the fridge', '猫洞|Through the cat door', '洗衣机|Out of the washing machine'), ask('owlnight', 2, '谁最喜欢熬夜？', 'Who loves staying up all night?', 'owl', 'rooster', 'cow', 'butterfly'), ask('reindeernine', 3, '圣诞故事里，哪只驯鹿有红鼻子？', 'Which reindeer has a red nose in the Christmas story?', '鲁道夫|Rudolph', '闪电|Blitzen', '舞者|Dancer', '丘比特|Cupid'),
  { ...ask('rainbow', 3, '下雨的时候太阳出来了，天上会出现什么？', 'The sun comes out while it rains. What appears in the sky?', 'rainbow', 'snowman', 'moon', 'thunder'), show: ['rain'] },
];

const f = (id: string, zh: string, en: string, sz: string, se: string): Perform => ({ id, text: [zh, en], seated: [sz, se] });
/** Both families do these at the same time, in front of the video call. */
export const PERFORM: Perform[] = [
  f('daddytree', '把爸爸变成圣诞树！', 'Turn Daddy into a Christmas tree!', '坐着的人负责挂围巾和丝带', 'Seated players hand over scarves and ribbons'),
  f('funnypose', '摆一个最搞笑的圣诞全家福姿势！', 'Make the funniest family Christmas pose!', '坐着也能做最搞笑的脸', 'The funniest face works from a chair too'),
  f('makesanta', '把一位家人变成圣诞老人！', 'Turn a family member into Santa Claus!', '用枕头和围巾就可以', 'A cushion and a scarf will do'),
  f('penguins', '变成企鹅一家！', 'Be a family of penguins!', '坐着拍拍小翅膀', 'Flap your flippers from the chair'),
  f('humantree', '全家搭一棵人形圣诞树！', 'Make a human Christmas tree together!', '坐着的人当树顶的星星', 'Seated players are the star, arms up'),
  f('frozen', '全家一起冻住，像冰雕一样！', 'Everyone freezes like ice statues!', '坐着的冰雕也很美', 'Seated statues are lovely too'),
  f('bigreindeer', '一起变成一只搞笑的驯鹿！', 'Create one funny reindeer together!', '坐着的人做鹿角', 'Seated players make the antlers'),
  f('sleighride', '全家坐上雪橇，出发！', 'Everyone onto the sleigh and off we go!', '坐着的人来驾驶', 'Seated players drive the sleigh'),
  f('snowball', '打一场慢动作雪仗！', 'Have a slow-motion snowball fight!', '用看不见的雪球，坐着也能扔', 'Invisible snowballs only, throw from your seat'),
  f('choir', '用「喵」唱一句圣诞歌！', 'Sing a line of a Christmas song using only "meow"!', '坐着唱更动听', 'Sitting down makes you sing better'),
  f('train', '变成一列圣诞小火车，呜呜！', 'Become a Christmas train. Choo choo!', '坐着的人当火车头，负责鸣笛', 'Seated players are the engine and the whistle'),
  f('hugpile', '来一个超级大抱抱！', 'Make one giant family hug!', '大家到坐着的人身边来', 'Bring the hug to anyone who is seated'),
  f('meltall', '全家像雪人一样慢慢融化！', 'Everyone melts slowly like snowmen!', '坐着慢慢垂下肩膀', 'Let your shoulders melt while sitting'),
  f('band', '组一支圣诞乐队，演奏看不见的乐器！', 'Form a Christmas band with invisible instruments!', '坐着打鼓', 'Drum from your seat'),
  f('elves', '变成忙碌的小精灵，赶快包礼物！', 'Be busy elves wrapping presents!', '坐着打蝴蝶结', 'Tie the bows from your seat'),
  f('unicorns', '全家变成独角兽，优雅地走一圈！', 'Everyone becomes an elegant unicorn!', '用手做一个角就好', 'Just make a horn with your hands'),
  f('wavefar', '一起向另一个村庄的家人挥手、送飞吻！', 'Wave and blow kisses to the other village!', '坐着挥手也一样温暖', 'A seated wave is just as warm'),
  f('fashion', '圣诞时装秀！给小朋友戴上怪帽子！', 'Christmas fashion show! Put a silly hat on someone!', '坐着的人当评委，也要戴帽子', 'Seated judges need a hat too'),
  f('sleepy', '玩得太累了，全家一起打呼噜！', 'So much fun, so sleepy! Everybody snores together!', '这一题坐着最合适', 'Perfect for anyone sitting down'),
  f('surprise', '假装打开世界上最奇怪的礼物！', 'Pretend to open the strangest present ever!', '坐着拆礼物', 'Unwrap it from your seat'),
  f('hohoho', '全家一起大声「呵呵呵」！', 'The loudest family "Ho ho ho"!', '坐着也能震动屋顶', 'You can shake the roof from a chair'),
  f('snowmanbuild', '用一位家人堆一个雪人，加上鼻子和帽子！', 'Build a snowman out of a family member!', '坐着的雪人最稳', 'A seated snowman never falls over'),
  f('cats', '变成一窝怕冷的小猫！', 'Be a basket of chilly kittens!', '坐着喵喵叫', 'Meow from your seat'),
  f('robots', '变成包装礼物的机器人工厂！', 'Be a robot factory that packs presents!', '只动手臂也可以', 'Moving just your arms is fine'),
];
export const CLASSIC = [...ACTIONS, { id: 'icicle', text: ['像冰柱一样站直！', 'Stand as straight as an icicle!'] as Bi, seated: ['坐直就可以', 'Sitting up tall is fine'] as Bi }];

const h = (id: string, zh: string, en: string, tz?: string, te?: string) => ({ id, text: [zh, en] as Bi, tip: tz && te ? [tz, te] as Bi : undefined });
export const HUNT = [
  h('strangehat', '找出家里最奇怪的帽子', 'Find the strangest hat in the house', '没有帽子？什么都能当帽子！', 'No hat? Anything can be a hat!'), h('softer', '找一样比枕头还软的东西', 'Find something softer than a pillow'), h('beard', '找一样能当圣诞老人胡子的东西', "Find something that could become Santa's beard"),
  h('grandmalove', '找一样奶奶一定会喜欢的东西', 'Find something Grandma would love'), h('daddybought', '找一样爸爸买了却很少用的东西', 'Find something Daddy bought but rarely uses'), h('likereindeer', '找一样看起来像驯鹿的东西', 'Find something that looks like a reindeer'), h('funnydecor', '找出最好笑的圣诞装饰', 'Find the funniest Christmas decoration', '挂着的指一指就好，不要爬高', 'If it hangs up high, just point'),
  h('mummysecret', '找一样妈妈总是在找的东西', 'Find something Mummy is always looking for'), h('snowman', '找一样能给雪人穿的东西', 'Find something a snowman could wear'), h('elftool', '找一样小精灵会用的工具', 'Find something an elf would use as a tool', '不要尖的，不要锋利的', 'Nothing sharp or pointy'), h('mystery', '找一样另一家人猜不出用途的东西', 'Find something the other family cannot identify'), h('sleigh', '找一样能当雪橇的东西', 'Find something that could be a sleigh', '不用真的坐上去！', 'No need to sit on it!'),
  h('tinypresent', '找一样能当老鼠圣诞礼物的东西', 'Find a Christmas present for a mouse'), h('microphone', '找一样能当麦克风的东西', 'Find something that could be a microphone'),
  ...TREASURES.filter(t => !['hat', 'soft', 'grandma'].includes(t.id)),
];

/** Funny temporary titles for the person with the most votes. */
export const TITLES: Bi[] = [['圣诞传奇人物', 'Christmas Legend'], ['全场焦点', 'Star of the Moment'], ['大家都懂的那个人', 'We All Knew It'], ['调皮精灵队长', 'Captain of the Cheeky Elves'], ['雪花村和星光村共同认证', 'Officially Certified by Both Villages'], ['独角兽的头号嫌疑人', "The Unicorn's Number One Suspect"], ['年度最佳主角', 'Lead Role of the Year'], ['神秘姜饼大师', 'Grand Gingerbread Master'], ['驯鹿都点头同意', 'Even the Reindeer Agree'], ['圣诞老人特别关注', "On Santa's Special List"], ['闪亮小麻烦', 'Sparkly Little Troublemaker'], ['全家公认冠军', 'Family Champion by Vote']];

/** Questions about adults only, children only, or for the children to decide. All others are for everyone. */
const v = (cat: 'adults' | 'kids' | 'decide', id: string, zh: string, en: string) => ({ id, cat, q: [`谁最有可能${zh}？`, `Who is most likely to ${en}?`] as Bi });
export const VOTES = [
  v('adults', 'a_burn', '把圣诞饼干烤焦', 'burn the Christmas cookies'), v('adults', 'a_lego', '比小朋友更爱玩玩具', 'enjoy the toys more than the children do'), v('adults', 'a_lights', '花三个小时解开一串彩灯', 'spend three hours untangling the fairy lights'),
  v('adults', 'a_nap', '说「我只是闭一下眼睛」', 'say "I am only resting my eyes"'), v('adults', 'a_naughty', '小时候最调皮', 'have been the naughtiest child'), v('adults', 'a_manual', '不看说明书就开始组装', 'build something without reading the instructions'),
  v('adults', 'a_last', '圣诞前一天才买礼物', 'buy all the presents on the last day'), v('adults', 'a_disco', '在舞池里跳到最后', 'be the last one on the dance floor'), v('adults', 'a_santa', '扮演最像的圣诞老人', 'make the best Santa'), v('adults', 'a_sweets', '偷吃小朋友的糖果', "eat the children's sweets"),
  v('kids', 'k_president', '长大后当总统', 'become president one day'), v('kids', 'k_unicorn', '骑着独角兽去幼儿园', 'ride a unicorn to kindergarten'), v('kids', 'k_present', '第一个拆开礼物', 'open their presents first'), v('kids', 'k_icecream', '一次吃五个冰淇淋', 'eat five ice creams in a row'),
  v('kids', 'k_puddle', '把自己弄得全身是泥', 'come home covered in mud'), v('kids', 'k_santa', '说服圣诞老人多给一份礼物', 'talk Santa into one extra present'), v('kids', 'k_laugh', '让大家笑得停不下来', 'make everybody laugh the most'), v('kids', 'k_dino', '养一只小恐龙当宠物', 'keep a baby dinosaur as a pet'), v('kids', 'k_bed', '最不想上床睡觉', 'refuse to go to bed'), v('kids', 'k_space', '成为宇航员', 'become an astronaut'),
  v('decide', 'd_monster', '赶走床底下的怪兽', 'chase away the monster under the bed'), v('decide', 'd_story', '讲最好听的睡前故事', 'tell the best bedtime story'), v('decide', 'd_silly', '做最搞笑的鬼脸', 'pull the funniest face'), v('decide', 'd_castle', '搭最高的枕头城堡', 'build the biggest pillow castle'),
  v('decide', 'd_cuddle', '抱起来最舒服', 'be the best to cuddle'), v('decide', 'd_kid', '其实还是个小朋友', 'secretly still be a child'), v('decide', 'd_magic', '会真正的魔法', 'know real magic'), v('decide', 'd_snack', '藏着最好吃的零食', 'have the best secret snacks'), v('decide', 'd_animal', '变成一只小猫', 'turn into a kitten'), v('decide', 'd_tickle', '最怕痒', 'be the most ticklish'),
];
