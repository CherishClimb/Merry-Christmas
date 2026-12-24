"""Subset the two OFL storybook fonts to the characters this game uses.

Usage: pip install fonttools brotli
       python scripts/subset-fonts.py LXGWWenKai-Medium.ttf Alegreya.ttf
Run again after adding Chinese text. Anything missing falls back to the device font.
"""
import glob, os, sys
from fontTools import subset
root = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
text = '，。！？：；、“”‘’（）《》【】…—·～' + ''.join(open(f, encoding='utf8').read() for f in glob.glob(root + '/src/**/*.ts*', recursive=True))
han = {ch for ch in text if ord(ch) > 0x2E7F}
# Common family words and surnames, so typed names usually match the display font too.
han |= set('爸妈爷奶外公婆姥叔伯姑姨舅哥姐弟妹宝贝小大乐安明天晨雨雪欣怡佳美丽文静梦思雅涵子轩浩宇杰俊伟强芳娜敏燕玲辉磊洋勇军涛超鹏飞王李张刘陈杨黄赵吴周徐孙马朱胡郭何高林罗郑梁谢宋唐许韩冯邓曹彭曾肖田董袁潘蒋蔡余杜叶程苏魏吕丁任沈姚卢姜崔钟谭陆汪范金石廖贾夏韦付方白邹孟熊秦邱江尹薛闫段雷侯龙史陶黎贺顾毛郝龚邵万钱严')
os.makedirs(root + '/src/fonts', exist_ok=True)
def run(src, out, chars, **kw):
    o = subset.Options(); o.flavor = 'woff2'; o.layout_features = ['*']
    f = subset.load_font(src, o); s = subset.Subsetter(o); s.populate(unicodes=chars); s.subset(f); subset.save_font(f, root + '/src/fonts/' + out, o)
    print(out, os.path.getsize(root + '/src/fonts/' + out) // 1024, 'KB')
run(sys.argv[1], 'wenkai.woff2', [ord(c) for c in han])
run(sys.argv[2], 'alegreya.woff2', [*range(0x20, 0x17F), 0x2013, 0x2014, 0x2018, 0x2019, 0x201C, 0x201D, 0x2026, 0xD7])
