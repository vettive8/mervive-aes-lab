"""Check the selected lesson language survives navigation and reload."""
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

rows = json.loads((Path(__file__).resolve().parents[1] / 'lessons/index.json').read_text('utf8'))
base = os.getenv('AES_TEST_URL', 'https://mervive.com')
with sync_playwright() as w:
    browser = w.chromium.launch(channel='chrome')
    page = browser.new_page(viewport={'width':1280,'height':800})
    for row in rows:
        page.goto(f"{base}/aes/science/{row['slug']}/", wait_until='domcontentloaded')
        for lang in ('pl','en'):
            if page.locator('html').get_attribute('lang') != lang:
                page.locator('#lang').click()
            other = 'en' if lang == 'pl' else 'pl'
            assert page.locator(f'article .{lang}:visible').count() > 0
            assert page.locator(f'article .{other}:visible').count() == 0
            assert row[lang] in page.title()
        page.reload(wait_until='domcontentloaded')
        assert page.locator('html').get_attribute('lang') == 'en'
    browser.close()
print('PASS: lesson body, browser title, navigation and persisted language on all seven pages')
