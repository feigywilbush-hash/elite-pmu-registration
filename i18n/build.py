#!/usr/bin/env python3
"""Builds option-3/en and option-3/ru from the Hebrew pages in option-3.

Edit the Hebrew page, add any new text to i18n/strings.json, then run:  python3 i18n/build.py
The build stops and lists every Hebrew text that has no translation yet.
strings.json: {"hebrew text": ["English", "Russian"]}; a key of the form "page.html|hebrew text" applies to one page only.
"""
import json, re, sys
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent / 'option-3'
T = json.loads((Path(__file__).parent / 'strings.json').read_text('utf-8')) if (Path(__file__).parent / 'strings.json').exists() else {}
HEB = re.compile('[\u05d0-\u05ea]')
missing, used = {}, set()

def tr(text, page, i, js=False):
    """Translate one text run, keeping its surrounding white space."""
    if not HEB.search(text): return text
    lead, core, tail = re.match(r'(\s*)(.*?)(\s*)$', text, re.S).groups()
    core = re.sub(r'\s+', ' ', core)
    if js: core = core.replace("\\'", "'")
    key = page + '|' + core if page + '|' + core in T else core
    if key not in T:
        missing.setdefault(core, page); return text
    used.add(key)
    out = T[key][i]
    if js: out = out.replace("'", "\\'")
    return lead + out + tail

def tr_js(code, page, i):
    code = re.sub(r'/\*.*?\*/', '', code, flags=re.S) if HEB.search(code) else code
    def lit(m):
        s = m.group(0)
        if not HEB.search(s): return s
        q = s[0]
        return q + ''.join(p if p in '<>"' else tr(p, page, i, js=(q == "'")) for p in re.split(r'([<>"])', s[1:-1])) + q
    return re.sub(r"'(?:\\.|[^'\\\n])*'|\"(?:\\.|[^\"\\\n])*\"", lit, code)

def tr_html(src, page, i):
    out = []
    for part in re.split(r'(<!--.*?-->|<script\b.*?</script>|<style\b.*?</style>|<[^>]+>)', src, flags=re.S):
        if part.startswith('<!--') or part.startswith('<style'): out.append(part)
        elif part.startswith('<script'):
            a, b = part.index('>') + 1, part.rindex('</script>')
            out.append(part[:a] + tr_js(part[a:b], page, i) + part[b:])
        elif part.startswith('<'):
            out.append(re.sub(r'="([^"]*)"', lambda m: '="' + tr(m.group(1), page, i).replace('"', '&quot;') + '"', part))
        else: out.append(tr(part, page, i))
    return ''.join(out)

def paths(s):
    return re.sub(r'''(["'(])(img|fonts|assets)/''', r'\1../\2/', s)

# Simona Pro and Leon have no usable Cyrillic, so the Russian pages load Polin under their names
RU_FONT = ''.join('@font-face{font-family:"%s";src:url("../fonts/Polin-%s.woff2") format("woff2");font-weight:%d;font-display:swap}' % (fam, w, n)
                  for fam in ('Leon', 'Simona Pro', 'Discordia') for w, n in (('Regular', 400), ('Bold', 700)))
pages = {}
for i, lang in enumerate(('en', 'ru')):
    other = 'ru' if lang == 'en' else 'en'
    for name in ('app.js', 'a11y.js', 'scores.js', 'db.js'):
        s = tr_js((ROOT / 'assets' / name).read_text('utf-8'), name, i)
        pages[ROOT / 'assets' / name.replace('.js', '.%s.js' % lang)] = paths(s).replace('direction:rtl', 'direction:ltr').replace('text-align:right', 'text-align:left').replace('lang="he" hidden', 'lang="%s" hidden' % lang)
    for f in sorted(ROOT.glob('*.html')):
        s = f.read_text('utf-8')
        s = re.sub(r'<meta name="claude:search"[^>]*>\n?', '', s)
        s = s.replace('<html lang="he" dir="rtl">', '<html lang="%s" dir="ltr">' % lang)
        s = s.replace('<a href="en/index.html" lang="en" hreflang="en">EN</a><a href="ru/index.html" lang="ru" hreflang="ru">RU</a>',
                      '<a href="../index.html" lang="he" hreflang="he">HE</a><a href="../%s/index.html" lang="%s" hreflang="%s">%s</a>' % (other, other, other, other.upper()))
        s = tr_html(s, f.name, i)
        s = re.sub(r'assets/(app|a11y|scores|db)\.js', r'assets/\1.%s.js' % lang, s)
        s = paths(s).replace('style="text-align:right"', 'style="text-align:left"')
        head = '<link rel="stylesheet" href="../assets/ltr.css?v=7">' + ('<style>%s</style>' % RU_FONT if lang == 'ru' else '')
        s = s.replace('</head>', head + '\n</head>', 1)
        if lang == 'ru': s = re.sub(r'<link rel="preload" href="\.\./fonts/SimonaPro-(\w+)\.woff2"', r'<link rel="preload" href="../fonts/Polin-\1.woff2"', s)
        if lang == 'ru': s = re.sub(r'(?<![\d,])(\d),(\d{3})(?=</span>| ₪)', '\\1\u00a0\\2', s)  # Russian prices: 1 100, not 1,100
        pages[ROOT / lang / f.name] = s
# Visitors of the English and Russian pages may call from abroad
pages = {p: re.sub(r'(href="tel:\+972\d+">)0', r'\1+972-', s) for p, s in pages.items()}
if missing:
    print('Missing translations (%d):' % len(missing))
    print(json.dumps(missing, ensure_ascii=False, indent=0))
    sys.exit(1)
for p, s in pages.items():
    p.parent.mkdir(exist_ok=True); p.write_text(s, 'utf-8')
stale = [k for k in T if k not in used]
print('Built %d files.%s' % (len(pages), ' Unused strings: %s' % stale if stale else ''))
