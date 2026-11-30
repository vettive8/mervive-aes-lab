(() => {
  const copy = {
    en: ["Harmonic motion simulator", "Amplitude", "Frequency", "Time", "Period", "Angular frequency", "Displacement", "Displacement plotted against time"],
    pl: ["Symulator ruchu harmonicznego", "Amplituda", "Częstotliwość", "Czas", "Okres", "Częstość kołowa", "Wychylenie", "Wykres wychylenia w funkcji czasu"],
  };
  const fields = [
    {key: "amplitude", min: 1, max: 10, step: 1, unit: "cm"},
    {key: "frequency", min: 0.5, max: 3, step: 0.5, unit: "Hz"},
    {key: "time", min: 0, max: 2, step: 0.05, unit: "s"},
  ];
  const state = {amplitude: 5, frequency: 1, time: 0.25};
  const views = [];
  function render() {
    const {amplitude, frequency, time} = state;
    const displacement = t => amplitude * Math.cos(2 * Math.PI * frequency * t);
    const x = t => 39 + 135 * t;
    const y = d => 89 - 6.6 * d;
    const curve = Array.from({length: 301}, (_, i) => {
      const t = i / 150;
      return (i ? "L" : "M") + x(t).toFixed(2) + " " + y(displacement(t)).toFixed(2);
    }).join(" ");
    for (const view of views) {
      view.path.setAttribute("d", curve);
      view.dot.setAttribute("cx", x(time));
      view.dot.setAttribute("cy", y(displacement(time)));
      fields.forEach((field, i) => {
        const value = state[field.key];
        view.inputs[i].value = value;
        const label = view.format(value, field.key === "time" ? 2 : 0, 2) + " " + field.unit;
        view.inputs[i].setAttribute("aria-valuetext", label);
        view.outputs[i].value = label;
      });
      view.period.textContent = view.format(1 / frequency, 3) + " s";
      view.omega.textContent = (frequency === 0.5 ? "" : view.format(2 * frequency, 0)) + "π rad/s";
      view.position.textContent = view.format(Math.abs(displacement(time)) < 1e-10 ? 0 : displacement(time), 2) + " cm";
      view.equation.textContent = "x(t) = " + amplitude + " cos(" + (2 * frequency === 1 ? "" : 2 * frequency) + "πt) cm";
    }
  }
  for (const host of document.querySelectorAll("[data-trig-harmonic]")) {
    const lang = host.dataset.trigHarmonic;
    const words = copy[lang];
    if (!words) continue;
    const format = (n, min, max = min) => n.toLocaleString(lang, {minimumFractionDigits:min, maximumFractionDigits:max});
    host.classList.add("motion-lab");
    host.innerHTML = `
      <h3>${words[0]}</h3><div class="motion-layout">
        <figure class="motion-figure">
          <svg viewBox="0 0 340 192" role="img" aria-label="${words[7]}">
            <path d="M39 16V163 M39 89H316" fill="none" stroke="currentColor" opacity=".65"/>
            <g fill="currentColor" font-size="11" font-family="inherit">
              <text x="7" y="12">x (cm)</text><text x="302" y="187">t (s)</text>
              <text x="17" y="27">10</text><text x="11" y="158">−10</text>
              ${[0,0.5,1,1.5,2].map(t => `<path d="M${39+135*t} 21v136" stroke="currentColor" opacity=".15"/>
                <text x="${39+135*t}" y="175" text-anchor="middle">${format(t,0,1)}</text>`).join("")}
            </g>
            <path data-curve fill="none" stroke="#0d9488" stroke-width="2.4"/>
            <circle r="4.5" fill="#ce802f" stroke="currentColor"/>
          </svg><figcaption></figcaption>
        </figure>
        <div class="motion-controls">${fields.map((f,i) => {
          const id = `oscillation-${f.key}-${lang}-${views.length}`;
          return `<label for="${id}"><span>${words[i+1]}</span><output for="${id}" aria-hidden="true"></output>
            <input id="${id}" type="range" min="${f.min}" max="${f.max}" step="${f.step}" aria-label="${words[i+1]}"></label>`;
        }).join("")}</div>
      </div>
      <dl class="motion-results">${words.slice(4,7).map(word => `<div><dt>${word}</dt><dd></dd></div>`).join("")}</dl>`;
    const inputs = host.querySelectorAll("input");
    const [period, omega, position] = host.querySelectorAll("dd");
    views.push({format, inputs, period, omega, position, path: host.querySelector("[data-curve]"),
      dot:host.querySelector("circle"), equation:host.querySelector("figcaption"), outputs:host.querySelectorAll("output")});
    inputs.forEach((input,i) => input.addEventListener("input", () => {
      state[fields[i].key] = input.valueAsNumber;
      render();
    }));
  }
  if (views.length) render();
})();
