(() => {
  const titles = new Map([
    ["Interactive circular motion laboratory", "en"],
    ["Interaktywne laboratorium ruchu po okręgu", "pl"],
  ]);
  const text = {
    en: {
      angle: "Angular position", rpm: "Rotational speed", radius: "Radius", rpmUnit: "rpm",
      velocity: "Velocity", acceleration: "Acceleration", play: "Play", pause: "Pause",
      omega: "Angular velocity", speed: "Tangential speed", period: "Period", centripetal: "Centripetal acceleration",
      diagram: "The velocity arrow is tangent to the orbit. The acceleration arrow points toward the centre.",
      hint: "Drag the point around the orbit or adjust the sliders. Playback runs at one tenth of real speed. Arrow lengths are schematic.",
    },
    pl: {
      angle: "Położenie kątowe", rpm: "Prędkość obrotowa", radius: "Promień", rpmUnit: "obr./min",
      velocity: "Prędkość", acceleration: "Przyspieszenie", play: "Odtwórz", pause: "Wstrzymaj",
      omega: "Prędkość kątowa", speed: "Szybkość liniowa", period: "Okres", centripetal: "Przyspieszenie dośrodkowe",
      diagram: "Wektor prędkości jest styczny do okręgu. Wektor przyspieszenia jest skierowany do środka.",
      hint: "Przeciągnij punkt po okręgu lub przesuń suwaki. Animacja jest dziesięciokrotnie spowolniona. Długości strzałek są umowne.",
    },
  };
  const state = { angle: 45, rpm: 120, radius: 0.5 };
  const views = [];
  let playing = false;
  let frame = 0;
  let lastTime = null;

  function updatePosition() {
    const theta = state.angle * Math.PI / 180;
    // A compressed distance scale keeps the smallest orbit visible.
    const orbit = 68 * Math.sqrt(state.radius);
    const x = orbit * Math.cos(theta);
    const y = -orbit * Math.sin(theta);
    const arrow = Math.min(40, orbit * 0.72);
    for (const view of views) {
      view.orbit.setAttribute("r", orbit);
      view.particle.setAttribute("transform", `translate(${x} ${y})`);
      view.vectors.setAttribute("transform", `rotate(${-state.angle})`);
      view.radial.setAttribute("x2", orbit);
      view.tangent.setAttribute("d", `M${orbit} 0 v-${arrow}`);
      view.inward.setAttribute("d", `M${orbit} 0 h-${arrow}`);
      view.angle.value = Math.round(state.angle);
      view.angleValue.textContent = Math.round(state.angle) + "°";
    }
  }

  function updateMeasurements() {
    const omega = 2 * Math.PI * state.rpm / 60;
    for (const view of views) {
      const format = (value, digits) => value.toLocaleString(view.language, {
        minimumFractionDigits: digits, maximumFractionDigits: digits,
      });
      const t = text[view.language];
      view.rpm.value = state.rpm;
      view.rpmValue.textContent = state.rpm + " " + t.rpmUnit;
      view.radius.value = state.radius;
      view.radiusValue.textContent = format(state.radius, 1) + " m";
      view.results.omega.textContent = format(omega, 2) + " rad/s";
      view.results.speed.textContent = format(omega * state.radius, 2) + " m/s";
      view.results.period.textContent = format(60 / state.rpm, 3) + " s";
      view.results.centripetal.textContent = format(omega ** 2 * state.radius, 2) + " m/s²";
    }
    updatePosition();
  }

  function tick(time) {
    if (!playing) return;
    if (lastTime !== null) {
      state.angle = (state.angle + (time - lastTime) / 1000 * state.rpm * 6 * 0.1) % 360;
      updatePosition();
    }
    lastTime = time;
    frame = requestAnimationFrame(tick);
  }

  function setPlayback(on) {
    cancelAnimationFrame(frame);
    playing = on;
    lastTime = null;
    for (const view of views) view.button.textContent = text[view.language][on ? "pause" : "play"];
    if (on) frame = requestAnimationFrame(tick);
  }

  function mount(heading, language) {
    const t = text[language];
    const lab = heading.parentElement;
    const prefix = "circular-" + language;
    lab.classList.add("motion-lab", "circular-lab");
    const velocityColor = "#4985d5", accelerationColor = "#d78427", orbitColor = "#209e93";
    const slider = (key, min, max, step) => `
      <label><span>${t[key]}</span><output aria-live="off" for="${prefix}-${key}"></output>
        <input id="${prefix}-${key}" data-control="${key}" aria-label="${t[key]}" type="range" min="${min}" max="${max}" step="${step}">
      </label>`;
    lab.replaceChildren(heading);
    lab.insertAdjacentHTML("beforeend", `
      <div class="motion-layout circular-lab-layout">
        <div class="motion-figure circular-lab-figure">
          <svg viewBox="-125 -112 250 224" role="img" aria-label="${t.diagram}" style="width:100%;height:auto;touch-action:pan-y">
            <defs>
              <marker id="${prefix}-v" markerUnits="userSpaceOnUse" markerWidth="9" markerHeight="9" refX="8" refY="4" orient="auto"><path d="M0 0 8 4 0 8Z" fill="${velocityColor}"/></marker>
              <marker id="${prefix}-a" markerUnits="userSpaceOnUse" markerWidth="9" markerHeight="9" refX="8" refY="4" orient="auto"><path d="M0 0 8 4 0 8Z" fill="${accelerationColor}"/></marker>
            </defs>
            <path d="M-118 0H118 M0 -108V108" stroke="currentColor" opacity=".2"/>
            <circle data-orbit fill="none" stroke="currentColor" opacity=".58"/>
            <g data-vectors>
              <line data-radial stroke="${orbitColor}" stroke-width="2" stroke-dasharray="4 2"/>
              <path data-tangent stroke="${velocityColor}" stroke-width="2.5" marker-end="url(#${prefix}-v)"/>
              <path data-inward stroke="${accelerationColor}" stroke-width="2.5" marker-end="url(#${prefix}-a)"/>
            </g>
            <circle r="2.5" fill="currentColor"/>
            <g data-particle style="touch-action:none"><circle r="5" fill="${orbitColor}"/><circle r="13" fill="transparent"/></g>
          </svg>
          <div class="circular-legend">${[
            [velocityColor, t.velocity], [accelerationColor, t.acceleration], [orbitColor, t.radius],
          ].map(([color, label]) => `<span><i aria-hidden="true" style="display:inline-block;width:.9em;margin-inline-end:.3em;border-top:3px solid ${color}"></i>${label}</span>`).join("")}</div>
        </div>
        <div class="motion-controls circular-lab-controls">
          ${slider("angle", 0, 360, 1)}${slider("rpm", 30, 600, 30)}${slider("radius", 0.1, 2, 0.1)}
          <button type="button">${t.play}</button>
        </div>
      </div>
      <dl class="motion-results circular-results">${["omega", "speed", "period", "centripetal"].map(key =>
        `<div><dt>${t[key]}</dt><dd data-result="${key}"></dd></div>`).join("")}</dl>
      <p class="motion-hint">${t.hint}</p>`);
    const find = selector => lab.querySelector(selector);
    const button = find("button");
    const view = { language, button, results: {} };
    for (const node of lab.querySelectorAll("[data-result]")) view.results[node.dataset.result] = node;
    for (const key of ["orbit", "vectors", "radial", "tangent", "inward", "particle"]) view[key] = find(`[data-${key}]`);
    for (const input of lab.querySelectorAll("input[data-control]")) {
      const key = input.dataset.control;
      view[key] = input;
      view[key + "Value"] = input.parentElement.querySelector("output");
      input.addEventListener("input", () => {
        if (key === "angle") setPlayback(false);
        state[key] = Number(input.value);
        updateMeasurements();
      });
    }
    button.addEventListener("click", () => setPlayback(!playing));
    const svg = find("svg");
    const updateFromPointer = event => {
      const matrix = svg.getScreenCTM();
      if (!matrix) return;
      const { x, y } = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
      if (Math.hypot(x, y) < 2) return;
      state.angle = (Math.round(Math.atan2(-y, x) * 180 / Math.PI) + 360) % 360;
      updatePosition();
    };
    svg.addEventListener("pointerdown", event => {
      if (!event.isPrimary || event.button !== 0) return;
      setPlayback(false);
      svg.setPointerCapture(event.pointerId);
      updateFromPointer(event);
    });
    svg.addEventListener("pointermove", event => {
      if (svg.hasPointerCapture(event.pointerId)) updateFromPointer(event);
    });
    views.push(view);
  }

  for (const heading of document.querySelectorAll("article h3")) {
    const language = titles.get(heading.textContent.trim());
    if (language && heading.nextElementSibling?.matches("svg.lesson-plot")) mount(heading, language);
  }
  if (views.length) {
    updateMeasurements();
    document.addEventListener("visibilitychange", () => {
      if (document.hidden) setPlayback(false);
    });
  }
})();
