from pathlib import Path
import json,sys,re
from urllib.parse import urlsplit,unquote
import xml.etree.ElementTree as ET
from bs4 import BeautifulSoup,Comment
from html import escape

ROOT=Path(__file__).resolve().parents[1]
ALLOWED=set("main section article div span h1 h2 h3 h4 h5 h6 p a img figure figcaption table tbody thead th td tr ol ul li em strong b i sub sup br hr code pre blockquote".split())
def safe_url(value):
    try:
        u=urlsplit(value)
        return u.scheme in {"https","http"} and bool(u.hostname) and not u.username and not u.password
    except ValueError:
        return False
def inline_plot(raw, doc):
    if len(raw)>2_000_000 or '<!' in raw: return None
    try: svg = ET.fromstring(raw)
    except ET.ParseError: return None
    shapes = set('svg g line rect circle ellipse path polygon polyline text tspan title desc'.split())
    attrs = set('viewBox x y x1 x2 y1 y2 width height cx cy r rx ry d points transform stroke fill color fill-opacity opacity stroke-opacity stroke-width stroke-linecap stroke-linejoin stroke-dasharray font-size text-anchor font-weight dy dx'.split())
    def convert(node):
        name = node.tag.split('}')[-1]
        if name not in shapes: return None
        el = doc.new_tag(name)
        for k,v in node.attrib.items():
            if k in attrs and 'url(' not in v.lower(): el[k] = v
        if node.text: el.append(node.text)
        for child in node:
            item = convert(child)
            if item is not None: el.append(item)
            if child.tail: el.append(child.tail)
        return el
    return convert(svg) if svg.tag.split('}')[-1]=='svg' else None

def clean(raw):
    doc=BeautifulSoup(raw,"html.parser")
    main=doc.select_one("main")
    if not main: raise ValueError("Paste the output of Copy to Mervive with its <main> wrapper")
    for c in main.find_all(string=lambda x:isinstance(x,Comment)):c.extract()
    for el in list(main.find_all(True)):
        if el.parent is None: continue
        if el.name in {"style","script","iframe","object","form","template"}:el.decompose();continue
        if el.name not in ALLOWED:el.unwrap();continue
        old=el.attrs.copy();el.attrs={}
        if el.name=='img' and old.get('src','').startswith('data:image/svg+xml'):
            plot=inline_plot(unquote(old['src'].partition(',')[2]),doc)
            if plot is not None:
                plot['class']='lesson-plot'
                if old.get('alt'):plot['aria-label']=old['alt']
                el.replace_with(plot)
                continue
        for k in ("alt","data-tex","colspan","rowspan","start"):
            if k in old:el[k]=old[k]
        if el.name=="section" and "data-gallery" in old:el["class"]="gallery"
        for k in ("href","src"):
            if k in old and safe_url(old[k]):el[k]=old[k]
        if el.name=="img":el["loading"]="lazy";el["referrerpolicy"]="no-referrer"
        if el.name=="a":el["rel"]="noopener noreferrer"
    for node in main.select('p,span'):
        if node.string is None or node.find(True) or node.has_attr('data-tex'): continue
        value=str(node.string).strip()
        if value.startswith('[\n') and value.endswith('\n]'):
            node['data-tex']=value[2:-2].strip()
        elif node.name=='span' and value.startswith('(') and value.endswith(')') and re.search(r'[\\=<>^_+*/|]|^\([a-z]\)$',value):
            node['data-tex']=value[1:-1]
    for code in main.select('pre > code:only-child'):
        raw_svg = code.get_text().strip()
        if raw_svg.startswith('<svg') and raw_svg.endswith('</svg>'):
            plot = inline_plot(raw_svg, doc)
            if plot is not None:
                plot['class'] = 'lesson-plot'
                code.parent.replace_with(plot)
    return main.decode_contents()
def import_file(source,slug):
    if not re.fullmatch(r'[a-z0-9-]+',slug):raise ValueError("Invalid lesson slug")
    (ROOT/"lessons"/(slug+".html")).write_text(clean(Path(source).read_text("utf-8-sig")),"utf8")
if __name__=="__main__":import_file(*sys.argv[1:])
