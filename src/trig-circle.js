(() => {
  const labels = {
    en: {
      title: "Explore the unit circle", angle: "Angle",
      undefined: "Undefined", hint: "Drag the point or move the angle slider.",
      diagram: "Unit circle with the point P, its radius and its projections on the coordinate axes.",
    },
    pl: {
      title: "Zbadaj okrąg jednostkowy", angle: "Kąt",
      undefined: "Nieokreślony", hint: "Przeciągnij punkt lub przesuń suwak kąta.",
      diagram: "Okrąg jednostkowy z punktem P, promieniem i rzutami punktu na osie współrzędnych.",
    },
  };

  let angle = 45;
  const views = [];
  function setAngle(degrees) {
    angle = degrees;
    const radians = degrees * Math.PI / 180;
    const x = Math.cos(radians);
    const y = Math.sin(radians);
    for (const render of views) render(x, y);
  }
  for (const host of document.querySelectorAll("[data-trig-circle]")) {
    const lang = host.dataset.trigCircle;
    const t = labels[lang];
    if (!t) continue;
    const keys = ["cos θ", "sin θ", "tan θ"];
    const controlId = `trig-circle-${lang}-${views.length}`;
    host.classList.add("motion-lab");
    host.innerHTML = `
      <h3>${t.title}</h3>
      <div class="motion-layout">
        <svg class="motion-figure" viewBox="-114 -114 228 228" role="img" aria-label="${t.diagram}"
             style="touch-action:none" fill="none">
          <path d="M-103 0H104 M0 -104V103" stroke="currentColor" opacity=".45"/>
          <circle r="80" stroke="currentColor" opacity=".7"/>
          <g fill="currentColor" font-size="11" font-family="inherit">
            <text x="103" y="-5">x</text><text x="4" y="-102">y</text>
            <text x="78" y="15">1</text><text x="-91" y="15">−1</text>
            <text x="5" y="-78">1</text><text x="5" y="85">−1</text>
          </g>
          <path data-triangle fill="currentColor" opacity=".07"/>
          <line data-horizontal x1="0" y1="0" y2="0" stroke="#4385be" stroke-width="3"/>
          <line data-vertical y1="0" stroke="#cf842c" stroke-width="3" stroke-dasharray="5 2"/>
          <line data-radius x1="0" y1="0" stroke="currentColor" stroke-width="1.8"/>
          <circle data-point r="5" fill="#0d9488" stroke="currentColor"/>
        </svg>
        <div class="motion-controls"><label for="${controlId}">
          <span>${t.angle} θ</span><output for="${controlId}" aria-hidden="true"></output>
          <input type="range" min="0" max="360" step="1" id="${controlId}" aria-label="${t.angle}">
        </label><p class="motion-hint">${t.hint}</p></div>
      </div>
      <dl class="motion-results">${keys.map(key => `<div><dt>${key}</dt><dd></dd></div>`).join("")}</dl>`;
    const svg = host.querySelector("svg");
    const slider = host.querySelector("input");
    const value = host.querySelector("output");
    const results = host.querySelectorAll("dd");
    const shapes = Object.fromEntries(["triangle", "horizontal", "vertical", "radius", "point"]
      .map(name => [name, svg.querySelector(`[data-${name}]`)]));
    const number = new Intl.NumberFormat(lang, {maximumFractionDigits: 3});
    const format = n => number.format(Math.abs(n) < 1e-10 ? 0 : n);
    function readPointer(event) {
      const matrix = svg.getScreenCTM();
      if (!matrix) return;
      const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
      if (Math.hypot(p.x, p.y) > 2) {
        setAngle((Math.round(Math.atan2(-p.y, p.x) * 180 / Math.PI) + 360) % 360);
      }
    }
    svg.addEventListener("pointerdown", event => {
      if (event.button !== 0 || !event.isPrimary) return;
      svg.setPointerCapture(event.pointerId);
      readPointer(event);
    });
    svg.addEventListener("pointermove", event => {
      if (svg.hasPointerCapture(event.pointerId)) readPointer(event);
    });
    slider.addEventListener("input", () => setAngle(slider.valueAsNumber));
    views.push((cos, sin) => {
      const x = 80 * cos;
      const y = -80 * sin;
      shapes.horizontal.setAttribute("x2", x);
      shapes.vertical.setAttribute("x1", x);
      shapes.vertical.setAttribute("x2", x);
      shapes.vertical.setAttribute("y2", y);
      shapes.radius.setAttribute("x2", x);
      shapes.radius.setAttribute("y2", y);
      shapes.point.setAttribute("cx", x);
      shapes.point.setAttribute("cy", y);
      shapes.triangle.setAttribute("d", `M0 0 H${x} V${y} Z`);
      slider.value = angle;
      value.value = angle + "°";
      slider.setAttribute("aria-valuetext", value.value);
      results[0].textContent = format(cos);
      results[1].textContent = format(sin);
      results[2].textContent = Math.abs(cos) < 1e-10 ? t.undefined : format(sin / cos);
    });
  }
  setAngle(angle);
})();
