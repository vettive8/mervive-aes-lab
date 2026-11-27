const root=document.documentElement;
const tr=(pl,en)=>root.lang==="pl"?pl:en;
const lang=document.querySelector("#lang"),theme=document.querySelector("#theme"),panel=document.querySelector("aside");
function prefs(){
 root.lang=localStorage.getItem("aes-lang")||"pl";root.dataset.theme=localStorage.getItem("aes-theme")||(matchMedia("(prefers-color-scheme:dark)").matches?"dark":"light");
 lang.textContent=root.lang==="pl"?"EN":"PL";theme.textContent=root.dataset.theme==="dark"?"☀":"☾";
}
lang.onclick=()=>{localStorage.setItem("aes-lang",tr("en","pl"));prefs()};theme.onclick=()=>{localStorage.setItem("aes-theme",root.dataset.theme==="dark"?"light":"dark");prefs()};prefs();
document.querySelector("#menu").onclick=()=>{panel.hidden=false;panel.querySelector("button").focus()};panel.querySelector("button").onclick=()=>{panel.hidden=true;document.querySelector("#menu").focus()};
const dlg=document.querySelector("dialog");let photos=[],pos=0;
function show(){const x=photos[pos],img=dlg.querySelector("img"),src=dlg.querySelector("a");img.src=x.src;img.alt=x.alt;src.textContent=x.title;src.href=x.href;src.hidden=!x.href;dlg.querySelector("output").textContent=(pos+1)+" / "+photos.length;dlg.querySelector(".prev").disabled=pos===0;dlg.querySelector(".next").disabled=pos===photos.length-1;}
dlg.querySelector(".close").onclick=()=>dlg.close();
dlg.querySelector(".prev").onclick=()=>{if(pos>0){pos--;show()}};dlg.querySelector(".next").onclick=()=>{if(pos+1<photos.length){pos++;show()}};
document.addEventListener("keydown",e=>{if(dlg.open&&e.key==="ArrowLeft")dlg.querySelector(".prev").click();if(dlg.open&&e.key==="ArrowRight")dlg.querySelector(".next").click();if(e.key==="Escape"&&!panel.hidden)panel.querySelector("button").click()});
for(const g of document.querySelectorAll(".gallery")){
 const items=[...g.querySelectorAll("figure")].map(f=>({src:f.querySelector("img")?.src,alt:f.querySelector("img")?.alt||"",title:f.querySelector("figcaption")?.textContent||"",href:f.querySelector("a")?.href||""})).filter(x=>x.src);
 if(!items.length)continue;
 g.replaceChildren(...items.slice(0,3).map((x,i)=>{const b=document.createElement("button"),im=new Image();im.src=x.src;im.alt=x.alt||x.title;im.loading="lazy";im.referrerPolicy="no-referrer";b.append(im);b.ariaLabel=(i+1)+" / "+items.length+" · "+x.title;if(i===2&&items.length>3){const count=document.createElement("small");count.textContent="▧ "+items.length;b.append(count)}b.onclick=()=>{photos=items;pos=i;show();dlg.showModal()};return b}));
}
