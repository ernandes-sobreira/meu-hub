const GAMES_BASE = "https://ernandes-sobreira.github.io/jogos-ambientais/";
const PHOTO_BASE = "https://ernandes-sobreira.github.io/meu-mundo/palestras/";
const STORAGE = "ernandes.meu-hub.portfolio.v1";
const STAGES = {
  uso: "Disponível para uso",
  melhoria: "Em aperfeiçoamento",
  experiencia: "Experiência documentada",
  organizar: "Em organização"
};
const MODES = { digital: "Digital", agenda: "Com minha participação", institucional: "Institucional", pessoal: "Pessoal" };
const FOCUS = { agora: "Investir agora", depois: "Retomar depois", manter: "Manter no portfólio" };
const LAUNCH = { preparando: "Em preparação", pronto: "Pronto para lançar", lancado: "Já lancei" };
const PRICE_AREAS = new Set(["jogos","bncc","estatistica-no-mundo-real","estatistica-viva","mona"]);
const view = document.getElementById("view");
const notice = document.getElementById("notice");
let catalog;
let areasById;
let gameRequest;
let noticeTimer;
let areaFilters = { query: "", mode: "", stage: "" };
let storageProblem = false;

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined && text !== null) node.textContent = text;
  return node;
}
function append(parent, ...children) { parent.append(...children); return parent; }
function link(label, url, className) {
  const a = el("a", className, label);
  a.href = url;
  return a;
}
function button(label, handler, primary = false) {
  const b = el("button", primary ? "btn primary" : "btn", label);
  b.type = "button"; b.addEventListener("click", handler);
  return b;
}
function field(label, control) { return append(el("label","field"), el("span",null,label), control); }
function select(options, value = "") {
  const control = el("select");
  for (const [key, label] of Object.entries(options)) control.add(new Option(label, key));
  control.value = value;
  return control;
}
function searchBox(placeholder, value = "") {
  const input = el("input"); input.type = "search"; input.placeholder = placeholder; input.value = value;
  return input;
}
function normalize(text) {
  return String(text || "").normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().trim();
}
function toast(message) {
  clearTimeout(noticeTimer); notice.textContent = message;
  noticeTimer = setTimeout(() => { notice.textContent = ""; }, 4200);
}
function statusTag(stage) {
  const badge = el("span","stage",STAGES[stage]); badge.dataset.stage = stage; return badge;
}
function tone(node, area) {
  node.dataset.tone = catalog.groups.find(g => g.id === area.group).color; return node;
}
function heading(title, className = "subhead") { return el("h2",className,title); }
function arrow(external = false) {
  const i = el("span","arrow",external ? "↗" : "→"); i.setAttribute("aria-hidden","true"); return i;
}
function isObject(x) { return x !== null && typeof x === "object" && !Array.isArray(x); }
function priceValue(value) {
  if (typeof value !== "number" && typeof value !== "string") return null;
  const text = String(value).trim().replace(",",".");
  if (!/^\d{1,7}(\.\d{1,2})?$/.test(text)) return null;
  return Number(text);
}
function cleanEntry(entry) {
  if (!isObject(entry)) return {};
  const out = {};
  if (Object.hasOwn(FOCUS, entry.focus)) out.focus = entry.focus;
  if (Object.hasOwn(LAUNCH, entry.launch)) out.launch = entry.launch;
  if (typeof entry.note === "string" && entry.note.trim()) out.note = entry.note.trim().slice(0,1800);
  const price = priceValue(entry.price);
  if (price !== null) out.price = price;
  return out;
}
function cleanPlan(entries) {
  const out = {};
  if (!isObject(entries)) return out;
  for (const [id, entry] of Object.entries(entries)) {
    if (!areasById.has(id)) continue;
    const safe = cleanEntry(entry);
    if (!PRICE_AREAS.has(id)) delete safe.price;
    if (areasById.get(id).mode === "pessoal") delete safe.launch;
    if (Object.keys(safe).length) out[id] = safe;
  }
  return out;
}
function readPlan() {
  try {
    const raw = localStorage.getItem(STORAGE);
    storageProblem = false;
    return raw ? cleanPlan(JSON.parse(raw)) : {};
  } catch {
    storageProblem = true;
    return {};
  }
}
function writePlan(plan) {
  if (storageProblem) { toast("O armazenamento deste navegador está indisponível."); return false; }
  try {
    localStorage.setItem(STORAGE,JSON.stringify(cleanPlan(plan)));
    updateNav(); return true;
  } catch {
    toast("Não foi possível salvar neste navegador. Confira o espaço e as permissões.");
    return false;
  }
}
function updateNav() {
  const plan = readPlan();
  const now = Object.values(plan).filter(v => v.focus === "agora").length;
  document.getElementById("nav-focus").textContent = now ? "Meu foco ("+now+")" : "Meu foco";
  const showingFocus = location.hash === "#foco";
  for (const [id,active] of [["nav-focus",showingFocus],["nav-areas",!showingFocus]]) {
    const nav = document.getElementById(id);
    if (active) nav.setAttribute("aria-current","page"); else nav.removeAttribute("aria-current");
  }
}
function areaCard(area, plan) {
  const item = tone(link(null, "#area/"+area.id, "area"), area);
  append(item, append(el("span","area-name"), el("span",null,area.title), arrow()), el("span","area-desc",area.subtitle), statusTag(area.stage));
  if (plan[area.id]?.focus === "agora") item.append(el("span","focus-flag","Meu foco atual"));
  return item;
}
function overview() {
  document.title = "Meu portfólio | Meu Mundo de Ernandes Sobreira";
  const hero = el("section","hero");
  const copy = append(el("div","hero-copy"), el("p","eyeline","Ernandes Sobreira · Professor da UNEMAT"), el("h1",null,"Meu portfólio"),
    el("p",null,"Ensino estatística, investigo a água e o carbono no Pantanal e desenvolvo jogos e ferramentas digitais. Aqui reúno o que sei fazer e escolho onde investir meu tempo."));
  const photo = el("img"); photo.src = PHOTO_BASE+"fotos/mini/camara-na-margem.jpg"; photo.alt = "Pesquisador com uma câmara flutuante à margem da água no Pantanal."; photo.width = 650; photo.height = 488;
  const caption = append(el("figcaption"), link("Foto do acervo de campo",PHOTO_BASE+"#foto-camara-na-margem"));
  append(hero,copy,append(el("figure"),photo,caption));
  const box = el("section");
  const count = el("span","count"); count.setAttribute("role","status");
  const search = searchBox("Área, projeto ou competência",areaFilters.query);
  const mode = select({"":"Todas as formas",...MODES},areaFilters.mode);
  const stage = select({"":"Todos os estágios",...STAGES},areaFilters.stage);
  const controls = append(el("div","filters"),field("Buscar no portfólio",search),field("Forma de atuação",mode),field("Estágio atual",stage));
  const listing = el("div");
  append(box,append(el("div","toolbar"),heading("Áreas de atuação","section-title"),count),controls,listing);
  const plan = readPlan();
  function filter() {
    areaFilters = {query:search.value,mode:mode.value,stage:stage.value};
    const words = normalize(search.value).split(/\s+/).filter(Boolean);
    const results = catalog.areas.filter(a => {
      const hay = normalize([a.title,a.subtitle,a.skill,a.delivery,...a.resources.map(r=>r.title)].join(" "));
      return words.every(w => hay.includes(w)) && (!mode.value || a.mode===mode.value) && (!stage.value || a.stage===stage.value);
    });
    count.textContent = results.length+(results.length===1?" área":" áreas");
    listing.replaceChildren();
    for (const group of catalog.groups) {
      const entries = results.filter(a=>a.group===group.id);
      if (!entries.length) continue;
      const section = el("section","group"); section.dataset.tone=group.color;
      const grid = el("div","area-grid");
      for (const area of entries) grid.append(areaCard(area,plan));
      listing.append(append(section,el("h3","group-heading",group.title),grid));
    }
    if (!results.length) {
      listing.append(el("p","empty","Nenhuma área corresponde a esses filtros."),button("Limpar filtros",()=>{
        search.value=""; mode.value=""; stage.value=""; filter(); search.focus();
      }));
    }
  }
  search.addEventListener("input",filter); mode.addEventListener("change",filter); stage.addEventListener("change",filter);
  filter(); view.replaceChildren(hero,box);
}
function resourceCard(resource) {
  const a = link(null,resource.url,"resource");
  append(a,append(el("span","resource-title"),el("span",null,resource.title),arrow(true)),el("span","resource-desc",resource.description));
  if (resource.access) a.append(el("small","access",resource.access));
  return a;
}
function planner(area) {
  const entry = readPlan()[area.id] || {};
  const form = tone(el("form","planner"),area);
  const focus = select({"":"Ainda não decidi",...FOCUS},entry.focus);
  const launch = select({"":"Sem lançamento definido",...LAUNCH},entry.launch);
  const note = el("textarea"); note.value=entry.note || ""; note.maxLength=1800; note.placeholder="O que quero fazer quando tiver tempo?";
  const price = el("input"); price.type="text"; price.inputMode="decimal"; price.maxLength=10; price.placeholder="Opcional";
  if (entry.price !== undefined) price.value=String(entry.price).replace(".",",");
  price.addEventListener("input",()=>price.setCustomValidity(""));
  append(form,heading("Meu planejamento"),el("p","meta","Essas escolhas ficam neste navegador."),field("Minha prioridade",focus));
  if (area.mode!=="pessoal") form.append(field("Etapa de lançamento",launch));
  if (PRICE_AREAS.has(area.id)) form.append(field(area.id==="jogos"?"Preço planejado por jogo (R$)":"Preço planejado do acesso (R$)",price));
  form.append(field("Meu próximo passo",note));
  const save = el("button","btn primary","Salvar planejamento"); save.type="submit";
  const actions = append(el("div","actions"),save,link("Ver meu foco","#foco","btn"));
  form.append(actions);
  const feedback = el("small","meta"); feedback.setAttribute("role","status"); form.append(feedback);
  form.addEventListener("submit",event=>{
    event.preventDefault();
    if (PRICE_AREAS.has(area.id) && price.value.trim() && priceValue(price.value)===null) {
      price.setCustomValidity("Informe um valor em reais com até duas casas decimais."); price.reportValidity(); return;
    }
    const plan=readPlan();
    plan[area.id]={focus:focus.value,launch:launch.value,note:note.value,price:price.value};
    if (writePlan(plan)) feedback.textContent="Planejamento salvo neste navegador.";
  });
  return form;
}
function details(area) {
  document.title=area.title+" | Meu portfólio";
  const top=tone(el("section","detail-head"),area);
  const group=catalog.groups.find(g=>g.id===area.group);
  append(top,el("p","eyeline",group.title),el("h1",null,area.title),el("p","lead",area.subtitle),
    append(el("div","status-row"),statusTag(area.stage),el("span","mode",MODES[area.mode])));
  const list=el("dl");
  for(const [title,body] of [["O que sei fazer",area.skill],["Para quem",area.audience],["O que posso entregar",area.delivery],["Próxima melhoria",area.next]])
    list.append(append(el("div"),el("dt",null,title),el("dd",null,body)));
  const detail=append(el("section","detail-block"),heading("Minha atuação"),list);
  const pair=append(el("div","detail-layout"),detail,planner(area));
  const resources=append(el("section","project-block"),heading("Projetos e materiais"),append(el("div","project-grid"),...area.resources.map(resourceCard)));
  view.replaceChildren(link("← Voltar às áreas","#areas","crumb"),top);
  if (area.id==="jogos" || area.id==="bncc") {
    const planning=append(el("details","focus-settings game-planning"),el("summary",null,"Minha atuação e meu planejamento"),pair);
    view.append(planning);
    const games=el("section","games"); games.id="catalogo";
    if (area.id==="bncc") {
      const grades=el("div","grade-links");
      for(const n of [6,7,8,9]) grades.append(link("Trilha do "+n+"º ano",GAMES_BASE+"ciencias-"+n+"ano/","grade-link"));
      view.append(grades);
    }
    view.append(games);
    renderGames(games,area);
  } else view.append(pair);
  view.append(resources);
}

async function jsonFile(url, timeout = 5500) {
  const ctrl=new AbortController();
  const timer=setTimeout(()=>ctrl.abort(),timeout);
  try {
    const res=await fetch(url,{signal:ctrl.signal});
    if(!res.ok) throw new Error("Resposta inválida");
    return await res.json();
  } finally { clearTimeout(timer); }
}
function parseGames(rows) {
  if (!Array.isArray(rows)) throw new Error("Formato de catálogo inválido");
  const seen=new Set(), entries=[];
  for(const row of rows) {
    if (!row || typeof row.name!=="string" || !row.name.trim() || typeof row.file!=="string") continue;
    let url; try {url=new URL(row.file,GAMES_BASE);} catch { continue; }
    if (url.protocol!=="https:" || url.hostname!=="ernandes-sobreira.github.io") continue;
    const key=url.href.replace(/\/index\.html$/,"/").replace(/\/$/,"").toLowerCase();
    if(seen.has(key)) continue;
    seen.add(key);
    const match=url.pathname.match(/\/ciencias-([6-9])ano\/semana-(\d{2})(?:\/index\.html|\/)?$/);
    entries.push({title:row.name,url:url.href,theme:String(row.theme || ""),genre:String(row.genre || ""),
      subjects:Array.isArray(row.disciplines)?row.disciplines.map(String):[],grade:match?Number(match[1]):0,week:match?Number(match[2]):0,
      selected:catalog.selected.includes(url.href),source:"principal"});
  }
  if (!entries.length) throw new Error("Catálogo vazio");
  return entries;
}
async function fetchGames() {
  let rows, backup=false;
  try { rows=parseGames(await jsonFile(new URL(GAMES_BASE).pathname+"games.json",4000)); }
  catch { rows=parseGames(await jsonFile("jogos.json")); backup=true; }
  const keys=new Set(rows.map(r=>r.url.replace(/\/$/,"").toLowerCase()));
  const extras=catalog.supplemental.filter(r=>!keys.has(r.file.replace(/\/$/,"").toLowerCase())).map(r=>({
    title:r.name,url:r.file,theme:r.theme,genre:r.genre,subjects:[],grade:0,week:0,selected:false,source:"extra"
  }));
  return {rows:[...rows,...extras],primary:rows.length,extras:extras.length,backup};
}
async function renderGames(section,area) {
  const bncc=area.id==="bncc";
  section.append(heading(bncc?"Atividades por semana":"Catálogo de jogos","section-title"),el("p","waiting","Carregando o catálogo…"));
  let data;
  try { gameRequest ||= fetchGames(); data=await gameRequest; }
  catch {
    gameRequest=null;
    if(section.isConnected) section.replaceChildren(heading("Catálogo de jogos"),el("p","empty","Não foi possível carregar a lista agora."),
      link("Abrir o catálogo original",bncc?GAMES_BASE+"ciencias/":GAMES_BASE,"btn"),button("Tentar de novo",()=>{section.replaceChildren();renderGames(section,area);}));
    return;
  }
  if(!section.isConnected) return;
  const rows=bncc?data.rows.filter(g=>g.grade).sort((a,b)=>a.grade-b.grade||a.week-b.week):data.rows;
  section.replaceChildren(heading(bncc?"Atividades por semana":"Catálogo de jogos","section-title"));
  const sourceText=bncc ? rows.length+" atividades do 6º ao 9º ano. Abra uma semana ou escolha o ano escolar."
    : data.primary+" entradas de Jogos Ambientais e "+data.extras+" jogos e dinâmicas complementares. Os links abrem a atividade.";
  section.append(el("p","catalog-note",sourceText+(data.backup?" Exibindo a cópia de 4 de dezembro de 2026.":"")));
  const search=searchBox(bncc?"Semana, tema ou título":"Título, tema ou disciplina");
  const grade=select({"":"Todos os anos","6":"6º ano","7":"7º ano","8":"8º ano","9":"9º ano"});
  const selection=select({"":"Todo o catálogo",selected:"Seleção de avulsos",bncc:"Trilha BNCC",extras:"Jogos e dinâmicas complementares"});
  const gameType=select({"":"Todos os tipos"});
  const types=[...new Set(rows.map(row=>row.genre).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"pt-BR"));
  for(const type of types) gameType.add(new Option(type,type));
  const filters=append(el("div",bncc?"filters bncc-filters":"filters"),field("Buscar jogo",search));
  if(bncc) filters.append(field("Ano escolar",grade));
  else filters.append(field("Coleção",selection),field("Tipo de jogo",gameType));
  const total=el("span","count"); total.setAttribute("role","status");
  const actions=append(el("div","toolbar"),total);
  if(!bncc) actions.append(button("Ver os "+data.rows.filter(r=>r.selected).length+" avulsos selecionados",()=>{
    selection.value="selected"; gameType.value=""; search.value=""; apply(true);
  }));
  const list=el("ul","game-list");
  const more=button("Mostrar mais jogos",()=>{limit+=18;apply(false);});
  const empty=el("p","empty","Nenhuma atividade corresponde a esses filtros.");
  const detail=el("p","catalog-note");
  section.append(filters,actions,detail,list,empty,more);
  let limit=18;
  function apply(reset) {
    if(reset) limit=18;
    const words=normalize(search.value).split(/\s+/).filter(Boolean);
    const filtered=rows.filter(g=>{
      if(bncc && grade.value && String(g.grade)!==grade.value) return false;
      if(!bncc && ((gameType.value && g.genre!==gameType.value) || (selection.value==="selected"&&!g.selected) || (selection.value==="bncc"&&!g.grade) || (selection.value==="extras"&&g.source!=="extra"))) return false;
      return words.every(w=>normalize([g.title,g.theme,g.genre,...g.subjects].join(" ")).includes(w));
    });
    if(selection.value==="selected") filtered.sort((a,b)=>catalog.selected.indexOf(a.url)-catalog.selected.indexOf(b.url));
    total.textContent=filtered.length>1
      ? Math.min(limit,filtered.length)+" de "+filtered.length+" resultados"
      : filtered.length+(filtered.length===1?" resultado":" resultados");
    detail.hidden=selection.value!=="selected";detail.textContent=detail.hidden?"":"Seleção para possível venda avulsa. A atividade inicial de cada jogo foi experimentada.";
    list.replaceChildren();
    for(const g of filtered.slice(0,limit)){
      const li=el("li"), title=link(g.title,g.url,"game-title");
      title.append(document.createTextNode(" "),arrow(true));
      const tags=[g.genre,g.grade?g.grade+"º ano · semana "+g.week:"",g.selected?"Seleção de avulsos":""].filter(Boolean);
      append(li,title,el("p","game-info",tags.join(" · ")),el("p","game-theme",g.theme));
      if(g.selected && g.url.endsWith("/carboninho/")) li.append(el("p","game-note","Personagem criado por Daiana Ferreira Dias. Combinar o uso comercial antes de lançar."));
      list.append(li);
    }
    empty.hidden=filtered.length>0; more.hidden=filtered.length<=limit;
  }
  search.addEventListener("input",()=>apply(true));
  for(const control of [grade,selection,gameType]) control.addEventListener("change",()=>apply(true));
  apply(true);
}

function backupTools() {
  const details=el("details","focus-settings");
  append(details,el("summary",null,"Levar meu planejamento para outro aparelho"),el("p","meta","Exporte uma cópia e importe-a no outro navegador. Ao importar, as escolhas já salvas neste aparelho têm preferência."));
  const file=el("input"); file.type="file";file.accept="application/json,.json";file.hidden=true;
  const exportBtn=button("Exportar cópia",()=>{
    const plan=readPlan();
    if(!Object.keys(plan).length){toast("Salve pelo menos uma ficha para exportar.");return;}
    const blob=new Blob([JSON.stringify({formato:"meu-mundo-portfolio-v1",areas:plan},null,2)],{type:"application/json"});
    const url=URL.createObjectURL(blob), a=link("Baixar",url); a.download="meu-planejamento.json";document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),1500);
  });
  file.addEventListener("change",async()=>{
    try{
      const input=file.files[0]; if(!input) return;
      if(input.size>300000) throw new Error("Arquivo grande");
      const source=JSON.parse(await input.text());
      if(source?.formato!=="meu-mundo-portfolio-v1" || !isObject(source.areas)) throw new Error("Formato inválido");
      const imported=cleanPlan(source.areas), plan=readPlan();
      if(!Object.keys(imported).length) {toast("A cópia não contém fichas reconhecidas.");return;}
      for(const [id,value] of Object.entries(imported)) plan[id]={...value,...plan[id]};
      if(writePlan(plan)){focusView();toast("Planejamento importado neste navegador.");}
    } catch {toast("Escolha uma cópia JSON exportada deste portfólio.");}
    finally{file.value="";}
  });
  details.append(append(el("div","actions"),exportBtn,button("Importar cópia",()=>file.click()),file));
  return details;
}
function focusView() {
  document.title="Meu foco | Meu portfólio";
  const plan=readPlan(), entries=catalog.areas.filter(a=>plan[a.id]);
  const head=append(el("section","focus-head"),el("h1",null,"Meu foco"),el("p","lead","Minhas decisões sobre o que desenvolver agora, o que retomar depois e quanto espaço reservar para cada área."));
  const backup=backupTools(), content=el("div");
  const filter=select({"":"Todas as fichas",agora:FOCUS.agora,depois:FOCUS.depois,manter:FOCUS.manter});
  function render(){
    content.replaceChildren();
    if(!entries.length){ content.append(el("p","empty","Abra uma área, escolha sua prioridade e salve a ficha. Suas escolhas vão aparecer aqui."),link("Escolher uma área","#areas","btn primary"));return;}
    const visible=entries.filter(a=>!filter.value||plan[a.id].focus===filter.value);
    const list=el("div","focus-list");
    for(const area of visible){
      const entry=plan[area.id], row=el("article","focus-item");
      row.append(link(area.title,"#area/"+area.id),el("p","focus-summary",FOCUS[entry.focus]||"Prioridade a decidir"));
      const terms=[LAUNCH[entry.launch],entry.price!==undefined?"Preço planejado "+entry.price.toLocaleString("pt-BR",{style:"currency",currency:"BRL"}):""].filter(Boolean);
      if(terms.length) row.append(el("p","meta",terms.join(" · ")));
      if(entry.note) row.append(el("p","focus-note",entry.note));
      list.append(row);
    }
    content.append(visible.length?list:el("p","empty","Nenhuma ficha com esta prioridade."));
  }
  filter.addEventListener("change",render);render();
  view.replaceChildren(head);
  if(storageProblem) view.append(el("p","empty","O armazenamento deste navegador está indisponível."));
  if(entries.length) view.append(append(el("div","controls"),field("Prioridade",filter),link("Explorar outras áreas","#areas","btn")));
  view.append(content,backup);
}
function referencePrices(fragment) {
  document.title="Meus preços de referência | Meu portfólio";
  const params=new URLSearchParams(fragment.split("?")[1]||"");
  const prices=new Map();
  const list=el("dl","reference-list");
  for(const id of PRICE_AREAS) {
    const price=priceValue(params.get(id));
    if(price===null) continue;
    prices.set(id,price);
    const label=id==="jogos"?"Por jogo avulso":areasById.get(id).title;
    list.append(append(el("div"),el("dt",null,label),el("dd",null,price.toLocaleString("pt-BR",{style:"currency",currency:"BRL"}))));
  }
  const head=append(el("section","focus-head"),el("h1",null,"Meus preços de referência"),el("p","lead","Estes são os valores de acesso que estou considerando. As fichas guardam os preços neste navegador. Os valores que eu já editei têm preferência."));
  view.replaceChildren(link("← Voltar às áreas","#areas","crumb"),head);
  if(!prices.size) {view.append(el("p","empty","Este link não contém preços válidos."));return;}
  const save=button("Guardar referências e abrir Meu foco",()=>{
    const plan=readPlan();
    for(const [id,price] of prices) if(plan[id]?.price===undefined) plan[id]={...plan[id],price};
    if(writePlan(plan)) {location.hash="foco";toast("Referências salvas neste navegador.");}
  },true);
  view.append(list,save);
}
function route() {
  if(!catalog) return;
  const routeName=location.hash.slice(1);
  updateNav();
  if(routeName==="foco") focusView();
  else if(routeName.startsWith("referencias?")) referencePrices(routeName);
  else if(routeName.startsWith("area/")){
    const area=areasById.get(routeName.split("/")[1]);
    if(area) details(area);
    else view.replaceChildren(heading("Área não encontrada"),link("Voltar ao portfólio","#areas","btn"));
  } else overview();
  window.scrollTo(0,0);
  document.getElementById("conteudo").focus({preventScroll:true});
}
document.querySelector(".skip").addEventListener("click",e=>{e.preventDefault();document.getElementById("conteudo").focus();});
window.addEventListener("hashchange",route);
window.addEventListener("storage",e=>{
  if(e.key!==STORAGE || !catalog) return;
  updateNav();
  if(location.hash==="#foco") focusView(); else if(!location.hash||location.hash==="#areas") overview();
});
async function init(){
  try {
    catalog=await jsonFile("areas.json");
    areasById=new Map(catalog.areas.map(a=>[a.id,a]));route();
  } catch {
    view.replaceChildren(heading("Portfólio temporariamente indisponível"),el("p","empty","A conexão não trouxe as fichas das áreas."),button("Tentar novamente",init),link("Abrir o hub","../","btn"));
  }
}
init();
