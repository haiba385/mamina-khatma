#!/usr/bin/env python3
"""MAMINA-Khatma — génère public/theme-dark.css (mode nuit de toute l'application) à partir des règles de couleur
des feuilles style.css, style2.css, theme.css, theme-c.css. Chaque règle est reprise sous « html.dark » :
surfaces claires → surfaces sombres de même teinte (la hiérarchie carte/fond est conservée) ; textes sombres → textes clairs ;
couleurs saturées moyennes (boutons verts, or) inchangées. À relancer après toute modification des feuilles."""
import re, colorsys, sys, os
ROOT = os.path.join(os.path.dirname(__file__), '..', 'public')
FILES = ['style.css', 'style2.css', 'theme.css', 'theme-c.css', 'design.css']
PROPS_BG = ('background', 'background-color', 'background-image')
PROPS_FG = ('color', 'fill', 'stroke', '-webkit-text-fill-color', 'caret-color')
PROPS_BD = ('border', 'border-color', 'border-top', 'border-bottom', 'border-left', 'border-right', 'border-top-color', 'border-bottom-color', 'border-left-color', 'border-right-color', 'outline', 'outline-color', 'border-inline-start', 'border-inline-end', 'border-block-start', 'border-block-end')
SKIP_SEL = ('.reader.night', '.night ', 'html.dark', ':root', '@')
NAMED = {'#fff': '#ffffff', 'white': '#ffffff', 'black': '#000000', '#000': '#000000'}

def strip_comments(t): return re.sub(r'/\*.*?\*/', '', t, flags=re.S)

def parse(t, media=None, out=None):
    out = [] if out is None else out; i = 0; n = len(t)
    while i < n:
        j = t.find('{', i)
        if j < 0: break
        sel = t[i:j].strip()
        depth = 1; k = j + 1
        while k < n and depth:
            if t[k] == '{': depth += 1
            elif t[k] == '}': depth -= 1
            k += 1
        body = t[j + 1:k - 1]
        if sel.startswith('@media') or sel.startswith('@supports'): parse(body, sel, out)
        elif sel.startswith('@'): pass
        else: out.append((media, sel, body))
        i = k
    return out

VARS = {}
def collect_vars(rules):
    for media, sel, body in rules:
        if sel.strip() == ':root' and not media:
            for m in re.finditer(r'(--[\w-]+)\s*:\s*([^;]+)', body): VARS[m.group(1)] = m.group(2).strip()

def resolve(v, depth=0):
    if depth > 5: return v
    def rp(m):
        if m.group(1) in VARS: return resolve(VARS[m.group(1)], depth + 1)
        return m.group(0)
    return re.sub(r'var\((--[\w-]+)(?:\s*,\s*([^)]+))?\)', rp, v)

def hex2rgb(h):
    h = h.lstrip('#')
    if len(h) in (3, 4): h = ''.join(c * 2 for c in h[:3]) + (h[3] * 2 if len(h) == 4 else '')
    r, g, b = int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16); a = int(h[6:8], 16) / 255 if len(h) == 8 else 1
    return r / 255, g / 255, b / 255, a

def fmt(r, g, b, a):
    if a >= 0.999: return '#%02x%02x%02x' % (round(r * 255), round(g * 255), round(b * 255))
    return 'rgba(%d,%d,%d,%s)' % (round(r * 255), round(g * 255), round(b * 255), ('%.3f' % a).rstrip('0').rstrip('.'))

COLRE = re.compile(r'#[0-9a-fA-F]{8}\b|#[0-9a-fA-F]{6}\b|#[0-9a-fA-F]{3,4}\b|rgba?\([^)]*\)|\bwhite\b|\bblack\b')
def parse_col(s):
    s = NAMED.get(s.lower(), s)
    if s.startswith('#'): return hex2rgb(s)
    p = [x.strip() for x in s[s.find('(') + 1:-1].replace('/', ',').split(',')]
    if len(p) < 3: return None
    f = lambda x: float(x[:-1]) / 100 if x.endswith('%') else float(x) / 255
    return f(p[0]), f(p[1]), f(p[2]), (float(p[3][:-1]) / 100 if p[3].endswith('%') else float(p[3])) if len(p) > 3 else 1

def map_col(c, kind):
    pc = parse_col(c)
    if not pc: return c
    r, g, b, a = pc; h, l, s = colorsys.rgb_to_hls(r, g, b); chroma = max(r, g, b) - min(r, g, b)
    if kind in ('bg', 'bd') and a < 0.5: return c   # طبقات شفافة (مقصودة فوق الأخضر) تبقى
    neutral = chroma < 0.07
    if kind == 'bg':
        if l < 0.6: return c  # الأخضر الداكن والذهبي المشبع يبقيان
        l2 = 0.072 + (l - 0.6) * 0.15
        if neutral: h, s2 = 150 / 360, 0.24
        else: s2 = min(0.42, 0.18 + chroma * 0.9)
    elif kind == 'fg':
        if l >= 0.58: return c
        l2 = 0.92 - l * 0.38
        if neutral: h, s2 = 150 / 360, 0.12
        else: s2 = min(s, 0.6) * 0.7
    else:
        if l < 0.6: return c
        l2 = 0.17 + (l - 0.6) * 0.18
        if neutral: h, s2 = 150 / 360, 0.18
        else: s2 = min(0.4, 0.15 + chroma * 0.8)
    r2, g2, b2 = colorsys.hls_to_rgb(h, l2, s2)
    return fmt(r2, g2, b2, a)

def map_decl(prop, val):
    p = prop.strip().lower()
    kind = 'bg' if p in PROPS_BG else 'fg' if p in PROPS_FG else 'bd' if p in PROPS_BD else None
    if not kind: return None
    if 'url(' in val and kind == 'bg' and not re.search(r'gradient', val): return None
    v = resolve(val)
    if not COLRE.search(v): return None
    nv = COLRE.sub(lambda m: map_col(m.group(0), kind), v)
    if nv == v: return None
    return nv

def dark_sel(sel):
    out = []
    for s in sel.split(','):
        s = s.strip()
        if not s: continue
        if any(k in s for k in SKIP_SEL): continue
        if s.startswith('html'): out.append('html.dark' + s[4:] if not s.startswith('html.') else s.replace('html', 'html.dark', 1))
        elif s.startswith('body'): out.append('html.dark ' + s)
        else: out.append('html.dark ' + s)
    return ', '.join(out)

def main():
    rules = []
    for f in FILES:
        rules += [(m, s, b) for (m, s, b) in parse(strip_comments(open(os.path.join(ROOT, f), encoding='utf-8').read()))]
    collect_vars(rules)
    css = ['/* GENERATED by tools/gen_dark.py — ne pas modifier à la main ; mode nuit de toute l\'application (html.dark) */']
    cnt = 0
    for media, sel, body in rules:
        ds = dark_sel(sel)
        if not ds: continue
        decls = []
        for d in body.split(';'):
            if ':' not in d: continue
            prop, val = d.split(':', 1)
            imp = '!important' in val; val = val.replace('!important', '').strip()
            nv = map_decl(prop, val)
            if nv: decls.append('%s:%s%s' % (prop.strip(), nv, '!important' if imp else ''))
        if not decls: continue
        rule = '%s{%s}' % (ds, ';'.join(decls)); cnt += 1
        css.append(('%s{%s}' % (media, rule)) if media else rule)
    man = os.path.join(os.path.dirname(__file__), 'dark_manual.css')
    if os.path.exists(man): css.append(open(man, encoding='utf-8').read())
    open(os.path.join(ROOT, 'theme-dark.css'), 'w', encoding='utf-8').write('\n'.join(css) + '\n')
    print('rules', cnt)
main()
