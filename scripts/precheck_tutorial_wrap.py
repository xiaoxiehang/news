#!/usr/bin/env python3
"""换行预检：模拟 generate_xhs_tutorial_cards.py 的实际换行，逐条目核查。"""
import sys, os, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from generate_xhs_cards import _clean, W, H
import xhs_light as xl
from PIL import Image, ImageDraw

spec = json.load(open(sys.argv[1], encoding='utf-8'))
img = xl.bg()
d = ImageDraw.Draw(img)
NO_START = set('，。！？；：、」』）】”’%·…—')

problems = []
def check(text, lines, where):
    if len(lines) > 4:
        problems.append(f'{where}: {len(lines)}行超4行上限 -> {lines}')
    if lines and len(lines[-1].strip()) < 4:
        problems.append(f'{where}: 末行孤字({len(lines[-1].strip())}字) -> {lines}')
    for ln in lines[1:]:
        if ln and ln[0] in NO_START:
            problems.append(f'{where}: 行首标点 {ln[0]!r} -> {lines}')

for i, tip in enumerate(spec['tips']):
    bullets = [('scene', tip['scene']), ('user', tip['user']), ('ai', tip['ai']), ('warn', tip['warn'])]
    chosen = None
    for tsize, bsize in [(60, 37), (56, 35), (52, 32)]:
        f_title, f_b = xl.fs(tsize), xl.fr(bsize)
        tl = xl.wrap2(d, tip['title'], f_title, W - 280)[:2]
        bl = [xl.wrap_first(d, b, f_b, W - 280 - 60, W - 280 - 60)[:4] for _, b in bullets]
        tstep, bstep = tsize + 28, bsize + 29
        ch = (68 + len(tl) * tstep + 44 + sum(len(x) * bstep + 26 for x in bl) - 26 + 68)
        py = 150 + max(0, (H - 250 - ch) / 2)
        if py + ch <= H - 40:
            chosen = (tsize, bsize, tl, bl)
            break
    if not chosen:
        problems.append(f'卡{i+1}: 三档字号都放不下')
        continue
    tsize, bsize, tl, bl = chosen
    print(f'卡{i+1}: 字号档 title={tsize}/body={bsize}，标题{len(tl)}行')
    for (name, _), lines in zip(bullets, bl):
        print(f'  {name}({len(lines)}行): {lines}')
        check(_, lines, f'卡{i+1}/{name}')
    if len(tl) > 1:
        print(f'  标题换行: {tl}')

# 封面
f_kick, f_big = xl.fs(48), xl.fs(92)
from generate_xhs_tutorial_cards import _wrap2
kl = _wrap2(d, spec['kicker'], f_kick, W - 280)[:1]
tl = []
for t in spec['title_lines']:
    tl.extend(_wrap2(d, t, f_big, W - 280))
print(f'封面 kicker: {kl} 标题行: {tl}')
for ln in tl[1:]:
    if ln and ln[0] in NO_START:
        problems.append(f'封面标题行首标点: {tl}')
tip_ls = [_wrap2(d, t['title'], xl.fr(40), W - 280 - 90)[:2] for t in spec['tips']]
for i, ls in enumerate(tip_ls):
    print(f'封面技巧{i+1}: {ls}')
    check('', ls, f'封面技巧{i+1}')

# 末页
f_j, f_q = xl.fs(48), xl.fr(40)
jl = _wrap2(d, spec['jinju'], f_j, W - 280)[:3]
ql = _wrap2(d, spec['question'], f_q, W - 280)[:3]
print(f'末页金句: {jl}')
print(f'末页提问: {ql}')
print(f'收藏按钮: {spec.get("fav_text")} 宽度={d.textlength(spec.get("fav_text",""), font=xl.fs(40)):.0f} 上限={W-96-68:.0f}')
check('', jl, '末页金句')
check('', ql, '末页提问')

print()
print('问题数:', len(problems))
for p in problems:
    print(' -', p)
sys.exit(1 if problems else 0)
