"""v2.27.0 — نخلة مثمرة (المحاولة الثالثة، أقرب إلى النخيل الحقيقي).
ما يميز عذق النخل عن عنقود العنب:
- عرجون غليظ برتقالي يخرج من قلب التاج ويتقوّس إلى الخارج ثم يتدلى؛
- شماريخ طويلة رفيعة متوازية تتدلى كالمكنسة؛
- حبّات مستطيلة (الطول نحو ضعف العرض) مرصوصة على الشماريخ، متجهة إلى الأسفل؛
- لون واحد في العذق الواحد: بلح أصفر، أو بلح أحمر، أو رطب (رأس أصفر وطرف بنيّ شفاف).
المصدر يبقى كما هو؛ الناتج public/img/chinguetti-deco-v3.webp."""
import math, random, sys
import cairocffi as cairo
import numpy as np
from PIL import Image, ImageFilter

SRC = 'public/img/chinguetti-deco.webp'
OUT = 'public/img/chinguetti-deco-v3.webp'
W, H = 1440, 648
S = 3  # رسم بثلاثة أضعاف ثم تصغير، لنعومة أكبر
random.seed(11)

base = Image.open(SRC).convert('RGBA')
surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, W * S, H * S)
cr = cairo.Context(surf)
cr.scale(S, S)


def c(r, g, b, a=1.0): return (r / 255, g / 255, b / 255, a)


KINDS = {
    # (لون الرأس، لون الوسط، لون الطرف، ظل الجانب، لمعة)
    'yellow': ((236, 190, 58), (226, 172, 34), (206, 146, 20), (150, 96, 10), 0.55),
    'red': ((196, 66, 40), (170, 38, 26), (138, 26, 18), (86, 14, 10), 0.45),
    'rutab': ((228, 176, 52), (150, 82, 30), (78, 38, 16), (52, 24, 10), 0.35),
}


def date(x, y, ang, w, h, kind, shade):
    """حبّة مستطيلة رأسها إلى الأعلى (x,y = موضع القمع)."""
    top, mid, tip, side, gl = KINDS[kind]
    cr.save(); cr.translate(x, y); cr.rotate(ang)
    # شكل الحبة : بيضوي مستطيل، أعرض قليلا قرب الطرف
    cr.move_to(0, 0)
    cr.curve_to(w * 0.62, 0, w * 0.58, h * 0.78, 0, h)
    cr.curve_to(-w * 0.58, h * 0.78, -w * 0.62, 0, 0, 0)
    cr.close_path()
    g = cairo.LinearGradient(0, 0, 0, h)
    if kind == 'rutab':
        r = random.uniform(0.35, 0.75)  # نسبة الجزء المترطّب من جهة الطرف
        g.add_color_stop_rgba(0, *c(*top))
        g.add_color_stop_rgba(max(0.05, 1 - r - 0.08), *c(*top))
        g.add_color_stop_rgba(min(0.95, 1 - r + 0.1), *c(*mid))
        g.add_color_stop_rgba(1, *c(*tip))
    else:
        g.add_color_stop_rgba(0, *c(*top)); g.add_color_stop_rgba(0.55, *c(*mid)); g.add_color_stop_rgba(1, *c(*tip))
    cr.set_source(g); cr.fill_preserve()
    # ظل جانبي (الضوء من اليسار أعلى)
    sg = cairo.LinearGradient(-w * 0.5, 0, w * 0.5, 0)
    sg.add_color_stop_rgba(0, 1, 1, 1, 0.0); sg.add_color_stop_rgba(0.55, 0, 0, 0, 0.0); sg.add_color_stop_rgba(1, *c(*side, 0.55))
    cr.set_source(sg); cr.fill_preserve()
    if shade: cr.set_source_rgba(0.08, 0.04, 0.01, shade); cr.fill_preserve()
    cr.new_path()
    # لمعة طولية رفيعة
    cr.save(); cr.translate(-w * 0.18, h * 0.42); cr.scale(w * 0.09, h * 0.26); cr.arc(0, 0, 1, 0, 2 * math.pi); cr.restore()
    cr.set_source_rgba(1, 1, 0.95, gl * (1 - shade * 1.5)); cr.fill()
    # القمع (الكأس) الصغير
    cr.save(); cr.scale(w * 0.26, h * 0.07); cr.arc(0, 0.4, 1, 0, 2 * math.pi); cr.restore()
    cr.set_source_rgba(*c(232, 196, 96, 0.95)); cr.fill()
    cr.restore()


def bezier(p0, p1, p2, p3, t):
    u = 1 - t
    return (u**3 * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t**3 * p3[0],
            u**3 * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t**3 * p3[1])


def bunch(root, bend, hub, kind, length, width, nstr=9, dw=4.4, dh=8.2):
    """عذق : عرجون من root عبر bend إلى hub، ثم شماريخ متدلية بطول length وعرض width."""
    # العرجون : شريط غليظ مسطّح بلونين
    cr.set_line_cap(cairo.LINE_CAP_ROUND)
    for lw, col in ((5.6, c(132, 78, 20, 0.95)), (4.2, c(220, 150, 50)), (1.4, c(246, 196, 110, 0.9))):
        cr.set_line_width(lw); cr.set_source_rgba(*col)
        cr.move_to(*root); cr.curve_to(bend[0], bend[1], bend[0] + (hub[0] - bend[0]) * 0.5, hub[1] - 6, *hub); cr.stroke()
    strands = []
    for i in range(nstr):
        f = (i + 0.5) / nstr - 0.5                      # -0.5 .. 0.5
        L = length * (1 - 0.55 * (2 * abs(f)) ** 1.6) * random.uniform(0.9, 1.06)
        x0 = hub[0] + f * 6
        p0 = (x0, hub[1])
        p1 = (hub[0] + f * width * 0.7, hub[1] + L * 0.12)
        p2 = (hub[0] + f * width * 1.0 + random.uniform(-2, 2), hub[1] + L * 0.5)
        p3 = (hub[0] + f * width * 0.95 + random.uniform(-3, 3), hub[1] + L)
        back = abs(f) < 0.28 and i % 2 == 0
        strands.append((p0, p1, p2, p3, L, back, f))
    # الشماريخ الخلفية أولا ثم الأمامية
    for p0, p1, p2, p3, L, back, f in sorted(strands, key=lambda s: not s[5]):
        cr.set_line_width(1.0); cr.set_source_rgba(*c(206, 140, 46, 0.95))
        cr.move_to(*p0); cr.curve_to(*p1, *p2, *p3); cr.stroke()
        n = int(L / (dh * 0.8))
        for j in range(n):
            t = 0.12 + 0.88 * (j + 0.5) / n
            x, y = bezier(p0, p1, p2, p3, t)
            side = -1 if j % 2 else 1
            ang = side * random.uniform(0.25, 0.55) + f * 0.35   # الحبة تتدلى مائلة قليلا عن الشمراخ
            sc = random.uniform(0.92, 1.08)
            date(x + side * 1.2, y, ang, dw * sc, dh * sc, kind, 0.30 if back else (0.12 if j % 3 == 0 else 0.0))


# أربعة أعذاق تحت قلب التاج، ظاهرة فوق بطاقة التاريخ (تغطي الصورة من y≈339)
# بلح أصفر (يسار)، رطب، بلح أحمر، رطب (يمين)
bunch((176, 252), (164, 254), (158, 272), 'yellow', 62, 52)
bunch((206, 262), (199, 266), (196, 282), 'rutab', 52, 40, 8)
bunch((236, 254), (250, 256), (256, 270), 'red', 62, 50)
bunch((268, 248), (284, 250), (292, 266), 'rutab', 54, 42, 8)

surf.flush()
buf = np.frombuffer(surf.get_data(), np.uint8).reshape(H * S, W * S, 4).copy()
a = buf[..., 3:4].astype(np.float32)
rgb = np.where(a > 0, buf[..., :3][..., ::-1].astype(np.float32) * 255 / np.maximum(a, 1), 0)
layer = Image.fromarray(np.concatenate([rgb, a], -1).clip(0, 255).astype(np.uint8), 'RGBA').resize((W, H), Image.LANCZOS)
layer = layer.filter(ImageFilter.GaussianBlur(0.3))
# ظلّ ناعم تحت الأعذاق
al = np.array(layer)[..., 3].astype(np.float32)
sh = np.zeros((H, W, 4), np.uint8); sh[..., 3] = (np.roll(np.roll(al, 3, 0), 2, 1) * 0.35).clip(0, 255).astype(np.uint8)
shadow = Image.fromarray(sh, 'RGBA').filter(ImageFilter.GaussianBlur(2))
out = base.copy(); out.alpha_composite(shadow); out.alpha_composite(layer)
# السعف الأخضر الأصلي فوق منبت العراجين، لتبدو خارجة من قلب التاج
o = np.array(base).astype(np.int16)
green = (o[..., 1] > o[..., 0] + 6) & (o[..., 1] > o[..., 2] + 25) & (o[..., 3] > 200)
yy = np.arange(H)[:, None]; xx = np.arange(W)[None, :]
mask = green & (yy < 258) & (xx > 140) & (xx < 310)
res = np.array(out); res[mask] = np.array(base)[mask]
img = Image.fromarray(res, 'RGBA')
img.save(OUT, 'WEBP', quality=90, method=6)
bg = Image.new('RGBA', img.size, (246, 241, 228, 255)); bg.alpha_composite(img)
bg.crop((60, 160, 380, 380)).resize((960, 660), Image.LANCZOS).convert('RGB').save('/home/claude/tests/palm_v3_zoom.png')
print('ok', OUT)
