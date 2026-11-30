(() => {
  const copies = {
    en: {
      heading: "Centre of mass of two objects",
      masses: ["Mass at x = 0 m", "Mass at x = 4 m"],
      result: "Centre of mass coordinate",
      diagram: "Two masses on a four-metre axis with their balance point marked",
      mark: "CM"
    },
    pl: {
      heading: "Środek masy dwóch ciał",
      masses: ["Masa w punkcie x = 0 m", "Masa w punkcie x = 4 m"],
      result: "Położenie środka masy",
      diagram: "Dwie masy na czterometrowej osi z zaznaczonym punktem równowagi",
      mark: "SM"
    }
  };
  const masses = [2, 6];
  const views = [];

  function mount(heading, lang) {
    const copy = copies[lang];
    const lab = heading.parentElement;
    const layout = document.createElement("div");
    layout.className = "motion-layout";
    const ticks = Array.from({ length: 5 }, (_, metre) => {
      const x = 40 + 65 * metre;
      return `<path d="M ${x} 86 v8" stroke="currentColor"/>
        <text x="${x}" y="119">${metre} m</text>`;
    }).join("");
    layout.innerHTML = `
      <svg class="motion-figure" viewBox="0 0 340 132" role="img" aria-label="${copy.diagram}"
           fill="currentColor" text-anchor="middle" font-family="inherit" font-size="13">
        <path d="M40 90H300" stroke="currentColor" stroke-width="2" opacity=".5"/>
        ${ticks}
        <circle cx="40" cy="55" fill="#4285d2" fill-opacity=".24" stroke="#4285d2" stroke-width="2"/>
        <circle cx="300" cy="55" fill="#0d9488" fill-opacity=".24" stroke="#0d9488" stroke-width="2"/>
        <text data-mass x="40" y="59"></text><text data-mass x="300" y="59"></text>
        <g data-marker>
          <path d="M0 27V88" stroke="currentColor" stroke-dasharray="4 3"/>
          <path d="M0 90l-5 8h10z" fill="currentColor"/>
          <text y="20" font-weight="bold">${copy.mark}</text>
        </g>
      </svg>
      <div class="motion-controls"></div>`;
    const controls = layout.querySelector(".motion-controls");
    const inputs = copy.masses.map((name, i) => {
      const label = document.createElement("label");
      const id = `centre-mass-${lang}-${i}`;
      label.htmlFor = id;
      label.innerHTML = `<span>${name}</span><output for="${id}" aria-hidden="true"></output>
        <input id="${id}" type="range" min="1" max="8" step="1"/>`;
      controls.append(label);
      const input = label.querySelector("input");
      input.addEventListener("input", () => {
        masses[i] = input.valueAsNumber;
        views.forEach(render => render());
      });
      return input;
    });
    const results = document.createElement("dl");
    results.className = "motion-results";
    results.innerHTML = `<div><dt>${copy.result}</dt><dd aria-live="polite"></dd></div>`;
    lab.replaceChildren(heading, layout, results);
    lab.classList.add("motion-lab", "centre-of-mass-lab");

    const circles = layout.querySelectorAll("circle");
    const values = layout.querySelectorAll("[data-mass]");
    const outputs = controls.querySelectorAll("output");
    const marker = layout.querySelector("[data-marker]");
    const result = results.querySelector("dd");
    const format = new Intl.NumberFormat(lang, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const render = () => {
      const position = 4 * masses[1] / (masses[0] + masses[1]);
      for (const [i, mass] of masses.entries()) {
        const value = `${mass} kg`;
        inputs[i].value = mass;
        inputs[i].setAttribute("aria-valuetext", value);
        outputs[i].value = value;
        values[i].textContent = value;
        circles[i].setAttribute("r", 10 + 2 * mass);
      }
      marker.setAttribute("transform", `translate(${40 + 65 * position} 0)`);
      result.textContent = `${format.format(position)} m`;
    };
    views.push(render);
    render();
  }

  for (const heading of document.querySelectorAll("article h3")) {
    for (const [lang, copy] of Object.entries(copies)) {
      if (heading.textContent.trim() === copy.heading && heading.nextElementSibling?.matches("svg.lesson-plot")) {
        mount(heading, lang);
      }
    }
  }
})();
