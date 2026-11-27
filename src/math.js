const lesson = document.querySelector("main article");
if (lesson) {
  for (const node of lesson.querySelectorAll("[data-tex]")) {
    const block = node.closest("p,div");
    const standalone = block && !node.closest("td,th") &&
      (block === node || (block.childNodes.length === 1 && block.firstChild === node));
    if (standalone) block.classList.add("equation-block");
    katex.render(node.dataset.tex, node, {
      displayMode: Boolean(standalone), throwOnError: false, trust: false
    });
  }
  renderMathInElement(lesson, {delimiters: [
    {left:"\\[",right:"\\]",display:true}, {left:"\\(",right:"\\)",display:false}
  ], throwOnError:false, trust:false});
}
