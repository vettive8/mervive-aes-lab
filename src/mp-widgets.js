// Imported lessons contain declarative expression trees. Each widget has isolated state.
(() => {
  const namespaces = {svg: "http://www.w3.org/2000/svg"};
  const own = (value, key) => value != null && Object.hasOwn(value, key);
  const vnode = (tag, attrs = {}, children = []) => ({tag, attrs, children});
  const plain = () => Object.create(null);
  const forbidden = new Set(["__proto__", "constructor", "prototype"]);
  const globals = Object.assign(plain(), {
    Number, String, Math: Object.assign(plain(), {PI: Math.PI}),
    Array: length => Array(checkLength(length))
  });
  const mathFunctions = new Set(["abs", "cos", "sin", "tan", "exp", "log", "log10", "log2",
    "sqrt", "pow", "min", "max", "round", "ceil", "floor", "sign", "asin", "acos", "atan", "atan2"]);
  const arrayFunctions = new Set(["some", "find", "map", "flatMap", "filter", "reduce", "slice", "includes", "join", "indexOf", "fill"]);
  const ops = {
    "+": (a,b) => a+b, "-": (a,b) => a-b, "*": (a,b) => a*b, "/": (a,b) => a/b,
    "**": (a,b) => a**b, "%": (a,b) => a%b, "===": (a,b) => a===b, "!==": (a,b) => a!==b,
    "==": (a,b) => a==b, "!=": (a,b) => a!=b, "<": (a,b) => a<b, ">": (a,b) => a>b,
    "<=": (a,b) => a<=b, ">=": (a,b) => a>=b,
  };
  function checkLength(v) {
    if (!Number.isFinite(+v) || +v < 0 || +v > 5000) throw Error("Invalid model array size");
    return Math.floor(+v);
  }
  function property(obj, key) {
    if (forbidden.has(String(key)) || obj == null) return undefined;
    if (obj === globals.Array && key === "from") {
      return (items, mapper) => Array.from({length: checkLength(items.length)}, (_, i) =>
        mapper ? mapper(items[i], i) : items[i]);
    }
    if (obj === globals.Math && mathFunctions.has(key)) return Math[key];
    if (Array.isArray(obj) && arrayFunctions.has(key)) return (...args) => Array.prototype[key].apply(obj, args);
    if (Array.isArray(obj) && key === "sort") return (...args) => obj.slice().sort(...args);
    if (typeof obj === "string" && key === "padStart") return (length, fill) => obj.padStart(checkLength(length), fill);
    if (typeof obj === "string" && ["includes","split","toLowerCase","toUpperCase"].includes(key)) return (...args) => String.prototype[key].apply(obj,args);
    if (typeof obj === "number" && ["toFixed", "toLocaleString","toPrecision","toExponential"].includes(key)) return (...args) => Number.prototype[key].apply(obj, args);
    return own(obj, key) && typeof obj !== "function" ? obj[key] : undefined;
  }
  function run(expr, scope) {
    if (!Array.isArray(expr)) return expr;
    const [op, a, b, c] = expr;
    const read = x => run(x, scope);
    switch (op) {
      case "var": return scope.get(a);
      case "obj": return Object.assign(plain(), Object.fromEntries(Object.entries(a).map(([k,v])=>[k,read(v)])));
      case "arr": return expr.slice(1).flatMap(x => Array.isArray(x) && x[0]==="spread" ? read(x[1]) : [read(x)]);
      case "str": return expr.slice(1).map(read).join("");
      case "get": return property(read(a), read(b));
      case "call": {
        const fn = read(a);
        if (typeof fn !== "function") throw Error("Unknown model function " + JSON.stringify(a));
        const args = expr.slice(2).flatMap(x => Array.isArray(x) && x[0]==="spread" ? read(x[1]) : [read(x)]);
        return fn(...args);
      }
      case "fn": return (...values) => {
        const locals = new Map(scope);
        a.forEach((key,i) => locals.set(key,values[i]));
        return run(b,locals);
      };
      case "let": scope.set(a,read(b)); return undefined;
      case "block": {
        let v;
        for (const stmt of expr.slice(1)) v=read(stmt);
        return v;
      }
      case "el": return vnode(a, Object.fromEntries(Object.entries(b).map(([k,v])=>[k,read(v)])),c.map(read));
      case "!": return !read(a);
      case "?": return read(a) ? read(b) : read(c);
      case "&&": return read(a) && read(b);
      case "||": return read(a) || read(b);
      case "+": if (expr.length===2) return +read(a); break;
      case "-": if (expr.length===2) return -read(a); break;
    }
    if (own(ops,op)) return ops[op](read(a),read(b));
    throw Error("Unsupported model operator " + op);
  }

  const svgAttrs = new Set("id x y x1 y1 x2 y2 cx cy r rx ry width height d viewBox stroke fill color transform opacity strokeWidth strokeDasharray strokeOpacity fillOpacity markerEnd markerWidth markerHeight refX refY orient textAnchor fontSize clipPath points".split(" "));
  const svgCase = {strokeWidth:"stroke-width",strokeDasharray:"stroke-dasharray",strokeOpacity:"stroke-opacity",fillOpacity:"fill-opacity",markerEnd:"marker-end",textAnchor:"text-anchor",fontSize:"font-size",clipPath:"clip-path"};
  const svgTags = new Set("svg g circle line rect ellipse path polygon polyline defs marker clipPath text title desc".split(" "));
  const htmlTags = {row:"div",box:"div",grid:"div","grid-item":"div",card:"section",title:"strong",caption:"span",label:"span",text:"span",spacer:"span",divider:"hr",table:"div","table-row":"div","table-cell":"div"};
  function translate(s) {
    const labels=window.mpWidgetLabels, key=s.trim();
    const t=labels && own(labels,key) && labels[key]?.[document.documentElement.lang];
    return typeof t==="string" ? s.replace(key,t) : s;
  }
  function safeColor(value) {
    if (typeof value !== "string") return "";
    if (/^(none|transparent|currentColor|white|black|#[\da-f]{3,8}|rgba?\([\d.,%\s]+\))$/i.test(value)) return value;
    const named={subtle:"var(--paper)",muted:"var(--line)",primary:"var(--accent)",accent:"var(--accent)",default:"currentColor"};
    return own(named,value) ? named[value] : "";
  }
  function safeLength(v) {
    if (typeof v==="number" && Number.isFinite(v) && Math.abs(v)<=2000) return v+"px";
    return typeof v==="string" && /^\d{1,4}(\.\d+)?(px|%|rem|em)$/.test(v) ? v : "";
  }
  function chart(spec) {
    const data=spec.data||[], series=spec.series||[], xKey=spec.xKey;
    if (!series.length || !data.length) return vnode("caption",{},[]);
    const rows=data.filter(row=>row && row[xKey]!=null);
    if (!rows.length) return vnode("caption",{},[]);
    const numericX=spec.xAxisScale==="linear" || rows.every(row=>typeof row[xKey]==="number");
    const xVals=rows.map((r,i)=>numericX?Number(r[xKey]):i);
    const yVals=rows.flatMap(r=>series.map(line=>r[line.dataKey]).filter(v=>v!=null && Number.isFinite(+v)).map(Number));
    if (!yVals.length) return vnode("caption");
    const bar=spec.chartType==="bar", scatter=spec.chartType==="scatter";
    const lowX=Math.min(...xVals), highX=Math.max(...xVals);
    const lowY=Math.min(0,...yVals), highY=Math.max(0,...yVals);
    const width=330,base=153,left=48,usable=258;
    const xPad=bar ? usable/(2*rows.length) : 0;
    const x=i=>left+xPad+(usable-2*xPad)*(xVals[i]-lowX)/(highX-lowX||1);
    const y=v=>base-135*(v-lowY)/(highY-lowY||1);
    const num=v=>Number(v.toPrecision(3)).toString();
    const colors=["#2581bb","#d67e2e","#148b7a","#9954ae","#a76583"];
    const shapes=[vnode("path",{d:"M"+left+" 15 V"+base+" H310",fill:"none",stroke:"currentColor",opacity:.6})];
    for (let t=0;t<=4;t++) {
      const v=lowY+(highY-lowY)*t/4;
      shapes.push(vnode("line",{x1:left,y1:y(v),x2:309,y2:y(v),stroke:"currentColor",opacity:.13}));
      shapes.push(vnode("text",{x:left-4,y:y(v)+3,textAnchor:"end",fontSize:8,fill:"currentColor"},[num(v)]));
    }
    for (const i of [...new Set([0,Math.floor((rows.length-1)/2),rows.length-1])]) {
      shapes.push(vnode("text",{x:x(i),y:base+13,textAnchor:"middle",fontSize:8,fill:"currentColor"},[String(rows[i][xKey])]));
    }
    series.forEach((line,si)=>{
      const points=rows.flatMap((r,i)=>r[line.dataKey]!=null && Number.isFinite(+r[line.dataKey]) ? [[x(i),y(+r[line.dataKey])]]:[]);
      const color=colors[si%colors.length];
      if(bar) {
        const w=Math.min(29,usable/rows.length)*.8/series.length;
        points.forEach(([px,py])=>shapes.push(vnode("rect",{x:px-w*series.length/2+si*w,y:Math.min(py,y(0)),width:w,height:Math.abs(y(0)-py),fill:color})));
      } else {
        if(!scatter) shapes.push(vnode("path",{d:points.map(([px,py],i)=>(i?"L":"M")+px+","+py).join(" "),stroke:color,strokeWidth:2,fill:"none"}));
        points.forEach(([px,py])=>shapes.push(vnode("circle",{cx:px,cy:py,r:2.2,fill:color})));
      }
    });
    const legend=vnode("row",{},series.map((s,si)=>vnode("row",{},[
      vnode("box",{size:"10px",radius:"full",background:colors[si%colors.length]}),
      vnode("caption",{},[s.label||s.dataKey])
    ])));
    return vnode("box",{},[legend,vnode("svg",{viewBox:"0 0 "+width+" 174"},shapes),vnode("caption",{},[spec.xAxisLabel||xKey]),
      vnode("chart-data",{},[vnode("chart-summary",{},[document.documentElement.lang==="pl"?"Dane wykresu":"Chart data"]),
        vnode("table",{},[vnode("table-row",{},[xKey,...series.map(s=>s.label||s.dataKey)].map(k=>vnode("table-cell",{},[k]))),
          ...rows.map(r=>vnode("table-row",{},[xKey,...series.map(s=>s.dataKey)].map(k=>vnode("table-cell",{},[String(r[k]??"")]))))])])]);
  }
  const lessonState=new Map();
  const subscribers=new Map();
  function mount(figure, index) {
    const model = JSON.parse(figure.dataset.mpWidget);
    const uid = "mp" + index + "-";
    const slots = [...figure.querySelectorAll(":scope > [data-mp-slot]")];
    const state = lessonState;
    const idFor = value => uid + String(value).replace(/[^a-z\d_-]/gi,"");
    const remember = "aes-widget:" + location.pathname;
    // Remember only user-entered assessment state. Exploration resets on reload.
    const saveKeys=new Set(model.vars.filter(([key,,setter])=>setter && /^(?:score|done|mastered)/i.test(key)).map(d=>d[0]));
    let saved={};
    try {saved=JSON.parse(localStorage.getItem(remember))||{};} catch {}
    let timer=0;
    function schedule() {
      if(!timer) timer=requestAnimationFrame(()=>{timer=0;refresh();});
    }
    function initialValue(key, value) {
      if (saveKeys.has(key) && own(saved,key) && Array.isArray(value) && Array.isArray(saved[key]) &&
          saved[key].length<=128 && saved[key].every(v=>typeof v==="number" || (typeof v==="string" && /^\d{1,2}$/.test(v)))) return saved[key];
      return value;
    }
    function update() {
      const scope=new Map(Object.entries(globals));
      for(const [key,expr,setter] of model.vars) {
        if(setter) {
          if(!state.has(key)) state.set(key,initialValue(key,run(expr,scope)));
          scope.set(key,state.get(key));
          scope.set(setter,v=>{
            state.set(key,typeof v==="function"?v(state.get(key)):v);
            if(saveKeys.has(key)) {
              try {
                const latest=JSON.parse(localStorage.getItem(remember))||{};
                latest[key]=state.get(key);
                localStorage.setItem(remember,JSON.stringify(latest));
              } catch {}
            }
            for(const redraw of subscribers.get(key)) redraw();
          });
        } else scope.set(key,run(expr,scope));
      }
      const root=run(model.tree,scope);
      const dom=make(root,false,null);
      if(!dom) throw Error("Widget produced no content");
      if(!figure.hasAttribute("data-mp-ready")) {
        figure.replaceChildren(dom);
        figure.setAttribute("data-mp-ready","");
      } else patch(figure,figure.firstChild,dom);
      labelControls();
    }
    function labelControls() {
      const controls=figure.querySelectorAll('input[type="range"], select');
      for(const c of controls) {
        const desc=c.previousElementSibling;
        const candidate=desc?.querySelector(".mp-label") || c.closest(".mp-row")?.querySelector(".mp-caption,.mp-label,.mp-text");
        if(candidate && candidate.textContent.trim()) c.setAttribute("aria-label",candidate.textContent.trim());
        else if(!c.hasAttribute("aria-label")) c.setAttribute("aria-label",(document.documentElement.lang==="pl"?"Wartość":"Value")+" "+([...controls].indexOf(c)+1));
      }
    }
    function make(value, svg, radio) {
      if (value==null || typeof value==="boolean" || typeof value==="function") return document.createDocumentFragment();
      if (Array.isArray(value)) {
        const fragment=document.createDocumentFragment();
        value.forEach(v=>fragment.append(make(v,svg,radio)));
        return fragment;
      }
      if(typeof value !== "object") return document.createTextNode(typeof value==="string"?translate(value):String(value));
      const {tag,attrs:a,children}=value;
      if(tag==="fragment") return make(children,svg,radio);
      if(tag==="MerviveSlot") {
        const node=document.createElement("div");
        node.dataset.mpSlotPos=String(a.slot);
        if(!figure.hasAttribute("data-mp-ready") && slots[Number(a.slot)]) node.append(slots[Number(a.slot)]);
        return node;
      }
      if(tag==="Chart") return make(chart(a.content||{}),false,null);
      if(tag==="math") {
        const el=document.createElement("span");el.className="mp-math"; el.dataset.formula=String(a.value||"");
        if(window.katex) window.katex.render(el.dataset.formula,el,{displayMode:Boolean(a.block),throwOnError:false,trust:false});
        else el.textContent=el.dataset.formula;
        return el;
      }
      if(svg || tag==="svg") {
        if(!svgTags.has(tag)) return document.createDocumentFragment();
        const el=document.createElementNS(namespaces.svg,tag);
        for(const [key,v] of Object.entries(a)) {
          if(!svgAttrs.has(key) || v==null) continue;
          let val=String(v);
          if(key==="id") val=idFor(val);
          if(key==="clipPath" || key==="markerEnd") {
            const match=/^url\(#([A-Za-z\d_-]+)\)$/.exec(val);
            if(!match) continue;
            val="url(#"+idFor(match[1])+")";
          } else if(["stroke","fill","color"].includes(key)) {
            val=safeColor(v);
            if(!val) continue;
          }
          el.setAttribute(svgCase[key]||key,val);
        }
        if(tag==="svg") {
          el.removeAttribute("width"); el.removeAttribute("height");
          el.setAttribute("role","img");
          const inlineTitle=children.find(v=>v?.tag==="title");
          const context=figure.previousElementSibling?.textContent?.trim().slice(0,170);
          el.setAttribute("aria-label",inlineTitle?.children.join(" ") || context || (document.documentElement.lang==="pl"?"Wykres":"Diagram"));
        }
        el.append(make(children,true,radio)); return el;
      }
      let el;
      if(tag==="slider") {
        el=document.createElement("input"); el.type="range";
        for(const attr of ["min","max","step","value"]) if(a[attr]!=null) el.setAttribute(attr,a[attr]);
        if(typeof a.onChange==="function") el.oninput=e=>a.onChange(e.currentTarget.valueAsNumber);
      } else if(tag==="checkbox" || tag==="radio") {
        el=document.createElement("label");
        const input=document.createElement("input");input.type=tag;input.disabled=!!a.disabled;
        input.checked=tag==="checkbox"?!!a.checked:radio?.value===a.value;
        if(input.checked) input.setAttribute("checked","");
        if(tag==="radio") input.name=radio?.id || uid+"radio";
        const cb=tag==="checkbox"?a.onChange:radio?.onChange;
        if(typeof cb==="function") input.onchange=e=>cb(tag==="checkbox"?e.currentTarget.checked:a.value);
        el.append(input,make(children,false,radio));return el;
      } else if(tag==="radio-group") {
        el=document.createElement("div");el.className="mp-choice";el.setAttribute("role","group");
        const config={...a,id:uid+"choice-"+radioIndex++};el.append(make(children,false,config));return el;
      } else if(tag==="segmented-control" || tag==="select") {
        el=document.createElement("select");
        for(const option of a.options||[]) {
          const opt=document.createElement("option");opt.value=option.value;opt.textContent=translate(String(option.label));
          if(String(option.value)===String(a.value)) opt.setAttribute("selected","");
          el.append(opt);
        }
        if(typeof a.onChange==="function") el.onchange=e=>a.onChange(e.currentTarget.value);
      } else if(tag==="button") {
        el=document.createElement("button");el.type="button";el.disabled=!!a.disabled;
        if(typeof a.onClick==="function") el.onclick=()=>a.onClick();
      } else if(tag==="chart-data" || tag==="chart-summary") {
        el=document.createElement(tag==="chart-data"?"details":"summary");
      } else {
        if (!own(htmlTags,tag)) return document.createDocumentFragment();
        el=document.createElement(htmlTags[tag]);el.className="mp-"+tag;
        if(tag==="grid") el.style.setProperty("--mp-cols",Math.min(5,Math.max(1,Number(a.columns)||2)));
        if(["box","spacer"].includes(tag)) {
          for(const k of ["width","height"]) if(safeLength(a[k])) el.style[k]=safeLength(a[k]);
          if(a.size && safeLength(a.size)) el.style.width=el.style.height=safeLength(a.size);
          if(a.flex===1) el.style.flex="1";
          if(a.radius==="full") el.style.borderRadius="999px";
          if(safeColor(a.background)) el.style.background=safeColor(a.background);
        }
        if(safeColor(a.color)) el.style.color=safeColor(a.color);
      }
      el.append(make(children,false,radio));
      return el;
    }
    function patch(parent, old, next) {
      if(!old) {parent.append(next);return;}
      if(old.nodeName!==next.nodeName || old.namespaceURI!==next.namespaceURI) {old.replaceWith(next);return;}
      if(old.nodeType===3) {if(old.data!==next.data) old.data=next.data;return;}
      if(own(old.dataset,"mpSlotPos") && old.dataset.mpSlotPos===next.dataset.mpSlotPos) return;
      if(own(old.dataset,"formula") && old.dataset.formula===next.dataset.formula) return;
      for(const attr of [...old.attributes]) if(!next.hasAttribute(attr.name) && !(old.tagName==="DETAILS"&&attr.name==="open")) old.removeAttribute(attr.name);
      for(const attr of next.attributes) if(old.getAttribute(attr.name)!==attr.value) old.setAttribute(attr.name,attr.value);
      if (old instanceof HTMLElement) {
        for(const event of ["onclick","oninput","onchange"]) old[event]=next[event];
        if(old instanceof HTMLInputElement) {if(old.type==="range" && old.value!==next.value) old.value=next.value; old.checked=next.checked;}
        if(old instanceof HTMLSelectElement) old.value=next.value;
      }
      const items=[...next.childNodes];
      items.forEach((v,i)=>patch(old,old.childNodes[i],v));
      while(old.childNodes.length>items.length) old.lastChild.remove();
    }
    for (const [key,,setter] of model.vars) {
      if(!setter) continue;
      if(!subscribers.has(key)) subscribers.set(key,new Set());
      subscribers.get(key).add(schedule);
    }
    let radioIndex=0;
    function refresh() {radioIndex=0;update();}
    refresh();
    return refresh;
  }
  const translations=[];
  document.querySelectorAll("[data-mp-widget]").forEach((el,i)=>{
    try {translations.push(mount(el,i));}
    catch(e){el.dataset.mpError="";console.error("MP widget "+(i+1),e);}
  });
  new MutationObserver(()=>translations.forEach(refresh=>refresh())).observe(document.documentElement,{attributes:true,attributeFilter:["lang"]});
})();
