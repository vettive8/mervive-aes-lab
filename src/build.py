"""Build the three-track directory and the four-subject conversation reader."""
from pathlib import Path
from html import escape
import shutil,json
from diagrams import diagrams
from exam_wording import exam_copy, exam_html
from localize import localize, DICTIONARY
translations=json.loads(DICTIONARY.read_text("utf8"))
ROOT=Path(__file__).resolve().parents[1]
PREFERENCES_MARKUP = (ROOT / 'src/preferences.html').read_text('utf8').strip()
OUT=ROOT/'dist/aes';OUT.mkdir(parents=True,exist_ok=True)
ROWS=json.loads((ROOT/'lessons/index.json').read_text('utf-8-sig'))
def bi(pl,en):return f'<span class="pl">{escape(pl)}</span><span class="en">{escape(en)}</span>'
def href(p):return '/aes/'+p
def card(p,pl,en):return f'<a class="card" href="{href(p)}">{bi(pl,en)}</a>'
tracks=[('science/','Matematyka, fizyka, biologia i chemia','Math, physics, biology and chemistry'),('biology-chemistry/','Biologia i chemia','Biology and chemistry'),('math-physics/','Matematyka i fizyka','Math and physics')]
directories=''.join(card(*t) for t in tracks)
matura_path = 'matura-2015/'
matura_labels = ('Egzamin rozszerzony', 'Extended Exam')
matura_card = card(matura_path, *matura_labels)
video_path = 'videos/'
video_labels = ('Filmy', 'Videos')
video_card = card(video_path, *video_labels)
cell_path = 'biology-chemistry/cell/'
cell_card = card(cell_path, 'Żywa komórka · model interaktywny', 'The Living Cell · interactive model')
track_rows={'science/':ROWS}
motion_scripts = ['circular-motion.js', 'torque-lab.js', 'centre-of-mass.js']
trig_scripts = ['trig-circle.js', 'trig-triangle.js', 'trig-models.js', 'trig-harmonic.js', 'trig-progress.js']
alcohol_scripts = ['alcohol-labs.js', 'alcohol-progress.js']
mp_widget_scripts = ['mp-widget-labels.js', 'mp-widgets.js']
for route,_,_ in tracks[1:]:
    track_rows[route]=json.loads((ROOT/'lessons'/route/'index.json').read_text('utf8'))

def page(path,title,content,math=False):
    if path == matura_path or path.startswith(('biology-chemistry/', 'math-physics/')):
        title = exam_copy(title)
        content = exam_html(content)
    p=OUT/path/'index.html';p.parent.mkdir(parents=True,exist_ok=True)
    extras='<link rel="stylesheet" href="/aes/katex/katex.min.css"><script defer src="/aes/katex/katex.min.js"></script><script defer src="/aes/katex/auto-render.min.js"></script><script defer src="/aes/math.js"></script>' if math else ''
    current = ' aria-current="page"' if path == matura_path else ''
    links = [f'<a href="{href(matura_path)}"{current}>{bi(*matura_labels)}</a>']
    video_current = ' aria-current="page"' if path == video_path else ''
    links.append(f'<a href="{href(video_path)}"{video_current}>{bi(*video_labels)}</a>')
    for route, pl, en in tracks:
        current = ' aria-current="page"' if path == route else ''
        links.append(f'<a href="{href(route)}"{current}>{bi(pl,en)}</a>')
        if path.startswith(route):
            for row in track_rows[route]:
                entry = route + row['slug'] + '/'
                current = ' aria-current="page"' if entry.rstrip('/') == path.rstrip('/') else ''
                links.append(f'<a class="lesson-link" href="{href(entry)}"{current}>{bi(exam_copy(row["pl"]),exam_copy(row["en"]))}</a>')
    p.write_text(f"""<!doctype html><html lang="pl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{escape(title)} · Mervive AES</title><link rel="stylesheet" href="/aes/style.css">{extras}</head><body>
<button id="menu" aria-controls="sidebar" aria-expanded="false" aria-label="Menu"><span class="panel-icon" aria-hidden="true"></span></button>
<button id="shade" hidden tabindex="-1" aria-label="Zamknij / Close"></button>
<aside id="sidebar" hidden><a class="brand" href="/aes/">Mervive <em>AES</em></a>{PREFERENCES_MARKUP}<nav>{''.join(links)}</nav></aside><main>{content}</main>
<dialog aria-label="Galeria / Gallery"><button class="close" aria-label="Zamknij / Close" autofocus>×</button><div class="stage"><img referrerpolicy="no-referrer" alt=""></div>
<button class="prev" aria-label="Poprzednie zdjęcie / Previous image">←</button><button class="next" aria-label="Następne zdjęcie / Next image">→</button>
<div class="credit"><output aria-live="polite"></output><a target="_blank" rel="noopener noreferrer"></a></div></dialog>
<script src="/aes/reader.js"></script></body></html>""",'utf8')
page('', 'AES 400', '<h1>AES 400</h1><p>'+bi('Wybierz ścieżkę nauki do egzaminu rozszerzonego. Zacznij od programu czterech przedmiotów.','Choose a path for the Extended Exam. Start with the four-subject curriculum.')+'</p>'+matura_card+video_card+directories)
page(matura_path, matura_labels[0], (ROOT/'src'/'matura-2015.html').read_text('utf8'), math=True)
page(video_path, 'Filmy / Videos', (ROOT/'src'/'videos.html').read_text('utf8'))
video_styles = '<link rel="stylesheet" href="/aes/videos.css">'
back_to_videos = card(video_path, '← Wszystkie filmy', '← All videos')
page(video_path + 'other/', 'Filmy / Other films', video_styles + back_to_videos
     + '<h1>' + bi('Pozostałe filmy', 'Other films') + '</h1>'
     + '<div id="video-list" class="video-list" data-group="other"></div>'
     + '<script defer src="/aes/videos.js"></script>')
for course, polish, english in tracks[1:]:
    names = {int(row['slug'].split('-')[1]): {'pl': row['pl'], 'en': row['en']}
             for row in track_rows[course] if row['slug'].startswith('lesson-')}
    course_id = course.rstrip('/')
    page(video_path + course, english, video_styles + back_to_videos
         + '<h1>' + bi(polish, english) + '</h1>'
         + f'<div data-course-films="{course_id}" data-lesson-names="{escape(json.dumps(names))}">'
         + '<div class="film-filter"><label for="film-lesson">' + bi('Lekcja', 'Lesson') + '</label>'
         + '<select id="film-lesson" disabled></select></div><output aria-live="polite"></output>'
         + '<div class="video-list"></div></div><script defer src="/aes/course-videos.js"></script>')
for name in ['videos.css', 'videos.js', 'videos.json', 'course-videos.js']:
    shutil.copyfile(ROOT/'src'/name, OUT/name)
shutil.copytree(ROOT/'src'/'video-media', OUT/'video-media', dirs_exist_ok=True)

for path,pl,en in tracks:
    rows=track_rows[path]
    material=''.join(card(path+r['slug']+'/',r['pl'],r['en']) for r in rows)
    if path == 'biology-chemistry/':
        material = cell_card + material
    if path == 'math-physics/':
        phases = [(1, 10, 'Podstawy matematyczne', 'Mathematical foundations'),
                  (11, 19, 'Mechanika i geometria', 'Mechanics and geometry'),
                  (20, 33, 'Matematyka zaawansowana i układy fizyczne', 'Advanced mathematics and physical systems')]
        material = card(path+'curriculum/', 'Program nauki · 33 lekcje w 60 dni', 'Curriculum · 33 lessons in 60 days')
        by_slug = {r['slug']: r for r in rows}
        for start, end, polish, english in phases:
            material += '<h2>'+bi(polish, english)+'</h2>'
            for n in range(start, end+1):
                lesson = by_slug[f'lesson-{n}']
                material += card(path+lesson['slug']+'/', lesson['pl'], lesson['en'])
    page(path,pl,'<h1>'+bi(pl,en)+'</h1>'+matura_card+material)
    directory=ROOT/'lessons' if path=='science/' else ROOT/'lessons'/path
    for i,r in enumerate(rows):
        slug=r['slug'];content=(directory/f'{slug}.html').read_text('utf8')
        content=localize(content,translations)
        if path=='science/' and slug in ('lesson-2','lesson-3','lesson-4','lesson-5','lesson-7'): content=diagrams(content)+'<script defer src="/aes/diagrams.js"></script>'
        if path=='science/' and slug in {f'lesson-{n}' for n in range(8,80)}:
            content += f'<script defer src="/aes/functions-lab.js" data-lesson="{slug}"></script>'
        if path == 'math-physics/' and slug == 'lesson-17':
            content += ''.join(f'<script defer src="/aes/{name}"></script>' for name in motion_scripts)
        if 'data-mp-widget=' in content:
            content = '<link rel="stylesheet" href="/aes/mp-widgets.css">' + content
            content += ''.join(f'<script defer src="/aes/{name}"></script>' for name in mp_widget_scripts)
        if path == 'math-physics/' and slug == 'lesson-9':
            content = '<div class="trigonometry">' + content + '</div>'
            content += ''.join(f'<script defer src="/aes/{name}"></script>' for name in trig_scripts)
        if path == 'science/' and slug == 'lesson-79':
            content += ''.join(f'<script defer src="/aes/{name}"></script>' for name in alcohol_scripts)
        if path == 'biology-chemistry/' and 'data-bc-lab=' in content:
            content += '<script defer src="/aes/bc-labs.js"></script>'
        nav=''
        for n,pl,en in [(i-1,'← Wstecz','← Previous'),(i+1,'Dalej →','Next →')]:
            if 0<=n<len(rows):nav+=card(path+rows[n]['slug']+'/',pl+' · '+rows[n]['pl'],en+' · '+rows[n]['en'])
        prompt=r.get('prompt','').strip()
        prompt_html=''
        if prompt and prompt.casefold() != 'n':
            prompt_html='<section class="prompt"><strong>'+bi('Twoje pytanie','Your prompt')+'</strong><p>'+escape(prompt)+'</p></section>'
        body=card(path,'Wszystkie lekcje','All lessons')+prompt_html+'<article>'+content+'</article><script defer src="/aes/number-lines.js"></script><footer>'+nav+'</footer>'
        page(path+slug,r['pl'],body,True)
for name in ['math.js','diagrams.js','number-lines.js','functions-lab.js','bc-labs.js','mp-widgets.css',*mp_widget_scripts,*motion_scripts,*trig_scripts,*alcohol_scripts]:shutil.copy(ROOT/'src'/name,OUT/name)
preferences_css = (ROOT / 'src/preferences.css').read_text('utf8')
preferences_js = (ROOT / 'src/preferences.js').read_text('utf8')
(OUT / 'style.css').write_text(preferences_css + '\n' + (ROOT / 'src/style.css').read_text('utf8'), 'utf8')
(OUT / 'reader.js').write_text(preferences_js + '\n' + (ROOT / 'src/reader.js').read_text('utf8'), 'utf8')
k=ROOT/'node_modules/katex/dist';d=OUT/'katex';d.mkdir(exist_ok=True)
for file in ['katex.min.js','katex.min.css','contrib/auto-render.min.js']:shutil.copy(k/file,d/Path(file).name)
shutil.copytree(k/'fonts',d/'fonts',dirs_exist_ok=True);shutil.copy(ROOT/'node_modules/katex/LICENSE',d/'LICENSE.txt')
print('Built',len(ROWS),'prompt-and-response pages across the AES directory.')

cell_template = (ROOT / 'src/living-cell.html').read_text('utf8')
cell_html = (cell_template
    .replace('/* AES preferences styles */', preferences_css)
    .replace('/* AES preferences script */', preferences_js)
    .replace('<!-- AES preferences controls -->', PREFERENCES_MARKUP))
cell_dir = OUT / cell_path
cell_dir.mkdir(parents=True, exist_ok=True)
(cell_dir / 'index.html').write_text(cell_html, 'utf8')
shutil.copyfile(ROOT / 'src/living-cell-share.jpg', cell_dir / 'share.jpg')
shutil.copyfile(ROOT / 'src/living-cell-atlas.webp', cell_dir / 'atlas.webp')

share_dir = OUT / 'cell'
share_dir.mkdir(exist_ok=True)
shutil.copyfile(ROOT / 'src/living-cell-share.html', share_dir / 'index.html')
shutil.copyfile(ROOT / 'src/living-cell-share.jpg', share_dir / 'share.jpg')
