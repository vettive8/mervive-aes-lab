const root = document.documentElement;
const panel = document.querySelector("#sidebar");
const menu = document.querySelector("#menu");
const shade = document.querySelector("#shade");
const mobile = matchMedia("(max-width: 760px)");
const lang = document.querySelector("#lang");
const theme = document.querySelector("#theme");

function applyPreferences() {
  root.lang = localStorage.getItem("aes-lang") || "pl";
  root.dataset.theme = localStorage.getItem("aes-theme") || (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  lang.textContent = root.lang === "pl" ? "EN" : "PL";
  theme.textContent = root.dataset.theme === "dark" ? "☀" : "☾";
  for (const element of document.querySelectorAll("[aria-label]")) {
    const label = element.dataset.languages || element.getAttribute("aria-label");
    if (!label.includes(" / ") || /^\d/.test(label)) continue;
    element.dataset.languages = label;
    element.setAttribute("aria-label", label.split(" / ")[root.lang === "pl" ? 0 : 1]);
  }
  const current = document.querySelector('#sidebar [aria-current="page"] .' + root.lang);
  if (current) document.title = current.textContent + " · Mervive AES";

}
function sectionNumber(heading) {
  return heading.innerText.trim().match(/^\d+(?:\.\d+)*(?=[.)\s])/)?.[0];
}

function lessonHeadings() {
  return [...document.querySelectorAll("article h1, article h2, article h3")]
    .filter(heading => heading.getClientRects().length);
}

function readingPosition() {
  if (window.scrollY <= 0) return null;
  const headings = lessonHeadings();
  const topOf = heading => heading.getBoundingClientRect().top;
  const visible = headings.find(heading => topOf(heading) >= 0 && topOf(heading) < innerHeight / 2);
  const anchor = visible || headings.filter(heading => topOf(heading) <= 0).pop();
  if (!anchor) return null;
  const top = topOf(anchor);
  const number = sectionNumber(anchor);
  const peers = headings.filter(h => h.tagName === anchor.tagName && sectionNumber(h) === number);
  const next = headings[headings.indexOf(anchor) + 1];
  const fraction = !visible && next ? -top / (topOf(next) - top) : 0;
  return {anchor, number, occurrence: peers.indexOf(anchor), top, fraction};
}

function restoreReadingPosition(position) {
  if (!position) return;
  const {anchor, number, occurrence, top, fraction} = position;
  const headings = lessonHeadings();
  const target = headings.includes(anchor) ? anchor : headings.filter(
    h => h.tagName === anchor.tagName && sectionNumber(h) === number
  )[occurrence];
  if (!target) return;
  const targetTop = target.getBoundingClientRect().top;
  const next = headings[headings.indexOf(target) + 1];
  const offset = fraction && next ? -fraction * (next.getBoundingClientRect().top - targetTop) : top;
  window.scrollBy({top: targetTop - offset, behavior: "instant"});
}

lang.onclick = () => {
  const position = readingPosition();
  localStorage.setItem("aes-lang", root.lang === "pl" ? "en" : "pl");
  applyPreferences();
  restoreReadingPosition(position);
};
theme.onclick = () => {
  localStorage.setItem("aes-theme", root.dataset.theme === "dark" ? "light" : "dark");
  applyPreferences();
};
applyPreferences();

function setPanel(open) {
  panel.hidden = !open;
  shade.hidden = !open || !mobile.matches;
  document.querySelector("main").inert = !shade.hidden;
  menu.setAttribute("aria-expanded", String(open));
  document.body.classList.toggle("sidebar-open", open);
}
function restorePanel() {
  setPanel(!mobile.matches && localStorage.getItem("aes-sidebar") !== "closed");
}
function togglePanel() {
  const open = panel.hidden;
  setPanel(open);
  if (!mobile.matches) localStorage.setItem("aes-sidebar", open ? "open" : "closed");
  menu.focus();
}
menu.onclick = shade.onclick = togglePanel;
mobile.addEventListener("change", restorePanel);
restorePanel();

const dlg = document.querySelector("dialog");
const photo = dlg.querySelector("img");
const credit = dlg.querySelector("a");
const prev = dlg.querySelector(".prev");
const next = dlg.querySelector(".next");
let photos = [];
let pos = 0;
let opener;

function show(index) {
  if (index < 0 || index >= photos.length) return;
  pos = index;
  const item = photos[pos];
  photo.alt = item.alt;
  photo.src = item.src;
  credit.hidden = !item.href;
  if (item.href) {
    credit.href = item.href;
    const domain = new URL(item.href).hostname.replace(/^www\./, "");
    credit.textContent = domain + " ↗";
    credit.title = item.title || domain;
    credit.setAttribute("aria-label", credit.title);
  } else {
    credit.removeAttribute("href");
  }
  dlg.querySelector("output").textContent = (pos + 1) + " / " + photos.length;
  prev.disabled = pos === 0;
  next.disabled = pos === photos.length - 1;
}
prev.onclick = () => show(pos - 1);
next.onclick = () => show(pos + 1);
dlg.querySelector(".close").onclick = () => dlg.close();
dlg.onclose = () => {
  document.body.classList.remove("viewing");
  opener?.focus({preventScroll: true});
};
document.addEventListener("keydown", event => {
  if (dlg.open && ["ArrowLeft", "ArrowRight"].includes(event.key)) {
    event.preventDefault();
    show(pos + (event.key === "ArrowRight" ? 1 : -1));
  } else if (!dlg.open && event.key === "Escape" && !panel.hidden) {
    togglePanel();
  }
});
const stage = dlg.querySelector(".stage");
let touch;
stage.addEventListener("touchstart", event => {
  touch = event.touches.length === 1 ? event.touches[0] : null;
}, {passive: true});
stage.addEventListener("touchcancel", () => { touch = null; });
stage.addEventListener("touchend", event => {
  if (!touch) return;
  const end = event.changedTouches[0];
  const dx = end.clientX - touch.clientX;
  const dy = end.clientY - touch.clientY;
  if (Math.abs(dx) > 45 && Math.abs(dx) > 1.5 * Math.abs(dy)) show(pos + (dx < 0 ? 1 : -1));
  touch = null;
}, {passive: true});

for (const gallery of document.querySelectorAll(".gallery")) {
  const items = Array.from(gallery.querySelectorAll("figure"), figure => ({
    src: figure.querySelector("img[src]")?.src,
    alt: figure.querySelector("img")?.alt || "",
    title: figure.querySelector("figcaption")?.textContent.trim() || "",
    href: figure.querySelector("a[href]")?.href || ""
  })).filter(item => item.src);
  if (!items.length) continue;
  const buttons = items.slice(0, 3).map((item, index) => {
    const button = document.createElement("button");
    const img = new Image();
    img.loading = "lazy";
    img.referrerPolicy = "no-referrer";
    img.src = item.src;
    img.alt = item.alt;
    button.append(img);
    button.setAttribute("aria-label", (index + 1) + " / " + items.length + " · " + (item.alt || item.title));
    if (index === 2 && items.length > 3) {
      const count = document.createElement("small");
      count.textContent = "▧ " + items.length;
      button.append(count);
    }
    button.onclick = () => {
      photos = items;
      opener = button;
      show(index);
      dlg.showModal();
      document.body.classList.add("viewing");
    };
    return button;
  });
  gallery.replaceChildren(...buttons);
}

for (const img of document.querySelectorAll("article img[src]")) {
  if (img.closest(".gallery, button, a")) continue;
  const button = document.createElement("button");
  button.className = "inline-photo";
  button.setAttribute("aria-label",img.alt || "Galeria / Gallery");
  img.replaceWith(button);
  button.append(img);
  button.onclick = () => {
    photos = [{src:img.src, alt:img.alt, title:img.alt, href:""}];
    opener = button;
    show(0);
    dlg.showModal();
    document.body.classList.add("viewing");
  };
}
