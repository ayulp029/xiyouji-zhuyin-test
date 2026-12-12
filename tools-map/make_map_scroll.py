#!/usr/bin/env python3
"""產生占位大地圖 img/map-scroll.svg（1080x3240）。路徑點讀 data.js 的 MAP_ROAD，與遊戲一致。
用法：python3 tools-map/make_map_scroll.py"""
import re, random, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
d = (root/'data.js').read_text()
road = eval(re.search(r'const MAP_ROAD=(\[\[.*?\]\]);', d).group(1))
at = eval(re.search(r'const MAP_STATIONS_AT=(\[.*?\]);', d).group(1))
W, H = 1080, 3240
pts = [(x*W/100, y*H/100) for x, y in road]
def smooth(p):  # Catmull-Rom -> cubic bezier
    out = f'M{p[0][0]:.0f},{p[0][1]:.0f}'
    for i in range(len(p)-1):
        p0 = p[max(i-1,0)]; p1 = p[i]; p2 = p[i+1]; p3 = p[min(i+2,len(p)-1)]
        c1 = (p1[0]+(p2[0]-p0[0])/6, p1[1]+(p2[1]-p0[1])/6)
        c2 = (p2[0]-(p3[0]-p1[0])/6, p2[1]-(p3[1]-p1[1])/6)
        out += f' C{c1[0]:.0f},{c1[1]:.0f} {c2[0]:.0f},{c2[1]:.0f} {p2[0]:.0f},{p2[1]:.0f}'
    return out
path = smooth(pts)
random.seed(7)
deco = []
def mountain(x, y, s, c='#b9a77a'):
    deco.append(f'<path d="M{x-s},{y} L{x-s*.2},{y-s*1.1} L{x+s*.15},{y-s*.6} L{x+s*.5},{y-s*1.3} L{x+s*1.1},{y} Z" fill="{c}" opacity=".55" stroke="#8a7648" stroke-width="3"/>')
def tree(x, y, s):
    deco.append(f'<circle cx="{x}" cy="{y-s}" r="{s}" fill="#9db56a" opacity=".7"/><rect x="{x-s*.12}" y="{y-s*.2}" width="{s*.24}" height="{s*.5}" fill="#7a5a30" opacity=".7"/>')
def cloud(x, y, s):
    deco.append(f'<g fill="#fffaf0" opacity=".8"><ellipse cx="{x}" cy="{y}" rx="{s}" ry="{s*.4}"/><ellipse cx="{x+s*.5}" cy="{y-s*.2}" rx="{s*.6}" ry="{s*.4}"/><ellipse cx="{x-s*.5}" cy="{y-s*.1}" rx="{s*.5}" ry="{s*.35}"/></g>')
def wave(x, y, s):
    deco.append(f'<path d="M{x-s},{y} q{s*.25},-{s*.3} {s*.5},0 t{s*.5},0 t{s*.5},0 t{s*.5},0" fill="none" stroke="#6fa8c8" stroke-width="6" stroke-linecap="round" opacity=".7"/>')
# 每站旁的簡單地標（x 放在路的另一側）
for i, k in enumerate(at):
    x, y = pts[k]; side = -1 if x > W/2 else 1; lx = x + side*300
    if i in (0, 1, 2, 6, 7, 8): mountain(lx, y+60, 150 if i != 8 else 190)
    if i in (3, 5): [tree(lx+dx, y+40+dy, 55) for dx, dy in ((0,0),(90,30),(-80,50))]
    if i in (4, 2): [wave(lx, y+dy, 160) for dy in (10, 60, 110)]
    if i == 9: [mountain(lx, y+80, 160), cloud(lx, y-120, 120)]
for _ in range(14): cloud(random.randint(60, W-60), random.randint(80, H-80), random.randint(60, 110))
for _ in range(60):
    x, y = random.randint(40, W-40), random.randint(60, H-60)
    if min((x-px)**2+(y-py)**2 for px, py in pts) > 160**2: tree(x, y, random.randint(18, 30)) if random.random() < .5 else wave(x, y, 40)
svg = f'''<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">
<defs>
<linearGradient id="p" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f7e4b0"/><stop offset=".5" stop-color="#f4dca0"/><stop offset="1" stop-color="#e9c98a"/></linearGradient>
<radialGradient id="v" cx=".5" cy=".5" r=".75"><stop offset=".6" stop-color="#8a5a1a" stop-opacity="0"/><stop offset="1" stop-color="#8a5a1a" stop-opacity=".45"/></radialGradient>
<filter id="rough"><feTurbulence type="fractalNoise" baseFrequency=".02" numOctaves="2" seed="3" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="8"/></filter>
</defs>
<rect width="{W}" height="{H}" fill="url(#p)"/>
<g>{''.join(deco)}</g>
<g filter="url(#rough)">
<path d="{path}" fill="none" stroke="#c8a060" stroke-width="64" stroke-linecap="round" stroke-linejoin="round" opacity=".55"/>
<path d="{path}" fill="none" stroke="#7a4a1c" stroke-width="9" stroke-linecap="round" stroke-dasharray="26 22"/>
</g>
<rect width="{W}" height="{H}" fill="url(#v)"/>
<rect x="14" y="14" width="{W-28}" height="{H-28}" fill="none" stroke="#8a5a1a" stroke-width="10" rx="24" opacity=".6"/>
</svg>'''
(root/'img'/'map-scroll.svg').write_text(svg)
print('ok', len(svg))
