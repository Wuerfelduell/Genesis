import "./style.css"
import {api,byId,html,layers,hints,esc,num,qs,time,seasons,download} from "./model"
import type {WorldRow,Catalog,Frame,Entry,Report,Analysis,Save,Summary} from "./model"
import {btn,brand,icon,logo} from "./icons"
import {createDialog,branchDialog,confirmDialog,nameDialog,problem} from "./forms"
import {WorldMap} from "./map"
import {dashboard,compare,updateDashboard} from "./dashboard"
import {overview,residentRows,personPanel,sitePanel,deadPanel,analysisPanel,chronicle,savesPanel} from "./panels"
import type {Metric} from "./charts"
type View="home"|"archive"|"compare"|"world"
type Panel="overview"|"person"|"residents"|"site"|"chronicle"|"research"|"saves"
let view:View="home",panel:Panel="overview",catalog:Catalog,current:WorldRow|null=null,map:WorldMap|null=null,frame:Frame|null=null
let metric:Metric="alive",history:Summary[]=[],historyTick=-100,loaded=0,ended=false,requesting=false,refreshNeeded=false
let revision=0,filter="",limit=50,kind="",before:number|null=null,at:number|null=null,period="day",report:Report|null=null,entries:Entry[]=[]
let lastView="",lastDashboard="",lastScan=0,lastPanel=0
let preferred=1
const chosen=new Set<number>()
const root=byId("root")
const desktop=()=>matchMedia("(min-width: 861px)").matches
function showPanel(){
 byId("watch")?.classList.remove("hidden-panel")
}
function setPanel(v:Panel,open=true){
 panel=v;revision++;lastPanel=0
 if(open)showPanel()
 if(map && v!=="person"&&v!=="site"){map.selection=null;map.cell=null;map.follow=false;map.draw()}
 document.querySelectorAll<HTMLElement>("[data-panel]").forEach(b=>b.classList.toggle("active",b.dataset.panel===v))
 const el=byId("panel")
 if(el){el.scrollTop=0;el.innerHTML='<div class="loading">Lade …</div>'}
 if(v==="residents"){
    filter="";limit=50
    html("panel",`<div class="row heading"><h2>Bewohner</h2>${btn("overview","X","Schließen","icon quiet")}</div>
    <label class="search">${icon("Search",16)}<input type="search" id="person-search" placeholder="Name, Nummer oder Tätigkeit" aria-label="Bewohner suchen"></label>
    <div id="resident-list"></div>`)
 }
 if(v==="chronicle"){before=null;at=null;kind=""}
 void refresh()
}
function select(id:number|null,cell:number|null,zoom=false){
 if(!map)return
 map.select(id,cell,zoom)
 setPanel(id!==null?"person":"site")
}
function watch(w:WorldRow){
 const opts=catalog.worlds.map(o=>`<option value="${o.id}" ${o.id===w.id?"selected":""}>${esc(o.name)} · #${o.id} ${o.archived?" (Archiv)":o.speed?" ●":""}</option>`).join("")
 return `<main class="watch ${desktop()?"":"hidden-panel"}" id="watch">
 <header class="watchbar">
 <div class="world-nav"><a class="button icon quiet" href="#home" title="Alle Welten" aria-label="Alle Welten">${icon("ArrowLeft",20)}</a><a href="#home" class="mark" aria-label="GENESIS">${logo}</a><select id="switch" aria-label="Welt wechseln">${opts}</select></div>
 <div class="controls" id="controls"></div>
 <div class="utilities"><span class="hz" id="hz"></span>${w.archived?btn("restore","ArchiveRestore","Reaktivieren","secondary"):btn("save","Save","Speichern","secondary")}
 ${btn("copy","Copy","Duplizieren","icon quiet")}${btn("panel","PanelRight","Seitenleiste umschalten","icon")}</div>
 </header>
 <section class="workspace"><section class="map" aria-label="Weltkarte">
 <canvas id="world-map" tabindex="0" aria-label="Karte. Ziehen oder Pfeiltasten zum Bewegen, Mausrad oder Plus und Minus zum Zoomen."></canvas>
 <div class="map-info"><div id="clock" class="glass"></div><div class="layer glass">${icon("Layers",17)}<select id="layer" aria-label="Kartenansicht">${Object.entries(layers).map(([v,k])=>`<option value="${v}">${k}</option>`).join("")}</select><button class="icon quiet key-trigger" popovertarget="legend" aria-label="Kartenlegende" title="Kartenlegende">${icon("Info",16)}</button></div></div>
 <div popover id="legend" class="map-legend glass"><button class="icon quiet" popovertarget="legend" popovertargetaction="hide" aria-label="Legende schließen">${icon("X",16)}</button><div id="legend-content"></div></div>
 <div class="zoom glass">${btn("in","Plus","Vergrößern","icon quiet")}<span id="map-zoom">1×</span>${btn("out","Minus","Verkleinern","icon quiet")}${btn("fit","Scan","Gesamtansicht","icon quiet")}</div>
 <div class="map-footer"><div class="glass"><span id="map-coords">${w.config.size} × ${w.config.size}</span><span id="layer-hint">${hints.land}</span></div>
 <button class="glass" data-act="residents">${icon("UsersRound",16)}<b id="population">${w.summary.alive}</b></button></div>
 <div class="map-error" id="map-error"></div></section>
 <aside class="inspector"><nav class="tabs">
 ${[["overview","Earth","Welt"],["residents","UsersRound","Personen"],["chronicle","BookOpen","Chronik"],["research","FlaskConical","Forschung"],["saves","History","Stände"]].map(([key,ic,label])=>`<button data-panel="${key}" class="${key==="overview"?"active":""}">${icon(ic as Parameters<typeof icon>[0],17)}${label}</button>`).join("")}
 ${btn("panel","X","Karte vergrößern","icon quiet close-mobile")}</nav>
 <div id="panel" class="panel"><div class="loading">Daten werden geladen …</div></div></aside></section></main>`
}
function controlBar(f:Frame){
 const disabled=f.archived?"disabled":""
 const key=String(f.speed)+"-"+f.archived
 if(lastView!==key){
    lastView=key
    html("controls",btn("toggle",f.speed?"Pause":"Play",f.speed?"Pausieren":"Starten","icon primary",disabled)+btn("step","StepForward","Einzelschritt","icon quiet",f.speed?"disabled":disabled)+
      `<div class="segments">${[1,5,20,100,-1].map(s=>`<button data-act="speed" data-value="${s}" ${disabled} class="${s===f.speed?"active":""}">${s<0?"Max":s+"×"}</button>`).join("")}</div>`)
 }
 html("hz",f.archived?"Archiv":f.speed?num(f.hz,1)+" h/s":"Pausiert")
 const t=f.time
 html("clock",`${icon(t.light>.2?"Sun":"Moon",18)}<div><b>${seasons[t.season]} · ${time(t.hour)}</b><small>Jahr ${t.year} · Tag ${t.day} · ${num(t.tick)} h</small></div>`)
 html("population",num(f.summary.alive));html("map-error",esc(f.error))
}
function replacePanel(contents:string){
 const box=byId("panel");if(!box)return
 const scroll=box.scrollTop
 const opens=new Map(Array.from(box.querySelectorAll("details"),e=>[e.dataset.section,e.open]))
 if(box.contains(document.activeElement)&&document.activeElement?.tagName==="SELECT")return
 if(box.dataset.key===String(revision)&&box.innerHTML===contents)return
 box.dataset.key=String(revision);box.innerHTML=contents
 box.querySelectorAll("details").forEach(d=>{if(opens.has(d.dataset.section))d.open=opens.get(d.dataset.section)!})
 box.scrollTop=scroll
}
async function renderPanel(w:WorldRow,f:Frame,token:number){
 if(panel==="residents"){html("resident-list",residentRows(f.people,filter,limit));return}
 if(panel==="person"){
    if(f.person)replacePanel(personPanel(w,f.person,!!map?.follow))
    else if(f.life)replacePanel(deadPanel(w,f.life))
    return
 }
 if(panel==="site"){if(f.site)replacePanel(sitePanel(w,f.site,f));return}
 let contents=""
 const id=w.id
 if(panel==="overview"||panel==="research"){
    if(Math.floor(historyTick/24)!==Math.floor(f.time.tick/24)||!history.length){
        const points=await api<Summary[]>("history",{id,entire:true,limit:500})
        if(token!==revision)return
        history=points;historyTick=f.time.tick
    }
    const points=history.slice()
    if(f.time.tick>(points.at(-1)?.tick??-1))points.push(f.summary)
    contents=panel==="overview"?overview(w,f,points):analysisPanel(f,await api<Analysis>("analysis",{id}),points,metric)
 }else if(panel==="saves"){contents=savesPanel(w,await api<Save[]>("saves",{id}))}
 else if(panel==="chronicle"){
    const [stats,data]=await Promise.all([api<Report>("report",{id,period,at}),api<Entry[]>("events",{id,before,kind,limit:40})])
    if(token!==revision)return
    entries=data;report=stats;contents=chronicle(w,stats,data,kind,period,at,before!==null)
 }
 if(token===revision)replacePanel(contents)
}
async function refresh(force=true){
 if(!current||!map||ended)return
 if(requesting){refreshNeeded=refreshNeeded||force;return}
 requesting=true;const token=revision,m=map,w=current
 try{
    const f=await api<Frame>("frame",{id:w.id,layer:m.layer,person:m.selection,cell:m.cell})
    if(token!==revision||m!==map)return
    const changed=f.time.tick!==frame?.time.tick||f.speed!==frame?.speed
    frame=f;w.summary=f.summary;w.speed=f.speed;w.hz=f.hz
    controlBar(f)
    if(changed||force)await m.update(f)
    if(token!==revision)return
    const now=performance.now()
    if(force||lastPanel===0||(changed&&now-lastPanel>(panel==="person"?350:850))){
      lastPanel=now;await renderPanel(w,f,token)
    }
 }catch(e){if(token===revision)problem(e)}
 finally{requesting=false;if(refreshNeeded){refreshNeeded=false;void refresh()}}
}
async function route(){
 const token=++revision
 map?.destroy();map=null;current=null;frame=null;lastView="";history=[];historyTick=-100;lastPanel=0;lastDashboard=""
 if(ended)return
 const [hash,id]=location.hash.slice(1).split("/")
 view=hash==="compare"||hash==="archive"||hash==="world"?hash:"home"
 const c=await api<Catalog>("catalog")
 if(revision!==token)return
 catalog=c;loaded=Date.now();window.scrollTo(0,0)
 if(view==="world"){
    current=catalog.worlds.find(w=>w.id===Number(id))||null
    if(!current){location.hash="home";return}
    document.title=current.name+" · GENESIS"
    panel="overview";preferred=current.speed||1
    root.innerHTML=watch(current)
    map=new WorldMap(byId<HTMLCanvasElement>("world-map"),current,select,()=>{lastPanel=0;void refresh()})
    await refresh()
 }else{
    document.title="GENESIS · The Emergence Project"
    if(!chosen.size)c.worlds.slice(0,3).forEach(w=>chosen.add(w.id))
    dashboard(c,view,metric,chosen)
    lastDashboard=layout(c)
    if(view==="compare")await compare(c,metric,chosen)
 }
}
const layout=(c:Catalog)=>JSON.stringify(c.worlds.map(w=>[w.id,w.name,w.archived]))
async function scan(){
 if(ended||view==="world"||!catalog||byId<HTMLDialogElement>("modal").open)return
 const c=await api<Catalog>("catalog")
 if(ended||current||location.hash.startsWith("#world/"))return
 catalog=c
 if(layout(c)!==lastDashboard){await route();return}
 updateDashboard(c)
 if(view==="compare")await compare(c,metric,chosen)
}
async function afterCreate(id:number){chosen.add(id);location.hash="world/"+id}
function stepPeriod(dir:number){
 if(!report||!current)return
 const span=period==="day"?24:current.config.days_per_year*24*(period==="year"?1:100)
 const previous=dir<0
 at=previous?Math.max(1,report.from):(report.to+span>=current.summary.tick?null:report.to+span)
}
async function act(button:HTMLElement){
 if(!catalog||ended)return
 if(button.dataset.panel){setPanel(button.dataset.panel as Panel);return}
 const a=button.dataset.act
 const value=button.dataset.value||""
 if(a==="create"){createDialog(catalog.defaults,afterCreate);return}
 if(a==="stop"){
    confirmDialog("GENESIS beenden","Alle laufenden Welten werden gespeichert und pausiert. Danach kannst du den Tab schließen.","Speichern und beenden",async()=>{
        await api("stop");ended=true;root.innerHTML=`<div class="empty ended">${brand}<h2>Alle Welten gespeichert</h2><p>Du kannst den Tab jetzt schließen. Starte GENESIS zum Fortsetzen erneut.</p></div>`
    });return
 }
 const w=button.dataset.id?catalog.worlds.find(w=>w.id===Number(button.dataset.id)):current
 if(!w)return
 const id=w.id
 if(a==="archive"){
    confirmDialog("Welt archivieren",w.name+" wird gespeichert und pausiert. Du kannst sie im Archiv jederzeit reaktivieren.","Archivieren",async()=>{await api("archive",{id,archived:true});await route()});return
 }
 if(a==="restore"){await api("archive",{id,archived:false});if(view==="archive")location.hash="home";else await route();return}
 if(a==="copy"||a==="branch"){branchDialog(w,a==="copy"?null:Number(button.dataset.save),Number(button.dataset.tick)||0,afterCreate);return}
 if(a==="rename"||a==="save"){
    nameDialog(w,a==="rename",async()=>{if(a==="rename")await route();else{setPanel("saves");await refresh()}});return
 }
 if(a==="speed"||a==="toggle"||a==="step"){
    if(a==="step")await api("step",{id})
    else{
       const speed=a==="toggle"?(w.speed?0:(current?preferred:1)):Number(value)
       if(speed)preferred=speed
       await api("speed",{id,speed})
    }
    if(current)await refresh();else await scan()
    return
 }
 if(!map||!frame)return
 const camera=map.camera
 switch(a){
   case "panel":byId("watch").classList.toggle("hidden-panel");break
   case "in":case "out":camera.zoom(a==="in"?1.5:1/1.5);break
   case "fit":map.follow=false;camera.reset();await refresh();break
   case "overview":case "residents":setPanel(a);break
   case "more-people":limit+=75;html("resident-list",residentRows(frame.people,filter,limit));break
   case "person":select(Number(button.dataset.person),null,true);break
   case "locate":map.follow=false;map.center(Number(button.dataset.cell));map.cell=Number(button.dataset.cell);map.draw();if(!desktop())byId("watch").classList.add("hidden-panel");await refresh();break
   case "follow":map.follow=!map.follow;if(map.follow&&frame.person)map.center(frame.person.position);await refresh();break
   case "period":period=value;at=null;revision++;await refresh();break
   case "prev-period":case "next-period":stepPeriod(a==="prev-period"?-1:1);revision++;await refresh();break
   case "prior":case "older":case "latest":
      before=a==="prior"?Number(button.dataset.seq)+1:a==="older"?entries.at(-1)?.seq??null:null
      if(a==="prior")kind=""
      revision++;await refresh();byId("panel").scrollTop=0;break
   case "csv":case "json":await download(id,a);break
 }
}
root.addEventListener("click",e=>{
 const button=(e.target as Element).closest<HTMLElement>("button")
 if(!button||button.hasAttribute("disabled"))return
 void act(button).catch(problem)
})
root.addEventListener("change",e=>{
 const el=e.target as HTMLSelectElement
 if(el.id==="switch"){location.hash="world/"+el.value;return}
 if(el.id==="layer"){revision++;map?.setLayer(el.value);void refresh()}
 if(el.id==="kind"){kind=el.value;before=null;revision++;el.blur();void refresh()}
 if(el.id==="metric"){metric=el.value as Metric;el.blur();if(view==="world"){revision++;void refresh()}else void compare(catalog,metric,chosen).catch(problem)}
 if(el.classList.contains("choose")){
    const id=Number(el.value);if((e.target as HTMLInputElement).checked)chosen.add(id);else chosen.delete(id)
    void compare(catalog,metric,chosen).catch(problem)
 }
})
root.addEventListener("input",e=>{
 const el=e.target as HTMLInputElement
 if(el.id==="person-search"&&frame){filter=el.value;limit=50;html("resident-list",residentRows(frame.people,filter,limit))}
})
window.addEventListener("keydown",e=>{
 if(view!=="world"||byId<HTMLDialogElement>("modal").open||["INPUT","SELECT","BUTTON","A"].includes((e.target as Element).tagName))return
 if(e.key===" "){e.preventDefault();qs<HTMLButtonElement>('[data-act="toggle"]').click()}
 if(e.key==="Escape")setPanel("overview")
})
window.addEventListener("hashchange",()=>{void route().catch(problem)})
setInterval(()=>{
 if(!catalog||ended||document.hidden)return
 if(view==="world"){
   if(frame?.speed||Date.now()-lastScan>1200){lastScan=Date.now();void refresh(false)}
 }else if(Date.now()-loaded>2000){
    loaded=Date.now();void scan().catch(problem)
 }
},165)
document.addEventListener("visibilitychange",()=>{if(!document.hidden&&!ended)void refresh()})
void route().catch(e=>{problem(e);root.innerHTML='<div class="empty"><h2>Verbindung zum lokalen Dienst fehlgeschlagen</h2><p>Prüfe, ob GENESIS läuft, und lade die Seite erneut.</p></div>'})
