(() => {
  const models = {
    acidity: {
      heading: "1. Acidity and logarithmic functions",
      snapshot: "Dissociation",
      title: ["Acidity at 25 °C", "Kwasowość w 25 °C"],
      inputs: [
        {name: ["pKa", "pKa"], min: 1, max: 18, step: 0.1, initial: 10, digits: 1, unit: ""},
        {name: ["Initial concentration", "Stężenie początkowe"], min: 0.001, max: 1, step: 0.001, initial: 0.1, digits: 3, unit: " mol/dm³"}
      ],
      outputs: [
        {name: ["pH", "pH"], digits: 3, unit: ""},
        {name: ["Dissociation", "Stopień dysocjacji"], digits: 6, unit: "%"}
      ],
      calculate([pKa, concentration]) {
        const ka = 10 ** -pKa;
        const kw = 1e-14;
        // Charge balance is strictly increasing in h. Pure water and full acid
        // dissociation bound the root, even for acids weaker than water.
        let low = Math.sqrt(kw), high = concentration + low;
        for (let i = 0; i < 80; i++) {
          const h = (low + high) / 2;
          if (h - kw / h - concentration * ka / (ka + h) > 0) high = h;
          else low = h;
        }
        const h = (low + high) / 2;
        return [-Math.log10(h), 100 * ka / (ka + h)];
      }
    },
    fermentation: {
      heading: "2. Fermentation mass balance",
      snapshot: "Total mass",
      title: ["Fermentation mass balance", "Bilans masy fermentacji"],
      inputs: [
        {name: ["Glucose mass", "Masa glukozy"], min: 0, max: 360, step: 1, initial: 180, digits: 0, unit: " g"},
        {name: ["Conversion", "Stopień przereagowania"], min: 0, max: 100, step: 1, initial: 80, digits: 0, unit: "%"}
      ],
      outputs: [
        {name: ["Ethanol", "Etanol"], digits: 2, unit: " g"},
        {name: ["Carbon dioxide", "Dwutlenek węgla"], digits: 2, unit: " g"},
        {name: ["Remaining glucose", "Pozostała glukoza"], digits: 2, unit: " g"},
        {name: ["Total mass", "Masa całkowita"], digits: 2, unit: " g"}
      ],
      calculate([mass, conversion]) {
        const converted = mass * conversion / 100;
        return [converted * 92 / 180, converted * 88 / 180, mass - converted, mass];
      }
    }
  };

  for (const [key, model] of Object.entries(models)) {
    const heading = Array.from(document.querySelectorAll("article h2")).find(h => h.textContent.includes(model.heading));
    if (!heading) continue;
    let snapshot = heading.nextElementSibling;
    while (snapshot && !snapshot.matches("h1,h2") && !(snapshot.tagName === "DIV" && snapshot.textContent.includes(model.snapshot))) {
      snapshot = snapshot.nextElementSibling;
    }
    if (!snapshot || snapshot.tagName !== "DIV") continue;
    const state = model.inputs.map(input => input.initial);
    const renders = [];
    const labs = ["en", "pl"].map((lang, i) => {
      const lab = document.createElement("section");
      lab.className = "motion-lab " + lang;
      lab.dataset.alcoholLab = key;
      lab.innerHTML = '<h3></h3><div class="motion-controls"></div><dl class="motion-results"></dl>';
      lab.querySelector("h3").textContent = model.title[i];
      const makeFormat = digits => new Intl.NumberFormat(lang, {minimumFractionDigits: digits, maximumFractionDigits: digits});
      const controls = model.inputs.map((field, n) => {
        const id = key + "-" + lang + "-" + n;
        const label = document.createElement("label");
        label.htmlFor = id;
        label.innerHTML = '<span></span><output aria-live="off"></output><input type="range">';
        label.querySelector("span").textContent = field.name[i];
        const input = label.querySelector("input");
        input.setAttribute("aria-label", field.name[i]);
        Object.assign(input, {id, min: field.min, max: field.max, step: field.step});
        const output = label.querySelector("output");
        output.setAttribute("for", id);
        lab.querySelector(".motion-controls").append(label);
        input.addEventListener("input", () => {
          state[n] = input.valueAsNumber;
          renders.forEach(render => render());
        });
        const format = makeFormat(field.digits);
        return () => {
          input.value = state[n];
          output.value = format.format(state[n]) + field.unit;
          input.setAttribute("aria-valuetext", output.value);
        };
      });
      const readings = model.outputs.map(field => {
        const row = document.createElement("div");
        row.innerHTML = "<dt></dt><dd></dd>";
        row.firstChild.textContent = field.name[i];
        lab.querySelector("dl").append(row);
        const format = makeFormat(field.digits);
        return value => { row.lastChild.textContent = format.format(value) + field.unit; };
      });
      renders.push(() => {
        controls.forEach(update => update());
        model.calculate(state).forEach((value, n) => readings[n](value));
      });
      return lab;
    });
    snapshot.replaceWith(...labs);
    renders.forEach(render => render());
  }
})();
