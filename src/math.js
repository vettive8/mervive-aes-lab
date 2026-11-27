const lesson=document.querySelector("main article");
if(lesson){
 for(const node of lesson.querySelectorAll("[data-tex]"))katex.render(node.dataset.tex,node,{throwOnError:false,trust:false});
 renderMathInElement(lesson,{delimiters:[{left:"\\[",right:"\\]",display:true},{left:"\\(",right:"\\)",display:false}],throwOnError:false,trust:false});
}
