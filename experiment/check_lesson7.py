from pathlib import Path
from bs4 import BeautifulSoup
from playwright.sync_api import sync_playwright
source=BeautifulSoup((Path(__file__).resolve().parents[1]/"lessons/lesson-7.html").read_text("utf8"),"html.parser")
expected={"pl":set(),"en":set()}
section=None
for node in source.find(string="Part I — English").find_parent("h1").parent.find_all(recursive=False):
 title=node.get_text(strip=True) if node.name=="h1" else ""
 if title=="Part I — English":section="en"
 if title=="Part II — Polish":section="pl"
 if title.startswith("Part III"):break
 if section:expected[section].update(i["src"] for i in node.select("img[src]"))
with sync_playwright() as w:
 b=w.chromium.launch(channel='chrome');p=b.new_page();p.goto('https://mervive.com/aes/science/lesson-7/',wait_until='domcontentloaded')
 sets=[]
 for lang in ['pl','en']:
  if p.locator('html').get_attribute('lang')!=lang:p.locator('#lang').click()
  imgs=p.locator(f'article .{lang} img:visible').evaluate_all('els=>els.map(e=>e.src)')
  sets.append(set(imgs));assert set(imgs)==expected[lang]
  lab=p.locator('.math-figure:visible')
  assert '[1, 5]' in lab.inner_text()
  lab.locator('input').first.fill('4');lab.locator('input').last.fill('3')
  assert '[1, 7]' in lab.inner_text()
  lab.locator('button').last.click()
  assert '(−∞, 1] ∪ [7, ∞)' in lab.inner_text()
  print(lang,len(imgs),p.locator('.lesson-plot:visible').count())
 assert all(sets) and sets[0]!=sets[1]
 b.close()

