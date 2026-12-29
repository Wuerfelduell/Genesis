"use strict";(()=>{var ct=null;function xt(){return ct||(ct=new Promise((t,e)=>{let a=indexedDB.open("genesis-worlds-v1",1);a.onupgradeneeded=()=>{let r=a.result;r.createObjectStore("worlds",{keyPath:"id",autoIncrement:!0}),r.createObjectStore("saves",{keyPath:"id",autoIncrement:!0}).createIndex("world","world"),r.createObjectStore("states"),r.createObjectStore("events",{keyPath:["world","seq"]}),r.createObjectStore("days")},a.onerror=()=>e(a.error),a.onblocked=()=>e(Error("Speicher blockiert. Andere GENESIS-Tabs schließen.")),a.onsuccess=()=>{a.result.onversionchange=()=>a.result.close(),t(a.result)}})),ct}var ht=t=>new Promise((e,a)=>{t.onsuccess=()=>e(t.result),t.onerror=()=>a(t.error)});var qr=(t,e=0,a=Number.MAX_SAFE_INTEGER)=>IDBKeyRange.bound([t,e],[t,a]);async function Xa(){let t=await xt();return(await ht(t.transaction("worlds").objectStore("worlds").getAll())).reverse()}async function Za(t){let e=await xt();return(await ht(e.transaction("saves").objectStore("saves").index("world").getAll(t))).reverse()}async function _a(t){let e=await xt();return ht(e.transaction("days").objectStore("days").getAll(qr(t)))}function Ja(t,e,a){let r=t.length-1;if(t.length<=e||!a||e<2)return t.slice(-e);let o=e>=12?7:0;return Array.from({length:e},(n,s)=>t[s<o?s:o+Math.floor((s-o)*(r-o)/(e-1-o))])}var j=new Map,he,Qa,Hr=document.querySelector('meta[name="build"]')?.content||"1",ge=class{worker;status;used=Date.now();counter=0;requests=new Map;failed=!1;constructor(){this.worker=new Worker("./worker.js?v="+Hr),this.worker.onmessage=({data:e})=>{if(e.status){this.status=e.status;return}let a=this.requests.get(e.seq);a&&(this.requests.delete(e.seq),e.error?a.fail(Error(e.error)):a.ok(e.result))},this.worker.onerror=()=>{this.failed=!0,this.close()}}ask(e,a){return this.used=Date.now(),new Promise((r,o)=>{if(this.failed){o(Error("Browserkern unterbrochen. Seite bitte neu laden."));return}let n=++this.counter;this.requests.set(n,{ok:s=>r(s),fail:o}),this.worker.postMessage({seq:n,op:e,args:a})})}idle(){return!this.requests.size&&!this.status?.speed&&!this.status?.error&&Date.now()-this.used>45e3}close(){this.worker.terminate();for(let e of this.requests.values())e.fail(Error("Browserprozess beendet."));this.requests.clear()}},Wr,tr;function Or(){return navigator.locks?Wr??=new Promise((t,e)=>{navigator.locks.request("genesis-welten-v1",{ifAvailable:!0},async a=>{if(!a){e(Error("GENESIS ist in einem anderen Tab geöffnet. Schließe ihn und lade diese Seite neu."));return}t(),await new Promise(r=>{tr=r})}).catch(e)}):Promise.resolve()}function Ya(t){let e=j.get(t);return e||(e=new ge,j.set(t,e)),e}var er=!1;function Ur(){er||(er=!0,setInterval(()=>{for(let[t,e]of j)e.idle()&&(e.close(),j.delete(t));he?.idle()&&(he.close(),he=void 0)},1e4),document.addEventListener("visibilitychange",()=>{if(document.hidden)for(let[t,e]of j)e.status?.speed&&e.ask("mark",{id:t}).catch(()=>{})}),window.addEventListener("pageshow",t=>{t.persisted&&location.reload()}))}async function Gr(t,e){Ur(),await Or();let a=Number(e.id);if(t==="catalog")return Qa??=(he??=new ge).ask("defaults",{}),{worlds:(await Xa()).map(o=>({...o,...j.get(o.id)?.status})),model:"genesis-0.1.0",defaults:await Qa};if(t==="stop"){await Promise.all([...j].map(([r,o])=>o.ask("mark",{id:r})));for(let r of j.values())r.close();return j.clear(),he?.close(),tr?.(),{stopped:!0}}if(t==="preview")return(he??=new ge).ask(t,e);if(t==="create"||t==="branch"){t==="branch"&&!e.save&&(e={...e,save:await Ya(a).ask("mark",{id:a})});let r=new ge;try{let o=await r.ask(t,e);return j.set(o.id,r),o}catch(o){throw r.close(),o}}return t==="saves"?Za(a):t==="history"&&!j.has(a)?Ja(await _a(a),Number(e.limit??240),!!e.entire):Ya(a).ask(t,e)}async function ar(t,e){let a=await Gr(t,e);if(a instanceof Uint8Array){let r=t==="export"?e.format==="csv"?"text/csv":"application/json":"application/octet-stream";return new Response(a.buffer,{headers:{"Content-Type":r}})}return Response.json(a)}var V=document.body.classList.contains("portable"),pe=document.body.classList.contains("guest");async function gt(t,e={}){if(V)return ar(t,e);let a=await fetch("/api",{method:"POST",headers:{"Content-Type":"application/json","X-Genesis":"1",...pe?{"X-Genesis-Key":location.hash.split("/")[2]||""}:{}},body:JSON.stringify({op:t,...e})});if(!a.ok){let r=await a.json().catch(()=>({}));throw new Error(r.error||"Lokaler Dienst nicht erreichbar")}return a}async function B(t,e={}){return(await gt(t,e)).json()}async function Ne(t,e){return new Uint8Array(await(await gt(t,e)).arrayBuffer())}async function rr(t,e){let a=await(await gt("export",{id:t,format:e})).blob(),r=document.createElement("a");r.href=URL.createObjectURL(a),r.download=`genesis-${t}.${e}`,r.click(),setTimeout(()=>URL.revokeObjectURL(r.href),3e4)}var H={Observe:"Beobachten",Explore:"Erkunden",Approach:"Annähern",Follow:"Folgen",Avoid:"Ausweichen",TravelWater:"Wasser suchen",TravelFood:"Nahrung suchen",Drink:"Trinken",Harvest:"Ernten",Eat:"Essen",Rest:"Ruhen",Gather:"Sammeln",Drop:"Ablegen",Split:"Zerteilen",Join:"Verbinden",Stack:"Stapeln",Heat:"Erhitzen",Shape:"Formen",Work:"Bearbeiten",Use:"Werkzeug nutzen",Ask:"Bitten",Help:"Helfen",Share:"Teilen",Give:"Übergeben",Take:"Wegnehmen",Offer:"Anbieten",Exchange:"Tauschen",Refuse:"Ablehnen",Warn:"Warnen",Threaten:"Drohen",Defend:"Abwehren",Attack:"Angreifen",Inform:"Berichten",Cooperate:"Gemeinsam ernten",Care:"Betreuen",Reproduce:"Fortpflanzung"},bt={Water:"Durst stillen",Food:"Nahrung sichern",Energy:"Kräfte sammeln",Warmth:"Temperatur regulieren",Explore:"Umgebung kennenlernen",Safety:"Gefahr verringern",Contact:"Kontakt aufnehmen",Support:"Unterstützung",Material:"Material beschaffen",Experiment:"Material erproben",Offspring:"Nachwuchs"},ue={age:"Alter",health:"Gesundheit",energy:"Energie",hunger:"Hunger",thirst:"Durst",injury:"Verletzungen",temperature:"Körpertemperatur",speed:"Tempo",strength:"Kraft",endurance:"Ausdauer",lifespan:"Altersgrenze",curiosity:"Neugier",patience:"Geduld",risk:"Risikobereitschaft",impulse:"Impulsivität",learning:"Lernfähigkeit",memory:"Gedächtnis",empathy:"Empathie",aggression:"Aggression",autonomy:"Eigenständigkeit",trust:"Vertrauen",uncertainty:"Unsicherheit",loss:"Verlustaversion"},vt={Plant:"Pflanzennahrung",Wood:"Holz",Stone:"Stein",Composite:"Verbundstück",Food:"Nahrung",Water:"Wasser",Danger:"Gefahr"},wt={Neglect:"Fehlende Betreuung",Thirst:"Durst",Hunger:"Hunger",Cold:"Unterkühlung",Heat:"Überhitzung",Injury:"Verletzung",Exhaustion:"Erschöpfung",Age:"Altersgrenze",Frailty:"Entkräftung"},or=["Frühling","Sommer","Herbst","Winter"],je={land:"Landschaft",density:"Bevölkerungsdichte",food:"Nahrungsverteilung",water:"Süßwasser",migration:"Wanderbewegungen",usage:"Ressourcennutzung",ties:"Soziale Verbindungen",conflicts:"Konflikthäufigkeit",trust:"Vertrauensbeziehungen",knowledge:"Wissensverteilung",mortality:"Sterblichkeit"},Pe={land:"Feld oder Person auswählen",density:"Anzahl der Bewohner pro Feld",food:"Vorrat an essbaren Pflanzen",water:"Trinkbare Seen und Flüsse",migration:"Ankünfte pro Feld seit Beginn",usage:"Entnommene Einheiten seit Beginn",ties:"Kontakte unter Lebenden · Linienbreite nach Häufigkeit",conflicts:"Angriffe, Drohungen und Wegnahmeversuche",trust:"Gerichtet · Mint positiv, Rot negativ",knowledge:"Fähigkeiten ab 0,20 je Feld",mortality:"Todesfälle pro Feld seit Beginn"},Le=["#7ce4bc","#fac781","#8cc8ff","#d89ee5","#fe9580","#cadc78","#61d1da"],v=t=>String(t??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#39;"),d=(t,e=0)=>t.toLocaleString("de-AT",{minimumFractionDigits:e,maximumFractionDigits:e}),R=t=>d(t*100)+" %",Ae=t=>t>=1048576?d(t/1048576,2)+" MB":d(t/1024,1)+" KB",yt=t=>String(t).padStart(2,"0")+":00",$e=(t,e)=>`${t%e} / ${Math.floor(t/e)}`;function I(t,e,a=!0){return`J${Math.floor(t/(24*e.days_per_year))+1} · Tag ${Math.floor(t/24)%e.days_per_year+1}${a?" · "+yt(t%24):""}`}var me=(t,e=document)=>e.querySelector(t),C=t=>document.getElementById(t),D=(t,e)=>{let a=C(t);a&&a.innerHTML!==e&&(a.innerHTML=e)};/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var kt=[["path",{d:"M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Ke=[["path",{d:"M12 13v8"}],["path",{d:"M20 8v11a2 2 0 0 1-2 2h-2"}],["path",{d:"M4 8v11a2 2 0 0 0 2 2h2"}],["path",{d:"m9 16 3-3 3 3"}],["rect",{x:"2",y:"3",width:"20",height:"5",rx:"1"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var St=[["rect",{width:"20",height:"5",x:"2",y:"3",rx:"1"}],["path",{d:"M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8"}],["path",{d:"M10 12h4"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Ct=[["path",{d:"m12 19-7-7 7-7"}],["path",{d:"M19 12H5"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Mt=[["path",{d:"M5 12h14"}],["path",{d:"m12 5 7 7-7 7"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Pt=[["path",{d:"M7 7h10v10"}],["path",{d:"M7 17 17 7"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Lt=[["path",{d:"M4 10a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"}],["path",{d:"M8 10h8"}],["path",{d:"M8 18h8"}],["path",{d:"M8 22v-6a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v6"}],["path",{d:"M9 6V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var At=[["path",{d:"M12 5v16"}],["path",{d:"M20.001 19A2 2 0 0 0 22 17V5a2 2 0 0 0-1.999-2L16 3.002A5 5 0 0 0 12 5a5 5 0 0 0-4-2H4a2 2 0 0 0-2 2v12a2 2 0 0 0 1.999 2H8a5 5 0 0 1 4 2 5 5 0 0 1 4-2z"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var $t=[["path",{d:"M12 18V5"}],["path",{d:"M15 13a4.17 4.17 0 0 1-3-4 4.17 4.17 0 0 1-3 4"}],["path",{d:"M17.707 6.294A3 3 0 1 0 12 5a3 3 0 1 0-5.707 1.294"}],["path",{d:"M17.996 5.125a4 4 0 0 1 2.526 5.77"}],["path",{d:"M18 18a4 4 0 0 0 2-7.465"}],["path",{d:"M19.967 17.482a4 4 0 1 1-7.967.517 4 4 0 1 1-7.967-.517"}],["path",{d:"M6 18a4 4 0 0 1-2-7.465"}],["path",{d:"M6.004 5.125a4 4 0 0 0-2.526 5.77"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Bt=[["path",{d:"M8 2v3"}],["path",{d:"M16 2v3"}],["rect",{x:"3",y:"3",width:"18",height:"18",rx:"2"}],["path",{d:"M3 9h18"}],["path",{d:"M8 13h.01"}],["path",{d:"M12 13h.01"}],["path",{d:"M16 13h.01"}],["path",{d:"M8 17h.01"}],["path",{d:"M12 17h.01"}],["path",{d:"M16 17h.01"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Xe=[["path",{d:"M3 3v16a2 2 0 0 0 2 2h16"}],["path",{d:"M18 17V9"}],["path",{d:"M13 17V5"}],["path",{d:"M8 17v-3"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Dt=[["path",{d:"M12 16v5"}],["path",{d:"M16 14.639V21"}],["path",{d:"M20 10.656V21"}],["path",{d:"m22 3-8.646 8.646a.5.5 0 0 1-.708 0L9.354 8.354a.5.5 0 0 0-.707 0L2 15"}],["path",{d:"M4 18.463V21"}],["path",{d:"M8 14.656V21"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Tt=[["path",{d:"M20 6 9 17l-5-5"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Rt=[["path",{d:"m6 9 6 6 6-6"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var zt=[["path",{d:"m15 18-6-6 6-6"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Ft=[["path",{d:"m9 18 6-6-6-6"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var qt=[["circle",{cx:"12",cy:"12",r:"10"}],["path",{d:"M12 6v6h4"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Et=[["circle",{cx:"12",cy:"12",r:"10"}],["path",{d:"m16.24 7.76-1.804 5.411a2 2 0 0 1-1.265 1.265L7.76 16.24l1.804-5.411a2 2 0 0 1 1.265-1.265z"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Ht=[["rect",{width:"14",height:"14",x:"8",y:"8",rx:"2",ry:"2"}],["path",{d:"M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Wt=[["circle",{cx:"12",cy:"12",r:"10"}],["line",{x1:"22",x2:"18",y1:"12",y2:"12"}],["line",{x1:"6",x2:"2",y1:"12",y2:"12"}],["line",{x1:"12",x2:"12",y1:"6",y2:"2"}],["line",{x1:"12",x2:"12",y1:"22",y2:"18"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Ot=[["ellipse",{cx:"12",cy:"5",rx:"9",ry:"3"}],["path",{d:"M3 5v14a9 3 0 0 0 18 0V5"}],["path",{d:"M3 12a9 3 0 0 0 18 0"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Ut=[["path",{d:"M12 15V3"}],["path",{d:"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"}],["path",{d:"m7 10 5 5 5-5"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Gt=[["path",{d:"M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5S5 13 5 15a7 7 0 0 0 7 7"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Ze=[["path",{d:"M21.54 15H17a2 2 0 0 0-2 2v4.54"}],["path",{d:"M7 3.34V5a3 3 0 0 0 3 3 2 2 0 0 1 2 2c0 1.1.9 2 2 2a2 2 0 0 0 2-2c0-1.1.9-2 2-2h3.17"}],["path",{d:"M11 21.95V18a2 2 0 0 0-2-2 2 2 0 0 1-2-2v-1a2 2 0 0 0-2-2H2.05"}],["circle",{cx:"12",cy:"12",r:"10"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var _e=[["circle",{cx:"12",cy:"12",r:"1"}],["circle",{cx:"19",cy:"12",r:"1"}],["circle",{cx:"5",cy:"12",r:"1"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Vt=[["path",{d:"m15 15 6 6"}],["path",{d:"m15 9 6-6"}],["path",{d:"M21 16v5h-5"}],["path",{d:"M21 8V3h-5"}],["path",{d:"M3 16v5h5"}],["path",{d:"m3 21 6-6"}],["path",{d:"M3 8V3h5"}],["path",{d:"M9 9 3 3"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var It=[["path",{d:"M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0"}],["circle",{cx:"12",cy:"12",r:"3"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Nt=[["path",{d:"M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z"}],["path",{d:"M14 2v5a1 1 0 0 0 1 1h5"}],["path",{d:"M10 9H8"}],["path",{d:"M16 13H8"}],["path",{d:"M16 17H8"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var jt=[["path",{d:"M14 2v6a2 2 0 0 0 .245.96l5.51 10.08A2 2 0 0 1 18 22H6a2 2 0 0 1-1.755-2.96l5.51-10.08A2 2 0 0 0 10 8V2"}],["path",{d:"M6.453 15h11.094"}],["path",{d:"M8.5 2h7"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Kt=[["circle",{cx:"12",cy:"12",r:"3"}],["path",{d:"M3 7V5a2 2 0 0 1 2-2h2"}],["path",{d:"M17 3h2a2 2 0 0 1 2 2v2"}],["path",{d:"M21 17v2a2 2 0 0 1-2 2h-2"}],["path",{d:"M7 21H5a2 2 0 0 1-2-2v-2"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Xt=[["path",{d:"m12 14 4-4"}],["path",{d:"M3.34 19a10 10 0 1 1 17.32 0"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Zt=[["path",{d:"M15 6a9 9 0 0 0-9 9V3"}],["circle",{cx:"18",cy:"6",r:"3"}],["circle",{cx:"6",cy:"18",r:"3"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var _t=[["path",{d:"M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5"}],["path",{d:"M3.22 13H9.5l.5-1 2 4.5 2-7 1.5 3.5h5.27"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Jt=[["path",{d:"M5 22h14"}],["path",{d:"M5 2h14"}],["path",{d:"M17 22v-4.172a2 2 0 0 0-.586-1.414L12 12l-4.414 4.414A2 2 0 0 0 7 17.828V22"}],["path",{d:"M7 2v4.172a2 2 0 0 0 .586 1.414L12 12l4.414-4.414A2 2 0 0 0 17 6.172V2"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Qt=[["circle",{cx:"12",cy:"12",r:"10"}],["path",{d:"M12 16v-4"}],["path",{d:"M12 8h.01"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Je=[["path",{d:"M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z"}],["path",{d:"M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12"}],["path",{d:"M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Yt=[["path",{d:"M11 20a10 10 0 0 0 10-10 25.9 25.9 0 0 0-1.04-7.281 1 1 0 0 0-1.755-.325C15.833 5.5 13 5.5 9.8 6.1A7 7 0 0 0 11 20"}],["path",{d:"M2 21a5 5 0 0 1 2.911-4.544C7.613 15.212 8.351 15.24 11 13"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var ea=[["path",{d:"M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0"}],["circle",{cx:"12",cy:"10",r:"3"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var ta=[["path",{d:"M14.106 5.553a2 2 0 0 0 1.788 0l3.659-1.83A1 1 0 0 1 21 4.619v12.764a1 1 0 0 1-.553.894l-4.553 2.277a2 2 0 0 1-1.788 0l-4.212-2.106a2 2 0 0 0-1.788 0l-3.659 1.83A1 1 0 0 1 3 19.381V6.618a1 1 0 0 1 .553-.894l4.553-2.277a2 2 0 0 1 1.788 0z"}],["path",{d:"M15 5.764v15"}],["path",{d:"M9 3.236v15"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var aa=[["path",{d:"M15 3h6v6"}],["path",{d:"m21 3-7 7"}],["path",{d:"m3 21 7-7"}],["path",{d:"M9 21H3v-6"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var ra=[["path",{d:"M4 5h16"}],["path",{d:"M4 12h16"}],["path",{d:"M4 19h16"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var oa=[["path",{d:"M5 12h14"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var sa=[["path",{d:"M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var la=[["rect",{x:"16",y:"16",width:"6",height:"6",rx:"1"}],["rect",{x:"2",y:"16",width:"6",height:"6",rx:"1"}],["rect",{x:"9",y:"2",width:"6",height:"6",rx:"1"}],["path",{d:"M5 16v-3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v3"}],["path",{d:"M12 12V8"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var na=[["path",{d:"M20.341 6.484A10 10 0 0 1 10.266 21.85"}],["path",{d:"M3.659 17.516A10 10 0 0 1 13.74 2.152"}],["circle",{cx:"12",cy:"12",r:"3"}],["circle",{cx:"19",cy:"5",r:"2"}],["circle",{cx:"5",cy:"19",r:"2"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var ia=[["rect",{width:"18",height:"18",x:"3",y:"3",rx:"2"}],["path",{d:"M15 3v18"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var fa=[["rect",{x:"14",y:"3",width:"5",height:"18",rx:"1"}],["rect",{x:"5",y:"3",width:"5",height:"18",rx:"1"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var da=[["path",{d:"M21.174 6.812a1 1 0 0 0-3.986-3.987L3.842 16.174a2 2 0 0 0-.5.83l-1.321 4.352a.5.5 0 0 0 .623.622l4.353-1.32a2 2 0 0 0 .83-.497z"}],["path",{d:"m15 5 4 4"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var pa=[["path",{d:"M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var ua=[["path",{d:"M5 12h14"}],["path",{d:"M12 5v14"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var ma=[["path",{d:"M12 2v10"}],["path",{d:"M18.4 6.6a9 9 0 1 1-12.77.04"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var ca=[["path",{d:"M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"}],["path",{d:"M21 3v5h-5"}],["path",{d:"M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"}],["path",{d:"M8 16H3v5"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Qe=[["path",{d:"M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"}],["path",{d:"M3 3v5h5"}],["path",{d:"M12 7v5l4 2"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var xa=[["path",{d:"M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"}],["path",{d:"M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7"}],["path",{d:"M7 3v4a1 1 0 0 0 1 1h7"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var ha=[["path",{d:"M3 7V5a2 2 0 0 1 2-2h2"}],["path",{d:"M17 3h2a2 2 0 0 1 2 2v2"}],["path",{d:"M21 17v2a2 2 0 0 1-2 2h-2"}],["path",{d:"M7 21H5a2 2 0 0 1-2-2v-2"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var ga=[["path",{d:"m21 21-4.34-4.34"}],["circle",{cx:"11",cy:"11",r:"8"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var ba=[["path",{d:"M14 17H5"}],["path",{d:"M19 7h-9"}],["circle",{cx:"17",cy:"17",r:"3"}],["circle",{cx:"7",cy:"7",r:"3"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var va=[["path",{d:"m18 14 4 4-4 4"}],["path",{d:"m18 2 4 4-4 4"}],["path",{d:"M2 18h1.973a4 4 0 0 0 3.3-1.7l5.454-8.6a4 4 0 0 1 3.3-1.7H22"}],["path",{d:"M2 6h1.972a4 4 0 0 1 3.6 2.2"}],["path",{d:"M22 18h-6.041a4 4 0 0 1-3.3-1.8l-.359-.45"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var wa=[["path",{d:"M10 5H3"}],["path",{d:"M12 19H3"}],["path",{d:"M14 3v4"}],["path",{d:"M16 17v4"}],["path",{d:"M21 12h-9"}],["path",{d:"M21 19h-5"}],["path",{d:"M21 5h-7"}],["path",{d:"M8 10v4"}],["path",{d:"M8 12H3"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var ya=[["path",{d:"m10 20-1.25-2.5L6 18"}],["path",{d:"M10 4 8.75 6.5 6 6"}],["path",{d:"m14 20 1.25-2.5L18 18"}],["path",{d:"m14 4 1.25 2.5L18 6"}],["path",{d:"m17 21-3-6h-4"}],["path",{d:"m17 3-3 6 1.5 3"}],["path",{d:"M2 12h6.5L10 9"}],["path",{d:"m20 10-1.5 2 1.5 2"}],["path",{d:"M22 12h-6.5L14 15"}],["path",{d:"m4 10 1.5 2L4 14"}],["path",{d:"m7 21 3-6-1.5-3"}],["path",{d:"m7 3 3 6h4"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var ka=[["path",{d:"M4 10c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h4c1.1 0 2 .9 2 2"}],["path",{d:"M10 16c-1.1 0-2-.9-2-2v-4c0-1.1.9-2 2-2h4c1.1 0 2 .9 2 2"}],["rect",{width:"8",height:"8",x:"14",y:"14",rx:"2"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Sa=[["path",{d:"M10.029 4.285A2 2 0 0 0 7 6v12a2 2 0 0 0 3.029 1.715l9.997-5.998a2 2 0 0 0 .003-3.432z"}],["path",{d:"M3 4v16"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Ca=[["circle",{cx:"12",cy:"12",r:"4"}],["path",{d:"M12 2v2"}],["path",{d:"M12 20v2"}],["path",{d:"m4.93 4.93 1.41 1.41"}],["path",{d:"m17.66 17.66 1.41 1.41"}],["path",{d:"M2 12h2"}],["path",{d:"M20 12h2"}],["path",{d:"m6.34 17.66-1.41 1.41"}],["path",{d:"m19.07 4.93-1.41 1.41"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Ma=[["path",{d:"M12 3v6"}],["path",{d:"M16 17a4 4 0 0 0-8 0"}],["path",{d:"m19.07 9.93-1.41 1.41"}],["path",{d:"M2 17h2"}],["path",{d:"M20 17h2"}],["path",{d:"M22 21H2"}],["path",{d:"m4.93 9.93 1.41 1.41"}],["path",{d:"m9 6 3-3 3 3"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Pa=[["path",{d:"M14 4v10.54a4 4 0 1 1-4 0V4a2 2 0 0 1 4 0"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var La=[["path",{d:"m17 14 3 3.3a1 1 0 0 1-.7 1.7H4.7a1 1 0 0 1-.7-1.7L7 14h-.3a1 1 0 0 1-.7-1.7L9 9h-.2A1 1 0 0 1 8 7.3L12 3l4 4.3a1 1 0 0 1-.8 1.7H15l3 3.3a1 1 0 0 1-.7 1.7z"}],["path",{d:"M12 22v-3"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Aa=[["path",{d:"M16 7h6v6"}],["path",{d:"m22 7-8.5 8.5-5-5L2 17"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Be=[["path",{d:"m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"}],["path",{d:"M12 9v4"}],["path",{d:"M12 17h.01"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Ye=[["circle",{cx:"12",cy:"8",r:"5"}],["path",{d:"M20 21a8 8 0 0 0-16 0"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var et=[["path",{d:"M18 21a8 8 0 0 0-16 0"}],["circle",{cx:"10",cy:"8",r:"5"}],["path",{d:"M22 20c0-3.37-2-6.5-4-8a5 5 0 0 0-.45-8.3"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var tt=[["path",{d:"M2 12q2.5 2 5 0t5 0 5 0 5 0"}],["path",{d:"M2 19q2.5 2 5 0t5 0 5 0 5 0"}],["path",{d:"M2 5q2.5 2 5 0t5 0 5 0 5 0"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var $a=[["path",{d:"M2 22 16 8"}],["path",{d:"M3.47 12.53 5 11l1.53 1.53a3.5 3.5 0 0 1 0 4.94L5 19l-1.53-1.53a3.5 3.5 0 0 1 0-4.94"}],["path",{d:"M7.47 8.53 9 7l1.53 1.53a3.5 3.5 0 0 1 0 4.94L9 15l-1.53-1.53a3.5 3.5 0 0 1 0-4.94"}],["path",{d:"M11.47 4.53 13 3l1.53 1.53a3.5 3.5 0 0 1 0 4.94L13 11l-1.53-1.53a3.5 3.5 0 0 1 0-4.94"}],["path",{d:"M20 2h2v2a4 4 0 0 1-4 4h-2V6a4 4 0 0 1 4-4"}],["path",{d:"M11.47 17.47 13 19l-1.53 1.53a3.5 3.5 0 0 1-4.94 0L5 19l1.53-1.53a3.5 3.5 0 0 1 4.94 0"}],["path",{d:"M15.47 13.47 17 15l-1.53 1.53a3.5 3.5 0 0 1-4.94 0L9 15l1.53-1.53a3.5 3.5 0 0 1 4.94 0"}],["path",{d:"M19.47 9.47 21 11l-1.53 1.53a3.5 3.5 0 0 1-4.94 0L13 11l1.53-1.53a3.5 3.5 0 0 1 4.94 0"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Ba=[["path",{d:"M12.8 19.6A2 2 0 1 0 14 16H2"}],["path",{d:"M17.5 8a2.5 2.5 0 1 1 2 4H2"}],["path",{d:"M9.8 4.4A2 2 0 1 1 11 8H2"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Da=[["path",{d:"M18 6 6 18"}],["path",{d:"m6 6 12 12"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Ta=[["circle",{cx:"11",cy:"11",r:"8"}],["line",{x1:"21",x2:"16.65",y1:"21",y2:"16.65"}],["line",{x1:"11",x2:"11",y1:"8",y2:"14"}],["line",{x1:"8",x2:"14",y1:"11",y2:"11"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Ra=[["circle",{cx:"11",cy:"11",r:"8"}],["line",{x1:"21",x2:"16.65",y1:"21",y2:"16.65"}],["line",{x1:"8",x2:"14",y1:"11",y2:"11"}]];/**
 * @license lucide v1.96.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */var Vr={Activity:kt,Archive:St,ArchiveRestore:Ke,ArrowLeft:Ct,ArrowRight:Mt,ArrowUpRight:Pt,BookOpen:At,CalendarDays:Bt,ChartNoAxesCombined:Dt,Check:Tt,ChevronDown:Rt,ChevronLeft:zt,ChevronRight:Ft,Clock3:qt,Compass:Et,Copy:Ht,Crosshair:Wt,Database:Ot,Download:Ut,Droplet:Gt,Earth:Ze,Ellipsis:_e,Expand:Vt,Eye:It,FileText:Nt,FlaskConical:jt,Focus:Kt,Gauge:Xt,GitBranch:Zt,HeartPulse:_t,History:Qe,Hourglass:Jt,Info:Qt,Layers:Je,Leaf:Yt,Map:ta,MapPin:ea,Maximize2:aa,Menu:ra,Minus:oa,Moon:sa,Network:la,Orbit:na,PanelRight:ia,Pause:fa,Pencil:da,Play:pa,Plus:ua,Power:ma,RefreshCw:ca,Save:xa,Scan:ha,Search:ga,Settings2:ba,Shuffle:va,SlidersHorizontal:wa,Snowflake:ya,SquareStack:ka,StepForward:Sa,Sun:Ca,Sunrise:Ma,Thermometer:Pa,TreePine:La,TrendingUp:Aa,UserRound:Ye,UsersRound:et,Waves:tt,Wheat:$a,X:Da,ZoomIn:Ta,ZoomOut:Ra,Brain:$t,Backpack:Lt,Wind:Ba,TriangleAlert:Be,Bars:Xe};function h(t,e=18){return`<svg width="${e}" height="${e}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${Vr[t].map(([a,r])=>`<${a} ${Object.entries(r).map(([o,n])=>`${o}="${n}"`).join(" ")}/ >`.replace("/ >","/>")).join("")}</svg>`}var at='<svg viewBox="0 0 48 48" width="40" height="40" aria-hidden="true" fill="none" stroke="#83e9bf" stroke-width="1.8"><circle cx="24" cy="24" r="20" opacity=".29"/><ellipse cx="24" cy="24" rx="20" ry="9" transform="rotate(-44 24 24)"/><ellipse cx="24" cy="24" rx="20" ry="9" transform="rotate(44 24 24)" opacity=".75"/><circle cx="24" cy="24" r="4.3" fill="#fed18c" stroke="none"/><circle cx="36.5" cy="9.7" r="2.9" fill="#93f0c9" stroke="#0e1b1e"/></svg>',ce=`<div class="brand">${at}<div><b>GENESIS</b><small>The Emergence Project</small></div></div>`;function b(t,e,a,r="icon",o=""){return`<button type="button" class="${r}" data-act="${t}" title="${a}" aria-label="${a}" ${o}>${h(e)}${r.includes("icon")?"":`<span>${a}</span>`}</button>`}var Y=C("modal"),sr;function nr(t,e=!1){let a=C("toast");a.innerHTML=h(e?"TriangleAlert":"Check")+`<span>${v(t)}</span>`,a.className=e?"show error":"show",clearTimeout(sr),sr=window.setTimeout(()=>a.className="",e?7500:3e3)}function se(t){nr(t instanceof Error?t.message:"Aktion fehlgeschlagen",!0)}var De=!1;function rt(t,e,a,r,o=""){Y.className=o,Y.innerHTML=`<form><header><h2 id="modal-title">${t}</h2>${b("dismiss","X","Schließen")}</header>
 <main>${e}<div class="warning" id="form-error" role="alert"></div></main>
 <footer><button type="button" class="ghost" data-act="dismiss">Abbrechen</button><button type="submit" class="primary">${a}${h("ArrowRight",17)}</button></footer></form>`;let n=me("form",Y);n.onsubmit=async s=>{if(s.preventDefault(),De)return;let l=C("form-error"),i=me('[type="submit"]',n);l.textContent="",De=!0,i.disabled=!0,i.classList.add("busy");try{await r(new FormData(n)),Y.close()}catch(f){l.textContent=f instanceof Error?f.message:"Aktion fehlgeschlagen",l.scrollIntoView({block:"nearest"})}finally{De=!1,i.disabled=!1,i.classList.remove("busy")}},Y.oncancel=s=>{De&&s.preventDefault()},Y.querySelectorAll('[data-act="dismiss"]').forEach(s=>s.onclick=()=>{De||Y.close()}),Y.showModal()}var Fa=[["resources","Ressourcenfaktor",0,4,.01],["rainfall","Niederschlagsfaktor",0,4,.01],["climate","Temperaturänderung (°C)",-45,45,.1]],qa=[["memory","Gedächtnisfaktor",0,3,.01],["learning","Lernfaktor",0,3,.01],["inheritance","Vererbungsanteil",0,1,.01],["mutation","Variation",0,.5,.01],["vision","Sicht (Felder)",0,40],["hearing","Gehör (Felder)",0,40],["planning","Planung (Stunden)",0,96],["autosave","Autospeichern alle … h",1,1e6]],lr=[["size","Kantenlänge",32,2048],["population","Startbevölkerung",0,8388608],["days_per_year","Tage pro Jahr",4,366],["shore_bias","Startanteil in Ufernähe",0,1,.01]];function za(t,e){return t.map(([a,r,o,n,s=1])=>`<label>${r}<input required type="number" name="${a}" min="${o}" max="${n}" step="${s}" value="${v(e[a])}"></label>`).join("")}function ir(t){return`<details class="config"><summary>${h("Leaf")} Klima und Ressourcen</summary><div class="fields">${za(Fa,t)}</div></details>
 <details class="config"><summary>${h("SlidersHorizontal")} Wahrnehmung, Lernen und Zeit</summary><div class="fields">${za(qa,t)}</div></details>
 <label class="check"><input name="communication" type="checkbox" ${t.communication?"checked":""}>Strukturierte Kommunikation</label>`}var Ea=t=>`<label class="grow">Weltname<input id="world-name" name="name" value="${v(t)}" required maxlength="80" autocomplete="off"></label>`;function fr(t,e){let a={communication:t.has("communication")};for(let[r]of e)a[r]=Number(t.get(r));return a}function Ir(t){return Object.entries(t.ranges).map(([e,[a,r]])=>{let[o,n]={age:[0,120],temperature:[30,43],speed:[.1,3],lifespan:[1,150]}[e]??[0,1],s=(l,i)=>`<input type="number" required min="${o}" max="${n}" step="any" name="${l}-${e}" aria-label="${ue[e]} ${l}" value="${i}">`;return`<div class="range"><span>${ue[e]}</span>${s("von",a)}${s("bis",r)}</div>`}).join("")}function dr(t,e){rt("Neue Welt",`<div class="fields">
 ${Ea("")}
 <label>Seed<div class="inline"><input name="seed" id="seed" required pattern="[0-9]{1,20}" title="Positive ganze Zahl oder null" inputmode="numeric" value="${t.seed}">${b("shuffle","Shuffle","Seed auslosen")}</div></label>
 ${za(lr,t)}</div>${ir(t)}
 <details class="config"><summary>${h("UsersRound")} Eigenschaften der Gründer</summary>
 <p class="muted small">Gleichverteilung innerhalb der Grenzen. Identische Werte setzen eine Eigenschaft fest.</p>
 <div class="range micro"><span>Merkmal</span><span>Von</span><span>Bis</span></div>${Ir(t)}</details>
 <p class="note">Die Welt startet pausiert. Alle Daten bleiben auf diesem Gerät.</p>`,"Welt erstellen",async a=>{let r={};for(let s of Object.keys(t.ranges)){let l=Number(a.get("von-"+s)),i=Number(a.get("bis-"+s));if(l>i)throw Error(ue[s]+" – untere Grenze liegt über der oberen.");r[s]=[l,i]}let o={...fr(a,[...lr,...qa,...Fa]),seed:a.get("seed"),ranges:r},{id:n}=await B("create",{name:a.get("name"),config:o});await e(n)},"wide"),me('[data-act="shuffle"]',Y).onclick=()=>C("seed").value=String(crypto.getRandomValues(new Uint32Array(1))[0]),C("world-name").focus()}function pr(t,e,a,r){let o=e===null;rt(o?"Welt duplizieren":"Speicherstand verzweigen",`<p class="note">${v(t.name)} · ${o?"Aktueller Stand bei Bestätigung":I(a,t.config)} · Seed ${t.seed}</p>
  ${Ea(t.name.slice(0,63)+(o?" – Kopie":" – Zweig"))}
  <p>Der neue Verlauf ist unabhängig und startet pausiert. Änderungen gelten ab der Verzweigung und erscheinen in der Chronik.</p>
  ${ir(t.config)}`,o?"Duplizieren":"Zweig erstellen",async n=>{let s=fr(n,[...qa,...Fa]),l=Object.fromEntries(Object.entries(s).filter(([f,u])=>t.config[f]!==u)),{id:i}=await B("branch",{id:t.id,save:e,name:n.get("name"),changes:l});await r(i)},"wide")}function ur(t,e,a){rt(e?"Welt umbenennen":"Momentaufnahme speichern",e?Ea(t.name):`<label>Bezeichnung<input name="name" required maxlength="80" value="${I(t.summary.tick,t.config)}"></label><p class="note">Manuelle Speicherstände bleiben erhalten. Sie lassen sich jederzeit in eigenen Zweigen fortsetzen.</p>`,"Speichern",async r=>{let o=e?"name":"label";await B(e?"rename":"save",{id:t.id,[o]:r.get("name")}),nr(e?"Name geändert":"Momentaufnahme gespeichert"),await a()}),me("input",Y).select()}function Ha(t,e,a,r){rt(t,`<p>${v(e)}</p>`,a,r)}var mr=["Meer","See","Fluss","Küste","Grasland","Wald","Gebirge","Steppe","Hochgebirge"],Nr=["#174054","#3a98aa","#61c0c6","#d9c18c","#96ae68","#397858","#989177","#c8ae69","#dfded0"],jr=Nr.map(t=>[parseInt(t.slice(1,3),16),parseInt(t.slice(3,5),16),parseInt(t.slice(5,7),16)]),be=t=>Math.max(0,Math.min(1,t));function ae(t){return t^=t>>>17,t=Math.imul(t,3982152891),t^=t>>>11,t=Math.imul(t,2890668881),t^=t>>>15,(t>>>0)/4294967296}function st(t,e,a=0,r=0,o="land"){let n=document.createElement("canvas");n.width=n.height=e;let s=n.getContext("2d"),l=s.createImageData(e,e),i=l.data;for(let f=0,u=0;f<e*e;f++,u+=8){let p=t[u],m=t[u+1],g=t[u+3],w=(t[u+4]<<24>>24)+a*10+r,S=t[u+5],y=t[u+6],$=ae(f+750)-.5,[M,x,P]=jr[p],G=f%e,T=Math.floor(f/e),F=G?t[u-7]:m,J=G<e-1?t[u+9]:m,oe=T?t[u-e*8+1]:m,fe=T<e-1?t[u+e*8+1]:m,de=Math.min(48,Math.max(-47,(J-F+fe-oe)*1.6));if(p===0){let A=(m/56)**1.35,k=Math.max(oe,fe,J,F)>56;M=16+A*14+$*3,x=50+A*51+$*4,P=69+A*51+$*6,k&&(M+=42,x+=55,P+=40)}else if(p<3){let A=6*Math.sin(G*.31+T*1.7)+$*10;M+=A,x+=A,P+=A}else{let A=be(y/125),k=be(S/120),Q=be((130-g)/135),Ka=be((m-148)/60),Fr=be((-w+1)/10+Math.max(0,m-209)/50);if(p===4||p===5||p===7){let mt=A;M=162-107*mt-29*k+37*Q,x=162-54*mt+22*k-4*Q,P=94-13*mt+15*k-14*Q}let Me=de*(.67+Ka)+$*(18+A*34+Ka*41);p===5&&$<-.27&&A>.4&&(Me-=18),p>=6&&m%16<2&&(Me-=6);let ut=Fr*(.84-.35*A);M+=(230-M)*ut+Me,x+=(237-x)*ut+Me,P+=(231-P)*ut+Me*.87,a<-.35&&p===5&&(M+=-a*14,P+=-a*7)}if(o==="food"||o==="water"){let A=o==="food"?be(S/140):p===1||p===2?1:0,k=(M+x+P)/5;M=k*(1-A)+(o==="food"?236:69)*A,x=(k+9)*(1-A)+(o==="food"?202:223)*A,P=(k+17)*(1-A)+(o==="food"?97:249)*A}i[f*4]=M,i[f*4+1]=x,i[f*4+2]=P,i[f*4+3]=255}return s.putImageData(l,0,0),n}var ot=class{constructor(e,a,r,o=()=>{},n=()=>{}){this.canvas=e;this.n=a;this.redraw=r;this.pick=o;this.manual=n;this.cx=this.cy=a/2,e.style.touchAction="none",e.onwheel=s=>{s.preventDefault(),this.manual(),this.zoom(Math.exp(-s.deltaY*.0016),s.offsetX,s.offsetY)},e.onpointerdown=s=>{this.pointers.set(s.pointerId,[s.offsetX,s.offsetY]),e.setPointerCapture(s.pointerId),this.moved=this.pointers.size>1},e.onpointermove=s=>{let l=this.pointers.get(s.pointerId);if(!l)return;let i=s.offsetX-l[0],f=s.offsetY-l[1];if(!(!this.moved&&Math.abs(i)+Math.abs(f)<3)){if(this.moved=!0,this.manual(),this.pointers.size===2){let u=Array.from(this.pointers.entries()).find(([m])=>m!==s.pointerId)[1],p=Math.hypot(u[0]-l[0],u[1]-l[1]);p>0&&this.zoom(Math.hypot(u[0]-s.offsetX,u[1]-s.offsetY)/p,(u[0]+s.offsetX)/2,(u[1]+s.offsetY)/2)}else this.cx-=i/this.scale,this.cy-=f/this.scale,this.redraw();this.pointers.set(s.pointerId,[s.offsetX,s.offsetY])}},e.onpointerup=s=>{!this.moved&&this.pointers.has(s.pointerId)&&this.pick(s.offsetX,s.offsetY),this.pointers.delete(s.pointerId)},e.onpointercancel=s=>this.pointers.delete(s.pointerId),e.onkeydown=s=>{let l=56/this.scale;if(s.key==="ArrowLeft")this.cx-=l;else if(s.key==="ArrowRight")this.cx+=l;else if(s.key==="ArrowUp")this.cy-=l;else if(s.key==="ArrowDown")this.cy+=l;else if(s.key==="+")this.zoom(1.3);else if(s.key==="-")this.zoom(1/1.3);else if(s.key==="Home")this.reset();else return;this.manual(),s.preventDefault(),this.redraw()}}canvas;n;redraw;pick;manual;scale=1;cx=0;cy=0;fit=1;width=1;height=1;dpr=1;moved=!1;pointers=new Map;resize(){let{clientWidth:e,clientHeight:a}=this.canvas;if(!e||!a)return!1;let r=Math.min(devicePixelRatio,2);if(e===this.width&&a===this.height&&r===this.dpr)return!1;let o=this.width===1?1:this.scale/this.fit;return this.width=e,this.height=a,this.dpr=r,this.canvas.width=e*r,this.canvas.height=a*r,this.fit=Math.min(e,a)/this.n,this.scale=o*this.fit,!0}reset(){this.cx=this.cy=this.n/2,this.scale=this.fit,this.redraw()}zoom(e,a=this.width/2,r=this.height/2){let o=this.scale;this.scale=Math.max(this.fit*.55,Math.min(Math.max(54,this.fit*3),o*e)),this.cx+=(a-this.width/2)*(1/o-1/this.scale),this.cy+=(r-this.height/2)*(1/o-1/this.scale),this.redraw()}sx(e){return(e-this.cx)*this.scale+this.width/2}sy(e){return(e-this.cy)*this.scale+this.height/2}px(e){return(e-this.width/2)/this.scale+this.cx}py(e){return(e-this.height/2)/this.scale+this.cy}draw(e){this.resize();let a=this.canvas.getContext("2d");return a.setTransform(this.dpr,0,0,this.dpr,0,0),a.fillStyle="#103245",a.fillRect(0,0,this.width,this.height),this.cx=Math.min(this.n,Math.max(0,this.cx)),this.cy=Math.min(this.n,Math.max(0,this.cy)),a.imageSmoothingEnabled=this.scale<2.1,a.drawImage(e,this.sx(0),this.sy(0),this.scale*this.n,this.scale*this.n),a}};function le(t,e,...a){t.beginPath(),t.moveTo(a[0],a[1]);for(let r=2;r<a.length;r+=2)t.lineTo(a[r],a[r+1]);t.closePath(),t.fillStyle=e,t.fill()}function N(t,e,a,r,o,n){t.fillStyle=n,t.beginPath(),t.ellipse(e,a,r,o,0,0,Math.PI*2),t.fill()}function Kr(t,e,a,r,o,n,s){if(N(t,e+r*.23,a+r*.24,r*.5,r*.18,"#102d3455"),t.fillStyle="#684938",t.fillRect(e-r*.055,a,r*.11,r*.3),o)for(let l=0;l<2;l++){let i=r*(.42-l*.11),f=a+r*(.08-l*.31),u=a-r*(.59+l*.31);le(t,s>.5?"#18473d":"#205442",e,u,e+i,f,e,f+.06*r,e-i,f),le(t,n&&l===1?"#c4ddcb":s>.5?"#529265":"#74a968",e,u,e-i,f,e-i*.44,f-.085*r,e,f),le(t,"#397450",e,u,e+.17*r,f-.085*r,e,f)}else{let l=r*.43,i=a-r*.26;N(t,e,i,l,l,"#265b42"),N(t,e-l*.21,i-l*.23,l*.88,l*.86,s>.38?"#5c954e":"#4d8850"),N(t,e-l*.46,i-l*.49,l*.54,l*.47,n?"#c2dcc8":s>.38?"#98b659":"#7ba258")}}function Xr(t,e,a,r,o){N(t,e,a+r*.23,r*1.14,r*.66,"#49593261"),N(t,e-r*.34,a,r*.72,r*.78,"#53763b"),N(t,e+r*.45,a+r*.16,r*.69,r*.68,"#385f39"),N(t,e+r*.11,a-r*.56,r*.64,r*.54,"#6f9845"),N(t,e-r*.45,a-r*.35,r*.45,r*.45,"#ffd063"),N(t,e+r*.46,a+r*.05,r*.36,r*.36,"#ec9141"),o>.55&&N(t,e+r*.3,a-r*.7,r*.3,r*.3,"#ffe384")}function Zr(t,e,a,r){N(t,e,a+r*.12,r*.48,r*.18,"#473f334d"),le(t,"#575857",e-r*.47,a+r*.15,e-r*.23,a-r*.28,e+r*.06,a-r*.19,e+r*.23,a+r*.2),le(t,"#d1cebb",e-r*.47,a+r*.15,e-r*.23,a-r*.28,e+r*.06,a-r*.19,e-r*.18,a+r*.04),le(t,"#80847a",e-r*.08,a+r*.21,e+r*.14,a-r*.14,e+r*.36,a-r*.11,e+r*.49,a+r*.19),le(t,"#e3dac6",e-r*.08,a+r*.21,e+r*.14,a-r*.14,e+r*.36,a-r*.11,e+r*.18,a+.04*r)}function cr(t,e,a,r,o){let n=e.n,s=e.scale,l=Math.max(0,Math.floor(e.px(0))-1),i=Math.min(n,Math.ceil(e.px(e.width))+1),f=Math.max(0,Math.floor(e.py(0))-1),u=Math.min(n,Math.ceil(e.py(e.height))+1);for(let p=f;p<u;p++)for(let m=l;m<i;m++){let g=p*n+m,w=g*8,S=a[w],y=ae(7*g+13),$=ae(7*g+14),M=ae(7*g+15),x=ae(7*g+16),P=e.sx(m),G=e.sy(p),T=P+(.2+y*.6)*s,F=G+(.28+$*.54)*s;if(S<=2){let k=Math.max(.85,s*.065);if(t.fillStyle="#dbffeb66",m&&a[w-8]>2&&t.fillRect(P,G,k,s+.4),m<n-1&&a[w+8]>2&&t.fillRect(P+s-k,G,k,s+.4),p&&a[w-n*8]>2&&t.fillRect(P,G,s+.4,k),p<n-1&&a[w+n*8]>2&&t.fillRect(P,G+s-k,s+.4,k),x<.25){let Q=s*(.12+M*.24);t.fillStyle="#cefcf63d",t.fillRect(T-Q/2,F,Q,Math.max(1,s*.026)),s>19&&t.fillRect(T-Q*.34,F+s*.09,Q*.55,1)}continue}let J=a[w+5],oe=a[w+6],fe=a[w+7],de=(a[w+4]<<24>>24)+r*10+o<1,A=oe>=45&&M<Math.min(.94,oe/160);if(A)Kr(t,T,F,s*(.59+.42*x),a[w+1]>130||y>.46,de,$);else if(fe>=25&&x<Math.min(.78,fe/85))Zr(t,T,F,s*(.42+M*.43));else if(M<.42&&s>=11&&S!==8){let k=s*(.08+.085*x);le(t,de?"#ebebdb8a":y>.5?"#4a733c80":"#cfdf897d",T-k,F-k*.64,T-k*.25,F-k*.31,T-k*.14,F-k*1.56,T+k*.23,F-k*.34,T+k*.94,F-k*.82,T+k*.39,F,T-k*.29,F)}if(s>=12&&J>8&&ae(g*7+17)<Math.min(.91,J/(s>26?165:315))){let k=P+(.19+ae(g*7+18)*.62)*s,Q=G+(.24+ae(g*7+19)*.57)*s;Xr(t,k,A?G+.8*s:Q,s*(.083+Math.min(J,150)/1900),x)}}}var xr=[["#fff3d4","Beobachten & bewegen",["Observe","Explore","Approach","Follow","Avoid"]],["#80dcff","Wasser",["Drink","TravelWater"]],["#e0f497","Nahrung",["Harvest","Eat","TravelFood"]],["#c2baf4","Ruhen",["Rest"]],["#fbc484","Material & Werkzeuge",["Gather","Drop","Split","Join","Stack","Heat","Shape","Work","Use"]],["#82ffdb","Kontakt & gemeinsame Ernte",["Cooperate","Share","Give","Exchange","Inform","Ask","Help","Offer","Refuse","Warn"]],["#ffacde","Betreuung & Fortpflanzung",["Care","Reproduce"]],["#ff8e7c","Konflikt",["Attack","Take","Threaten","Defend"]]],_r=Object.fromEntries(xr.flatMap(([t,,e])=>e.map(a=>[a,t]))),ve=(t,e)=>`<span><i style="background:${t}"></i>${e}</span>`;function Jr(t,e){let a=`<h3>${je[t]}</h3><p>${Pe[t]}</p>`;if(t==="land")return a+`<div class="key-list">${xr.map(([s,l])=>ve(s,l)).join("")}</div>
 <p>Rot überlagert die Tätigkeitsfarbe bei Gesundheit unter 30 %. Kleinere Symbole markieren Kinder unter fünf Jahren.</p>
 <p>Im Nahbereich stehen Beeren, Bäume und Steine für Stichproben der Vorräte. Ein Klick aufs Feld zeigt die genauen Werte.</p>`;if(t==="ties"||t==="trust")return a+`<div class="key-list">${t==="ties"?ve("#a0d8ff","Kontakt"):[ve("#6eeabe","Positiv"),ve("#ff8b79","Negativ"),ve("#9ea4a0","Neutral")].join("")}</div>
 <p>Linien beginnen bei der Person, die sich an den Kontakt erinnert. Pfeile zeigen bei ausreichendem Abstand zur anderen Person. Breite und Richtung können sich unterscheiden.</p><p>${d(e?.length??0)} gespeicherte Beziehungen zwischen Lebenden. Bei gleichem Ort können sich Linien überlagern.</p>`;if(t==="water")return a+`<div class="key-list">${ve("#45dff9","Trinkbares Wasser")}</div><p>Trinken ist vom direkt angrenzenden Land aus möglich, auch diagonal. Meerwasser zählt nicht.</p>`;let r=["conflicts","mortality"].includes(t),o=t==="food"?"#223842,#ecca61":r?"#ad8d3c,#ff4a42":"#319a9f,#ffe561",n=0;for(let[,s]of e??[])n=Math.max(s,n);return!n&&t!=="food"?a+"<p>Noch kein positiver Messwert in dieser Ansicht.</p>":a+`<div class="key-ramp" style="background:linear-gradient(90deg,${o})"></div><div class="row"><small>0</small><small>${t==="food"?"≥ 140 Rastereinheiten":d(n)}</small></div>
 <p>${t==="food"?"Lineare Färbung des Pflanzenvorrats. Die Ansicht zeigt die letzte Geländeaufnahme.":"Logarithmische Skala relativ zum aktuellen Höchstwert. Bei kleinem Zoom können mehrere Felder überlappen."}</p>`}function we(t,e,a,r,o,n="",s=1){t.beginPath(),t.arc(e,a,r,0,Math.PI*2),t.fillStyle=o,t.fill(),n&&(t.strokeStyle=n,t.lineWidth=s,t.stroke())}function Qr(t,e,a){t.beginPath(),t.moveTo(e[0],e[1]);for(let r=2;r<e.length;r+=2)t.lineTo(e[r],e[r+1]);t.closePath(),t.fillStyle=a,t.fill()}var lt=class{constructor(e,a,r,o){this.canvas=e;this.w=a;this.choose=r;this.onManual=o;this.n=a.config.size,this.camera=new ot(e,this.n,()=>this.draw(),(n,s)=>{let l=this.nearest(n,s);if(l!==null){this.choose(l,null);return}let i=Math.floor(this.camera.px(n)),f=Math.floor(this.camera.py(s));i>=0&&f>=0&&i<this.n&&f<this.n&&this.choose(null,i+f*this.n)},()=>{this.follow&&(this.follow=!1,this.onManual())}),e.addEventListener("pointermove",n=>{if(n.buttons||!this.raw)return;let s=Math.floor(this.camera.px(n.offsetX)),l=Math.floor(this.camera.py(n.offsetY)),i=C("map-coords");if(s>=0&&l>=0&&s<this.n&&l<this.n){let u=l*this.n+s;i.textContent=`${mr[this.raw[u*8]]} · ${$e(u,this.n)}`}else i.textContent="Außerhalb des Rasters";let f=this.nearest(n.offsetX,n.offsetY);this.hover!==f&&(this.hover=f,this.canvas.style.cursor=f?"pointer":"grab",this.draw())}),e.addEventListener("pointerleave",()=>{this.hover=null,this.draw()}),this.observer=new ResizeObserver(()=>this.draw()),this.observer.observe(e),this.camera.resize()}canvas;w;choose;onManual;camera;layer="land";selection=null;cell=null;follow=!1;observer;frame=null;surface=null;detailCanvas=document.createElement("canvas");detailKey="";raw=null;positions=new Map;old=new Map;hover=null;lastTime=0;raf=0;lastRaster=-1;lastPaint=0;n;rasterBusy=!1;focusOnLoad=!1;destroy(){this.observer.disconnect(),cancelAnimationFrame(this.raf)}nearest(e,a){let r=null,o=Math.max(9,Math.min(16,this.camera.scale*.45));for(let[n,[s,l]]of this.positions){let i=Math.hypot(e-s,a-l);i<o&&(o=i,r=n)}return r}paint(){this.raw&&(this.detailKey="",this.surface=st(this.raw,this.n,this.frame?.time.seasonal||0,this.w.config.climate,this.layer),this.draw())}async update(e){let a=performance.now(),r=this.frame;if(r?.time.tick!==e.time.tick){if(this.old.clear(),r&&e.time.tick-r.time.tick<=2)for(let n of r.people)this.old.set(n[0],n[1]);this.lastTime=a}this.frame=e;let o=C("legend-content");if(o&&(o.innerHTML=Jr(this.layer,e.layer)),this.follow||this.focusOnLoad){let n=e.people.find(s=>s[0]===this.selection);n?(this.center(n[1],this.focusOnLoad),this.focusOnLoad=!1):e.life?.died&&(this.follow=!1,this.focusOnLoad=!1,this.onManual())}if(this.draw(),!this.rasterBusy&&(!this.raw||e.time.tick!==this.lastRaster&&(a-this.lastPaint>1600||!e.speed))){this.rasterBusy=!0;try{let n=await Ne("raster",{id:this.w.id});if(!this.canvas.isConnected)return;this.raw=n,this.lastRaster=e.time.tick,this.lastPaint=a,this.paint()}finally{this.rasterBusy=!1}}}setLayer(e){this.layer=e,this.frame&&(this.frame.layer=null),C("layer-hint").textContent=Pe[e],this.paint()}select(e,a,r){this.selection=e,this.cell=a,this.follow=!1,this.focusOnLoad=r&&!!e;let o=e?this.frame?.people.find(n=>n[0]===e)?.[1]:a;r&&o!=null&&(this.center(o,!0),this.focusOnLoad=!1),this.draw()}center(e,a=!0){this.camera.cx=e%this.n+.5,this.camera.cy=Math.floor(e/this.n)+.5,a&&(this.camera.scale=Math.max(this.camera.scale,Math.max(17,Math.min(24,this.camera.fit*12)))),this.draw()}details(e){let a=this.camera,r=this.n,o=a.scale,n=this.raw;if(o<8||this.layer!=="land")return;let s=[a.width,a.height,a.dpr,a.cx,a.cy,o].join("/");if(s!==this.detailKey){this.detailKey=s;let l=this.detailCanvas;l.width=this.canvas.width,l.height=this.canvas.height;let i=l.getContext("2d");i.setTransform(a.dpr,0,0,a.dpr,0,0),cr(i,a,n,this.frame.time.seasonal,this.w.config.climate)}e.drawImage(this.detailCanvas,0,0,a.width,a.height);for(let[l,i,f]of this.frame.ground){let u=a.sx(l%r+.5),p=a.sy(Math.floor(l/r)+.5);if(!(u<0||u>a.width||p<0||p>a.height)){if(f>0)for(let m=0;m<3;m++)e.fillStyle=m%2?"#b1845a":"#80583f",e.fillRect(u-o*.36+m*o*.055,p-m*o*.13,o*(.7-.1*m),o*.13);i&&we(e,u+o*.21,p+o*.2,2.5,"#f1bc8d","#513d35")}}}overlay(e){let a=this.frame?.layer;if(!a)return;let r=this.camera,o=this.n;if(e.fillStyle="#051920a8",e.fillRect(0,0,r.width,r.height),this.layer==="ties"||this.layer==="trust"){for(let[n,s,l,i]of a){let f=r.sx(n%o+.5),u=r.sy(Math.floor(n/o)+.5),p=r.sx(s%o+.5),m=r.sy(Math.floor(s/o)+.5),g=this.layer==="ties"?"#a0d8ff":l>0?"#6eeabe":l<0?"#ff8b79":"#9ea4a0";e.strokeStyle=g,e.globalAlpha=.6,e.lineWidth=.9+Math.min(2,Math.log2(i+1)*.25);let w=p-f,S=m-u,y=Math.hypot(w,S)||1;if(e.beginPath(),e.moveTo(f,u),e.quadraticCurveTo((f+p)/2-S*.16,(u+m)/2+w*.16,p,m),e.stroke(),y>18){let $=f+w*.65-S*.0728,M=u+S*.65+w*.0728;Qr(e,[$+w*4/y,M+S*4/y,$-S*3/y-w*3/y,M+w*3/y-S*3/y,$+S*3/y-w*3/y,M-w*3/y-S*3/y],g)}}e.globalAlpha=1}else{let n=1;for(let[,l]of a)n=Math.max(n,l);let s=["conflicts","mortality"].includes(this.layer);for(let[l,i]of a){let f=r.sx(l%o+.5),u=r.sy(Math.floor(l/o)+.5);if(!i||f<-40||f>r.width+40||u<-40||u>r.height+40)continue;let p=Math.log(1+i)/Math.log(1+n);e.globalAlpha=.38+.6*p,e.fillStyle=s?`hsl(${37-35*p} 95% 63%)`:`hsl(${181-127*p} 93% 63%)`,r.scale>5?e.fillRect(f-r.scale*.5,u-r.scale*.5,r.scale,r.scale):(e.beginPath(),e.arc(f,u,1.7+3.1*p,0,2*Math.PI),e.fill())}e.globalAlpha=1}}marker(e,a,r,o){let[n,,s,l,i,f]=a,u=this.camera.scale,p=n===this.selection,m=n===this.hover,g=Math.min(8,Math.max(3,2.5+u*.22))*(i<5?.8:1),w=f<.3?"#ff786c":_r[s]||"#fff3d4";if((p||m)&&we(e,r,o,g+5,"#0a1d26ad",p?"#fff0a1":"#fff",2),u<13?we(e,r,o,g,w,"#132c30",1.3):(e.fillStyle="#17281f55",e.beginPath(),e.ellipse(r,o+g*.91,g*1.08,g*.44,0,0,Math.PI*2),e.fill(),e.fillStyle=w,e.strokeStyle="#102427",e.lineWidth=1.6,e.beginPath(),e.roundRect(r-g*.8,o-g*.35,g*1.6,g*1.29,[6,6,2,2]),e.fill(),e.stroke(),we(e,r,o-g*.65,g*.67,["#ddaa79","#b77f5c","#805337","#f2ca99"][n%4],"#102427",1.5)),p||m||u>29){let S=`${l} · ${H[s]}`;e.font="600 11px Manrope, system-ui";let y=e.measureText(S).width+16,$=Math.max(4,Math.min(this.camera.width-y-4,r-y/2)),M=o>45?o-g-34:o+g+11;e.beginPath(),e.roundRect($,M,y,22,6),e.fillStyle="#07191bef",e.fill(),e.fillStyle="#f1faf6",e.fillText(S,$+8,M+15)}}draw(){if(cancelAnimationFrame(this.raf),!this.surface||!this.canvas.isConnected||!this.frame)return;let e=this.camera,a=e.draw(this.surface),r=this.frame,o=this.n;if(this.details(a),this.layer==="land"){let p=1-r.time.light;a.fillStyle=`rgba(12,21,62,${p*.32})`,a.fillRect(0,0,e.width,e.height);let m=a.createRadialGradient(e.width*.46,e.height*.48,e.height*.2,e.width*.5,e.height*.5,Math.max(e.width,e.height)*.72);m.addColorStop(0,"#03161b00"),m.addColorStop(1,"#03111b78"),a.fillStyle=m,a.fillRect(0,0,e.width,e.height)}if(this.overlay(a),this.cell!==null){let p=e.sx(this.cell%o+.5),m=e.sy(Math.floor(this.cell/o)+.5);we(a,p,m,Math.max(e.scale*.7,9),"#f9d07944","#ffe4a0",2)}let n=r.speed!==0?Math.min(1,(performance.now()-this.lastTime)/(r.speed===1?440:125)):1;this.positions.clear();let s,l,i=new Map,f=new Map;if(e.scale>10)for(let[,p]of r.people)i.set(p,(i.get(p)??0)+1);for(let p of r.people){let[m,g]=p,w=this.old.get(m)??g,S=e.sx(w%o*(1-n)+g%o*n+.5),y=e.sy(Math.floor(w/o)*(1-n)+Math.floor(g/o)*n+.5);if(S<-22||y<-22||S>e.width+22||y>e.height+22)continue;let $=i.get(g)??1;if($>1){let M=f.get(g)??0,x=M*2*Math.PI/$;f.set(g,M+1);let P=e.scale*($===2?.22:.32);S+=Math.cos(x)*P,y+=Math.sin(x)*P}this.positions.set(m,[S,y]),m===this.selection?s=p:m===this.hover?l=p:this.layer==="land"||this.layer==="ties"||this.layer==="trust"?this.marker(a,p,S,y):e.scale>5&&we(a,S,y,1.7,"#fffeee88")}if(s){let[p,m]=this.positions.get(s[0]);this.marker(a,s,p,m)}if(l){let[p,m]=this.positions.get(l[0]);this.marker(a,l,p,m)}let u=C("map-zoom");u&&(u.textContent=d(e.scale/e.fit,1)+"×"),n<1&&this.old.size&&(this.raf=requestAnimationFrame(()=>this.draw()))}};var hr={alive:"Bevölkerung",health:"Gesundheit",thirst:"Durst",hunger:"Hunger",knowledge:"Fähigkeiten je Person",ties:"Kontaktbeziehungen",trades:"Tauschvorgänge",joint:"Gemeinsame Ernten",attacks:"Angriffe",learned:"Lernimpulse ≥ 0,20"},Te=(t,e)=>e==="joint"||e==="trades"||e==="attacks"||e==="learned"?t.totals[e]:t[e];function Re(t,e,a=!1){let r=t.flatMap(x=>x.data);if(!r.length)return'<p class="note">Noch keine Messpunkte.</p>';if(["health","thirst","hunger","knowledge"].includes(e)&&(t=t.map(x=>({...x,data:x.data.filter(P=>P.alive>0)})),!t.some(x=>x.data.length)))return'<p class="note">Kein Mittelwert ohne lebende Personen.</p>';if(!a&&r.length===1)return`<p class="chart-intro">Startwert erfasst · ${d(Te(r[0],e),2)}<br>Der Verlauf erscheint nach dem ersten Schritt.</p>`;let n=a?870:330,s=a?244:124,l=a?54:33,i=s-24,f=n-12,u=14,p=1/0,m=0,g=1;for(let x of r)g=Math.max(g,Te(x,e)),p=Math.min(p,x.tick),m=Math.max(m,x.tick);g=Math.ceil(g);let w=x=>l+(f-l)*(x-p)/Math.max(1,m-p),S=x=>i-(i-u)*x/g,y=x=>x>=1e6?d(x/1e6,1)+"M":x>=1e3?d(x/1e3,x>=1e4?0:1)+"k":d(x,x%1?1:0),$=[0,.5,1].map(x=>`<path d="M${l} ${S(g*x)} H${f}" stroke="#2b4044" stroke-dasharray="3,4"/><text x="${l-6}" y="${S(g*x)+3}" text-anchor="end">${y(g*x)}</text>`).join(""),M=t.map(({data:x,color:P=Le[0],label:G},T)=>{if(!x.length)return"";let F=x.map((de,A)=>(A?"L":"M")+w(de.tick).toFixed(2)+" "+S(Te(de,e)).toFixed(2)).join(" "),J=x.at(-1),oe=w(J.tick),fe=S(Te(J,e));return`<g><title>${v(G)} · ${d(Te(J,e),2)}</title>
     ${t.length===1?`<defs><linearGradient id="wash-${e}-${T}" x2="0" y2="1"><stop stop-color="${P}" stop-opacity=".22"/><stop offset="1" stop-color="${P}" stop-opacity=".015"/></linearGradient></defs>
     <path d="${F} L${oe} ${i} L${w(x[0].tick)} ${i} Z" fill="url(#wash-${e}-${T})"/>`:""}
     <path d="${F}" stroke="${P}" stroke-width="2.1" fill="none" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${oe}" cy="${fe}" r="3" fill="${P}"/></g>`}).join("");return`<svg class="graph" role="img" aria-label="${hr[e]} über die Zeit in Stunden" viewBox="0 0 ${n} ${s}">
 ${$}${M}<text x="${l}" y="${s-4}">${y(p)} h</text>${p!==m?`<text x="${f}" y="${s-4}" text-anchor="end">${y(m)} h</text>`:""}</svg>`}function nt(t){return`<select id="metric" aria-label="Messreihe">${Object.entries(hr).map(([e,a])=>`<option value="${e}" ${t===e?"selected":""}>${a}</option>`).join("")}</select>`}function Yr(t,e){let a=(r,o,n)=>`<a href="#${r}" class="${t===r?"current":""}">${h(n,17)}${o}</a>`;return`<header class="topbar"><a href="#home" aria-label="Startseite">${ce}</a><nav>${a("home","Welten","Earth")}${a("compare","Vergleich","ChartNoAxesCombined")}${a("archive","Archiv","Archive")}</nav>
 <div class="topend"><span class="local"><i></i> ${V?"Im Browser":"Lokal"} · <span id="running-total">${e}</span> aktiv</span>${b("stop","Power","Speichern und beenden","icon quiet")}</div></header>`}var ze=new Map;async function eo(t){let e=t.dataset.seed,a=Number(t.dataset.n),r=e+"-"+a;try{let o=ze.get(r);if(!o){let s=await Ne("preview",{seed:e,size:a});o=st(s,a),ze.size>=20&&ze.delete(ze.keys().next().value),ze.set(r,o)}if(!t.isConnected)return;t.width=t.height=a,t.getContext("2d").drawImage(o,0,0),t.classList.add("ready")}catch{t.setAttribute("aria-label","Vorschau nicht verfügbar")}}var it;function to(){it?.disconnect(),it=new IntersectionObserver(t=>t.forEach(e=>{e.isIntersecting&&(it?.unobserve(e.target),eo(e.target))})),document.querySelectorAll("canvas.preview").forEach(t=>it.observe(t))}function gr(t){return`<span class="status ${t.archived?"":t.speed?"running":t.error?"failed":""}"><i></i>${t.archived?"Archiviert":t.error?"Fehler":t.speed?"Läuft · "+(t.speed<0?"Max":t.speed+"×"):"Pausiert"}</span>`}function br(t){let e=t.summary;return`<div><span>${h("UsersRound",15)} Lebend</span><strong>${d(e.alive)}</strong></div><div><span>${h("Sunrise",15)} Zeit</span><strong>${I(e.tick,t.config,!1)}</strong></div><div><span>${h("Activity",15)} Generation</span><strong>${e.generation}</strong></div>`}function ao(t){let e=`data-id="${t.id}"`;return`<article class="card" data-world="${t.id}"><a href="#world/${t.id}" class="thumb" aria-label="${v(t.name)} beobachten">
 <canvas class="preview" data-n="${Math.min(t.config.size,512)}" data-seed="${t.seed}" title="${t.config.size>512?"Seed-Vorschau bei 512²":"Startgelände"} · Seed ${t.seed}"></canvas>
 <span id="status-${t.id}">${gr(t)}</span>
 <span class="corner">${h("ArrowUpRight",19)}</span><div class="card-title"><h2>${v(t.name)}</h2>
 <small>${t.parent?`${h("GitBranch",13)} Von #${t.parent} · `:""}Seed ${t.seed} · ${t.config.size}²</small></div></a>
 <div id="stats-${t.id}" class="card-stats">${br(t)}</div>
 <div class="card-commands"><span id="speed-${t.id}">${vr(t)}</span>
 <a class="button secondary" href="#world/${t.id}">${h("Eye",17)} Öffnen</a>
 <div class="flex-end">${b("copy","Copy","Duplizieren","icon quiet",e)}
 ${b("rename","Pencil","Umbenennen","icon quiet",e)}
 ${t.archived?"":b("archive","Archive","Archivieren","icon quiet",e)}</div></div>
 <div id="error-${t.id}" class="card-error">${v(t.error)}</div></article>`}function vr(t){return t.archived?b("restore","ArchiveRestore","Reaktivieren","secondary",`data-id="${t.id}"`):b("toggle",t.speed?"Pause":"Play",t.speed?"Pause":"Starten",t.speed?"secondary":"primary",`data-id="${t.id}"`)}function wr(t){D("running-total",String(t.worlds.filter(e=>e.speed).length));for(let e of t.worlds)C("stats-"+e.id)&&(D("stats-"+e.id,br(e)),D("status-"+e.id,gr(e)),D("speed-"+e.id,vr(e)),D("error-"+e.id,v(e.error)))}function yr(t,e,a,r){let o=t.worlds.filter(p=>p.speed).length,n=t.worlds.filter(p=>p.archived===(e==="archive")),s=e==="home"&&!n.length,l=`<section class="hero"><div class="intro"><div class="eyebrow"><span></span> Labor für künstliches Leben</div>
 <h1>Deine erste Welt</h1><p>Beobachte, wie Menschen mit begrenztem Wissen überleben, voneinander lernen und ihre Umgebung verändern.</p>
 ${V?`<div class="demo-actions">${b("example","Play","Sofort beobachten","primary large")}${b("create","Plus","Neue Welt","secondary large")}</div><a class="report-link" href="./bericht/">${h("BookOpen",16)} Forschungsbericht öffnen</a>`:b("create","Plus","Neue Welt","primary large")}<div class="legend-line">${h("UsersRound",16)} 100 Menschen <span>·</span> ${h("Map",16)} 512 × 512 Felder</div></div>
 <div class="sample"><canvas class="preview" data-n="512" data-seed="42"></canvas><div class="compass">N<span>↑</span></div>
 <label>${h("Scan",15)} Kartenvorschau &nbsp; / &nbsp; Seed 42</label></div></section>
 <div class="intro-grid">
 <div>${h("Orbit",26)}<h3>Parallel simulieren</h3><p>Wechsle die Welt, während die anderen unabhängig weiterlaufen.</p></div>
 <div>${h("GitBranch",26)}<h3>Verläufe verzweigen</h3><p>Verändere einen Parameter und vergleiche die Folgen ab derselben Stunde.</p></div>
 <div>${h("FlaskConical",26)}<h3>Muster untersuchen</h3><p>Prüfe Beobachtungen in der Chronik und exportiere die Messwerte.</p></div></div>`,i=`<div class="section-head"><div><div class="eyebrow">${e==="compare"?"Forschung":"Simulationsbibliothek"}</div><h1>${e==="home"?"Meine Welten":e==="archive"?"Archiv":"Welten vergleichen"}</h1></div>
 ${e==="home"?b("create","Plus","Neue Welt","primary large"):""}</div>`,f=`<label class="search">${h("Search",17)}<input type="search" id="search-world" placeholder="Welt oder Seed suchen" aria-label="Welt oder Seed suchen"></label>`;D("root",Yr(e,o)+`<main class="dashboard ${s?"welcome":""}">
 ${s?l:i+(e==="compare"?ro(t,a,r):n.length?`<div class="filter"><span>${n.length} ${n.length===1?"Welt":"Welten"} · ${e==="home"?"Unabhängige Simulationen":"Nur lesbar, bis du sie reaktivierst"}</span>${f}</div><section class="cards">${n.map(ao).join("")}</section><p id="no-matches" hidden>Keine passende Welt gefunden.</p>`:`<div class="empty">${h("Archive",34)}<h2>Das Archiv ist leer</h2><p>Archivierte Welten behalten alle Speicherstände und Berichte.</p></div>`)}
 ${V?`<div class="browser-note">${h("Info",16)} <span>Die Simulation läuft auf diesem Gerät. Den Tab zum Weiterlaufen geöffnet lassen. Vor dem Schließen pausieren. Beim Löschen der Websitedaten gehen lokale Welten verloren.</span></div>`:""}<footer class="identity"><span>${h("Database",14)} Lokaler Speicher · ${V?"Browser":"SQLite"}</span>${V?'<a class="report-link" href="./bericht/">Forschungsbericht</a>':""}<span>${v(t.model)}</span></footer></main>`),to();let u=C("search-world");u&&(u.oninput=()=>{let p=u.value.toLowerCase(),m=0;for(let g of n){let w=(g.name+" "+g.seed).toLowerCase().includes(p);document.querySelector('[data-world="'+g.id+'"]').hidden=!w,w&&m++}C("no-matches").hidden=m>0})}function ro(t,e,a){return t.worlds.length?`<div class="compare-picks">${t.worlds.map(r=>`<label class="check"><input type="checkbox" class="choose" value="${r.id}" ${a.has(r.id)?"checked":""}>#${r.id} · ${v(r.name)}</label>`).join("")}</div>
 <section class="box comparison"><div class="row"><h3>Verlauf</h3>${nt(e)}</div><div id="compare-chart"></div></section>
 <section class="box table-wrap" id="compare-table"></section>`:`<div class="empty">${h("ChartNoAxesCombined",33)}<h2>Noch keine Welten</h2><p>Erstelle eine Welt oder einen Zweig für deinen ersten Vergleich.</p>${b("create","Plus","Neue Welt","primary")}</div>`}async function Fe(t,e,a){let r=C("compare-chart");if(!r)return;let o=t.worlds.filter(l=>a.has(l.id));if(!o.length){D("compare-chart","<p>Wähle mindestens eine Welt aus.</p>"),D("compare-table","");return}let n=await Promise.all(o.map(async(l,i)=>{let f=await B("history",{id:l.id,limit:1e3,entire:!0});return(f.at(-1)?.tick??-1)<l.summary.tick&&f.push(l.summary),{data:f,color:Le[i%Le.length],label:l.name}}));if(!r.isConnected)return;r.innerHTML=Re(n,e,!0)+`<div class="chart-labels">${n.map(l=>`<span style="--key:${l.color}">${v(l.label)}</span>`).join("")}</div>
 <p class="note">Zeit seit dem Start in Modellstunden. Gesamtverlauf mit bis zu 1.000 Tageswerten je Welt und dem letzten Messwert. Bei langen Reihen bleiben die ersten sieben Tage vollständig. Dazwischen können Spitzen fehlen. Mittelwerte enden mit dem letzten Messpunkt mit Lebenden.</p>`;let s=[["Seed",l=>l.seed],["Felder",l=>l.config.size+"²"],["Ressourcen",l=>d(l.config.resources,2)],["Temperatur",l=>d(l.config.climate,1)+" °C Δ"],["Regen",l=>d(l.config.rainfall,2)],["Kommunikation",l=>l.config.communication?"An":"Aus"],["Gedächtnis",l=>d(l.config.memory,2)],["Lernen",l=>d(l.config.learning,2)],["Vererbung",l=>R(l.config.inheritance)],["Sicht / Gehör",l=>l.config.vision+" / "+l.config.hearing],["Planung",l=>l.config.planning+" h"],["Simuliert",l=>d(l.summary.tick)+" h"],["Start",l=>l.config.population],["Lebend",l=>l.summary.alive],["Geburten",l=>l.summary.totals.births],["Todesfälle",l=>l.summary.totals.deaths],["Gesundheit",l=>l.summary.alive?R(l.summary.health):"–"],["Tausch",l=>l.summary.totals.trades],["Kooperationen",l=>l.summary.totals.joint],["Angriffe",l=>l.summary.totals.attacks],["Lernimpulse",l=>l.summary.totals.learned]];D("compare-table",`<table><thead><tr><th>Messgröße</th>${o.map(l=>`<th><a href="#world/${l.id}">${v(l.name)} ↗</a></th>`).join("")}</tr></thead><tbody>${s.map(([l,i])=>`<tr><th>${l}</th>${o.map(f=>`<td>${i(f)}</td>`).join("")}</tr>`).join("")}</tbody></table>`)}var re=t=>`<p class="note">${t}</p>`,c=(t,e)=>`<div class="detail"><span>${t}</span><b>${e}</b></div>`,O=(t,e,a="")=>`<div class="row heading"><h3>${h(t,17)}${e}</h3>${a}</div>`,U=(t,e,a="var(--green)",r=R(e))=>`<div class="bar">${c(t,r)}<div><i style="width:${Math.min(100,Math.max(0,e*100))}%;background:${a}"></i></div></div>`,K=t=>`<button class="link" data-act="person" data-person="${t}">#${t}</button>`,ye=(t,e)=>`<button class="link" data-act="locate" data-cell="${t}">${h("MapPin",13)} ${$e(t,e)}</button>`,W=(t,e,a,r,o=!1)=>`<details data-section="${t}" class="fold" ${o?"open":""}><summary>${e} ${r===void 0?"":`<small>${r}</small>`}</summary>${a||re("Keine Einträge.")}</details>`;function kr(t,e,a){let r=e.summary,o=r.totals;return`<div class="panel-title"><div><div class="eyebrow">Welt #${t.id}</div><h2>${v(t.name)}</h2></div>${b("rename","Pencil","Umbenennen","icon quiet")}</div>
 <div class="note seed">Seed ${t.seed} · ${t.config.size} × ${t.config.size} Felder</div>
 ${t.parent?`<a href="#world/${t.parent}" class="parent">${h("GitBranch",15)} Abzweig von #${t.parent} · Stunde ${t.fork_tick}</a>`:""}
 ${e.extinct_at!==null?`<div class="alert">${h("Info")}<div>${e.extinct_at===0?"Ohne Startbevölkerung":"Ausgestorben in Stunde "+e.extinct_at}. Die Umwelt bleibt aktiv.</div></div>`:""}
 <section class="summarybox"><div class="row"><div><div class="micro">Bevölkerung</div><strong class="big">${d(r.alive)}</strong> <span class="note">/ ${d(t.config.population)} gestartet</span></div>
 <div class="births"><span>+${d(o.births)} Geburten</span><span>−${d(o.deaths)} Todesfälle</span></div></div>
 ${Re([{label:"Lebend",data:a}],"alive")}</section>
 ${r.alive?`${O("HeartPulse","Körperzustand","<small>Mittelwerte</small>")}
 ${U("Gesundheit",r.health)}${U("Energie",r.energy,"#d1e899")}${U("Hunger",r.hunger,"var(--gold)")}${U("Durst",r.thirst,"#86c8f0")}
 <div class="note">${r.critical} über der Hunger- oder Durstschwelle</div>`:""}
 <div class="factgrid">${[["Network","Kontakte",r.ties],["Brain","Fähigkeiten Ø",r.alive?d(r.knowledge,1):"–"],["GitBranch","Generation",r.alive?r.generation:"–"],["Activity","Handlungen",d(o.decisions)]].map(([n,s,l])=>`<div>${h(n,16)}<span>${s}</span><strong>${l}</strong></div>`).join("")}</div>
 ${b("residents","UsersRound","Bewohner ansehen","secondary full")}
 ${W("params","Modellparameter",oo(t))}
 <div class="note caption">${h("Eye",15)} Beobachtermodus · Keine Steuerung der Personen</div>`}function oo(t){let e=t.config;return c("Klima",d(e.climate,1)+" °C Δ")+c("Ressourcen",d(e.resources,2)+"×")+c("Regen",d(e.rainfall,2)+"×")+c("Ufernähe",R(e.shore_bias))+c("Sicht / Gehör",e.vision+" / "+e.hearing)+c("Planung",e.planning+" h")+c("Gedächtnis / Lernen",d(e.memory,2)+" / "+d(e.learning,2))+c("Vererbung / Variation",R(e.inheritance)+" / "+R(e.mutation))+c("Kommunikation",e.communication?"An":"Aus")+c("Jahr",e.days_per_year+" Tage")+c("Autospeichern",e.autosave+" h")+Object.entries(e.ranges).map(([a,[r,o]])=>c(ue[a],d(r,2)+" – "+d(o,2))).join("")}function Ee(t,e,a){let r=e.toLowerCase().trim(),o=t.filter(n=>(n[3]+" #"+n[0]+" "+H[n[2]]).toLowerCase().includes(r));return o.slice(0,a).map(([n,,s,l,i,f])=>`<button class="resident" data-act="person" data-person="${n}"><span class="avatar" style="--hue:${n*127%360}">${l[0]}</span><div><b>${v(l)} <small>#${n}</small></b><small>${d(i,1)} Jahre · ${H[s]}</small></div>
 <span class="vital ${f<.45?"low":""}">${h("HeartPulse",14)} ${R(f)}</span>${h("ChevronRight",16)}</button>`).join("")+(o.length>a?b("more-people","Plus","Mehr anzeigen","secondary full"):"")+(o.length?"":re("Keine lebende Person gefunden."))}function Wa(t){return`<div class="record"><b>${vt[t.stamp.kind]} #${t.stamp.id}</b><p>${d(t.mass,2)} kg · ${d(t.length,2)} × ${d(t.width,2)} m · ${d(t.heat,1)} °C</p><p>Härte ${R(t.hardness)} · Schärfe ${R(t.sharpness)} · Stabilität ${R(t.stability)} · Haltbarkeit ${R(t.durability)} · Brennbarkeit ${R(t.flammability)} · Leitfähigkeit ${R(t.conductivity)} · Nährwert ${d(t.nutrition,2)} · Tragfähigkeit ${d(t.capacity,2)}</p></div>`}function so(t,e){let a=t.choice;return`<article class="record"><small>${I(t.tick,e.config)} · ${t.considered} Optionen</small>
 <h4>${H[a.action]} ${a.with?K(a.with):""} ${a.at!==null?ye(a.at,e.config.size):""}</h4>
 <p>Ziel: ${bt[a.goal]}. Der höchste Nutzen lag bei ${d(a.score,3)}. Er setzt sich aus Antrieb ${d(a.need,3)}, Erfahrung ${d(a.learned,3)}, gewichteten Kosten ${d(a.need+a.learned+a.variation-a.score,3)} und Variation ${d(a.variation,3)} zusammen.</p>
 <div class="detail"><span>${t.success?"Ausgeführt":"Gescheitert"}</span><b>Rückmeldung ${d(t.reward,3)}</b></div>
 <small>Nächstbeste Alternativen</small>${t.alternatives.map(r=>c(H[r.action]+(r.with?" #"+r.with:""),d(r.score,3))).join("")}</article>`}var lo={Location:"Ortsangabe",Need:"Bitte",Offer:"Angebot",Danger:"Warnung",Person:"Person",Observation:"Beobachtung",Past:"Erlebnis",Intent:"Absicht",Technique:"Vorgehensweise",Threat:"Drohung",Refusal:"Ablehnung"};function Sr(t,e,a){let r=e.body,o=t.config,n=e.memory,s=r.age_hours/(24*o.days_per_year),l=i=>[...i].reverse().map(f=>`<div class="record">${c(H[f.action]+(f.with?" "+K(f.with):""),ye(f.cell,o.size))}<p>Stunde ${f.tick} · Gewicht ${d(f.weight,2)} · Gefühl ${d(f.feeling,2)} · ${f.repeats}×</p></div>`).join("");return`<div class="row"><button class="link" data-act="residents">${h("ArrowLeft",15)} Bewohner</button>${b("overview","X","Schließen","icon quiet")}</div>
 <div class="person-head"><div class="avatar" style="--hue:${e.id*127%360}">${e.name[0]}</div><div><h2>${v(e.name)} <small>#${e.id}</small></h2>
 <small>${d(s,1)} Jahre · Generation ${e.generation}</small></div></div>
 <div class="row person-tools">${ye(e.position,o.size)}${b("follow","Focus",a?"Verfolgung lösen":"Kamera folgen lassen",a?"primary":"secondary")}</div>
 <div class="task"><small>Aktuelle Tätigkeit</small><h3>${H[e.action]}</h3>
 ${e.decisions.length?`<span>${bt[e.decisions.at(-1).choice.goal]}</span>`:"<span>Erste Entscheidung steht aus</span>"}</div>
 ${U("Gesundheit",r.health)}${U("Energie",r.energy,"#d1e899")}${U("Hunger",r.hunger,"var(--gold)")}${U("Durst",r.thirst,"#86c8f0")}
 ${c("Körpertemperatur",d(r.temperature,1)+" °C")}${c("Verletzungen",R(r.injury))}
 ${c("Eltern",e.parents[0]?e.parents.map(i=>i?K(i):"–").join(" · "):"Startbevölkerung")}
 ${e.gestation?c("Geburt frühestens",I(e.gestation.due,o)):""}${s<2?c("Letzte Betreuung","Stunde "+e.last_care):""}
 ${W("decisions","Entscheidungen und Gründe",e.decisions.slice().reverse().map(i=>so(i,t)).join(""),e.decisions.length)}
 ${W("genome","Körper und Persönlichkeit",Object.entries(e.genome).map(([i,f])=>c(ue[i],d(f,2))).join(""))}
 ${W("inventory","Inventar",e.inventory.map(Wa).join(""),e.inventory.length)}
 ${W("skills","Fähigkeiten",n.skills.map(i=>`<div class="record">${U(H[i.action],i.level)}<p>${i.practice}× erprobt · ${i.witnessed} Lernimpulse · Erwartung ${d(i.expected,2)} ${i.source?" · zuletzt von "+K(i.source):""}</p></div>`).join("")+c("Werkzeugversuche",e.tools.samples),n.skills.length)}
 ${W("places","Bekannte Orte",n.places.map(i=>`<div class="record">${c(vt[i.resource],ye(i.cell,o.size))}<small>Stunde ${i.tick} · Sicherheit ${R(i.confidence)} · ${i.reported_by?"von "+K(i.reported_by):"selbst gesehen"}</small></div>`).join(""),n.places.length)}
 ${W("relations","Beziehungen",e.social.relations.map(i=>`<div class="record">${c(K(i.peer)+" · "+i.encounters+" Kontakte",d(i.trust,2)+" Vertrauen")}<p>Furcht ${R(i.fear)} · Letzter Kontakt h ${i.last}</p></div>`).join(""),e.social.relations.length)}
 ${W("messages","Mitteilungen",e.social.inbox.slice().reverse().map(i=>{let f=typeof i.content=="string"?i.content:Object.keys(i.content)[0];return c(K(i.from)+" · "+lo[f],(i.accepted?"Akzeptiert":"Verworfen")+" · h "+i.tick)}).join(""),e.social.inbox.length)}
 ${W("short","Kurzzeitgedächtnis",l(n.short),n.short.length)}
 ${W("long","Langzeitgedächtnis",l(n.long),n.long.length)}`}function Cr(t,e){return e?`<button class="link" data-act="residents">${h("ArrowLeft",14)} Bewohner</button><h2>Person #${e.id}</h2>
 <p>Verstorben · ${I(e.died,t.config)}</p>
 ${c("Modellursache",wt[e.cause]||"–")}${c("Alter",d(e.final_age||0,1)+" Jahre")}${c("Letzter Ort",ye(e.last_cell,t.config.size))}
 ${c("Generation",e.generation)}${e.parents?c("Eltern",e.parents.map(K).join(" · ")):""}
 ${O("Brain","Fähigkeiten beim Tod")}${e.lost.map(a=>H[a]).join(", ")||"Keine über der Schwelle."}
 ${O("Activity","Erfolgreiche Handlungen")}${qe(e.successes,H)}`:re("Person nicht gefunden.")}var no={Ocean:"Meer",Lake:"See",River:"Fluss",Coast:"Küste",Grass:"Grasland",Forest:"Wald",Mountain:"Gebirge",Steppe:"Steppe",Alpine:"Hochgebirge"};function Mr(t,e,a){let r=e.tile,o=e.heat;return`<div class="row">${O("MapPin","Feld "+$e(e.cell,t.config.size))}${b("overview","X","Schließen","icon quiet")}</div><h2>${no[r.biome]}</h2>
 ${c("Lufttemperatur",d(e.air,1)+" °C")}${c("Niederschlagsindex",d(e.rain,2))}${c("Höhe",r.height)}${c("Süßwasser erreichbar",e.water?"Ja":"Nein")}
 ${U("Bodenfruchtbarkeit",r.fertility/255)}${U("Nutzungsschäden",r.wear/255,"var(--gold)")}
 ${O("Leaf","Vorräte")}${U("Nahrung",r.food/255,"#efcf72",String(r.food))}${U("Holz",r.wood/255,"#97cb7d",String(r.wood))}${U("Stein",r.stone/255,"#adbac0",String(r.stone))}
 ${e.site?.pile?O("SquareStack","Stapel")+Wa(e.site.pile):""}${e.site?.loose.length?O("Backpack","Abgelegte Objekte")+e.site.loose.map(Wa).join(""):""}
 ${O("History","Seit Beginn")}${c("Ankünfte",o?.moves||0)}${c("Entnommene Einheiten",o?.extracted||0)}${c("Konflikte",o?.conflicts||0)}${c("Todesfälle",o?.deaths||0)}
 ${O("UsersRound","Personen auf dem Feld")}${Ee(a.people.filter(n=>n[1]===e.cell),"",1/0)}`}function qe(t,e){return Object.entries(t).sort((a,r)=>r[1]-a[1]).map(([a,r])=>c(e[a]||v(a),d(r))).join("")||re("Noch keine Messung.")}function Pr(t,e,a,r){let o=Object.values(e.findings),n=t.summary.totals;return`${O("FlaskConical","Forschung",`<small>${v(e.analysis)}</small>`)}
 <div class="summarybox">${nt(r)}${Re([{label:"Verlauf",data:a}],r)}<div class="note">Modellstunden · bis zu 500 Tageswerte und aktueller Stand. Mittelwerte nur bei lebender Bevölkerung.</div></div>
 <div class="row exports">${b("csv","Download","Personen-CSV","secondary")}${b("json","Download","Bericht-JSON","secondary")}</div>
 ${O("Network","Muster",`<small>${o.length} Schwellen erreicht</small>`)}
 ${o.map(s=>`<div class="record finding"><small>Stunde ${s.tick}</small><h4>${v(s.rule)}</h4><p>${v(s.evidence)}</p><p class="caution">${v(s.limit)}</p></div>`).join("")||re("Bisher hat kein beobachtetes Muster die festgelegten Schwellen erreicht.")}
 ${O("Activity","Beobachtete Folgen")}
 ${c("Spitzenbevölkerung",e.peak)}${c("Personenstunden",d(e.person_hours))}${c("Höchste Generation",e.peak_generation)}
 ${c("Freiwillige Übergaben",d(n.gifts))}${c("Angebote / Tausch",d(n.offers)+" / "+d(n.trades))}
 ${c("Gemeinsame Ernten",d(n.joint))}${c("Hilfe / Betreuung",d(n.aid)+" / "+d(n.care))}
 ${c("Angriffe / Wegnahmen",d(n.attacks)+" / "+d(n.thefts))}${c("Mitteilungen",d(n.messages))}
 ${c("Lernimpuls mit späterer Praxis",e.chain_count)}${c("Längstes stabiles Netz",e.group_days+" Tage")}
 ${W("actions","Entscheidungen",qe(e.counts,H))}
 ${W("causes","Todesursachen",qe(e.causes,wt))}
 ${W("skills","Wissen am letzten Tagesende",qe(e.skills,H))}
 ${W("losses","Wissensverluste in der Population",re("Zahl der Tageswechsel von mindestens einer Person mit Kenntnisstand ≥ 0,20 auf keine.")+qe(e.losses,H))}
 ${W("dyads","Häufige Kontakte",e.pairs.map(s=>c(K(s.low)+" ↔ "+K(s.high),s.exchange.count+" Tausch · "+s.joint.count+" Ernten")).join(""))}
 ${O("Database","Auf Datenträger")}${c("Speicherstände",Ae(e.size[0]))}${c("Chronik",Ae(e.size[1]))}${c("Tageswerte",Ae(e.size[2]))}
 ${re("Alle Befunde gelten für dieses Modell. Die Kriterien stehen in docs/EMERGENZ.md.")}`}function Lr(t,e,a,r,o,n,s){let l=["Geburt","Tod","Abstammung","Muster","Kooperation","Tausch","Übergabe","Konflikt","Hilfe","Betreuung","Nachwuchs","Abwehr","Lernen","Wissen","Mitteilung","Material","Versorgung","Bewegung","Eingriff"];return`${O("BookOpen","Weltchronik")}<div class="segments">${["Tag","Jahr","Jahrhundert"].map((i,f)=>{let u=["day","year","century"][f];return`<button data-act="period" data-value="${u}" class="${u===o?"active":""}">${i}</button>`}).join("")}</div>
 <div class="report"><div class="row">${b("prev-period","ChevronLeft","Vorheriger Zeitraum","icon quiet",e.from===0?"disabled":"")}
 <small>${I(e.from,t.config,!1)} – h ${e.to}</small>${b("next-period","ChevronRight","Nächster Zeitraum","icon quiet",n===null?"disabled":"")}</div><p>${v(e.text)}</p></div>
 <div class="row heading"><h3>Einträge</h3><select id="kind" aria-label="Chronik filtern"><option value="">Alle Ereignisse</option>${l.map(i=>`<option ${r===i?"selected":""}>${i}</option>`).join("")}</select></div>
 ${s?b("latest","RefreshCw","Zu den neuesten","ghost full"):""}
 <div class="timeline">${a.map(i=>`<article class="event" data-kind="${v(i.kind)}"><small>${I(i.tick,t.config)} · #${i.seq}</small><h4>${v(i.kind)} ${i.kind!=="Eingriff"?ye(i.cell,t.config.size):""}</h4><p>${v(i.text)}</p>
 ${i.uncertainty?`<p class="caution">${v(i.uncertainty)}</p>`:""}
 ${i.people.length?`<div>Personen ${i.people.slice(0,12).map(K).join(" ")}</div>`:""}
 ${i.prior.length?`<div>Frühere Einträge ${i.prior.slice(0,6).map(f=>`<button class="link" data-act="prior" data-seq="${f}">#${f}</button>`).join(" ")}</div>`:""}</article>`).join("")||re("Keine passenden Einträge.")}</div>
 ${a.length===40?b("older","History","Ältere Ereignisse","secondary full"):""}`}function Ar(t,e){return`${O("Save","Speicherstände")}${t.archived?"":b("save","Plus","Momentaufnahme","primary full")}
 ${re("Jeder Stand kann als eigener Zweig fortgesetzt werden. Acht automatische Stände, der letzte Pausenstand und alle manuellen Stände bleiben erhalten.")}
 ${e.map(a=>`<div class="record saveitem"><div class="row"><small>${I(a.tick,t.config)}</small><small>${Ae(a.size)}</small></div><h4>${v(a.label)}</h4>
 <small>${v(a.created)} UTC · #${a.id}</small>
 ${b("branch","GitBranch","Ab hier verzweigen","secondary full",`data-save="${a.id}" data-tick="${a.tick}"`)}</div>`).join("")}`}var ee="home",X="overview",_,E=null,L=null,Z=null,xe="alive",pt=[],Ga=-100,Va=0,ne=!1,Oa=!1,ft=!1,z=0,Oe="",Ce=50,Ue="",Ge=null,Ve=null,Ie="day",He=null,Br=[],Ia="",Na="",$r=0,ke=0,ja=1,te=new Set,ie=C("root"),Dr=()=>matchMedia("(min-width: 861px)").matches;function io(){C("watch")?.classList.remove("hidden-panel")}function We(t,e=!0){X=t,z++,ke=0,e&&io(),L&&t!=="person"&&t!=="site"&&(L.selection=null,L.cell=null,L.follow=!1,L.draw()),document.querySelectorAll("[data-panel]").forEach(r=>r.classList.toggle("active",r.dataset.panel===t));let a=C("panel");a&&(a.scrollTop=0,a.innerHTML='<div class="loading">Lade …</div>'),t==="residents"&&(Oe="",Ce=50,D("panel",`<div class="row heading"><h2>Bewohner</h2>${b("overview","X","Schließen","icon quiet")}</div>
    <label class="search">${h("Search",16)}<input type="search" id="person-search" placeholder="Name, Nummer oder Tätigkeit" aria-label="Bewohner suchen"></label>
    <div id="resident-list"></div>`)),t==="chronicle"&&(Ge=null,Ve=null,Ue=""),q()}function Tr(t,e,a=!1){L&&(L.select(t,e,a),We(t!==null?"person":"site"))}function fo(t){let e=_.worlds.map(a=>`<option value="${a.id}" ${a.id===t.id?"selected":""}>${v(a.name)} · #${a.id} ${a.archived?" (Archiv)":a.speed?" ●":""}</option>`).join("");return`<main class="watch ${Dr()?"":"hidden-panel"}" id="watch">
 <header class="watchbar">
 ${pe?`<div class="world-nav guest-title">${at}<b>${v(t.name)}</b></div>`:`<div class="world-nav"><a class="button icon quiet" href="#home" title="Alle Welten" aria-label="Alle Welten">${h("ArrowLeft",20)}</a><a href="#home" class="mark" aria-label="GENESIS">${at}</a><select id="switch" aria-label="Welt wechseln">${e}</select></div>`}
 <div class="controls" id="controls"></div>
 <div class="utilities"><span class="hz" id="hz"></span>${t.archived?b("restore","ArchiveRestore","Reaktivieren","secondary"):b("save","Save","Speichern","secondary")}
 ${b("copy","Copy","Duplizieren","icon quiet")}${b("panel","PanelRight","Seitenleiste umschalten","icon")}</div>
 </header>
 <section class="workspace"><section class="map" aria-label="Weltkarte">
 <canvas id="world-map" tabindex="0" aria-label="Karte. Ziehen oder Pfeiltasten zum Bewegen, Mausrad oder Plus und Minus zum Zoomen."></canvas>
 <div class="map-info"><div id="clock" class="glass"></div><div class="layer glass">${h("Layers",17)}<select id="layer" aria-label="Kartenansicht">${Object.entries(je).map(([a,r])=>`<option value="${a}">${r}</option>`).join("")}</select><button class="icon quiet key-trigger" popovertarget="legend" aria-label="Kartenlegende" title="Kartenlegende">${h("Info",16)}</button></div></div>
 <div popover id="legend" class="map-legend glass"><button class="icon quiet" popovertarget="legend" popovertargetaction="hide" aria-label="Legende schließen">${h("X",16)}</button><div id="legend-content"></div></div>
 <div class="zoom glass">${b("in","Plus","Vergrößern","icon quiet")}<span id="map-zoom">1×</span>${b("out","Minus","Verkleinern","icon quiet")}${b("fit","Scan","Gesamtansicht","icon quiet")}</div>
 <div class="map-footer"><div class="glass"><span id="map-coords">${t.config.size} × ${t.config.size}</span><span id="layer-hint">${Pe.land}</span></div>
 <button class="glass" data-act="residents">${h("UsersRound",16)}<b id="population">${t.summary.alive}</b></button></div>
 <div class="map-error" id="map-error"></div></section>
 <aside class="inspector"><nav class="tabs">
 ${[["overview","Earth","Welt"],["residents","UsersRound","Personen"],["chronicle","BookOpen","Chronik"],["research","FlaskConical","Forschung"],["saves","History","Stände"]].map(([a,r,o])=>`<button data-panel="${a}" class="${a==="overview"?"active":""}">${h(r,17)}${o}</button>`).join("")}
 ${b("panel","X","Karte vergrößern","icon quiet close-mobile")}</nav>
 <div id="panel" class="panel"><div class="loading">Daten werden geladen …</div></div></aside></section></main>`}function po(t){let e=t.archived?"disabled":"",a=String(t.speed)+"-"+t.archived;pe?D("controls",`<span class="live-guest">${h("Eye",15)} Nur lesen · ${t.speed?t.speed<0?"Max":t.speed+"×":"Pausiert"}</span>`):Ia!==a&&(Ia=a,D("controls",b("toggle",t.speed?"Pause":"Play",t.speed?"Pausieren":"Starten","icon primary",e)+b("step","StepForward","Einzelschritt","icon quiet",t.speed?"disabled":e)+`<div class="segments">${[1,5,20,100,-1].map(o=>`<button data-act="speed" data-value="${o}" ${e} class="${o===t.speed?"active":""}">${o<0?"Max":o+"×"}</button>`).join("")}</div>`)),D("hz",t.archived?"Archiv":t.speed?d(t.hz,1)+" h/s":"Pausiert");let r=t.time;D("clock",`${h(r.light>.2?"Sun":"Moon",18)}<div><b>${or[r.season]} · ${yt(r.hour)}</b><small>Jahr ${r.year} · Tag ${r.day} · ${d(r.tick)} h</small></div>`),D("population",d(t.summary.alive)),D("map-error",v(t.error))}function dt(t){let e=C("panel");if(!e)return;let a=e.scrollTop,r=new Map(Array.from(e.querySelectorAll("details"),o=>[o.dataset.section,o.open]));e.contains(document.activeElement)&&document.activeElement?.tagName==="SELECT"||e.dataset.key===String(z)&&e.innerHTML===t||(e.dataset.key=String(z),e.innerHTML=t,e.querySelectorAll("details").forEach(o=>{r.has(o.dataset.section)&&(o.open=r.get(o.dataset.section))}),e.scrollTop=a)}async function uo(t,e,a){if(X==="residents"){D("resident-list",Ee(e.people,Oe,Ce));return}if(X==="person"){e.person?dt(Sr(t,e.person,!!L?.follow)):e.life&&dt(Cr(t,e.life));return}if(X==="site"){e.site&&dt(Mr(t,e.site,e));return}let r="",o=t.id;if(X==="overview"||X==="research"){if(Math.floor(Ga/24)!==Math.floor(e.time.tick/24)||!pt.length){let s=await B("history",{id:o,entire:!0,limit:500});if(a!==z)return;pt=s,Ga=e.time.tick}let n=pt.slice();e.time.tick>(n.at(-1)?.tick??-1)&&n.push(e.summary),r=X==="overview"?kr(t,e,n):Pr(e,await B("analysis",{id:o}),n,xe)}else if(X==="saves")r=Ar(t,await B("saves",{id:o}));else if(X==="chronicle"){let[n,s]=await Promise.all([B("report",{id:o,period:Ie,at:Ve}),B("events",{id:o,before:Ge,kind:Ue,limit:40})]);if(a!==z)return;Br=s,He=n,r=Lr(t,n,s,Ue,Ie,Ve,Ge!==null)}a===z&&dt(r)}async function q(t=!0){if(!E||!L||ne)return;if(Oa){ft=ft||t;return}Oa=!0;let e=z,a=L,r=E;try{let o=await B("frame",{id:r.id,layer:a.layer,person:a.selection,cell:a.cell});if(e!==z||a!==L)return;let n=o.time.tick!==Z?.time.tick||o.speed!==Z?.speed;if(Z=o,r.summary=o.summary,r.speed=o.speed,r.hz=o.hz,po(o),(n||t)&&await a.update(o),e!==z)return;let s=performance.now();(t||ke===0||n&&s-ke>(X==="person"?350:850))&&(ke=s,await uo(r,o,e))}catch(o){e===z&&se(o)}finally{Oa=!1,ft&&(ft=!1,q())}}async function Se(){let t=++z;if(L?.destroy(),L=null,E=null,Z=null,Ia="",pt=[],Ga=-100,ke=0,Na="",ne)return;let[e,a]=location.hash.slice(1).split("/");if(pe&&(e!=="world"||!a||!location.hash.split("/")[2])){ie.innerHTML=`<div class="empty ended">${ce}<h2>Leselink fehlt</h2><p>Scanne den aktuellen QR-Code auf dem Computer.</p></div>`;return}ee=e==="compare"||e==="archive"||e==="world"?e:"home";let r=await B("catalog");if(z===t)if(_=r,Va=Date.now(),window.scrollTo(0,0),ee==="world"){if(E=_.worlds.find(o=>o.id===Number(a))||null,!E){location.hash="home";return}document.title=E.name+" · GENESIS",X="overview",ja=E.speed||1,ie.innerHTML=fo(E),L=new lt(C("world-map"),E,Tr,()=>{ke=0,q()}),await q()}else document.title="GENESIS · The Emergence Project",te.size||r.worlds.slice(0,3).forEach(o=>te.add(o.id)),yr(r,ee,xe,te),Na=Rr(r),ee==="compare"&&await Fe(r,xe,te)}var Rr=t=>JSON.stringify(t.worlds.map(e=>[e.id,e.name,e.archived]));async function zr(){if(ne||ee==="world"||!_||C("modal").open)return;let t=await B("catalog");if(!(ne||E||location.hash.startsWith("#world/"))){if(_=t,Rr(t)!==Na){await Se();return}wr(t),ee==="compare"&&await Fe(t,xe,te)}}async function Ua(t){te.add(t),location.hash="world/"+t}function mo(t){if(!He||!E)return;let e=Ie==="day"?24:E.config.days_per_year*24*(Ie==="year"?1:100);Ve=t<0?Math.max(1,He.from):He.to+e>=E.summary.tick?null:He.to+e}async function co(t){if(!_||ne)return;if(t.dataset.panel){We(t.dataset.panel);return}let e=t.dataset.act,a=t.dataset.value||"";if(e==="example"&&V){let s=t;s.disabled=!0,s.textContent="Erzeuge Welt …";try{let l=await B("create",{name:"Morgenrot",config:{seed:"42"}});await B("speed",{id:l.id,speed:1}),await Ua(l.id)}finally{s.disabled=!1,s.textContent="Sofort beobachten"}return}if(e==="create"){dr(_.defaults,Ua);return}if(e==="stop"){Ha("GENESIS beenden","Alle laufenden Welten werden gespeichert und pausiert. Danach kannst du den Tab schließen.","Speichern und beenden",async()=>{await B("stop"),ne=!0,ie.innerHTML=`<div class="empty ended">${ce}<h2>Alle Welten gespeichert</h2><p>Du kannst den Tab jetzt schließen. ${V?"Lade die Seite zum Fortsetzen neu.":"Starte GENESIS zum Fortsetzen erneut."}</p></div>`});return}let r=t.dataset.id?_.worlds.find(s=>s.id===Number(t.dataset.id)):E;if(!r)return;let o=r.id;if(e==="archive"){Ha("Welt archivieren",r.name+" wird gespeichert und pausiert. Du kannst sie im Archiv jederzeit reaktivieren.","Archivieren",async()=>{await B("archive",{id:o,archived:!0}),await Se()});return}if(e==="restore"){await B("archive",{id:o,archived:!1}),ee==="archive"?location.hash="home":await Se();return}if(e==="copy"||e==="branch"){pr(r,e==="copy"?null:Number(t.dataset.save),Number(t.dataset.tick)||0,Ua);return}if(e==="rename"||e==="save"){ur(r,e==="rename",async()=>{e==="rename"?await Se():(We("saves"),await q())});return}if(e==="speed"||e==="toggle"||e==="step"){if(e==="step")await B("step",{id:o});else{let s=e==="toggle"?r.speed?0:E?ja:1:Number(a);s&&(ja=s),await B("speed",{id:o,speed:s})}E?await q():await zr();return}if(!L||!Z)return;let n=L.camera;switch(e){case"panel":C("watch").classList.toggle("hidden-panel");break;case"in":case"out":n.zoom(e==="in"?1.5:1/1.5);break;case"fit":L.follow=!1,n.reset(),await q();break;case"overview":case"residents":We(e);break;case"more-people":Ce+=75,D("resident-list",Ee(Z.people,Oe,Ce));break;case"person":Tr(Number(t.dataset.person),null,!0);break;case"locate":L.follow=!1,L.center(Number(t.dataset.cell)),L.cell=Number(t.dataset.cell),L.draw(),Dr()||C("watch").classList.add("hidden-panel"),await q();break;case"follow":L.follow=!L.follow,L.follow&&Z.person&&L.center(Z.person.position),await q();break;case"period":Ie=a,Ve=null,z++,await q();break;case"prev-period":case"next-period":mo(e==="prev-period"?-1:1),z++,await q();break;case"prior":case"older":case"latest":Ge=e==="prior"?Number(t.dataset.seq)+1:e==="older"?Br.at(-1)?.seq??null:null,e==="prior"&&(Ue=""),z++,await q(),C("panel").scrollTop=0;break;case"csv":case"json":await rr(o,e);break}}ie.addEventListener("click",t=>{let e=t.target.closest("button");!e||e.hasAttribute("disabled")||co(e).catch(se)});ie.addEventListener("change",t=>{let e=t.target;if(e.id==="switch"){location.hash="world/"+e.value;return}if(e.id==="layer"&&(z++,L?.setLayer(e.value),q()),e.id==="kind"&&(Ue=e.value,Ge=null,z++,e.blur(),q()),e.id==="metric"&&(xe=e.value,e.blur(),ee==="world"?(z++,q()):Fe(_,xe,te).catch(se)),e.classList.contains("choose")){let a=Number(e.value);t.target.checked?te.add(a):te.delete(a),Fe(_,xe,te).catch(se)}});ie.addEventListener("input",t=>{let e=t.target;e.id==="person-search"&&Z&&(Oe=e.value,Ce=50,D("resident-list",Ee(Z.people,Oe,Ce)))});window.addEventListener("keydown",t=>{ee!=="world"||C("modal").open||["INPUT","SELECT","BUTTON","A"].includes(t.target.tagName)||(!pe&&t.key===" "&&(t.preventDefault(),me('[data-act="toggle"]').click()),t.key==="Escape"&&We("overview"))});window.addEventListener("hashchange",()=>{Se().catch(se)});setInterval(()=>{!_||ne||document.hidden||(ee==="world"?(Z?.speed||Date.now()-$r>1200)&&($r=Date.now(),q(!1)):Date.now()-Va>2e3&&(Va=Date.now(),zr().catch(se)))},165);document.addEventListener("visibilitychange",()=>{!document.hidden&&!ne&&q()});V&&(ie.innerHTML=`<div class="empty ended">${ce}<h2>Simulation wird geladen …</h2><p>Rust-Kern und lokale Welten werden geöffnet.</p><a class="report-link" href="./bericht/">Zum Forschungsbericht</a></div>`);Se().catch(t=>{se(t),ie.innerHTML=`<div class="empty ended">${ce}<h2>${V?"Browserkern nicht verfügbar":pe?"Leselink nicht verfügbar":"Lokaler Dienst nicht erreichbar"}</h2><p>${v(t instanceof Error?t.message:"Bitte erneut laden.")}</p>${V?'<a class="report-link" href="./bericht/">Zum Bericht</a>':""}</div>`});})();
