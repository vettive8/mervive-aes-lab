"""Build the three-track directory and the four-subject conversation reader."""
from pathlib import Path
from html import escape
import shutil,json
ROOT=Path(__file__).resolve().parents[1]
OUT=ROOT/'dist/aes';OUT.mkdir(parents=True,exist_ok=True)
ROWS=json.loads((ROOT/'lessons/index.json').read_text('utf-8-sig'))
def bi(pl,en):return f'<span class="pl">{escape(pl)}</span><span class="en">{escape(en)}</span>'
def href(p):return '/aes/'+p
def card(p,pl,en):return f'<a class="card" href="{href(p)}">{bi(pl,en)}</a>'
tracks=[('science/','Matematyka, fizyka, biologia i chemia','Math, physics, biology and chemistry'),('biology-chemistry/','Biologia i chemia','Biology and chemistry'),('math-physics/','Matematyka i fizyka','Math and physics')]
directories=''.join(card(*t) for t in tracks)
def page(path,title,content,math=False):
    p=OUT/path/'index.html';p.parent.mkdir(parents=True,exist_ok=True)
    extras='<link rel="stylesheet" href="/aes/katex/katex.min.css"><script defer src="/aes/katex/katex.min.js"></script><script defer src="/aes/katex/auto-render.min.js"></script><script defer src="/aes/math.js"></script>' if math else ''
    p.write_text(f"""<!doctype html><html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{escape(title)} · Mervive AES</title><link rel="stylesheet" href="/aes/style.css">{extras}</head><body>
<header><button id="menu" aria-label="Menu">☰</button><a href="/aes/">Mervive / AES</a><button id="lang" aria-label="Polski / English">EN</button><button id="theme" aria-label="Motyw / Theme">☾</button></header>
<aside hidden><button aria-label="Zamknij / Close">×</button>{directories}</aside><main>{content}</main>
<dialog><nav><button class="prev" aria-label="Poprzednie / Previous">←</button><output></output><button class="next" aria-label="Następne / Next">→</button><button class="close" aria-label="Zamknij / Close">×</button></nav><img referrerpolicy="no-referrer" alt=""><a></a></dialog>
<script src="/aes/reader.js"></script></body></html>""",'utf8')
page('', 'AES 400', '<h1>AES 400</h1><p>'+bi('Wybierz ścieżkę nauki do matury rozszerzonej. Zacznij od programu czterech przedmiotów.','Choose a path for the extended Matura. Start with the four-subject curriculum.')+'</p>'+directories)
for path,pl,en in tracks:
    material=''.join(card('science/'+r['slug']+'/',r['pl'],r['en']) for r in ROWS) if path=='science/' else '<p>'+bi('Ta ścieżka czeka na pierwsze lekcje.','The first lessons for this track are pending.')+'</p>'+card(*tracks[0])
    page(path,pl,'<h1>'+bi(pl,en)+'</h1>'+material)
for i,r in enumerate(ROWS):
    slug=r['slug'];content=(ROOT/'lessons'/f'{slug}.html').read_text('utf8')
    nav=''
    for n,pl,en in [(i-1,'← Wstecz','← Previous'),(i+1,'Dalej →','Next →')]:
        if 0<=n<len(ROWS):nav+=card('science/'+ROWS[n]['slug']+'/',pl,en)
    body=card('science/','Wszystkie lekcje','All lessons')+'<section class="prompt"><strong>'+bi('Twoje pytanie','Your prompt')+'</strong><p>'+escape(r['prompt'])+'</p></section><article>'+content+'</article><footer>'+nav+'</footer>'
    page('science/'+slug,r['pl'],body,True)
for name in ['style.css','reader.js','math.js']:shutil.copy(ROOT/'src'/name,OUT/name)
k=ROOT/'node_modules/katex/dist';d=OUT/'katex';d.mkdir(exist_ok=True)
for file in ['katex.min.js','katex.min.css','contrib/auto-render.min.js']:shutil.copy(k/file,d/Path(file).name)
shutil.copytree(k/'fonts',d/'fonts',dirs_exist_ok=True);shutil.copy(ROOT/'node_modules/katex/LICENSE',d/'LICENSE.txt')
print('Built',len(ROWS),'prompt-and-response pages across the AES directory.')
