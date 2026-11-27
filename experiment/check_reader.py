"""Exercise the production reader or a local build with Chrome."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright

base = os.environ.get("AES_TEST_URL", "https://mervive.com") + "/aes/science/lesson-0/"
out = Path.home() / "Downloads" / "Mervive AES reader comparison"
out.mkdir(exist_ok=True)
with sync_playwright() as w:
    browser = w.chromium.launch(channel="chrome")
    for width, height in [(1536, 864), (390, 844)]:
        p = browser.new_page(viewport={"width": width, "height": height}, device_scale_factor=1.25)
        assert p.goto(base, wait_until="domcontentloaded").ok
        menu = p.locator("#menu")
        if width < 760:
            menu.click()
        assert p.locator('#sidebar [aria-current="page"]').count() == 1
        p.locator("#lang").click()
        assert p.locator("html").get_attribute("lang") == "en"
        p.locator("#theme").click()
        if width < 760:
            menu.click()
        g = p.locator(".gallery").last
        tiles = g.locator("button")
        assert tiles.count() == 3
        tiles.first.scroll_into_view_if_needed()
        if width > 760:
            assert tiles.first.bounding_box()["height"] > 220
        assert p.evaluate("document.documentElement.scrollWidth <= innerWidth")
        p.screenshot(path=str(out / f"after-gallery-previews-{width}.png"))
        tiles.nth(2).click()
        dlg = p.locator("dialog")
        assert dlg.locator("output").inner_text() == "3 / 9"
        assert dlg.locator("a").inner_text() == "frm.org ↗"
        assert dlg.locator("img").evaluate("el=>el.decode().then(()=>el.naturalWidth)") > 0
        assert dlg.locator("a").get_attribute("href").startswith("https://")
        p.screenshot(path=str(out / f"after-viewer-{width}.png"))
        dlg.locator(".prev").click()
        p.keyboard.press("ArrowLeft")
        assert dlg.locator(".prev").is_disabled()
        # Swipe the stage, then complete the gallery using its visible controls.
        dlg.locator(".stage").evaluate("""el=>{
          for(const [type,x] of [['touchstart',220],['touchend',65]]){
            const t=new Touch({identifier:1,target:el,clientX:x,clientY:123});
            el.dispatchEvent(new TouchEvent(type,{touches:type==='touchend'?[]:[t],changedTouches:[t]}));
          }
        }""")
        assert dlg.locator("output").inner_text() == "2 / 9"
        for i in range(3,10):
            dlg.locator(".next").click()
            assert dlg.locator("output").inner_text() == f"{i} / 9"
        assert dlg.locator(".next").is_disabled()
        p.keyboard.press("Escape")
        assert not dlg.is_visible()
        assert tiles.nth(2).evaluate("el=>document.activeElement === el")
        p.close()
        print("PASS", width, height, base)
    browser.close()
