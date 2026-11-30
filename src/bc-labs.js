(() => {
  // A pair of translated labs shares the same input values as the reader switches language.
  const models = {
    16: {
      title: ["Calvin cycle calculator", "Kalkulator cyklu Calvina"],
      inputs: [
        {label: ["CO₂ molecules fixed", "Liczba związanych cząsteczek CO₂"], options: [3, 6, 9, 12, 15, 18, 24, 30], initial: 6}
      ],
      outputs: [
        ["ATP consumed", "Zużyte ATP"], ["NADPH consumed", "Zużyte NADPH"],
        ["Net G3P", "G3P netto"], ["Glucose equivalents", "Równoważniki glukozy"]
      ],
      calculate: ([carbon]) => [3 * carbon, 2 * carbon, carbon / 3, carbon / 6]
    },
    17: {
      title: ["Mitotic index simulator", "Symulator indeksu mitotycznego"],
      inputs: [
        {label: ["Total cells counted", "Liczba wszystkich policzonych komórek"], min: 100, max: 1000, step: 20, initial: 400},
        {label: ["Cells in mitosis", "Liczba komórek w trakcie mitozy"], min: 0, max: ([total]) => total, step: 5, initial: 80}
      ],
      outputs: [["Mitotic index", "Indeks mitotyczny"]],
      calculate: ([total, mitotic], number) => [number(100 * mitotic / total, 1) + "%"]
    },
    18: {
      title: ["Inheritance probability calculator", "Kalkulator prawdopodobieństwa dziedziczenia"],
      inputs: [
        {label: ["Chance of the trait per child", "Prawdopodobieństwo cechy u każdego dziecka"], options: [12.5, 25, 50], initial: 25, unit: "%"},
        {label: ["Number of children (independent outcomes)", "Liczba dzieci (wyniki niezależne)"], min: 1, max: 12, step: 1, initial: 4}
      ],
      outputs: [["No child has the trait", "Żadne dziecko nie ma cechy"], ["At least one child has the trait", "Co najmniej jedno dziecko ma cechę"]],
      calculate([percent, children], number) {
        const none = (1 - percent / 100) ** children;
        return [none, 1 - none].map(p => number(100 * p, 2) + "%");
      }
    },
    19: {
      title: ["Population doubling model", "Model podwajania liczebności populacji"],
      inputs: [
        {label: ["Initial population N₀", "Początkowa liczebność N₀"], min: 1, max: 100, step: 1, initial: 10},
        {label: ["Number of doublings n", "Liczba podwojeń n"], min: 0, max: 12, step: 1, initial: 3}
      ],
      outputs: [["Population after n doublings (N₀ × 2ⁿ)", "Liczebność po n podwojeniach (N₀ × 2ⁿ)"]],
      calculate: ([initial, doublings]) => [initial * 2 ** doublings]
    },
    20: {
      title: ["Plant cell water potential", "Potencjał wody w komórce roślinnej"],
      inputs: [
        {label: ["Cell solute potential Ψs", "Potencjał osmotyczny komórki Ψs"], min: -2, max: 0, step: 0.1, initial: -0.7, unit: " MPa"},
        {label: ["Cell pressure potential Ψp", "Potencjał ciśnienia komórki Ψp"], min: 0, max: 1.5, step: 0.1, initial: 0.3, unit: " MPa"},
        {label: ["External water potential", "Potencjał wody w otoczeniu"], min: -2, max: 0, step: 0.1, initial: -0.2, unit: " MPa"}
      ],
      outputs: [["Cell potential (Ψs + Ψp)", "Potencjał komórki (Ψs + Ψp)"], ["Net water movement", "Przepływ wody netto"]],
      calculate([solute, pressure, outside], number, langIndex) {
        // Sliders step in tenths of a MPa. Comparing tenths avoids floating-point drift at equilibrium.
        const cellTenths = Math.round(10 * (solute + pressure));
        const difference = Math.round(10 * outside) - cellTenths;
        const directions = [["Out of the cell", "Z komórki"], ["Equilibrium", "Równowaga"], ["Into the cell", "Do komórki"]];
        return [number(cellTenths / 10, 2) + " MPa", directions[1 + Math.sign(difference)][langIndex]];
      }
    }
  };

  for (const [lesson, model] of Object.entries(models)) {
    const state = model.inputs.map(input => input.initial);
    const renders = [];
    const hosts = document.querySelectorAll('[data-bc-lab="' + lesson + '"]');
    for (const [instance, host] of hosts.entries()) {
      const pl = host.dataset.lang === "pl" ? 1 : 0;
      const locale = pl ? "pl" : "en";
      const number = (value, digits) => value.toLocaleString(locale, {
        minimumFractionDigits: digits ?? 0, maximumFractionDigits: digits ?? 2
      });
      const lab = document.createElement("section");
      lab.className = "motion-lab";
      lab.lang = locale;
      lab.innerHTML = '<h3></h3><div class="motion-controls"></div><dl class="motion-results" aria-live="polite" aria-atomic="true"></dl>';
      lab.querySelector("h3").textContent = model.title[pl];
      const controls = model.inputs.map((field, index) => {
        const id = "bc-" + lesson + "-" + instance + "-" + index;
        const label = document.createElement("label");
        label.htmlFor = id;
        const caption = document.createElement("span");
        caption.textContent = field.label[pl];
        const input = document.createElement(field.options ? "select" : "input");
        input.id = id;
        input.setAttribute("aria-label", field.label[pl]);
        const unit = field.unit || "";
        const reading = document.createElement("output");
        reading.htmlFor.add(id);
        reading.setAttribute("aria-live", "off");
        label.append(caption);
        if (field.options) {
          for (const value of field.options) input.add(new Option(number(value) + unit, value));
        } else {
          Object.assign(input, {type: "range", min: field.min, step: field.step});
          label.append(reading);
        }
        label.append(input);
        lab.querySelector(".motion-controls").append(label);
        input.addEventListener("input", () => {
          state[index] = Number(input.value);
          // Total count also bounds the number observed in mitosis.
          model.inputs.forEach((spec, i) => {
            if (typeof spec.max === "function") state[i] = Math.min(state[i], spec.max(state));
          });
          renders.forEach(render => render());
        });
        return () => {
          if (!field.options) {
            input.max = typeof field.max === "function" ? field.max(state) : field.max;
            reading.value = number(state[index]) + unit;
            input.setAttribute("aria-valuetext", reading.value);
          }
          input.value = state[index];
        };
      });
      const values = model.outputs.map(name => {
        const item = document.createElement("div");
        item.innerHTML = "<dt></dt><dd></dd>";
        item.firstElementChild.textContent = name[pl];
        lab.querySelector("dl").append(item);
        return item.lastElementChild;
      });
      function render() {
        controls.forEach(update => update());
        model.calculate(state, number, pl).forEach((value, i) => {
          values[i].textContent = typeof value === "number" ? number(value) : value;
        });
      }
      host.replaceChildren(lab);
      renders.push(render);
      render();
    }
  }
})();
