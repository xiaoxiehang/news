#!/usr/bin/env python3
"""换行预检：模拟 generate_xhs_tutorial_cards.py 的实际换行逻辑。
检查：技巧卡标题≤2行；每条目(scene/user/ai/warn)在 37/35/32 三档字号下
均≤4行、无行首标点、末行≥4字；封面 kicker 1行、标题总≤3行、技巧标题≤2行；
末页金句≤3行、提问≤3行、收藏按钮不超宽。"""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from generate_xhs_tutorial_cards import _wrap2 as gen_wrap2
from generate_xhs_cards import W, H
import xhs_light as xl
from PIL import Image, ImageDraw

NO_START = set('，。！？；：、」』）】”’%·…—')

spec = json.load(open(sys.argv[1], encoding='utf-8'))
img = Image.new('RGB', (W, H))
d = ImageDraw.Draw(img)
problems = []


def check(label, lines, max_lines, min_last=4):
    if len(lines) > max_lines:
        problems.append(f'{label}: {len(lines)}行>上限{max_lines}行: {lines}')
    if lines and lines[0] and lines[0][0] in NO_START:
        problems.append(f'{label}: 行首标点: {lines}')
    for ln in lines[1:]:
        if ln and ln[0] in NO_START:
            problems.append(f'{label}: 行首标点: {lines}')
    if len(lines) >= 2 and len(lines[-1].strip()) < min_last:
        problems.append(f'{label}: 末行孤字({len(lines[-1].strip())}字): {lines}')


# 封面
kl = gen_wrap2(d, spec['kicker'], xl.fs(48), W - 280)[:1]
check('封面kicker', gen_wrap2(d, spec['kicker'], xl.fs(48), W - 280), 1)
tl = []
for t in spec['title_lines']:
    tl.extend(gen_wrap2(d, t, xl.fs(92), W - 280))
check('封面标题', tl, 3)
for i, t in enumerate(spec['tips']):
    check(f'封面技巧{i+1}', gen_wrap2(d, t['title'], xl.fr(40), W - 280 - 90), 2)

# 技巧卡：三档字号逐档验
for idx, tip in enumerate(spec['tips']):
    for tsize, bsize in [(60, 37), (56, 35), (52, 32)]:
        f_title, f_b = xl.fs(tsize), xl.fr(bsize)
        check(f'卡{idx+1}标题@{tsize}',
              xl.wrap2(d, tip['title'], f_title, W - 280), 2)
        for key in ('scene', 'user', 'ai', 'warn'):
            lines = xl.wrap_first(d, tip[key], f_b, W - 280 - 60, W - 280 - 60)
            check(f'卡{idx+1} {key}@{bsize}', lines, 4)

# 末页
check('末页金句', gen_wrap2(d, spec['jinju'], xl.fs(48), W - 280), 3)
check('末页提问', gen_wrap2(d, spec['question'], xl.fr(40), W - 280), 3)
tw = d.textlength(spec.get('fav_text', ''), font=xl.fs(40))
if tw + 68 > W - 96:
    problems.append(f'末页收藏按钮超宽: {tw + 68:.0f}px')

if problems:
    print(f'发现 {len(problems)} 个问题：')
    for p in problems:
        print(' -', p)
    sys.exit(1)
print('预检通过：三档字号均无截断/行首标点/末行孤字')
