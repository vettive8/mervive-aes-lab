"""Run the exporter on a loopback fixture with real Clipboard API access."""
import sys
from pathlib import Path
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from playwright.sync_api import sync_playwright
from bs4 import BeautifulSoup

class Fixture(BaseHTTPRequestHandler):
    def do_GET(self):
        self.send_response(200)
        self.send_header("Content-Type", "text/html; charset=utf-8")
        self.end_headers()
        self.wfile.write(b"""<article data-response-body="sample"><h1>Gallery test</h1>
<div><button aria-label="Open image 1" onclick="slide(1)">Preview</button>
<button aria-label="Open image 2">Preview</button></div></article>
<script>function slide(n){document.querySelector('aside')?.remove();let p=document.createElement('aside');
p.innerHTML='<button aria-label="Close viewer" onclick="this.parentElement.remove()">Close</button><img width="200" src="/same-picture"><a href="/credit/'+n+'">Source '+n+'</a><p>'+n+' of 3</p><button aria-label="Next image" onclick="slide('+(n+1)+')">Next</button>';if(n===2)p.querySelector('a').remove();document.body.append(p)}</script>""")
    def log_message(self,*args): pass

server=ThreadingHTTPServer(("127.0.0.1",0),Fixture)
Thread(target=server.serve_forever,daemon=True).start()
origin=f"http://127.0.0.1:{server.server_port}"
with sync_playwright() as w:
    browser=w.chromium.launch(channel="chrome")
    page=browser.new_context(permissions=["clipboard-read","clipboard-write"]).new_page()
    page.goto(origin)
    script=Path(sys.argv[1]).read_text("utf-8-sig").replace('location.origin !== "https://chatgpt.com"',f'location.origin !== "{origin}"',1)
    page.add_script_tag(content=script)
    btn=page.get_by_role("button",name="Kopiuj do Mervive / Copy to Mervive")
    btn.click()
    page.wait_for_function("!document.querySelector('[data-lesson-tools] button').disabled")
    print(btn.get_attribute("title"),flush=True)
    assert "Copied" in btn.get_attribute("title"),"Gallery failed to advance or a missing source prevented export"
    dom=BeautifulSoup(page.evaluate("navigator.clipboard.readText()"),"html.parser")
    assert [a["href"] for a in dom.select("figure a")]==[f"{origin}/credit/{n}" for n in (1,3)]
    assert len(dom.select("figure img"))==3
    assert not dom.select("figure")[1].select_one("a")
    print("PASS: three images, both available credits, no invented source for slide 2.")
    browser.close()
server.shutdown()
