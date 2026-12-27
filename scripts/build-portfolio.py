#!/usr/bin/env python3
"""Makes assets/Joyce-Lee-Portfolio.pdf from what is on the site (data/projects.json).
Run it again after the projects change:  python3 scripts/build-portfolio.py
Needs: pip install playwright pillow fonttools brotli pikepdf && playwright install chromium"""
import asyncio, html, json, os, re, shutil, tempfile, threading, functools, http.server
import pikepdf
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from PIL import Image
from playwright.async_api import async_playwright

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
os.chdir(ROOT)
Image.MAX_IMAGE_PIXELS = None
data = json.load(open('data/projects.json', encoding='utf8')); images = json.load(open('data/images.json'))
VIEW = {'mosaics-of-urban-giardino': 'mosaics', 'syraka': 'syraka', 'mycocycle-studio': 'mycocycle', 'lucys-room': 'lucys', 'works-in-practice': 'practice'}
TONED = {'projects/south-west-campus/external-render.png': 'assets/play/campus-l.webp', 'projects/waterway-bridge/aerial-view.jpg': 'assets/play/river-l.webp'}
YEAR = 2026
RIGHTS = f'© {YEAR} Joyce Lee. All rights reserved.'
tmp = tempfile.mkdtemp(dir=ROOT, prefix='.pdf-'); e = html.escape; seen = {}

def jpg(path, width=1500, q=76):
    if (path, width) not in seen:
        im = Image.open(path)
        if im.mode in ('RGBA', 'LA', 'P'):
            im = im.convert('RGBA'); base = Image.new('RGBA', im.size, 'white'); base.alpha_composite(im); im = base
        im = im.convert('RGB')
        if im.width > width: im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
        name = f'{len(seen)}.jpg'; im.save(os.path.join(tmp, name), quality=q, optimize=True, progressive=True); seen[(path, width)] = (os.path.basename(tmp) + '/' + name, im.width / im.height)
    return seen[(path, width)]

def shape(path):
    im = Image.open(path); return im.width / im.height

def web(src): return TONED.get(src) or (images[src]['b'] + '-l.webp' if src in images else src)

pages = []
def page(body, cls='', foot=''):
    n = len(pages) + 1
    pages.append(f'<section class="page {cls}">{body}<footer><span>{RIGHTS}</span><span>{e(foot)}</span><span>{n}</span></footer></section>')

def rows(items, W, H, gap=5, cap=11):
    """Lay pictures out in up to three level rows, as large as the space allows, in the middle of it. All in mm."""
    n = len(items); best = None
    cuts = [[n]] + [[a, n] for a in range(1, n)] + [[a, b, n] for a in range(1, n) for b in range(a + 1, n)]
    for c in cuts:
        parts = [items[a:b] for a, b in zip([0] + c, c)]
        hs = [(W - gap * (len(p) - 1)) / sum(r for _, r, _ in p) for p in parts]
        k = min(1, (H - cap * len(parts) - gap * (len(parts) - 1)) / sum(hs))
        if k <= 0: continue
        area = sum((h * k) ** 2 * sum(r for _, r, _ in p) for h, p in zip(hs, parts)) * (1 - .12 * (max(hs) / min(hs) - 1) / (max(hs) / min(hs)))
        if best is None or area > best[0]: best = (area, parts, [h * k for h in hs])
    out = ''
    for p, h in zip(best[1], best[2]):
        out += '<div class="row">' + ''.join(f'<figure style="width:{h * r:.2f}mm"><img src="{jpg(s, max(300, round(h * r * 6.7)))[0]}" style="height:{h:.2f}mm"><figcaption>{e(c)}</figcaption></figure>' for s, r, c in p) + '</div>'
    return f'<div class="rows" style="height:{H}mm">{out}</div>'

def flat(block):
    for v in block.values():
        for x in v:
            if isinstance(x, list): yield from x
            else: yield x

about = data['about']; bio = about['bio'].split('\n\n'); sec = {s['title']: s for s in about['sections']}
page('<img class="full" src="%s"><p class="cover-line">%s. %s</p>' % (os.path.basename(tmp) + '/cover.jpg', 'Selected works, 2021 to 2026', e(about['title'])), 'cover')
def jobs(t): return f'<h3>{e(t)}</h3>' + ''.join(f'<p class="job"><span>{e(i["date"])}</span><b>{e(i["role"].replace(" — ", ", "))}</b><i>{e(i["org"])}</i></p>' for i in sec[t]['items']) if t in sec else ''
page(f'<h1>{e(about["name"])}</h1><img class="sketches" src="assets/play/sketches.webp"><div class="cols"><div>' + ''.join(f'<p>{e(b)}</p>' for b in bio) + f'</div><div>{jobs("Work Experience")}</div><div>{jobs("Education")}{jobs("Certifications and Awards")}</div></div>', 'about')

for p in [p for p in data['projects'] if not p.get('hidden')]:
    t = p['title']; caps = {i['src']: i.get('caption') or '' for i in p['images'] if i.get('src')}
    plain = lambda s: re.sub(r'<[^>]+>', '', re.sub(r'<br\s*/?>', ' ', s))
    op = p.get('opening'); quote = ('<blockquote>' + ('“%s”' if op.get('quote') else '%s') % e(op['text']) + (f'<cite>{e(op["by"])}</cite>' if op.get('by') else '') + '</blockquote>') if op else ''
    page(f'<img class="full" src="{jpg("assets/table/view-%s.webp" % VIEW[p["slug"]], 1750, 72)[0]}"><div class="shade"></div><div class="title"><h1>{e(t)}</h1><p>{e(p["type"])}</p></div>', 'opener', t)
    page(quote + '<div class="intro"><div>' + ''.join(f'<p>{e(plain(d))}</p>' for d in p['descriptions']) + '</div><dl>' + ''.join(f'<div><dt>{e(m["label"])}</dt><dd>{e(m["value"])}</dd></div>' for m in p['meta']) + '</dl></div>', 'words', t)
    for c in p['story']:
        srcs = []
        for b in c['blocks']:
            if 'phone' in b: continue
            for s in flat(b):
                if s.startswith('video:'): continue
                for x in [s] + [x['after'] for x in p.get('compare') or [] if x['before'] == s] + ((p.get('options') or {}).get('images', [])[1:] if (p.get('options') or {}).get('images', [None])[0] == s else []):
                    if x and x not in srcs: srcs.append(x)
        if not srcs: continue
        items = [(web(s), shape(web(s)), caps.get(s, '')) for s in srcs]
        size = 6 if len(items) <= 6 else -(-len(items) // (-(-len(items) // 6)))
        for k in range(0, len(items), size):
            facts = ''.join(f'<span>{e(f["value"])}</span>' for f in c.get('facts') or [])
            head = f'<header{" class=firm style=background:" + c["sky"] if c.get("project") else ""}><h2>{e(c["title"])}</h2><div>' + (f'<h3>{e(c["project"])}</h3>' if c.get('project') else '') + f'<p>{e(c["text"])}</p>' + (f'<p class="facts">{facts}</p>' if facts else '') + '</div></header>' if k == 0 else ''
            page(head + rows(items[k:k + size], 269, (128 if c.get('project') else 150) if k == 0 else 176), 'plates', t)
page(f'<h1>Get in touch</h1><img class="girl" src="assets/table/pointing.webp"><div class="bubble"><p><a href="mailto:{about["email"]}">{about["email"]}</a></p><p>{about["phone"]}</p><p><a href="https://{about["linkedin"]}">{about["linkedin"]}</a></p><p><a href="https://joycesqlee.com">joycesqlee.com</a></p></div><p class="rights">{RIGHTS} Please ask before copying, publishing or reusing any part of this portfolio. Group and practice projects are named on their own pages.</p>', 'contact')

# One plain weight of the site's font, so it is embedded as an ordinary font every PDF reader knows
font = instantiateVariableFont(TTFont('assets/fonts/jost.woff2'), {'wght': 400}); font.flavor = None; font.save(os.path.join(tmp, 'jost.ttf'))
CSS = '@font-face{font-family:Jost;src:url(%s/jost.ttf)}' % os.path.basename(tmp) + """@page{size:297mm 210mm;margin:0}*{box-sizing:border-box;margin:0;padding:0}
body{font:400 10.5pt/1.42 Jost;color:#1c1b1a;-webkit-print-color-adjust:exact}a{color:inherit}h1,h2,h3{font-weight:400}
.page{position:relative;width:297mm;height:210mm;overflow:hidden;break-after:page;padding:14mm}footer{position:absolute;left:14mm;right:14mm;bottom:6mm;display:flex;justify-content:space-between;font-size:7.5pt;color:#66615c}footer span:nth-child(2){margin-left:auto;margin-right:8mm}
.full{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}.cover-line{position:absolute;left:14mm;bottom:10.5mm;font-size:10.5pt}.cover footer,.opener footer{color:#fff}.cover footer{color:#1c1b1a}
.shade{position:absolute;inset:0;background:linear-gradient(rgba(20,16,12,.12),rgba(20,16,12,.02) 45%,rgba(20,16,12,.74))}.title{position:absolute;left:14mm;bottom:20mm;color:#fff}.title h1{font-size:58pt;letter-spacing:-.036em;line-height:1}.title p{font-size:17pt;margin-top:2mm}
.about{background:#e6b6a2}.about h1,.contact h1{font-size:92pt;letter-spacing:-.045em;line-height:.84;color:#fff;margin-left:-1.5mm}.sketches{display:block;width:269mm;margin:7mm 0 0;border-bottom:.5mm solid #1c1b1a}.cols{display:grid;grid-template-columns:1.25fr 1fr 1fr;gap:9mm;margin-top:7mm}.cols>div:first-child p+p{margin-top:2.5mm}.cols h3{font-size:12pt;margin-bottom:1.5mm}.cols h3:not(:first-child){margin-top:4mm}.job{font-size:8.8pt;line-height:1.32;margin-bottom:2mm}.job span,.job b,.job i{display:block;font-weight:400;font-style:normal}.job span{color:#5b4a42}
.words blockquote{font-size:31pt;line-height:1.14;letter-spacing:-.02em;max-width:215mm;padding-top:8mm}.words cite{display:block;font:400 11pt Jost;letter-spacing:0;color:#66615c;margin-top:4mm}.intro{position:absolute;left:14mm;right:14mm;bottom:20mm;display:grid;grid-template-columns:1.9fr 1fr;gap:16mm;align-items:end}.intro p+p{margin-top:3mm}.intro dl>div{display:grid;grid-template-columns:30mm 1fr;border-top:.2mm solid #cfcac5;padding:1.6mm 0;font-size:9.5pt}.intro dt{color:#66615c}
.plates header{display:grid;grid-template-columns:1fr 1.15fr;gap:8mm;align-items:baseline;margin-bottom:6mm;min-height:18mm}.plates h2{font-size:27pt;letter-spacing:-.025em;line-height:1.05}.plates header p{font-size:11.5pt}.plates .firm{margin:-14mm -14mm 7mm;padding:12mm 14mm 7mm}.firm h2{font-size:36pt}.firm h3{font-size:15pt;margin-bottom:1mm}.facts{margin-top:1.5mm}.facts span{margin-right:7mm}
.rows{display:flex;flex-direction:column;justify-content:center;gap:5mm}.row{display:flex;justify-content:center;gap:5mm}.row figure{flex:none}.row img{display:block;width:100%;object-fit:cover}figcaption{font-size:7.6pt;line-height:1.28;color:#66615c;margin-top:1.4mm;max-height:9.6mm;overflow:hidden}
.contact{background:#e6b6a2}.girl{position:absolute;left:34mm;bottom:27mm;height:98mm}.bubble{position:absolute;left:118mm;top:78mm;width:135mm;background:#fff;border:.8mm solid #8b4444;padding:4mm 9mm}.bubble p{padding:2.6mm 0;font-size:14pt}.bubble p:first-child{font-size:21pt}.bubble p+p{border-top:.2mm solid #cfcac5}.bubble a{text-decoration:none}.rights{position:absolute;left:14mm;right:14mm;bottom:12mm;border-top:.5mm solid #1c1b1a;padding-top:3mm;font-size:9pt}"""

class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

async def main():
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Quiet, directory=ROOT)); threading.Thread(target=srv.serve_forever, daemon=True).start(); u = f'http://127.0.0.1:{srv.server_port}/'
    async with async_playwright() as pw:
        b = await pw.chromium.launch(); g = await b.new_page(viewport={'width': 1188, 'height': 840}, device_scale_factor=1.7)
        await g.goto(u); await g.add_style_tag(content='html{scrollbar-gutter:auto!important}.arrow,.opening__line,.nav,.editor-toolbar{display:none!important}.table{height:840px!important;min-height:840px!important;max-height:none!important;margin-top:0!important}'); await g.wait_for_timeout(3500); await g.locator('.table').screenshot(path=tmp + '/cover.jpg', type='jpeg', quality=82)
        open('.portfolio.html', 'w', encoding='utf8').write(f'<!doctype html><html lang="en-GB"><meta charset="utf-8"><title>Joyce Lee, Portfolio {YEAR}</title><style>{CSS}</style>' + ''.join(pages))
        await g.goto(u + '.portfolio.html'); await g.wait_for_timeout(1500)
        print('pictures missing:', await g.evaluate('[...document.images].filter(i=>!i.naturalWidth).length'), '| overflowing pages:', await g.evaluate("[...document.querySelectorAll('.plates,.words,.about')].map((p,i)=>{const f=p.querySelector('footer').getBoundingClientRect().top;return [...p.children].filter(c=>c.tagName!='FOOTER').some(c=>c.getBoundingClientRect().bottom>f-1)?p.querySelector('footer').innerText.replace(/\\n/g,' '):0}).filter(Boolean)"))
        await g.pdf(path='assets/Joyce-Lee-Portfolio.pdf', prefer_css_page_size=True, print_background=True); await b.close()
try:
    asyncio.run(main())
    with pikepdf.open('assets/Joyce-Lee-Portfolio.pdf', allow_overwriting_input=True) as pdf: # opens page by page while it loads
        pdf.docinfo['/Author'] = 'Joyce Lee'; pdf.docinfo['/Copyright'] = RIGHTS
        pdf.save('assets/Joyce-Lee-Portfolio.pdf', linearize=True, object_stream_mode=pikepdf.ObjectStreamMode.disable)
finally:
    shutil.rmtree(tmp, ignore_errors=True)
    if os.path.exists('.portfolio.html'): os.remove('.portfolio.html')
print(len(pages), 'pages,', round(os.path.getsize('assets/Joyce-Lee-Portfolio.pdf') / 1e6, 1), 'MB')
