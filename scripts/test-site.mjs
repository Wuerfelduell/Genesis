import {chromium,webkit,expect} from "@playwright/test";
import {createServer} from "node:http";
import {readFile,mkdir} from "node:fs/promises";
import {extname} from "node:path";
import {once} from "node:events";
import assert from "node:assert/strict";

const output="artifacts/site-check";
await mkdir(output,{recursive:true});
const server=createServer(async(req,res)=>{
 const url=new URL(req.url,"http://127.0.0.1");
 let file=url.pathname.replace(/^\/Genesis\//,"");
 if(!file||file.endsWith("/"))file+="index.html";
 if(!/^[a-zA-Z0-9._/-]+$/.test(file)||file.includes("..")||file.startsWith("/")){res.writeHead(400);res.end();return}
 try{
 const bytes=await readFile("artifacts/site/"+file);
 res.writeHead(200,{"Content-Type":{".js":"text/javascript",".wasm":"application/wasm",".css":"text/css",".html":"text/html; charset=utf-8"}[extname(file)]||"application/octet-stream"});
 res.end(bytes)
 }catch{res.writeHead(404);res.end()}
});
server.listen(0,"127.0.0.1");
await once(server,"listening");
const base=process.argv[2]||"http://127.0.0.1:"+server.address().port+"/Genesis/";
const browser=process.env.GENESIS_BROWSER==="webkit"?await webkit.launch():await chromium.launch({channel:process.env.GENESIS_BROWSER||"chrome"});
const mobile={viewport:{width:390,height:844},isMobile:true,hasTouch:true};
const errors=[];
try {
 const context=await browser.newContext(mobile);
 const p=await context.newPage();
 p.setDefaultTimeout(9000);
 p.on("pageerror",e=>errors.push(String(e)));
 p.on("console",m=>{if(m.type()==="error")console.error(m.text())});
 p.on("request",r=>{if(!r.url().startsWith(base)&&!r.url().startsWith("data:"))errors.push(r.url())});
 const btn=a=>p.locator('[data-act="'+a+'"]').first();
 const snap=async(name)=>{
    await p.waitForTimeout(330);
    await p.screenshot({path:output+"/"+name+".png",fullPage:true});
    assert(await p.evaluate(()=>document.documentElement.scrollWidth)<=p.viewportSize().width);
    console.log("OK",name)
 };
 const response=await p.goto(base);
 assert.equal(response.status(),200);
 await p.waitForSelector(".preview.ready");
 await snap("start");
 await btn("example").tap();
 await expect(p.locator("#population")).toHaveText("100",{timeout:12000});
 await snap("world");
 await p.waitForFunction(()=>!document.querySelector("#clock").textContent.includes(" 0 h"));
 await btn("toggle").tap();
 await expect(btn("toggle")).toHaveAttribute("title","Starten");
 await btn("step").tap();
 await p.waitForTimeout(700);
 const time=await p.locator("#clock").innerText();
 await p.locator(".map-footer [data-act=residents]").tap();
 await p.locator(".resident").first().tap();
 await expect(p.locator(".person-head")).toBeVisible();
 await snap("person");
 await btn("biography").tap();
 await expect(btn("without-person")).toContainText("Person #");
 await btn("without-person").tap();
 await btn("oldest").tap();
 await expect(btn("oldest")).toHaveClass(/primary/);
 await p.fill("#jump-hour","1");await btn("jump-hour").tap();
 await expect(p.locator("#only-period")).toBeChecked();
 await p.locator(".utilities [data-act=save]").tap();
 await p.fill('dialog input[name="name"]',"Probe");
 await p.locator("dialog button[type=submit]").tap();
 await expect(p.locator(".saveitem").first()).toContainText("Probe");
 await p.reload();
 await expect.poll(async()=>await p.locator("#clock").innerText()).toBe(time);
 await p.locator(".utilities [data-act=panel]").tap();
 await p.locator("[data-panel=saves]").tap();
 await p.locator(".saveitem").filter({hasText:"Probe"}).locator("[data-act=branch]").tap();
 await p.fill("#world-name","Zweig");
 await p.uncheck('[name="communication"]');
 await p.locator("dialog button[type=submit]").tap();
 await expect(p.locator("#switch")).toHaveValue("2",{timeout:11000});
 await p.setViewportSize({width:1366,height:850});
 await p.locator('[data-act=speed][data-value="20"]').click();
 await p.selectOption("#switch","1");await expect(p.locator("#switch")).toHaveValue("1");
 await expect(btn("toggle")).toHaveAttribute("title","Starten");
 await p.locator('[data-act=speed][data-value="5"]').click();
 await p.locator(".world-nav a").first().click();
 await expect(p.locator(".status.running")).toHaveCount(2,{timeout:10000});
 await p.waitForTimeout(1200);await snap("cards");
 await p.locator('[href="#compare"]').click();
 await expect(p.locator("tbody")).toContainText("Kommunikation");
 await snap("compare");
 await p.goto(base+"#world/2");await expect(p.locator("#switch")).toHaveValue("2");
 await expect(btn("toggle")).toHaveAttribute("title","Pausieren");await btn("toggle").click();
 await expect(btn("toggle")).toHaveAttribute("title","Starten");
 await p.locator("[data-panel=chronicle]").click();
 await expect(p.locator(".report")).toContainText("Tagesbericht");
 await p.selectOption("#kind","Eingriff");
 await expect(p.locator(".event").first()).toContainText("Modellparameter");
 await snap("chronicle");
 await p.locator("[data-panel=research]").click();
 const download=p.waitForEvent("download");
 await btn("json").click();
 const data=JSON.parse(await readFile(await (await download).path(),"utf8"));
 assert.equal(data.config.communication,false);
 assert(data.summary.tick>10);
 await p.locator(".world-nav a").first().click();
 await p.locator('[data-world="1"] [data-act=toggle]').click();
 await expect(p.locator(".status.running")).toHaveCount(0);
 await p.locator('[data-world="2"] [data-act=archive]').click();
 await p.locator("dialog button[type=submit]").click();
 await expect(p.locator("[data-world]")).toHaveCount(1);
 await p.reload();await p.locator('a[href="#archive"]').click();
 await expect(p.locator(".card-title")).toHaveCount(1);
 await expect(p.locator(".card-title")).toContainText("Zweig");
 await btn("restore").click();await expect(p.locator("[data-world]")).toHaveCount(2);
 if(await p.evaluate(()=>"serviceWorker" in navigator)){
   await expect(p.locator(".offline-label")).toBeVisible({timeout:30000});
   await context.setOffline(true);
   await p.reload();
   await expect(p.locator("[data-world]")).toHaveCount(2);
   await p.goto(base+"#world/2");await expect(p.locator("#switch")).toHaveValue("2");
   const clock=await p.locator("#clock").innerText();
   await btn("step").click();
   await expect.poll(()=>p.locator("#clock").innerText()).not.toBe(clock);
   await p.locator(".world-nav a").first().click();
   await btn("stop").click();await p.click("dialog button[type=submit]");
   await expect(p.locator(".ended")).toContainText("Alle Welten gespeichert");
   await p.goto(base+"bericht/");await expect(p.locator("h1")).toContainText("Fünf Menschen");
   console.log("OK Offline-Neustart, Simulation, Speichern, Beenden und Bericht");
 }
 assert.deepEqual(errors,[]);
 console.log("OK",base,"WebAssembly, IndexedDB, Pause, Schritt, Reload, Abzweig, Parallelität, Vergleich, Forschung und Archiv");
} catch(e){
 const p=browser.contexts()[0]?.pages()[0];
 if(p){console.error((await p.locator("body").innerText()).slice(0,600),errors);await p.screenshot({path:output+"/error.png"})}
 throw e
} finally{
 await browser.close();server.close()
}
