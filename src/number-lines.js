/* Enhance number lines whose ticks, endpoints and inequality are explicit in the export. */
for (const svg of document.querySelectorAll("article svg.lesson-plot")) {
  const labels = [...svg.querySelectorAll("text")];
  const caption = labels.at(-1);
  const initial = caption?.textContent.replaceAll("−", "-").trim() || "";
  const ray = /^x\s*([<>≤≥])\s*(-?\d+)$/.exec(initial);
  const interval = /^(-?\d+)\s*([<≤])\s*x\s*([<≤])\s*(-?\d+)$/.exec(initial);
  if (!ray && !interval) continue;
  const ticks = labels.slice(0,-1);
  const values = ticks.map(t => Number(t.textContent.replaceAll("−","-")));
  const dots = [...svg.querySelectorAll("circle")];
  const segment = svg.querySelector('path[stroke-width="5"]');
  if (!segment || dots.length !== (ray ? 1 : 2) || values.length < 2 ||
      !values.every((v,i)=>Number.isInteger(v) && (!i || v===values[i-1]+1))) continue;
  const pl = Boolean(svg.closest(".pl"));
  const t = (a,b)=>pl?a:b;
  const min = values[0], max = values.at(-1);
  const startX = Number(ticks[0].getAttribute("x"));
  const dx = (Number(ticks.at(-1).getAttribute("x"))-startX)/(max-min);
  if (!(dx>0)) continue;
  const y = dots[0].getAttribute("cy");
  const panel = document.createElement("section");
  panel.className = "math-figure number-line";
  for(const lang of ["pl","en"]) if(svg.classList.contains(lang))panel.classList.add(lang);
  svg.before(panel);
  panel.append(svg);
  const hint=document.createElement("p");
  hint.textContent=t("Przeciągnij punkt na osi lub zmień znak nierówności.","Drag an endpoint on the line or change the inequality sign.");
  panel.append(hint);
  const controls=dots.map((dot,i)=>{
    const field=document.createElement("label");
    field.append(ray?t("Granica","Boundary"):i?t("Prawa granica","Right boundary"):t("Lewa granica","Left boundary"));
    const range=document.createElement("input");
    range.type="range"; range.min=min;range.max=max;range.defaultValue=ray?ray[2]:interval[i?4:1];
    range.setAttribute("aria-label",field.textContent);
    const select=document.createElement("select");
    select.setAttribute("aria-label",field.textContent+" · "+t("znak","sign"));
    for(const op of ray?[">","≥","<","≤"]:["<","≤"]) {
      const selected=op===(ray?ray[1]:interval[i?3:2]);
      select.add(new Option(op,op,selected,selected));
    }
    field.append(select,range);panel.append(field);
    range.oninput=select.onchange=()=>draw();
    return {range,select};
  });
  const output=document.createElement("output");
  const reset=document.createElement("button");
  reset.textContent=t("Przywróć przykład","Reset example");
  reset.onclick=()=>{for(const {range,select} of controls){range.min=min;range.max=max;range.value=range.defaultValue;select.value=[...select.options].find(o=>o.defaultSelected).value;}draw()};
  panel.append(output,reset);
  function draw(){
    const nums=controls.map(c=>Number(c.range.value));
    const ops=controls.map(c=>c.select.value);
    const xs=nums.map(n=>startX+(n-min)*dx);
    if(interval){controls[0].range.max=nums[1];controls[1].range.min=nums[0];}
    dots.forEach((d,i)=>{
      d.setAttribute("cx",xs[i]);d.setAttribute("stroke","#5287be");
      d.setAttribute("fill",["≤","≥"].includes(ops[i])?"#5287be":"var(--paper)");
    });
    const right=[">","≥"].includes(ops[0]);
    const end=ray?(right?Number(ticks.at(-1).getAttribute("x"))+10:startX-10):xs[1];
    segment.setAttribute("d","M"+xs[0]+" "+y+" H"+end);
    const relation=ray?"x "+ops[0]+" "+nums[0]:nums[0]+" "+ops[0]+" x "+ops[1]+" "+nums[1];
    caption.textContent=relation;
    let set;
    if(ray)set=right?(ops[0]==="≥"?"[":"(")+nums[0]+", +∞)":"(−∞, "+nums[0]+(ops[0]==="≤"?"]":")");
    else if(nums[0]===nums[1])set=ops.every(o=>o==="≤")?"{"+nums[0]+"}":"∅";
    else set=(ops[0]==="≤"?"[":"(")+nums[0]+", "+nums[1]+(ops[1]==="≤"?"]":")");
    if(interval && nums[0]===nums[1])dots.forEach(d=>d.setAttribute("fill",set==="∅"?"var(--paper)":"#5287be"));
    output.value=relation+"   ⇔   x ∈ "+set;
  }
  let active=null;
  function valueAt(event){
    const point=new DOMPoint(event.clientX,event.clientY).matrixTransform(svg.getScreenCTM().inverse());
    return Math.round(min+(point.x-startX)/dx);
  }
  function move(event){
    if(!active || active.id!==event.pointerId)return;
    const input=controls[active.index].range;
    input.value=Math.min(Number(input.max),Math.max(Number(input.min),valueAt(event)));
    draw();
  }
  svg.onpointerdown=event=>{
    if(event.button!==0 || active)return;
    const n=valueAt(event);
    const index=controls.length===1 || Math.abs(n-controls[0].range.value)<Math.abs(n-controls[1].range.value)?0:1;
    active={index,id:event.pointerId};svg.setPointerCapture(event.pointerId);move(event);
  };
  svg.onpointermove=move;
  svg.onlostpointercapture=()=>{active=null};
  draw();
}
