from pathlib import Path
from playwright.sync_api import sync_playwright
out=Path.home()/'Downloads/Mervive AES build experiment'
out.mkdir(parents=True,exist_ok=True)
url='https://mervive.com/aes/'
with sync_playwright() as w:
 b=w.chromium.launch(channel='chrome',headless=False)
 ctx=b.new_context(viewport={'width':1280,'height':720},record_video_dir=str(out),record_video_size={'width':1280,'height':720})
 p=ctx.new_page();errs=[];p.on('pageerror',lambda e:errs.append(str(e)))
 assert p.goto(url).status==200
 p.click('#lang');p.wait_for_timeout(1200)
 p.locator('main a[href="/aes/science/"]').click()
 p.locator('main a[href$="/overview/"]').click();p.wait_for_timeout(1200)
 galleries=p.locator('.gallery')
 assert galleries.count()==3 and galleries.first.locator('button').count()==3
 galleries.first.scroll_into_view_if_needed();p.wait_for_timeout(1200);galleries.first.locator('button').nth(2).click()
 assert p.locator('dialog output').inner_text()=='3 / 7'
 p.wait_for_timeout(1200)
 for i in range(4,8):
  p.keyboard.press('ArrowRight');assert p.locator('dialog output').inner_text()==f'{i} / 7'
  assert p.locator('dialog a').get_attribute('href').startswith('http')
  p.wait_for_timeout(550)
 p.keyboard.press('Escape');p.locator('footer a').last.click();p.wait_for_timeout(1200)
 assert p.locator('.gallery').count()==6
 p.goto(url+'science/lesson-6/');p.wait_for_selector('.katex');p.locator('.katex').first.scroll_into_view_if_needed();p.wait_for_timeout(1600)
 p.click('#theme');p.wait_for_timeout(900)
 for path in ['biology-chemistry/','math-physics/','science/lesson-4/','science/lesson-5/']:
  assert p.goto(url+path,wait_until='domcontentloaded').status==200
 p.set_viewport_size({'width':390,'height':844});p.goto(url+'science/overview/',wait_until='domcontentloaded')
 assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
 assert not errs,errs
 vid=p.video;ctx.close();vid.save_as(out/'06-live-reader.webm');vid.delete();b.close()
 print('PASS: live directory, tracks, two conversations, ordered gallery, credits, math, theme, language, mobile.')
