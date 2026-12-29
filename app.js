"use strict";(()=>{var vt=null;function wt(){return vt||(vt=new Promise((t,e)=>{let r=indexedDB.open("genesis-worlds-v1",1);r.onupgradeneeded=()=>{let a=r.result;a.createObjectStore("worlds",{keyPath:"id",autoIncrement:!0}),a.createObjectStore("saves",{keyPath:"id",autoIncrement:!0}).createIndex("world","world"),a.createObjectStore("states"),a.createObjectStore("events",{keyPath:["world","seq"]}),a.createObjectStore("days")},r.onerror=()=>e(r.error),r.onblocked=()=>e(Error("Speicher blockiert. Andere GENESIS-Tabs schließen.")),r.onsuccess=()=>{r.result.onversionchange=()=>r.result.close(),t(r.result)}})),vt}var yt=t=>new Promise((e,r)=>{t.onsuccess=()=>e(t.result),t.onerror=()=>r(t.error)});var Ir=(t,e=0,r=Number.MAX_SAFE_INTEGER)=>IDBKeyRange.bound([t,e],[t,r]);async function tr(){let t=await wt();return(await yt(t.transaction("worlds").objectStore("worlds").getAll())).reverse()}async function ar(t){let e=await wt();return(await yt(e.transaction("saves").objectStore("saves").index("world").getAll(t))).reverse()}async function rr(t){let e=await wt();return yt(e.transaction("days").objectStore("days").getAll(Ir(t)))}function or(t,e,r){let a=t.length-1;if(t.length<=e||!r||e<2)return t.slice(-e);let o=e>=12?7:0;return Array.from({length:e},(n,s)=>t[s<o?s:o+Math.floor((s-o)*(a-o)/(e-1-o))])}var _=new Map,be,sr,jr=document.querySelector('meta[name="build"]')?.content||"1",ve=class{worker;status;used=Date.now();counter=0;requests=new Map;failed=!1;constructor(){this.worker=new Worker("./worker.js?v="+jr),this.worker.onmessage=({data:e})=>{if(e.status){this.status=e.status;return}let r=this.requests.get(e.seq);r&&(this.requests.delete(e.seq),e.error?r.fail(Error(e.error)):r.ok(e.result))},this.worker.onerror=()=>{this.failed=!0,this.close()}}ask(e,r){return this.used=Date.now(),new Promise((a,o)=>{if(this.failed){o(Error("Browserkern unterbrochen. Seite bitte neu laden."));return}let n=++this.counter;this.requests.set(n,{ok:s=>a(s),fail:o}),this.worker.postMessage({seq:n,op:e,args:r})})}idle(){return!this.requests.size&&!this.status?.speed&&!this.status?.error&&Date.now()-this.used>45e3}close(){this.worker.terminate();for(let e of this.requests.values())e.fail(Error("Browserprozess beendet."));this.requests.clear()}},Kr,ir;function Xr(){return navigator.locks?Kr??=new Promise((t,e)=>{navigator.locks.request("genesis-welten-v1",{ifAvailable:!0},async r=>{if(!r){e(Error("GENESIS ist in einem anderen Tab geöffnet. Schließe ihn und lade diese Seite neu."));return}t(),await new Promise(a=>{ir=a})}).catch(e)}):Promise.resolve()}function lr(t){let e=_.get(t);return e||(e=new ve,_.set(t,e)),e}var nr=!1;function Zr(){nr||(nr=!0,setInterval(()=>{for(let[t,e]of _)e.idle()&&(e.close(),_.delete(t));be?.idle()&&(be.close(),be=void 0)},1e4),document.addEventListener("visibilitychange",()=>{if(document.hidden)for(let[t,e]of _)e.status?.speed&&e.ask("mark",{id:t}).catch(()=>{})}),window.addEventListener("pageshow",t=>{t.persisted&&location.reload()}))}async function _r(t,e){Zr(),await Xr();let r=Number(e.id);if(t==="catalog")return sr??=(be??=new ve).ask("defaults",{}),{worlds:(await tr()).map(o=>({...o,..._.get(o.id)?.status})),model:"genesis-0.1.0",defaults:await sr};if(t==="stop"){await Promise.all([..._].map(([a,o])=>o.ask("shutdown",{id:a})));for(let a of _.values())a.close();return _.clear(),be?.close(),ir?.(),{stopped:!0}}if(t==="preview")return(be??=new ve).ask(t,e);if(t==="create"||t==="branch"){t==="branch"&&!e.save&&(e={...e,save:await lr(r).ask("mark",{id:r})});let a=new ve;try{let o=await a.ask(t,e);return _.set(o.id,a),o}catch(o){throw a.close(),o}}return t==="saves"?ar(r):t==="history"&&!_.has(r)?or(await rr(r),Number(e.limit??240),!!e.entire):lr(r).ask(t,e)}async function fr(t,e){let r=await _r(t,e);if(r instanceof Uint8Array){let a=t==="export"?e.format==="csv"?"text/csv":"application/json":"application/octet-stream";return new Response(r.buffer,{headers:{"Content-Type":a}})}return Response.json(r)}var H=document.body.classList.contains("portable"),se=document.body.classList.contains("guest");async function kt(t,e={}){if(H)return fr(t,e);let r=await fetch("/api",{method:"POST",headers:{"Content-Type":"application/json","X-Genesis":"1",...se?{"X-Genesis-Key":location.hash.split("/")[2]||""}:{}},body:JSON.stringify({op:t,...e})});if(!r.ok){let a=await r.json().catch(()=>({}));throw new Error(a.error||"Lokaler Dienst nicht erreichbar")}return r}async function B(t,e={}){return(await kt(t,e)).json()}async function Ze(t,e){return new Uint8Array(await(await kt(t,e)).arrayBuffer())}async function dr(t,e){let r=await(await kt("export",{id:t,format:e})).blob(),a=document.createElement("a");a.href=URL.createObjectURL(r),a.download=`genesis-${t}.${e}`,a.click(),setTimeout(()=>URL.revokeObjectURL(a.href),3e4)}var W={Observe:"Beobachten",Explore:"Erkunden",Approach:"Annähern",Follow:"Folgen",Avoid:"Ausweichen",TravelWater:"Wasser suchen",TravelFood:"Nahrung suchen",Drink:"Trinken",Harvest:"Ernten",Eat:"Essen",Rest:"Ruhen",Gather:"Sammeln",Drop:"Ablegen",Split:"Zerteilen",Join:"Verbinden",Stack:"Stapeln",Heat:"Erhitzen",Shape:"Formen",Work:"Bearbeiten",Use:"Werkzeug nutzen",Ask:"Bitten",Help:"Helfen",Share:"Teilen",Give:"Übergeben",Take:"Wegnehmen",Offer:"Anbieten",Exchange:"Tauschen",Refuse:"Ablehnen",Warn:"Warnen",Threaten:"Drohen",Defend:"Abwehren",Attack:"Angreifen",Inform:"Berichten",Cooperate:"Gemeinsam ernten",Care:"Betreuen",Reproduce:"Fortpflanzung"},St={Water:"Durst stillen",Food:"Nahrung sichern",Energy:"Kräfte sammeln",Warmth:"Temperatur regulieren",Explore:"Umgebung kennenlernen",Safety:"Gefahr verringern",Contact:"Kontakt aufnehmen",Support:"Unterstützung",Material:"Material beschaffen",Experiment:"Material erproben",Offspring:"Nachwuchs"},xe={age:"Alter",health:"Gesundheit",energy:"Energie",hunger:"Hunger",thirst:"Durst",injury:"Verletzungen",temperature:"Körpertemperatur",speed:"Tempo",strength:"Kraft",endurance:"Ausdauer",lifespan:"Altersgrenze",curiosity:"Neugier",patience:"Geduld",risk:"Risikobereitschaft",impulse:"Impulsivität",learning:"Lernfähigkeit",memory:"Gedächtnis",empathy:"Empathie",aggression:"Aggression",autonomy:"Eigenständigkeit",trust:"Vertrauen",uncertainty:"Unsicherheit",loss:"Verlustaversion"},Ct={Plant:"Pflanzennahrung",Wood:"Holz",Stone:"Stein",Composite:"Verbundstück",Food:"Nahrung",Water:"Wasser",Danger:"Gefahr"},Mt={Neglect:"Fehlende Betreuung",Thirst:"Durst",Hunger:"Hunger",Cold:"Unterkühlung",Heat:"Überhitzung",Injury:"Verletzung",Exhaustion:"Erschöpfung",Age:"Altersgrenze",Frailty:"Entkräftung"},pr=["Frühling","Sommer","Herbst","Winter"],_e={land:"Landschaft",density:"Bevölkerungsdichte",food:"Nahrungsverteilung",water:"Süßwasser",migration:"Wanderbewegungen",usage:"Ressourcennutzung",ties:"Soziale Verbindungen",conflicts:"Konflikthäufigkeit",trust:"Vertrauensbeziehungen",knowledge:"Wissensverteilung",mortality:"Sterblichkeit"},De={land:"Feld oder Person auswählen",density:"Anzahl der Bewohner pro Feld",food:"Vorrat an essbaren Pflanzen",water:"Trinkbare Seen und Flüsse",migration:"Ankünfte pro Feld seit Beginn",usage:"Entnommene Einheiten seit Beginn",ties:"Kontakte unter Lebenden · Linienbreite nach Häufigkeit",conflicts:"Angriffe, Drohungen und Wegnahmeversuche",trust:"Gerichtet · Mint positiv, Rot negativ",knowledge:"Fähigkeiten ab 0,20 je Feld",mortality:"Todesfälle pro Feld seit Beginn"},Re=["#7ce4bc","#fac781","#8cc8ff","#d89ee5","#fe9580","#cadc78","#61d1da"],v=t=>String(t??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#39;"),p=(t,e=0)=>t.toLocaleString("de-AT",{minimumFractionDigits:e,maximumFractionDigits:e}),E=t=>p(t*100)+" %",ze=t=>t>=1048576?p(t/1048576,2)+" MB":p(t/1024,1)+" KB",Pt=t=>String(t).padStart(2,"0")+":00",Fe=(t,e)=>`${t%e} / ${Math.floor(t/e)}`;function N(t,e,r=!0){return`J${Math.floor(t/(24*e.days_per_year))+1} · Tag ${Math.floor(t/24)%e.days_per_year+1}${r?" · "+Pt(t%24):""}`}var ae=(t,e=document)=>e.querySelector(t),k=t=>document.getElementById(t),D=(t,e)=>{let r=k(t);r&&r.innerHTML!==e&&(r.innerHTML=e)};/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Lt=[["path",{d:"M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Je=[["path",{d:"M12 13v8"}],["path",{d:"M20 8v11a2 2 0 0 1-2 2h-2"}],["path",{d:"M4 8v11a2 2 0 0 0 2 2h2"}],["path",{d:"m9 16 3-3 3 3"}],["rect",{x:"2",y:"3",width:"20",height:"5",rx:"1"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var $t=[["rect",{width:"20",height:"5",x:"2",y:"3",rx:"1"}],["path",{d:"M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8"}],["path",{d:"M10 12h4"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var At=[["path",{d:"m12 19-7-7 7-7"}],["path",{d:"M19 12H5"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Bt=[["path",{d:"M5 12h14"}],["path",{d:"m12 5 7 7-7 7"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Tt=[["path",{d:"M7 7h10v10"}],["path",{d:"M7 17 17 7"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Dt=[["path",{d:"M4 10a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"}],["path",{d:"M8 10h8"}],["path",{d:"M8 18h8"}],["path",{d:"M8 22v-6a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v6"}],["path",{d:"M9 6V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Rt=[["path",{d:"M12 5v16"}],["path",{d:"M20.001 19A2 2 0 0 0 22 17V5a2 2 0 0 0-1.999-2L16 3.002A5 5 0 0 0 12 5a5 5 0 0 0-4-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 1.999 2H8a5 5 0 0 1 4 2 5 5 0 0 1 4-2z"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var zt=[["path",{d:"M12 18V5"}],["path",{d:"M15 13a4.17 4.17 0 0 1-3-4 4.17 4.17 0 0 1-3 4"}],["path",{d:"M17.707 6.294A3 3 0 1 0 12 5a3 3 0 1 0-5.707 1.294"}],["path",{d:"M17.996 5.125a4 4 0 0 1 2.526 5.77"}],["path",{d:"M18 18a4 4 0 0 0 2-7.465"}],["path",{d:"M19.967 17.482a4 4 0 1 1-7.967.517 4 4 0 1 1-7.967-.517"}],["path",{d:"M6 18a4 4 0 0 1-2-7.465"}],["path",{d:"M6.004 5.125a4 4 0 0 0-2.526 5.77"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Ft=[["path",{d:"M8 2v3"}],["path",{d:"M16 2v3"}],["rect",{x:"3",y:"3",width:"18",height:"18",rx:"2"}],["path",{d:"M3 9h18"}],["path",{d:"M8 13h.01"}],["path",{d:"M12 13h.01"}],["path",{d:"M16 13h.01"}],["path",{d:"M8 17h.01"}],["path",{d:"M12 17h.01"}],["path",{d:"M16 17h.01"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Qe=[["path",{d:"M3 3v16a2 2 0 0 0 2 2h16"}],["path",{d:"M18 17V9"}],["path",{d:"M13 17V5"}],["path",{d:"M8 17v-3"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Et=[["path",{d:"M12 16v5"}],["path",{d:"M16 14.639V21"}],["path",{d:"M20 10.656V21"}],["path",{d:"m22 3-8.646 8.646a.5.5 0 0 1-.708 0L9.354 8.354a.5.5 0 0 0-.707 0L2 15"}],["path",{d:"M4 18.463V21"}],["path",{d:"M8 14.656V21"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var qt=[["path",{d:"M20 6 9 17l-5-5"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Ht=[["path",{d:"m6 9 6 6 6-6"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Wt=[["path",{d:"m15 18-6-6 6-6"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Ot=[["path",{d:"m9 18 6-6-6-6"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Ut=[["circle",{cx:"12",cy:"12",r:"10"}],["path",{d:"M12 6v6h4"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Gt=[["circle",{cx:"12",cy:"12",r:"10"}],["path",{d:"m16.24 7.76-1.804 5.411a2 2 0 0 1-1.265 1.265L7.76 16.24l1.804-5.411a2 2 0 0 1 1.265-1.265z"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Vt=[["rect",{width:"14",height:"14",x:"8",y:"8",rx:"2",ry:"2"}],["path",{d:"M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var It=[["circle",{cx:"12",cy:"12",r:"10"}],["line",{x1:"22",x2:"18",y1:"12",y2:"12"}],["line",{x1:"6",x2:"2",y1:"12",y2:"12"}],["line",{x1:"12",x2:"12",y1:"6",y2:"2"}],["line",{x1:"12",x2:"12",y1:"22",y2:"18"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Nt=[["ellipse",{cx:"12",cy:"5",rx:"9",ry:"3"}],["path",{d:"M3 5v14a9 3 0 0 0 18 0V5"}],["path",{d:"M3 12a9 3 0 0 0 18 0"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var jt=[["path",{d:"M12 15V3"}],["path",{d:"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"}],["path",{d:"m7 10 5 5 5-5"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Kt=[["path",{d:"M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5S5 13 5 15a7 7 0 0 0 7 7"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Ye=[["path",{d:"M21.54 15H17a2 2 0 0 0-2 2v4.54"}],["path",{d:"M7 3.34V5a3 3 0 0 0 3 3 2 2 0 0 1 2 2c0 1.1.9 2 2 2a2 2 0 0 0 2-2c0-1.1.9-2 2-2h3.17"}],["path",{d:"M11 21.95V18a2 2 0 0 0-2-2 2 2 0 0 1-2-2v-1a2 2 0 0 0-2-2H2.05"}],["circle",{cx:"12",cy:"12",r:"10"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var et=[["circle",{cx:"12",cy:"12",r:"1"}],["circle",{cx:"19",cy:"12",r:"1"}],["circle",{cx:"5",cy:"12",r:"1"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Xt=[["path",{d:"m15 15 6 6"}],["path",{d:"m15 9 6-6"}],["path",{d:"M21 16v5h-5"}],["path",{d:"M21 8V3h-5"}],["path",{d:"M3 16v5h5"}],["path",{d:"m3 21 6-6"}],["path",{d:"M3 8V3h5"}],["path",{d:"M9 9 3 3"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Zt=[["path",{d:"M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"}],["circle",{cx:"12",cy:"12",r:"3"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var _t=[["path",{d:"M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"}],["path",{d:"M14 2v5a1 1 0 0 0 1 1h5"}],["path",{d:"M10 9H8"}],["path",{d:"M16 13H8"}],["path",{d:"M16 17H8"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Jt=[["path",{d:"M14 2v6a2 2 0 0 0 .245.96l5.51 10.08A2 2 0 0 1 18 22H6a2 2 0 0 1-1.755-2.96l5.51-10.08A2 2 0 0 0 10 8V2"}],["path",{d:"M6.453 15h11.094"}],["path",{d:"M8.5 2h7"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Qt=[["circle",{cx:"12",cy:"12",r:"3"}],["path",{d:"M3 7V5a2 2 0 0 1 2-2h2"}],["path",{d:"M17 3h2a2 2 0 0 1 2 2v2"}],["path",{d:"M21 17v2a2 2 0 0 1-2 2h-2"}],["path",{d:"M7 21H5a2 2 0 0 1-2-2v-2"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Yt=[["path",{d:"m12 14 4-4"}],["path",{d:"M3.34 19a10 10 0 1 1 17.32 0"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var ea=[["path",{d:"M15 6a9 9 0 0 0-9 9V3"}],["circle",{cx:"18",cy:"6",r:"3"}],["circle",{cx:"6",cy:"18",r:"3"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var ta=[["path",{d:"M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5"}],["path",{d:"M3.22 13H9.5l.5-1 2 4.5 2-7 1.5 3.5h5.27"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var aa=[["path",{d:"M5 22h14"}],["path",{d:"M5 2h14"}],["path",{d:"M17 22v-4.172a2 2 0 0 0-.586-1.414L12 12l-4.414 4.414A2 2 0 0 0 7 17.828V22"}],["path",{d:"M7 2v4.172a2 2 0 0 0 .586 1.414L12 12l4.414-4.414A2 2 0 0 0 17 6.172V2"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var ra=[["circle",{cx:"12",cy:"12",r:"10"}],["path",{d:"M12 16v-4"}],["path",{d:"M12 8h.01"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var tt=[["path",{d:"M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z"}],["path",{d:"M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12"}],["path",{d:"M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var oa=[["path",{d:"M11 20a10 10 0 0 0 10-10 25.9 25.9 0 0 0-1.04-7.281 1 1 0 0 0-1.755-.325C15.833 5.5 13 5.5 9.8 6.1A7 7 0 0 0 11 20"}],["path",{d:"M2 21a5 5 0 0 1 2.911-4.544C7.613 15.212 8.351 15.24 11 13"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var sa=[["path",{d:"M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"}],["circle",{cx:"12",cy:"10",r:"3"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var la=[["path",{d:"M14.106 5.553a2 2 0 0 0 1.788 0l3.659-1.83A1 1 0 0 1 21 4.619v12.764a1 1 0 0 1-.553.894l-4.553 2.277a2 2 0 0 1-1.788 0l-4.212-2.106a2 2 0 0 0-1.788 0l-3.659 1.83A1 1 0 0 1 3 19.381V6.618a1 1 0 0 1 .553-.894l4.553-2.277a2 2 0 0 1 1.788 0z"}],["path",{d:"M15 5.764v15"}],["path",{d:"M9 3.236v15"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var na=[["path",{d:"M15 3h6v6"}],["path",{d:"m21 3-7 7"}],["path",{d:"m3 21 7-7"}],["path",{d:"M9 21H3v-6"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var ia=[["path",{d:"M4 5h16"}],["path",{d:"M4 12h16"}],["path",{d:"M4 19h16"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var fa=[["path",{d:"M5 12h14"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var da=[["path",{d:"M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var pa=[["rect",{x:"16",y:"16",width:"6",height:"6",rx:"1"}],["rect",{x:"2",y:"16",width:"6",height:"6",rx:"1"}],["rect",{x:"9",y:"2",width:"6",height:"6",rx:"1"}],["path",{d:"M5 16v-3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v3"}],["path",{d:"M12 12V8"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var ua=[["path",{d:"M20.341 6.484A10 10 0 0 1 10.266 21.85"}],["path",{d:"M3.659 17.516A10 10 0 0 1 13.74 2.152"}],["circle",{cx:"12",cy:"12",r:"3"}],["circle",{cx:"19",cy:"5",r:"2"}],["circle",{cx:"5",cy:"19",r:"2"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var ma=[["rect",{width:"18",height:"18",x:"3",y:"3",rx:"2"}],["path",{d:"M15 3v18"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var ca=[["rect",{x:"14",y:"3",width:"5",height:"18",rx:"1"}],["rect",{x:"5",y:"3",width:"5",height:"18",rx:"1"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var xa=[["path",{d:"M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"}],["path",{d:"m15 5 4 4"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var ha=[["path",{d:"M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var ga=[["path",{d:"M5 12h14"}],["path",{d:"M12 5v14"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var ba=[["path",{d:"M12 2v10"}],["path",{d:"M18.4 6.6a9 9 0 1 1-12.77.04"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var va=[["path",{d:"M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"}],["path",{d:"M21 3v5h-5"}],["path",{d:"M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"}],["path",{d:"M8 16H3v5"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var at=[["path",{d:"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"}],["path",{d:"M3 3v5h5"}],["path",{d:"M12 7v5l4 2"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var wa=[["path",{d:"M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"}],["path",{d:"M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7"}],["path",{d:"M7 3v4a1 1 0 0 0 1 1h7"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var ya=[["path",{d:"M3 7V5a2 2 0 0 1 2-2h2"}],["path",{d:"M17 3h2a2 2 0 0 1 2 2v2"}],["path",{d:"M21 17v2a2 2 0 0 1-2 2h-2"}],["path",{d:"M7 21H5a2 2 0 0 1-2-2v-2"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var ka=[["path",{d:"m21 21-4.34-4.34"}],["circle",{cx:"11",cy:"11",r:"8"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Sa=[["path",{d:"M14 17H5"}],["path",{d:"M19 7h-9"}],["circle",{cx:"17",cy:"17",r:"3"}],["circle",{cx:"7",cy:"7",r:"3"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Ca=[["path",{d:"m18 14 4 4-4 4"}],["path",{d:"m18 2 4 4-4 4"}],["path",{d:"M2 18h1.973a4 4 0 0 0 3.3-1.7l5.454-8.6a4 4 0 0 1 3.3-1.7H22"}],["path",{d:"M2 6h1.972a4 4 0 0 1 3.6 2.2"}],["path",{d:"M22 18h-6.041a4 4 0 0 1-3.3-1.8l-.359-.45"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Ma=[["path",{d:"M10 5H3"}],["path",{d:"M12 19H3"}],["path",{d:"M14 3v4"}],["path",{d:"M16 17v4"}],["path",{d:"M21 12h-9"}],["path",{d:"M21 19h-5"}],["path",{d:"M21 5h-7"}],["path",{d:"M8 10v4"}],["path",{d:"M8 12H3"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Pa=[["rect",{x:"6",y:"2",width:"12",height:"20",rx:"2",ry:"2"}],["path",{d:"M12 18h.01"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var La=[["path",{d:"m10 20-1.25-2.5L6 18"}],["path",{d:"M10 4 8.75 6.5 6 6"}],["path",{d:"m14 20 1.25-2.5L18 18"}],["path",{d:"m14 4 1.25 2.5L18 6"}],["path",{d:"m17 21-3-6h-4"}],["path",{d:"m17 3-3 6 1.5 3"}],["path",{d:"M2 12h6.5L10 9"}],["path",{d:"m20 10-1.5 2 1.5 2"}],["path",{d:"M22 12h-6.5L14 15"}],["path",{d:"m4 10 1.5 2L4 14"}],["path",{d:"m7 21 3-6-1.5-3"}],["path",{d:"m7 3 3 6h4"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var $a=[["path",{d:"M4 10c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h4c1.1 0 2 .9 2 2"}],["path",{d:"M10 16c-1.1 0-2-.9-2-2v-4c0-1.1.9-2 2-2h4c1.1 0 2 .9 2 2"}],["rect",{width:"8",height:"8",x:"14",y:"14",rx:"2"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Aa=[["path",{d:"M10.029 4.285A2 2 0 0 0 7 6v12a2 2 0 0 0 3.029 1.715l9.997-5.998a2 2 0 0 0 .003-3.432z"}],["path",{d:"M3 4v16"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Ba=[["circle",{cx:"12",cy:"12",r:"4"}],["path",{d:"M12 2v2"}],["path",{d:"M12 20v2"}],["path",{d:"m4.93 4.93 1.41 1.41"}],["path",{d:"m17.66 17.66 1.41 1.41"}],["path",{d:"M2 12h2"}],["path",{d:"M20 12h2"}],["path",{d:"m6.34 17.66-1.41 1.41"}],["path",{d:"m19.07 4.93-1.41 1.41"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Ta=[["path",{d:"M12 3v6"}],["path",{d:"M16 17a4 4 0 0 0-8 0"}],["path",{d:"m19.07 9.93-1.41 1.41"}],["path",{d:"M2 17h2"}],["path",{d:"M20 17h2"}],["path",{d:"M22 21H2"}],["path",{d:"m4.93 9.93 1.41 1.41"}],["path",{d:"m9 6 3-3 3 3"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Da=[["path",{d:"M14 4v10.54a4 4 0 1 1-4 0V4a2 2 0 0 1 4 0"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Ra=[["path",{d:"m17 14 3 3.3a1 1 0 0 1-.7 1.7H4.7a1 1 0 0 1-.7-1.7L7 14h-.3a1 1 0 0 1-.7-1.7L9 9h-.2A1 1 0 0 1 8 7.3L12 3l4 4.3a1 1 0 0 1-.8 1.7H15l3 3.3a1 1 0 0 1-.7 1.7z"}],["path",{d:"M12 22v-3"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var za=[["path",{d:"M16 7h6v6"}],["path",{d:"m22 7-8.5 8.5-5-5L2 17"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Ee=[["path",{d:"m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"}],["path",{d:"M12 9v4"}],["path",{d:"M12 17h.01"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var rt=[["circle",{cx:"12",cy:"8",r:"5"}],["path",{d:"M20 21a8 8 0 0 0-16 0"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var ot=[["path",{d:"M18 21a8 8 0 0 0-16 0"}],["circle",{cx:"10",cy:"8",r:"5"}],["path",{d:"M22 20c0-3.37-2-6.5-4-8a5 5 0 0 0-.45-8.3"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var st=[["path",{d:"M2 12q2.5 2 5 0t5 0 5 0 5 0"}],["path",{d:"M2 19q2.5 2 5 0t5 0 5 0 5 0"}],["path",{d:"M2 5q2.5 2 5 0t5 0 5 0 5 0"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Fa=[["path",{d:"M2 22 16 8"}],["path",{d:"M3.47 12.53 5 11l1.53 1.53a3.5 3.5 0 0 1 0 4.94L5 19l-1.53-1.53a3.5 3.5 0 0 1 0-4.94"}],["path",{d:"M7.47 8.53 9 7l1.53 1.53a3.5 3.5 0 0 1 0 4.94L9 15l-1.53-1.53a3.5 3.5 0 0 1 0-4.94"}],["path",{d:"M11.47 4.53 13 3l1.53 1.53a3.5 3.5 0 0 1 0 4.94L13 11l-1.53-1.53a3.5 3.5 0 0 1 0-4.94"}],["path",{d:"M20 2h2v2a4 4 0 0 1-4 4h-2V6a4 4 0 0 1 4-4"}],["path",{d:"M11.47 17.47 13 19l-1.53 1.53a3.5 3.5 0 0 1-4.94 0L5 19l1.53-1.53a3.5 3.5 0 0 1 4.94 0"}],["path",{d:"M15.47 13.47 17 15l-1.53 1.53a3.5 3.5 0 0 1-4.94 0L9 15l1.53-1.53a3.5 3.5 0 0 1 4.94 0"}],["path",{d:"M19.47 9.47 21 11l-1.53 1.53a3.5 3.5 0 0 1-4.94 0L13 11l1.53-1.53a3.5 3.5 0 0 1 4.94 0"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Ea=[["path",{d:"M12.8 19.6A2 2 0 1 0 14 16H2"}],["path",{d:"M17.5 8a2.5 2.5 0 1 1 2 4H2"}],["path",{d:"M9.8 4.4A2 2 0 1 1 11 8H2"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var qa=[["path",{d:"M18 6 6 18"}],["path",{d:"m6 6 12 12"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Ha=[["circle",{cx:"11",cy:"11",r:"8"}],["line",{x1:"21",x2:"16.65",y1:"21",y2:"16.65"}],["line",{x1:"11",x2:"11",y1:"8",y2:"14"}],["line",{x1:"8",x2:"14",y1:"11",y2:"11"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Wa=[["circle",{cx:"11",cy:"11",r:"8"}],["line",{x1:"21",x2:"16.65",y1:"21",y2:"16.65"}],["line",{x1:"8",x2:"14",y1:"11",y2:"11"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Jr={Activity:Lt,Archive:$t,ArchiveRestore:Je,ArrowLeft:At,ArrowRight:Bt,ArrowUpRight:Tt,BookOpen:Rt,CalendarDays:Ft,ChartNoAxesCombined:Et,Check:qt,ChevronDown:Ht,ChevronLeft:Wt,ChevronRight:Ot,Clock3:Ut,Compass:Gt,Copy:Vt,Crosshair:It,Database:Nt,Download:jt,Droplet:Kt,Earth:Ye,Ellipsis:et,Expand:Xt,Eye:Zt,FileText:_t,FlaskConical:Jt,Focus:Qt,Gauge:Yt,GitBranch:ea,HeartPulse:ta,History:at,Hourglass:aa,Info:ra,Layers:tt,Leaf:oa,Map:la,MapPin:sa,Maximize2:na,Menu:ia,Minus:fa,Moon:da,Network:pa,Orbit:ua,PanelRight:ma,Pause:ca,Pencil:xa,Play:ha,Plus:ga,Power:ba,RefreshCw:va,Save:wa,Scan:ya,Search:ka,Settings2:Sa,Shuffle:Ca,SlidersHorizontal:Ma,Smartphone:Pa,Snowflake:La,SquareStack:$a,StepForward:Aa,Sun:Ba,Sunrise:Ta,Thermometer:Da,TreePine:Ra,TrendingUp:za,UserRound:rt,UsersRound:ot,Waves:st,Wheat:Fa,X:qa,ZoomIn:Ha,ZoomOut:Wa,Brain:zt,Backpack:Dt,Wind:Ea,TriangleAlert:Ee,Bars:Qe};function b(t,e=18){return`<svg width="${e}" height="${e}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${Jr[t].map(([r,a])=>`<${r} ${Object.entries(a).map(([o,n])=>`${o}="${n}"`).join(" ")}/ >`.replace("/ >","/>")).join("")}</svg>`}var lt='<svg viewBox="0 0 48 48" width="40" height="40" aria-hidden="true" fill="none" stroke="#83e9bf" stroke-width="1.8"><circle cx="24" cy="24" r="20" opacity=".29"/><ellipse cx="24" cy="24" rx="20" ry="9" transform="rotate(-44 24 24)"/><ellipse cx="24" cy="24" rx="20" ry="9" transform="rotate(44 24 24)" opacity=".75"/><circle cx="24" cy="24" r="4.3" fill="#fed18c" stroke="none"/><circle cx="36.5" cy="9.7" r="2.9" fill="#93f0c9" stroke="#0e1b1e"/></svg>',he=`<div class="brand">${lt}<div><b>GENESIS</b><small>The Emergence Project</small></div></div>`;function g(t,e,r,a="icon",o=""){return`<button type="button" class="${a}" data-act="${t}" title="${r}" aria-label="${r}" ${o}>${b(e)}${a.includes("icon")?"":`<span>${r}</span>`}</button>`}var z=k("modal"),ur;function nt(t,e=!1){let r=k("toast");r.innerHTML=b(e?"TriangleAlert":"Check")+`<span>${v(t)}</span>`,r.className=e?"show error":"show",clearTimeout(ur),ur=window.setTimeout(()=>r.className="",e?7500:3e3)}function le(t){nt(t instanceof Error?t.message:"Aktion fehlgeschlagen",!0)}var qe=!1;function it(t,e,r,a,o=""){z.className=o,z.innerHTML=`<form><header><h2 id="modal-title">${t}</h2>${g("dismiss","X","Schließen")}</header>
 <main>${e}<div class="warning" id="form-error" role="alert"></div></main>
 <footer><button type="button" class="ghost" data-act="dismiss">Abbrechen</button><button type="submit" class="primary">${r}${b("ArrowRight",17)}</button></footer></form>`;let n=ae("form",z);n.onsubmit=async s=>{if(s.preventDefault(),qe)return;let l=k("form-error"),d=ae('[type="submit"]',n);l.textContent="",qe=!0,d.disabled=!0,d.classList.add("busy");try{await a(new FormData(n)),z.close()}catch(i){l.textContent=i instanceof Error?i.message:"Aktion fehlgeschlagen",l.scrollIntoView({block:"nearest"})}finally{qe=!1,d.disabled=!1,d.classList.remove("busy")}},z.oncancel=s=>{qe&&s.preventDefault()},z.querySelectorAll('[data-act="dismiss"]').forEach(s=>s.onclick=()=>{qe||z.close()}),z.showModal()}var Ua=[["resources","Ressourcenfaktor",0,4,.01],["rainfall","Niederschlagsfaktor",0,4,.01],["climate","Temperaturänderung (°C)",-45,45,.1]],Ga=[["memory","Gedächtnisfaktor",0,3,.01],["learning","Lernfaktor",0,3,.01],["inheritance","Vererbungsanteil",0,1,.01],["mutation","Variation",0,.5,.01],["vision","Sicht (Felder)",0,40],["hearing","Gehör (Felder)",0,40],["planning","Planung (Stunden)",0,96],["autosave","Autospeichern alle … h",1,1e6]],mr=[["size","Kantenlänge",32,2048],["population","Startbevölkerung",0,8388608],["days_per_year","Tage pro Jahr",4,366],["shore_bias","Startanteil in Ufernähe",0,1,.01]];function Oa(t,e){return t.map(([r,a,o,n,s=1])=>`<label>${a}<input required type="number" name="${r}" min="${o}" max="${n}" step="${s}" value="${v(e[r])}"></label>`).join("")}function xr(t){return`<details class="config"><summary>${b("Leaf")} Klima und Ressourcen</summary><div class="fields">${Oa(Ua,t)}</div></details>
 <details class="config"><summary>${b("SlidersHorizontal")} Wahrnehmung, Lernen und Zeit</summary><div class="fields">${Oa(Ga,t)}</div></details>
 <label class="check"><input name="communication" type="checkbox" ${t.communication?"checked":""}>Strukturierte Kommunikation</label>`}var Va=t=>`<label class="grow">Weltname<input id="world-name" name="name" value="${v(t)}" required maxlength="80" autocomplete="off"></label>`;function hr(t,e){let r={communication:t.has("communication")};for(let[a]of e)r[a]=Number(t.get(a));return r}function Qr(t){return Object.entries(t.ranges).map(([e,[r,a]])=>{let[o,n]={age:[0,120],temperature:[30,43],speed:[.1,3],lifespan:[1,150]}[e]??[0,1],s=(l,d)=>`<input type="number" required min="${o}" max="${n}" step="any" name="${l}-${e}" aria-label="${xe[e]} ${l}" value="${d}">`;return`<div class="range"><span>${xe[e]}</span>${s("von",r)}${s("bis",a)}</div>`}).join("")}function gr(t,e){it("Neue Welt",`<div class="fields">
 ${Va("")}
 <label>Seed<div class="inline"><input name="seed" id="seed" required pattern="[0-9]{1,20}" title="Positive ganze Zahl oder null" inputmode="numeric" value="${t.seed}">${g("shuffle","Shuffle","Seed auslosen")}</div></label>
 ${Oa(mr,t)}</div>${xr(t)}
 <details class="config"><summary>${b("UsersRound")} Eigenschaften der Gründer</summary>
 <p class="muted small">Gleichverteilung innerhalb der Grenzen. Identische Werte setzen eine Eigenschaft fest.</p>
 <div class="range micro"><span>Merkmal</span><span>Von</span><span>Bis</span></div>${Qr(t)}</details>
 <p class="note">Die Welt startet pausiert. Alle Daten bleiben auf diesem Gerät.</p>`,"Welt erstellen",async r=>{let a={};for(let s of Object.keys(t.ranges)){let l=Number(r.get("von-"+s)),d=Number(r.get("bis-"+s));if(l>d)throw Error(xe[s]+" – untere Grenze liegt über der oberen.");a[s]=[l,d]}let o={...hr(r,[...mr,...Ga,...Ua]),seed:r.get("seed"),ranges:a},{id:n}=await B("create",{name:r.get("name"),config:o});await e(n)},"wide"),ae('[data-act="shuffle"]',z).onclick=()=>k("seed").value=String(crypto.getRandomValues(new Uint32Array(1))[0]),k("world-name").focus()}function br(t,e,r,a){let o=e===null;it(o?"Welt duplizieren":"Speicherstand verzweigen",`<p class="note">${v(t.name)} · ${o?"Aktueller Stand bei Bestätigung":N(r,t.config)} · Seed ${t.seed}</p>
  ${Va(t.name.slice(0,63)+(o?" – Kopie":" – Zweig"))}
  <p>Der neue Verlauf ist unabhängig und startet pausiert. Änderungen gelten ab der Verzweigung und erscheinen in der Chronik.</p>
  ${xr(t.config)}`,o?"Duplizieren":"Zweig erstellen",async n=>{let s=hr(n,[...Ga,...Ua]),l=Object.fromEntries(Object.entries(s).filter(([i,u])=>t.config[i]!==u)),{id:d}=await B("branch",{id:t.id,save:e,name:n.get("name"),changes:l});await a(d)},"wide")}function vr(t,e,r){it(e?"Welt umbenennen":"Momentaufnahme speichern",e?Va(t.name):`<label>Bezeichnung<input name="name" required maxlength="80" value="${N(t.summary.tick,t.config)}"></label><p class="note">Manuelle Speicherstände bleiben erhalten. Sie lassen sich jederzeit in eigenen Zweigen fortsetzen.</p>`,"Speichern",async a=>{let o=e?"name":"label";await B(e?"rename":"save",{id:t.id,[o]:a.get("name")}),nt(e?"Name geändert":"Momentaufnahme gespeichert"),await r()}),ae("input",z).select()}function Ia(t,e,r,a){it(t,`<p>${v(e)}</p>`,r,a)}async function cr(t,e,r){let a=await fetch("/phone",{method:"POST",headers:{"X-Genesis":"1","Content-Type":"application/json"},body:JSON.stringify({id:t,op:e,address:r})}),o=await a.json();if(!a.ok)throw Error(o.error||"Handyansicht nicht verfügbar");return o}async function wr(t){let e=r=>{let a=r.current,o=r.addresses.sort((s,l)=>+(s==="127.0.0.1")-+(l==="127.0.0.1"));if(z.className="share",z.innerHTML=`<form>
    <header><h2 id="modal-title">Am Handy beobachten</h2>${g("dismiss","X","Schließen")}</header>
    <main>
     <p><b>${v(t.name)}</b> · Nur diese Welt wird zum Lesen freigegeben.</p>
     ${a?`<canvas id="qr" aria-label="QR-Code zum Öffnen der Welt"></canvas>
      <p>${a.address==="127.0.0.1"?"Test auf diesem Computer.":"Verbinde das Handy mit demselben WLAN und scanne den Code."} Gültig für noch etwa ${Math.ceil(a.seconds/60)} Minuten.</p>
      <div class="inline"><a class="address-link" href="${v(a.url)}" target="_blank" rel="noreferrer">${v(a.url)}</a>${g("clipboard","Copy","Leselink kopieren")}</div>
      <p class="note">Das Schließen dieses Fensters lässt die Freigabe bestehen. Zum Widerrufen das Handy-Symbol erneut öffnen.</p>`:`<label>Adresse dieses Computers<select id="address">${o.map(s=>`<option value="${v(s)}">${s==="127.0.0.1"?"Nur auf diesem Computer testen":v(s)}</option>`).join("")}</select></label>
       ${o.length===1?"<p>Keine private IPv4-Adresse gefunden. Verbinde den Computer mit dem WLAN.</p>":""}
       <p>Die Freigabe endet nach zwei Stunden oder beim Beenden von GENESIS. Alle mit dem Link im selben Teilnetz können die Welt sehen. Die Verbindung ist unverschlüsselt. Nutze sie nur in einem vertrauten Netz.</p>`}
     <div id="form-error" class="warning" role="alert"></div>
    </main>
    <footer><button type="button" class="ghost" data-act="dismiss">Schließen</button><button type="submit" class="${a?"secondary":"primary"}">${a?"Freigabe beenden":"Leselink erstellen"}</button></footer>
    </form>`,z.oncancel=null,z.querySelectorAll('[data-act="dismiss"]').forEach(s=>s.onclick=()=>z.close()),a){let s=k("qr"),l=6;s.width=s.height=(a.code.length+8)*l;let d=s.getContext("2d");d.fillStyle="#fff",d.fillRect(0,0,s.width,s.height),d.fillStyle="#081414",a.code.forEach((i,u)=>[...i].forEach((f,m)=>{f==="1"&&d.fillRect((m+4)*l,(u+4)*l,l,l)})),ae('[data-act="clipboard"]',z).onclick=()=>navigator.clipboard.writeText(a.url).then(()=>nt("Link kopiert")).catch(le)}let n=ae("form",z);n.onsubmit=async s=>{s.preventDefault();let l=ae('button[type="submit"]',n);l.disabled=!0;try{let d=await cr(t.id,a?"stop":"start",a?void 0:k("address").value);a?(z.close(),nt("Freigabe beendet")):e(d)}catch(d){k("form-error").textContent=d instanceof Error?d.message:"Freigabe fehlgeschlagen"}finally{l.disabled=!1}}};e(await cr(t.id,"status")),z.showModal()}var yr=["Meer","See","Fluss","Küste","Grasland","Wald","Gebirge","Steppe","Hochgebirge"],Yr=["#174054","#3a98aa","#61c0c6","#d9c18c","#96ae68","#397858","#989177","#c8ae69","#dfded0"],eo=Yr.map(t=>[parseInt(t.slice(1,3),16),parseInt(t.slice(3,5),16),parseInt(t.slice(5,7),16)]),we=t=>Math.max(0,Math.min(1,t));function ne(t){return t^=t>>>17,t=Math.imul(t,3982152891),t^=t>>>11,t=Math.imul(t,2890668881),t^=t>>>15,(t>>>0)/4294967296}function dt(t,e,r=0,a=0,o="land"){let n=document.createElement("canvas");n.width=n.height=e;let s=n.getContext("2d"),l=s.createImageData(e,e),d=l.data;for(let i=0,u=0;i<e*e;i++,u+=8){let f=t[u],m=t[u+1],x=t[u+3],w=(t[u+4]<<24>>24)+r*10+a,C=t[u+5],y=t[u+6],A=ne(i+750)-.5,[M,h,P]=eo[f],I=i%e,F=Math.floor(i/e),q=I?t[u-7]:m,ee=I<e-1?t[u+9]:m,fe=F?t[u-e*8+1]:m,me=F<e-1?t[u+e*8+1]:m,ce=Math.min(48,Math.max(-47,(ee-q+me-fe)*1.6));if(f===0){let $=(m/56)**1.35,S=Math.max(fe,me,ee,q)>56;M=16+$*14+A*3,h=50+$*51+A*4,P=69+$*51+A*6,S&&(M+=42,h+=55,P+=40)}else if(f<3){let $=6*Math.sin(I*.31+F*1.7)+A*10;M+=$,h+=$,P+=$}else{let $=we(y/125),S=we(C/120),te=we((130-x)/135),er=we((m-148)/60),Vr=we((-w+1)/10+Math.max(0,m-209)/50);if(f===4||f===5||f===7){let bt=$;M=162-107*bt-29*S+37*te,h=162-54*bt+22*S-4*te,P=94-13*bt+15*S-14*te}let Te=ce*(.67+er)+A*(18+$*34+er*41);f===5&&A<-.27&&$>.4&&(Te-=18),f>=6&&m%16<2&&(Te-=6);let gt=Vr*(.84-.35*$);M+=(230-M)*gt+Te,h+=(237-h)*gt+Te,P+=(231-P)*gt+Te*.87,r<-.35&&f===5&&(M+=-r*14,P+=-r*7)}if(o==="food"||o==="water"){let $=o==="food"?we(C/140):f===1||f===2?1:0,S=(M+h+P)/5;M=S*(1-$)+(o==="food"?236:69)*$,h=(S+9)*(1-$)+(o==="food"?202:223)*$,P=(S+17)*(1-$)+(o==="food"?97:249)*$}d[i*4]=M,d[i*4+1]=h,d[i*4+2]=P,d[i*4+3]=255}return s.putImageData(l,0,0),n}var ft=class{constructor(e,r,a,o=()=>{},n=()=>{}){this.canvas=e;this.n=r;this.redraw=a;this.pick=o;this.manual=n;this.cx=this.cy=r/2,e.style.touchAction="none",e.onwheel=s=>{s.preventDefault(),this.manual(),this.zoom(Math.exp(-s.deltaY*.0016),s.offsetX,s.offsetY)},e.onpointerdown=s=>{this.pointers.set(s.pointerId,[s.offsetX,s.offsetY]),e.setPointerCapture(s.pointerId),this.moved=this.pointers.size>1},e.onpointermove=s=>{let l=this.pointers.get(s.pointerId);if(!l)return;let d=s.offsetX-l[0],i=s.offsetY-l[1];if(!(!this.moved&&Math.abs(d)+Math.abs(i)<3)){if(this.moved=!0,this.manual(),this.pointers.size===2){let u=Array.from(this.pointers.entries()).find(([m])=>m!==s.pointerId)[1],f=Math.hypot(u[0]-l[0],u[1]-l[1]);f>0&&this.zoom(Math.hypot(u[0]-s.offsetX,u[1]-s.offsetY)/f,(u[0]+s.offsetX)/2,(u[1]+s.offsetY)/2)}else this.cx-=d/this.scale,this.cy-=i/this.scale,this.redraw();this.pointers.set(s.pointerId,[s.offsetX,s.offsetY])}},e.onpointerup=s=>{!this.moved&&this.pointers.has(s.pointerId)&&this.pick(s.offsetX,s.offsetY),this.pointers.delete(s.pointerId)},e.onpointercancel=s=>this.pointers.delete(s.pointerId),e.onkeydown=s=>{let l=56/this.scale;if(s.key==="ArrowLeft")this.cx-=l;else if(s.key==="ArrowRight")this.cx+=l;else if(s.key==="ArrowUp")this.cy-=l;else if(s.key==="ArrowDown")this.cy+=l;else if(s.key==="+")this.zoom(1.3);else if(s.key==="-")this.zoom(1/1.3);else if(s.key==="Home")this.reset();else return;this.manual(),s.preventDefault(),this.redraw()}}canvas;n;redraw;pick;manual;scale=1;cx=0;cy=0;fit=1;width=1;height=1;dpr=1;moved=!1;pointers=new Map;resize(){let{clientWidth:e,clientHeight:r}=this.canvas;if(!e||!r)return!1;let a=Math.min(devicePixelRatio,2);if(e===this.width&&r===this.height&&a===this.dpr)return!1;let o=this.width===1?1:this.scale/this.fit;return this.width=e,this.height=r,this.dpr=a,this.canvas.width=e*a,this.canvas.height=r*a,this.fit=Math.min(e,r)/this.n,this.scale=o*this.fit,!0}reset(){this.cx=this.cy=this.n/2,this.scale=this.fit,this.redraw()}zoom(e,r=this.width/2,a=this.height/2){let o=this.scale;this.scale=Math.max(this.fit*.55,Math.min(Math.max(54,this.fit*3),o*e)),this.cx+=(r-this.width/2)*(1/o-1/this.scale),this.cy+=(a-this.height/2)*(1/o-1/this.scale),this.redraw()}sx(e){return(e-this.cx)*this.scale+this.width/2}sy(e){return(e-this.cy)*this.scale+this.height/2}px(e){return(e-this.width/2)/this.scale+this.cx}py(e){return(e-this.height/2)/this.scale+this.cy}draw(e){this.resize();let r=this.canvas.getContext("2d");return r.setTransform(this.dpr,0,0,this.dpr,0,0),r.fillStyle="#103245",r.fillRect(0,0,this.width,this.height),this.cx=Math.min(this.n,Math.max(0,this.cx)),this.cy=Math.min(this.n,Math.max(0,this.cy)),r.imageSmoothingEnabled=this.scale<2.1,r.drawImage(e,this.sx(0),this.sy(0),this.scale*this.n,this.scale*this.n),r}};function de(t,e,...r){t.beginPath(),t.moveTo(r[0],r[1]);for(let a=2;a<r.length;a+=2)t.lineTo(r[a],r[a+1]);t.closePath(),t.fillStyle=e,t.fill()}function j(t,e,r,a,o,n){t.fillStyle=n,t.beginPath(),t.ellipse(e,r,a,o,0,0,Math.PI*2),t.fill()}function to(t,e,r,a,o,n,s){if(j(t,e+a*.23,r+a*.24,a*.5,a*.18,"#102d3455"),t.fillStyle="#684938",t.fillRect(e-a*.055,r,a*.11,a*.3),o)for(let l=0;l<2;l++){let d=a*(.42-l*.11),i=r+a*(.08-l*.31),u=r-a*(.59+l*.31);de(t,s>.5?"#18473d":"#205442",e,u,e+d,i,e,i+.06*a,e-d,i),de(t,n&&l===1?"#c4ddcb":s>.5?"#529265":"#74a968",e,u,e-d,i,e-d*.44,i-.085*a,e,i),de(t,"#397450",e,u,e+.17*a,i-.085*a,e,i)}else{let l=a*.43,d=r-a*.26;j(t,e,d,l,l,"#265b42"),j(t,e-l*.21,d-l*.23,l*.88,l*.86,s>.38?"#5c954e":"#4d8850"),j(t,e-l*.46,d-l*.49,l*.54,l*.47,n?"#c2dcc8":s>.38?"#98b659":"#7ba258")}}function ao(t,e,r,a,o){j(t,e,r+a*.23,a*1.14,a*.66,"#49593261"),j(t,e-a*.34,r,a*.72,a*.78,"#53763b"),j(t,e+a*.45,r+a*.16,a*.69,a*.68,"#385f39"),j(t,e+a*.11,r-a*.56,a*.64,a*.54,"#6f9845"),j(t,e-a*.45,r-a*.35,a*.45,a*.45,"#ffd063"),j(t,e+a*.46,r+a*.05,a*.36,a*.36,"#ec9141"),o>.55&&j(t,e+a*.3,r-a*.7,a*.3,a*.3,"#ffe384")}function ro(t,e,r,a){j(t,e,r+a*.12,a*.48,a*.18,"#473f334d"),de(t,"#575857",e-a*.47,r+a*.15,e-a*.23,r-a*.28,e+a*.06,r-a*.19,e+a*.23,r+a*.2),de(t,"#d1cebb",e-a*.47,r+a*.15,e-a*.23,r-a*.28,e+a*.06,r-a*.19,e-a*.18,r+a*.04),de(t,"#80847a",e-a*.08,r+a*.21,e+a*.14,r-a*.14,e+a*.36,r-a*.11,e+a*.49,r+a*.19),de(t,"#e3dac6",e-a*.08,r+a*.21,e+a*.14,r-a*.14,e+a*.36,r-a*.11,e+a*.18,r+.04*a)}function kr(t,e,r,a,o){let n=e.n,s=e.scale,l=Math.max(0,Math.floor(e.px(0))-1),d=Math.min(n,Math.ceil(e.px(e.width))+1),i=Math.max(0,Math.floor(e.py(0))-1),u=Math.min(n,Math.ceil(e.py(e.height))+1);for(let f=i;f<u;f++)for(let m=l;m<d;m++){let x=f*n+m,w=x*8,C=r[w],y=ne(7*x+13),A=ne(7*x+14),M=ne(7*x+15),h=ne(7*x+16),P=e.sx(m),I=e.sy(f),F=P+(.2+y*.6)*s,q=I+(.28+A*.54)*s;if(C<=2){let S=Math.max(.85,s*.065);if(t.fillStyle="#dbffeb66",m&&r[w-8]>2&&t.fillRect(P,I,S,s+.4),m<n-1&&r[w+8]>2&&t.fillRect(P+s-S,I,S,s+.4),f&&r[w-n*8]>2&&t.fillRect(P,I,s+.4,S),f<n-1&&r[w+n*8]>2&&t.fillRect(P,I+s-S,s+.4,S),h<.25){let te=s*(.12+M*.24);t.fillStyle="#cefcf63d",t.fillRect(F-te/2,q,te,Math.max(1,s*.026)),s>19&&t.fillRect(F-te*.34,q+s*.09,te*.55,1)}continue}let ee=r[w+5],fe=r[w+6],me=r[w+7],ce=(r[w+4]<<24>>24)+a*10+o<1,$=fe>=45&&M<Math.min(.94,fe/160);if($)to(t,F,q,s*(.59+.42*h),r[w+1]>130||y>.46,ce,A);else if(me>=25&&h<Math.min(.78,me/85))ro(t,F,q,s*(.42+M*.43));else if(M<.42&&s>=11&&C!==8){let S=s*(.08+.085*h);de(t,ce?"#ebebdb8a":y>.5?"#4a733c80":"#cfdf897d",F-S,q-S*.64,F-S*.25,q-S*.31,F-S*.14,q-S*1.56,F+S*.23,q-S*.34,F+S*.94,q-S*.82,F+S*.39,q,F-S*.29,q)}if(s>=12&&ee>8&&ne(x*7+17)<Math.min(.91,ee/(s>26?165:315))){let S=P+(.19+ne(x*7+18)*.62)*s,te=I+(.24+ne(x*7+19)*.57)*s;ao(t,S,$?I+.8*s:te,s*(.083+Math.min(ee,150)/1900),h)}}}var Sr=[["#fff3d4","Beobachten & bewegen",["Observe","Explore","Approach","Follow","Avoid"]],["#80dcff","Wasser",["Drink","TravelWater"]],["#e0f497","Nahrung",["Harvest","Eat","TravelFood"]],["#c2baf4","Ruhen",["Rest"]],["#fbc484","Material & Werkzeuge",["Gather","Drop","Split","Join","Stack","Heat","Shape","Work","Use"]],["#82ffdb","Kontakt & gemeinsame Ernte",["Cooperate","Share","Give","Exchange","Inform","Ask","Help","Offer","Refuse","Warn"]],["#ffacde","Betreuung & Fortpflanzung",["Care","Reproduce"]],["#ff8e7c","Konflikt",["Attack","Take","Threaten","Defend"]]],oo=Object.fromEntries(Sr.flatMap(([t,,e])=>e.map(r=>[r,t]))),ye=(t,e)=>`<span><i style="background:${t}"></i>${e}</span>`;function so(t,e){let r=`<h3>${_e[t]}</h3><p>${De[t]}</p>`;if(t==="land")return r+`<div class="key-list">${Sr.map(([s,l])=>ye(s,l)).join("")}</div>
 <p>Rot überlagert die Tätigkeitsfarbe bei Gesundheit unter 30 %. Kleinere Symbole markieren Kinder unter fünf Jahren.</p>
 <p>Im Nahbereich stehen Beeren, Bäume und Steine für Stichproben der Vorräte. Ein Klick aufs Feld zeigt die genauen Werte.</p>`;if(t==="ties"||t==="trust")return r+`<div class="key-list">${t==="ties"?ye("#a0d8ff","Kontakt"):[ye("#6eeabe","Positiv"),ye("#ff8b79","Negativ"),ye("#9ea4a0","Neutral")].join("")}</div>
 <p>Linien beginnen bei der Person, die sich an den Kontakt erinnert. Pfeile zeigen bei ausreichendem Abstand zur anderen Person. Breite und Richtung können sich unterscheiden.</p><p>${p(e?.length??0)} gespeicherte Beziehungen zwischen Lebenden. Bei gleichem Ort können sich Linien überlagern.</p>`;if(t==="water")return r+`<div class="key-list">${ye("#45dff9","Trinkbares Wasser")}</div><p>Trinken ist vom direkt angrenzenden Land aus möglich, auch diagonal. Meerwasser zählt nicht.</p>`;let a=["conflicts","mortality"].includes(t),o=t==="food"?"#223842,#ecca61":a?"#ad8d3c,#ff4a42":"#319a9f,#ffe561",n=0;for(let[,s]of e??[])n=Math.max(s,n);return!n&&t!=="food"?r+"<p>Noch kein positiver Messwert in dieser Ansicht.</p>":r+`<div class="key-ramp" style="background:linear-gradient(90deg,${o})"></div><div class="row"><small>0</small><small>${t==="food"?"≥ 140 Rastereinheiten":p(n)}</small></div>
 <p>${t==="food"?"Lineare Färbung des Pflanzenvorrats. Die Ansicht zeigt die letzte Geländeaufnahme.":"Logarithmische Skala relativ zum aktuellen Höchstwert. Bei kleinem Zoom können mehrere Felder überlappen."}</p>`}function ke(t,e,r,a,o,n="",s=1){t.beginPath(),t.arc(e,r,a,0,Math.PI*2),t.fillStyle=o,t.fill(),n&&(t.strokeStyle=n,t.lineWidth=s,t.stroke())}function lo(t,e,r){t.beginPath(),t.moveTo(e[0],e[1]);for(let a=2;a<e.length;a+=2)t.lineTo(e[a],e[a+1]);t.closePath(),t.fillStyle=r,t.fill()}var pt=class{constructor(e,r,a,o){this.canvas=e;this.w=r;this.choose=a;this.onManual=o;this.n=r.config.size,this.camera=new ft(e,this.n,()=>this.draw(),(n,s)=>{let l=this.nearest(n,s);if(l!==null){this.choose(l,null);return}let d=Math.floor(this.camera.px(n)),i=Math.floor(this.camera.py(s));d>=0&&i>=0&&d<this.n&&i<this.n&&this.choose(null,d+i*this.n)},()=>{this.follow&&(this.follow=!1,this.onManual())}),e.addEventListener("pointermove",n=>{if(n.buttons||!this.raw)return;let s=Math.floor(this.camera.px(n.offsetX)),l=Math.floor(this.camera.py(n.offsetY)),d=k("map-coords");if(s>=0&&l>=0&&s<this.n&&l<this.n){let u=l*this.n+s;d.textContent=`${yr[this.raw[u*8]]} · ${Fe(u,this.n)}`}else d.textContent="Außerhalb des Rasters";let i=this.nearest(n.offsetX,n.offsetY);this.hover!==i&&(this.hover=i,this.canvas.style.cursor=i?"pointer":"grab",this.draw())}),e.addEventListener("pointerleave",()=>{this.hover=null,this.draw()}),this.observer=new ResizeObserver(()=>this.draw()),this.observer.observe(e),this.camera.resize()}canvas;w;choose;onManual;camera;layer="land";selection=null;cell=null;follow=!1;observer;frame=null;surface=null;detailCanvas=document.createElement("canvas");detailKey="";raw=null;positions=new Map;old=new Map;hover=null;lastTime=0;raf=0;lastRaster=-1;lastPaint=0;n;rasterBusy=!1;focusOnLoad=!1;destroy(){this.observer.disconnect(),cancelAnimationFrame(this.raf)}nearest(e,r){let a=null,o=Math.max(9,Math.min(16,this.camera.scale*.45));for(let[n,[s,l]]of this.positions){let d=Math.hypot(e-s,r-l);d<o&&(o=d,a=n)}return a}paint(){this.raw&&(this.detailKey="",this.surface=dt(this.raw,this.n,this.frame?.time.seasonal||0,this.w.config.climate,this.layer),this.draw())}async update(e){let r=performance.now(),a=this.frame;if(a?.time.tick!==e.time.tick){if(this.old.clear(),a&&e.time.tick-a.time.tick<=2)for(let n of a.people)this.old.set(n[0],n[1]);this.lastTime=r}this.frame=e;let o=k("legend-content");if(o&&(o.innerHTML=so(this.layer,e.layer)),this.follow||this.focusOnLoad){let n=e.people.find(s=>s[0]===this.selection);n?(this.center(n[1],this.focusOnLoad),this.focusOnLoad=!1):e.life?.died&&(this.follow=!1,this.focusOnLoad=!1,this.onManual())}if(this.draw(),!this.rasterBusy&&(!this.raw||e.time.tick!==this.lastRaster&&(r-this.lastPaint>1600||!e.speed))){this.rasterBusy=!0;try{let n=await Ze("raster",{id:this.w.id});if(!this.canvas.isConnected)return;this.raw=n,this.lastRaster=e.time.tick,this.lastPaint=r,this.paint()}finally{this.rasterBusy=!1}}}setLayer(e){this.layer=e,this.frame&&(this.frame.layer=null),k("layer-hint").textContent=De[e],this.paint()}select(e,r,a){this.selection=e,this.cell=r,this.follow=!1,this.focusOnLoad=a&&!!e;let o=e?this.frame?.people.find(n=>n[0]===e)?.[1]:r;a&&o!=null&&(this.center(o,!0),this.focusOnLoad=!1),this.draw()}center(e,r=!0){this.camera.cx=e%this.n+.5,this.camera.cy=Math.floor(e/this.n)+.5,r&&(this.camera.scale=Math.max(this.camera.scale,Math.max(17,Math.min(24,this.camera.fit*12)))),this.draw()}details(e){let r=this.camera,a=this.n,o=r.scale,n=this.raw;if(o<8||this.layer!=="land")return;let s=[r.width,r.height,r.dpr,r.cx,r.cy,o].join("/");if(s!==this.detailKey){this.detailKey=s;let l=this.detailCanvas;l.width=this.canvas.width,l.height=this.canvas.height;let d=l.getContext("2d");d.setTransform(r.dpr,0,0,r.dpr,0,0),kr(d,r,n,this.frame.time.seasonal,this.w.config.climate)}e.drawImage(this.detailCanvas,0,0,r.width,r.height);for(let[l,d,i]of this.frame.ground){let u=r.sx(l%a+.5),f=r.sy(Math.floor(l/a)+.5);if(!(u<0||u>r.width||f<0||f>r.height)){if(i>0)for(let m=0;m<3;m++)e.fillStyle=m%2?"#b1845a":"#80583f",e.fillRect(u-o*.36+m*o*.055,f-m*o*.13,o*(.7-.1*m),o*.13);d&&ke(e,u+o*.21,f+o*.2,2.5,"#f1bc8d","#513d35")}}}overlay(e){let r=this.frame?.layer;if(!r)return;let a=this.camera,o=this.n;if(e.fillStyle="#051920a8",e.fillRect(0,0,a.width,a.height),this.layer==="ties"||this.layer==="trust"){for(let[n,s,l,d]of r){let i=a.sx(n%o+.5),u=a.sy(Math.floor(n/o)+.5),f=a.sx(s%o+.5),m=a.sy(Math.floor(s/o)+.5),x=this.layer==="ties"?"#a0d8ff":l>0?"#6eeabe":l<0?"#ff8b79":"#9ea4a0";e.strokeStyle=x,e.globalAlpha=.6,e.lineWidth=.9+Math.min(2,Math.log2(d+1)*.25);let w=f-i,C=m-u,y=Math.hypot(w,C)||1;if(e.beginPath(),e.moveTo(i,u),e.quadraticCurveTo((i+f)/2-C*.16,(u+m)/2+w*.16,f,m),e.stroke(),y>18){let A=i+w*.65-C*.0728,M=u+C*.65+w*.0728;lo(e,[A+w*4/y,M+C*4/y,A-C*3/y-w*3/y,M+w*3/y-C*3/y,A+C*3/y-w*3/y,M-w*3/y-C*3/y],x)}}e.globalAlpha=1}else{let n=1;for(let[,l]of r)n=Math.max(n,l);let s=["conflicts","mortality"].includes(this.layer);for(let[l,d]of r){let i=a.sx(l%o+.5),u=a.sy(Math.floor(l/o)+.5);if(!d||i<-40||i>a.width+40||u<-40||u>a.height+40)continue;let f=Math.log(1+d)/Math.log(1+n);e.globalAlpha=.38+.6*f,e.fillStyle=s?`hsl(${37-35*f} 95% 63%)`:`hsl(${181-127*f} 93% 63%)`,a.scale>5?e.fillRect(i-a.scale*.5,u-a.scale*.5,a.scale,a.scale):(e.beginPath(),e.arc(i,u,1.7+3.1*f,0,2*Math.PI),e.fill())}e.globalAlpha=1}}marker(e,r,a,o){let[n,,s,l,d,i]=r,u=this.camera.scale,f=n===this.selection,m=n===this.hover,x=Math.min(8,Math.max(3,2.5+u*.22))*(d<5?.8:1),w=i<.3?"#ff786c":oo[s]||"#fff3d4";if((f||m)&&ke(e,a,o,x+5,"#0a1d26ad",f?"#fff0a1":"#fff",2),u<13?ke(e,a,o,x,w,"#132c30",1.3):(e.fillStyle="#17281f55",e.beginPath(),e.ellipse(a,o+x*.91,x*1.08,x*.44,0,0,Math.PI*2),e.fill(),e.fillStyle=w,e.strokeStyle="#102427",e.lineWidth=1.6,e.beginPath(),e.roundRect(a-x*.8,o-x*.35,x*1.6,x*1.29,[6,6,2,2]),e.fill(),e.stroke(),ke(e,a,o-x*.65,x*.67,["#ddaa79","#b77f5c","#805337","#f2ca99"][n%4],"#102427",1.5)),f||m||u>29){let C=`${l} · ${W[s]}`;e.font="600 11px Manrope, system-ui";let y=e.measureText(C).width+16,A=Math.max(4,Math.min(this.camera.width-y-4,a-y/2)),M=o>45?o-x-34:o+x+11;e.beginPath(),e.roundRect(A,M,y,22,6),e.fillStyle="#07191bef",e.fill(),e.fillStyle="#f1faf6",e.fillText(C,A+8,M+15)}}draw(){if(cancelAnimationFrame(this.raf),!this.surface||!this.canvas.isConnected||!this.frame)return;let e=this.camera,r=e.draw(this.surface),a=this.frame,o=this.n;if(this.details(r),this.layer==="land"){let f=1-a.time.light;r.fillStyle=`rgba(12,21,62,${f*.32})`,r.fillRect(0,0,e.width,e.height);let m=r.createRadialGradient(e.width*.46,e.height*.48,e.height*.2,e.width*.5,e.height*.5,Math.max(e.width,e.height)*.72);m.addColorStop(0,"#03161b00"),m.addColorStop(1,"#03111b78"),r.fillStyle=m,r.fillRect(0,0,e.width,e.height)}if(this.overlay(r),this.cell!==null){let f=e.sx(this.cell%o+.5),m=e.sy(Math.floor(this.cell/o)+.5);ke(r,f,m,Math.max(e.scale*.7,9),"#f9d07944","#ffe4a0",2)}let n=a.speed!==0?Math.min(1,(performance.now()-this.lastTime)/(a.speed===1?440:125)):1;this.positions.clear();let s,l,d=new Map,i=new Map;if(e.scale>10)for(let[,f]of a.people)d.set(f,(d.get(f)??0)+1);for(let f of a.people){let[m,x]=f,w=this.old.get(m)??x,C=e.sx(w%o*(1-n)+x%o*n+.5),y=e.sy(Math.floor(w/o)*(1-n)+Math.floor(x/o)*n+.5);if(C<-22||y<-22||C>e.width+22||y>e.height+22)continue;let A=d.get(x)??1;if(A>1){let M=i.get(x)??0,h=M*2*Math.PI/A;i.set(x,M+1);let P=e.scale*(A===2?.22:.32);C+=Math.cos(h)*P,y+=Math.sin(h)*P}this.positions.set(m,[C,y]),m===this.selection?s=f:m===this.hover?l=f:this.layer==="land"||this.layer==="ties"||this.layer==="trust"?this.marker(r,f,C,y):e.scale>5&&ke(r,C,y,1.7,"#fffeee88")}if(s){let[f,m]=this.positions.get(s[0]);this.marker(r,s,f,m)}if(l){let[f,m]=this.positions.get(l[0]);this.marker(r,l,f,m)}let u=k("map-zoom");u&&(u.textContent=p(e.scale/e.fit,1)+"×"),n<1&&this.old.size&&(this.raf=requestAnimationFrame(()=>this.draw()))}};var Cr={alive:"Bevölkerung",health:"Gesundheit",thirst:"Durst",hunger:"Hunger",knowledge:"Fähigkeiten je Person",ties:"Kontaktbeziehungen",trades:"Tauschvorgänge",joint:"Gemeinsame Ernten",attacks:"Angriffe",learned:"Lernimpulse ≥ 0,20"},He=(t,e)=>e==="joint"||e==="trades"||e==="attacks"||e==="learned"?t.totals[e]:t[e];function We(t,e,r=!1){let a=t.flatMap(h=>h.data);if(!a.length)return'<p class="note">Noch keine Messpunkte.</p>';if(["health","thirst","hunger","knowledge"].includes(e)&&(t=t.map(h=>({...h,data:h.data.filter(P=>P.alive>0)})),!t.some(h=>h.data.length)))return'<p class="note">Kein Mittelwert ohne lebende Personen.</p>';if(!r&&a.length===1)return`<p class="chart-intro">Startwert erfasst · ${p(He(a[0],e),2)}<br>Der Verlauf erscheint nach dem ersten Schritt.</p>`;let n=r?870:330,s=r?244:124,l=r?54:33,d=s-24,i=n-12,u=14,f=1/0,m=0,x=1;for(let h of a)x=Math.max(x,He(h,e)),f=Math.min(f,h.tick),m=Math.max(m,h.tick);x=Math.ceil(x);let w=h=>l+(i-l)*(h-f)/Math.max(1,m-f),C=h=>d-(d-u)*h/x,y=h=>h>=1e6?p(h/1e6,1)+"M":h>=1e3?p(h/1e3,h>=1e4?0:1)+"k":p(h,h%1?1:0),A=[0,.5,1].map(h=>`<path d="M${l} ${C(x*h)} H${i}" stroke="#2b4044" stroke-dasharray="3,4"/><text x="${l-6}" y="${C(x*h)+3}" text-anchor="end">${y(x*h)}</text>`).join(""),M=t.map(({data:h,color:P=Re[0],label:I},F)=>{if(!h.length)return"";let q=h.map((ce,$)=>($?"L":"M")+w(ce.tick).toFixed(2)+" "+C(He(ce,e)).toFixed(2)).join(" "),ee=h.at(-1),fe=w(ee.tick),me=C(He(ee,e));return`<g><title>${v(I)} · ${p(He(ee,e),2)}</title>
     ${t.length===1?`<defs><linearGradient id="wash-${e}-${F}" x2="0" y2="1"><stop stop-color="${P}" stop-opacity=".22"/><stop offset="1" stop-color="${P}" stop-opacity=".015"/></linearGradient></defs>
     <path d="${q} L${fe} ${d} L${w(h[0].tick)} ${d} Z" fill="url(#wash-${e}-${F})"/>`:""}
     <path d="${q}" stroke="${P}" stroke-width="2.1" fill="none" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${fe}" cy="${me}" r="3" fill="${P}"/></g>`}).join("");return`<svg class="graph" role="img" aria-label="${Cr[e]} über die Zeit in Stunden" viewBox="0 0 ${n} ${s}">
 ${A}${M}<text x="${l}" y="${s-4}">${y(f)} h</text>${f!==m?`<text x="${i}" y="${s-4}" text-anchor="end">${y(m)} h</text>`:""}</svg>`}function ut(t){return`<select id="metric" aria-label="Messreihe">${Object.entries(Cr).map(([e,r])=>`<option value="${e}" ${t===e?"selected":""}>${r}</option>`).join("")}</select>`}function no(t,e){let r=(a,o,n)=>`<a href="#${a}" class="${t===a?"current":""}">${b(n,17)}${o}</a>`;return`<header class="topbar"><a href="#home" aria-label="Startseite">${he}</a><nav>${r("home","Welten","Earth")}${r("compare","Vergleich","ChartNoAxesCombined")}${r("archive","Archiv","Archive")}</nav>
 <div class="topend"><span class="local"><i></i> ${H?"Im Browser":"Lokal"} · <span id="running-total">${e}</span> aktiv</span>${g("stop","Power","Speichern und beenden","icon quiet")}</div></header>`}var Oe=new Map;async function io(t){let e=t.dataset.seed,r=Number(t.dataset.n),a=e+"-"+r;try{let o=Oe.get(a);if(!o){let s=await Ze("preview",{seed:e,size:r});o=dt(s,r),Oe.size>=20&&Oe.delete(Oe.keys().next().value),Oe.set(a,o)}if(!t.isConnected)return;t.width=t.height=r,t.getContext("2d").drawImage(o,0,0),t.classList.add("ready")}catch{t.setAttribute("aria-label","Vorschau nicht verfügbar")}}var mt;function fo(){mt?.disconnect(),mt=new IntersectionObserver(t=>t.forEach(e=>{e.isIntersecting&&(mt?.unobserve(e.target),io(e.target))})),document.querySelectorAll("canvas.preview").forEach(t=>mt.observe(t))}function Mr(t){return`<span class="status ${t.archived?"":t.speed?"running":t.error?"failed":""}"><i></i>${t.archived?"Archiviert":t.error?"Fehler":t.speed?"Läuft · "+(t.speed<0?"Max":t.speed+"×"):"Pausiert"}</span>`}function Pr(t){let e=t.summary;return`<div><span>${b("UsersRound",15)} Lebend</span><strong>${p(e.alive)}</strong></div><div><span>${b("Sunrise",15)} Zeit</span><strong>${N(e.tick,t.config,!1)}</strong></div><div><span>${b("Activity",15)} Generation</span><strong>${e.generation}</strong></div>`}function po(t){let e=`data-id="${t.id}"`;return`<article class="card" data-world="${t.id}"><a href="#world/${t.id}" class="thumb" aria-label="${v(t.name)} beobachten">
 <canvas class="preview" data-n="${Math.min(t.config.size,512)}" data-seed="${t.seed}" title="${t.config.size>512?"Seed-Vorschau bei 512²":"Startgelände"} · Seed ${t.seed}"></canvas>
 <span id="status-${t.id}">${Mr(t)}</span>
 <span class="corner">${b("ArrowUpRight",19)}</span><div class="card-title"><h2>${v(t.name)}</h2>
 <small>${t.parent?`${b("GitBranch",13)} Von #${t.parent} · `:""}Seed ${t.seed} · ${t.config.size}²</small></div></a>
 <div id="stats-${t.id}" class="card-stats">${Pr(t)}</div>
 <div class="card-commands"><span id="speed-${t.id}">${Lr(t)}</span>
 <a class="button secondary" href="#world/${t.id}">${b("Eye",17)} Öffnen</a>
 <div class="flex-end">${g("copy","Copy","Duplizieren","icon quiet",e)}
 ${g("rename","Pencil","Umbenennen","icon quiet",e)}
 ${t.archived?"":g("archive","Archive","Archivieren","icon quiet",e)}</div></div>
 <div id="error-${t.id}" class="card-error">${v(t.error)}</div></article>`}function Lr(t){return t.archived?g("restore","ArchiveRestore","Reaktivieren","secondary",`data-id="${t.id}"`):g("toggle",t.speed?"Pause":"Play",t.speed?"Pause":"Starten",t.speed?"secondary":"primary",`data-id="${t.id}"`)}function $r(t){D("running-total",String(t.worlds.filter(e=>e.speed).length));for(let e of t.worlds)k("stats-"+e.id)&&(D("stats-"+e.id,Pr(e)),D("status-"+e.id,Mr(e)),D("speed-"+e.id,Lr(e)),D("error-"+e.id,v(e.error)))}function Ar(t,e,r,a){let o=t.worlds.filter(f=>f.speed).length,n=t.worlds.filter(f=>f.archived===(e==="archive")),s=e==="home"&&!n.length,l=`<section class="hero"><div class="intro"><div class="eyebrow"><span></span> Labor für künstliches Leben</div>
 <h1>Deine erste Welt</h1><p>Beobachte, wie Menschen mit begrenztem Wissen überleben, voneinander lernen und ihre Umgebung verändern.</p>
 ${H?`<div class="demo-actions">${g("example","Play","Sofort beobachten","primary large")}${g("create","Plus","Neue Welt","secondary large")}</div><a class="report-link" href="./bericht/">${b("BookOpen",16)} Forschungsbericht öffnen</a>`:g("create","Plus","Neue Welt","primary large")}<div class="legend-line">${b("UsersRound",16)} 100 Menschen <span>·</span> ${b("Map",16)} 512 × 512 Felder</div></div>
 <div class="sample"><canvas class="preview" data-n="512" data-seed="42"></canvas><div class="compass">N<span>↑</span></div>
 <label>${b("Scan",15)} Kartenvorschau &nbsp; / &nbsp; Seed 42</label></div></section>
 <div class="intro-grid">
 <div>${b("Orbit",26)}<h3>Parallel simulieren</h3><p>Wechsle die Welt, während die anderen unabhängig weiterlaufen.</p></div>
 <div>${b("GitBranch",26)}<h3>Verläufe verzweigen</h3><p>Verändere einen Parameter und vergleiche die Folgen ab derselben Stunde.</p></div>
 <div>${b("FlaskConical",26)}<h3>Muster untersuchen</h3><p>Prüfe Beobachtungen in der Chronik und exportiere die Messwerte.</p></div></div>`,d=`<div class="section-head"><div><div class="eyebrow">${e==="compare"?"Forschung":"Simulationsbibliothek"}</div><h1>${e==="home"?"Meine Welten":e==="archive"?"Archiv":"Welten vergleichen"}</h1></div>
 ${e==="home"?g("create","Plus","Neue Welt","primary large"):""}</div>`,i=`<label class="search">${b("Search",17)}<input type="search" id="search-world" placeholder="Welt oder Seed suchen" aria-label="Welt oder Seed suchen"></label>`;D("root",no(e,o)+`<main class="dashboard ${s?"welcome":""}">
 ${s?l:d+(e==="compare"?uo(t,r,a):n.length?`<div class="filter"><span>${n.length} ${n.length===1?"Welt":"Welten"} · ${e==="home"?"Unabhängige Simulationen":"Nur lesbar, bis du sie reaktivierst"}</span>${i}</div><section class="cards">${n.map(po).join("")}</section><p id="no-matches" hidden>Keine passende Welt gefunden.</p>`:`<div class="empty">${b("Archive",34)}<h2>Das Archiv ist leer</h2><p>Archivierte Welten behalten alle Speicherstände und Berichte.</p></div>`)}
 ${H?`<div class="browser-note">${b("Info",16)} <span>Die Simulation läuft auf diesem Gerät. Den Tab zum Weiterlaufen geöffnet lassen. Vor dem Schließen pausieren. Beim Löschen der Websitedaten gehen lokale Welten verloren.</span></div>`:""}<footer class="identity"><span>${b("Database",14)} Lokaler Speicher · ${H?'Browser<span class="offline-label"> · Offline bereit</span>':"SQLite"}</span>${H?'<a class="report-link" href="./bericht/">Forschungsbericht</a>':""}<span>${v(t.model)}</span></footer></main>`),fo();let u=k("search-world");u&&(u.oninput=()=>{let f=u.value.toLowerCase(),m=0;for(let x of n){let w=(x.name+" "+x.seed).toLowerCase().includes(f);document.querySelector('[data-world="'+x.id+'"]').hidden=!w,w&&m++}k("no-matches").hidden=m>0})}function uo(t,e,r){return t.worlds.length?`<div class="compare-picks">${t.worlds.map(a=>`<label class="check"><input type="checkbox" class="choose" value="${a.id}" ${r.has(a.id)?"checked":""}>#${a.id} · ${v(a.name)}</label>`).join("")}</div>
 <section class="box comparison"><div class="row"><h3>Verlauf</h3>${ut(e)}</div><div id="compare-chart"></div></section>
 <section class="box table-wrap" id="compare-table"></section>`:`<div class="empty">${b("ChartNoAxesCombined",33)}<h2>Noch keine Welten</h2><p>Erstelle eine Welt oder einen Zweig für deinen ersten Vergleich.</p>${g("create","Plus","Neue Welt","primary")}</div>`}async function Ue(t,e,r){let a=k("compare-chart");if(!a)return;let o=t.worlds.filter(l=>r.has(l.id));if(!o.length){D("compare-chart","<p>Wähle mindestens eine Welt aus.</p>"),D("compare-table","");return}let n=await Promise.all(o.map(async(l,d)=>{let i=await B("history",{id:l.id,limit:1e3,entire:!0});return(i.at(-1)?.tick??-1)<l.summary.tick&&i.push(l.summary),{data:i,color:Re[d%Re.length],label:l.name}}));if(!a.isConnected)return;a.innerHTML=We(n,e,!0)+`<div class="chart-labels">${n.map(l=>`<span style="--key:${l.color}">${v(l.label)}</span>`).join("")}</div>
 <p class="note">Zeit seit dem Start in Modellstunden. Gesamtverlauf mit bis zu 1.000 Tageswerten je Welt und dem letzten Messwert. Bei langen Reihen bleiben die ersten sieben Tage vollständig. Dazwischen können Spitzen fehlen. Mittelwerte enden mit dem letzten Messpunkt mit Lebenden.</p>`;let s=[["Seed",l=>l.seed],["Felder",l=>l.config.size+"²"],["Ressourcen",l=>p(l.config.resources,2)],["Temperatur",l=>p(l.config.climate,1)+" °C Δ"],["Regen",l=>p(l.config.rainfall,2)],["Kommunikation",l=>l.config.communication?"An":"Aus"],["Gedächtnis",l=>p(l.config.memory,2)],["Lernen",l=>p(l.config.learning,2)],["Vererbung",l=>E(l.config.inheritance)],["Sicht / Gehör",l=>l.config.vision+" / "+l.config.hearing],["Planung",l=>l.config.planning+" h"],["Simuliert",l=>p(l.summary.tick)+" h"],["Start",l=>l.config.population],["Lebend",l=>l.summary.alive],["Geburten",l=>l.summary.totals.births],["Todesfälle",l=>l.summary.totals.deaths],["Gesundheit",l=>l.summary.alive?E(l.summary.health):"–"],["Tausch",l=>l.summary.totals.trades],["Kooperationen",l=>l.summary.totals.joint],["Angriffe",l=>l.summary.totals.attacks],["Lernimpulse",l=>l.summary.totals.learned]];D("compare-table",`<table><thead><tr><th>Messgröße</th>${o.map(l=>`<th><a href="#world/${l.id}">${v(l.name)} ↗</a></th>`).join("")}</tr></thead><tbody>${s.map(([l,d])=>`<tr><th>${l}</th>${o.map(i=>`<td>${d(i)}</td>`).join("")}</tr>`).join("")}</tbody></table>`)}var ie=t=>`<p class="note">${t}</p>`,c=(t,e)=>`<div class="detail"><span>${t}</span><b>${e}</b></div>`,G=(t,e,r="")=>`<div class="row heading"><h3>${b(t,17)}${e}</h3>${r}</div>`,V=(t,e,r="var(--green)",a=E(e))=>`<div class="bar">${c(t,a)}<div><i style="width:${Math.min(100,Math.max(0,e*100))}%;background:${r}"></i></div></div>`,K=t=>`<button class="link" data-act="person" data-person="${t}">#${t}</button>`,Se=(t,e)=>`<button class="link" data-act="locate" data-cell="${t}">${b("MapPin",13)} ${Fe(t,e)}</button>`,U=(t,e,r,a,o=!1)=>`<details data-section="${t}" class="fold" ${o?"open":""}><summary>${e} ${a===void 0?"":`<small>${a}</small>`}</summary>${r||ie("Keine Einträge.")}</details>`;function Br(t,e,r){let a=e.summary,o=a.totals;return`<div class="panel-title"><div><div class="eyebrow">Welt #${t.id}</div><h2>${v(t.name)}</h2></div>${g("rename","Pencil","Umbenennen","icon quiet")}</div>
 <div class="note seed">Seed ${t.seed} · ${t.config.size} × ${t.config.size} Felder</div>
 ${t.parent?`<a href="#world/${t.parent}" class="parent">${b("GitBranch",15)} Abzweig von #${t.parent} · Stunde ${t.fork_tick}</a>`:""}
 ${e.extinct_at!==null?`<div class="alert">${b("Info")}<div>${e.extinct_at===0?"Ohne Startbevölkerung":"Ausgestorben in Stunde "+e.extinct_at}. Die Umwelt bleibt aktiv.</div></div>`:""}
 <section class="summarybox"><div class="row"><div><div class="micro">Bevölkerung</div><strong class="big">${p(a.alive)}</strong> <span class="note">/ ${p(t.config.population)} gestartet</span></div>
 <div class="births"><span>+${p(o.births)} Geburten</span><span>−${p(o.deaths)} Todesfälle</span></div></div>
 ${We([{label:"Lebend",data:r}],"alive")}</section>
 ${a.alive?`${G("HeartPulse","Körperzustand","<small>Mittelwerte</small>")}
 ${V("Gesundheit",a.health)}${V("Energie",a.energy,"#d1e899")}${V("Hunger",a.hunger,"var(--gold)")}${V("Durst",a.thirst,"#86c8f0")}
 <div class="note">${a.critical} über der Hunger- oder Durstschwelle</div>`:""}
 <div class="factgrid">${[["Network","Kontakte",a.ties],["Brain","Fähigkeiten Ø",a.alive?p(a.knowledge,1):"–"],["GitBranch","Generation",a.alive?a.generation:"–"],["Activity","Handlungen",p(o.decisions)]].map(([n,s,l])=>`<div>${b(n,16)}<span>${s}</span><strong>${l}</strong></div>`).join("")}</div>
 ${g("residents","UsersRound","Bewohner ansehen","secondary full")}
 ${U("params","Modellparameter",mo(t))}
 <div class="note caption">${b("Eye",15)} Beobachtermodus · Keine Steuerung der Personen</div>`}function mo(t){let e=t.config;return c("Klima",p(e.climate,1)+" °C Δ")+c("Ressourcen",p(e.resources,2)+"×")+c("Regen",p(e.rainfall,2)+"×")+c("Ufernähe",E(e.shore_bias))+c("Sicht / Gehör",e.vision+" / "+e.hearing)+c("Planung",e.planning+" h")+c("Gedächtnis / Lernen",p(e.memory,2)+" / "+p(e.learning,2))+c("Vererbung / Variation",E(e.inheritance)+" / "+E(e.mutation))+c("Kommunikation",e.communication?"An":"Aus")+c("Jahr",e.days_per_year+" Tage")+c("Autospeichern",e.autosave+" h")+Object.entries(e.ranges).map(([r,[a,o]])=>c(xe[r],p(a,2)+" – "+p(o,2))).join("")}function Ve(t,e,r){let a=e.toLowerCase().trim(),o=t.filter(n=>(n[3]+" #"+n[0]+" "+W[n[2]]).toLowerCase().includes(a));return o.slice(0,r).map(([n,,s,l,d,i])=>`<button class="resident" data-act="person" data-person="${n}"><span class="avatar" style="--hue:${n*127%360}">${l[0]}</span><div><b>${v(l)} <small>#${n}</small></b><small>${p(d,1)} Jahre · ${W[s]}</small></div>
 <span class="vital ${i<.45?"low":""}">${b("HeartPulse",14)} ${E(i)}</span>${b("ChevronRight",16)}</button>`).join("")+(o.length>r?g("more-people","Plus","Mehr anzeigen","secondary full"):"")+(o.length?"":ie("Keine lebende Person gefunden."))}function Na(t){return`<div class="record"><b>${Ct[t.stamp.kind]} #${t.stamp.id}</b><p>${p(t.mass,2)} kg · ${p(t.length,2)} × ${p(t.width,2)} m · ${p(t.heat,1)} °C</p><p>Härte ${E(t.hardness)} · Schärfe ${E(t.sharpness)} · Stabilität ${E(t.stability)} · Haltbarkeit ${E(t.durability)} · Brennbarkeit ${E(t.flammability)} · Leitfähigkeit ${E(t.conductivity)} · Nährwert ${p(t.nutrition,2)} · Tragfähigkeit ${p(t.capacity,2)}</p></div>`}function co(t,e){let r=t.choice,a=t.alternatives[0],o="";if(a){let n=[["Antrieb",r.need-a.need],["Erfahrung",r.learned-a.learned],["Variation",r.variation-a.variation],["geringere gewichtete Kosten",a.need+a.learned+a.variation-a.score-(r.need+r.learned+r.variation-r.score)]],[s,l]=n.sort((d,i)=>i[1]-d[1])[0];o=`<p>Abstand zu „${W[a.action]}“${a.with?" mit #"+a.with:""} · ${p(r.score-a.score,3)}. ${l>0?`Größter Vorteil im direkten Vergleich war ${s} (+${p(l,3)}).`:"Bei Gleichstand galt die Reihenfolge der Optionen."}${r.score-r.variation<a.score-a.variation?" Ohne die Zufallsanteile läge diese Alternative vorn.":""}</p>`}return`<article class="record"><small>${N(t.tick,e.config)} · ${t.considered} Optionen</small>
 <h4>${W[r.action]} ${r.with?K(r.with):""} ${r.at!==null?Se(r.at,e.config.size):""}</h4>
 <p>Ziel war „${St[r.goal]}“. Der höchste Nutzen lag bei ${p(r.score,3)}. Er setzt sich aus Antrieb ${p(r.need,3)}, Erfahrung ${p(r.learned,3)}, gewichteten Kosten ${p(r.need+r.learned+r.variation-r.score,3)} und Variation ${p(r.variation,3)} zusammen.</p>${o}
 <div class="detail"><span>${t.success?"Ausgeführt":"Gescheitert"}</span><b>Rückmeldung ${p(t.reward,3)}</b></div>
 <small>Nächstbeste Alternativen</small>${t.alternatives.map(n=>c(W[n.action]+(n.with?" #"+n.with:""),p(n.score,3))).join("")}</article>`}var xo={Location:"Ortsangabe",Need:"Bitte",Offer:"Angebot",Danger:"Warnung",Person:"Person",Observation:"Beobachtung",Past:"Erlebnis",Intent:"Absicht",Technique:"Vorgehensweise",Threat:"Drohung",Refusal:"Ablehnung"};function Tr(t,e,r,a){let o=e.body,n=t.config,s=e.memory,l=o.age_hours/(24*n.days_per_year),d=i=>[...i].reverse().map(u=>`<div class="record">${c(W[u.action]+(u.with?" "+K(u.with):""),Se(u.cell,n.size))}<p>Stunde ${u.tick} · Gewicht ${p(u.weight,2)} · Gefühl ${p(u.feeling,2)} · ${u.repeats}×</p></div>`).join("");return`<div class="row"><button class="link" data-act="residents">${b("ArrowLeft",15)} Bewohner</button>${g("overview","X","Schließen","icon quiet")}</div>
 <div class="person-head"><div class="avatar" style="--hue:${e.id*127%360}">${e.name[0]}</div><div><h2>${v(e.name)} <small>#${e.id}</small></h2>
 <small>${p(l,1)} Jahre · Generation ${e.generation}</small></div></div>
 <div class="row person-tools">${Se(e.position,n.size)}${g("follow","Focus",r?"Verfolgung lösen":"Kamera folgen lassen",r?"primary":"secondary")}</div>
 <div class="task"><small>Aktuelle Tätigkeit</small><h3>${W[e.action]}</h3>
 ${e.decisions.length?`<span>${St[e.decisions.at(-1).choice.goal]}</span>`:"<span>Erste Entscheidung steht aus</span>"}</div>
 ${V("Gesundheit",o.health)}${V("Energie",o.energy,"#d1e899")}${V("Hunger",o.hunger,"var(--gold)")}${V("Durst",o.thirst,"#86c8f0")}
 ${c("Körpertemperatur",p(o.temperature,1)+" °C")}${c("Verletzungen",E(o.injury))}
 ${c("Eltern",e.parents[0]?e.parents.map(i=>i?K(i):"–").join(" · "):"Startbevölkerung")}
 ${Dr(a,e.id)}
 ${e.gestation?c("Geburt frühestens",N(e.gestation.due,n)):""}${l<2?c("Letzte Betreuung","Stunde "+e.last_care):""}
 ${U("decisions","Entscheidungen und Gründe",e.decisions.slice().reverse().map(i=>co(i,t)).join(""),e.decisions.length)}
 ${U("genome","Körper und Persönlichkeit",Object.entries(e.genome).map(([i,u])=>c(xe[i],p(u,2))).join(""))}
 ${U("inventory","Inventar",e.inventory.map(Na).join(""),e.inventory.length)}
 ${U("skills","Fähigkeiten",s.skills.map(i=>`<div class="record">${V(W[i.action],i.level)}<p>${i.practice}× erprobt · ${i.witnessed} Lernimpulse · Erwartung ${p(i.expected,2)} ${i.source?" · zuletzt von "+K(i.source):""}</p></div>`).join("")+c("Werkzeugversuche",e.tools.samples),s.skills.length)}
 ${U("places","Bekannte Orte",s.places.map(i=>`<div class="record">${c(Ct[i.resource],Se(i.cell,n.size))}<small>Stunde ${i.tick} · Sicherheit ${E(i.confidence)} · ${i.reported_by?"von "+K(i.reported_by):"selbst gesehen"}</small></div>`).join(""),s.places.length)}
 ${U("relations","Beziehungen",e.social.relations.map(i=>`<div class="record">${c(K(i.peer)+" · "+i.encounters+" Kontakte",p(i.trust,2)+" Vertrauen")}<p>Furcht ${E(i.fear)} · Letzter Kontakt h ${i.last}</p></div>`).join(""),e.social.relations.length)}
 ${U("messages","Mitteilungen",e.social.inbox.slice().reverse().map((i,u)=>{let f=typeof i.content=="string"?i.content:Object.keys(i.content)[0];return`<div class="record">${c("h "+p(i.tick)+" · "+xo[f],i.accepted?"Akzeptiert":"Verworfen")}<p>${K(i.from)} ${v(a.messages[e.social.inbox.length-1-u])}.</p></div>`}).join(""),e.social.inbox.length)}
 ${U("short","Kurzzeitgedächtnis",d(s.short),s.short.length)}
 ${U("long","Langzeitgedächtnis",d(s.long),s.long.length)}`}function Dr(t,e){return`${t.children.length?c("Kinder",t.children.map(K).join(" · ")):""}${g("biography","BookOpen","Chronik dieser Person","secondary full",`data-person="${e}"`)}`}function Rr(t,e,r){return e?`<button class="link" data-act="residents">${b("ArrowLeft",14)} Bewohner</button><h2>${v(r.person_name)} #${e.id}</h2>
 <p>Verstorben · ${N(e.died,t.config)}</p>
 ${c("Modellursache",Mt[e.cause]||"–")}${c("Alter",p(e.final_age||0,1)+" Jahre")}${c("Letzter Ort",Se(e.last_cell,t.config.size))}
 ${c("Generation",e.generation)}${e.parents?c("Eltern",e.parents.map(K).join(" · ")):""}
 ${Dr(r,e.id)}${G("Brain","Fähigkeiten beim Tod")}${e.lost.map(a=>W[a]).join(", ")||"Keine über der Schwelle."}
 ${G("Activity","Erfolgreiche Handlungen")}${Ge(e.successes,W)}`:ie("Person nicht gefunden.")}var ho={Ocean:"Meer",Lake:"See",River:"Fluss",Coast:"Küste",Grass:"Grasland",Forest:"Wald",Mountain:"Gebirge",Steppe:"Steppe",Alpine:"Hochgebirge"};function zr(t,e,r){let a=e.tile,o=e.heat;return`<div class="row">${G("MapPin","Feld "+Fe(e.cell,t.config.size))}${g("overview","X","Schließen","icon quiet")}</div><h2>${ho[a.biome]}</h2>
 ${c("Lufttemperatur",p(e.air,1)+" °C")}${c("Niederschlagsindex",p(e.rain,2))}${c("Höhe",a.height)}${c("Süßwasser erreichbar",e.water?"Ja":"Nein")}
 ${V("Bodenfruchtbarkeit",a.fertility/255)}${V("Nutzungsschäden",a.wear/255,"var(--gold)")}
 ${G("Leaf","Vorräte")}${V("Nahrung",a.food/255,"#efcf72",String(a.food))}${V("Holz",a.wood/255,"#97cb7d",String(a.wood))}${V("Stein",a.stone/255,"#adbac0",String(a.stone))}
 ${e.site?.pile?G("SquareStack","Stapel")+Na(e.site.pile):""}${e.site?.loose.length?G("Backpack","Abgelegte Objekte")+e.site.loose.map(Na).join(""):""}
 ${G("History","Seit Beginn")}${c("Ankünfte",o?.moves||0)}${c("Entnommene Einheiten",o?.extracted||0)}${c("Konflikte",o?.conflicts||0)}${c("Todesfälle",o?.deaths||0)}
 ${G("UsersRound","Personen auf dem Feld")}${Ve(r.people.filter(n=>n[1]===e.cell),"",1/0)}`}function Ge(t,e){return Object.entries(t).sort((r,a)=>a[1]-r[1]).map(([r,a])=>c(e[r]||v(r),p(a))).join("")||ie("Noch keine Messung.")}function Fr(t,e,r,a){let o=Object.values(e.findings),n=t.summary.totals;return`${G("FlaskConical","Forschung",`<small>${v(e.analysis)}</small>`)}
 <div class="summarybox">${ut(a)}${We([{label:"Verlauf",data:r}],a)}<div class="note">Modellstunden · bis zu 500 Tageswerte und aktueller Stand. Mittelwerte nur bei lebender Bevölkerung.</div></div>
 <div class="row exports">${g("csv","Download","Personen-CSV","secondary")}${g("json","Download","Bericht-JSON","secondary")}</div>
 ${G("Network","Muster",`<small>${o.length} Schwellen erreicht</small>`)}
 ${o.map(s=>`<div class="record finding"><small>Stunde ${s.tick}</small><h4>${v(s.rule)}</h4><p>${v(s.evidence)}</p><p class="caution">${v(s.limit)}</p></div>`).join("")||ie("Bisher hat kein beobachtetes Muster die festgelegten Schwellen erreicht.")}
 ${G("Activity","Beobachtete Folgen")}
 ${c("Spitzenbevölkerung",e.peak)}${c("Personenstunden",p(e.person_hours))}${c("Höchste Generation",e.peak_generation)}
 ${c("Freiwillige Übergaben",p(n.gifts))}${c("Angebote / Tausch",p(n.offers)+" / "+p(n.trades))}
 ${c("Gemeinsame Ernten",p(n.joint))}${c("Hilfe / Betreuung",p(n.aid)+" / "+p(n.care))}
 ${c("Angriffe / Wegnahmen",p(n.attacks)+" / "+p(n.thefts))}${c("Mitteilungen",p(n.messages))}
 ${c("Lernimpuls mit späterer Praxis",e.chain_count)}${c("Längstes stabiles Netz",e.group_days+" Tage")}
 ${U("actions","Entscheidungen",Ge(e.counts,W))}
 ${U("causes","Todesursachen",Ge(e.causes,Mt))}
 ${U("skills","Wissen am letzten Tagesende",Ge(e.skills,W))}
 ${U("losses","Wissensverluste in der Population",ie("Zahl der Tageswechsel von mindestens einer Person mit Kenntnisstand ≥ 0,20 auf keine.")+Ge(e.losses,W))}
 ${U("dyads","Häufige Kontakte",e.pairs.map(s=>c(K(s.low)+" ↔ "+K(s.high),s.exchange.count+" Tausch · "+s.joint.count+" Ernten")).join(""))}
 ${G("Database","Auf Datenträger")}${c("Speicherstände",ze(e.size[0]))}${c("Chronik",ze(e.size[1]))}${c("Tageswerte",ze(e.size[2]))}
 ${ie("Alle Befunde gelten für dieses Modell. Die Kriterien stehen in docs/EMERGENZ.md.")}`}function Er(t,e,r,a,o,n,s,l,d,i){let u=["Geburt","Tod","Abstammung","Muster","Kooperation","Tausch","Übergabe","Konflikt","Hilfe","Betreuung","Nachwuchs","Abwehr","Lernen","Wissen","Mitteilung","Material","Versorgung","Bewegung","Eingriff"];return`${G("BookOpen","Weltchronik")}<div class="segments">${["Tag","Jahr","Jahrhundert"].map((f,m)=>{let x=["day","year","century"][m];return`<button data-act="period" data-value="${x}" class="${x===o?"active":""}">${f}</button>`}).join("")}</div>
 <div class="report"><div class="row">${g("prev-period","ChevronLeft","Vorheriger Zeitraum","icon quiet",e.from===0?"disabled":"")}
 <small>${N(e.from,t.config,!1)} – h ${e.to}</small>${g("next-period","ChevronRight","Nächster Zeitraum","icon quiet",n===null?"disabled":"")}</div><p>${v(e.text)}</p></div>
 <div class="row heading"><h3>Einträge</h3><select id="kind" aria-label="Chronik filtern"><option value="">Alle Ereignisse</option>${u.map(f=>`<option ${a===f?"selected":""}>${f}</option>`).join("")}</select></div>
 ${i?g("without-person","X","Person #"+i+" · Filter lösen","secondary full"):""}
 <div class="chronicle-options">
 <label class="check"><input type="checkbox" id="only-period" ${l?"checked":""}> Nur Berichtszeitraum</label>
 <div class="inline"><input aria-label="Zur Modellstunde" id="jump-hour" type="number" min="0" max="${t.summary.tick}" placeholder="Modellstunde" required>${g("jump-hour","ArrowRight","Zum Zeitraum","icon")}</div>
 <div class="row">${g("oldest","History","Älteste zuerst",d&&!s?"primary":"secondary")}${g("latest","RefreshCw","Neueste zuerst",!d&&!s?"primary":"secondary")}</div>
 </div>
 <div class="timeline">${r.map(f=>`<article class="event" data-kind="${v(f.kind)}"><small>${N(f.tick,t.config)} · #${f.seq}</small><h4>${v(f.kind)} ${f.kind!=="Eingriff"?Se(f.cell,t.config.size):""}</h4><p>${v(f.text)}</p>
 ${f.uncertainty?`<p class="caution">${v(f.uncertainty)}</p>`:""}
 ${f.people.length?`<div>Personen ${f.people.slice(0,12).map(K).join(" ")}</div>`:""}
 ${f.prior.length?`<div>Frühere Einträge ${f.prior.slice(0,6).map(m=>`<button class="link" data-act="prior" data-seq="${m}">#${m}</button>`).join(" ")}</div>`:""}</article>`).join("")||ie("Keine passenden Einträge.")}</div>
 ${r.length===40?g("older","History",d?"Neuere Ereignisse":"Ältere Ereignisse","secondary full"):""}`}function qr(t,e){return`${G("Save","Speicherstände")}${t.archived?"":g("save","Plus","Momentaufnahme","primary full")}
 ${ie("Jeder Stand kann als eigener Zweig fortgesetzt werden. Acht automatische Stände, der letzte Pausenstand und alle manuellen Stände bleiben erhalten.")}
 ${e.map(r=>`<div class="record saveitem"><div class="row"><small>${N(r.tick,t.config)}</small><small>${ze(r.size)}</small></div><h4>${v(r.label)}</h4>
 <small>${v(r.created)} UTC · #${r.id}</small>
 ${g("branch","GitBranch","Ab hier verzweigen","secondary full",`data-save="${r.id}" data-tick="${r.tick}"`)}</div>`).join("")}`}var re="home",J="overview",Y,O=null,L=null,Q=null,ge="alive",ht=[],Xa=-100,Za=0,pe=!1,ja=!1,ct=!1,T=0,Ne="",$e=50,je="",X=null,Ae=null,Ke="day",Ie=null,_a=[],Ja="",Qa="",Hr=0,Me=0,Ya=1,Xe,Be=!1,Pe=!1,Z=0,oe=new Set,ue=k("root"),Wr=()=>matchMedia("(min-width: 861px)").matches;function go(){k("watch")?.classList.remove("hidden-panel")}function Ce(t,e=!0,r){J=t,T++,Me=0,e&&go(),L&&t!=="person"&&t!=="site"&&(L.selection=null,L.cell=null,L.follow=!1,L.draw()),document.querySelectorAll("[data-panel]").forEach(o=>o.classList.toggle("active",o.dataset.panel===t));let a=k("panel");a&&(a.scrollTop=0,a.innerHTML='<div class="loading">Lade …</div>'),t==="residents"&&(Ne="",$e=50,D("panel",`<div class="row heading"><h2>Bewohner</h2>${g("overview","X","Schließen","icon quiet")}</div>
    <label class="search">${b("Search",16)}<input type="search" id="person-search" placeholder="Name, Nummer oder Tätigkeit" aria-label="Bewohner suchen"></label>
    <div id="resident-list"></div>`)),t==="chronicle"&&(X=null,Ae=null,je="",Xe=r,Be=!1,Pe=!1,Z=0),R()}function Or(t,e,r=!1){L&&(L.select(t,e,r),Ce(t!==null?"person":"site"))}function bo(t){let e=Y.worlds.map(r=>`<option value="${r.id}" ${r.id===t.id?"selected":""}>${v(r.name)} · #${r.id} ${r.archived?" (Archiv)":r.speed?" ●":""}</option>`).join("");return`<main class="watch ${Wr()?"":"hidden-panel"}" id="watch">
 <header class="watchbar">
 ${se?`<div class="world-nav guest-title">${lt}<b>${v(t.name)}</b></div>`:`<div class="world-nav"><a class="button icon quiet" href="#home" title="Alle Welten" aria-label="Alle Welten">${b("ArrowLeft",20)}</a><a href="#home" class="mark" aria-label="GENESIS">${lt}</a><select id="switch" aria-label="Welt wechseln">${e}</select></div>`}
 <div class="controls" id="controls"></div>
 <div class="utilities"><span class="hz" id="hz"></span>${t.archived?g("restore","ArchiveRestore","Reaktivieren","secondary"):g("save","Save","Speichern","secondary")}
 ${H||se?"":g("mobile","Smartphone","Am Handy beobachten","icon quiet")}${g("copy","Copy","Duplizieren","icon quiet")}${g("panel","PanelRight","Seitenleiste umschalten","icon")}</div>
 </header>
 <section class="workspace"><section class="map" aria-label="Weltkarte">
 <canvas id="world-map" tabindex="0" aria-label="Karte. Ziehen oder Pfeiltasten zum Bewegen, Mausrad oder Plus und Minus zum Zoomen."></canvas>
 <div class="map-info"><div id="clock" class="glass"></div><div class="layer glass">${b("Layers",17)}<select id="layer" aria-label="Kartenansicht">${Object.entries(_e).map(([r,a])=>`<option value="${r}">${a}</option>`).join("")}</select><button class="icon quiet key-trigger" popovertarget="legend" aria-label="Kartenlegende" title="Kartenlegende">${b("Info",16)}</button></div></div>
 <div popover id="legend" class="map-legend glass"><button class="icon quiet" popovertarget="legend" popovertargetaction="hide" aria-label="Legende schließen">${b("X",16)}</button><div id="legend-content"></div></div>
 <div class="zoom glass">${g("in","Plus","Vergrößern","icon quiet")}<span id="map-zoom">1×</span>${g("out","Minus","Verkleinern","icon quiet")}${g("fit","Scan","Gesamtansicht","icon quiet")}</div>
 <div class="map-footer"><div class="glass"><span id="map-coords">${t.config.size} × ${t.config.size}</span><span id="layer-hint">${De.land}</span></div>
 <button class="glass" data-act="residents">${b("UsersRound",16)}<b id="population">${t.summary.alive}</b></button></div>
 <div class="map-error" id="map-error"></div></section>
 <aside class="inspector"><nav class="tabs">
 ${[["overview","Earth","Welt"],["residents","UsersRound","Personen"],["chronicle","BookOpen","Chronik"],["research","FlaskConical","Forschung"],["saves","History","Stände"]].map(([r,a,o])=>`<button data-panel="${r}" class="${r==="overview"?"active":""}">${b(a,17)}${o}</button>`).join("")}
 ${g("panel","X","Karte vergrößern","icon quiet close-mobile")}</nav>
 <div id="panel" class="panel"><div class="loading">Daten werden geladen …</div></div></aside></section></main>`}function vo(t){let e=t.archived?"disabled":"",r=String(t.speed)+"-"+t.archived;se?D("controls",`<span class="live-guest">${b("Eye",15)} Nur lesen · ${t.speed?t.speed<0?"Max":t.speed+"×":"Pausiert"}</span>`):Ja!==r&&(Ja=r,D("controls",g("toggle",t.speed?"Pause":"Play",t.speed?"Pausieren":"Starten","icon primary",e)+g("step","StepForward","Einzelschritt","icon quiet",t.speed?"disabled":e)+`<div class="segments">${[1,5,20,100,-1].map(o=>`<button data-act="speed" data-value="${o}" ${e} class="${o===t.speed?"active":""}">${o<0?"Max":o+"×"}</button>`).join("")}</div>`)),D("hz",t.archived?"Archiv":t.speed?p(t.hz,1)+" h/s":"Pausiert");let a=t.time;D("clock",`${b(a.light>.2?"Sun":"Moon",18)}<div><b>${pr[a.season]} · ${Pt(a.hour)}</b><small>Jahr ${a.year} · Tag ${a.day} · ${p(a.tick)} h</small></div>`),D("population",p(t.summary.alive)),D("map-error",v(t.error))}function xt(t){let e=k("panel");if(!e)return;let r=e.scrollTop,a=new Map(Array.from(e.querySelectorAll("details"),o=>[o.dataset.section,o.open]));e.contains(document.activeElement)&&["INPUT","SELECT"].includes(document.activeElement?.tagName||"")||e.dataset.key===String(T)&&e.innerHTML===t||(e.dataset.key=String(T),e.innerHTML=t,e.querySelectorAll("details").forEach(o=>{a.has(o.dataset.section)&&(o.open=a.get(o.dataset.section))}),e.scrollTop=r)}async function wo(t,e,r){if(J==="residents"){D("resident-list",Ve(e.people,Ne,$e));return}if(J==="person"){e.person?xt(Tr(t,e.person,!!L?.follow,e)):e.life&&xt(Rr(t,e.life,e));return}if(J==="site"){e.site&&xt(zr(t,e.site,e));return}let a="",o=t.id;if(J==="overview"||J==="research"){if(Math.floor(Xa/24)!==Math.floor(e.time.tick/24)||!ht.length){let s=await B("history",{id:o,entire:!0,limit:500});if(r!==T)return;ht=s,Xa=e.time.tick}let n=ht.slice();e.time.tick>(n.at(-1)?.tick??-1)&&n.push(e.summary),a=J==="overview"?Br(t,e,n):Fr(e,await B("analysis",{id:o}),n,ge)}else if(J==="saves")a=qr(t,await B("saves",{id:o}));else if(J==="chronicle"){let n=await B("report",{id:o,period:Ke,at:Ae});if(r!==T)return;let s={after:Z,ascending:Pe,person:Xe,...Be?{from:n.from?n.from+1:0,through:n.to}:{}},l=await B("events",{id:o,before:X,kind:je,filter:s,limit:40});if(r!==T)return;_a=l,Ie=n,a=Er(t,n,l,je,Ke,Ae,X!==null||Z>0,Be,Pe,Xe)}r===T&&xt(a)}async function R(t=!0){if(!O||!L||pe)return;if(ja){ct=ct||t;return}ja=!0;let e=T,r=L,a=O;try{let o=await B("frame",{id:a.id,layer:r.layer,person:r.selection,cell:r.cell});if(e!==T||r!==L)return;let n=o.time.tick!==Q?.time.tick||o.speed!==Q?.speed;if(Q=o,a.summary=o.summary,a.speed=o.speed,a.hz=o.hz,vo(o),(n||t)&&await r.update(o),e!==T)return;let s=performance.now();(t||Me===0||n&&s-Me>(J==="person"?350:850))&&(Me=s,await wo(a,o,e))}catch(o){e===T&&le(o)}finally{ja=!1,ct&&(ct=!1,R())}}async function Le(){let t=++T;if(L?.destroy(),L=null,O=null,Q=null,Ja="",ht=[],Xa=-100,Me=0,Qa="",pe)return;let[e,r]=location.hash.slice(1).split("/");if(se&&(e!=="world"||!r||!location.hash.split("/")[2])){ue.innerHTML=`<div class="empty ended">${he}<h2>Leselink fehlt</h2><p>Scanne den aktuellen QR-Code auf dem Computer.</p></div>`;return}re=e==="compare"||e==="archive"||e==="world"?e:"home";let a=await B("catalog");if(T===t)if(Y=a,Za=Date.now(),window.scrollTo(0,0),re==="world"){if(O=Y.worlds.find(o=>o.id===Number(r))||null,!O){location.hash="home";return}document.title=O.name+" · GENESIS",J="overview",Ya=O.speed||1,ue.innerHTML=bo(O),L=new pt(k("world-map"),O,Or,()=>{Me=0,R()}),await R()}else document.title="GENESIS · The Emergence Project",oe.size||a.worlds.slice(0,3).forEach(o=>oe.add(o.id)),Ar(a,re,ge,oe),Qa=Ur(a),re==="compare"&&await Ue(a,ge,oe)}var Ur=t=>JSON.stringify(t.worlds.map(e=>[e.id,e.name,e.archived]));async function Gr(){if(pe||re==="world"||!Y||k("modal").open)return;let t=await B("catalog");if(!(pe||O||location.hash.startsWith("#world/"))){if(Y=t,Ur(t)!==Qa){await Le();return}$r(t),re==="compare"&&await Ue(t,ge,oe)}}async function Ka(t){oe.add(t),location.hash="world/"+t}function yo(t){if(!Ie||!O)return;let e=Ke==="day"?24:O.config.days_per_year*24*(Ke==="year"?1:100);Ae=t<0?Math.max(1,Ie.from):Ie.to+e>=O.summary.tick?null:Ie.to+e}async function ko(t){if(!Y||pe)return;if(t.dataset.panel){Ce(t.dataset.panel);return}let e=t.dataset.act,r=t.dataset.value||"";if(e==="example"&&H){let s=t;s.disabled=!0,s.textContent="Erzeuge Welt …";try{let l=await B("create",{name:"Morgenrot",config:{seed:"42"}});await B("speed",{id:l.id,speed:1}),await Ka(l.id)}finally{s.disabled=!1,s.textContent="Sofort beobachten"}return}if(e==="create"){gr(Y.defaults,Ka);return}if(e==="stop"){Ia("GENESIS beenden","Alle laufenden Welten werden gespeichert und pausiert. Danach kannst du den Tab schließen.","Speichern und beenden",async()=>{await B("stop"),pe=!0,ue.innerHTML=`<div class="empty ended">${he}<h2>Alle Welten gespeichert</h2><p>Du kannst den Tab jetzt schließen. ${H?"Lade die Seite zum Fortsetzen neu.":"Starte GENESIS zum Fortsetzen erneut."}</p></div>`});return}let a=t.dataset.id?Y.worlds.find(s=>s.id===Number(t.dataset.id)):O;if(!a)return;let o=a.id;if(e==="mobile"&&!se&&!H){await wr(a);return}if(e==="archive"){Ia("Welt archivieren",a.name+" wird gespeichert und pausiert. Du kannst sie im Archiv jederzeit reaktivieren.","Archivieren",async()=>{await B("archive",{id:o,archived:!0}),await Le()});return}if(e==="restore"){await B("archive",{id:o,archived:!1}),re==="archive"?location.hash="home":await Le();return}if(e==="copy"||e==="branch"){br(a,e==="copy"?null:Number(t.dataset.save),Number(t.dataset.tick)||0,Ka);return}if(e==="rename"||e==="save"){vr(a,e==="rename",async()=>{e==="rename"?await Le():(Ce("saves"),await R())});return}if(e==="speed"||e==="toggle"||e==="step"){if(e==="step")await B("step",{id:o});else{let s=e==="toggle"?a.speed?0:O?Ya:1:Number(r);s&&(Ya=s),await B("speed",{id:o,speed:s})}O?await R():await Gr();return}if(!L||!Q)return;let n=L.camera;switch(e){case"panel":k("watch").classList.toggle("hidden-panel");break;case"in":case"out":n.zoom(e==="in"?1.5:1/1.5);break;case"fit":L.follow=!1,n.reset(),await R();break;case"overview":case"residents":Ce(e);break;case"more-people":$e+=75,D("resident-list",Ve(Q.people,Ne,$e));break;case"person":Or(Number(t.dataset.person),null,!0);break;case"locate":L.follow=!1,L.center(Number(t.dataset.cell)),L.cell=Number(t.dataset.cell),L.draw(),Wr()||k("watch").classList.add("hidden-panel"),await R();break;case"follow":L.follow=!L.follow,L.follow&&Q.person&&L.center(Q.person.position),await R();break;case"biography":Ce("chronicle",!0,Number(t.dataset.person));break;case"without-person":Xe=void 0,X=null,Z=0,T++,await R();break;case"period":Ke=r,Ae=null,X=null,Z=0,T++,await R();break;case"prev-period":case"next-period":yo(e==="prev-period"?-1:1),X=null,Z=0,T++,await R();break;case"jump-hour":{let s=k("jump-hour");if(!s.reportValidity())return;Ae=Number(s.value),Be=!0,X=null,Z=0,T++,await R();break}case"prior":case"older":case"latest":case"oldest":e==="prior"&&(je="",Xe=void 0,Be=!1,Pe=!1,X=Number(t.dataset.seq)+1,Z=0),e==="older"&&(Pe?Z=_a.at(-1)?.seq??0:X=_a.at(-1)?.seq??null),(e==="latest"||e==="oldest")&&(Pe=e==="oldest",X=null,Z=0),T++,await R(),k("panel").scrollTop=0;break;case"csv":case"json":await dr(o,e);break}}ue.addEventListener("click",t=>{let e=t.target.closest("button");!e||e.hasAttribute("disabled")||ko(e).catch(le)});ue.addEventListener("change",t=>{let e=t.target;if(e.id==="switch"){location.hash="world/"+e.value;return}if(e.id==="layer"&&(T++,L?.setLayer(e.value),R()),e.id==="kind"&&(je=e.value,X=null,Z=0,T++,e.blur(),R()),e.id==="only-period"&&(Be=e.checked,X=null,Z=0,T++,e.blur(),R()),e.id==="metric"&&(ge=e.value,e.blur(),re==="world"?(T++,R()):Ue(Y,ge,oe).catch(le)),e.classList.contains("choose")){let r=Number(e.value);t.target.checked?oe.add(r):oe.delete(r),Ue(Y,ge,oe).catch(le)}});ue.addEventListener("input",t=>{let e=t.target;e.id==="person-search"&&Q&&(Ne=e.value,$e=50,D("resident-list",Ve(Q.people,Ne,$e)))});window.addEventListener("keydown",t=>{re!=="world"||k("modal").open||["INPUT","SELECT","BUTTON","A"].includes(t.target.tagName)||(!se&&t.key===" "&&(t.preventDefault(),ae('[data-act="toggle"]').click()),t.key==="Escape"&&Ce("overview"))});window.addEventListener("hashchange",()=>{Le().catch(le)});setInterval(()=>{!Y||pe||document.hidden||(re==="world"?(Q?.speed||Date.now()-Hr>1200)&&(Hr=Date.now(),R(!1)):Date.now()-Za>2e3&&(Za=Date.now(),Gr().catch(le)))},165);document.addEventListener("visibilitychange",()=>{!document.hidden&&!pe&&R()});H&&(ue.innerHTML=`<div class="empty ended">${he}<h2>Simulation wird geladen …</h2><p>Rust-Kern und lokale Welten werden geöffnet.</p><a class="report-link" href="./bericht/">Zum Forschungsbericht</a></div>`);Le().catch(t=>{le(t),ue.innerHTML=`<div class="empty ended">${he}<h2>${H?"Browserkern nicht verfügbar":se?"Leselink nicht verfügbar":"Lokaler Dienst nicht erreichbar"}</h2><p>${v(t instanceof Error?t.message:"Bitte erneut laden.")}</p>${H?'<a class="report-link" href="./bericht/">Zum Bericht</a>':""}</div>`});H&&"serviceWorker"in navigator&&navigator.serviceWorker.register("./sw.js",{scope:"./",updateViaCache:"none"}).then(()=>navigator.serviceWorker.ready).then(()=>{document.body.classList.add("ready-offline")}).catch(()=>{});})();
