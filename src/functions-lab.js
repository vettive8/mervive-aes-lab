/* Interactive worked examples. Coordinates and labels share the same scale. */
(() => {
 const lesson=Number(document.currentScript.dataset.lesson.split("-")[1]);
 const root=document.querySelector("article");
 const configs={
  8:["g(x) = a(x − h)² + k",["h",-4,4,.5,2],["k",-4,4,.5,1],["a",-3,3,.25,1]],
  9:["f(x) = a(x − p)² + q",["a",-3,3,.25,1],["p",-4,4,.5,1],["q",-6,6,.5,-4]],
  10:["f(x) = a/(x − h)",["a",.5,4,.5,1],["h",-3,3,.25,0]],
  11:["f(x) = bˣ",["b",.25,3,.25,2],["x",-3,3,.25,1]],
  12:["xₙ₊₁ = r xₙ(1 − xₙ)",["r",.5,4,.05,3.8],["x₀",.01,.99,.001,.2]],
  13:["a² + b² = c²",["a",1,8,.5,3],["b",1,8,.5,4]],
  14:["P = (cos θ, sin θ)",["θ (°)",0,360,5,30]],
  15:["v = (x, y)",["x",-5,5,.5,3],["y",-5,5,.5,4]],
  16:["V = πr²h",["r",1,6,.5,2],["h",1,8,.5,4]],
  17:["f(x) = (x² − 1)/(x − 1)",["x",0,2,.01,.9]],
  18:["f(x) = x²",["x",-.5,1.5,.1,1],["h",-1,1,.01,.5]],
  19:["V(x) = x(24 − 2x)²",["x (cm)",0,12,.1,2]],
  20:["X ∼ Bin(4, p)",["p",0,1,.01,.25],["k",0,4,1,2]],
  21:["x′(t) = (v − u)t",["v (m/s)",0,30,1,20],["u (m/s)",0,30,1,10]],
  22:["x(t) = v₀t + ½at²",["a (m/s²)",-4,4,.5,1],["v₀ (m/s)",-5,5,.5,2]],
  23:["a = F / m",["F (N)",-10,10,.5,4],["m (kg)",1,5,.5,2]],
  24:["Fₖ = μₖN",["μₖ",0,1,.05,.3],["N (N)",1,50,1,20]],
  25:["p = mv",["m (kg)",1,5,.5,2],["v (m/s)",-5,5,.5,3]],
  26:["W = Fd cos θ",["θ (°)",0,180,5,60],["F (N)",1,10,1,5]],
  27:["a = v²/r",["v (m/s)",0,8,.5,4],["r (m)",1,5,.5,2]],
  28:["τ = rF sin θ",["θ (°)",0,180,5,90],["r (m)",.1,2,.1,1]],
  29:["F(r) / F(r₀) = (r₀/r)²",["r / r₀",1,5,.1,2]],
  30:["Δp = ρgh",["h (m)",0,10,.25,2],["ρ (kg/m³)",700,1300,10,1000]],
  31:["⟨Eₖ⟩ = (3/2) kʙ T",["T (K)",100,600,10,300]],
  32:["pV = nRT",["V (L)",5,50,.5,25],["T (K)",200,500,5,300]],
  33:["ΔU = Q − W",["Q (J)",-500,500,10,300],["W (J)",-500,500,10,100]],
  34:["x(t) = A cos(2πft)",["A (cm)",.5,5,.5,2],["f (Hz)",.5,3,.5,1]],
  35:["y = sin(2πt) + sin(2πt + φ)",["φ (°)",0,180,5,90]],
  36:["λ = v/f",["f (Hz)",100,1000,10,500],["v (m/s)",300,360,1,343]],
  37:["Fᵣ = kq₁q₂/r²",["q₂ (μC)",-2,2,.1,1],["r (m)",.5,2,.1,1]],
  38:["E = ½CU²",["U (V)",0,20,1,10],["C (μF)",1,10,1,2]],
  39:["I = U/R",["U (V)",0,12,.5,6],["R (Ω)",2,20,1,10]],
  40:["F = |q|vB sin θ",["θ (°)",0,180,5,90],["B (T)",0,2,.1,1]],
  41:["ε = −N ΔΦ/Δt",["ΔΦ (mWb)",-10,10,1,5],["Δt (s)",.1,2,.1,1]],
  42:["λ = c/f",["f (THz)",300,800,10,600]],
  43:["n₁ sin θ₁ = n₂ sin θ₂",["θ₁ (°)",0,85,1,30],["n₂",1,2,.05,1.5]],
  44:["Δy ≈ λL/d",["λ (nm)",400,700,10,500],["d (mm)",.1,1,.05,.5]],
  45:["E = hc/λ · Kₘₐₓ = E − W",["λ (nm)",200,800,10,400],["W (eV)",1.5,5.5,.1,2.5]],
  46:["λ = h/(mₑv)",["v (10⁶ m/s)",1,10,.1,2]],
  47:["N/N₀ = 2⁻⁽ᵗ⁄ᵀ⁾",["t (h)",0,24,1,6],["T½ (h)",1,12,1,6]],
  48:["γ = 1/√(1 − β²)",["β = v/c",0,.99,.01,.6]],
  49:["w = m₁/(m₁ + m₂)",["m₁ (g)",0,100,1,20],["m₂ (g)",1,100,1,80]],
  50:["ᴬ₆C · N = A − 6",["A",12,14,1,12]],
  51:["Nₘₐₓ = 2n²",["n",1,7,1,2]],
  52:["Na → Mg → Al → Si → P → S → Cl → Ar",["Z",11,18,1,11]],
  53:["Δχ = |χ₁ − χ₂|",["χ₁",.8,4,.1,2.1],["χ₂",.8,4,.1,3.5]],
  54:["CH₄ · NH₃ · H₂O",["E",0,2,1,0]],
  55:["Q = n ΔHᵥₐₚ · H₂O (100 °C)",["n (mol)",0,4,.1,1]],
  56:["n = m/M",["m (g)",0,100,1,36],["M (g/mol)",1,100,1,18]],
  57:["2 H₂ + O₂ → 2 H₂O",["n(H₂) (mol)",0,10,.5,3],["n(O₂) (mol)",0,5,.5,2]],
  58:["c = n/V",["n (mol)",0,2,.05,.5],["V (dm³)",.1,2,.1,1]],
  59:["HA ⇌ H⁺ + A⁻ · [A⁻] = αc₀",["α (%)",0,100,1,20],["c₀ (mol/dm³)",.01,.1,.01,.05]],
  60:["HCl · pH ≈ −log₁₀(c₀/D)",["D",1,100,1,10]],
  61:["CH₃COOH / CH₃COO⁻ · pH ≈ pKₐ + log₁₀(r)",["r",.1,10,.1,1]],
  62:["A → B → C · ΔH = ΔH₁ + ΔH₂",["ΔH₁ (kJ/mol)",-100,100,5,-40],["ΔH₂ (kJ/mol)",-100,100,5,15]],
  63:["[A] = [A]₀ exp(−kt)",["t (s)",0,60,1,10],["k (s⁻¹)",.01,.2,.01,.1]],
  64:["A ⇌ B · Q = [B]/[A]",["[B]/([A]+[B]) (%)",1,99,1,50],["K",.5,5,.5,2]],
  65:["MgO + 2 H⁺ → Mg²⁺ + H₂O",["n(MgO) (mmol)",0,10,.5,2]],
  66:["AgCl(s) ⇌ Ag⁺ + Cl⁻ · Q = [Ag⁺][Cl⁻]",["[Ag⁺] (µmol/dm³)",1,30,1,10],["[Cl⁻] (µmol/dm³)",1,30,1,10]],
  67:["Na · Mg · Al · S · Cl",["",0,4,1,1]],
  68:["2 Al + 3 Cu²⁺ → 2 Al³⁺ + 3 Cu",["n(Al) (mol)",0,4,.1,2]],
  69:["E° = E°(+) − E°(−)",["E°(+) (V)",.34,.80,.01,.34],["E°(−) (V)",-1.66,-.44,.01,-.76]],
  70:["Cu²⁺ + 2e⁻ → Cu · m = MIt/(2F)",["I (A)",0,5,.1,2],["t (min)",1,60,1,30]],
  71:["HCl + NaOH → NaCl + H₂O",["V(NaOH) (cm³)",1,50,1,20],["V(HCl) (cm³)",5,50,1,25]],
  72:["CₙH₂ₙ₊₂",["n",1,10,1,3]],
  73:["CₙH₂ₙ₊₂ · CₙH₂ₙ",["n",3,10,1,6]],
  74:["CₙH₂ₙ · CₙH₂ₙ₋₂",["n",2,10,1,3]],
  75:["Nπ = 4k + 2",["k",0,4,1,1]],
  77:["SN2 · v / v₀",["[Nu] / [Nu]₀",1,5,1,1],["[RX] / [RX]₀",1,5,1,1]],
  78:["CₙH₂ₙ₊₁Cl",["n",1,8,1,2]],
  79:["CₙH₂ₙ₊₂O",["n",1,8,1,2]],
  76:["Nₘₐₓ = 2ⁿ",["n",1,5,1,2]],
  growth:["N = N₀(1 + r/100)ⁿ",["N₀",1,500,1,100],["r (%)",-90,100,1,20],["n",0,20,1,10]],
  wave:["x(t) = A sin(2πft)",["A",.5,3,.5,2],["f (Hz)",.5,3,.5,1]]
 };
 const topics={8:/interactive graph transformation|przekształcenia wykresów/i,9:/interactive parabola laboratory|interaktywny model paraboli/i,10:/rational function|funkcj.*wymiern/i,11:/exponential functions|funkcj.*wykładnicz/i,12:/interactive dynamical|interaktywn.*(układ|model)|logistic|logistycz/i,13:/pythagor|pitagoras/i,14:/unit circle|okrąg jednostkowy|okręgu jednostkow/i,15:/cartesian|kartezja/i,16:/cylinders|walec/i,17:/^1\./,18:/^1\./,19:/^4\./,20:/^10\..*Bernoulli/i,21:/^6\./,22:/^3\./,23:/^3\./,24:/^3\./,25:/^1\./,26:/^2\./,27:/^4\./,28:/^3\./,29:/^2\./,30:/^3\./,31:/^4\./,32:/^4\./,33:/^3\./,34:/^3\./,35:/^4\./,36:/^2\./,37:/^4\./,38:/^9\./,39:/Ohm/i,40:/^4\./,41:/^3\./,42:/^3\./,43:/^4\./,44:/^3\./,45:/photon|foton/i,46:/de Broglie/i,47:/half.life|połowicznego/i,48:/time dilation|dylatac/i,49:/mixture|mieszanin/i,50:/isotop|izotop/i,51:/quantum number|liczb.*kwantow/i,52:/period|okres/i,53:/electronegativ|elektroujem/i,54:/VSEPR/i,55:/water|wod/i,56:/molar mass|masa molowa/i,57:/limiting|ograniczaj/i,58:/molar|molow/i,59:/dissociation|dysocjac/i,60:/pH/i,61:/Henderson|bufor|buffer/i,62:/Hess/i,63:/first.order|pierwszego rzędu|kinetic|kinety/i,64:/quotient|iloraz/i,65:/basic oxide|tlenki zasadowe|neutraliz/i,66:/solubility product|iloczyn rozpuszczalności/i,67:/ion formation|powstawanie jonów|metals|metale/i,68:/electron balance|bilans elektron/i,69:/cell potential|siła elektromotoryczna|potencjał ogniwa/i,70:/Faraday/i,71:/titrat|miareczk/i,72:/nomenclat|nazewnictw/i,73:/cycloalk|cykloalk/i,74:/alkyn|alkin/i,75:/Hückel/i,77:/SN2|bimolecular|dwucząsteczk/i,78:/haloalk|halogenoalk|fluorowcoalkan/i,79:/alkanol|monohydric|monohydroksyl/i,76:/stereocent|chiral/i,wave:/harmonic motion laboratory|laboratorium drgań/i};
 const headings=[...root.querySelectorAll("h2,h3")];
 function insert(model,heading,lang){
  const config=configs[model],panel=document.createElement("section");
  panel.className="math-figure function-lab "+lang;
  panel.dataset.model=model;
  const title=document.createElement("strong");title.textContent=config[0];panel.append(title);
  const inputs=config.slice(1).map(([name,min,max,step,start])=>{
   const label=document.createElement("label"),input=document.createElement("input"),value=document.createElement("output");
   input.type="range";Object.assign(input,{min,max,step,value:start,defaultValue:start});
   const shifts = lang==="pl" ? ["Przesunięcie poziome","Przesunięcie pionowe","Skala pionowa"] : ["Horizontal shift","Vertical shift","Vertical scale"];
   const growthLabels=lang==="pl" ? ["Wartość początkowa","Zmiana na okres (%)","Liczba okresów"] : ["Initial quantity","Change per period (%)","Periods"];
   const physicsLabels={
    24:[["Współczynnik tarcia kinetycznego","Siła nacisku"],["Kinetic friction coefficient","Normal force"]],
    25:[["Masa","Prędkość"],["Mass","Velocity"]],
    26:[["Kąt między siłą a przemieszczeniem","Siła"],["Angle between force and displacement","Force"]],
    28:[["Kąt między wektorem położenia a siłą","Odległość od osi"],["Angle between position and force","Distance from axis"]],
    29:[["Odległość w jednostkach r₀"],["Distance in units of r₀"]],
    30:[["Głębokość","Gęstość płynu"],["Depth","Fluid density"]],
    32:[["Objętość","Temperatura"],["Volume","Temperature"]],
    34:[["Amplituda","Częstotliwość"],["Amplitude","Frequency"]],
    35:[["Różnica faz"],["Phase difference"]],
    36:[["Częstotliwość","Prędkość dźwięku"],["Frequency","Speed of sound"]],
    37:[["Drugi ładunek","Odległość"],["Second charge","Separation"]],
    39:[["Napięcie","Opór"],["Voltage","Resistance"]],
    40:[["Kąt między prędkością a polem","Indukcja magnetyczna"],["Angle between velocity and field","Magnetic flux density"]],
    41:[["Zmiana strumienia na zwój","Czas zmiany"],["Flux change per turn","Time interval"]],
    42:[["Częstotliwość w próżni"],["Frequency in vacuum"]],
    43:[["Kąt padania","Współczynnik załamania drugiego ośrodka"],["Angle of incidence","Refractive index of second medium"]],
    44:[["Długość fali","Odległość między szczelinami"],["Wavelength","Slit separation"]],
    45:[["Długość fali fotonu","Praca wyjścia metalu"],["Photon wavelength","Metal work function"]],
    46:[["Prędkość elektronu"],["Electron speed"]],
    47:[["Czas","Okres półtrwania"],["Elapsed time","Half-life"]],
    48:[["Prędkość jako ułamek prędkości światła"],["Speed as a fraction of light speed"]],
    49:[["Masa pierwszego składnika","Masa drugiego składnika"],["Mass of first component","Mass of second component"]],
    51:[["Główna liczba kwantowa"],["Principal quantum number"]],
    52:[["Liczba atomowa w trzecim okresie"],["Atomic number in period three"]],
    53:[["Elektroujemność atomu 1","Elektroujemność atomu 2"],["Electronegativity of atom 1","Electronegativity of atom 2"]],
    54:[["Liczba wolnych par na atomie centralnym"],["Lone pairs on the central atom"]],
    55:[["Liczba moli odparowanej wody"],["Amount of water vaporized"]],
    56:[["Masa próbki","Masa molowa"],["Sample mass","Molar mass"]],
    57:[["Początkowa ilość wodoru","Początkowa ilość tlenu"],["Initial hydrogen","Initial oxygen"]],
    58:[["Ilość substancji rozpuszczonej","Objętość roztworu"],["Amount of solute","Solution volume"]],
    59:[["Stopień dysocjacji","Początkowe stężenie kwasu"],["Degree of dissociation","Initial acid concentration"]],
    60:[["Krotność rozcieńczenia"],["Dilution factor"]],
    61:[["Stosunek stężeń octanu do kwasu"],["Acetate-to-acid concentration ratio"]],
    62:[["Entalpia pierwszego etapu","Entalpia drugiego etapu"],["First-step enthalpy","Second-step enthalpy"]],
    63:[["Czas","Stała szybkości reakcji pierwszego rzędu"],["Elapsed time","First-order rate constant"]],
    64:[["Udział molowy B","Stała równowagi"],["Mole fraction of B","Equilibrium constant"]],
    65:[["Ilość tlenku magnezu"],["Amount of magnesium oxide"]],
    66:[["Początkowe stężenie jonów srebra","Początkowe stężenie jonów chlorkowych"],["Initial silver ion concentration","Initial chloride ion concentration"]],
    67:[["Pierwiastek"],["Element"]],
    68:[["Ilość glinu ulegającego utlenieniu"],["Amount of aluminium oxidized"]],
    69:[["Potencjał redukcji katody","Potencjał redukcji anody"],["Cathode reduction potential","Anode reduction potential"]],
    70:[["Natężenie prądu","Czas elektrolizy"],["Current","Electrolysis time"]],
    71:[["Objętość titranta w punkcie równoważnikowym","Objętość próbki kwasu"],["Titrant volume at equivalence","Acid sample volume"]],
    72:[["Liczba atomów węgla w prostym łańcuchu"],["Carbon atoms in a straight chain"]],
    73:[["Liczba atomów węgla"],["Number of carbon atoms"]],
    74:[["Liczba atomów węgla w otwartym łańcuchu"],["Number of carbon atoms in the open chain"]],
    75:[["Liczba całkowita w regule Hückla"],["Integer in Hückel’s rule"]],
    77:[["Względne stężenie nukleofila","Względne stężenie substratu"],["Relative nucleophile concentration","Relative substrate concentration"]],
    78:[["Liczba atomów węgla w monochloroalkanie"],["Carbon atoms in a monochloroalkane"]],
    79:[["Liczba atomów węgla w nasyconym, acyklicznym alkoholu monohydroksylowym"],["Carbon atoms in a saturated, acyclic monohydric alcohol"]],
    76:[["Liczba niezależnych centrów stereogenicznych"],["Number of independent stereocentres"]],
    50:[["Liczba masowa izotopu węgla"],["Carbon isotope mass number"]],
    38:[["Napięcie","Pojemność"],["Voltage","Capacitance"]],
    33:[["Ciepło dostarczone do układu","Praca wykonana przez układ"],["Heat added to the system","Work done by the system"]],
    31:[["Temperatura gazu doskonałego"],["Ideal gas temperature"]],
    27:[["Szybkość","Promień"],["Speed","Radius"]]
   };
   if(physicsLabels[model]){
    label.append(physicsLabels[model][lang==="pl"?0:1][panel.querySelectorAll("input").length]+" · ");
   }
   if(model===21){
    const actor=name.startsWith("v") ? (lang==="pl"?"Pociąg":"Train") : (lang==="pl"?"Obserwator":"Observer");
    label.append(actor+" · ");
   }
   label.append((model==="growth" ? growthLabels[panel.querySelectorAll("input").length] : model===8 ? shifts[panel.querySelectorAll("input").length]+" ("+name+")" : model===16 ? name+" (cm)" : name)+" = ",value,input);panel.append(label);
   input.oninput=draw;
   return {input,value};
  });
  const ns="http://www.w3.org/2000/svg",svg=document.createElementNS(ns,"svg"),output=document.createElement("output");
  svg.setAttribute("viewBox","0 0 460 205");svg.setAttribute("role","img");panel.append(svg,output);
  const reset=document.createElement("button");reset.textContent=lang==="pl"?"Przywróć przykład":"Reset example";reset.onclick=()=>{inputs.forEach(i=>i.input.value=i.input.defaultValue);draw()};panel.append(reset);
  if(model===12 || model==="wave"){
   // Captured readouts and SVG were snapshots of these controls.
   let node=heading.nextElementSibling;
   while(node && ["DIV","svg"].includes(node.tagName) && !node.querySelector("table,img,section.gallery")){
    const next=node.nextElementSibling;node.remove();node=next;
   }
  }
  if(model===8 || model===9){
   let snapshot=heading.nextElementSibling;
   while(snapshot && !/^H[1-6]$/.test(snapshot.tagName)){
    if(snapshot.querySelector("svg.lesson-plot") && snapshot.textContent.includes(model===9 ? "f(x)" : "g(x)")){
     snapshot.replaceWith(panel);break;
    }
    snapshot=snapshot.nextElementSibling;
   }
  }
  if(model===14){
   let node=heading.nextElementSibling;
   while(node && !/^H[1-6]$/.test(node.tagName)){
    if(node.tagName==="DIV" && node.querySelector("svg") && /cos|90°/i.test(node.textContent) && !node.querySelector("table")){
     node.replaceWith(panel);break;
    }
    node=node.nextElementSibling;
   }
  }
  if(!panel.isConnected)heading.after(panel);
  function draw(){
   const format=n=>Number(n.toFixed(3)).toLocaleString(lang==="pl"?"pl-PL":"en-GB");
   const [a,b,c]=inputs.map(({input,value})=>{value.value=format(+input.value);return +input.value});
   let xmin=-5,xmax=5,ymin=-6,ymax=6,fn,paths=[],dots=[],result;
   switch(model){
    case 8:{
     fn=x=>c*(x-a)**2+b;dots=[[a,b]];
     const range=c===0?"{"+format(b)+"}":c>0?"["+format(b)+", +∞)":"(−∞, "+format(b)+"]";
     result=(c===0?"g(x) = "+format(b):(lang==="pl"?"Wierzchołek":"Vertex")+" ("+format(a)+"; "+format(b)+")")+"   ·   "+(lang==="pl"?"Zbiór wartości":"Range")+" "+range;
     break;
    }
    case 9:{
     fn=x=>a*(x-b)**2+c;
     const pl=lang==="pl";
     const roots=a===0 ? [] : c===0 ? [b] : -c/a>0 ? [b-Math.sqrt(-c/a),b+Math.sqrt(-c/a)] : [];
     dots=a===0 ? [] : [[b,c],...roots.map(x=>[x,0])];
     xmin=Math.min(-6,...roots.map(x=>x-1));xmax=Math.max(6,...roots.map(x=>x+1));ymin=-8;ymax=8;
     const zeros=a===0 && c===0 ? (pl?"wszystkie liczby rzeczywiste":"all real numbers") : roots.length ? roots.map(format).join("; ") : (pl?"brak":"none");
     const range=a===0 ? "{"+format(c)+"}" : a>0 ? "["+format(c)+", +∞)" : "(−∞, "+format(c)+"]";
     title.textContent="f(x) = "+format(a)+"(x "+(b<0?"+":"−")+" "+format(Math.abs(b))+")² "+(c<0?"−":"+")+" "+format(Math.abs(c));
     result=(a===0?(pl?"Funkcja stała":"Constant function"):(pl?"Wierzchołek":"Vertex")+" ("+format(b)+"; "+format(c)+")")+"   ·   "+(pl?"Miejsca zerowe":"Zeros")+": "+zeros+"   ·   "+(pl?"Zbiór wartości":"Range")+": "+range;
     break;
    }
    case 10:fn=x=>a/(x-b);result="x ≠ "+format(b)+"   ·   f("+format(b+1)+") = "+format(a);break;
    case 11:fn=x=>a**x;dots=[[b,fn(b)]];result=format(a)+" ^ "+format(b)+" = "+format(fn(b));break;
    case 12:{xmin=0;xmax=40;ymin=0;ymax=1;let x=b;for(let i=0;i<=40;i++){dots.push([i,x]);if(i<40)x=a*x*(1-x)}paths=[dots];result="x₄₀ ≈ "+format(x);break}
    case 13:xmin=-1;ymin=-1;ymax=8.5;xmax=xmin+(ymax-ymin)*390/155;paths=[[[0,0],[a,0],[0,b],[0,0]]];result="c = "+format(Math.hypot(a,b))+"   ·   "+(lang==="pl"?"Pole":"Area")+" = "+format(a*b/2);break;
    case 14:{ymin=-1.25;ymax=1.25;xmax=ymax*390/155;xmin=-xmax;const rad=a*Math.PI/180,x=Math.cos(rad),y=Math.sin(rad);paths=[Array.from({length:181},(_,i)=>[Math.cos(i*Math.PI/90),Math.sin(i*Math.PI/90)]),[[0,0],[x,y],[x,0]]];dots=[[x,y]];result="cos θ = "+format(x)+"   ·   sin θ = "+format(y)+"   ·   tan θ = "+(a%180===90?(lang==="pl"?"nieokreślony":"undefined"):format(y/x));break}
    case 15:xmax=ymax*390/155;xmin=-xmax;paths=[[[0,0],[a,b]],[[a,0],[a,b],[0,b]]];dots=[[a,b]];result="|v| = √(x² + y²) = "+format(Math.hypot(a,b));break;
    case 17:
     xmin=0;xmax=2;ymin=0;ymax=4;fn=x=>x+1;
     dots=a===1?[]:[[a,a+1]];
     result="f("+format(a)+") = "+(a===1?(lang==="pl"?"wartość nieokreślona":"undefined"):format(a+1))+"   ·   lim (x → 1) f(x) = 2";
     break;
    case 18:{
     xmin=-2;xmax=3;ymin=-4;ymax=9;fn=x=>x*x;
     const tangent=2*a,secant=2*a+b;
     dots=b===0?[[a,fn(a)]]:[[a,fn(a)],[a+b,fn(a+b)]];
     result=(lang==="pl"?"Nachylenie siecznej":"Secant slope")+" = "+(b===0?(lang==="pl"?"nieokreślone":"undefined"):format(secant))+"   ·   f′("+format(a)+") = "+format(tangent);
     break;
    }
    case 19:{
     xmin=0;xmax=12;ymin=0;ymax=1100;
     fn=x=>x*(24-2*x)**2;dots=[[a,fn(a)]];
     result=(lang==="pl"?"Bok podstawy":"Base side")+" = "+format(24-2*a)+" cm   ·   V = "+format(fn(a))+" cm³";
     break;
    }
    case 20:{
     xmin=-.5;xmax=4.5;ymin=0;ymax=1;
     const coefficients=[1,4,6,4,1];
     const probability=k=>coefficients[k]*a**k*(1-a)**(4-k);
     paths=coefficients.map((_,k)=>[[k,0],[k,probability(k)]]);
     dots=[[b,probability(b)]];
     result="P(X = "+b+") = "+format(100*probability(b))+"%";
     break;
    }
    case 21:{
     xmin=0;xmax=5;ymin=-150;ymax=150;
     fn=t=>(a-b)*t;dots=[[5,fn(5)]];
     const pl=lang==="pl";
     result=(pl?"Prędkość względem obserwatora":"Velocity relative to observer")+" = "+format(a-b)+" m/s   ·   x′(5 s) = "+format(fn(5))+" m";
     break;
    }
    case 22:{
     xmin=0;xmax=5;ymin=-75;ymax=75;
     fn=t=>b*t+a*t*t/2;dots=[[5,fn(5)]];
     result="x(5 s) = "+format(fn(5))+" m   ·   v(5 s) = "+format(b+5*a)+" m/s";
     break;
    }
    case 23:{
     xmin=-10;xmax=10;ymin=-10;ymax=10;
     fn=force=>force/b;dots=[[a,fn(a)]];
     result="F = "+format(a)+" N   ·   a = "+format(fn(a))+" m/s²";
     break;
    }
    case 24:
     xmin=0;xmax=50;ymin=0;ymax=50;fn=normal=>a*normal;dots=[[b,fn(b)]];
     result="Fₖ = "+format(fn(b))+" N";
     break;
    case 25:
     xmin=-5;xmax=5;ymin=-25;ymax=25;fn=v=>a*v;dots=[[b,fn(b)]];
     result="p = "+format(fn(b))+" kg·m/s";
     break;
    case 26:
     xmin=0;xmax=180;ymin=-20;ymax=20;fn=angle=>2*b*Math.cos(angle*Math.PI/180);dots=[[a,fn(a)]];
     result="d = 2 m   ·   W = "+format(fn(a))+" J";
     break;
    case 27:
     xmin=0;xmax=8;ymin=0;ymax=64;fn=v=>v*v/b;dots=[[a,fn(a)]];
     result="a = "+format(fn(a))+" m/s²";
     break;
    case 28:
     xmin=0;xmax=180;ymin=0;ymax=20;fn=angle=>10*b*Math.sin(angle*Math.PI/180);dots=[[a,fn(a)]];
     result="F = 10 N   ·   τ = "+format(fn(a))+" N·m";
     break;
    case 29:
     xmin=0;xmax=5;ymin=0;ymax=1;fn=r=>r>=1?1/(r*r):NaN;dots=[[a,fn(a)]];
     result="F(r) = "+format(100*fn(a))+"% F(r₀)";
     break;
    case 30:
     xmin=0;xmax=10;ymin=0;ymax=130;fn=h=>b*9.81*h/1000;dots=[[a,fn(a)]];
     result="g = 9.81 m/s²   ·   Δp = "+format(fn(a))+" kPa";
     break;
    case 31:
     xmin=0;xmax=600;ymin=0;ymax=13;fn=t=>1.5*.01380649*t;dots=[[a,fn(a)]];
     result="⟨Eₖ⟩ ≈ "+format(fn(a))+" × 10⁻²¹ J";
     break;
    case 32:
     xmin=0;xmax=50;ymin=0;ymax=850;fn=volume=>volume>=5?8.314462618*b/volume:NaN;dots=[[a,fn(a)]];
     result="n = 1 mol   ·   p ≈ "+format(fn(a))+" kPa";
     break;
    case 33:
     xmin=-500;xmax=500;ymin=-1000;ymax=1000;fn=heat=>heat-b;dots=[[a,fn(a)]];
     result="ΔU = "+format(fn(a))+" J";
     break;
    case 34:
     xmin=0;xmax=2;ymin=-5;ymax=5;fn=t=>a*Math.cos(2*Math.PI*b*t);
     result="A = "+format(a)+" cm   ·   T = "+format(1/b)+" s";
     break;
    case 35:{
     const phase=a*Math.PI/180;
     xmin=0;xmax=2;ymin=-2;ymax=2;fn=t=>Math.sin(2*Math.PI*t)+Math.sin(2*Math.PI*t+phase);
     result=(lang==="pl"?"Amplituda wypadkowa":"Resultant amplitude")+" = "+format(2*Math.cos(phase/2))+" cm";
     break;
    }
    case 36:
     xmin=0;xmax=1000;ymin=0;ymax=3.6;fn=f=>f>=100?b/f:NaN;dots=[[a,fn(a)]];
     result="λ = "+format(fn(a))+" m";
     break;
    case 37:
     xmin=0;xmax=2;ymin=-72;ymax=72;fn=r=>r>=.5?8.98755*a/(r*r):NaN;dots=[[b,fn(b)]];
     result="q₁ = +1 μC   ·   Fᵣ = "+format(fn(b))+" mN";
     if(a!==0)result+="   ·   "+(a>0 ? (lang==="pl"?"odpychanie":"repulsion") : (lang==="pl"?"przyciąganie":"attraction"));
     break;
    case 38:
     xmin=0;xmax=20;ymin=0;ymax=2;fn=u=>.0005*b*u*u;dots=[[a,fn(a)]];
     result="E = "+format(fn(a))+" mJ";
     break;
    case 39:
     xmin=0;xmax=12;ymin=0;ymax=6;fn=u=>u/b;dots=[[a,fn(a)]];
     result="I = "+format(fn(a))+" A";
     break;
    case 40:
     xmin=0;xmax=180;ymin=0;ymax=20;fn=angle=>10*b*Math.sin(angle*Math.PI/180);dots=[[a,fn(a)]];
     result="|q| = 1 μC   ·   v = 10 m/s   ·   F = "+format(fn(a))+" μN";
     break;
    case 41:
     xmin=-10;xmax=10;ymin=-10;ymax=10;fn=flux=>-.1*flux/b;dots=[[a,fn(a)]];
     result="N = 100   ·   ε = "+format(fn(a))+" V";
     break;
    case 42:
     xmin=0;xmax=800;ymin=0;ymax=1000;fn=f=>f>=300?299792.458/f:NaN;dots=[[a,fn(a)]];
     result="λ ≈ "+format(fn(a))+" nm";
     break;
    case 43:
     xmin=0;xmax=85;ymin=0;ymax=90;fn=angle=>Math.asin(Math.sin(angle*Math.PI/180)/b)*180/Math.PI;dots=[[a,fn(a)]];
     result="n₁ = 1   ·   θ₂ ≈ "+format(fn(a))+"°";
     break;
    case 44:
     xmin=0;xmax=700;ymin=0;ymax=7;fn=nm=>nm >= 400 ? 0.001 * nm / b : NaN;dots=[[a,fn(a)]];
     result="L = 1 m   ·   Δy ≈ "+format(fn(a))+" mm";
     break;
    case 45:
     xmin=0;xmax=800;ymin=0;ymax=7;
     fn=nm=>nm>=200 ? 1239.841984/nm : NaN;
     dots=[[a,fn(a)]];
     paths.push([[200,b],[800,b]]);
     result="E ≈ "+format(fn(a))+" eV   ·   W = "+format(b)+" eV   ·   ";
     result+=fn(a)>=b ? "Kₘₐₓ ≈ "+format(fn(a)-b)+" eV   ·   Uₛ ≈ "+format(fn(a)-b)+" V" : (lang==="pl"?"Brak fotoemisji":"No photoemission");
     break;
    case 46:
     xmin=0;xmax=10;ymin=0;ymax=.8;
     fn=speed=>speed>=1 ? .7273895/speed : NaN;
     dots=[[a,fn(a)]];result="λ ≈ "+format(fn(a))+" nm";break;
    case 47:
     xmin=0;xmax=24;ymin=0;ymax=100;
     fn=t=>100*2**(-t/b);
     dots=[[a,fn(a)]];result="N/N₀ = "+format(fn(a))+"%";break;
    case 48:
     xmin=0;xmax=.99;ymin=0;ymax=8;
     fn=beta=>1/Math.sqrt(1-beta*beta);
     dots=[[a,fn(a)]];result="γ ≈ "+format(fn(a));break;
    case 49:
     xmin=0;xmax=100;ymin=0;ymax=100;
     fn=mass=>100*mass/(mass+b);
     dots=[[a,fn(a)]];result="w₁ = "+format(fn(a))+"%";break;
    case 50:
     xmin=11;xmax=15;ymin=0;ymax=9;
     dots=[[a,a-6]];result="C-"+a+"   ·   Z = 6   ·   N = "+(a-6);break;
    case 51:
     xmin=0;xmax=8;ymin=0;ymax=100;dots=[[a,2*a*a]];
     result=lang==="pl" ? "Maksymalna liczba elektronów" : "Maximum number of electrons";
     result+=" = "+2*a*a;break;
    case 52:{
     const element=["Na","Mg","Al","Si","P","S","Cl","Ar"][a-11];
     xmin=10;xmax=19;ymin=0;ymax=9;dots=[[a,a-10]];
     result=element+" · "+(lang==="pl"?"Elektrony na powłokach":"Electrons per shell")+" = 2, 8, "+(a-10);break;
    }
    case 53:
     xmin=0;xmax=4;ymin=0;ymax=4;fn=chi=>Math.abs(chi-b);dots=[[a,fn(a)]];
     result="Δχ = "+format(fn(a));break;
    case 54:{
     const molecules=["CH₄","NH₃","H₂O"], angles=[109.47,107,104.5];
     const geometries=lang==="pl"?["tetraedryczna","piramidalna","kątowa"]:["tetrahedral","trigonal pyramidal","bent"];
     xmin=-.2;xmax=2.2;ymin=100;ymax=111;dots=[[a,angles[a]]];
     result=molecules[a]+" · "+geometries[a]+" · θ ≈ "+format(angles[a])+"°";break;
    }
    case 55:
     xmin=0;xmax=4;ymin=0;ymax=165;fn=n=>40.65*n;dots=[[a,fn(a)]];
     result="ΔHᵥₐₚ ≈ 40.65 kJ/mol · Q ≈ "+format(fn(a))+" kJ";break;
    case 56:
     xmin=0;xmax=100;ymin=0;ymax=100/b;fn=mass=>mass/b;dots=[[a,fn(a)]];
     result="n = "+format(fn(a))+" mol";break;
    case 57:
     xmin=0;xmax=10;ymin=0;ymax=10;fn=h=>Math.min(h,2*b);dots=[[a,fn(a)]];
     result="n(H₂O) = "+format(fn(a))+" mol · "+(lang==="pl"?"Pozostaje":"Remaining")+": H₂ = "+format(a-fn(a))+" mol, O₂ = "+format(b-fn(a)/2)+" mol";break;
    case 58:
     xmin=0;xmax=2;ymin=0;ymax=2/b;fn=n=>n/b;dots=[[a,fn(a)]];
     result="c = "+format(fn(a))+" mol/dm³";break;
    case 59:
     xmin=0;xmax=100;ymin=0;ymax=b;fn=percent=>percent*b/100;dots=[[a,fn(a)]];
     result="[A⁻] = "+format(fn(a))+" mol/dm³ · [HA] = "+format(b-fn(a))+" mol/dm³";break;
    case 60:
     xmin=0;xmax=100;ymin=0;ymax=4.3;fn=dilution=>dilution>=1?-Math.log10(.01/dilution):NaN;dots=[[a,fn(a)]];
     result="c₀ = "+format(.01)+" mol/dm³ · pH ≈ "+format(fn(a));break;
    case 61:
     xmin=0;xmax=10;ymin=3.5;ymax=6;fn=ratio=>ratio>=.1?4.76+Math.log10(ratio):NaN;dots=[[a,fn(a)]];
     result="pKₐ = "+format(4.76)+" · pH ≈ "+format(fn(a));break;
    case 62:
     xmin=0;xmax=2;ymin=Math.min(0,a,a+b)-10;ymax=Math.max(0,a,a+b)+10;
     paths=[[[0,0],[1,a],[2,a+b]]];dots=[[0,0],[1,a],[2,a+b]];
     result="ΔH(A → C) = "+format(a+b)+" kJ/mol";break;
    case 63:
     xmin=0;xmax=60;ymin=0;ymax=1;fn=t=>Math.exp(-b*t);dots=[[a,fn(a)]];
     result="[A]₀ = 1 mol/dm³ · [A] ≈ "+format(fn(a))+" mol/dm³";break;
    case 64:{
     xmin=0;xmax=100;ymin=0;ymax=Math.max(6,a/(100-a)+1);
     fn=percent=>percent<100?percent/(100-percent):NaN;dots=[[a,fn(a)]];paths=[[[0,b],[100,b]]];
     const direction=Math.abs(fn(a)-b)<1e-9 ? (lang==="pl"?"równowaga":"at equilibrium") : (fn(a)<b?"A → B":"B → A");
     result="Q = "+format(fn(a))+" · K = "+format(b)+" · "+direction;break;
    }
    case 65:
     xmin=0;xmax=10;ymin=0;ymax=20;fn=oxide=>2*oxide;dots=[[a,fn(a)]];
     result=(lang==="pl"?"Do całkowitego zobojętnienia":"For complete neutralization")+" · n(H⁺) = "+format(fn(a))+" mmol";break;
    case 66:{
     // Micromolar concentrations give Q in units of 10⁻¹².
     const ksp=180, q=a*b;
     xmin=0;xmax=30;ymin=0;ymax=Math.max(ksp,30*b)*1.05;fn=silver=>silver*b;
     paths=[[[0,ksp],[30,ksp]]];dots=[[a,q]];
     const state=q>ksp?(lang==="pl"?"powstaje osad":"precipitation favoured"):q===ksp?(lang==="pl"?"roztwór nasycony":"saturated"):(lang==="pl"?"roztwór nienasycony":"unsaturated");
     result="Q = "+format(q)+" × 10⁻¹² · Kₛₚ ≈ 180 × 10⁻¹² (25 °C) · "+state;break;
    }
    case 67:{
     const ions=["Na⁺","Mg²⁺","Al³⁺","S²⁻","Cl⁻"],protons=[11,12,13,16,17],charge=[1,2,3,-2,-1];
     const electrons=protons[a]-charge[a];
     const symbol=["Na","Mg","Al","S","Cl"][a];
     inputs[0].value.value=symbol;
     inputs[0].input.setAttribute("aria-valuetext",symbol);
     xmin=10;xmax=18;ymin=0;ymax=20;dots=[[protons[a],electrons]];
     result=ions[a]+" · Z = "+protons[a]+" · e⁻ = "+electrons+" · "+(charge[a]>0?(lang==="pl"?"oddane":"lost"):(lang==="pl"?"przyjęte":"gained"))+": "+Math.abs(charge[a])+" e⁻";break;
    }
    case 68:
     xmin=0;xmax=4;ymin=0;ymax=12;fn=al=>3*al;dots=[[a,fn(a)]];
     result="n(e⁻) = "+format(fn(a))+" mol · n(Cu²⁺) = "+format(fn(a)/2)+" mol";break;
    case 69:
     xmin=0;xmax=1;ymin=-1.8;ymax=.9;dots=[[0,b],[1,a]];paths=[dots];
     result="E° = "+format(a)+" V − ("+format(b)+" V) = "+format(a-b)+" V";break;
    case 70:
     xmin=0;xmax=5;ymin=0;fn=current=>63.546*current*b*60/(2*96485);ymax=fn(5)*1.1;dots=[[a,fn(a)]];
     result="η = 100% · m(Cu) ≈ "+format(fn(a))+" g";break;
    case 71:
     xmin=0;xmax=50;ymin=0;fn=volume=>.1*volume/b;ymax=fn(50)*1.1;dots=[[a,fn(a)]];
     result="c(NaOH) = "+format(.1)+" mol/dm³ · c(HCl) = "+format(fn(a))+" mol/dm³";break;
    case 72:{
     const names=lang==="pl"?["metan","etan","propan","butan","pentan","heksan","heptan","oktan","nonan","dekan"]:["methane","ethane","propane","butane","pentane","hexane","heptane","octane","nonane","decane"];
     xmin=0;xmax=11;ymin=0;ymax=24;dots=[[a,2*a+2]];
     result=names[a-1]+" · C"+(a===1?"":a)+"H"+(2*a+2);break;
    }
    case 73:
     xmin=2;xmax=11;ymin=0;ymax=24;dots=[[a,2*a+2],[a,2*a]];
     result=(lang==="pl"?"Alkan":"Alkane")+" · C"+a+"H"+(2*a+2)+"   |   "+(lang==="pl"?"Cykloalkan":"Cycloalkane")+" · C"+a+"H"+(2*a);break;
    case 74:
     xmin=1;xmax=11;ymin=0;ymax=22;dots=[[a,2*a],[a,2*a-2]];
     result=(lang==="pl"?"Alken":"Alkene")+" · C"+a+"H"+(2*a)+"   |   "+(lang==="pl"?"Alkin":"Alkyne")+" · C"+a+"H"+(2*a-2);break;
    case 75:
     xmin=-.5;xmax=4.5;ymin=0;ymax=20;dots=[[a,4*a+2]];
     result=(lang==="pl"?"Płaski, cykliczny układ w pełni sprzężony":"Planar, cyclic, fully conjugated system")+" · Nπ = "+(4*a+2);break;
    case 77:
     xmin=0;xmax=5;ymin=0;ymax=26;fn=x=>x*b;dots=[[a,a*b]];
     result="v / v₀ = "+format(a*b);break;
    case 78:
    case 79:{
     const hydrogen=2*a+(model===78?1:2);
     xmin=0;xmax=9;ymin=0;ymax=20;dots=[[a,hydrogen]];
     result="C"+(a===1?"":a)+"H"+hydrogen+(model===78?"Cl":"O");break;
    }
    case 76:
     xmin=0;xmax=6;ymin=0;ymax=35;dots=[[a,2**a]];
     result=(lang==="pl"?"Maksymalna liczba stereoizomerów":"Maximum number of stereoisomers")+" = "+2**a;break;
    case "growth":{
     const factor=(1+b/100)**c,final=a*factor;
     xmin=0;xmax=Math.max(c,1);ymin=0;ymax=Math.max(a,final)*1.1;
     paths=[Array.from({length:c+1},(_,n)=>[n,a*(1+b/100)**n])];dots=[[c,final]];
     result=(lang==="pl"?"Wynik":"Final value")+" ≈ "+format(final)+"   ·   "+(lang==="pl"?"Mnożnik":"Factor")+" ≈ "+format(factor);
     break;
    }
    case "wave":xmin=0;xmax=2;ymin=-3.5;ymax=3.5;fn=t=>a*Math.sin(2*Math.PI*b*t);result="A = "+format(a)+"   ·   T = "+format(1/b)+" s   ·   ω ≈ "+format(2*Math.PI*b)+" rad/s";break;
   }
   if(!(model>=59 && model<=79) && dots.length===1 && fn){ymin=Math.min(ymin,dots[0][1]-1);ymax=Math.max(ymax,dots[0][1]+1)}
   const X=x=>42+390*(x-xmin)/(xmax-xmin),Y=y=>178-155*(y-ymin)/(ymax-ymin);
   svg.replaceChildren();
   function node(tag,attrs,text){const n=document.createElementNS(ns,tag);for(const [key,val] of Object.entries(attrs))n.setAttribute(key,val);if(text!==undefined)n.textContent=text;svg.append(n)}
   function path(points,color,width){node("polyline",{points:points.map(([x,y])=>X(x)+","+Y(y)).join(" "),fill:"none",stroke:color,"stroke-width":width})}
   if(model===54){
    const centre=["C","N","O"][a];
    // Two-dimensional projections of tetrahedral electron domains.
    const bonds=[[[230,32],[144,135],[244,162],[305,133]],
     [[142,130],[236,158],[309,130]],[[161,147],[299,147]]][a];
    for(const [x,y] of bonds){
     node("line",{x1:230,y1:87,x2:x,y2:y,stroke:"currentColor","stroke-width":3});
     node("circle",{cx:x,cy:y,r:14,fill:"#5287be"});
     node("text",{x,y:y+5,fill:"white","text-anchor":"middle"},"H");
    }
    node("circle",{cx:230,cy:87,r:20,fill:"#357e76"});
    node("text",{x:230,y:93,fill:"white","font-size":17,"text-anchor":"middle"},centre);
    for(let pair=0;pair<a;pair++){
     const cx=a===1?230:207+46*pair;
     for(const dx of [-4,4])node("circle",{cx:cx+dx,cy:55,r:3,fill:"currentColor"});
    }
    output.value=result;svg.setAttribute("aria-label",result);return;
   }
   if(model===16){
    const radius=17*a, depth=radius*.24, bottom=172, top=bottom-16*b, cx=225;
    const pl=lang==="pl";
    for(const y of [bottom,top])node("ellipse",{cx,cy:y,rx:radius,ry:depth,fill:"none",stroke:"#5287be","stroke-width":2.5});
    for(const x of [cx-radius,cx+radius])node("line",{x1:x,x2:x,y1:top,y2:bottom,stroke:"#5287be","stroke-width":2.5});
    node("line",{x1:cx,x2:cx+radius,y1:top,y2:top,stroke:"currentColor"});
    node("text",{x:cx+radius/2,y:top-4,fill:"currentColor"},"r");
    node("text",{x:cx+radius+6,y:(top+bottom)/2,fill:"currentColor"},"h");
    output.value=(pl?"Objętość":"Volume")+" ≈ "+format(Math.PI*a*a*b)+" cm³   ·   "+(pl?"Pole całkowite":"Total surface area")+" ≈ "+format(2*Math.PI*a*(a+b))+" cm²";
    svg.setAttribute("aria-label",(pl?"Walec":"Cylinder")+", r = "+format(a)+" cm, h = "+format(b)+" cm. "+output.value);
    return;
   }
   path([[xmin,0],[xmax,0]],"currentColor",1);path([[0,ymin],[0,ymax]],"currentColor",1);
   for(const [x,y,v] of [[X(xmin),198,xmin],[X(xmax),198,xmax],[20,Y(ymax),ymax],[20,Y(ymin),ymin]])if(model!==20 || y!==198)node("text",{x,y,fill:"currentColor","font-size":11,"text-anchor":"middle"},format(v));
   const axes={22:["t (s)","x (m)"],23:["F (N)","a (m/s²)"],24:["N (N)","Fₖ (N)"],25:["v (m/s)","p (kg·m/s)"],26:["θ (°)","W (J)"],27:["v (m/s)","a (m/s²)"],28:["θ (°)","τ (N·m)"],29:["r / r₀","F / F₀"],30:["h (m)","Δp (kPa)"],31:["T (K)","⟨Eₖ⟩ (10⁻²¹ J)"],32:["V (L)","p (kPa)"],33:["Q (J)","ΔU (J)"],34:["t (s)","x (cm)"],35:["t (s)","y (cm)"],36:["f (Hz)","λ (m)"],37:["r (m)","Fᵣ (mN)"],38:["U (V)","E (mJ)"],39:["U (V)","I (A)"],40:["θ (°)","F (μN)"],41:["ΔΦ (mWb)","ε (V)"],42:["f (THz)","λ (nm)"],43:["θ₁ (°)","θ₂ (°)"],44:["λ (nm)","Δy (mm)"],45:["λ (nm)","E (eV)"],46:["v (10⁶ m/s)","λ (nm)"],47:["t (h)","N/N₀ (%)"],48:["β","γ"],49:["m₁ (g)","w₁ (%)"],50:["A","N"],51:["n","Nₘₐₓ"],52:["Z","e⁻ (n = 3)"],53:["χ₁","Δχ"],54:["E","θ (°)"],55:["n (mol)","Q (kJ)"],56:["m (g)","n (mol)"],57:["n(H₂) (mol)","n(H₂O) (mol)"],58:["n (mol)","c (mol/dm³)"],59:["α (%)","[A⁻] (mol/dm³)"],60:["D","pH"],61:["r","pH"],62:["A → B → C","H − H(A) (kJ/mol)"],63:["t (s)","[A] (mol/dm³)"],64:["B (%)","Q, K"],65:["n(MgO) (mmol)","n(H⁺) (mmol)"],66:["[Ag⁺] (µmol/dm³)","Q / 10⁻¹²"],67:["Z","e⁻"],68:["n(Al) (mol)","n(e⁻) (mol)"],69:["(−) → (+)","E° (V)"],70:["I (A)","m(Cu) (g)"],71:["V(NaOH) (cm³)","c(HCl) (mol/dm³)"],72:["n(C)","#H"],73:["n(C)","#H"],74:["n(C)","#H"],75:["k","Nπ"],76:["n","Nₘₐₓ"],77:["[Nu] / [Nu]₀","v / v₀"],78:["n(C)","#H"],79:["n(C)","#H"]};
   if(axes[model]){
    node("text",{x:230,y:198,fill:"currentColor","font-size":12,"text-anchor":"middle"},axes[model][0]);
    node("text",{x:42,y:15,fill:"currentColor","font-size":12},axes[model][1]);
   }
   if(model===20){
    for(let k=0;k<=4;k++)node("text",{x:X(k),y:196,fill:"currentColor","font-size":12,"text-anchor":"middle"},String(k));
   }
   if(model===8){
    const reference=Array.from({length:201},(_,i)=>xmin+(xmax-xmin)*i/200).filter(x=>x*x<=ymax);
    node("polyline",{points:reference.map(x=>X(x)+","+Y(x*x)).join(" "),fill:"none",stroke:"currentColor","stroke-dasharray":"4 4",opacity:".5"});
   }
   if(model===18){
    for(const [slope,color] of [[2*a,"#b97837"],...(b===0?[]:[[2*a+b,"#469e88"]])]){
     const points=[xmin,xmax].map(x=>[x,a*a+slope*(x-a)]);
     for(const point of points){
      if(point[1]<ymin || point[1]>ymax){
       point[1]=Math.max(ymin,Math.min(ymax,point[1]));
       point[0]=a+(point[1]-a*a)/slope;
      }
     }
     path(points,color,2);
    }
   }
   if(fn){let segment=[];for(let i=0;i<=400;i++){const x=xmin+(xmax-xmin)*i/400,y=fn(x);if(y>=ymin && y<=ymax){segment.push([x,y])}else if(segment.length){paths.push(segment);segment=[]}}if(segment.length)paths.push(segment)}
   paths.forEach(p=>path(p,"#5287be",2.5));dots.forEach(([x,y])=>node("circle",{cx:X(x),cy:Y(y),r:3,fill:"#ba853e"}));
   if(model===17)node("circle",{cx:X(1),cy:Y(2),r:5,fill:"var(--paper)",stroke:"#5287be","stroke-width":2});
   if(model===8)title.textContent="g(x) = "+format(c)+"(x "+(a<0?"+":"−")+" "+format(Math.abs(a))+")² "+(b<0?"−":"+")+" "+format(Math.abs(b));
   output.value=result;svg.setAttribute("aria-label",config[0]+", "+result);
  }
  draw();
 }
 for(const lang of ["en","pl"]){
  const local=headings.filter(h=>h.closest("."+lang));
  const photoLab=lesson===45 && [...root.querySelectorAll("h1")].find(h=>h.textContent.includes("Part VII — Interactive photoelectric laboratory"));
  const first=photoLab || local.find(h=>topics[lesson].test(h.textContent))||local[0];
  if(first)insert(lesson,first,lang);
 }
 if(lesson===11){
  const snapshot=root.querySelector('svg[viewBox="0 0 340 185"]')?.parentElement;
  if(snapshot?.querySelector("h3") && snapshot.textContent.includes("619.17")){
   const anchor=document.createElement("div");
   snapshot.replaceWith(anchor);
   for(const lang of ["pl","en"]){
    const heading=document.createElement("h3");heading.className=lang;
    heading.textContent=lang==="pl"?"Wzrost i zanik wykładniczy":"Exponential growth and decay";
    anchor.append(heading);insert("growth",heading,lang);
   }
  }
 }
 if(lesson===14){
  for(const lang of ["pl","en"]){
   const local=headings.filter(h=>h.closest("."+lang));
   const heading=local.find(h=>topics.wave.test(h.textContent)) || local.find(h=>/drgania harmoniczne|harmonic motion/i.test(h.textContent));
   if(heading)insert("wave",heading,lang);
  }
 }
})();
