"use strict";(()=>{var yt=null;function kt(){return yt||(yt=new Promise((t,e)=>{let r=indexedDB.open("genesis-worlds-v1",1);r.onupgradeneeded=()=>{let a=r.result;a.createObjectStore("worlds",{keyPath:"id",autoIncrement:!0}),a.createObjectStore("saves",{keyPath:"id",autoIncrement:!0}).createIndex("world","world"),a.createObjectStore("states"),a.createObjectStore("events",{keyPath:["world","seq"]}),a.createObjectStore("days")},r.onerror=()=>e(r.error),r.onblocked=()=>e(Error("Speicher blockiert. Andere GENESIS-Tabs schließen.")),r.onsuccess=()=>{r.result.onversionchange=()=>r.result.close(),t(r.result)}})),yt}var St=t=>new Promise((e,r)=>{t.onsuccess=()=>e(t.result),t.onerror=()=>r(t.error)});var _r=(t,e=0,r=Number.MAX_SAFE_INTEGER)=>IDBKeyRange.bound([t,e],[t,r]);async function rr(){let t=await kt();return(await St(t.transaction("worlds").objectStore("worlds").getAll())).reverse()}async function or(t){let e=await kt();return(await St(e.transaction("saves").objectStore("saves").index("world").getAll(t))).reverse()}async function sr(t){let e=await kt();return St(e.transaction("days").objectStore("days").getAll(_r(t)))}function lr(t,e,r){let a=t.length-1;if(t.length<=e||!r||e<2)return t.slice(-e);let o=e>=12?7:0;return Array.from({length:e},(n,s)=>t[s<o?s:o+Math.floor((s-o)*(a-o)/(e-1-o))])}var J=new Map,ve,nr,Qr=document.querySelector('meta[name="build"]')?.content||"1",we=class{worker;status;used=Date.now();counter=0;requests=new Map;failed=!1;constructor(){this.worker=new Worker("./worker.js?v="+Qr),this.worker.onmessage=({data:e})=>{if(e.status){this.status=e.status;return}let r=this.requests.get(e.seq);r&&(this.requests.delete(e.seq),e.error?r.fail(Error(e.error)):r.ok(e.result))},this.worker.onerror=()=>{this.failed=!0,this.close()}}ask(e,r){return this.used=Date.now(),new Promise((a,o)=>{if(this.failed){o(Error("Browserkern unterbrochen. Seite bitte neu laden."));return}let n=++this.counter;this.requests.set(n,{ok:s=>a(s),fail:o}),this.worker.postMessage({seq:n,op:e,args:r})})}idle(){return!this.requests.size&&!this.status?.speed&&!this.status?.error&&Date.now()-this.used>45e3}close(){this.worker.terminate();for(let e of this.requests.values())e.fail(Error("Browserprozess beendet."));this.requests.clear()}},Yr,dr;function eo(){return navigator.locks?Yr??=new Promise((t,e)=>{navigator.locks.request("genesis-welten-v1",{ifAvailable:!0},async r=>{if(!r){e(Error("GENESIS ist in einem anderen Tab geöffnet. Schließe ihn und lade diese Seite neu."));return}t(),await new Promise(a=>{dr=a})}).catch(e)}):Promise.resolve()}function ir(t){let e=J.get(t);return e||(e=new we,J.set(t,e)),e}var fr=!1;function to(){fr||(fr=!0,setInterval(()=>{for(let[t,e]of J)e.idle()&&(e.close(),J.delete(t));ve?.idle()&&(ve.close(),ve=void 0)},1e4),document.addEventListener("visibilitychange",()=>{if(document.hidden)for(let[t,e]of J)e.status?.speed&&e.ask("mark",{id:t}).catch(()=>{})}),window.addEventListener("pageshow",t=>{t.persisted&&location.reload()}))}async function ao(t,e){to(),await eo();let r=Number(e.id);if(t==="catalog")return nr??=(ve??=new we).ask("defaults",{}),{worlds:(await rr()).map(o=>({...o,...J.get(o.id)?.status})),model:"genesis-0.1.1",defaults:await nr};if(t==="stop"){await Promise.all([...J].map(([a,o])=>o.ask("shutdown",{id:a})));for(let a of J.values())a.close();return J.clear(),ve?.close(),dr?.(),{stopped:!0}}if(t==="preview")return(ve??=new we).ask(t,e);if(t==="create"||t==="branch"){t==="branch"&&!e.save&&(e={...e,save:await ir(r).ask("mark",{id:r})});let a=new we;try{let o=await a.ask(t,e);return J.set(o.id,a),o}catch(o){throw a.close(),o}}return t==="saves"?or(r):t==="history"&&!J.has(r)?lr(await sr(r),Number(e.limit??240),!!e.entire):ir(r).ask(t,e)}async function pr(t,e){let r=await ao(t,e);if(r instanceof Uint8Array){let a=t==="export"?e.format==="csv"?"text/csv":"application/json":"application/octet-stream";return new Response(r.buffer,{headers:{"Content-Type":a}})}return Response.json(r)}var H=document.body.classList.contains("portable"),Q=document.body.classList.contains("guest");async function Ct(t,e={}){if(H)return pr(t,e);let r=await fetch("/api",{method:"POST",headers:{"Content-Type":"application/json","X-Genesis":"1",...Q?{"X-Genesis-Key":location.hash.split("/")[2]||""}:{}},body:JSON.stringify({op:t,...e})});if(!r.ok){let a=await r.json().catch(()=>({}));throw new Error(a.error||"Lokaler Dienst nicht erreichbar")}return r}async function k(t,e={}){return(await Ct(t,e)).json()}async function Je(t,e){return new Uint8Array(await(await Ct(t,e)).arrayBuffer())}async function ur(t,e){let r=await(await Ct("export",{id:t,format:e})).blob(),a=document.createElement("a");a.href=URL.createObjectURL(r),a.download=`genesis-${t}.${e}`,a.click(),setTimeout(()=>URL.revokeObjectURL(a.href),3e4)}var W={Observe:"Beobachten",Explore:"Erkunden",Approach:"Annähern",Follow:"Folgen",Avoid:"Ausweichen",TravelWater:"Wasser suchen",TravelFood:"Nahrung suchen",Drink:"Trinken",Harvest:"Ernten",Eat:"Essen",Rest:"Ruhen",Gather:"Sammeln",Drop:"Ablegen",Split:"Zerteilen",Join:"Verbinden",Stack:"Stapeln",Heat:"Erhitzen",Shape:"Formen",Work:"Bearbeiten",Use:"Werkzeug nutzen",Ask:"Bitten",Help:"Helfen",Share:"Teilen",Give:"Übergeben",Take:"Wegnehmen",Offer:"Anbieten",Exchange:"Tauschen",Refuse:"Ablehnen",Warn:"Warnen",Threaten:"Drohen",Defend:"Abwehren",Attack:"Angreifen",Inform:"Berichten",Cooperate:"Gemeinsam ernten",Care:"Betreuen",Reproduce:"Fortpflanzung"},Mt={Water:"Durst stillen",Food:"Nahrung sichern",Energy:"Kräfte sammeln",Warmth:"Temperatur regulieren",Explore:"Umgebung kennenlernen",Safety:"Gefahr verringern",Contact:"Kontakt aufnehmen",Support:"Unterstützung",Material:"Material beschaffen",Experiment:"Material erproben",Offspring:"Nachwuchs"},xe={age:"Alter",health:"Gesundheit",energy:"Energie",hunger:"Hunger",thirst:"Durst",injury:"Verletzungen",temperature:"Körpertemperatur",speed:"Tempo",strength:"Kraft",endurance:"Ausdauer",lifespan:"Altersgrenze",curiosity:"Neugier",patience:"Geduld",risk:"Risikobereitschaft",impulse:"Impulsivität",learning:"Lernfähigkeit",memory:"Gedächtnis",empathy:"Empathie",aggression:"Aggression",autonomy:"Eigenständigkeit",trust:"Vertrauen",uncertainty:"Unsicherheit",loss:"Verlustaversion"},$t={Plant:"Pflanzennahrung",Wood:"Holz",Stone:"Stein",Composite:"Verbundstück",Food:"Nahrung",Water:"Wasser",Danger:"Gefahr"},Pt={Neglect:"Fehlende Betreuung",Thirst:"Durst",Hunger:"Hunger",Cold:"Unterkühlung",Heat:"Überhitzung",Injury:"Verletzung",Exhaustion:"Erschöpfung",Age:"Altersgrenze",Frailty:"Entkräftung"},mr=["Frühling","Sommer","Herbst","Winter"],Qe={land:"Landschaft",density:"Bevölkerungsdichte",food:"Nahrungsverteilung",water:"Süßwasser",migration:"Wanderbewegungen",usage:"Ressourcennutzung",ties:"Soziale Verbindungen",conflicts:"Konflikthäufigkeit",trust:"Vertrauensbeziehungen",knowledge:"Wissensverteilung",mortality:"Sterblichkeit"},ze={land:"Feld oder Person auswählen",density:"Anzahl der Bewohner pro Feld",food:"Vorrat an essbaren Pflanzen",water:"Trinkbare Seen und Flüsse",migration:"Ankünfte pro Feld seit Beginn",usage:"Entnommene Einheiten seit Beginn",ties:"Kontakte unter Lebenden · Linienbreite nach Häufigkeit",conflicts:"Angriffe, Drohungen und Wegnahmeversuche",trust:"Gerichtet · Mint positiv, Rot negativ",knowledge:"Fähigkeiten ab 0,20 je Feld",mortality:"Todesfälle pro Feld seit Beginn"},Fe=["#7ce4bc","#fac781","#8cc8ff","#d89ee5","#fe9580","#cadc78","#61d1da"],v=t=>String(t??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#39;"),m=(t,e=0)=>t.toLocaleString("de-AT",{minimumFractionDigits:e,maximumFractionDigits:e}),E=t=>m(t*100)+" %",Ee=t=>t>=1048576?m(t/1048576,2)+" MB":m(t/1024,1)+" KB",At=t=>String(t).padStart(2,"0")+":00",qe=(t,e)=>`${t%e} / ${Math.floor(t/e)}`;function j(t,e,r=!0){return`J${Math.floor(t/(24*e.days_per_year))+1} · Tag ${Math.floor(t/24)%e.days_per_year+1}${r?" · "+At(t%24):""}`}var N=(t,e=document)=>e.querySelector(t),y=t=>document.getElementById(t),T=(t,e)=>{let r=y(t);r&&r.innerHTML!==e&&(r.innerHTML=e)};/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Lt=[["path",{d:"M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Ye=[["path",{d:"M12 13v8"}],["path",{d:"M20 8v11a2 2 0 0 1-2 2h-2"}],["path",{d:"M4 8v11a2 2 0 0 0 2 2h2"}],["path",{d:"m9 16 3-3 3 3"}],["rect",{x:"2",y:"3",width:"20",height:"5",rx:"1"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Bt=[["rect",{width:"20",height:"5",x:"2",y:"3",rx:"1"}],["path",{d:"M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8"}],["path",{d:"M10 12h4"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Dt=[["path",{d:"m12 19-7-7 7-7"}],["path",{d:"M19 12H5"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Tt=[["path",{d:"M5 12h14"}],["path",{d:"m12 5 7 7-7 7"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Rt=[["path",{d:"M7 7h10v10"}],["path",{d:"M7 17 17 7"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var zt=[["path",{d:"M4 10a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"}],["path",{d:"M8 10h8"}],["path",{d:"M8 18h8"}],["path",{d:"M8 22v-6a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v6"}],["path",{d:"M9 6V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Ft=[["path",{d:"M12 5v16"}],["path",{d:"M20.001 19A2 2 0 0 0 22 17V5a2 2 0 0 0-1.999-2L16 3.002A5 5 0 0 0 12 5a5 5 0 0 0-4-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 1.999 2H8a5 5 0 0 1 4 2 5 5 0 0 1 4-2z"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Et=[["path",{d:"M12 18V5"}],["path",{d:"M15 13a4.17 4.17 0 0 1-3-4 4.17 4.17 0 0 1-3 4"}],["path",{d:"M17.707 6.294A3 3 0 1 0 12 5a3 3 0 1 0-5.707 1.294"}],["path",{d:"M17.996 5.125a4 4 0 0 1 2.526 5.77"}],["path",{d:"M18 18a4 4 0 0 0 2-7.465"}],["path",{d:"M19.967 17.482a4 4 0 1 1-7.967.517 4 4 0 1 1-7.967-.517"}],["path",{d:"M6 18a4 4 0 0 1-2-7.465"}],["path",{d:"M6.004 5.125a4 4 0 0 0-2.526 5.77"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var qt=[["path",{d:"M8 2v3"}],["path",{d:"M16 2v3"}],["rect",{x:"3",y:"3",width:"18",height:"18",rx:"2"}],["path",{d:"M3 9h18"}],["path",{d:"M8 13h.01"}],["path",{d:"M12 13h.01"}],["path",{d:"M16 13h.01"}],["path",{d:"M8 17h.01"}],["path",{d:"M12 17h.01"}],["path",{d:"M16 17h.01"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var et=[["path",{d:"M3 3v16a2 2 0 0 0 2 2h16"}],["path",{d:"M18 17V9"}],["path",{d:"M13 17V5"}],["path",{d:"M8 17v-3"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Ht=[["path",{d:"M12 16v5"}],["path",{d:"M16 14.639V21"}],["path",{d:"M20 10.656V21"}],["path",{d:"m22 3-8.646 8.646a.5.5 0 0 1-.708 0L9.354 8.354a.5.5 0 0 0-.707 0L2 15"}],["path",{d:"M4 18.463V21"}],["path",{d:"M8 14.656V21"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Wt=[["path",{d:"M20 6 9 17l-5-5"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Ot=[["path",{d:"m6 9 6 6 6-6"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Ut=[["path",{d:"m15 18-6-6 6-6"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Vt=[["path",{d:"m9 18 6-6-6-6"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Gt=[["circle",{cx:"12",cy:"12",r:"10"}],["path",{d:"M12 6v6h4"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var It=[["circle",{cx:"12",cy:"12",r:"10"}],["path",{d:"m16.24 7.76-1.804 5.411a2 2 0 0 1-1.265 1.265L7.76 16.24l1.804-5.411a2 2 0 0 1 1.265-1.265z"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Nt=[["rect",{width:"14",height:"14",x:"8",y:"8",rx:"2",ry:"2"}],["path",{d:"M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var jt=[["circle",{cx:"12",cy:"12",r:"10"}],["line",{x1:"22",x2:"18",y1:"12",y2:"12"}],["line",{x1:"6",x2:"2",y1:"12",y2:"12"}],["line",{x1:"12",x2:"12",y1:"6",y2:"2"}],["line",{x1:"12",x2:"12",y1:"22",y2:"18"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Kt=[["ellipse",{cx:"12",cy:"5",rx:"9",ry:"3"}],["path",{d:"M3 5v14a9 3 0 0 0 18 0V5"}],["path",{d:"M3 12a9 3 0 0 0 18 0"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Xt=[["path",{d:"M12 15V3"}],["path",{d:"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"}],["path",{d:"m7 10 5 5 5-5"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Zt=[["path",{d:"M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5S5 13 5 15a7 7 0 0 0 7 7"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var tt=[["path",{d:"M21.54 15H17a2 2 0 0 0-2 2v4.54"}],["path",{d:"M7 3.34V5a3 3 0 0 0 3 3 2 2 0 0 1 2 2c0 1.1.9 2 2 2a2 2 0 0 0 2-2c0-1.1.9-2 2-2h3.17"}],["path",{d:"M11 21.95V18a2 2 0 0 0-2-2 2 2 0 0 1-2-2v-1a2 2 0 0 0-2-2H2.05"}],["circle",{cx:"12",cy:"12",r:"10"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var at=[["circle",{cx:"12",cy:"12",r:"1"}],["circle",{cx:"19",cy:"12",r:"1"}],["circle",{cx:"5",cy:"12",r:"1"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var _t=[["path",{d:"m15 15 6 6"}],["path",{d:"m15 9 6-6"}],["path",{d:"M21 16v5h-5"}],["path",{d:"M21 8V3h-5"}],["path",{d:"M3 16v5h5"}],["path",{d:"m3 21 6-6"}],["path",{d:"M3 8V3h5"}],["path",{d:"M9 9 3 3"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Jt=[["path",{d:"M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"}],["circle",{cx:"12",cy:"12",r:"3"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Qt=[["path",{d:"M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"}],["path",{d:"M14 2v5a1 1 0 0 0 1 1h5"}],["path",{d:"M10 9H8"}],["path",{d:"M16 13H8"}],["path",{d:"M16 17H8"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Yt=[["path",{d:"M14 2v6a2 2 0 0 0 .245.96l5.51 10.08A2 2 0 0 1 18 22H6a2 2 0 0 1-1.755-2.96l5.51-10.08A2 2 0 0 0 10 8V2"}],["path",{d:"M6.453 15h11.094"}],["path",{d:"M8.5 2h7"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var ea=[["circle",{cx:"12",cy:"12",r:"3"}],["path",{d:"M3 7V5a2 2 0 0 1 2-2h2"}],["path",{d:"M17 3h2a2 2 0 0 1 2 2v2"}],["path",{d:"M21 17v2a2 2 0 0 1-2 2h-2"}],["path",{d:"M7 21H5a2 2 0 0 1-2-2v-2"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var ta=[["path",{d:"m12 14 4-4"}],["path",{d:"M3.34 19a10 10 0 1 1 17.32 0"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var aa=[["path",{d:"M15 6a9 9 0 0 0-9 9V3"}],["circle",{cx:"18",cy:"6",r:"3"}],["circle",{cx:"6",cy:"18",r:"3"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var ra=[["path",{d:"M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5"}],["path",{d:"M3.22 13H9.5l.5-1 2 4.5 2-7 1.5 3.5h5.27"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var oa=[["path",{d:"M5 22h14"}],["path",{d:"M5 2h14"}],["path",{d:"M17 22v-4.172a2 2 0 0 0-.586-1.414L12 12l-4.414 4.414A2 2 0 0 0 7 17.828V22"}],["path",{d:"M7 2v4.172a2 2 0 0 0 .586 1.414L12 12l4.414-4.414A2 2 0 0 0 17 6.172V2"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var sa=[["circle",{cx:"12",cy:"12",r:"10"}],["path",{d:"M12 16v-4"}],["path",{d:"M12 8h.01"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var rt=[["path",{d:"M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z"}],["path",{d:"M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12"}],["path",{d:"M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var la=[["path",{d:"M11 20a10 10 0 0 0 10-10 25.9 25.9 0 0 0-1.04-7.281 1 1 0 0 0-1.755-.325C15.833 5.5 13 5.5 9.8 6.1A7 7 0 0 0 11 20"}],["path",{d:"M2 21a5 5 0 0 1 2.911-4.544C7.613 15.212 8.351 15.24 11 13"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var na=[["path",{d:"M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"}],["circle",{cx:"12",cy:"10",r:"3"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var ia=[["path",{d:"M14.106 5.553a2 2 0 0 0 1.788 0l3.659-1.83A1 1 0 0 1 21 4.619v12.764a1 1 0 0 1-.553.894l-4.553 2.277a2 2 0 0 1-1.788 0l-4.212-2.106a2 2 0 0 0-1.788 0l-3.659 1.83A1 1 0 0 1 3 19.381V6.618a1 1 0 0 1 .553-.894l4.553-2.277a2 2 0 0 1 1.788 0z"}],["path",{d:"M15 5.764v15"}],["path",{d:"M9 3.236v15"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var fa=[["path",{d:"M15 3h6v6"}],["path",{d:"m21 3-7 7"}],["path",{d:"m3 21 7-7"}],["path",{d:"M9 21H3v-6"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var da=[["path",{d:"M4 5h16"}],["path",{d:"M4 12h16"}],["path",{d:"M4 19h16"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var pa=[["path",{d:"M5 12h14"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var ua=[["path",{d:"M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var ma=[["rect",{x:"16",y:"16",width:"6",height:"6",rx:"1"}],["rect",{x:"2",y:"16",width:"6",height:"6",rx:"1"}],["rect",{x:"9",y:"2",width:"6",height:"6",rx:"1"}],["path",{d:"M5 16v-3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v3"}],["path",{d:"M12 12V8"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var ca=[["path",{d:"M20.341 6.484A10 10 0 0 1 10.266 21.85"}],["path",{d:"M3.659 17.516A10 10 0 0 1 13.74 2.152"}],["circle",{cx:"12",cy:"12",r:"3"}],["circle",{cx:"19",cy:"5",r:"2"}],["circle",{cx:"5",cy:"19",r:"2"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var xa=[["rect",{width:"18",height:"18",x:"3",y:"3",rx:"2"}],["path",{d:"M15 3v18"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var ha=[["rect",{x:"14",y:"3",width:"5",height:"18",rx:"1"}],["rect",{x:"5",y:"3",width:"5",height:"18",rx:"1"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var ga=[["path",{d:"M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"}],["path",{d:"m15 5 4 4"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var ba=[["path",{d:"M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var va=[["path",{d:"M5 12h14"}],["path",{d:"M12 5v14"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var wa=[["path",{d:"M12 2v10"}],["path",{d:"M18.4 6.6a9 9 0 1 1-12.77.04"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var ya=[["path",{d:"M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"}],["path",{d:"M21 3v5h-5"}],["path",{d:"M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"}],["path",{d:"M8 16H3v5"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var ot=[["path",{d:"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"}],["path",{d:"M3 3v5h5"}],["path",{d:"M12 7v5l4 2"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var ka=[["path",{d:"M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"}],["path",{d:"M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7"}],["path",{d:"M7 3v4a1 1 0 0 0 1 1h7"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Sa=[["path",{d:"M3 7V5a2 2 0 0 1 2-2h2"}],["path",{d:"M17 3h2a2 2 0 0 1 2 2v2"}],["path",{d:"M21 17v2a2 2 0 0 1-2 2h-2"}],["path",{d:"M7 21H5a2 2 0 0 1-2-2v-2"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Ca=[["path",{d:"m21 21-4.34-4.34"}],["circle",{cx:"11",cy:"11",r:"8"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Ma=[["path",{d:"M14 17H5"}],["path",{d:"M19 7h-9"}],["circle",{cx:"17",cy:"17",r:"3"}],["circle",{cx:"7",cy:"7",r:"3"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var $a=[["path",{d:"m18 14 4 4-4 4"}],["path",{d:"m18 2 4 4-4 4"}],["path",{d:"M2 18h1.973a4 4 0 0 0 3.3-1.7l5.454-8.6a4 4 0 0 1 3.3-1.7H22"}],["path",{d:"M2 6h1.972a4 4 0 0 1 3.6 2.2"}],["path",{d:"M22 18h-6.041a4 4 0 0 1-3.3-1.8l-.359-.45"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Pa=[["path",{d:"M10 5H3"}],["path",{d:"M12 19H3"}],["path",{d:"M14 3v4"}],["path",{d:"M16 17v4"}],["path",{d:"M21 12h-9"}],["path",{d:"M21 19h-5"}],["path",{d:"M21 5h-7"}],["path",{d:"M8 10v4"}],["path",{d:"M8 12H3"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Aa=[["rect",{x:"6",y:"2",width:"12",height:"20",rx:"2",ry:"2"}],["path",{d:"M12 18h.01"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var La=[["path",{d:"m10 20-1.25-2.5L6 18"}],["path",{d:"M10 4 8.75 6.5 6 6"}],["path",{d:"m14 20 1.25-2.5L18 18"}],["path",{d:"m14 4 1.25 2.5L18 6"}],["path",{d:"m17 21-3-6h-4"}],["path",{d:"m17 3-3 6 1.5 3"}],["path",{d:"M2 12h6.5L10 9"}],["path",{d:"m20 10-1.5 2 1.5 2"}],["path",{d:"M22 12h-6.5L14 15"}],["path",{d:"m4 10 1.5 2L4 14"}],["path",{d:"m7 21 3-6-1.5-3"}],["path",{d:"m7 3 3 6h4"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Ba=[["path",{d:"M4 10c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h4c1.1 0 2 .9 2 2"}],["path",{d:"M10 16c-1.1 0-2-.9-2-2v-4c0-1.1.9-2 2-2h4c1.1 0 2 .9 2 2"}],["rect",{width:"8",height:"8",x:"14",y:"14",rx:"2"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Da=[["path",{d:"M10.029 4.285A2 2 0 0 0 7 6v12a2 2 0 0 0 3.029 1.715l9.997-5.998a2 2 0 0 0 .003-3.432z"}],["path",{d:"M3 4v16"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Ta=[["circle",{cx:"12",cy:"12",r:"4"}],["path",{d:"M12 2v2"}],["path",{d:"M12 20v2"}],["path",{d:"m4.93 4.93 1.41 1.41"}],["path",{d:"m17.66 17.66 1.41 1.41"}],["path",{d:"M2 12h2"}],["path",{d:"M20 12h2"}],["path",{d:"m6.34 17.66-1.41 1.41"}],["path",{d:"m19.07 4.93-1.41 1.41"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Ra=[["path",{d:"M12 3v6"}],["path",{d:"M16 17a4 4 0 0 0-8 0"}],["path",{d:"m19.07 9.93-1.41 1.41"}],["path",{d:"M2 17h2"}],["path",{d:"M20 17h2"}],["path",{d:"M22 21H2"}],["path",{d:"m4.93 9.93 1.41 1.41"}],["path",{d:"m9 6 3-3 3 3"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var za=[["path",{d:"M14 4v10.54a4 4 0 1 1-4 0V4a2 2 0 0 1 4 0"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Fa=[["path",{d:"m17 14 3 3.3a1 1 0 0 1-.7 1.7H4.7a1 1 0 0 1-.7-1.7L7 14h-.3a1 1 0 0 1-.7-1.7L9 9h-.2A1 1 0 0 1 8 7.3L12 3l4 4.3a1 1 0 0 1-.8 1.7H15l3 3.3a1 1 0 0 1-.7 1.7z"}],["path",{d:"M12 22v-3"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Ea=[["path",{d:"M16 7h6v6"}],["path",{d:"m22 7-8.5 8.5-5-5L2 17"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var He=[["path",{d:"m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"}],["path",{d:"M12 9v4"}],["path",{d:"M12 17h.01"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var st=[["circle",{cx:"12",cy:"8",r:"5"}],["path",{d:"M20 21a8 8 0 0 0-16 0"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var lt=[["path",{d:"M18 21a8 8 0 0 0-16 0"}],["circle",{cx:"10",cy:"8",r:"5"}],["path",{d:"M22 20c0-3.37-2-6.5-4-8a5 5 0 0 0-.45-8.3"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var nt=[["path",{d:"M2 12q2.5 2 5 0t5 0 5 0 5 0"}],["path",{d:"M2 19q2.5 2 5 0t5 0 5 0 5 0"}],["path",{d:"M2 5q2.5 2 5 0t5 0 5 0 5 0"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var qa=[["path",{d:"M2 22 16 8"}],["path",{d:"M3.47 12.53 5 11l1.53 1.53a3.5 3.5 0 0 1 0 4.94L5 19l-1.53-1.53a3.5 3.5 0 0 1 0-4.94"}],["path",{d:"M7.47 8.53 9 7l1.53 1.53a3.5 3.5 0 0 1 0 4.94L9 15l-1.53-1.53a3.5 3.5 0 0 1 0-4.94"}],["path",{d:"M11.47 4.53 13 3l1.53 1.53a3.5 3.5 0 0 1 0 4.94L13 11l-1.53-1.53a3.5 3.5 0 0 1 0-4.94"}],["path",{d:"M20 2h2v2a4 4 0 0 1-4 4h-2V6a4 4 0 0 1 4-4"}],["path",{d:"M11.47 17.47 13 19l-1.53 1.53a3.5 3.5 0 0 1-4.94 0L5 19l1.53-1.53a3.5 3.5 0 0 1 4.94 0"}],["path",{d:"M15.47 13.47 17 15l-1.53 1.53a3.5 3.5 0 0 1-4.94 0L9 15l1.53-1.53a3.5 3.5 0 0 1 4.94 0"}],["path",{d:"M19.47 9.47 21 11l-1.53 1.53a3.5 3.5 0 0 1-4.94 0L13 11l1.53-1.53a3.5 3.5 0 0 1 4.94 0"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Ha=[["path",{d:"M12.8 19.6A2 2 0 1 0 14 16H2"}],["path",{d:"M17.5 8a2.5 2.5 0 1 1 2 4H2"}],["path",{d:"M9.8 4.4A2 2 0 1 1 11 8H2"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Wa=[["path",{d:"M18 6 6 18"}],["path",{d:"m6 6 12 12"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Oa=[["circle",{cx:"11",cy:"11",r:"8"}],["line",{x1:"21",x2:"16.65",y1:"21",y2:"16.65"}],["line",{x1:"11",x2:"11",y1:"8",y2:"14"}],["line",{x1:"8",x2:"14",y1:"11",y2:"11"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Ua=[["circle",{cx:"11",cy:"11",r:"8"}],["line",{x1:"21",x2:"16.65",y1:"21",y2:"16.65"}],["line",{x1:"8",x2:"14",y1:"11",y2:"11"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var ro={Activity:Lt,Archive:Bt,ArchiveRestore:Ye,ArrowLeft:Dt,ArrowRight:Tt,ArrowUpRight:Rt,BookOpen:Ft,CalendarDays:qt,ChartNoAxesCombined:Ht,Check:Wt,ChevronDown:Ot,ChevronLeft:Ut,ChevronRight:Vt,Clock3:Gt,Compass:It,Copy:Nt,Crosshair:jt,Database:Kt,Download:Xt,Droplet:Zt,Earth:tt,Ellipsis:at,Expand:_t,Eye:Jt,FileText:Qt,FlaskConical:Yt,Focus:ea,Gauge:ta,GitBranch:aa,HeartPulse:ra,History:ot,Hourglass:oa,Info:sa,Layers:rt,Leaf:la,Map:ia,MapPin:na,Maximize2:fa,Menu:da,Minus:pa,Moon:ua,Network:ma,Orbit:ca,PanelRight:xa,Pause:ha,Pencil:ga,Play:ba,Plus:va,Power:wa,RefreshCw:ya,Save:ka,Scan:Sa,Search:Ca,Settings2:Ma,Shuffle:$a,SlidersHorizontal:Pa,Smartphone:Aa,Snowflake:La,SquareStack:Ba,StepForward:Da,Sun:Ta,Sunrise:Ra,Thermometer:za,TreePine:Fa,TrendingUp:Ea,UserRound:st,UsersRound:lt,Waves:nt,Wheat:qa,X:Wa,ZoomIn:Oa,ZoomOut:Ua,Brain:Et,Backpack:zt,Wind:Ha,TriangleAlert:He,Bars:et};function g(t,e=18){return`<svg width="${e}" height="${e}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ro[t].map(([r,a])=>`<${r} ${Object.entries(a).map(([o,n])=>`${o}="${n}"`).join(" ")}/ >`.replace("/ >","/>")).join("")}</svg>`}var it='<svg viewBox="0 0 48 48" width="40" height="40" aria-hidden="true" fill="none" stroke="#83e9bf" stroke-width="1.8"><circle cx="24" cy="24" r="20" opacity=".29"/><ellipse cx="24" cy="24" rx="20" ry="9" transform="rotate(-44 24 24)"/><ellipse cx="24" cy="24" rx="20" ry="9" transform="rotate(44 24 24)" opacity=".75"/><circle cx="24" cy="24" r="4.3" fill="#fed18c" stroke="none"/><circle cx="36.5" cy="9.7" r="2.9" fill="#93f0c9" stroke="#0e1b1e"/></svg>',he=`<div class="brand">${it}<div><b>GENESIS</b><small>The Emergence Project</small></div></div>`;function h(t,e,r,a="icon",o=""){return`<button type="button" class="${a}" data-act="${t}" title="${r}" aria-label="${r}" ${o}>${g(e)}${a.includes("icon")?"":`<span>${r}</span>`}</button>`}var z=y("modal"),cr;function ge(t,e=!1){let r=y("toast");r.innerHTML=g(e?"TriangleAlert":"Check")+`<span>${v(t)}</span>`,r.className=e?"show error":"show",clearTimeout(cr),cr=window.setTimeout(()=>r.className="",e?7500:3e3)}function Y(t){ge(t instanceof Error?t.message:"Aktion fehlgeschlagen",!0)}var We=!1;function ft(t,e,r,a,o=""){z.className=o,z.innerHTML=`<form><header><h2 id="modal-title">${t}</h2>${h("dismiss","X","Schließen")}</header>
 <main>${e}<div class="warning" id="form-error" role="alert"></div></main>
 <footer><button type="button" class="ghost" data-act="dismiss">Abbrechen</button><button type="submit" class="primary">${r}${g("ArrowRight",17)}</button></footer></form>`;let n=N("form",z);n.onsubmit=async s=>{if(s.preventDefault(),We)return;let l=y("form-error"),d=N('[type="submit"]',n);l.textContent="",We=!0,d.disabled=!0,d.classList.add("busy");try{await a(new FormData(n)),z.close()}catch(i){l.textContent=i instanceof Error?i.message:"Aktion fehlgeschlagen",l.scrollIntoView({block:"nearest"})}finally{We=!1,d.disabled=!1,d.classList.remove("busy")}},z.oncancel=s=>{We&&s.preventDefault()},z.querySelectorAll('[data-act="dismiss"]').forEach(s=>s.onclick=()=>{We||z.close()}),z.showModal()}var Ga=[["resources","Ressourcenfaktor",0,4,.01],["rainfall","Niederschlagsfaktor",0,4,.01],["climate","Temperaturänderung (°C)",-45,45,.1]],Ia=[["memory","Gedächtnisfaktor",0,3,.01],["learning","Lernfaktor",0,3,.01],["inheritance","Vererbungsanteil",0,1,.01],["mutation","Variation",0,.5,.01],["vision","Sicht (Felder)",0,40],["hearing","Gehör (Felder)",0,40],["planning","Planung (Stunden)",0,96],["autosave","Autospeichern alle … h",1,1e6]],xr=[["size","Kantenlänge",32,2048],["population","Startbevölkerung",0,8388608],["days_per_year","Tage pro Jahr",4,366],["shore_bias","Startanteil in Ufernähe",0,1,.01]];function Va(t,e){return t.map(([r,a,o,n,s=1])=>`<label>${a}<input required type="number" name="${r}" min="${o}" max="${n}" step="${s}" value="${v(e[r])}"></label>`).join("")}function gr(t){return`<details class="config"><summary>${g("Leaf")} Klima und Ressourcen</summary><div class="fields">${Va(Ga,t)}</div></details>
 <details class="config"><summary>${g("SlidersHorizontal")} Wahrnehmung, Lernen und Zeit</summary><div class="fields">${Va(Ia,t)}</div></details>
 <label class="check"><input name="communication" type="checkbox" ${t.communication?"checked":""}>Strukturierte Kommunikation</label>`}var Na=t=>`<label class="grow">Weltname<input id="world-name" name="name" value="${v(t)}" required maxlength="80" autocomplete="off"></label>`;function br(t,e){let r={communication:t.has("communication")};for(let[a]of e)r[a]=Number(t.get(a));return r}function oo(t){return Object.entries(t.ranges).map(([e,[r,a]])=>{let[o,n]={age:[0,120],temperature:[30,43],speed:[.1,3],lifespan:[1,150]}[e]??[0,1],s=(l,d)=>`<input type="number" required min="${o}" max="${n}" step="any" name="${l}-${e}" aria-label="${xe[e]} ${l}" value="${d}">`;return`<div class="range"><span>${xe[e]}</span>${s("von",r)}${s("bis",a)}</div>`}).join("")}function vr(t,e){ft("Neue Welt",`<div class="fields">
 ${Na("")}
 <label>Seed<div class="inline"><input name="seed" id="seed" required pattern="[0-9]{1,20}" title="Positive ganze Zahl oder null" inputmode="numeric" value="${t.seed}">${h("shuffle","Shuffle","Seed auslosen")}</div></label>
 ${Va(xr,t)}</div>${gr(t)}
 <details class="config"><summary>${g("UsersRound")} Eigenschaften der Gründer</summary>
 <p class="muted small">Gleichverteilung innerhalb der Grenzen. Identische Werte setzen eine Eigenschaft fest.</p>
 <div class="range micro"><span>Merkmal</span><span>Von</span><span>Bis</span></div>${oo(t)}</details>
 <p class="note">Die Welt startet pausiert. Alle Daten bleiben auf diesem Gerät.</p>`,"Welt erstellen",async r=>{let a={};for(let s of Object.keys(t.ranges)){let l=Number(r.get("von-"+s)),d=Number(r.get("bis-"+s));if(l>d)throw Error(xe[s]+" – untere Grenze liegt über der oberen.");a[s]=[l,d]}let o={...br(r,[...xr,...Ia,...Ga]),seed:r.get("seed"),ranges:a,arithmetic:t.arithmetic},{id:n}=await k("create",{name:r.get("name"),config:o});await e(n)},"wide"),N('[data-act="shuffle"]',z).onclick=()=>y("seed").value=String(crypto.getRandomValues(new Uint32Array(1))[0]),y("world-name").focus()}function wr(t,e,r,a){let o=e===null;ft(o?"Welt duplizieren":"Speicherstand verzweigen",`<p class="note">${v(t.name)} · ${o?"Aktueller Stand bei Bestätigung":j(r,t.config)} · Seed ${t.seed}</p>
  ${Na(t.name.slice(0,63)+(o?" – Kopie":" – Zweig"))}
  <p>Der neue Verlauf ist unabhängig und startet pausiert. Änderungen gelten ab der Verzweigung und erscheinen in der Chronik.</p>
  ${gr(t.config)}`,o?"Duplizieren":"Zweig erstellen",async n=>{let s=br(n,[...Ia,...Ga]),l=Object.fromEntries(Object.entries(s).filter(([i,u])=>t.config[i]!==u)),{id:d}=await k("branch",{id:t.id,save:e,name:n.get("name"),changes:l});await a(d)},"wide")}function yr(t,e,r){ft(e?"Welt umbenennen":"Momentaufnahme speichern",e?Na(t.name):`<label>Bezeichnung<input name="name" required maxlength="80" value="${j(t.summary.tick,t.config)}"></label><p class="note">Manuelle Speicherstände bleiben erhalten. Sie lassen sich jederzeit in eigenen Zweigen fortsetzen.</p>`,"Speichern",async a=>{let o=e?"name":"label";await k(e?"rename":"save",{id:t.id,[o]:a.get("name")}),ge(e?"Name geändert":"Momentaufnahme gespeichert"),await r()}),N("input",z).select()}function ja(t,e,r,a){ft(t,`<p>${v(e)}</p>`,r,a)}async function hr(t,e,r){let a=await fetch("/phone",{method:"POST",headers:{"X-Genesis":"1","Content-Type":"application/json"},body:JSON.stringify({id:t,op:e,address:r})}),o=await a.json();if(!a.ok)throw Error(o.error||"Handyansicht nicht verfügbar");return o}async function kr(t){let e=r=>{let a=r.current,o=r.addresses.sort((s,l)=>+(s==="127.0.0.1")-+(l==="127.0.0.1"));if(z.className="share",z.innerHTML=`<form>
    <header><h2 id="modal-title">Am Handy beobachten</h2>${h("dismiss","X","Schließen")}</header>
    <main>
     <p><b>${v(t.name)}</b> · Nur diese Welt wird zum Lesen freigegeben.</p>
     ${a?`<canvas id="qr" aria-label="QR-Code zum Öffnen der Welt"></canvas>
      <p>${a.address==="127.0.0.1"?"Test auf diesem Computer.":"Verbinde das Handy mit demselben WLAN und scanne den Code."} Gültig für noch etwa ${Math.ceil(a.seconds/60)} Minuten.</p>
      <div class="inline"><a class="address-link" href="${v(a.url)}" target="_blank" rel="noreferrer">${v(a.url)}</a>${h("clipboard","Copy","Leselink kopieren")}</div>
      <p class="note">Das Schließen dieses Fensters lässt die Freigabe bestehen. Zum Widerrufen das Handy-Symbol erneut öffnen.</p>`:`<label>Adresse dieses Computers<select id="address">${o.map(s=>`<option value="${v(s)}">${s==="127.0.0.1"?"Nur auf diesem Computer testen":v(s)}</option>`).join("")}</select></label>
       ${o.length===1?"<p>Keine private IPv4-Adresse gefunden. Verbinde den Computer mit dem WLAN.</p>":""}
       <p>Die Freigabe endet nach zwei Stunden oder beim Beenden von GENESIS. Alle mit dem Link im selben Teilnetz können die Welt sehen. Die Verbindung ist unverschlüsselt. Nutze sie nur in einem vertrauten Netz.</p>`}
     <div id="form-error" class="warning" role="alert"></div>
    </main>
    <footer><button type="button" class="ghost" data-act="dismiss">Schließen</button><button type="submit" class="${a?"secondary":"primary"}">${a?"Freigabe beenden":"Leselink erstellen"}</button></footer>
    </form>`,z.oncancel=null,z.querySelectorAll('[data-act="dismiss"]').forEach(s=>s.onclick=()=>z.close()),a){let s=y("qr"),l=6;s.width=s.height=(a.code.length+8)*l;let d=s.getContext("2d");d.fillStyle="#fff",d.fillRect(0,0,s.width,s.height),d.fillStyle="#081414",a.code.forEach((i,u)=>[...i].forEach((f,p)=>{f==="1"&&d.fillRect((p+4)*l,(u+4)*l,l,l)})),N('[data-act="clipboard"]',z).onclick=()=>navigator.clipboard.writeText(a.url).then(()=>ge("Link kopiert")).catch(Y)}let n=N("form",z);n.onsubmit=async s=>{s.preventDefault();let l=N('button[type="submit"]',n);l.disabled=!0;try{let d=await hr(t.id,a?"stop":"start",a?void 0:y("address").value);a?(z.close(),ge("Freigabe beendet")):e(d)}catch(d){y("form-error").textContent=d instanceof Error?d.message:"Freigabe fehlgeschlagen"}finally{l.disabled=!1}}};e(await hr(t.id,"status")),z.showModal()}var Sr=["resources","climate","rainfall","memory","communication","learning","inheritance","mutation","vision","hearing","planning","autosave"],Cr=t=>k("fingerprint",{id:t});async function Mr(t){let e=await Cr(t.id),r=await k("catalog"),a=new Map(r.worlds.map(c=>[c.id,c])),o=a.get(t.id);if(!o)throw Error("Welt fehlt.");let n=[],s=new Set;for(;o.parent!==null;){let c=a.get(o.parent);if(!c||o.fork_tick===null||s.has(o.id))throw Error("Herkunft nicht vollständig.");s.add(o.id);let w={};for(let S of Sr)c.config[S]!==o.config[S]&&(w[S]=o.config[S]);n.push({tick:o.fork_tick,changes:w}),o=c}let d=(await k("saves",{id:t.id})).filter(c=>c.kind==="manual"&&c.tick<=e.tick).reverse().map(({label:c,tick:w})=>({label:c,tick:w})),i={...o.config,seed:o.seed,arithmetic:o.config.arithmetic??"native"},u={format:"genesis-replay-1",name:t.name,initial:i,forks:n.reverse(),marks:d,...e},f=new Blob([JSON.stringify(u,null,2)],{type:"application/json"}),p=document.createElement("a");p.href=URL.createObjectURL(f),p.download=`genesis-${o.seed}-h${e.tick}.genesis.json`,p.click(),setTimeout(()=>URL.revokeObjectURL(p.href),3e4),ge("Übertragungsdatei erzeugt · h "+m(e.tick))}var ye=t=>typeof t=="number"&&Number.isSafeInteger(t)&&t>=0,Ka=t=>typeof t=="string"&&t.trim().length>0&&[...t].length<=80&&!/[\x00-\x1f]/.test(t);function so(t){let e;try{e=JSON.parse(t)}catch{throw Error("Die Datei enthält kein gültiges JSON.")}if(e?.format!=="genesis-replay-1"||!e.initial||!Array.isArray(e.marks)||!Array.isArray(e.forks)||!Ka(e.name)||!ye(e.events)||!ye(e.tick)||typeof e.hash!="string"||!/^[a-f0-9]{64}$/.test(e.hash))throw Error("Bitte eine .genesis.json aus den Speicherständen auswählen.");let r=e.initial,a=e.model==="genesis-0.1.1"?"portable":e.model==="genesis-0.1.0"?"native":null;if(!a||r.arithmetic!==a)throw Error("Rechenmodell nicht unterstützt.");if(typeof r.seed!="string"||!/^\d{1,20}$/.test(r.seed)||!ye(r.size)||!ye(r.population))throw Error("Ungültige Anfangswerte.");let o=0;for(let n of e.forks){if(!n||!ye(n.tick)||n.tick<o||n.tick>e.tick||!n.changes||typeof n.changes!="object"||Array.isArray(n.changes)||Object.keys(n.changes).some(s=>!Sr.some(l=>l===s)))throw Error("Ungültiger Eingriff.");o=n.tick}for(let n of e.marks){if(!n||!Ka(n.label)||!ye(n.tick)||n.tick<o||n.tick>e.tick)throw Error("Ungültige Momentaufnahme.");o=n.tick}return e}async function lo(t,e,r){let a=(await k("create",{name:"Übertragung · in Arbeit",config:t.initial})).id,o=0,n=y("transfer-progress"),s=y("transfer-state"),l=()=>{if(r())throw Error("Übertragung angehalten. Der bisherige Prüflauf bleibt im Archiv.")},d=async i=>{for(;o<i;){l();let u=Math.min(i-o,128,Math.max(1,Math.floor(24e3/Math.max(1,t.initial.population)))),f=await k("advance",{id:a,from:o,hours:u});if(f.tick!==o+u)throw Error("Abweichende Modellstunde.");o=f.tick,n.value=o,s.textContent=`${m(o)} von ${m(t.tick)} Stunden`}l()};try{for(let u of t.forks){await d(u.tick);let f=a;await k("archive",{id:f,archived:!0}),await k("rename",{id:f,name:"Übertragung · Ausgangswelt bis h "+o}),a=(await k("branch",{id:f,name:"Übertragung · in Arbeit",changes:u.changes})).id}for(let u of t.marks)await d(u.tick),await k("save",{id:a,label:u.label});await d(t.tick),await k("speed",{id:a,speed:0});let i=await Cr(a);if(i.hash!==t.hash||i.tick!==t.tick||i.model!==t.model||i.events!==t.events)throw Error("Der nachgerechnete Stand weicht von der Quelle ab. Der ungeprüfte Verlauf liegt im Archiv. Die Quelldatei bleibt unverändert.");return await k("rename",{id:a,name:e}),a}catch(i){throw await k("rename",{id:a,name:"Unvollständige Übertragung · h "+o}).catch(()=>{}),await k("archive",{id:a,archived:!0}).catch(()=>{}),i}}function $r(t){let e=y("modal");e.className="transfer",e.innerHTML=`<form>
  <header><h2 id="modal-title">Welt einlesen</h2>${h("dismiss","X","Schließen")}</header>
  <main>
  <p>Wähle die Datei aus <b>Stände → Welt übertragen</b>. GENESIS berechnet den Verlauf auf diesem Gerät neu und prüft das Ergebnis. Deine vorhandenen Welten bleiben erhalten.</p>
  <label class="picker-file">Übertragungsdatei
   <span class="button secondary">${g("FileText",17)}<span id="transfer-filename">Datei auswählen</span></span>
   <input required type="file" id="transfer-file" accept=".json,application/json">
  </label>
  <div id="transfer-preview"></div>
  <div id="transfer-running" hidden><label id="transfer-state" for="transfer-progress">Welt wird erzeugt …</label>
    <progress id="transfer-progress" value="0" max="1"></progress></div>
  <div class="warning" id="form-error" role="alert"></div>
  </main>
  <footer><button type="button" class="ghost" data-act="dismiss">Abbrechen</button><button type="submit" class="primary" disabled>Nachrechnen ${g("ArrowRight",17)}</button></footer>
 </form>`;let r=y("transfer-file"),a=y("transfer-preview"),o=N('[type="submit"]',e),n=y("transfer-running"),s=y("form-error"),l,d=!1,i=!1,u=()=>{d?(i=!0,y("transfer-state").textContent="Wird angehalten …"):e.close()};e.oncancel=f=>{f.preventDefault(),u()},e.querySelectorAll('[data-act="dismiss"]').forEach(f=>f.onclick=u),r.onchange=async()=>{let f=r.files?.[0];if(y("transfer-filename").textContent=f?.name||"Datei auswählen",a.textContent="",s.textContent="",o.disabled=!0,l=void 0,!!f)try{let p=so(await f.text());if(!e.open||f!==r.files?.[0])return;l=p,a.innerHTML=`<label>Neuer Weltname<input id="import-name" required maxlength="80" value="${v(p.name.slice(0,66))} – Import"></label>
       <p>Seed ${v(p.initial.seed)} · ${m(p.initial.population)} ${p.initial.population===1?"Person":"Personen"} · ${m(p.initial.size)}² Felder</p>
       <p>${m(p.tick)} ${p.tick===1?"Stunde":"Stunden"} · ${m(p.forks.length)} ${p.forks.length===1?"Abzweig":"Abzweige"} · ${m(p.marks.length)} ${p.marks.length===1?"manueller Stand":"manuelle Stände"}</p>
       <p class="note">${v(p.model)} · Nur eigene, vertrauenswürdige Dateien verwenden. Lange Verläufe können einige Minuten dauern. Der Tab muss offen bleiben. Vorherige Zweige werden bis zur Verzweigung im Archiv gespeichert.</p>
       ${p.initial.arithmetic==="native"?'<p class="warning">Dieses ältere Modell kann auf anderen Plattformen anders runden. Abweichungen werden gemeldet.</p>':""}`,o.disabled=!1}catch(p){f===r.files?.[0]&&(s.textContent=p instanceof Error?p.message:"Ungültige Datei.")}},N("form",e).onsubmit=async f=>{if(f.preventDefault(),!l||d)return;let p=y("import-name");if(!Ka(p.value)){s.textContent="Bitte einen Namen eingeben.";return}let c=l;d=r.disabled=p.disabled=o.disabled=!0,i=!1,s.textContent="",n.hidden=!1,y("transfer-progress").max=Math.max(1,c.tick);try{let w=await lo(c,p.value,()=>i);e.close(),ge("Verlauf geprüft · h "+m(c.tick)),await t(w)}catch(w){s.textContent=w instanceof Error?w.message:"Übertragung fehlgeschlagen.",e.open||Y(w)}finally{d=r.disabled=p.disabled=o.disabled=!1,n.hidden=!0}},e.showModal()}var Pr=["Meer","See","Fluss","Küste","Grasland","Wald","Gebirge","Steppe","Hochgebirge"],no=["#174054","#3a98aa","#61c0c6","#d9c18c","#96ae68","#397858","#989177","#c8ae69","#dfded0"],io=no.map(t=>[parseInt(t.slice(1,3),16),parseInt(t.slice(3,5),16),parseInt(t.slice(5,7),16)]),ke=t=>Math.max(0,Math.min(1,t));function ne(t){return t^=t>>>17,t=Math.imul(t,3982152891),t^=t>>>11,t=Math.imul(t,2890668881),t^=t>>>15,(t>>>0)/4294967296}function pt(t,e,r=0,a=0,o="land"){let n=document.createElement("canvas");n.width=n.height=e;let s=n.getContext("2d"),l=s.createImageData(e,e),d=l.data;for(let i=0,u=0;i<e*e;i++,u+=8){let f=t[u],p=t[u+1],c=t[u+3],w=(t[u+4]<<24>>24)+r*10+a,S=t[u+5],C=t[u+6],B=ne(i+750)-.5,[$,b,P]=io[f],I=i%e,F=Math.floor(i/e),q=I?t[u-7]:p,re=I<e-1?t[u+9]:p,fe=F?t[u-e*8+1]:p,me=F<e-1?t[u+e*8+1]:p,ce=Math.min(48,Math.max(-47,(re-q+me-fe)*1.6));if(f===0){let L=(p/56)**1.35,M=Math.max(fe,me,re,q)>56;$=16+L*14+B*3,b=50+L*51+B*4,P=69+L*51+B*6,M&&($+=42,b+=55,P+=40)}else if(f<3){let L=6*Math.sin(I*.31+F*1.7)+B*10;$+=L,b+=L,P+=L}else{let L=ke(C/125),M=ke(S/120),oe=ke((130-c)/135),ar=ke((p-148)/60),Zr=ke((-w+1)/10+Math.max(0,p-209)/50);if(f===4||f===5||f===7){let wt=L;$=162-107*wt-29*M+37*oe,b=162-54*wt+22*M-4*oe,P=94-13*wt+15*M-14*oe}let Re=ce*(.67+ar)+B*(18+L*34+ar*41);f===5&&B<-.27&&L>.4&&(Re-=18),f>=6&&p%16<2&&(Re-=6);let vt=Zr*(.84-.35*L);$+=(230-$)*vt+Re,b+=(237-b)*vt+Re,P+=(231-P)*vt+Re*.87,r<-.35&&f===5&&($+=-r*14,P+=-r*7)}if(o==="food"||o==="water"){let L=o==="food"?ke(S/140):f===1||f===2?1:0,M=($+b+P)/5;$=M*(1-L)+(o==="food"?236:69)*L,b=(M+9)*(1-L)+(o==="food"?202:223)*L,P=(M+17)*(1-L)+(o==="food"?97:249)*L}d[i*4]=$,d[i*4+1]=b,d[i*4+2]=P,d[i*4+3]=255}return s.putImageData(l,0,0),n}var dt=class{constructor(e,r,a,o=()=>{},n=()=>{}){this.canvas=e;this.n=r;this.redraw=a;this.pick=o;this.manual=n;this.cx=this.cy=r/2,e.style.touchAction="none",e.onwheel=s=>{s.preventDefault(),this.manual(),this.zoom(Math.exp(-s.deltaY*.0016),s.offsetX,s.offsetY)},e.onpointerdown=s=>{this.pointers.set(s.pointerId,[s.offsetX,s.offsetY]),e.setPointerCapture(s.pointerId),this.moved=this.pointers.size>1},e.onpointermove=s=>{let l=this.pointers.get(s.pointerId);if(!l)return;let d=s.offsetX-l[0],i=s.offsetY-l[1];if(!(!this.moved&&Math.abs(d)+Math.abs(i)<3)){if(this.moved=!0,this.manual(),this.pointers.size===2){let u=Array.from(this.pointers.entries()).find(([p])=>p!==s.pointerId)[1],f=Math.hypot(u[0]-l[0],u[1]-l[1]);f>0&&this.zoom(Math.hypot(u[0]-s.offsetX,u[1]-s.offsetY)/f,(u[0]+s.offsetX)/2,(u[1]+s.offsetY)/2)}else this.cx-=d/this.scale,this.cy-=i/this.scale,this.redraw();this.pointers.set(s.pointerId,[s.offsetX,s.offsetY])}},e.onpointerup=s=>{!this.moved&&this.pointers.has(s.pointerId)&&this.pick(s.offsetX,s.offsetY),this.pointers.delete(s.pointerId)},e.onpointercancel=s=>this.pointers.delete(s.pointerId),e.onkeydown=s=>{let l=56/this.scale;if(s.key==="ArrowLeft")this.cx-=l;else if(s.key==="ArrowRight")this.cx+=l;else if(s.key==="ArrowUp")this.cy-=l;else if(s.key==="ArrowDown")this.cy+=l;else if(s.key==="+")this.zoom(1.3);else if(s.key==="-")this.zoom(1/1.3);else if(s.key==="Home")this.reset();else return;this.manual(),s.preventDefault(),this.redraw()}}canvas;n;redraw;pick;manual;scale=1;cx=0;cy=0;fit=1;width=1;height=1;dpr=1;moved=!1;pointers=new Map;resize(){let{clientWidth:e,clientHeight:r}=this.canvas;if(!e||!r)return!1;let a=Math.min(devicePixelRatio,2);if(e===this.width&&r===this.height&&a===this.dpr)return!1;let o=this.width===1?1:this.scale/this.fit;return this.width=e,this.height=r,this.dpr=a,this.canvas.width=e*a,this.canvas.height=r*a,this.fit=Math.min(e,r)/this.n,this.scale=o*this.fit,!0}reset(){this.cx=this.cy=this.n/2,this.scale=this.fit,this.redraw()}zoom(e,r=this.width/2,a=this.height/2){let o=this.scale;this.scale=Math.max(this.fit*.55,Math.min(Math.max(54,this.fit*3),o*e)),this.cx+=(r-this.width/2)*(1/o-1/this.scale),this.cy+=(a-this.height/2)*(1/o-1/this.scale),this.redraw()}sx(e){return(e-this.cx)*this.scale+this.width/2}sy(e){return(e-this.cy)*this.scale+this.height/2}px(e){return(e-this.width/2)/this.scale+this.cx}py(e){return(e-this.height/2)/this.scale+this.cy}draw(e){this.resize();let r=this.canvas.getContext("2d");return r.setTransform(this.dpr,0,0,this.dpr,0,0),r.fillStyle="#103245",r.fillRect(0,0,this.width,this.height),this.cx=Math.min(this.n,Math.max(0,this.cx)),this.cy=Math.min(this.n,Math.max(0,this.cy)),r.imageSmoothingEnabled=this.scale<2.1,r.drawImage(e,this.sx(0),this.sy(0),this.scale*this.n,this.scale*this.n),r}};function de(t,e,...r){t.beginPath(),t.moveTo(r[0],r[1]);for(let a=2;a<r.length;a+=2)t.lineTo(r[a],r[a+1]);t.closePath(),t.fillStyle=e,t.fill()}function K(t,e,r,a,o,n){t.fillStyle=n,t.beginPath(),t.ellipse(e,r,a,o,0,0,Math.PI*2),t.fill()}function fo(t,e,r,a,o,n,s){if(K(t,e+a*.23,r+a*.24,a*.5,a*.18,"#102d3455"),t.fillStyle="#684938",t.fillRect(e-a*.055,r,a*.11,a*.3),o)for(let l=0;l<2;l++){let d=a*(.42-l*.11),i=r+a*(.08-l*.31),u=r-a*(.59+l*.31);de(t,s>.5?"#18473d":"#205442",e,u,e+d,i,e,i+.06*a,e-d,i),de(t,n&&l===1?"#c4ddcb":s>.5?"#529265":"#74a968",e,u,e-d,i,e-d*.44,i-.085*a,e,i),de(t,"#397450",e,u,e+.17*a,i-.085*a,e,i)}else{let l=a*.43,d=r-a*.26;K(t,e,d,l,l,"#265b42"),K(t,e-l*.21,d-l*.23,l*.88,l*.86,s>.38?"#5c954e":"#4d8850"),K(t,e-l*.46,d-l*.49,l*.54,l*.47,n?"#c2dcc8":s>.38?"#98b659":"#7ba258")}}function po(t,e,r,a,o){K(t,e,r+a*.23,a*1.14,a*.66,"#49593261"),K(t,e-a*.34,r,a*.72,a*.78,"#53763b"),K(t,e+a*.45,r+a*.16,a*.69,a*.68,"#385f39"),K(t,e+a*.11,r-a*.56,a*.64,a*.54,"#6f9845"),K(t,e-a*.45,r-a*.35,a*.45,a*.45,"#ffd063"),K(t,e+a*.46,r+a*.05,a*.36,a*.36,"#ec9141"),o>.55&&K(t,e+a*.3,r-a*.7,a*.3,a*.3,"#ffe384")}function uo(t,e,r,a){K(t,e,r+a*.12,a*.48,a*.18,"#473f334d"),de(t,"#575857",e-a*.47,r+a*.15,e-a*.23,r-a*.28,e+a*.06,r-a*.19,e+a*.23,r+a*.2),de(t,"#d1cebb",e-a*.47,r+a*.15,e-a*.23,r-a*.28,e+a*.06,r-a*.19,e-a*.18,r+a*.04),de(t,"#80847a",e-a*.08,r+a*.21,e+a*.14,r-a*.14,e+a*.36,r-a*.11,e+a*.49,r+a*.19),de(t,"#e3dac6",e-a*.08,r+a*.21,e+a*.14,r-a*.14,e+a*.36,r-a*.11,e+a*.18,r+.04*a)}function Ar(t,e,r,a,o){let n=e.n,s=e.scale,l=Math.max(0,Math.floor(e.px(0))-1),d=Math.min(n,Math.ceil(e.px(e.width))+1),i=Math.max(0,Math.floor(e.py(0))-1),u=Math.min(n,Math.ceil(e.py(e.height))+1);for(let f=i;f<u;f++)for(let p=l;p<d;p++){let c=f*n+p,w=c*8,S=r[w],C=ne(7*c+13),B=ne(7*c+14),$=ne(7*c+15),b=ne(7*c+16),P=e.sx(p),I=e.sy(f),F=P+(.2+C*.6)*s,q=I+(.28+B*.54)*s;if(S<=2){let M=Math.max(.85,s*.065);if(t.fillStyle="#dbffeb66",p&&r[w-8]>2&&t.fillRect(P,I,M,s+.4),p<n-1&&r[w+8]>2&&t.fillRect(P+s-M,I,M,s+.4),f&&r[w-n*8]>2&&t.fillRect(P,I,s+.4,M),f<n-1&&r[w+n*8]>2&&t.fillRect(P,I+s-M,s+.4,M),b<.25){let oe=s*(.12+$*.24);t.fillStyle="#cefcf63d",t.fillRect(F-oe/2,q,oe,Math.max(1,s*.026)),s>19&&t.fillRect(F-oe*.34,q+s*.09,oe*.55,1)}continue}let re=r[w+5],fe=r[w+6],me=r[w+7],ce=(r[w+4]<<24>>24)+a*10+o<1,L=fe>=45&&$<Math.min(.94,fe/160);if(L)fo(t,F,q,s*(.59+.42*b),r[w+1]>130||C>.46,ce,B);else if(me>=25&&b<Math.min(.78,me/85))uo(t,F,q,s*(.42+$*.43));else if($<.42&&s>=11&&S!==8){let M=s*(.08+.085*b);de(t,ce?"#ebebdb8a":C>.5?"#4a733c80":"#cfdf897d",F-M,q-M*.64,F-M*.25,q-M*.31,F-M*.14,q-M*1.56,F+M*.23,q-M*.34,F+M*.94,q-M*.82,F+M*.39,q,F-M*.29,q)}if(s>=12&&re>8&&ne(c*7+17)<Math.min(.91,re/(s>26?165:315))){let M=P+(.19+ne(c*7+18)*.62)*s,oe=I+(.24+ne(c*7+19)*.57)*s;po(t,M,L?I+.8*s:oe,s*(.083+Math.min(re,150)/1900),b)}}}var Lr=[["#fff3d4","Beobachten & bewegen",["Observe","Explore","Approach","Follow","Avoid"]],["#80dcff","Wasser",["Drink","TravelWater"]],["#e0f497","Nahrung",["Harvest","Eat","TravelFood"]],["#c2baf4","Ruhen",["Rest"]],["#fbc484","Material & Werkzeuge",["Gather","Drop","Split","Join","Stack","Heat","Shape","Work","Use"]],["#82ffdb","Kontakt & gemeinsame Ernte",["Cooperate","Share","Give","Exchange","Inform","Ask","Help","Offer","Refuse","Warn"]],["#ffacde","Betreuung & Fortpflanzung",["Care","Reproduce"]],["#ff8e7c","Konflikt",["Attack","Take","Threaten","Defend"]]],mo=Object.fromEntries(Lr.flatMap(([t,,e])=>e.map(r=>[r,t]))),Se=(t,e)=>`<span><i style="background:${t}"></i>${e}</span>`;function co(t,e){let r=`<h3>${Qe[t]}</h3><p>${ze[t]}</p>`;if(t==="land")return r+`<div class="key-list">${Lr.map(([s,l])=>Se(s,l)).join("")}</div>
 <p>Rot überlagert die Tätigkeitsfarbe bei Gesundheit unter 30 %. Kleinere Symbole markieren Kinder unter fünf Jahren.</p>
 <p>Im Nahbereich stehen Beeren, Bäume und Steine für Stichproben der Vorräte. Ein Klick aufs Feld zeigt die genauen Werte.</p>`;if(t==="ties"||t==="trust")return r+`<div class="key-list">${t==="ties"?Se("#a0d8ff","Kontakt"):[Se("#6eeabe","Positiv"),Se("#ff8b79","Negativ"),Se("#9ea4a0","Neutral")].join("")}</div>
 <p>Linien beginnen bei der Person, die sich an den Kontakt erinnert. Pfeile zeigen bei ausreichendem Abstand zur anderen Person. Breite und Richtung können sich unterscheiden.</p><p>${m(e?.length??0)} gespeicherte Beziehungen zwischen Lebenden. Bei gleichem Ort können sich Linien überlagern.</p>`;if(t==="water")return r+`<div class="key-list">${Se("#45dff9","Trinkbares Wasser")}</div><p>Trinken ist vom direkt angrenzenden Land aus möglich, auch diagonal. Meerwasser zählt nicht.</p>`;let a=["conflicts","mortality"].includes(t),o=t==="food"?"#223842,#ecca61":a?"#ad8d3c,#ff4a42":"#319a9f,#ffe561",n=0;for(let[,s]of e??[])n=Math.max(s,n);return!n&&t!=="food"?r+"<p>Noch kein positiver Messwert in dieser Ansicht.</p>":r+`<div class="key-ramp" style="background:linear-gradient(90deg,${o})"></div><div class="row"><small>0</small><small>${t==="food"?"≥ 140 Rastereinheiten":m(n)}</small></div>
 <p>${t==="food"?"Lineare Färbung des Pflanzenvorrats. Die Ansicht zeigt die letzte Geländeaufnahme.":"Logarithmische Skala relativ zum aktuellen Höchstwert. Bei kleinem Zoom können mehrere Felder überlappen."}</p>`}function Ce(t,e,r,a,o,n="",s=1){t.beginPath(),t.arc(e,r,a,0,Math.PI*2),t.fillStyle=o,t.fill(),n&&(t.strokeStyle=n,t.lineWidth=s,t.stroke())}function xo(t,e,r){t.beginPath(),t.moveTo(e[0],e[1]);for(let a=2;a<e.length;a+=2)t.lineTo(e[a],e[a+1]);t.closePath(),t.fillStyle=r,t.fill()}var ut=class{constructor(e,r,a,o){this.canvas=e;this.w=r;this.choose=a;this.onManual=o;this.n=r.config.size,this.camera=new dt(e,this.n,()=>this.draw(),(n,s)=>{let l=this.nearest(n,s);if(l!==null){this.choose(l,null);return}let d=Math.floor(this.camera.px(n)),i=Math.floor(this.camera.py(s));d>=0&&i>=0&&d<this.n&&i<this.n&&this.choose(null,d+i*this.n)},()=>{this.follow&&(this.follow=!1,this.onManual())}),e.addEventListener("pointermove",n=>{if(n.buttons||!this.raw)return;let s=Math.floor(this.camera.px(n.offsetX)),l=Math.floor(this.camera.py(n.offsetY)),d=y("map-coords");if(s>=0&&l>=0&&s<this.n&&l<this.n){let u=l*this.n+s;d.textContent=`${Pr[this.raw[u*8]]} · ${qe(u,this.n)}`}else d.textContent="Außerhalb des Rasters";let i=this.nearest(n.offsetX,n.offsetY);this.hover!==i&&(this.hover=i,this.canvas.style.cursor=i?"pointer":"grab",this.draw())}),e.addEventListener("pointerleave",()=>{this.hover=null,this.draw()}),this.observer=new ResizeObserver(()=>this.draw()),this.observer.observe(e),this.camera.resize()}canvas;w;choose;onManual;camera;layer="land";selection=null;cell=null;follow=!1;observer;frame=null;surface=null;detailCanvas=document.createElement("canvas");detailKey="";raw=null;positions=new Map;old=new Map;hover=null;lastTime=0;raf=0;lastRaster=-1;lastPaint=0;n;rasterBusy=!1;focusOnLoad=!1;destroy(){this.observer.disconnect(),cancelAnimationFrame(this.raf)}nearest(e,r){let a=null,o=Math.max(9,Math.min(16,this.camera.scale*.45));for(let[n,[s,l]]of this.positions){let d=Math.hypot(e-s,r-l);d<o&&(o=d,a=n)}return a}paint(){this.raw&&(this.detailKey="",this.surface=pt(this.raw,this.n,this.frame?.time.seasonal||0,this.w.config.climate,this.layer),this.draw())}async update(e){let r=performance.now(),a=this.frame;if(a?.time.tick!==e.time.tick){if(this.old.clear(),a&&e.time.tick-a.time.tick<=2)for(let n of a.people)this.old.set(n[0],n[1]);this.lastTime=r}this.frame=e;let o=y("legend-content");if(o&&(o.innerHTML=co(this.layer,e.layer)),this.follow||this.focusOnLoad){let n=e.people.find(s=>s[0]===this.selection);n?(this.center(n[1],this.focusOnLoad),this.focusOnLoad=!1):e.life?.died&&(this.follow=!1,this.focusOnLoad=!1,this.onManual())}if(this.draw(),!this.rasterBusy&&(!this.raw||e.time.tick!==this.lastRaster&&(r-this.lastPaint>1600||!e.speed))){this.rasterBusy=!0;try{let n=await Je("raster",{id:this.w.id});if(!this.canvas.isConnected)return;this.raw=n,this.lastRaster=e.time.tick,this.lastPaint=r,this.paint()}finally{this.rasterBusy=!1}}}setLayer(e){this.layer=e,this.frame&&(this.frame.layer=null),y("layer-hint").textContent=ze[e],this.paint()}select(e,r,a){this.selection=e,this.cell=r,this.follow=!1,this.focusOnLoad=a&&!!e;let o=e?this.frame?.people.find(n=>n[0]===e)?.[1]:r;a&&o!=null&&(this.center(o,!0),this.focusOnLoad=!1),this.draw()}center(e,r=!0){this.camera.cx=e%this.n+.5,this.camera.cy=Math.floor(e/this.n)+.5,r&&(this.camera.scale=Math.max(this.camera.scale,Math.max(17,Math.min(24,this.camera.fit*12)))),this.draw()}details(e){let r=this.camera,a=this.n,o=r.scale,n=this.raw;if(o<8||this.layer!=="land")return;let s=[r.width,r.height,r.dpr,r.cx,r.cy,o].join("/");if(s!==this.detailKey){this.detailKey=s;let l=this.detailCanvas;l.width=this.canvas.width,l.height=this.canvas.height;let d=l.getContext("2d");d.setTransform(r.dpr,0,0,r.dpr,0,0),Ar(d,r,n,this.frame.time.seasonal,this.w.config.climate)}e.drawImage(this.detailCanvas,0,0,r.width,r.height);for(let[l,d,i]of this.frame.ground){let u=r.sx(l%a+.5),f=r.sy(Math.floor(l/a)+.5);if(!(u<0||u>r.width||f<0||f>r.height)){if(i>0)for(let p=0;p<3;p++)e.fillStyle=p%2?"#b1845a":"#80583f",e.fillRect(u-o*.36+p*o*.055,f-p*o*.13,o*(.7-.1*p),o*.13);d&&Ce(e,u+o*.21,f+o*.2,2.5,"#f1bc8d","#513d35")}}}overlay(e){let r=this.frame?.layer;if(!r)return;let a=this.camera,o=this.n;if(e.fillStyle="#051920a8",e.fillRect(0,0,a.width,a.height),this.layer==="ties"||this.layer==="trust"){for(let[n,s,l,d]of r){let i=a.sx(n%o+.5),u=a.sy(Math.floor(n/o)+.5),f=a.sx(s%o+.5),p=a.sy(Math.floor(s/o)+.5),c=this.layer==="ties"?"#a0d8ff":l>0?"#6eeabe":l<0?"#ff8b79":"#9ea4a0";e.strokeStyle=c,e.globalAlpha=.6,e.lineWidth=.9+Math.min(2,Math.log2(d+1)*.25);let w=f-i,S=p-u,C=Math.hypot(w,S)||1;if(e.beginPath(),e.moveTo(i,u),e.quadraticCurveTo((i+f)/2-S*.16,(u+p)/2+w*.16,f,p),e.stroke(),C>18){let B=i+w*.65-S*.0728,$=u+S*.65+w*.0728;xo(e,[B+w*4/C,$+S*4/C,B-S*3/C-w*3/C,$+w*3/C-S*3/C,B+S*3/C-w*3/C,$-w*3/C-S*3/C],c)}}e.globalAlpha=1}else{let n=1;for(let[,l]of r)n=Math.max(n,l);let s=["conflicts","mortality"].includes(this.layer);for(let[l,d]of r){let i=a.sx(l%o+.5),u=a.sy(Math.floor(l/o)+.5);if(!d||i<-40||i>a.width+40||u<-40||u>a.height+40)continue;let f=Math.log(1+d)/Math.log(1+n);e.globalAlpha=.38+.6*f,e.fillStyle=s?`hsl(${37-35*f} 95% 63%)`:`hsl(${181-127*f} 93% 63%)`,a.scale>5?e.fillRect(i-a.scale*.5,u-a.scale*.5,a.scale,a.scale):(e.beginPath(),e.arc(i,u,1.7+3.1*f,0,2*Math.PI),e.fill())}e.globalAlpha=1}}marker(e,r,a,o){let[n,,s,l,d,i]=r,u=this.camera.scale,f=n===this.selection,p=n===this.hover,c=Math.min(8,Math.max(3,2.5+u*.22))*(d<5?.8:1),w=i<.3?"#ff786c":mo[s]||"#fff3d4";if((f||p)&&Ce(e,a,o,c+5,"#0a1d26ad",f?"#fff0a1":"#fff",2),u<13?Ce(e,a,o,c,w,"#132c30",1.3):(e.fillStyle="#17281f55",e.beginPath(),e.ellipse(a,o+c*.91,c*1.08,c*.44,0,0,Math.PI*2),e.fill(),e.fillStyle=w,e.strokeStyle="#102427",e.lineWidth=1.6,e.beginPath(),e.roundRect(a-c*.8,o-c*.35,c*1.6,c*1.29,[6,6,2,2]),e.fill(),e.stroke(),Ce(e,a,o-c*.65,c*.67,["#ddaa79","#b77f5c","#805337","#f2ca99"][n%4],"#102427",1.5)),f||p||u>29){let S=`${l} · ${W[s]}`;e.font="600 11px Manrope, system-ui";let C=e.measureText(S).width+16,B=Math.max(4,Math.min(this.camera.width-C-4,a-C/2)),$=o>45?o-c-34:o+c+11;e.beginPath(),e.roundRect(B,$,C,22,6),e.fillStyle="#07191bef",e.fill(),e.fillStyle="#f1faf6",e.fillText(S,B+8,$+15)}}draw(){if(cancelAnimationFrame(this.raf),!this.surface||!this.canvas.isConnected||!this.frame)return;let e=this.camera,r=e.draw(this.surface),a=this.frame,o=this.n;if(this.details(r),this.layer==="land"){let f=1-a.time.light;r.fillStyle=`rgba(12,21,62,${f*.32})`,r.fillRect(0,0,e.width,e.height);let p=r.createRadialGradient(e.width*.46,e.height*.48,e.height*.2,e.width*.5,e.height*.5,Math.max(e.width,e.height)*.72);p.addColorStop(0,"#03161b00"),p.addColorStop(1,"#03111b78"),r.fillStyle=p,r.fillRect(0,0,e.width,e.height)}if(this.overlay(r),this.cell!==null){let f=e.sx(this.cell%o+.5),p=e.sy(Math.floor(this.cell/o)+.5);Ce(r,f,p,Math.max(e.scale*.7,9),"#f9d07944","#ffe4a0",2)}let n=a.speed!==0?Math.min(1,(performance.now()-this.lastTime)/(a.speed===1?440:125)):1;this.positions.clear();let s,l,d=new Map,i=new Map;if(e.scale>10)for(let[,f]of a.people)d.set(f,(d.get(f)??0)+1);for(let f of a.people){let[p,c]=f,w=this.old.get(p)??c,S=e.sx(w%o*(1-n)+c%o*n+.5),C=e.sy(Math.floor(w/o)*(1-n)+Math.floor(c/o)*n+.5);if(S<-22||C<-22||S>e.width+22||C>e.height+22)continue;let B=d.get(c)??1;if(B>1){let $=i.get(c)??0,b=$*2*Math.PI/B;i.set(c,$+1);let P=e.scale*(B===2?.22:.32);S+=Math.cos(b)*P,C+=Math.sin(b)*P}this.positions.set(p,[S,C]),p===this.selection?s=f:p===this.hover?l=f:this.layer==="land"||this.layer==="ties"||this.layer==="trust"?this.marker(r,f,S,C):e.scale>5&&Ce(r,S,C,1.7,"#fffeee88")}if(s){let[f,p]=this.positions.get(s[0]);this.marker(r,s,f,p)}if(l){let[f,p]=this.positions.get(l[0]);this.marker(r,l,f,p)}let u=y("map-zoom");u&&(u.textContent=m(e.scale/e.fit,1)+"×"),n<1&&this.old.size&&(this.raf=requestAnimationFrame(()=>this.draw()))}};var Br={alive:"Bevölkerung",health:"Gesundheit",thirst:"Durst",hunger:"Hunger",knowledge:"Fähigkeiten je Person",ties:"Kontaktbeziehungen",trades:"Tauschvorgänge",joint:"Gemeinsame Ernten",attacks:"Angriffe",learned:"Lernimpulse ≥ 0,20"},Oe=(t,e)=>e==="joint"||e==="trades"||e==="attacks"||e==="learned"?t.totals[e]:t[e];function Ue(t,e,r=!1){let a=t.flatMap(b=>b.data);if(!a.length)return'<p class="note">Noch keine Messpunkte.</p>';if(["health","thirst","hunger","knowledge"].includes(e)&&(t=t.map(b=>({...b,data:b.data.filter(P=>P.alive>0)})),!t.some(b=>b.data.length)))return'<p class="note">Kein Mittelwert ohne lebende Personen.</p>';if(!r&&a.length===1)return`<p class="chart-intro">Startwert erfasst · ${m(Oe(a[0],e),2)}<br>Der Verlauf erscheint nach dem ersten Schritt.</p>`;let n=r?870:330,s=r?244:124,l=r?54:33,d=s-24,i=n-12,u=14,f=1/0,p=0,c=1;for(let b of a)c=Math.max(c,Oe(b,e)),f=Math.min(f,b.tick),p=Math.max(p,b.tick);c=Math.ceil(c);let w=b=>l+(i-l)*(b-f)/Math.max(1,p-f),S=b=>d-(d-u)*b/c,C=b=>b>=1e6?m(b/1e6,1)+"M":b>=1e3?m(b/1e3,b>=1e4?0:1)+"k":m(b,b%1?1:0),B=[0,.5,1].map(b=>`<path d="M${l} ${S(c*b)} H${i}" stroke="#2b4044" stroke-dasharray="3,4"/><text x="${l-6}" y="${S(c*b)+3}" text-anchor="end">${C(c*b)}</text>`).join(""),$=t.map(({data:b,color:P=Fe[0],label:I},F)=>{if(!b.length)return"";let q=b.map((ce,L)=>(L?"L":"M")+w(ce.tick).toFixed(2)+" "+S(Oe(ce,e)).toFixed(2)).join(" "),re=b.at(-1),fe=w(re.tick),me=S(Oe(re,e));return`<g><title>${v(I)} · ${m(Oe(re,e),2)}</title>
     ${t.length===1?`<defs><linearGradient id="wash-${e}-${F}" x2="0" y2="1"><stop stop-color="${P}" stop-opacity=".22"/><stop offset="1" stop-color="${P}" stop-opacity=".015"/></linearGradient></defs>
     <path d="${q} L${fe} ${d} L${w(b[0].tick)} ${d} Z" fill="url(#wash-${e}-${F})"/>`:""}
     <path d="${q}" stroke="${P}" stroke-width="2.1" fill="none" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${fe}" cy="${me}" r="3" fill="${P}"/></g>`}).join("");return`<svg class="graph" role="img" aria-label="${Br[e]} über die Zeit in Stunden" viewBox="0 0 ${n} ${s}">
 ${B}${$}<text x="${l}" y="${s-4}">${C(f)} h</text>${f!==p?`<text x="${i}" y="${s-4}" text-anchor="end">${C(p)} h</text>`:""}</svg>`}function mt(t){return`<select id="metric" aria-label="Messreihe">${Object.entries(Br).map(([e,r])=>`<option value="${e}" ${t===e?"selected":""}>${r}</option>`).join("")}</select>`}function ho(t,e){let r=(a,o,n)=>`<a href="#${a}" class="${t===a?"current":""}">${g(n,17)}${o}</a>`;return`<header class="topbar"><a href="#home" aria-label="Startseite">${he}</a><nav>${r("home","Welten","Earth")}${r("compare","Vergleich","ChartNoAxesCombined")}${r("archive","Archiv","Archive")}</nav>
 <div class="topend"><span class="local"><i></i> ${H?"Im Browser":"Lokal"} · <span id="running-total">${e}</span> aktiv</span>${h("stop","Power","Speichern und beenden","icon quiet")}</div></header>`}var Ve=new Map;async function go(t){let e=t.dataset.seed,r=Number(t.dataset.n),a=e+"-"+r;try{let o=Ve.get(a);if(!o){let s=await Je("preview",{seed:e,size:r});o=pt(s,r),Ve.size>=20&&Ve.delete(Ve.keys().next().value),Ve.set(a,o)}if(!t.isConnected)return;t.width=t.height=r,t.getContext("2d").drawImage(o,0,0),t.classList.add("ready")}catch{t.setAttribute("aria-label","Vorschau nicht verfügbar")}}var ct;function bo(){ct?.disconnect(),ct=new IntersectionObserver(t=>t.forEach(e=>{e.isIntersecting&&(ct?.unobserve(e.target),go(e.target))})),document.querySelectorAll("canvas.preview").forEach(t=>ct.observe(t))}function Dr(t){return`<span class="status ${t.archived?"":t.speed?"running":t.error?"failed":""}"><i></i>${t.archived?"Archiviert":t.error?"Fehler":t.speed?"Läuft · "+(t.speed<0?"Max":t.speed+"×"):"Pausiert"}</span>`}function Tr(t){let e=t.summary;return`<div><span>${g("UsersRound",15)} Lebend</span><strong>${m(e.alive)}</strong></div><div><span>${g("Sunrise",15)} Zeit</span><strong>${j(e.tick,t.config,!1)}</strong></div><div><span>${g("Activity",15)} Generation</span><strong>${e.generation}</strong></div>`}function vo(t){let e=`data-id="${t.id}"`;return`<article class="card" data-world="${t.id}"><a href="#world/${t.id}" class="thumb" aria-label="${v(t.name)} beobachten">
 <canvas class="preview" data-n="${Math.min(t.config.size,512)}" data-seed="${t.seed}" title="${t.config.size>512?"Seed-Vorschau bei 512²":"Startgelände"} · Seed ${t.seed}"></canvas>
 <span id="status-${t.id}">${Dr(t)}</span>
 <span class="corner">${g("ArrowUpRight",19)}</span><div class="card-title"><h2>${v(t.name)}</h2>
 <small>${t.parent?`${g("GitBranch",13)} Von #${t.parent} · `:""}Seed ${t.seed} · ${t.config.size}²</small></div></a>
 <div id="stats-${t.id}" class="card-stats">${Tr(t)}</div>
 <div class="card-commands"><span id="speed-${t.id}">${Rr(t)}</span>
 <a class="button secondary" href="#world/${t.id}">${g("Eye",17)} Öffnen</a>
 <div class="flex-end">${h("copy","Copy","Duplizieren","icon quiet",e)}
 ${h("rename","Pencil","Umbenennen","icon quiet",e)}
 ${t.archived?"":h("archive","Archive","Archivieren","icon quiet",e)}</div></div>
 <div id="error-${t.id}" class="card-error">${v(t.error)}</div></article>`}function Rr(t){return t.archived?h("restore","ArchiveRestore","Reaktivieren","secondary",`data-id="${t.id}"`):h("toggle",t.speed?"Pause":"Play",t.speed?"Pause":"Starten",t.speed?"secondary":"primary",`data-id="${t.id}"`)}function zr(t){T("running-total",String(t.worlds.filter(e=>e.speed).length));for(let e of t.worlds)y("stats-"+e.id)&&(T("stats-"+e.id,Tr(e)),T("status-"+e.id,Dr(e)),T("speed-"+e.id,Rr(e)),T("error-"+e.id,v(e.error)))}function Fr(t,e,r,a){let o=t.worlds.filter(f=>f.speed).length,n=t.worlds.filter(f=>f.archived===(e==="archive")),s=e==="home"&&!n.length,l=`<section class="hero"><div class="intro"><div class="eyebrow"><span></span> Labor für künstliches Leben</div>
 <h1>Deine erste Welt</h1><p>Beobachte, wie Menschen mit begrenztem Wissen überleben, voneinander lernen und ihre Umgebung verändern.</p>
 ${H?`<div class="demo-actions">${h("example","Play","Sofort beobachten","primary large")}${h("create","Plus","Neue Welt","secondary large")}</div><a class="report-link" href="./bericht/">${g("BookOpen",16)} Forschungsbericht öffnen</a>`:h("create","Plus","Neue Welt","primary large")}<div class="legend-line">${g("UsersRound",16)} 100 Menschen <span>·</span> ${g("Map",16)} 512 × 512 Felder</div></div>
 <div class="sample"><canvas class="preview" data-n="512" data-seed="42"></canvas><div class="compass">N<span>↑</span></div>
 <label>${g("Scan",15)} Kartenvorschau &nbsp; / &nbsp; Seed 42</label></div></section>
 <div class="import-row">${h("import","ArchiveRestore","Welt einlesen","quiet")}</div>
 <div class="intro-grid">
 <div>${g("Orbit",26)}<h3>Parallel simulieren</h3><p>Wechsle die Welt, während die anderen unabhängig weiterlaufen.</p></div>
 <div>${g("GitBranch",26)}<h3>Verläufe verzweigen</h3><p>Verändere einen Parameter und vergleiche die Folgen ab derselben Stunde.</p></div>
 <div>${g("FlaskConical",26)}<h3>Muster untersuchen</h3><p>Prüfe Beobachtungen in der Chronik und exportiere die Messwerte.</p></div></div>`,d=`<div class="section-head"><div><div class="eyebrow">${e==="compare"?"Forschung":"Simulationsbibliothek"}</div><h1>${e==="home"?"Meine Welten":e==="archive"?"Archiv":"Welten vergleichen"}</h1></div>
 ${e==="home"?`<div class="world-actions">${h("import","ArchiveRestore","Welt einlesen","secondary")}${h("create","Plus","Neue Welt","primary large")}</div>`:""}</div>`,i=`<label class="search">${g("Search",17)}<input type="search" id="search-world" placeholder="Welt oder Seed suchen" aria-label="Welt oder Seed suchen"></label>`;T("root",ho(e,o)+`<main class="dashboard ${s?"welcome":""}">
 ${s?l:d+(e==="compare"?wo(t,r,a):n.length?`<div class="filter"><span>${n.length} ${n.length===1?"Welt":"Welten"} · ${e==="home"?"Unabhängige Simulationen":"Nur lesbar, bis du sie reaktivierst"}</span>${i}</div><section class="cards">${n.map(vo).join("")}</section><p id="no-matches" hidden>Keine passende Welt gefunden.</p>`:`<div class="empty">${g("Archive",34)}<h2>Das Archiv ist leer</h2><p>Archivierte Welten behalten alle Speicherstände und Berichte.</p></div>`)}
 ${H?`<div class="browser-note">${g("Info",16)} <span>Die Simulation läuft auf diesem Gerät. Den Tab zum Weiterlaufen geöffnet lassen. Vor dem Schließen pausieren. Beim Löschen der Websitedaten gehen lokale Welten verloren.</span></div>`:""}<footer class="identity"><span>${g("Database",14)} Lokaler Speicher · ${H?'Browser<span class="offline-label"> · Offline bereit</span>':"SQLite"}</span>${H?'<a class="report-link" href="./bericht/">Forschungsbericht</a><a class="report-link" href="./lizenzen.txt">Lizenzen</a>':""}<span>${v(t.model)}</span></footer></main>`),bo();let u=y("search-world");u&&(u.oninput=()=>{let f=u.value.toLowerCase(),p=0;for(let c of n){let w=(c.name+" "+c.seed).toLowerCase().includes(f);document.querySelector('[data-world="'+c.id+'"]').hidden=!w,w&&p++}y("no-matches").hidden=p>0})}function wo(t,e,r){return t.worlds.length?`<div class="compare-picks">${t.worlds.map(a=>`<label class="check"><input type="checkbox" class="choose" value="${a.id}" ${r.has(a.id)?"checked":""}>#${a.id} · ${v(a.name)}</label>`).join("")}</div>
 <section class="box comparison"><div class="row"><h3>Verlauf</h3>${mt(e)}</div><div id="compare-chart"></div></section>
 <section class="box table-wrap" id="compare-table"></section>`:`<div class="empty">${g("ChartNoAxesCombined",33)}<h2>Noch keine Welten</h2><p>Erstelle eine Welt oder einen Zweig für deinen ersten Vergleich.</p>${h("create","Plus","Neue Welt","primary")}</div>`}async function Ge(t,e,r){let a=y("compare-chart");if(!a)return;let o=t.worlds.filter(l=>r.has(l.id));if(!o.length){T("compare-chart","<p>Wähle mindestens eine Welt aus.</p>"),T("compare-table","");return}let n=await Promise.all(o.map(async(l,d)=>{let i=await k("history",{id:l.id,limit:1e3,entire:!0});return(i.at(-1)?.tick??-1)<l.summary.tick&&i.push(l.summary),{data:i,color:Fe[d%Fe.length],label:l.name}}));if(!a.isConnected)return;a.innerHTML=Ue(n,e,!0)+`<div class="chart-labels">${n.map(l=>`<span style="--key:${l.color}">${v(l.label)}</span>`).join("")}</div>
 <p class="note">Zeit seit dem Start in Modellstunden. Gesamtverlauf mit bis zu 1.000 Tageswerten je Welt und dem letzten Messwert. Bei langen Reihen bleiben die ersten sieben Tage vollständig. Dazwischen können Spitzen fehlen. Mittelwerte enden mit dem letzten Messpunkt mit Lebenden.</p>`;let s=[["Seed",l=>l.seed],["Felder",l=>l.config.size+"²"],["Ressourcen",l=>m(l.config.resources,2)],["Temperatur",l=>m(l.config.climate,1)+" °C Δ"],["Regen",l=>m(l.config.rainfall,2)],["Kommunikation",l=>l.config.communication?"An":"Aus"],["Gedächtnis",l=>m(l.config.memory,2)],["Lernen",l=>m(l.config.learning,2)],["Vererbung",l=>E(l.config.inheritance)],["Sicht / Gehör",l=>l.config.vision+" / "+l.config.hearing],["Planung",l=>l.config.planning+" h"],["Simuliert",l=>m(l.summary.tick)+" h"],["Start",l=>l.config.population],["Lebend",l=>l.summary.alive],["Geburten",l=>l.summary.totals.births],["Todesfälle",l=>l.summary.totals.deaths],["Gesundheit",l=>l.summary.alive?E(l.summary.health):"–"],["Tausch",l=>l.summary.totals.trades],["Kooperationen",l=>l.summary.totals.joint],["Angriffe",l=>l.summary.totals.attacks],["Lernimpulse",l=>l.summary.totals.learned]];T("compare-table",`<table><thead><tr><th>Messgröße</th>${o.map(l=>`<th><a href="#world/${l.id}">${v(l.name)} ↗</a></th>`).join("")}</tr></thead><tbody>${s.map(([l,d])=>`<tr><th>${l}</th>${o.map(i=>`<td>${d(i)}</td>`).join("")}</tr>`).join("")}</tbody></table>`)}var ie=t=>`<p class="note">${t}</p>`,x=(t,e)=>`<div class="detail"><span>${t}</span><b>${e}</b></div>`,V=(t,e,r="")=>`<div class="row heading"><h3>${g(t,17)}${e}</h3>${r}</div>`,G=(t,e,r="var(--green)",a=E(e))=>`<div class="bar">${x(t,a)}<div><i style="width:${Math.min(100,Math.max(0,e*100))}%;background:${r}"></i></div></div>`,X=t=>`<button class="link" data-act="person" data-person="${t}">#${t}</button>`,Me=(t,e)=>`<button class="link" data-act="locate" data-cell="${t}">${g("MapPin",13)} ${qe(t,e)}</button>`,U=(t,e,r,a,o=!1)=>`<details data-section="${t}" class="fold" ${o?"open":""}><summary>${e} ${a===void 0?"":`<small>${a}</small>`}</summary>${r||ie("Keine Einträge.")}</details>`;function Er(t,e,r){let a=e.summary,o=a.totals;return`<div class="panel-title"><div><div class="eyebrow">Welt #${t.id}</div><h2>${v(t.name)}</h2></div>${h("rename","Pencil","Umbenennen","icon quiet")}</div>
 <div class="note seed">Seed ${t.seed} · ${t.config.size} × ${t.config.size} Felder · ${t.config.arithmetic==="portable"?"Modell 0.1.1":"Modell 0.1.0"}</div>
 ${t.parent?`<a href="#world/${t.parent}" class="parent">${g("GitBranch",15)} Abzweig von #${t.parent} · Stunde ${t.fork_tick}</a>`:""}
 ${e.extinct_at!==null?`<div class="alert">${g("Info")}<div>${e.extinct_at===0?"Ohne Startbevölkerung":"Ausgestorben in Stunde "+e.extinct_at}. Die Umwelt bleibt aktiv.</div></div>`:""}
 <section class="summarybox"><div class="row"><div><div class="micro">Bevölkerung</div><strong class="big">${m(a.alive)}</strong> <span class="note">/ ${m(t.config.population)} gestartet</span></div>
 <div class="births"><span>+${m(o.births)} Geburten</span><span>−${m(o.deaths)} Todesfälle</span></div></div>
 ${Ue([{label:"Lebend",data:r}],"alive")}</section>
 ${a.alive?`${V("HeartPulse","Körperzustand","<small>Mittelwerte</small>")}
 ${G("Gesundheit",a.health)}${G("Energie",a.energy,"#d1e899")}${G("Hunger",a.hunger,"var(--gold)")}${G("Durst",a.thirst,"#86c8f0")}
 <div class="note">${a.critical} über der Hunger- oder Durstschwelle</div>`:""}
 <div class="factgrid">${[["Network","Kontakte",a.ties],["Brain","Fähigkeiten Ø",a.alive?m(a.knowledge,1):"–"],["GitBranch","Generation",a.alive?a.generation:"–"],["Activity","Handlungen",m(o.decisions)]].map(([n,s,l])=>`<div>${g(n,16)}<span>${s}</span><strong>${l}</strong></div>`).join("")}</div>
 ${h("residents","UsersRound","Bewohner ansehen","secondary full")}
 ${U("params","Modellparameter",yo(t))}
 <div class="note caption">${g("Eye",15)} Beobachtermodus · Keine Steuerung der Personen</div>`}function yo(t){let e=t.config;return x("Klima",m(e.climate,1)+" °C Δ")+x("Ressourcen",m(e.resources,2)+"×")+x("Regen",m(e.rainfall,2)+"×")+x("Ufernähe",E(e.shore_bias))+x("Sicht / Gehör",e.vision+" / "+e.hearing)+x("Planung",e.planning+" h")+x("Gedächtnis / Lernen",m(e.memory,2)+" / "+m(e.learning,2))+x("Vererbung / Variation",E(e.inheritance)+" / "+E(e.mutation))+x("Kommunikation",e.communication?"An":"Aus")+x("Jahr",e.days_per_year+" Tage")+x("Autospeichern",e.autosave+" h")+Object.entries(e.ranges).map(([r,[a,o]])=>x(xe[r],m(a,2)+" – "+m(o,2))).join("")}function Ne(t,e,r){let a=e.toLowerCase().trim(),o=t.filter(n=>(n[3]+" #"+n[0]+" "+W[n[2]]).toLowerCase().includes(a));return o.slice(0,r).map(([n,,s,l,d,i])=>`<button class="resident" data-act="person" data-person="${n}"><span class="avatar" style="--hue:${n*127%360}">${l[0]}</span><div><b>${v(l)} <small>#${n}</small></b><small>${m(d,1)} Jahre · ${W[s]}</small></div>
 <span class="vital ${i<.45?"low":""}">${g("HeartPulse",14)} ${E(i)}</span>${g("ChevronRight",16)}</button>`).join("")+(o.length>r?h("more-people","Plus","Mehr anzeigen","secondary full"):"")+(o.length?"":ie("Keine lebende Person gefunden."))}function Xa(t){return`<div class="record"><b>${$t[t.stamp.kind]} #${t.stamp.id}</b><p>${m(t.mass,2)} kg · ${m(t.length,2)} × ${m(t.width,2)} m · ${m(t.heat,1)} °C</p><p>Härte ${E(t.hardness)} · Schärfe ${E(t.sharpness)} · Stabilität ${E(t.stability)} · Haltbarkeit ${E(t.durability)} · Brennbarkeit ${E(t.flammability)} · Leitfähigkeit ${E(t.conductivity)} · Nährwert ${m(t.nutrition,2)} · Tragfähigkeit ${m(t.capacity,2)}</p></div>`}function ko(t,e){let r=t.choice,a=t.alternatives[0],o="";if(a){let n=[["Antrieb",r.need-a.need],["Erfahrung",r.learned-a.learned],["Variation",r.variation-a.variation],["geringere gewichtete Kosten",a.need+a.learned+a.variation-a.score-(r.need+r.learned+r.variation-r.score)]],[s,l]=n.sort((d,i)=>i[1]-d[1])[0];o=`<p>Abstand zu „${W[a.action]}“${a.with?" mit #"+a.with:""} · ${m(r.score-a.score,3)}. ${l>0?`Größter Vorteil im direkten Vergleich war ${s} (+${m(l,3)}).`:"Bei Gleichstand galt die Reihenfolge der Optionen."}${r.score-r.variation<a.score-a.variation?" Ohne die Zufallsanteile läge diese Alternative vorn.":""}</p>`}return`<article class="record"><small>${j(t.tick,e.config)} · ${t.considered} Optionen</small>
 <h4>${W[r.action]} ${r.with?X(r.with):""} ${r.at!==null?Me(r.at,e.config.size):""}</h4>
 <p>Ziel war „${Mt[r.goal]}“. Der höchste Nutzen lag bei ${m(r.score,3)}. Er setzt sich aus Antrieb ${m(r.need,3)}, Erfahrung ${m(r.learned,3)}, gewichteten Kosten ${m(r.need+r.learned+r.variation-r.score,3)} und Variation ${m(r.variation,3)} zusammen.</p>${o}
 <div class="detail"><span>${t.success?"Ausgeführt":"Gescheitert"}</span><b>Rückmeldung ${m(t.reward,3)}</b></div>
 <small>Nächstbeste Alternativen</small>${t.alternatives.map(n=>x(W[n.action]+(n.with?" #"+n.with:""),m(n.score,3))).join("")}</article>`}var So={Location:"Ortsangabe",Need:"Bitte",Offer:"Angebot",Danger:"Warnung",Person:"Person",Observation:"Beobachtung",Past:"Erlebnis",Intent:"Absicht",Technique:"Vorgehensweise",Threat:"Drohung",Refusal:"Ablehnung"};function qr(t,e,r,a){let o=e.body,n=t.config,s=e.memory,l=o.age_hours/(24*n.days_per_year),d=i=>[...i].reverse().map(u=>`<div class="record">${x(W[u.action]+(u.with?" "+X(u.with):""),Me(u.cell,n.size))}<p>Stunde ${u.tick} · Gewicht ${m(u.weight,2)} · Gefühl ${m(u.feeling,2)} · ${u.repeats}×</p></div>`).join("");return`<div class="row"><button class="link" data-act="residents">${g("ArrowLeft",15)} Bewohner</button>${h("overview","X","Schließen","icon quiet")}</div>
 <div class="person-head"><div class="avatar" style="--hue:${e.id*127%360}">${e.name[0]}</div><div><h2>${v(e.name)} <small>#${e.id}</small></h2>
 <small>${m(l,1)} Jahre · Generation ${e.generation}</small></div></div>
 <div class="row person-tools">${Me(e.position,n.size)}${h("follow","Focus",r?"Verfolgung lösen":"Kamera folgen lassen",r?"primary":"secondary")}</div>
 <div class="task"><small>Aktuelle Tätigkeit</small><h3>${W[e.action]}</h3>
 ${e.decisions.length?`<span>${Mt[e.decisions.at(-1).choice.goal]}</span>`:"<span>Erste Entscheidung steht aus</span>"}</div>
 ${G("Gesundheit",o.health)}${G("Energie",o.energy,"#d1e899")}${G("Hunger",o.hunger,"var(--gold)")}${G("Durst",o.thirst,"#86c8f0")}
 ${x("Körpertemperatur",m(o.temperature,1)+" °C")}${x("Verletzungen",E(o.injury))}
 ${x("Eltern",e.parents[0]?e.parents.map(i=>i?X(i):"–").join(" · "):"Startbevölkerung")}
 ${Hr(a,e.id)}
 ${e.gestation?x("Geburt frühestens",j(e.gestation.due,n)):""}${l<2?x("Letzte Betreuung","Stunde "+e.last_care):""}
 ${U("decisions","Entscheidungen und Gründe",e.decisions.slice().reverse().map(i=>ko(i,t)).join(""),e.decisions.length)}
 ${U("genome","Körper und Persönlichkeit",Object.entries(e.genome).map(([i,u])=>x(xe[i],m(u,2))).join(""))}
 ${U("inventory","Inventar",e.inventory.map(Xa).join(""),e.inventory.length)}
 ${U("skills","Fähigkeiten",s.skills.map(i=>`<div class="record">${G(W[i.action],i.level)}<p>${i.practice}× erprobt · ${i.witnessed} Lernimpulse · Erwartung ${m(i.expected,2)} ${i.source?" · zuletzt von "+X(i.source):""}</p></div>`).join("")+x("Werkzeugversuche",e.tools.samples),s.skills.length)}
 ${U("places","Bekannte Orte",s.places.map(i=>`<div class="record">${x($t[i.resource],Me(i.cell,n.size))}<small>Stunde ${i.tick} · Sicherheit ${E(i.confidence)} · ${i.reported_by?"von "+X(i.reported_by):"selbst gesehen"}</small></div>`).join(""),s.places.length)}
 ${U("relations","Beziehungen",e.social.relations.map(i=>`<div class="record">${x(X(i.peer)+" · "+i.encounters+" Kontakte",m(i.trust,2)+" Vertrauen")}<p>Furcht ${E(i.fear)} · Letzter Kontakt h ${i.last}</p></div>`).join(""),e.social.relations.length)}
 ${U("messages","Mitteilungen",e.social.inbox.slice().reverse().map((i,u)=>{let f=typeof i.content=="string"?i.content:Object.keys(i.content)[0];return`<div class="record">${x("h "+m(i.tick)+" · "+So[f],i.accepted?"Akzeptiert":"Verworfen")}<p>${X(i.from)} ${v(a.messages[e.social.inbox.length-1-u])}.</p></div>`}).join(""),e.social.inbox.length)}
 ${U("short","Kurzzeitgedächtnis",d(s.short),s.short.length)}
 ${U("long","Langzeitgedächtnis",d(s.long),s.long.length)}`}function Hr(t,e){return`${t.children.length?x("Kinder",t.children.map(X).join(" · ")):""}${h("biography","BookOpen","Chronik dieser Person","secondary full",`data-person="${e}"`)}`}function Wr(t,e,r){return e?`<button class="link" data-act="residents">${g("ArrowLeft",14)} Bewohner</button><h2>${v(r.person_name)} #${e.id}</h2>
 <p>Verstorben · ${j(e.died,t.config)}</p>
 ${x("Modellursache",Pt[e.cause]||"–")}${x("Alter",m(e.final_age||0,1)+" Jahre")}${x("Letzter Ort",Me(e.last_cell,t.config.size))}
 ${x("Generation",e.generation)}${e.parents?x("Eltern",e.parents.map(X).join(" · ")):""}
 ${Hr(r,e.id)}${V("Brain","Fähigkeiten beim Tod")}${e.lost.map(a=>W[a]).join(", ")||"Keine über der Schwelle."}
 ${V("Activity","Erfolgreiche Handlungen")}${Ie(e.successes,W)}`:ie("Person nicht gefunden.")}var Co={Ocean:"Meer",Lake:"See",River:"Fluss",Coast:"Küste",Grass:"Grasland",Forest:"Wald",Mountain:"Gebirge",Steppe:"Steppe",Alpine:"Hochgebirge"};function Or(t,e,r){let a=e.tile,o=e.heat;return`<div class="row">${V("MapPin","Feld "+qe(e.cell,t.config.size))}${h("overview","X","Schließen","icon quiet")}</div><h2>${Co[a.biome]}</h2>
 ${x("Lufttemperatur",m(e.air,1)+" °C")}${x("Niederschlagsindex",m(e.rain,2))}${x("Höhe",a.height)}${x("Süßwasser erreichbar",e.water?"Ja":"Nein")}
 ${G("Bodenfruchtbarkeit",a.fertility/255)}${G("Nutzungsschäden",a.wear/255,"var(--gold)")}
 ${V("Leaf","Vorräte")}${G("Nahrung",a.food/255,"#efcf72",String(a.food))}${G("Holz",a.wood/255,"#97cb7d",String(a.wood))}${G("Stein",a.stone/255,"#adbac0",String(a.stone))}
 ${e.site?.pile?V("SquareStack","Stapel")+Xa(e.site.pile):""}${e.site?.loose.length?V("Backpack","Abgelegte Objekte")+e.site.loose.map(Xa).join(""):""}
 ${V("History","Seit Beginn")}${x("Ankünfte",o?.moves||0)}${x("Entnommene Einheiten",o?.extracted||0)}${x("Konflikte",o?.conflicts||0)}${x("Todesfälle",o?.deaths||0)}
 ${V("UsersRound","Personen auf dem Feld")}${Ne(r.people.filter(n=>n[1]===e.cell),"",1/0)}`}function Ie(t,e){return Object.entries(t).sort((r,a)=>a[1]-r[1]).map(([r,a])=>x(e[r]||v(r),m(a))).join("")||ie("Noch keine Messung.")}function Ur(t,e,r,a){let o=Object.values(e.findings),n=t.summary.totals;return`${V("FlaskConical","Forschung",`<small>${v(e.analysis)}</small>`)}
 <div class="summarybox">${mt(a)}${Ue([{label:"Verlauf",data:r}],a)}<div class="note">Modellstunden · bis zu 500 Tageswerte und aktueller Stand. Mittelwerte nur bei lebender Bevölkerung.</div></div>
 <div class="row exports">${h("csv","Download","Personen-CSV","secondary")}${h("json","Download","Bericht-JSON","secondary")}</div>
 ${V("Network","Muster",`<small>${o.length} Schwellen erreicht</small>`)}
 ${o.map(s=>`<div class="record finding"><small>Stunde ${s.tick}</small><h4>${v(s.rule)}</h4><p>${v(s.evidence)}</p><p class="caution">${v(s.limit)}</p></div>`).join("")||ie("Bisher hat kein beobachtetes Muster die festgelegten Schwellen erreicht.")}
 ${V("Activity","Beobachtete Folgen")}
 ${x("Spitzenbevölkerung",e.peak)}${x("Personenstunden",m(e.person_hours))}${x("Höchste Generation",e.peak_generation)}
 ${x("Freiwillige Übergaben",m(n.gifts))}${x("Angebote / Tausch",m(n.offers)+" / "+m(n.trades))}
 ${x("Gemeinsame Ernten",m(n.joint))}${x("Hilfe / Betreuung",m(n.aid)+" / "+m(n.care))}
 ${x("Angriffe / Wegnahmen",m(n.attacks)+" / "+m(n.thefts))}${x("Mitteilungen",m(n.messages))}
 ${x("Lernimpuls mit späterer Praxis",e.chain_count)}${x("Längstes stabiles Netz",e.group_days+" Tage")}
 ${U("actions","Entscheidungen",Ie(e.counts,W))}
 ${U("causes","Todesursachen",Ie(e.causes,Pt))}
 ${U("skills","Wissen am letzten Tagesende",Ie(e.skills,W))}
 ${U("losses","Wissensverluste in der Population",ie("Zahl der Tageswechsel von mindestens einer Person mit Kenntnisstand ≥ 0,20 auf keine.")+Ie(e.losses,W))}
 ${U("dyads","Häufige Kontakte",e.pairs.map(s=>x(X(s.low)+" ↔ "+X(s.high),s.exchange.count+" Tausch · "+s.joint.count+" Ernten")).join(""))}
 ${V("Database","Auf Datenträger")}${x("Speicherstände",Ee(e.size[0]))}${x("Chronik",Ee(e.size[1]))}${x("Tageswerte",Ee(e.size[2]))}
 ${ie("Alle Befunde gelten für dieses Modell. Die Kriterien stehen in docs/EMERGENZ.md.")}`}function Vr(t,e,r,a,o,n,s,l,d,i){let u=["Geburt","Tod","Abstammung","Muster","Kooperation","Tausch","Übergabe","Konflikt","Hilfe","Betreuung","Nachwuchs","Abwehr","Lernen","Wissen","Mitteilung","Material","Versorgung","Bewegung","Eingriff"];return`${V("BookOpen","Weltchronik")}<div class="segments">${["Tag","Jahr","Jahrhundert"].map((f,p)=>{let c=["day","year","century"][p];return`<button data-act="period" data-value="${c}" class="${c===o?"active":""}">${f}</button>`}).join("")}</div>
 <div class="report"><div class="row">${h("prev-period","ChevronLeft","Vorheriger Zeitraum","icon quiet",e.from===0?"disabled":"")}
 <small>${j(e.from,t.config,!1)} – h ${e.to}</small>${h("next-period","ChevronRight","Nächster Zeitraum","icon quiet",n===null?"disabled":"")}</div><p>${v(e.text)}</p></div>
 <div class="row heading"><h3>Einträge</h3><select id="kind" aria-label="Chronik filtern"><option value="">Alle Ereignisse</option>${u.map(f=>`<option ${a===f?"selected":""}>${f}</option>`).join("")}</select></div>
 ${i?h("without-person","X","Person #"+i+" · Filter lösen","secondary full"):""}
 <div class="chronicle-options">
 <label class="check"><input type="checkbox" id="only-period" ${l?"checked":""}> Nur Berichtszeitraum</label>
 <div class="inline"><input aria-label="Zur Modellstunde" id="jump-hour" type="number" min="0" max="${t.summary.tick}" placeholder="Modellstunde" required>${h("jump-hour","ArrowRight","Zum Zeitraum","icon")}</div>
 <div class="row">${h("oldest","History","Älteste zuerst",d&&!s?"primary":"secondary")}${h("latest","RefreshCw","Neueste zuerst",!d&&!s?"primary":"secondary")}</div>
 </div>
 <div class="timeline">${r.map(f=>`<article class="event" data-kind="${v(f.kind)}"><small>${j(f.tick,t.config)} · #${f.seq}</small><h4>${v(f.kind)} ${f.kind!=="Eingriff"?Me(f.cell,t.config.size):""}</h4><p>${v(f.text)}</p>
 ${f.uncertainty?`<p class="caution">${v(f.uncertainty)}</p>`:""}
 ${f.people.length?`<div>Personen ${f.people.slice(0,12).map(X).join(" ")}</div>`:""}
 ${f.prior.length?`<div>Frühere Einträge ${f.prior.slice(0,6).map(p=>`<button class="link" data-act="prior" data-seq="${p}">#${p}</button>`).join(" ")}</div>`:""}</article>`).join("")||ie("Keine passenden Einträge.")}</div>
 ${r.length===40?h("older","History",d?"Neuere Ereignisse":"Ältere Ereignisse","secondary full"):""}`}function Gr(t,e){return`${V("Save","Speicherstände")}${t.archived?"":h("save","Plus","Momentaufnahme","primary full")}
 ${h("transfer","Download","Welt übertragen","secondary full transfer-button")}
 <p class="note">Speichert Startwerte, Abzweige, manuelle Stände und Prüfsumme als kleine Datei. Auf einem anderen Gerät über „Welt einlesen“ nachrechnen.</p>
 ${ie("Jeder Stand kann als eigener Zweig fortgesetzt werden. Acht automatische Stände, der letzte Pausenstand und alle manuellen Stände bleiben erhalten.")}
 ${e.map(r=>`<div class="record saveitem"><div class="row"><small>${j(r.tick,t.config)}</small><small>${Ee(r.size)}</small></div><h4>${v(r.label)}</h4>
 <small>${v(r.created)} UTC · #${r.id}</small>
 ${h("branch","GitBranch","Ab hier verzweigen","secondary full",`data-save="${r.id}" data-tick="${r.tick}"`)}</div>`).join("")}`}var se="home",ee="overview",ae,O=null,A=null,te=null,be="alive",bt=[],_a=-100,Ja=0,pe=!1,Za=!1,xt=!1,D=0,Ke="",Be=50,Xe="",Z=null,De=null,Ze="day",je=null,Qa=[],Ya="",er="",Ir=0,Pe=0,tr=1,_e,Te=!1,Ae=!1,_=0,le=new Set,ue=y("root"),Nr=()=>matchMedia("(min-width: 861px)").matches;function Mo(){y("watch")?.classList.remove("hidden-panel")}function $e(t,e=!0,r){ee=t,D++,Pe=0,e&&Mo(),A&&t!=="person"&&t!=="site"&&(A.selection=null,A.cell=null,A.follow=!1,A.draw()),document.querySelectorAll("[data-panel]").forEach(o=>o.classList.toggle("active",o.dataset.panel===t));let a=y("panel");a&&(a.scrollTop=0,a.innerHTML='<div class="loading">Lade …</div>'),t==="residents"&&(Ke="",Be=50,T("panel",`<div class="row heading"><h2>Bewohner</h2>${h("overview","X","Schließen","icon quiet")}</div>
    <label class="search">${g("Search",16)}<input type="search" id="person-search" placeholder="Name, Nummer oder Tätigkeit" aria-label="Bewohner suchen"></label>
    <div id="resident-list"></div>`)),t==="chronicle"&&(Z=null,De=null,Xe="",_e=r,Te=!1,Ae=!1,_=0),R()}function jr(t,e,r=!1){A&&(A.select(t,e,r),$e(t!==null?"person":"site"))}function $o(t){let e=ae.worlds.map(r=>`<option value="${r.id}" ${r.id===t.id?"selected":""}>${v(r.name)} · #${r.id} ${r.archived?" (Archiv)":r.speed?" ●":""}</option>`).join("");return`<main class="watch ${Nr()?"":"hidden-panel"}" id="watch">
 <header class="watchbar">
 ${Q?`<div class="world-nav guest-title">${it}<b>${v(t.name)}</b></div>`:`<div class="world-nav"><a class="button icon quiet" href="#home" title="Alle Welten" aria-label="Alle Welten">${g("ArrowLeft",20)}</a><a href="#home" class="mark" aria-label="GENESIS">${it}</a><select id="switch" aria-label="Welt wechseln">${e}</select></div>`}
 <div class="controls" id="controls"></div>
 <div class="utilities"><span class="hz" id="hz"></span>${t.archived?h("restore","ArchiveRestore","Reaktivieren","secondary"):h("save","Save","Speichern","secondary")}
 ${H||Q?"":h("mobile","Smartphone","Am Handy beobachten","icon quiet")}${h("copy","Copy","Duplizieren","icon quiet")}${h("panel","PanelRight","Seitenleiste umschalten","icon")}</div>
 </header>
 <section class="workspace"><section class="map" aria-label="Weltkarte">
 <canvas id="world-map" tabindex="0" aria-label="Karte. Ziehen oder Pfeiltasten zum Bewegen, Mausrad oder Plus und Minus zum Zoomen."></canvas>
 <div class="map-info"><div id="clock" class="glass"></div><div class="layer glass">${g("Layers",17)}<select id="layer" aria-label="Kartenansicht">${Object.entries(Qe).map(([r,a])=>`<option value="${r}">${a}</option>`).join("")}</select><button class="icon quiet key-trigger" popovertarget="legend" aria-label="Kartenlegende" title="Kartenlegende">${g("Info",16)}</button></div></div>
 <div popover id="legend" class="map-legend glass"><button class="icon quiet" popovertarget="legend" popovertargetaction="hide" aria-label="Legende schließen">${g("X",16)}</button><div id="legend-content"></div></div>
 <div class="zoom glass">${h("in","Plus","Vergrößern","icon quiet")}<span id="map-zoom">1×</span>${h("out","Minus","Verkleinern","icon quiet")}${h("fit","Scan","Gesamtansicht","icon quiet")}</div>
 <div class="map-footer"><div class="glass"><span id="map-coords">${t.config.size} × ${t.config.size}</span><span id="layer-hint">${ze.land}</span></div>
 <button class="glass" data-act="residents">${g("UsersRound",16)}<b id="population">${t.summary.alive}</b></button></div>
 <div class="map-error" id="map-error"></div></section>
 <aside class="inspector"><nav class="tabs">
 ${[["overview","Earth","Welt"],["residents","UsersRound","Personen"],["chronicle","BookOpen","Chronik"],["research","FlaskConical","Forschung"],["saves","History","Stände"]].map(([r,a,o])=>`<button data-panel="${r}" class="${r==="overview"?"active":""}">${g(a,17)}${o}</button>`).join("")}
 ${h("panel","X","Karte vergrößern","icon quiet close-mobile")}</nav>
 <div id="panel" class="panel"><div class="loading">Daten werden geladen …</div></div></aside></section></main>`}function Po(t){let e=t.archived?"disabled":"",r=String(t.speed)+"-"+t.archived;Q?T("controls",`<span class="live-guest">${g("Eye",15)} Nur lesen · ${t.speed?t.speed<0?"Max":t.speed+"×":"Pausiert"}</span>`):Ya!==r&&(Ya=r,T("controls",h("toggle",t.speed?"Pause":"Play",t.speed?"Pausieren":"Starten","icon primary",e)+h("step","StepForward","Einzelschritt","icon quiet",t.speed?"disabled":e)+`<div class="segments">${[1,5,20,100,-1].map(o=>`<button data-act="speed" data-value="${o}" ${e} class="${o===t.speed?"active":""}">${o<0?"Max":o+"×"}</button>`).join("")}</div>`)),T("hz",t.archived?"Archiv":t.speed?m(t.hz,1)+" h/s":"Pausiert");let a=t.time;T("clock",`${g(a.light>.2?"Sun":"Moon",18)}<div><b>${mr[a.season]} · ${At(a.hour)}</b><small>Jahr ${a.year} · Tag ${a.day} · ${m(a.tick)} h</small></div>`),T("population",m(t.summary.alive)),T("map-error",v(t.error))}function ht(t){let e=y("panel");if(!e)return;let r=e.scrollTop,a=new Map(Array.from(e.querySelectorAll("details"),o=>[o.dataset.section,o.open]));e.contains(document.activeElement)&&["INPUT","SELECT"].includes(document.activeElement?.tagName||"")||e.dataset.key===String(D)&&e.innerHTML===t||(e.dataset.key=String(D),e.innerHTML=t,e.querySelectorAll("details").forEach(o=>{a.has(o.dataset.section)&&(o.open=a.get(o.dataset.section))}),e.scrollTop=r)}async function Ao(t,e,r){if(ee==="residents"){T("resident-list",Ne(e.people,Ke,Be));return}if(ee==="person"){e.person?ht(qr(t,e.person,!!A?.follow,e)):e.life&&ht(Wr(t,e.life,e));return}if(ee==="site"){e.site&&ht(Or(t,e.site,e));return}let a="",o=t.id;if(ee==="overview"||ee==="research"){if(Math.floor(_a/24)!==Math.floor(e.time.tick/24)||!bt.length){let s=await k("history",{id:o,entire:!0,limit:500});if(r!==D)return;bt=s,_a=e.time.tick}let n=bt.slice();e.time.tick>(n.at(-1)?.tick??-1)&&n.push(e.summary),a=ee==="overview"?Er(t,e,n):Ur(e,await k("analysis",{id:o}),n,be)}else if(ee==="saves")a=Gr(t,await k("saves",{id:o}));else if(ee==="chronicle"){let n=await k("report",{id:o,period:Ze,at:De});if(r!==D)return;let s={after:_,ascending:Ae,person:_e,...Te?{from:n.from?n.from+1:0,through:n.to}:{}},l=await k("events",{id:o,before:Z,kind:Xe,filter:s,limit:40});if(r!==D)return;Qa=l,je=n,a=Vr(t,n,l,Xe,Ze,De,Z!==null||_>0,Te,Ae,_e)}r===D&&ht(a)}async function R(t=!0){if(!O||!A||pe)return;if(Za){xt=xt||t;return}Za=!0;let e=D,r=A,a=O;try{let o=await k("frame",{id:a.id,layer:r.layer,person:r.selection,cell:r.cell});if(e!==D||r!==A)return;let n=o.time.tick!==te?.time.tick||o.speed!==te?.speed;if(te=o,a.summary=o.summary,a.speed=o.speed,a.hz=o.hz,Po(o),(n||t)&&await r.update(o),e!==D)return;let s=performance.now();(t||Pe===0||n&&s-Pe>(ee==="person"?350:850))&&(Pe=s,await Ao(a,o,e))}catch(o){e===D&&Y(o)}finally{Za=!1,xt&&(xt=!1,R())}}async function Le(){let t=++D;if(A?.destroy(),A=null,O=null,te=null,Ya="",bt=[],_a=-100,Pe=0,er="",pe)return;let[e,r]=location.hash.slice(1).split("/");if(Q&&(e!=="world"||!r||!location.hash.split("/")[2])){ue.innerHTML=`<div class="empty ended">${he}<h2>Leselink fehlt</h2><p>Scanne den aktuellen QR-Code auf dem Computer.</p></div>`;return}se=e==="compare"||e==="archive"||e==="world"?e:"home";let a=await k("catalog");if(D===t)if(ae=a,Ja=Date.now(),window.scrollTo(0,0),se==="world"){if(O=ae.worlds.find(o=>o.id===Number(r))||null,!O){location.hash="home";return}document.title=O.name+" · GENESIS",ee="overview",tr=O.speed||1,ue.innerHTML=$o(O),A=new ut(y("world-map"),O,jr,()=>{Pe=0,R()}),await R()}else document.title="GENESIS · The Emergence Project",le.size||a.worlds.slice(0,3).forEach(o=>le.add(o.id)),Fr(a,se,be,le),er=Kr(a),se==="compare"&&await Ge(a,be,le)}var Kr=t=>JSON.stringify(t.worlds.map(e=>[e.id,e.name,e.archived]));async function Xr(){if(pe||se==="world"||!ae||y("modal").open)return;let t=await k("catalog");if(!(pe||O||location.hash.startsWith("#world/"))){if(ae=t,Kr(t)!==er){await Le();return}zr(t),se==="compare"&&await Ge(t,be,le)}}async function gt(t){le.add(t),location.hash="world/"+t}function Lo(t){if(!je||!O)return;let e=Ze==="day"?24:O.config.days_per_year*24*(Ze==="year"?1:100);De=t<0?Math.max(1,je.from):je.to+e>=O.summary.tick?null:je.to+e}async function Bo(t){if(!ae||pe)return;if(t.dataset.panel){$e(t.dataset.panel);return}let e=t.dataset.act,r=t.dataset.value||"";if(e==="example"&&H){let s=t;s.disabled=!0,s.textContent="Erzeuge Welt …";try{let l=await k("create",{name:"Morgenrot",config:{seed:"42"}});await k("speed",{id:l.id,speed:1}),await gt(l.id)}finally{s.disabled=!1,s.textContent="Sofort beobachten"}return}if(e==="create"){vr(ae.defaults,gt);return}if(e==="import"&&!Q){$r(gt);return}if(e==="stop"){ja("GENESIS beenden","Alle laufenden Welten werden gespeichert und pausiert. Danach kannst du den Tab schließen.","Speichern und beenden",async()=>{await k("stop"),pe=!0,ue.innerHTML=`<div class="empty ended">${he}<h2>Alle Welten gespeichert</h2><p>Du kannst den Tab jetzt schließen. ${H?"Lade die Seite zum Fortsetzen neu.":"Starte GENESIS zum Fortsetzen erneut."}</p></div>`});return}let a=t.dataset.id?ae.worlds.find(s=>s.id===Number(t.dataset.id)):O;if(!a)return;let o=a.id;if(e==="mobile"&&!Q&&!H){await kr(a);return}if(e==="transfer"&&!Q){await Mr(a);return}if(e==="archive"){ja("Welt archivieren",a.name+" wird gespeichert und pausiert. Du kannst sie im Archiv jederzeit reaktivieren.","Archivieren",async()=>{await k("archive",{id:o,archived:!0}),await Le()});return}if(e==="restore"){await k("archive",{id:o,archived:!1}),se==="archive"?location.hash="home":await Le();return}if(e==="copy"||e==="branch"){wr(a,e==="copy"?null:Number(t.dataset.save),Number(t.dataset.tick)||0,gt);return}if(e==="rename"||e==="save"){yr(a,e==="rename",async()=>{e==="rename"?await Le():($e("saves"),await R())});return}if(e==="speed"||e==="toggle"||e==="step"){if(e==="step")await k("step",{id:o});else{let s=e==="toggle"?a.speed?0:O?tr:1:Number(r);s&&(tr=s),await k("speed",{id:o,speed:s})}O?await R():await Xr();return}if(!A||!te)return;let n=A.camera;switch(e){case"panel":y("watch").classList.toggle("hidden-panel");break;case"in":case"out":n.zoom(e==="in"?1.5:1/1.5);break;case"fit":A.follow=!1,n.reset(),await R();break;case"overview":case"residents":$e(e);break;case"more-people":Be+=75,T("resident-list",Ne(te.people,Ke,Be));break;case"person":jr(Number(t.dataset.person),null,!0);break;case"locate":A.follow=!1,A.center(Number(t.dataset.cell)),A.cell=Number(t.dataset.cell),A.draw(),Nr()||y("watch").classList.add("hidden-panel"),await R();break;case"follow":A.follow=!A.follow,A.follow&&te.person&&A.center(te.person.position),await R();break;case"biography":$e("chronicle",!0,Number(t.dataset.person));break;case"without-person":_e=void 0,Z=null,_=0,D++,await R();break;case"period":Ze=r,De=null,Z=null,_=0,D++,await R();break;case"prev-period":case"next-period":Lo(e==="prev-period"?-1:1),Z=null,_=0,D++,await R();break;case"jump-hour":{let s=y("jump-hour");if(!s.reportValidity())return;De=Number(s.value),Te=!0,Z=null,_=0,D++,await R();break}case"prior":case"older":case"latest":case"oldest":e==="prior"&&(Xe="",_e=void 0,Te=!1,Ae=!1,Z=Number(t.dataset.seq)+1,_=0),e==="older"&&(Ae?_=Qa.at(-1)?.seq??0:Z=Qa.at(-1)?.seq??null),(e==="latest"||e==="oldest")&&(Ae=e==="oldest",Z=null,_=0),D++,await R(),y("panel").scrollTop=0;break;case"csv":case"json":await ur(o,e);break}}ue.addEventListener("click",t=>{let e=t.target.closest("button");!e||e.hasAttribute("disabled")||Bo(e).catch(Y)});ue.addEventListener("change",t=>{let e=t.target;if(e.id==="switch"){location.hash="world/"+e.value;return}if(e.id==="layer"&&(D++,A?.setLayer(e.value),R()),e.id==="kind"&&(Xe=e.value,Z=null,_=0,D++,e.blur(),R()),e.id==="only-period"&&(Te=e.checked,Z=null,_=0,D++,e.blur(),R()),e.id==="metric"&&(be=e.value,e.blur(),se==="world"?(D++,R()):Ge(ae,be,le).catch(Y)),e.classList.contains("choose")){let r=Number(e.value);t.target.checked?le.add(r):le.delete(r),Ge(ae,be,le).catch(Y)}});ue.addEventListener("input",t=>{let e=t.target;e.id==="person-search"&&te&&(Ke=e.value,Be=50,T("resident-list",Ne(te.people,Ke,Be)))});window.addEventListener("keydown",t=>{se!=="world"||y("modal").open||["INPUT","SELECT","BUTTON","A"].includes(t.target.tagName)||(!Q&&t.key===" "&&(t.preventDefault(),N('[data-act="toggle"]').click()),t.key==="Escape"&&$e("overview"))});window.addEventListener("hashchange",()=>{Le().catch(Y)});setInterval(()=>{!ae||pe||document.hidden||(se==="world"?(te?.speed||Date.now()-Ir>1200)&&(Ir=Date.now(),R(!1)):Date.now()-Ja>2e3&&(Ja=Date.now(),Xr().catch(Y)))},165);document.addEventListener("visibilitychange",()=>{!document.hidden&&!pe&&R()});H&&(ue.innerHTML=`<div class="empty ended">${he}<h2>Simulation wird geladen …</h2><p>Rust-Kern und lokale Welten werden geöffnet.</p><a class="report-link" href="./bericht/">Zum Forschungsbericht</a></div>`);Le().catch(t=>{Y(t),ue.innerHTML=`<div class="empty ended">${he}<h2>${H?"Browserkern nicht verfügbar":Q?"Leselink nicht verfügbar":"Lokaler Dienst nicht erreichbar"}</h2><p>${v(t instanceof Error?t.message:"Bitte erneut laden.")}</p>${H?'<a class="report-link" href="./bericht/">Zum Bericht</a>':""}</div>`});H&&"serviceWorker"in navigator&&navigator.serviceWorker.register("./sw.js",{scope:"./",updateViaCache:"none"}).then(()=>navigator.serviceWorker.ready).then(()=>{document.body.classList.add("ready-offline")}).catch(()=>{});})();
