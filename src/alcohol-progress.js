(() => {
  const skills = [
    ["Name and draw alcohols and phenols.", "Nazewnictwo i wzory."],
    ["Determine alcohol degree and OH count.", "Rzędowość i liczba OH."],
    ["Identify constitutional and optical isomers.", "Izomeria."],
    ["Explain hydrogen bonding and physical properties.", "Właściwości fizyczne."],
    ["Write alcohol preparation equations.", "Otrzymywanie alkoholi."],
    ["Predict oxidation products.", "Produkty utleniania."],
    ["Balance organic redox equations.", "Bilans redoks."],
    ["Write combustion, dehydration and esterification equations.", "Spalanie, dehydratacja, estryfikacja."],
    ["Distinguish ethanol, glycerol and phenol.", "Identyfikacja doświadczalna."],
    ["Explain phenol acidity.", "Kwasowość fenolu."],
    ["Explain phenol bromination.", "Bromowanie fenolu."],
    ["Solve quantitative fermentation and equilibrium problems.", "Zadania obliczeniowe."],
    ["Connect alcohol chemistry with metabolism.", "Powiązania metaboliczne [ADV]."],
  ];
  const maxima = [4, 4, 3, 3, 3, 3];
  const storageKey = "aes-science-alcohol-progress-v1";
  let saved;
  try { saved = JSON.parse(localStorage.getItem(storageKey)); } catch {}
  const scores = maxima.map((max, i) => {
    const score = saved?.scores?.[i];
    return Number.isInteger(score) && score >= 0 && score <= max ? score : 0;
  });
  const mastery = skills.map((_, i) => saved?.mastery?.[i] === true);
  function save() {
    try { localStorage.setItem(storageKey, JSON.stringify({scores, mastery})); } catch {}
  }

  function bilingual(en, pl) {
    const holder = document.createElement("span");
    for (const [lang, value] of [["en", en], ["pl", pl]]) {
      const text = document.createElement("span");
      text.className = lang;
      text.textContent = value;
      holder.append(text);
    }
    return holder;
  }

  for (const heading of document.querySelectorAll("article h3")) {
    const name = heading.querySelector(".en")?.textContent || heading.textContent;
    const checklist = name.trim() === "Competency checklist";
    if (!checklist && name.trim() !== "Self-assessment — original exercises") continue;
    const host = heading.parentElement;
    const group = document.createElement("div");
    group.className = "motion-controls";
    const summary = document.createElement("output");
    summary.setAttribute("aria-live", "polite");
    function update() {
      if (checklist) {
        summary.value = mastery.filter(Boolean).length + " / " + skills.length;
      } else {
        const core = scores.slice(0, 5).reduce((sum, score) => sum + score, 0);
        const total = core + scores[5];
        summary.replaceChildren(bilingual(
          `Core ${core}/17 · Advanced ${scores[5]}/3 · Total ${total}/20 (${total * 5}%)`,
          `Zakres podstawowy lekcji ${core}/17 · Materiał dodatkowy ${scores[5]}/3 · Razem ${total}/20 (${total * 5}%)`
        ));
      }
    }
    (checklist ? skills : maxima).forEach((item, i) => {
      const label = document.createElement("label");
      if (checklist) {
        const control = document.createElement("input");
        control.type = "checkbox";
        control.checked = mastery[i];
        control.onchange = () => { mastery[i] = control.checked; update(); save(); };
        label.append(bilingual(...item), control);
      } else {
        const control = document.createElement("select");
        for (let n = 0; n <= item; n++) control.add(new Option(n + " / " + item, String(n)));
        control.value = String(scores[i]);
        control.onchange = () => { scores[i] = Number(control.value); update(); save(); };
        label.append("79." + (i + 1), control);
      }
      group.append(label);
    });
    host.classList.add("motion-lab");
    host.replaceChildren(heading, summary, group);
    if (!checklist) {
      const note = document.createElement("p");
      note.className = "motion-hint";
      note.append(bilingual("Learner-reported scores.", "Punkty wpisane w ramach samooceny."));
      host.append(note);
    }
    update();
  }
})();
