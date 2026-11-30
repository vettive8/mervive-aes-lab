(() => {
  const skills = [
    ["Degrees and radians", "Stopnie i radiany"],
    ["Right-triangle trigonometry", "Trygonometria w trójkącie prostokątnym"],
    ["Exact trigonometric values", "Dokładne wartości funkcji trygonometrycznych"],
    ["Unit circle and quadrants", "Okrąg jednostkowy i ćwiartki układu współrzędnych"],
    ["Fundamental identities", "Podstawowe tożsamości trygonometryczne"],
    ["Reduction formulas", "Wzory redukcyjne"],
    ["Periodicity", "Okresowość"],
    ["Sine, cosine and tangent graphs", "Wykresy sinusa, cosinusa i tangensa"],
    ["Function transformations", "Przekształcenia wykresów funkcji"],
    ["Addition and subtraction formulas", "Wzory na funkcje sumy i różnicy kątów"],
    ["Double-angle formulas", "Wzory na funkcje kąta podwojonego"],
    ["Sum-to-product transformations", "Zamiana sumy funkcji na iloczyn"],
    ["Basic trigonometric equations", "Podstawowe równania trygonometryczne"],
    ["Advanced equations and substitution", "Złożone równania i podstawienia"],
    ["Trigonometric inequalities", "Nierówności trygonometryczne"],
    ["Sine and cosine rules", "Twierdzenie sinusów i twierdzenie cosinusów"],
    ["Physical vector decomposition", "Rozkład wektorów na składowe w fizyce"],
    ["Oscillations and waves", "Drgania i fale"],
  ];
  const tasks = [
    ...[2022, 2023, 2024].map(year => ({en: "Historical · May "+year, pl: "Arkusz · maj "+year, max: 4})),
    ...[3,4,3,4,3,4,3,4,4,4].map((max,i) => ({en: "AES 9."+(i+1), pl: "AES 9."+(i+1), max})),
  ];
  const totalPoints = tasks.reduce((sum, task) => sum + task.max, 0);
  const saveKey = "aes-mp-trig-progress-v1";
  let saved;
  try { saved = JSON.parse(localStorage.getItem(saveKey)); } catch { /* Storage can be disabled. */ }
  const state = {
    mastery: skills.map((_, i) => saved?.mastery?.[i] === true),
    scores: tasks.map(({max}, i) => {
      const score = saved?.scores?.[i];
      return Number.isInteger(score) && score >= 0 && score <= max ? score : 0;
    }),
  };
  const views = [];
  function changed() {
    try { localStorage.setItem(saveKey, JSON.stringify(state)); } catch { /* Keep session progress. */ }
    views.forEach(update => update());
  }

  for (const host of document.querySelectorAll("[data-trig-mastery], [data-trig-scores]")) {
    const mastery = host.hasAttribute("data-trig-mastery");
    const lang = host.dataset.trigMastery || host.dataset.trigScores;
    const pl = lang === "pl";
    const title = mastery
      ? (pl ? "Opanowane umiejętności" : "Skills mastered")
      : (pl ? "Punkty za zadania" : "Examination scores");
    host.classList.add("motion-lab");
    host.innerHTML = '<h3>'+title+'</h3><p><output aria-live="polite"></output></p><div class="motion-controls"></div>';
    const group = host.querySelector(".motion-controls");
    const summary = host.querySelector("output");
    const controls = (mastery ? skills : tasks).map((item,i) => {
      const label = document.createElement("label");
      const text = document.createElement("span");
      const control = document.createElement(mastery ? "input" : "select");
      text.textContent = mastery ? item[pl ? 1 : 0] : item[lang];
      if (mastery) {
        control.type = "checkbox";
        control.onchange = () => { state.mastery[i] = control.checked; changed(); };
      } else {
        for (let n = 0; n <= item.max; n++) control.add(new Option(n+" / "+item.max, String(n)));
        control.onchange = () => { state.scores[i] = Number(control.value); changed(); };
      }
      label.append(text, control); group.append(label);
      return control;
    });
    if (!mastery) {
      const reset = document.createElement("button");
      reset.type = "button"; reset.textContent = pl ? "Wyzeruj punkty" : "Reset scores";
      reset.onclick = () => { state.scores.fill(0); changed(); };
      group.append(reset);
    }
    const render = () => {
      const total = mastery ? skills.length : totalPoints;
      const count = mastery ? state.mastery.filter(Boolean).length : state.scores.reduce((sum,n) => sum+n,0);
      const percent = (count/total).toLocaleString(lang, {style:"percent", maximumFractionDigits: mastery ? 0 : 1});
      summary.value = count+" / "+total+" · "+percent;
      controls.forEach((el,i) => {
        if (mastery) el.checked = state.mastery[i];
        else el.value = String(state.scores[i]);
      });
    };
    views.push(render);
    render();
  }
})();
