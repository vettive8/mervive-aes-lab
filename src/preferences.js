const aesPreferences = (() => {
  const page = document.documentElement;
  const systemTheme = matchMedia("(prefers-color-scheme: dark)");

  function read(key) {
    try { return localStorage.getItem("aes-" + key); }
    catch { return null; }
  }

  function save(key, value) {
    try { localStorage.setItem("aes-" + key, value); }
    catch { /* Keep the in-page preference even when storage is disabled. */ }
  }

  const storedTheme = read("theme");
  let choice = ["dark", "light"].includes(storedTheme) ? storedTheme : null;
  const defaultTheme = ["dark", "light"].includes(page.dataset.defaultTheme) ? page.dataset.defaultTheme : null;
  let themeButton;

  function applyTheme() {
    const dark = (choice ?? defaultTheme ?? (systemTheme.matches ? "dark" : "light")) === "dark";
    page.dataset.theme = dark ? "dark" : "light";
    if (themeButton) {
      themeButton.textContent = dark ? "☀" : "☾";
      themeButton.setAttribute("aria-label", page.lang === "pl"
        ? (dark ? "Włącz jasny motyw" : "Włącz ciemny motyw")
        : (dark ? "Switch to light theme" : "Switch to dark theme"));
    }
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.content = getComputedStyle(page).getPropertyValue("--bg").trim();
  }

  const storedLanguage = read("lang");
  page.lang = ["en", "pl"].includes(storedLanguage) ? storedLanguage : (page.dataset.defaultLang === "en" ? "en" : "pl");
  applyTheme();
  systemTheme.addEventListener("change", applyTheme);

  function mount(controls, { updateLanguage, preservePosition } = {}) {
    const languageButton = controls.querySelector("#lang");
    themeButton = controls.querySelector("#theme");

    function applyLanguage() {
      const polish = page.lang === "pl";
      languageButton.textContent = polish ? "EN" : "PL";
      languageButton.setAttribute("aria-label", polish ? "Przełącz na angielski" : "Switch to Polish");
      applyTheme();
      updateLanguage?.();
    }

    languageButton.addEventListener("click", () => {
      const restore = preservePosition?.();
      page.lang = page.lang === "pl" ? "en" : "pl";
      save("lang", page.lang);
      applyLanguage();
      restore?.();
    });
    themeButton.addEventListener("click", () => {
      choice = page.dataset.theme === "dark" ? "light" : "dark";
      save("theme", choice);
      applyTheme();
    });
    applyLanguage();
  }

  return { mount };
})();
