(() => {
  if (window !== top || location.origin !== "https://chatgpt.com") return;
  const bubbleSelector = "[data-user-message-bubble], [data-message-author-role='user']";
  let search = 0;
  let last = null;

  function scrollArea() {
    const transcript = document.querySelector(".thread-scroll-container");
    if (transcript) return transcript;
    let node = document.querySelector(bubbleSelector)?.parentElement;
    while (node && node !== document.body) {
      if (/auto|scroll/.test(getComputedStyle(node).overflowY) && node.scrollHeight > node.clientHeight) return node;
      node = node.parentElement;
    }
    return document.scrollingElement;
  }

  async function jump(direction, area, ticket) {
    const path = location.pathname;
    const start = area.scrollTop;
    const line = () => (area === document.scrollingElement ? 0 : area.getBoundingClientRect().top) + 16;
    const lastNode = last?.path === path && Math.abs(last.scroll - start) < 5 ? last.node : null;
    const initial = lastNode?.isConnected ? lastNode.getBoundingClientRect().top : line();
    // Searching proceeds from the original reading position even as scrolling mounts older turns.
    for (let steps = 0; steps < 400 && ticket === search && location.pathname === path; steps++) {
      const nodes = [...area.querySelectorAll(bubbleSelector)].filter(n =>
        n.getClientRects().length && !n.parentElement.closest(bubbleSelector));
      if (direction < 0) nodes.reverse();
      const target = nodes.find(n => n !== lastNode &&
        direction * (n.getBoundingClientRect().top + area.scrollTop - start - initial) > 3);
      if (target) {
        const turnKey = target.closest("[data-turn-key]")?.dataset.turnKey;
        let anchor = target;
        // Long replies can expand after their placeholders have scrolled into view.
        for (const delay of [0, 80, 180, 350, 700, 1000]) {
          if (delay) await new Promise(resolve => setTimeout(resolve, delay));
          if (ticket !== search || path !== location.pathname) return;
          if (!anchor?.isConnected && turnKey) {
            anchor = area.querySelector('[data-turn-key="' + CSS.escape(turnKey) + '"]')?.querySelector(bubbleSelector);
          }
          if (!anchor?.isConnected) continue;
          const offset = anchor.getBoundingClientRect().top - line();
          if (Math.abs(offset) > 1) area.scrollBy({top:offset, behavior:"instant"});
          last = {node:anchor, scroll:area.scrollTop, path};
        }
        return;
      }
      const previous = area.scrollTop;
      let distance = area.clientHeight * 0.85;
      // A mounted turn may contain a single response tens of thousands of pixels tall.
      // Jump to its edge so adjacent virtual turns can mount in one scroll.
      for (const node of nodes) {
        const turn = node.closest("[data-virtualized-turn]");
        if (!turn) continue;
        const rect = turn.getBoundingClientRect();
        if (rect.top <= line() && rect.bottom > line()) {
          const edge = direction > 0 ? rect.bottom - line() : line() - rect.top;
          distance = Math.max(distance, edge + 32);
          break;
        }
      }
      area.scrollBy({top:direction * distance, behavior:"instant"});
      // Allow the virtualized conversation to render after a scroll or load an older batch.
      await new Promise(resolve => setTimeout(resolve, previous === area.scrollTop ? 350 : 45));
      if (ticket !== search || location.pathname !== path) return;
      if (previous === area.scrollTop) break;
    }
    if (ticket === search && location.pathname === path) area.scrollTo({top:start, behavior:"instant"});
  }

  function navigate(direction, element) {
    if (!/\/c\/[^/]+/.test(location.pathname)) return false;
    const edit = element?.closest?.("input, textarea, select, [contenteditable]:not([contenteditable=false]), [role=textbox]");
    if (edit && (edit.matches("input,textarea,select") || edit.textContent.trim() || !edit.closest("form,#prompt-textarea,[data-testid*=composer]"))) return false;
    if (document.querySelector("dialog[open], [aria-modal=true]") || !window.getSelection().isCollapsed) return false;
    const area = scrollArea();
    if (!area) return false;
    jump(direction, area, ++search);
    return true;
  }
  window.addEventListener("keydown", e => {
    if (!e.ctrlKey || e.shiftKey || e.altKey || e.metaKey || e.isComposing || !["ArrowUp","ArrowDown"].includes(e.key)) {
      if (!["Shift","Control","Alt","Meta"].includes(e.key)) search++;
      return;
    }
    if (!e.repeat && navigate(e.key === "ArrowUp" ? -1 : 1, e.target)) {
      e.preventDefault();
      e.stopImmediatePropagation();
    }
  }, true);
  for (const type of ["wheel","pointerdown","pagehide"]) {
    window.addEventListener(type, () => { search++; last = null; }, {capture:true, passive:true});
  }
})();
