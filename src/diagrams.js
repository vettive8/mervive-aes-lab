const ns = "http://www.w3.org/2000/svg";
function shape(svg, type, attrs, label) {
  const node = document.createElementNS(ns,type);
  for(const [name,value] of Object.entries(attrs)) node.setAttribute(name,value);
  if(label !== undefined) node.textContent=label;
  svg.append(node);
}
for(const box of document.querySelectorAll("[data-diagram]")){
  const pl=!!box.closest(".pl");
  if(box.dataset.diagram!=="absolute"){calculator(box,box.dataset.diagram,pl);continue;}
  const label=(a,b)=>pl?a:b;
  const svg=document.createElementNS(ns,"svg");
  svg.setAttribute("viewBox","0 0 700 230");
  svg.setAttribute("role","img");
  const description=document.createElement("output");
  const blue="#508dcc",orange="#c48436";
  const line=(x,y,u,v,color="currentColor",width=1)=>shape(svg,"line",{x1:x,y1:y,x2:u,y2:v,stroke:color,"stroke-width":width});
  const dot=(x,y,open,color)=>shape(svg,"circle",{cx:x,cy:y,r:7,fill:open?"var(--paper)":color,stroke:color,"stroke-width":3});
  const txt=(x,y,str)=>shape(svg,"text",{x,y,fill:"currentColor","text-anchor":"middle","font-size":16},str);
  {
    const slider=(title,max,min,value)=>{
      const l=document.createElement("label"),v=document.createElement("output"),s=document.createElement("input");
      s.type="range";s.min=min;s.max=max;s.value=value;
      l.append(title," ",v,s);box.append(l);
      s.oninput=()=>{v.textContent=s.value;draw()};v.textContent=value;return s;
    };
    const a=slider(label("Środek a","Centre a"),5,0,3);
    const r=slider(label("Promień r","Radius r"),4,1,2);
    let outside=false;
    const modes=[label("Wewnątrz przedziału","Inside interval"),label("Poza przedziałem","Outside interval")].map((name,i)=>{
      const b=document.createElement("button");b.textContent=name;b.onclick=()=>{outside=!!i;draw()};box.append(b);return b;
    });
    svg.setAttribute("viewBox","0 0 700 90");
    function draw(){
      const center=Number(a.value),lo=center-Number(r.value),hi=center+Number(r.value),X=x=>30+(x+5)*42;
      svg.replaceChildren();line(16,35,680,35);
      for(let x=-5;x<=10;x++){line(X(x),29,X(x),41);txt(X(x),68,x)}
      if(outside){line(16,35,X(lo),35,blue,6);line(X(hi),35,680,35,blue,6)}
      else line(X(lo),35,X(hi),35,blue,6);
      [lo,hi].forEach(x=>dot(X(x),35,false,blue));dot(X(center),35,false,orange);
      modes.forEach((b,i)=>b.setAttribute("aria-pressed",String(!!i===outside)));
      description.textContent="|x − "+center+"| "+(outside?"≥":"≤")+" "+r.value+"  ⇔  x ∈ "+(outside?"(−∞, "+lo+"] ∪ ["+hi+", ∞)":"["+lo+", "+hi+"]");
      svg.setAttribute("aria-label",description.textContent);
    }
    draw();
  }
  svg.setAttribute("aria-label",description.textContent);
  box.append(svg,description);
}
function calculator(box, kind, pl) {
  const t=(en,polish)=>pl?polish:en;
  const result=document.createElement("output");
  const fields=[];
  function number(title,initial,min,max,step) {
    const label=document.createElement("label"),input=document.createElement("input"),out=document.createElement("output");
    input.type="range"; Object.assign(input,{min,max,step,value:initial});
    label.append(title," ",out,input);box.append(label);fields.push(input);
    input.oninput=()=>{out.value=input.value;refresh()};out.value=initial;
  }
  let unit;
  if(kind==="units"){
    unit=document.createElement("select");
    for(const [title,factor] of [["km/h → m/s",1/3.6],["m/s → km/h",3.6],["cm → m",.01],["m → cm",100],["g → kg",.001],["kg → g",1000]]){
      unit.add(new Option(title,String(factor)));
    }
    unit.setAttribute("aria-label",t("Conversion","Przeliczenie"));box.append(unit);unit.onchange=()=>refresh();
  }
  const configs={
    scale:[[t("Scale factor","Współczynnik skali"),2,.5,5,.1]],
    units:[[t("Input value","Wartość początkowa"),72,0,360,.5]],
    uncertainty:[[t("Measured length (cm)","Zmierzona długość (cm)"),20,5,100,1],[t("Absolute uncertainty (cm)","Niepewność bezwzględna (cm)"),.5,.1,2,.1]],
    resistance:[["R₁ (Ω)",6,1,20,1],["R₂ (Ω)",3,1,20,1]],
    mixture:[[t("Mass of 10% solution (g)","Masa roztworu 10% (g)"),200,50,500,50],[t("Mass of 30% solution (g)","Masa roztworu 30% (g)"),100,50,500,50]],
    genetics:[[t("Allele frequency q","Częstość allelu q"),.2,0,1,.01]]
  };
  configs[kind].forEach(args=>number(...args));box.append(result);
  function refresh(){
    const [a,b]=fields.map(f=>Number(f.value));
    const fmt=v=>v.toLocaleString(pl?"pl-PL":"en-GB",{maximumFractionDigits:3});
    const values=kind==="scale"?[["x",a],["x²",a*a],["x³",a**3],["1/x",1/a],["1/x²",1/a**2]]:
      kind==="units"?[[unit.selectedOptions[0].text.split(" → ")[1],a*Number(unit.value)]]:
      kind==="uncertainty"?[["Δ (%)",100*b/a],[t("Lower bound (cm)","Dolna granica (cm)"),a-b],[t("Upper bound (cm)","Górna granica (cm)"),a+b]]:
      kind==="resistance"?[[t("Parallel (Ω)","Równolegle (Ω)"),a*b/(a+b)],[t("Series (Ω)","Szeregowo (Ω)"),a+b]]:
      kind==="mixture"?[[t("Concentration (%)","Stężenie (%)"),(10*a+30*b)/(a+b)],[t("Solute (g)","Substancja rozpuszczona (g)"),.1*a+.3*b]]:
      [["AA (%)",100*(1-a)**2],["Aa (%)",200*a*(1-a)],["aa (%)",100*a*a]];
    result.textContent=values.map(([name,v])=>name+" = "+fmt(v)).join("   ·   ");
  }
  refresh();
}




for (const graph of document.querySelectorAll('svg[data-quadratic="roots"]')) {
  const polish = !!graph.closest(".pl");
  const panel = document.createElement("section");
  panel.className = "math-figure parabola " + (polish ? "pl" : "en");
  graph.before(panel);
  panel.append(graph);
  const hint = document.createElement("p");
  hint.textContent = polish ? "Przeciągnij miejsca zerowe na osi x lub użyj suwaków." : "Drag the roots along the x-axis or use the sliders.";
  panel.append(hint);
  const dots = [...graph.querySelectorAll("circle")];
  const [leftBand,rightBand,middleBand] = graph.querySelectorAll("rect");
  const bands = [leftBand,middleBand,rightBand];
  const signs = [...graph.querySelectorAll("text")].slice(-3);
  const curve = graph.querySelector('path[stroke-width="2.5"]');
  const controls = dots.map((dot,i)=>{
    const label=document.createElement("label"), slider=document.createElement("input");
    slider.type="range"; slider.min=0; slider.max=5; slider.step=0.5;
    slider.value=i+2;
    label.append(i===0?"x₁":"x₂", slider);
    panel.append(label);
    slider.oninput=draw;
    return slider;
  });
  const answer=document.createElement("output"),reset=document.createElement("button");
  reset.textContent=polish?"Przywróć przykład":"Reset example";
  reset.onclick=()=>{controls[0].value=2;controls[1].value=3;draw()};
  panel.append(answer,reset);
  function draw(){
    const [r,s]=controls.map(input=>Number(input.value));
    const lo=Math.min(r,s),hi=Math.max(r,s);
    const x=v=>50+50*v;
    const scale=Math.min(20,140/Math.max(1,(hi-lo)**2));
    const y=v=>145-scale*(v-r)*(v-s);
    // The midpoint control point gives the exact quadratic Bézier segment.
    const a=-0.5,b=5.5,m=(a+b)/2;
    curve.setAttribute("d",`M ${x(a)} ${y(a)} Q ${x(m)} ${2*y(m)-(y(a)+y(b))/2} ${x(b)} ${y(b)}`);
    dots.forEach((dot,i)=>dot.setAttribute("cx",x(i?s:r)));
    const edges=[25,x(lo),x(hi),325];
    bands.forEach((band,i)=>{
      const width=edges[i+1]-edges[i];
      band.setAttribute("x",edges[i]);band.setAttribute("width",width);
      signs[i].setAttribute("x",edges[i]+width/2);
      signs[i].style.visibility=width<36?"hidden":"visible";
    });
    const fmt=v=>v.toLocaleString(polish?"pl-PL":"en-GB");
    const factor=v=>v===0?"x":"(x − "+fmt(v)+")";
    answer.textContent="f(x) = "+factor(r)+"·"+factor(s)+"   |   f(x) > 0 ⇔ x < "+fmt(lo)+" "+(polish?"lub":"or")+" x > "+fmt(hi)+"   |   f(x) < 0 ⇔ "+(lo===hi?"x ∈ ∅":fmt(lo)+" < x < "+fmt(hi));
  }
  let drag;
  const point=e=>new DOMPoint(e.clientX,e.clientY).matrixTransform(graph.getScreenCTM().inverse());
  graph.onpointerdown=e=>{
    if(drag || e.button!==0)return;
    const p=point(e);
    const distances=dots.map(dot=>Math.hypot(p.x-Number(dot.getAttribute("cx")),p.y-145));
    const index=distances.indexOf(Math.min(...distances));
    if(distances[index]>14)return;
    drag={id:e.pointerId,index};graph.setPointerCapture(e.pointerId);
  };
  graph.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return;
    controls[drag.index].value=Math.round((point(e).x-50)/25)/2;
    draw();
  };
  graph.onlostpointercapture=()=>{drag=null};
  draw();
}
