"""Restore interactive models at the original headings in each language."""
from bs4 import BeautifulSoup

# Heading fragment and last output in the exported static version.
MODELS = [
    ('absolute', ('absolute-value laboratory','model wartości bezwzględnej'), ('solution set','zbiór rozwiązań')),
    ('scale', ('proportionality laboratory','model proporcjonalności'), ('inverse-square','odwrotność kwadratu')),
    ('units', ('interactive unit conversion','interaktywne przeliczanie'), ('converted value','wynik przeliczenia')),
    ('uncertainty', ('interactive uncertainty','interaktywny model niepewności'), ('stated interval','przedział')),
    ('resistance', ('resistance laboratory','model oporu zastępczego'), ('series resistance','szeregow')),
    ('mixture', ('solution mixing model','model mieszania roztworów'), ('total mass of solute','masa substancji')),
    ('genetics', ('genetics laboratory','model genetyki populacyjnej'), ('aa 4','aa 4,')),
]

def diagrams(content):
    soup = BeautifulSoup(content, 'html.parser')
    for h in soup.select('h2,h3,h4'):
        title = h.get_text(' ',strip=True).lower()
        for kind, headings, ends in MODELS:
            if not any(k in title for k in headings): continue
            box=soup.new_tag('div',attrs={'class':['math-figure',*h.get('class',[])],'data-diagram':kind})
            old=[]
            for node in h.find_next_siblings():
                if node.name not in ('div','img','svg'): break
                value=node.get_text(' ',strip=True).lower()
                old.append(node)
                if any(end in value for end in ends):
                    for el in old:
                        if el.name not in ('img','svg'): el.decompose()
                    break
            h.insert_after(box)
            break
    for svg in soup.select("svg.lesson-plot"):
        signs = [el.get_text(strip=True) for el in svg.select("text")][-3:]
        if signs in (["Positive","Negative","Positive"], ["Dodatnie","Ujemne","Dodatnie"]) and len(svg.select("circle")) == 2:
            svg["data-quadratic"] = "roots"
    return str(soup)
