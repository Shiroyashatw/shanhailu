# 灰窯鎮配置圖（草稿第一步）：上北、一格＝遊戲裡一格（64×32 px）。只決定「什麼東西在哪、門朝哪、路怎麼走」。
from PIL import Image, ImageDraw, ImageFont
S = 18; CW, RH = 54, 40; MX, MY = 14, 40; F = ImageFont.truetype('/usr/share/fonts/opentype/unifont/unifont.otf', 16)
im = Image.new('RGB', (MX * 2 + CW * S + 250, MY + RH * S + 16), '#1d1a16'); d = ImageDraw.Draw(im)
COL = {'ground': '#6b6252', 'terrace': '#8d8878', 'road': '#b79f72', 'plaza': '#9a968c', 'bld': '#b0623a', 'gov': '#8a3f3a', 'kiln': '#d9822b', 'work': '#7a6a52', 'shack': '#5c5348', 'water': '#3f6a78', 'green': '#566638', 'wall': '#3a352e', 'waste': '#a8a294'}
def X(c): return MX + int(c * S)
def Y(r): return MY + int(r * S)
def R(c0, c1, r0, r1, k, text='', door=None, fg='#ffffff'):
    d.rectangle([X(c0), Y(r0), X(c1) - 1, Y(r1) - 1], fill=COL[k], outline='#1d1a16')
    if door:      # 門：亮黃粗線畫在開門那一面
        side, a, b = door
        if side == 's': d.rectangle([X(a), Y(r1) - 4, X(b), Y(r1) + 1], fill='#ffe14a')
        else: d.rectangle([X(c1) - 4, Y(a), X(c1) + 1, Y(b)], fill='#ffe14a')
    lines = text.split('\n'); y = (Y(r0) + Y(r1)) // 2 - 8 * len(lines)
    for t in lines: w = d.textlength(t, font=F); d.text(((X(c0) + X(c1)) // 2 - w // 2, y), t, font=F, fill=fg); y += 16
def dot(c, r, text): d.ellipse([X(c) - 4, Y(r) - 4, X(c) + 4, Y(r) + 4], fill='#ffe14a', outline='#1d1a16'); d.text((X(c) + 6, Y(r) - 8), text, font=F, fill='#ffe14a')
R(0, CW, 0, RH, 'ground'); R(0, CW, 0, 12.5, 'terrace')
# ---- 路 ----
R(0, CW, 23, 25.5, 'road', '大街（官道）'); R(32, 34.5, 25.5, 40, 'road'); R(14, 16, 25.5, 38, 'road', '西\n巷', fg='#3a352e'); R(34.5, 54, 36, 37.5, 'road', '後街', fg='#3a352e'); R(13.2, 14.8, 11, 23, 'road', '石\n階', fg='#3a352e')
R(27, 39.5, 13, 23, 'waste', ''); R(39.5, 41, 7.5, 14, 'road', '上\n料\n坡', fg='#3a352e')
# ---- 北坡窯場（高一階） ----
R(0, 6, 0, 5, 'water', '取土坑'); R(0, 9, 7, 12, 'shack', '窯工棚戶\n（煙囪比屋頂高）')
R(11, 16, 5, 11, 'bld', '窯神廟', ('s', 12.6, 14.4))
R(19, 22, 0, 12, 'kiln', '龍\n窯\n︵\n燒\n磚\n瓦\n︶', ('s', 19.6, 21.4)); R(23, 26, 2, 9, 'work', '晾\n坯\n棚')
R(28, 38.5, 4.5, 8, 'work', '石料堆、煤堆')
for c in (28, 31.75, 35.5): R(c, c + 3, 9, 13, 'kiln', '立窯', ('s', c + 0.7, c + 2.3))
R(42.5, 49.5, 3, 8, 'work', '成品場\n磚、瓦、缸、石灰袋'); R(50, 54, 0, 10, 'waste', '廢\n品\n坡', fg='#3a352e')
d.line([X(0), Y(12.5), X(1), Y(12.5)], fill='#3a352e', width=4)
for a, b in ((16, 19), (22, 27), (41, 54)): d.line([X(a), Y(12.5), X(b), Y(12.5)], fill=COL['wall'], width=4)
# ---- 大街北側（門朝南） ----
R(1, 13, 13, 22.5, 'bld', '石記鐵鋪\n（已做）', ('s', 6.4, 8.1)); R(15, 26, 15.5, 22.5, 'bld', '天星分號\n（已做，兩層）', ('s', 19.5, 21.5))
d.text((X(27.3), Y(14.2)), '窯前場：出灰口、灰車、', font=F, fill='#3a352e'); d.text((X(27.3), Y(15.2)), '石灰袋堆、老礦工', font=F, fill='#3a352e')
R(41.5, 52.5, 14.5, 22.5, 'gov', '鎮衙', ('s', 46.5, 48.5)); R(41.5, 45, 17, 22.5, 'gov', '班房\n、牢')
# ---- 大街南側 ----
R(1, 5, 28, 36, 'green', '藥\n圃'); R(6, 13, 27, 37, 'bld', '回春藥鋪\n（已做）', ('e', 30.5, 32.5))
R(17, 20.5, 28, 34, 'work', '馬\n棚'); R(21, 31, 27, 35, 'bld', '老窯客棧\n（兩層）', ('e', 30, 32))
R(36, 46.5, 27, 35, 'plaza', ''); d.text((X(39.4), Y(27.2)), '廣場', font=F, fill='#3a352e')
R(48, 53, 30.5, 35.5, 'bld', '皮匠鋪', ('s', 49.6, 51.2)); R(47, 53, 27.5, 29.5, 'work', '晾皮架')
R(36.5, 40, 33, 34.6, 'work', '攤'); R(41, 44.5, 33, 34.6, 'work', '攤'); R(1, 12, 38, 39.6, 'green', '菜圃'); R(36, 53, 38, 39.6, 'green', '菜圃、騾馬樁')
# ---- 土牆、出入口 ----
for seg in ([0, 39.8, 31.5, 39.8], [35, 39.8, 54, 39.8], [53.9, 12.5, 53.9, 23], [53.9, 25.5, 53.9, 39.8]): d.line([X(seg[0]), Y(seg[1]), X(seg[2]), Y(seg[3])], fill=COL['wall'], width=4)
d.text((X(0.2), Y(25.7)), '← 往官道驛站', font=F, fill='#ffffff'); d.text((X(35), Y(38.3)) if False else (X(26.3), Y(38.6)), '鎮口 ↓', font=F, fill='#ffffff'); d.text((X(47.2), Y(25.7)), '      東口 →', font=F, fill='#ffffff')
for c, r, t in ((45.6, 23.2, '委託板'), (38.5, 29.5, '井'), (43.5, 30.5, '說書人'), (37, 31.6, '乞兒'), (33.2, 20, '老礦工'), (8.6, 20.8, '鐵匠爐')): dot(c, r, t)
# ---- 一個遊戲畫面有多大（796×520）----
c0, r0 = 33, 24; P = [(c0 + 14.3, r0 + 1.9), (c0 + 1.9, r0 + 14.3), (c0 - 14.3, r0 - 1.9), (c0 - 1.9, r0 - 14.3)]
for i in range(4):
    (a, b), (e, f) = P[i], P[(i + 1) % 4]
    for k in range(0, 40, 2): d.line([X(a + (e - a) * k / 40), Y(b + (f - b) * k / 40), X(a + (e - a) * (k + 1) / 40), Y(b + (f - b) * (k + 1) / 40)], fill='#7fd4ff', width=2)
d.text((MX, 10), '灰窯鎮配置圖 草稿 v2（上北；一小格＝遊戲一格；鏡頭從右下往左上看，所以門只能開在南面或東面）', font=F, fill='#e6c15a')
lx = MX + CW * S + 16; ly = MY
for k, t in (('bld', '能進去的建築'), ('gov', '鎮衙（含班房、牢）'), ('kiln', '窯（火口朝南）'), ('work', '棚、堆場、攤子'), ('shack', '窯工棚戶'), ('road', '路'), ('plaza', '廣場'), ('terrace', '北坡（高一階）'), ('waste', '灰白的石灰地'), ('water', '水'), ('green', '菜圃、藥圃')):
    d.rectangle([lx, ly, lx + 16, ly + 16], fill=COL[k]); d.text((lx + 24, ly), t, font=F, fill='#ffffff'); ly += 24
d.rectangle([lx, ly + 6, lx + 16, ly + 11], fill='#ffe14a'); d.text((lx + 24, ly), '門', font=F, fill='#ffffff'); ly += 24
d.ellipse([lx + 4, ly + 4, lx + 12, ly + 12], fill='#ffe14a'); d.text((lx + 24, ly), '可以互動的人或物', font=F, fill='#ffffff'); ly += 24
d.line([lx, ly + 8, lx + 16, ly + 8], fill='#7fd4ff', width=2); d.text((lx + 24, ly), '一個遊戲畫面的範圍', font=F, fill='#ffffff'); ly += 24
d.line([lx, ly + 8, lx + 16, ly + 8], fill=COL['wall'], width=4); d.text((lx + 24, ly), '土牆、擋土牆', font=F, fill='#ffffff')
im.save('plan_v2.png'); print(im.size)
