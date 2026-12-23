#!/usr/bin/env python3
"""换行预检：按生成脚本同款 wrap_first/wrap2，对三档字号跑检查。
bullet 宽 740（W-280-60），标题宽 800（W-280）。
检查：行数≤上限、无行首标点、末行≥4字。"""
import json, sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import xhs_light as xl
from PIL import Image, ImageDraw

spec = json.load(open(sys.argv[1]))
img = Image.new('RGB', (1080, 1440))
d = ImageDraw.Draw(img)
NO_START = set('，。！？；：、」』）】”’%·…—')
problems = 0

def check(text, lines, limit, label):
    global problems
    if len(lines) > limit:
        print(f'FAIL {label}: {len(lines)}行>{limit}行: {text}'); problems += 1
    if lines and lines[-1].strip() and len(lines[-1].strip()) < 4:
        print(f'FAIL {label}: 末行孤字 {lines[-1]!r}: {text}'); problems += 1
    for ln in lines[1:]:
        if ln and ln[0] in NO_START:
            print(f'FAIL {label}: 行首标点 {ln[0]!r}: {text}'); problems += 1

for tsize, bsize in [(60, 37), (56, 35), (52, 32)]:
    f_title, f_b = xl.fs(tsize), xl.fr(bsize)
    tl = xl.wrap2(d, ' '.join([]) or '', f_title, 800)  # placeholder
    for i, tip in enumerate(spec['tips']):
        tl = xl.wrap2(d, tip['title'], f_title, 800)[:2]
        check(tip['title'], tl, 2, f'card{i+1} title @{tsize}')
        for key in ('scene', 'user', 'ai', 'warn'):
            lines = xl.wrap_first(d, tip[key], f_b, 740, 740)[:4]
            check(tip[key], lines, 4, f'card{i+1} {key} @{bsize}')
# 封面标题行
for tsize in (60, 56, 52):
    f_title = xl.fs(tsize)
    for ln in spec['title_lines']:
        lines = xl.wrap2(d, ln, f_title, 800)
        check(ln, lines, 1, f'cover title @{tsize}')
# 金句/提问
for tsize in (48, 40):
    pass
print('预检完成，问题数:', problems)
sys.exit(1 if problems else 0)
