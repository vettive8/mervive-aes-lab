(() => {
  if (location.origin !== "https://chatgpt.com" || window !== window.top) return;
  async function recoverImages(urls) {
    const id = crypto.randomUUID();
    return new Promise(resolve => {
      function finish(images) {
        clearTimeout(timer);
        chrome.webview.removeEventListener("message", receive);
        resolve(images);
      }
      function receive(event) {
        if (event.data.lessonExportId === id) finish(event.data.images);
      }
      const timer = setTimeout(() => finish({}), 15000);
      chrome.webview.addEventListener("message", receive);
      chrome.webview.postMessage({lessonExportId:id, urls});
    });
  }
  if (globalThis.merviveLessonExport) { globalThis.merviveLessonExport(); return; }
  const allowed = new Set("p div span section article h1 h2 h3 h4 h5 h6 ul ol li dl dt dd table thead tbody tfoot tr th td caption figure figcaption a strong b em i sub sup blockquote pre code br hr s del".split(" "));
  function url(value) {
    try {
      const u = new URL(value, location.href);
      return value && ["http:", "https:"].includes(u.protocol) ? u.href : "";
    } catch { return ""; }
  }
  const pause = ms => new Promise(resolve => setTimeout(resolve,ms));
  async function waitFor(read) {
    for (let i=0;i<45;i++) {
      const result=read();
      if(result) return result;
      await pause(120);
    }
    throw new Error("Nie udało się odczytać galerii / Gallery did not load");
  }
  function viewerButton(label) {
    return document.querySelector('button[aria-label="'+label+'"]');
  }
  async function gallery(first) {
    if(viewerButton("Close viewer")) throw new Error("Zamknij galerię / Close the viewer");
    first.click();
    const items=[];
    try {
      for(let position=1;;position++) {
        const item=await waitFor(()=>{
          const close=viewerButton("Close viewer");
          let root=close?.closest('[role="dialog"],dialog,[aria-modal=true]') || close;
          // Some images have no publisher link. Scope by the viewer counter and
          // photo, rather than walking into unrelated links elsewhere in the chat.
          while(root && root!==document.body &&
            !(root.querySelector("img") && /\b\d+\s+(?:of|z)\s+\d+\b/i.test(root.innerText))) root=root.parentElement;
          if(!root||root===document.body) return;
          const counter=root.innerText.match(/\b(\d+)\s+(?:of|z)\s+(\d+)\b/i);
          if(!counter||Number(counter[1])!==position) return;
          const photo=[...root.querySelectorAll('img')].filter(x=>x.getBoundingClientRect().width>80).sort((a,b)=>b.clientWidth-a.clientWidth)[0];
          const source=[...root.querySelectorAll('a[href]')].find(a=>/^https?:/.test(a.href) && a.innerText.trim());
          if(!photo||!url(photo.currentSrc||photo.src)) return;
          const src=photo.currentSrc||photo.src;
          // The viewer counter identifies a slide, even when two slides share an image URL.
          return {src,source:source?.href || "",title:source?.innerText.trim() || photo.alt || ("Image "+position),total:Number(counter[2])};
        });
        items.push(item);
        if(position===item.total) return items;
        const next=viewerButton("Next image");
        if(!next) throw new Error("Brak kolejnego zdjęcia / Missing next image");
        next.click();
      }
    } finally {viewerButton("Close viewer")?.click();}
  }
  function findGroups(host) {
    const groups=new Map();
    for(const first of host.querySelectorAll('button[aria-label="Open image 1"]')) {
      let group=first.parentElement;
      while(group && group!==host && !group.querySelector('button[aria-label="Open image 2"]')) group=group.parentElement;
      if(group && group!==host && group.querySelectorAll('button[aria-label="Open image 1"]').length===1) groups.set(group,first);
    }
    return groups;
  }

  async function exportLesson(host, online) {
    const out = document.implementation.createHTMLDocument("");
    const main = out.createElement("main");
    out.body.append(main);
    const images = [];
    const groups = online ? findGroups(host) : new Map();
    const pending = [];
    function copy(src, parent) {
      if(groups.has(src)) {
        const group=out.createElement("section");
        group.dataset.gallery="";
        pending.push([group,groups.get(src)]);
        parent.append(group);
        return;
      }
      if (src.nodeType === Node.TEXT_NODE) { parent.append(src.textContent); return; }
      if (src.nodeType !== Node.ELEMENT_NODE || src.matches("script,style,textarea,input,nav,[data-lesson-tools],.katex-html,[data-testid*=copy-turn]")) return;
      const tag = src.localName;
      if (src.matches(".katex")) {
        const tex = src.querySelector('annotation[encoding="application/x-tex"]')?.textContent;
        if (tex) {
          const math = out.createElement("span");
          math.dataset.tex = tex;
          math.textContent = tex;
          parent.append(math);
          return;
        }
      }
      if (tag === "img" || tag === "canvas" || tag === "svg") {
        if (tag === "svg" && (src.closest("button,a") || src.getBoundingClientRect().width < 40)) return;
        const img = out.createElement("img");
        img.alt = src.getAttribute("alt") || src.getAttribute("aria-label") || "";
        const original = src.currentSrc || src.getAttribute("src") || "";
        if (url(original)) img.dataset.original = url(original);
        if (online && url(original)) {
          img.src=url(original); images.push({img,original}); parent.append(img); return;
        }
        try {
          if (tag === "svg") {
            // Render only graphical SVG elements, without interactive or external content.
            const clone = src.cloneNode(true);
            clone.querySelectorAll("script,style,foreignObject,image,use,animate,set").forEach(n => n.remove());
            for (const el of [clone,...clone.querySelectorAll("*")])
              for (const a of [...el.attributes]) if (/^on|href$|^style$/i.test(a.name)) el.removeAttribute(a.name);
            img.src = "data:image/svg+xml," + encodeURIComponent(new XMLSerializer().serializeToString(clone));
          } else if (tag === "canvas") img.src = src.toDataURL();
          else if (/^data:image\//i.test(original)) img.src = original;
          else {
            const canvas = document.createElement("canvas");
            canvas.width = src.naturalWidth; canvas.height = src.naturalHeight;
            if (canvas.width && canvas.height) {
              canvas.getContext("2d").drawImage(src, 0, 0);
              img.src = canvas.toDataURL("image/png");
            }
          }
        } catch { /* A cross-origin image can still be present in the browser archive. */ }
        images.push({img, original});
        parent.append(img);
        return;
      }
      if (tag === "button" && !src.querySelector("img,canvas,a[href]")) return;
      const dest = allowed.has(tag) ? out.createElement(tag) : parent;
      if (dest !== parent) {
        if (tag === "a" && url(src.getAttribute("href"))) dest.href = url(src.getAttribute("href"));
        for (const attr of ["colspan","rowspan","start"]) if (/^\d+$/.test(src.getAttribute(attr))) dest.setAttribute(attr,src.getAttribute(attr));
        parent.append(dest);
      }
      for (const node of src.childNodes) copy(node,dest);
    }
    copy(host,main);
    for(const [section,button] of pending) {
      for(const item of await gallery(button)) {
        const fig=out.createElement("figure"),img=out.createElement("img"),caption=out.createElement("figcaption"),a=out.createElement("a");
        img.src=item.src;img.alt=item.title;
        if(item.source){a.href=item.source;a.textContent=item.title;caption.append(a);}else{caption.textContent=item.title;}
        fig.append(img,caption);section.append(fig);images.push({img,original:item.src});
      }
      await pause(180);
    }
    const missing = images.filter(({img}) => !img.hasAttribute("src"));
    if (missing.length) {
      let recovered = {};
      try { recovered = await recoverImages(missing.map(x=>x.original)) || {}; } catch {}
      for (const {img,original} of missing) if (recovered[original]) img.src = recovered[original];
    }
    let embedded = 0;
    for (const {img,original} of images) {
      if (img.hasAttribute("src")) { embedded++; continue; }
      const target = out.createElement(url(original) ? "a" : "span");
      if (url(original)) target.href = url(original);
      target.textContent = "[Brak obrazu / Missing image] " + (img.alt || original);
      img.replaceWith(target);
    }
    out.title = main.querySelector("h1,h2,h3")?.textContent.trim() || "AES lesson";
    const meta = out.createElement("meta"); meta.charset="utf-8"; out.head.prepend(meta);
    const style=out.createElement("style");style.textContent="body{max-width:78ch;margin:3rem auto;padding:0 1rem;font:18px/1.6 system-ui}img{max-width:100%;height:auto}table{border-collapse:collapse}td,th{border:1px solid #aaa;padding:.4em}pre{white-space:pre-wrap}";out.head.append(style);
    const text = (host.innerText || "") + "\n\n" + [...new Set([...main.querySelectorAll("a[href]")].map(a=>a.href))].join("\n");
    return {html:"<!doctype html>\n"+out.documentElement.outerHTML,text: online ? main.outerHTML : text,title:out.title,embedded,total:images.length};
  }
  const icons = {
    copy: '<rect x="8" y="8" width="12" height="13" rx="3"/><path d="M16 8V6a3 3 0 0 0-3-3H6a3 3 0 0 0-3 3v8a3 3 0 0 0 3 3h2"/>',
    save: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3"/>',
    chat: '<path d="M7 16H5l-3 3V6a3 3 0 0 1 3-3h11a3 3 0 0 1 3 3v1"/><path d="M10 8h9a2 2 0 0 1 2 2v11l-4-3h-7a2 2 0 0 1-2-2v-6a2 2 0 0 1 2-2Z"/>',
    done: '<path d="m4 12 5 5L20 6"/>',
    busy: '<circle cx="12" cy="12" r="8"/><path d="M12 7v5l3 2"/>',
    error: '<circle cx="12" cy="12" r="9"/><path d="M12 7v6m0 3v.5"/>'
  };
  function draw(btn, kind) {
    btn.innerHTML='<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">'+icons[kind]+'</svg>';
  }
  function iconButton(kind, title, action) {
    const btn=document.createElement("button");
    btn.type="button";btn.className="mervive-export-icon";btn.title=btn.ariaLabel=title;draw(btn,kind);
    btn.onclick=async()=>{
      if(btn.disabled)return;
      btn.disabled=true;draw(btn,"busy");
      try {
        console.info("[Mervive export] start",kind);
        await action();console.info("[Mervive export] complete",kind);draw(btn,"done");btn.title="Skopiowano / Copied";
        if(kind==="save")btn.title="Zapisano / Saved";
      } catch(e) {console.error("[Mervive export] failed",kind,e);draw(btn,"error");btn.title="Błąd / Error · "+e.message;}
      finally {
        btn.disabled=false;
        clearTimeout(btn.resetIcon);
        btn.resetIcon=setTimeout(()=>{btn.title=title;draw(btn,kind);},4500);
      }
    };
    return btn;
  }
  function clipboard(content) {
    return navigator.clipboard.write([new ClipboardItem(Object.fromEntries(
      [["text/html","html"],["text/plain","text"]].map(([type,key])=>[type,content.then(x=>new Blob([x[key]],{type}))])
    ))]);
  }
  const messageSelector='[data-user-message-bubble], [data-message-author-role="user"], [data-response-body], [data-message-author-role="assistant"]';
  async function exportConversation() {
    const path=location.pathname;
    const area=document.querySelector(".thread-scroll-container") || document.querySelector('[role="region"][aria-label*="conversation" i]') || document.scrollingElement;
    const origin=area.scrollTop;
    const parts=new Map(),expected=new Set(),order=new Map();
    const scope=document.querySelector('[data-rail-chat-transcript]') || document.querySelector('main') || document.body;
    function keyFor(el) {
      const turn=el.closest('[data-turn-key],[data-content-search-turn-key],article,[data-testid^="conversation-turn-"]');
      const role=el.matches('[data-user-message-bubble],[data-message-author-role="user"]')?"user":"assistant";
      const stable=el.getAttribute("data-response-body")||el.closest("[data-message-id]")?.dataset.messageId||
        el.querySelector("[data-chatgpt-selection-message-id]")?.dataset.chatgptSelectionMessageId||
        turn?.dataset.contentSearchTurnKey||turn?.dataset.turnKey||turn?.dataset.testid||turn?.id;
      return {key:stable?role+":"+stable:el,role};
    }
    async function collect() {
      const nodes=[...scope.querySelectorAll(messageSelector)].filter(el=>!el.parentElement.closest(messageSelector));
      for(const el of nodes) {
        const {key,role}=keyFor(el);
        expected.add(key);
        if(parts.has(key)||!el.isConnected||(!el.textContent.trim()&&!el.querySelector("img,canvas")))continue;
        const x=await exportLesson(el,true);
        const doc=new DOMParser().parseFromString(x.html,"text/html");
        const body=doc.querySelector("main");
        if(!body.textContent.trim()&&!body.querySelector("img"))continue;
        parts.set(key,'<section data-role="'+role+'"><h2>'+(role==="user"?"User":"Assistant")+'</h2>'+body.innerHTML+'</section>');
        // Virtual layouts can also keep the latest reply mounted far below the viewport.
        // Record document-order relationships every time two messages coexist.
      }
      let previous=null;
      for(const el of nodes){const {key}=keyFor(el);if(!order.has(key))order.set(key,new Set());if(previous!==null)order.get(previous).add(key);previous=key;}
    }
    try {
      let stable=0,first=null;
      const startTime=Date.now();
      while(stable<6){
        if(Date.now()-startTime>120000)throw Error("Older messages did not finish loading");
        if(path!==location.pathname)throw Error("Conversation changed");
        area.scrollTo({top:0,behavior:"instant"});await pause(250);
        const el=scope.querySelector(messageSelector);
        const key=el&&keyFor(el).key;
        stable=key&&key===first&&area.scrollTop<2&&!/loading older messages/i.test(scope.innerText.slice(0,100))?stable+1:0;
        first=key;
        if(!el&&Date.now()-startTime>15000&&!scope.querySelector('[data-virtualized-turn]'))throw Error("No conversation messages found");
      }
      let bottom=0;
      while(bottom<4){
        if(location.pathname!==path)throw Error("Conversation changed");
        await collect();
        const pending=[...scope.querySelectorAll(messageSelector)].filter(el=>{
          const rect=el.getBoundingClientRect();return rect.bottom>=0 && rect.top<=innerHeight && !parts.has(keyFor(el).key);
        });
        if(pending.length) {
          for(let attempt=0;attempt<12 && pending.some(el=>!parts.has(keyFor(el).key));attempt++){await pause(200);await collect();}
        }
        const end=area.scrollHeight-area.clientHeight;
        if(area.scrollTop>=end-2){bottom++;await pause(250);continue;}
        bottom=0;
        const step=Math.max(180,area.clientHeight*.8);
        area.scrollBy({top:step,behavior:"instant"});await pause(150);
      }
      if(!parts.size||[...expected].some(key=>!parts.has(key)))throw Error("Some messages did not finish loading");
      const incoming=new Map([...parts.keys()].map(key=>[key,0]));
      for(const after of order.values())for(const k of after)incoming.set(k,incoming.get(k)+1);
      const queue=[...incoming].filter(([,n])=>n===0).map(([k])=>k),result=[];
      for(const k of queue){result.push(parts.get(k));for(const next of order.get(k)||[]){incoming.set(next,incoming.get(next)-1);if(incoming.get(next)===0)queue.push(next);}}
      if(result.length!==parts.size)throw Error("Message order changed; retry");
      const html='<main>'+result.join("\n")+'</main>';
      return {html,text:html};
    } finally {if(path===location.pathname)area.scrollTo({top:origin,behavior:"instant"});}
  }
  function mount() {
    if(!document.getElementById("mervive-icon-styles")){
      const style=document.createElement("style");style.id="mervive-icon-styles";
      style.textContent=".mervive-export-icon{display:inline-flex;align-items:center;justify-content:center;width:32px;height:32px;flex:none;padding:0;border:0;border-radius:8px;background:transparent;color:inherit;opacity:.7;cursor:pointer}.mervive-export-icon:hover,.mervive-export-icon:focus-visible{opacity:1;background:color-mix(in srgb,currentColor 10%,transparent)}.mervive-export-icon:disabled{cursor:progress}";
      document.head.append(style);
    }
    const menu=document.querySelector('button[aria-label="Chat actions"],button[data-testid="conversation-options-button"],header button[aria-label="More options"],button[aria-label="Opcje rozmowy"]');
    if(menu&&/\/c\/[^/]+/.test(location.pathname)&&!menu.parentElement.querySelector('[data-mervive-chat-copy]')){
      const btn=iconButton("chat","Kopiuj całą rozmowę / Copy entire conversation",()=>clipboard(exportConversation()));
      btn.dataset.merviveChatCopy="";menu.before(btn);
    }
    for(const host of document.querySelectorAll('[data-response-body], [data-message-author-role="assistant"]')){
      const turn=host.closest("[data-response-body]")||host.closest('article,[data-testid^="conversation-turn-"]')||host;
      const wrapper=turn.closest("[data-talvt-turn-state],article,[data-testid^=conversation-turn-]")||turn;
      const native=wrapper.querySelector('.turn-action-controls button[aria-label="Copy"],[data-testid="copy-turn-action-button"],button[aria-label="Copy"]');
      const row=native?.parentElement||turn;
      if(row.querySelector("[data-lesson-tools]"))continue;
      if(native)turn.querySelector("[data-lesson-tools]")?.remove();
      const bar=document.createElement("span");bar.dataset.lessonTools="";bar.style.display="inline-flex";
      bar.append(iconButton("copy","Kopiuj do Mervive / Copy to Mervive",()=>clipboard(exportLesson(turn,true))));
      bar.append(iconButton("save","Zapisz HTML / Save HTML",async()=>{
        const x=await exportLesson(turn,false);
        const a=document.createElement("a");a.href=URL.createObjectURL(new Blob([x.html],{type:"text/html;charset=utf-8"}));
        a.download=(x.title.replace(/[<>:"/\\|?*\x00-\x1f]/g," ").trim().slice(0,80)||"AES")+" - lesson.html";
        a.click();setTimeout(()=>URL.revokeObjectURL(a.href),60000);
      }));
      row.append(bar);
    }
  }
  function start() {
  globalThis.merviveLessonExport=mount;
  mount();
  let timer;
  new MutationObserver(()=>{if(!timer)timer=setTimeout(()=>{timer=0;mount();},200);}).observe(document.body,{subtree:true,childList:true});
  }
  if (document.body) start(); else addEventListener("DOMContentLoaded", start, {once:true});
})();
