(() => {
  const sine = {
    tag: "trigSine", selector: "[data-trig-sine]",
    title: ["Interactive sinusoidal function", "Interaktywna sinusoida"],
    fields: [
      ["a", "Amplitude A", "Amplituda A", .5, 3, .5, 2, ""],
      ["b", "Frequency multiplier B", "Mnożnik częstotliwości B", .5, 3, .5, 1, ""],
      ["phi", "Phase angle φ", "Kąt fazowy φ", -180, 180, 30, 0, "°"],
      ["d", "Vertical shift D", "Przesunięcie pionowe D", -2, 2, .5, 0, ""],
    ],
    results: [["Period", "Okres"], ["Range", "Zbiór wartości"]],
    plot({a, b, phi, d}, fmt, pl) {
      const path = curve(360, t => [32 + 282*t, 100 - 16*(a*Math.sin(b*t*4*Math.PI + phi*Math.PI/180) + d)]);
      const mid = 100 - 16*d;
      return {
        graph: axes([0,1,2,3,4].map(i => [32+70.5*i, ["0","π","2π","3π","4π"][i]]),
                    [-5,-3,-1,0,1,3,5].map(v => [100-16*v, v]), 100, "x (rad)", "y")
          + '<path d="M32 '+mid+'H314" stroke="#cc8a34" stroke-dasharray="4 3"/>'
          + trace(path),
        values: [(2/b===1 ? "" : fmt(2/b,3))+"π", "["+fmt(d-a)+(pl ? "; " : ", ")+fmt(d+a)+"]"],
        caption: "y = "+fmt(a)+" sin("+fmt(b)+"x "+(phi<0 ? "− " : "+ ")+fmt(Math.abs(phi))+"π/180) "+(d<0 ? "− " : "+ ")+fmt(Math.abs(d)),
      };
    },
  };
  const projectile = {
    tag: "trigProjectile", selector: "[data-trig-projectile]",
    title: ["Projectile motion simulator", "Symulator rzutu ukośnego"],
    fields: [
      ["v", "Initial speed", "Szybkość początkowa", 5, 30, 1, 20, " m/s"],
      ["theta", "Launch angle", "Kąt wyrzutu", 5, 85, 5, 45, "°"],
    ],
    results: [["Range","Zasięg"],["Maximum height","Maksymalna wysokość"],["Flight time","Czas lotu"],["Horizontal velocity","Prędkość pozioma"]],
    plot({v, theta}, fmt, pl) {
      const rad = theta*Math.PI/180, vx = v*Math.cos(rad), vy = v*Math.sin(rad);
      const flight = 2*vy/10, range = vx*flight, height = vy*vy/20;
      const path = curve(80, fraction => {
        const t = fraction*flight;
        return [32 + 2.82*vx*t, 180 - 3.2*(vy*t - 5*t*t)];
      });
      const peakX = 32+1.41*range, peakY = 180-3.2*height;
      return {
        graph: axes([0,20,40,60,80,100].map(x => [32+2.82*x,x]), [0,10,20,30,40,50].map(y => [180-3.2*y,y]), 180, "x (m)", "y (m)")
          + '<path d="M'+peakX+' 180V'+peakY+'" stroke="currentColor" stroke-dasharray="4 3" opacity=".6"/>'
          + trace(path)+'<circle cx="'+peakX+'" cy="'+peakY+'" r="3.5" fill="#cc8a34"/>',
        values: [fmt(range,2)+" m",fmt(height,2)+" m",fmt(flight,2)+" s",fmt(vx,2)+" m/s"],
        caption: pl ? "g = 10 m/s². Pomijamy opór powietrza. Start i lądowanie na tej samej wysokości." : "g = 10 m/s². Air resistance is negligible. Launch and landing are at the same height.",
      };
    },
  };

  function curve(steps, pointAt) {
    return Array.from({length: steps+1}, (_, i) => (i ? "L" : "M") + pointAt(i/steps).map(v => v.toFixed(2)).join(" ")).join("");
  }
  function trace(d) {
    return '<path d="'+d+'" fill="none" stroke="#0d9488" stroke-width="2.8"/>';
  }
  function axes(xs, ys, baseline, xlabel, ylabel) {
    const line = d => '<path d="'+d+'" stroke="currentColor" opacity=".19"/>';
    const label = (x,y,t,anchor="middle") => '<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+'" font-size="12" fill="currentColor">'+t+'</text>';
    return xs.map(([x,v])=>line('M'+x+' 20V180')+label(x,198,v)).join("")
      + ys.map(([y,v])=>line('M32 '+y+'H314')+label(26,y+4,v,"end")).join("")
      + '<path d="M32 20V180 M32 '+baseline+'H314" fill="none" stroke="currentColor" opacity=".65"/>'
      + label(313,214,xlabel,"end")+label(32,13,ylabel,"start");
  }

  for (const model of [sine, projectile]) {
    const defaults = Object.fromEntries(model.fields.map(([key,,,,,,initial]) => [key,initial]));
    const state = {...defaults};
    const views = [];
    for (const host of document.querySelectorAll(model.selector)) {
      const lang = host.dataset[model.tag], pl = lang === "pl";
      const title = model.title[pl ? 1 : 0];
      const fmt = (v,digits=2) => v.toLocaleString(lang, {maximumFractionDigits:digits});
      host.classList.add("motion-lab");
      host.innerHTML = '<h3>'+title+'</h3><div class="motion-layout"><figure class="motion-figure"><svg viewBox="0 0 340 220" role="img" aria-label="'+title+'"></svg><figcaption></figcaption></figure><div class="motion-controls"></div></div><dl class="motion-results"></dl>';
      const svg = host.querySelector("svg"), caption = host.querySelector("figcaption");
      const controls = host.querySelector(".motion-controls");
      const inputs = model.fields.map(([key,en,pol,min,max,step,initial,unit]) => {
        const label = document.createElement("label"), id = model.tag+"-"+lang+"-"+key;
        const name = pl ? pol : en;
        label.htmlFor = id;
        label.innerHTML = '<span>'+name+'</span><output for="'+id+'" aria-hidden="true"></output><input id="'+id+'" aria-label="'+name+'" type="range"/>';
        const input = label.querySelector("input"), output = label.querySelector("output");
        Object.assign(input, {min,max,step,value:initial});
        input.oninput = () => {state[key] = input.valueAsNumber; views.forEach(render=>render());};
        controls.append(label);
        return {input,output,key,unit};
      });
      if (model===sine) {
        const reset = document.createElement("button");
        reset.type = "button"; reset.textContent = pl ? "Przywróć początkowe" : "Reset";
        reset.onclick = () => {Object.assign(state,defaults);views.forEach(render=>render());};
        controls.append(reset);
      }
      const list = host.querySelector("dl");
      const outputs = model.results.map(names => {
        const row = document.createElement("div");
        row.innerHTML = '<dt>'+names[pl?1:0]+'</dt><dd></dd>';list.append(row);
        return row.lastElementChild;
      });
      const render = () => {
        for (const {key,input,output,unit} of inputs) {
          input.value = state[key]; output.value = fmt(state[key])+unit;
          input.setAttribute("aria-valuetext",output.value);
        }
        const {graph,caption:hint,values} = model.plot(state,fmt,pl);
        svg.innerHTML = graph;caption.textContent = hint;
        outputs.forEach((output,i)=>{output.textContent = values[i];});
      };
      views.push(render);render();
    }
  }
})();
