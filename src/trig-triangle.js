(() => {
  const words = {
    en: {
      triangle: "Ratios in a right triangle", identity: "The Pythagorean identity",
      angle: "Angle α", length: "Hypotenuse", adjacent: "Adjacent side", opposite: "Opposite side",
      triangleTip: "Change the hypotenuse at a fixed angle and compare the three ratios.",
      identityTip: "The two coloured lengths show the contributions to a total of one.",
      diagram: "Right triangle with the selected angle at the left vertex",
      bar: "Sine squared and cosine squared as parts of one unit",
    },
    pl: {
      triangle: "Stosunki boków trójkąta prostokątnego", identity: "Jedynka trygonometryczna",
      angle: "Kąt α", length: "Przeciwprostokątna", adjacent: "Przyprostokątna przyległa", opposite: "Przyprostokątna przeciwległa",
      triangleTip: "Przy stałym kącie zmień długość przeciwprostokątnej i porównaj trzy stosunki boków.",
      identityTip: "Długości dwóch kolorowych odcinków pokazują składniki sumy równej jeden.",
      diagram: "Trójkąt prostokątny z wybranym kątem przy lewym wierzchołku",
      bar: "Kwadrat sinusa i kwadrat cosinusa jako części jednostki",
    },
  };
  const states = {
    triangle: { angle: 30, length: 5 },
    identity: { angle: 45 },
  };
  const renders = { triangle: [], identity: [] };

  function mount(host, kind, lang) {
    const t = words[lang];
    const isTriangle = kind === "triangle";
    const state = states[kind];
    const fmt = new Intl.NumberFormat(lang, { maximumFractionDigits: 3 });
    const number = x => fmt.format(Math.abs(x) < 1e-10 ? 0 : x);
    const triangle = `
      <svg viewBox="0 0 240 210" role="img" aria-label="${t.diagram}">
        <path data-triangle fill="none" stroke="currentColor" stroke-width="2"/>
        <path data-right fill="none" stroke="currentColor"/>
        <text data-angle-label fill="currentColor" font-size="13">α</text>
      </svg>`;
    const identity = `
      <svg viewBox="0 0 240 85" role="img" aria-label="${t.bar}">
        <text x="10" y="21" fill="currentColor">sin² α + cos² α = 1</text>
        <rect data-sine x="10" y="32" height="19" fill="#368c82"/>
        <rect data-cosine y="32" height="19" fill="#b7792e"/>
        <text x="10" y="70" fill="currentColor" font-size="12">0</text>
        <text x="230" y="70" text-anchor="end" fill="currentColor" font-size="12">1</text>
      </svg>`;
    const keys = isTriangle ? ["adjacent", "opposite", "sin", "cos", "tan"] : ["sin² α", "cos² α", "sin² α + cos² α"];
    host.classList.add("motion-lab");
    host.innerHTML = `<h3>${t[kind]}</h3><div class="motion-layout"><figure class="motion-figure">${isTriangle ? triangle : identity}</figure>
      <div class="motion-controls"></div></div><dl class="motion-results">${keys.map(key =>
        `<div><dt>${t[key] || key}</dt><dd></dd></div>`).join("")}</dl><p class="motion-hint">${isTriangle ? t.triangleTip : t.identityTip}</p>`;
    const defs = isTriangle ? [["angle", 1, 89], ["length", 1, 10]] : [["angle", 0, 360]];
    const fields = defs.map(([key, min, max]) => {
      const label = document.createElement("label");
      const id = `trig-${kind}-${key}-${lang}`;
      label.htmlFor = id;
      label.innerHTML = `<span id="${id}-label">${t[key]}</span><output for="${id}" aria-live="off"></output>
        <input id="${id}" aria-labelledby="${id}-label" type="range" step="1" min="${min}" max="${max}">`;
      host.querySelector(".motion-controls").append(label);
      const input = label.querySelector("input");
      input.addEventListener("input", () => {
        state[key] = input.valueAsNumber;
        renders[kind].forEach(update => update());
      });
      return {key, input, output: label.querySelector("output")};
    });
    const results = host.querySelectorAll("dd");
    const render = () => {
      const radians = state.angle * Math.PI / 180;
      const sin = Math.sin(radians), cos = Math.cos(radians);
      for (const {key, input, output} of fields) {
        input.value = state[key];
        output.value = number(state[key]) + (key === "angle" ? "°" : "");
        input.setAttribute("aria-valuetext", output.value);
      }
      let values;
      if (isTriangle) {
        const adj = state.length * cos, opp = state.length * sin;
        const x = 21 + 18 * adj, y = 188 - 18 * opp;
        host.querySelector("[data-triangle]").setAttribute("d", `M21 188 H${x} V${y} Z`);
        const mark = Math.min(8, (x - 21) / 3, (188 - y) / 3);
        host.querySelector("[data-right]").setAttribute("d", `M${x-mark} 188 v-${mark} h${mark}`);
        const angleLabel = host.querySelector("[data-angle-label]");
        angleLabel.setAttribute("x", 16);
        angleLabel.setAttribute("y", 203);
        values = [adj, opp, sin, cos, sin / cos];
      } else {
        const w = 220 * sin ** 2;
        const end = host.querySelector("[data-cosine]");
        host.querySelector("[data-sine]").setAttribute("width", w);
        end.setAttribute("x", 10 + w);
        end.setAttribute("width", Math.max(0, 220 - w));
        values = [sin ** 2, cos ** 2, 1];
      }
      values.forEach((v, index) => { results[index].textContent = number(v); });
    };
    renders[kind].push(render);
    render();
  }
  for (const kind of Object.keys(states)) {
    for (const host of document.querySelectorAll(`[data-trig-${kind}]`)) {
      mount(host, kind, host.getAttribute(`data-trig-${kind}`));
    }
  }
})();
