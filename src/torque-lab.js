(() => {
  const copy = {
    en: {
      heading: "Interactive torque laboratory",
      distance: "Distance from pivot", force: "Applied force", angle: "Angle between lever and force",
      pivot: "Pivot", result: "Torque magnitude", diagram: "Lever with a force applied at its end",
      tip: "Drag the arrowhead to change the angle."
    },
    pl: {
      heading: "Laboratorium momentu siły",
      distance: "Odległość od osi obrotu", force: "Przyłożona siła", angle: "Kąt między ramieniem a siłą",
      pivot: "Oś obrotu", result: "Wartość momentu siły", diagram: "Dźwignia i siła przyłożona na jej końcu",
      tip: "Przeciągnij grot strzałki, aby zmienić kąt."
    }
  };
  const state = {distance: 0.5, force: 100, angle: 90};
  const ranges = [
    {key: "distance", min: 0.1, max: 1, step: 0.1, unit: " m"},
    {key: "force", min: 10, max: 200, step: 10, unit: " N"},
    {key: "angle", min: 0, max: 180, step: 5, unit: "°"}
  ];
  const views = [];

  function setValue(key, value) {
    state[key] = value;
    for (const render of views) render();
  }

  function mount(heading, lang) {
    const words = copy[lang];
    const host = heading.parentElement;
    const marker = "torque-arrow-" + lang;
    host.classList.add("motion-lab", "torque-lab");
    host.replaceChildren(heading);
    const layout = document.createElement("div");
    layout.className = "motion-layout";
    layout.innerHTML = `
      <figure class="motion-figure">
        <svg viewBox="0 0 320 178" role="img" aria-label="${words.diagram}">
          <defs>
            <marker id="${marker}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="4" markerHeight="4" orient="auto">
              <path d="M0 0 L10 5 L0 10 Z" fill="#0d9488"></path>
            </marker>
          </defs>
          <line data-lever x1="62" y1="118" y2="118" stroke="#94a3b8" stroke-width="9" stroke-linecap="round"></line>
          <circle cx="62" cy="118" r="6" fill="currentColor"></circle>
          <text x="62" y="143" fill="currentColor" font-size="12" text-anchor="middle">${words.pivot}</text>
          <line data-force y1="118" stroke="#0d9488" stroke-width="3" marker-end="url(#${marker})"></line>
          <circle data-handle r="13" fill="transparent" style="touch-action:none"></circle>
        </svg>
        <figcaption>${words.tip}</figcaption>
      </figure>
      <div class="motion-controls"></div>`;
    const controls = layout.querySelector(".motion-controls");
    const fields = ranges.map(({key, min, max, step, unit}) => {
      const label = document.createElement("label");
      const id = `torque-${key}-${lang}`;
      label.innerHTML = `<span id="${id}-name">${words[key]}</span><output for="${id}" aria-live="off"></output>
        <input id="${id}" aria-labelledby="${id}-name" type="range" min="${min}" max="${max}" step="${step}">`;
      const input = label.querySelector("input");
      input.addEventListener("input", () => setValue(key, input.valueAsNumber));
      label.htmlFor = id;
      controls.append(label);
      return {key, unit, input, output: label.querySelector("output")};
    });
    const results = document.createElement("dl");
    results.className = "motion-results";
    results.innerHTML = `<div><dt>${words.result} · rF sin θ</dt><dd></dd></div>`;
    host.append(layout, results);
    const result = results.querySelector("dd");
    const lever = layout.querySelector("[data-lever]");
    const force = layout.querySelector("[data-force]");
    const handle = layout.querySelector("[data-handle]");
    const svg = handle.ownerSVGElement;
    const torqueFormat = new Intl.NumberFormat(lang, {minimumFractionDigits: 2, maximumFractionDigits: 2});
    const valueFormat = new Intl.NumberFormat(lang);
    function render() {
      const endX = 62 + state.distance * 170;
      const length = state.force * 0.32;
      const radians = state.angle * Math.PI / 180;
      const tipX = endX + length * Math.cos(radians);
      const tipY = 118 - length * Math.sin(radians);
      lever.setAttribute("x2", endX);
      force.setAttribute("x1", endX);
      force.setAttribute("x2", tipX);
      force.setAttribute("y2", tipY);
      handle.setAttribute("cx", tipX);
      handle.setAttribute("cy", tipY);
      for (const {key, unit, input, output} of fields) {
        input.value = state[key];
        output.value = valueFormat.format(state[key]) + unit;
        input.setAttribute("aria-valuetext", output.value);
      }
      result.textContent = torqueFormat.format(state.distance * state.force * Math.sin(radians)) + " N·m";
    }
    handle.addEventListener("pointerdown", event => {
      if (event.isPrimary && event.button === 0) handle.setPointerCapture(event.pointerId);
    });
    handle.addEventListener("pointermove", event => {
      if (!handle.hasPointerCapture(event.pointerId)) return;
      const matrix = svg.getScreenCTM();
      if (!matrix) return;
      const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
      const angle = Math.atan2(Math.max(0, 118 - point.y), point.x - Number(lever.getAttribute("x2")));
      setValue("angle", Math.round(angle * 180 / Math.PI / 5) * 5);
    });
    views.push(render);
    render();
  }

  for (const heading of document.querySelectorAll("article h3")) {
    const lang = Object.keys(copy).find(key => copy[key].heading === heading.textContent.trim());
    if (lang) mount(heading, lang);
  }
})();
