"""Exercise the new lesson controls against the published course."""
import os
import json
from pathlib import Path
from playwright.sync_api import sync_playwright

base = os.environ.get('AES_TEST_URL','https://mervive.com')
with sync_playwright() as w:
    browser = w.chromium.launch(channel='chrome')
    page = browser.new_page(viewport={'width':1280,'height':800})
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    index = Path(__file__).resolve().parents[1] / "lessons/index.json"
    published = {row["slug"] for row in json.loads(index.read_text("utf-8"))}
    for number in (n for n in range(8,80) if f"lesson-{n}" in published):
        reply = page.goto(f'{base}/aes/science/lesson-{number}/',wait_until='domcontentloaded')
        assert reply.ok
        for language in ('pl','en'):
            if page.locator('html').get_attribute('lang') != language:
                page.locator('#lang').click()
            labs = page.locator('.function-lab:visible')
            assert labs.count() == (2 if number in (11,14) else 1), (number,language,labs.count())
            for lab in labs.all():
                value=lab.locator(':scope > output')
                original=value.inner_text()
                plot=lab.locator('svg')
                shape=plot.inner_html()
                slider=lab.locator('input').first
                slider.fill(slider.get_attribute('max'))
                assert value.inner_text()!=original and plot.inner_html()!=shape, (number,language)
                lab.locator('button').click()
                assert value.inner_text()==original
        print('PASS', number, flush=True)
    assert not errors,errors
    browser.close()
