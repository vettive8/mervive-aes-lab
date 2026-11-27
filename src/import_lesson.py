from pathlib import Path
import json,sys,re
from urllib.parse import urlsplit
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
        for k in ("alt","data-tex","colspan","rowspan","start"):
            if k in old:el[k]=old[k]
        if el.name=="section" and "data-gallery" in old:el["class"]="gallery"
        for k in ("href","src"):
            if k in old and safe_url(old[k]):el[k]=old[k]
        if el.name=="img":el["loading"]="lazy";el["referrerpolicy"]="no-referrer"
        if el.name=="a":el["rel"]="noopener noreferrer"
    return main.decode_contents()
def import_file(source,slug):
    if not re.fullmatch(r'[a-z0-9-]+',slug):raise ValueError("Invalid lesson slug")
    (ROOT/"lessons"/(slug+".html")).write_text(clean(Path(source).read_text("utf-8-sig")),"utf8")
if __name__=="__main__":import_file(*sys.argv[1:])
