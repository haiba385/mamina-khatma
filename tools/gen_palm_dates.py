"""v2.26.1 — نخلة مثمرة : رسم عراجين البلح والرطب تحت سعف النخلة في chinguetti-deco.webp.
الأصل يبقى كما هو؛ الناتج public/img/chinguetti-deco-v2.webp.
الرسم بـ cairo (مضاد للتعرّج)، ثم يُعاد السعف الأخضر الأصلي فوق أعلى العراجين لتبدو خلفه."""
import math, random
import cairocffi as cairo
import numpy as np
from PIL import Image

SRC = 'public/img/chinguetti-deco.webp'
OUT = 'public/img/chinguetti-deco-v2.webp'
W, H = 1440, 648
random.seed(7)

base = Image.open(SRC).convert('RGBA')
surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, W, H)
cr = cairo.Context(surf)

def rgb(c): return tuple(v / 255 for v in c)

# الألوان : (قاعدة، ظل، لمعة) ؛ الرطب له لون رأسه (cap) وطرفه (tip)
BALAH_Y = ((228, 176, 50), (150, 98, 22), (252, 228, 150))
BALAH_R = ((172, 54, 36), (96, 24, 14), (232, 134, 100))
RUTAB = ((214, 150, 48), (74, 36, 18), (250, 214, 140))  # cap → tip


def stalk(p0, p1, p2, width, col=(222, 168, 62)):
    cr.set_line_cap(cairo.LINE_CAP_ROUND)
    cr.set_source_rgba(*rgb((120, 80, 26)), 0.9)
    cr.set_line_width(width + 2)
    cr.move_to(*p0); cr.curve_to(p1[0], p1[1], p1[0], p1[1], *p2); cr.stroke()
    cr.set_source_rgba(*rgb(col), 1)
    cr.set_line_width(width)
    cr.move_to(*p0); cr.curve_to(p1[0], p1[1], p1[0], p1[1], *p2); cr.stroke()


def date(x, y, ang, rx, ry, kind, dark=0.0):
    cr.save(); cr.translate(x, y); cr.rotate(ang)
    if kind == 'rutab':
        capc, tipc, hi = RUTAB
        ripe = random.uniform(0.35, 0.8)  # نسبة الجزء البنيّ من جهة الطرف
        g = cairo.LinearGradient(0, -ry, 0, ry)
        g.add_color_stop_rgba(0, *rgb(capc), 1)
        g.add_color_stop_rgba(max(0.0, 1 - ripe - 0.12), *rgb(capc), 1)
        g.add_color_stop_rgba(min(1.0, 1 - ripe + 0.08), *rgb(tipc), 1)
        g.add_color_stop_rgba(1, *rgb((52, 24, 12)), 1)
    else:
        bc, dc, hi = kind
        g = cairo.RadialGradient(-rx * 0.35, -ry * 0.35, 0.5, 0, 0, max(rx, ry) * 1.1)
        g.add_color_stop_rgba(0, *rgb(hi), 1)
        g.add_color_stop_rgba(0.45, *rgb(bc), 1)
        g.add_color_stop_rgba(1, *rgb(dc), 1)
    cr.save(); cr.scale(rx, ry); cr.arc(0, 0, 1, 0, 2 * math.pi); cr.restore()
    cr.set_source(g); cr.fill_preserve()
    if dark: cr.set_source_rgba(0.12, 0.06, 0.02, dark); cr.fill_preserve()
    cr.set_source_rgba(0.2, 0.1, 0.03, 0.28); cr.set_line_width(0.6); cr.stroke()
    # لمعة صغيرة
    cr.save(); cr.translate(-rx * 0.35, -ry * 0.4); cr.scale(rx * 0.28, ry * 0.22)
    cr.arc(0, 0, 1, 0, 2 * math.pi); cr.restore()
    cr.set_source_rgba(1, 1, 1, 0.45 if kind != 'rutab' else 0.3); cr.fill()
    # القِمع عند الرأس
    cr.set_source_rgba(*rgb((150, 110, 40)), 0.9)
    cr.arc(0, -ry * 0.95, rx * 0.22, 0, 2 * math.pi); cr.fill()
    cr.restore()


def bunch(attach, ctrl, hub, kinds, strands, length, width, rx=4.2, ry=7.4):
    """عرجون : ساق مقوّسة من attach إلى hub، ثم شماريخ متدلية تحمل الحبّات."""
    stalk(attach, ctrl, hub, 2.4, (196, 128, 42))
    items = []
    for i in range(strands):
        f = (i + 0.5) / strands - 0.5
        sx = hub[0] + f * width
        L = length * (1 - 0.45 * abs(f) * 2) * random.uniform(0.85, 1.05)
        top = (sx + random.uniform(-2, 2), hub[1] + 8 + abs(f) * 10)
        bot = (sx + f * 6 + random.uniform(-3, 3), hub[1] + 8 + L)
        cr.set_source_rgba(*rgb((206, 150, 60)), 0.95); cr.set_line_width(1.1)
        cr.move_to(*hub); cr.curve_to(hub[0] + f * width * 0.4, hub[1] + 4, top[0], top[1], bot[0], bot[1]); cr.stroke()
        k = int(L / (ry * 1.25))
        for j in range(k):
            t = (j + 0.6) / k
            x = top[0] + (bot[0] - top[0]) * t + random.uniform(-1.2, 1.2)
            y = top[1] + (bot[1] - top[1]) * t
            side = 1 if (i + j) % 2 else -1
            items.append((x + side * rx * 0.55, y, random.choice(kinds), abs(f) < 0.2 and random.random() < 0.5))
    random.shuffle(items)
    # الخلفية أولا (أغمق)، ثم الأمامية
    for x, y, kk, back in sorted(items, key=lambda p: (not p[3], p[1])):
        ang = random.uniform(-0.22, 0.22)
        sc = random.uniform(0.9, 1.08)
        date(x, y, ang, rx * sc, ry * sc, kk, 0.28 if back else 0.0)


# أربعة عراجين تتدلى من قلب التاج فوق السعف السفلي (إحداثيات الصورة الأصلية 1440×648)،
# أعلى من قاعدة التاج لتبقى ظاهرة فوق بطاقة التاريخ في الرأس (تغطي الصورة من y≈339)
bunch((196, 276), (160, 266), (150, 282), [BALAH_Y, BALAH_Y, BALAH_Y, BALAH_R], 8, 52, 36, 4.6, 8.0)
bunch((208, 282), (196, 280), (190, 290), ['rutab', 'rutab', 'rutab', BALAH_Y], 6, 46, 28, 4.6, 8.0)
bunch((226, 280), (246, 272), (252, 286), [BALAH_R, BALAH_R, BALAH_R, BALAH_Y], 8, 50, 36, 4.6, 8.0)
bunch((236, 276), (278, 264), (292, 280), ['rutab', 'rutab', BALAH_R], 6, 46, 28, 4.6, 8.0)

surf.flush()
buf = np.frombuffer(surf.get_data(), np.uint8).reshape(H, W, 4).copy()
# cairo: BGRA مضروب في الألفا → RGBA عادي
a = buf[..., 3:4].astype(np.float32)
rgbc = np.where(a > 0, buf[..., :3][..., ::-1].astype(np.float32) * 255 / np.maximum(a, 1), 0)
from PIL import ImageFilter
layer = Image.fromarray(np.concatenate([rgbc, a], -1).clip(0, 255).astype(np.uint8), 'RGBA').filter(ImageFilter.GaussianBlur(0.45))

# ظلّ خفيف تحت العراجين على الجذع
shadow = Image.new('RGBA', (W, H), (0, 0, 0, 0))
sh = np.array(layer)[..., 3].astype(np.float32) * 0.35
shadow_arr = np.zeros((H, W, 4), np.uint8); shadow_arr[..., 3] = np.roll(np.roll(sh, 3, 0), 2, 1).clip(0, 255).astype(np.uint8)
shadow = Image.fromarray(shadow_arr, 'RGBA')

out = base.copy()
out.alpha_composite(shadow)
out.alpha_composite(layer)

# إعادة السعف الأخضر الأصلي فوق أعلى العراجين (y < 372) لتبدو العراجين خلف الوريقات
o = np.array(base).astype(np.int16)
r, g, b, al = o[..., 0], o[..., 1], o[..., 2], o[..., 3]
green = (g > r + 6) & (g > b + 25) & (al > 200)
yy = np.arange(H)[:, None]; xx = np.arange(W)[None, :]
region = (yy < 274) & (xx > 120) & (xx < 300)
mask = green & region
res = np.array(out)
res[mask] = np.array(base)[mask]
Image.fromarray(res, 'RGBA').save(OUT, 'WEBP', quality=88, method=6)
Image.fromarray(res, 'RGBA').crop((20, 240, 460, 620)).resize((880, 760)).save('/home/claude/tests/palm_new_zoom.png')
print('ok', OUT)
