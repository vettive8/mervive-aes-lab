from pathlib import Path
import re
import json,sys
from bs4 import BeautifulSoup
from import_lesson import import_file
d=Path(sys.argv[1]);root=Path(__file__).resolve().parents[1];index=root/"lessons/index.json"
entries = {row['slug']: row for row in json.loads(index.read_text('utf-8-sig'))}
names={0:('Architektura wiedzy','The architecture of knowledge'),1:('Liczby i logika','Numbers and logic'),2:('Ułamki, proporcje i procenty','Fractions, ratios and percentages'),3:('Potęgi, pierwiastki i skala','Powers, roots and scale'),4:('Jednostki, pomiary i niepewność','Units, measurements and uncertainty'),5:('Wyrażenia algebraiczne i tożsamości','Algebraic expressions and identities'),6:('Równania i układy równań','Equations and systems of equations')}
names[7]=('Nierówności i wartość bezwzględna','Inequalities and absolute values')
names.update({
 8:('Funkcje, dziedzina i zbiór wartości','Functions, domain and range'),
 9:('Funkcje liniowe i kwadratowe','Linear and quadratic functions'),
 10:('Wielomiany i funkcje wymierne','Polynomials and rational functions'),
 11:('Funkcje wykładnicze i logarytmy','Exponential functions and logarithms'),
 12:('Ciągi i szeregi','Sequences and series'),
 13:('Geometria płaska','Plane geometry'),
 14:('Trygonometria i fale','Trigonometry and waves'),
 17:('Granice, ciągłość i nieskończoność','Limits, continuity and infinity'),
 22:('Kinematyka — matematyczny opis ruchu','Kinematics — the mathematics of motion'),
 24:('Tarcie, opór i siły mechaniczne','Friction, resistance and mechanical forces'),
 25:('Pęd, impuls siły i zderzenia','Momentum, impulse and collisions'),
 26:('Praca, energia i moc','Work, energy and power'),
 28:('Dynamika ruchu obrotowego','Rotational dynamics'),
 29:('Grawitacja i mechanika orbitalna','Gravitation and orbital mechanics'),
 30:('Mechanika płynów, ciśnienie i siła wyporu','Fluid mechanics, pressure and buoyancy'),
 32:('Prawa gazowe i teoria kinetyczno-molekularna','Gas laws and molecular kinetic theory'),
 34:('Drgania i ruch harmoniczny','Oscillations and harmonic motion'),
 35:('Fale, interferencja i dyfrakcja','Waves, interference and diffraction'),
 36:('Akustyka, dźwięk i słuch','Acoustics, sound and hearing'),
 37:('Elektrostatyka — ładunek elektryczny i prawo Coulomba','Electrostatics — electric charge and Coulomb’s law'),
 39:('Prąd elektryczny i obwody','Electric current and circuits'),
 40:('Magnetyzm i pole magnetyczne','Magnetism and magnetic fields'),
 41:('Indukcja elektromagnetyczna','Electromagnetic induction'),
 42:('Fale elektromagnetyczne i ich widmo','Electromagnetic waves and the electromagnetic spectrum'),
 43:('Optyka geometryczna, soczewki i wzrok','Geometrical optics, lenses and human vision'),
 45:('Fotony i efekt fotoelektryczny','Photons and the photoelectric effect'),
 46:('Mechanika kwantowa i modele atomu','Quantum mechanics and atomic models'),
 47:('Fizyka jądrowa, promieniotwórczość i reakcje jądrowe','Nuclear physics, radioactivity and nuclear reactions'),
 48:('Teoria względności i cząstki elementarne','Relativity and elementary particles'),
 49:('Materia, pierwiastki, związki i mieszaniny','Matter, elements, compounds and mixtures'),
 51:('Konfiguracja elektronowa, orbitale i liczby kwantowe','Electron configuration, orbitals and quantum numbers'),
 52:('Układ okresowy i właściwości okresowe','The periodic table and periodic trends'),
 53:('Wiązania jonowe, kowalencyjne i metaliczne','Ionic, covalent and metallic bonds'),
 54:('Geometria cząsteczek, VSEPR i hybrydyzacja','Molecular geometry, VSEPR and hybridization'),
 55:('Oddziaływania międzycząsteczkowe i właściwości wody','Intermolecular interactions and the properties of water'),
 56:('Mol, masa molowa i stała Avogadra','The mole, molar mass and Avogadro’s constant'),
 57:('Równania reakcji chemicznych i stechiometria','Chemical equations and stoichiometry'),
 59:('Elektrolity i dysocjacja elektrolityczna','Electrolytes and electrolytic dissociation'),
 60:('Kwasy, zasady i pH','Acids, bases and pH'),
 61:('Roztwory buforowe, hydroliza soli i miareczkowanie kwasowo-zasadowe','Buffer solutions, salt hydrolysis and acid–base titration'),
 62:('Termochemia, entalpia i prawo Hessa','Thermochemistry, enthalpy and Hess’s law'),
 63:('Kinetyka chemiczna i kataliza','Chemical kinetics and catalysis'),
 65:('Tlenki, wodorotlenki i amfoteryczność','Oxides, hydroxides and amphoterism'),
 66:('Sole, strącanie osadów i równowagi rozpuszczalności','Salts, precipitation and solubility equilibria'),
 67:('Metale, niemetale i reaktywność chemiczna','Metals, nonmetals and chemical reactivity'),
 68:('Reakcje utleniania i redukcji','Oxidation–reduction reactions'),
 70:('Elektroliza i korozja','Electrolysis and corrosion'),
 71:('Analiza jakościowa i ilościowa','Qualitative and quantitative chemical analysis'),
 72:('Chemia węgla i nazewnictwo organiczne','Carbon chemistry and organic nomenclature'),
 73:('Alkany i cykloalkany','Alkanes and cycloalkanes'),
 74:('Alkeny i alkiny','Alkenes and alkynes'),
 75:('Związki aromatyczne','Aromatic compounds'),
 77:('Mechanizmy reakcji organicznych','Organic reaction mechanisms'),
 78:('Fluorowcopochodne węglowodorów','Halogen derivatives'),
 79:('Alkohole i fenole','Alcohols and phenols'),
 76:('Izomeria konstytucyjna i stereochemia','Structural isomerism and stereochemistry'),
 69:('Elektrochemia i ogniwa galwaniczne','Electrochemistry and galvanic cells'),
 64:('Równowaga chemiczna i reguła przekory','Chemical equilibrium and Le Chatelier’s principle'),
 58:('Roztwory, rozpuszczalność i stężenie','Solutions, solubility and concentration'),
 50:('Budowa atomu, izotopy i jony','Atomic structure, isotopes and ions'),
 44:('Optyka falowa, interferencja i polaryzacja','Wave optics, interference and polarization'),
 38:('Pole elektryczne, potencjał i kondensatory','Electric fields, electric potential and capacitors'),
 33:('Termodynamika — energia, entropia i kierunek przemian','Thermodynamics — energy, entropy and the direction of physical processes'),
 31:('Temperatura, ruch cieplny i energia wewnętrzna','Temperature, thermal motion and internal energy'),
 27:('Ruch po okręgu','Circular motion — the physics of rotation'),
 23:('Zasady dynamiki Newtona','Newton’s laws and dynamics'),
 21:('Przestrzeń, czas, ruch i układy odniesienia','Space, time, motion and reference frames'),
 20:('Kombinatoryka, rachunek prawdopodobieństwa i statystyka','Combinatorics, probability and statistics'),
 19:('Optymalizacja i dowody matematyczne','Optimization and mathematical proofs'),
 18:('Pochodne i chwilowe tempo zmian','Derivatives and instantaneous rates of change'),
 16:('Geometria przestrzenna i stereometria','Spatial geometry and stereometry'),
 15:('Wektory i geometria analityczna','Vectors and analytic geometry'),
})
def check_continuation(soup, n):
 elements=soup.select('h1,h2,h3,h4,h5,h6')
 headings=[' '.join(h.stripped_strings) for h in elements]
 expected=[rf'AES\s*[—–-]\s*Lesson {n}/170']+[rf'Part {part}\b.*' for part in 'I II III IV V VI VII VIII IX X'.split()]+[r'AES\s*[—–-]\s*Progress']
 if n<170:expected.append(rf'Next lesson\s*[—–-]\s*Lesson {n+1}/170')
 cursor=0
 for pattern in expected:
  while cursor<len(headings) and not re.fullmatch(pattern,headings[cursor],re.I):cursor+=1
  if cursor==len(headings):raise ValueError(f'Incomplete lesson {n}: missing or out-of-order heading {pattern}')
  if re.fullmatch(r'AES\s*[—–-]\s*Progress',headings[cursor],re.I):progress=elements[cursor]
  cursor+=1
 footer=' '.join(progress.find_all_next(string=True))
 footer=re.split(r'Next lesson\s*[—–-]',footer,maxsplit=1,flags=re.I)[0]
 if not re.search(rf'Entire integrated curriculum\s*[:—–-]?\s*{n}\s*/\s*170\b',footer,re.I):
  raise ValueError(f'Incomplete lesson {n}: missing curriculum count in progress footer')

# Validate the entire batch before replacing any saved lesson.
for n in names:
 p=d/f'lesson-{n}.html'
 if n>=77 and p.exists():check_continuation(BeautifulSoup(p.read_text('utf-8-sig'),'html.parser'),n)

for n,(pl,en) in names.items():
 p=d/f'lesson-{n}.html'
 if not p.exists():continue
 soup=BeautifulSoup(p.read_text('utf8'),'html.parser');text=soup.get_text(' ',strip=True)
 marker='Architecture established' if n==0 else f'Lesson {n}/170'
 if marker.lower() not in text.lower() or len(text)<2000:raise ValueError(f'Incomplete lesson {n}')
 slug=f'lesson-{n}';import_file(p,slug)
 prompt="Alright, let's go through the entire curriculum\n\nBiology, Chemistry, Math, physics" if n==0 else ('N' if n == 1 else 'n')
 entries[slug] = {'slug':slug,'pl':f'Lekcja {n} · {pl}','en':f'Lesson {n} · {en}','prompt':prompt}
 print(f'Imported lesson {n}: {len(soup.select("img"))} image references, {len(soup.select("table"))} tables')
rows = [row for slug, row in entries.items() if not slug.startswith('lesson-')]
rows.extend(entries[f'lesson-{n}'] for n in sorted(names) if f'lesson-{n}' in entries)
index.write_text(json.dumps(rows,ensure_ascii=False,indent=2)+'\n','utf8')
