"""Use the author's parallel sections and translate shared prose at build time."""
import json
import re
from pathlib import Path
from bs4 import BeautifulSoup

ROOT = Path(__file__).resolve().parents[1]
DICTIONARY = ROOT / 'src' / 'english-polish.json'
MATH = re.compile(r'(\\\[.*?\\\]|\\\(.*?\\\))', re.S)

def prepare(content):
    soup = BeautifulSoup(content, 'html.parser')
    heading = next((h for h in soup.select('h1') if h.get_text(strip=True) == 'Part I — English'), None)
    if heading:
        language = None
        for el in list(heading.parent.children):
            if not getattr(el, 'name', None):
                continue
            title = el.get_text(strip=True) if el.name == 'h1' else ''
            if title in ('Part I — English', 'Part II — Polish', 'Part II — Polski'):
                language = 'en' if title.endswith('English') else 'pl'
                el.decompose()
                continue
            if title.startswith('Part III'):
                language = None
            if language:
                el['class'] = [*el.get('class', []), language]
    for plot in soup.select('svg.lesson-plot[viewbox="0 0 160 130"]'):
        group = plot.parent.parent
        cards = group.find_all(recursive=False)
        if len(cards) == 4 and all(card.select_one(':scope > svg.lesson-plot + span') for card in cards):
            group['class'] = list(dict.fromkeys([*group.get('class', []), 'polynomial-examples']))
    for paragraph in soup.select("p"):
        text = paragraph.get_text()
        if text.lstrip().startswith("[M]") and "[P]" in text and "[B]" in text:
            paragraph["class"] = [*paragraph.get("class", []), "subject-legend"]
    return soup

def segments(soup):
    for node in soup.find_all(string=True):
        if any(p.name in ('figure','code','pre','svg') or p.has_attr('data-tex') or
               set(p.get('class',[])) & {'en','pl'} for p in node.parents):
            continue
        parts = MATH.split(str(node))
        for i in range(0,len(parts),2):
            key = parts[i].strip()
            if re.search(r'[a-zA-Z]{3}',key) and not key.startswith(('https://','http://','\\')):
                yield node, parts, i, key

def localize(content, translations):
    soup = prepare(content)
    replacements = {}
    for node, parts, i, key in segments(soup):
        if key not in translations:
            raise ValueError(f'Missing Polish translation: {key[:80]}')
        if translations[key] == key:
            continue
        if id(node) not in replacements:
            replacements[id(node)] = (node,parts.copy())
        items = replacements[id(node)][1]
        values = translations[key]
        if isinstance(values, str):
            values = {'en': key, 'pl': values}
        for lang, value in values.items():
            tag = soup.new_tag('span', attrs={'class':lang})
            tag.string = parts[i].replace(key,value,1)
            if not isinstance(items[i], list):
                items[i] = [tag]
            else:
                items[i].append(tag)
    for node, parts in replacements.values():
        node.replace_with(*(x for part in parts for x in (part if isinstance(part,list) else [part])))
    for table in soup.select('table'):
        wrapper = soup.new_tag('div', attrs={'class': ['lesson-table', *table.get('class', [])]})
        table.wrap(wrapper)
    return str(soup)
