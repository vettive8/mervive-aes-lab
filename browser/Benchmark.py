import os, sys, time, tempfile, threading, statistics, subprocess, json, shutil
from pathlib import Path
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import psutil

apps = {
    "Mervive": str(Path(__file__).resolve().parent / "bin" / "Mervive.exe"),
    "Chrome": r"C:\Program Files\Google\Chrome\Application\chrome.exe",
    "Edge": r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
}
ready = set()
page = """<!doctype html><meta charset=utf-8><title>Conversation fixture</title>
<style>main{max-width:750px;margin:auto;font:16px system-ui}article{padding:10px;border-bottom:1px solid silver}</style><main></main>
<script>
const main=document.querySelector('main');
for(let i=0;i<1200;i++){
 const item=document.createElement('article');
 item.innerHTML='<h3>Practice '+i+'</h3><p>Explain the calculation and check the result.</p><pre>2x + 8 = 32</pre>';
 main.append(item);
}
main.getBoundingClientRect();window.scrollTo(0,document.body.scrollHeight);
fetch('/ready'+location.pathname);
</script>"""
class Handler(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path.startswith('/ready/'):
            ready.add(self.path[6:])
        payload = page.encode() if self.path.startswith('/tab') else b''
        self.send_response(200)
        self.send_header('Content-Type','text/html')
        self.end_headers()
        self.wfile.write(payload)
    def log_message(self,*args): pass

def measure(name, count, server, live=False):
    ready.clear()
    profile = tempfile.mkdtemp(prefix='mervive-benchmark-')
    env = os.environ.copy()
    urls = ['http://127.0.0.1:%d/tab%d' % (server.server_port,n) for n in range(count)]
    if live: urls = ['https://chatgpt.com/']
    args = [apps[name]]
    if name == 'Mervive':
        env['WEBVIEW2_USER_DATA_FOLDER'] = profile
    else:
        args += ['--user-data-dir='+profile,'--no-first-run','--no-default-browser-check','--disable-extensions','--disable-background-mode','--disable-sync']
    start = time.monotonic()
    proc = subprocess.Popen(args + urls, env=env)
    root = psutil.Process(proc.pid)
    try:
        if live:
            from mervive_window_title import window_title
            while 'chatgpt' not in window_title(proc.pid).lower() and time.monotonic()-start < 35:
                time.sleep(.2)
            title = window_title(proc.pid)
            if 'chatgpt' not in title.lower(): raise RuntimeError(title)
            ready.add('/tab0')
        while len(ready)<count and time.monotonic()-start < 45 and proc.poll() is None:
            time.sleep(.05)
        if len(ready)!=count: raise RuntimeError('Only %d/%d tabs ready' % (len(ready), count))
        elapsed = time.monotonic()-start
        time.sleep(8 if live else 3)
        samples=[]
        for _ in range(3):
            processes = [root]+root.children(recursive=True)
            total=0
            for p in processes:
                try: total += p.memory_full_info().uss
                except psutil.NoSuchProcess: pass
            samples.append(total/1048576)
            time.sleep(1)
        return dict(browser=name,tabs=count,ready_seconds=round(elapsed,2),private_MiB=round(statistics.median(samples)))
    finally:
        try: children = root.children(recursive=True)
        except psutil.NoSuchProcess: children=[]
        for p in [root]+children:
            try: p.terminate()
            except psutil.NoSuchProcess: pass
        psutil.wait_procs([root]+children,timeout=3)
        shutil.rmtree(profile,ignore_errors=True)
if __name__=='__main__':
    server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
    threading.Thread(target=server.serve_forever,daemon=True).start()
    if '--live' in sys.argv:
        for name in apps:
            try: print(json.dumps(measure(name,1,server,True)),flush=True)
            except Exception as exc: print(name,repr(exc),flush=True)
        sys.exit()
    for order in [list(apps),list(reversed(apps))]:
        for count in [1,3]:
            for name in order:
                try: print(json.dumps(measure(name,count,server)),flush=True)
                except Exception as exc: print(name,count,repr(exc),flush=True)


