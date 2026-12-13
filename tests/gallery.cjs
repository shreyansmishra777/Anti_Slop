const { spawn } = require("node:child_process");
const path = require("node:path");
const assert = require("node:assert/strict");
const { pathToFileURL } = require("node:url");
const fs = require("node:fs");

const profile = fs.mkdtempSync(path.join(require("node:os").tmpdir(), "antislop-browser-"));
const downloads = path.join(profile, "downloads");
fs.mkdirSync(downloads, { recursive: true });
const browser = spawn(process.env.BROWSER_PATH || "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe", [
  "--headless=new", "--disable-crashpad-for-testing", "--disable-gpu", "--no-first-run", "--disable-background-networking",
  "--remote-debugging-port=0", "--user-data-dir=" + profile
], { stdio: "inherit", windowsHide: true });
let id = 0;
let socket;
const requests = new Map();
function send(method, params = {}, sessionId) {
  return new Promise((resolve, reject) => {
    requests.set(++id, { resolve, reject });
    socket.send(JSON.stringify({ id, method, params, sessionId }));
  });
}

async function connect() {
  const file = path.join(profile, "DevToolsActivePort");
  for (let tries = 0; tries < 60 && !fs.existsSync(file); tries++) {
    await new Promise(resolve => setTimeout(resolve, 100));
  }
  const [port, endpoint] = fs.readFileSync(file, "utf8").trim().split(/\r?\n/);
  socket = new WebSocket("ws://127.0.0.1:" + port + endpoint);
  await new Promise((resolve, reject) => {
    socket.addEventListener("open", resolve, { once: true });
    socket.addEventListener("error", reject, { once: true });
  });
  socket.addEventListener("message", event => {
    const message = JSON.parse(event.data);
    if (!requests.has(message.id)) return;
    const { resolve, reject } = requests.get(message.id);
    requests.delete(message.id);
    if (message.error) reject(message.error);
    else resolve(message.result);
  });
}
(async () => {
  await connect();
  const { targetId } = await send("Target.createTarget", { url: pathToFileURL(path.resolve(__dirname,"../index.html")).href });
  const { sessionId } = await send("Target.attachToTarget", { targetId, flatten: true });
  await send("Emulation.setDeviceMetricsOverride", {width: 1440, height: 900, deviceScaleFactor: 1, mobile: false}, sessionId);
  await send("Browser.setDownloadBehavior", { behavior: "allow", downloadPath: downloads });
  const evaluate = async expression => {
    const result = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true }, sessionId);
    if (result.exceptionDetails) throw new Error(JSON.stringify(result.exceptionDetails));
    return result.result.value;
  };

  const sleep = ms => new Promise(resolve=>setTimeout(resolve,ms));
  async function ready() {
    for (let tries=0; tries<150; tries++) {
      if (await evaluate("typeof busy!=='undefined' && !busy")) return;
      await sleep(100);
    }
    throw Error("UI timed out");
  }
  const screenshots = path.resolve(__dirname,"../screenshots");
  fs.mkdirSync(screenshots,{recursive:true});
  async function capture(name) {
    await sleep(220);
    const shot = await send("Page.captureScreenshot",{format:"png"},sessionId);
    fs.writeFileSync(path.join(screenshots,name+".png"),Buffer.from(shot.data,"base64"));
  }
  await ready();
  const cases = require("./contexts.cjs");
  const fixtures=require("./fixtures.cjs");
  const call=(fn,...args)=>evaluate("("+fn.toString()+")(..."+JSON.stringify(args)+")");
  const results=[];
  const out=path.resolve(__dirname,"../qa/v3");
  fs.mkdirSync(out,{recursive:true});
  for(const [name,source] of Object.entries({...cases,Product:fixtures.shop,Quiet:fixtures.clean})) {
    const row=await call(async (source)=>{
      const a=await Engine.analyze(source),b=await Engine.redesign(a,"full");
      const again=await Engine.redesign(await Engine.analyze(b.source),"full");
      return {category:a.context.category,confidence:a.context.confidence,style:b.direction || "Unchanged",before:a.total,after:b.total,
        artwork:b.context.guards.map(g=>g.artwork.length),open:b.issues.map(i=>i.id),added:Quality.compare(a,b).added.map(i=>i.id),html:b.source,repeat:again.source===b.source,unchanged:b.source===a.source,
        safe:Engine.regression(a,b)==="",fit:b.context.guards.every(g=>g.overflowCount<=3)};
    },source);
    const html=row.html;delete row.html;
    console.log(name,JSON.stringify(row));
    results.push({name,...row});
    for(const [phase,doc] of [["before",source],["after",html]]) {
      const filename=path.join(downloads,name+"-"+phase+".html");
      fs.writeFileSync(filename,doc);
      const target=await send("Target.createTarget",{url:pathToFileURL(filename).href});
      const tab=await send("Target.attachToTarget",{targetId:target.targetId,flatten:true});
      for(const [label,w,h] of [["desktop",1280,860],["mobile",390,844]]) {
        await send("Emulation.setDeviceMetricsOverride",{width:w,height:h,deviceScaleFactor:1,mobile:label==="mobile"},tab.sessionId);
        await sleep(115);
        const metrics=await send("Page.getLayoutMetrics",{},tab.sessionId);
        const shot=await send("Page.captureScreenshot",{format:"png",captureBeyondViewport:true,clip:{x:0,y:0,width:w,height:Math.max(h,Math.ceil(metrics.cssContentSize.height)),scale:1}},tab.sessionId);
        fs.writeFileSync(path.join(out,[name,label,phase].join("-")+".png"),Buffer.from(shot.data,"base64"));
        if(phase==="after") assert(metrics.cssContentSize.width<=w+2,name+" overflows "+label);
      }
      await send("Target.closeTarget",{targetId:target.targetId});
    }
  }
  fs.writeFileSync(path.join(out,"results.json"),JSON.stringify(results,null,2));
  const pages=results.concat([{name:"Chainyard",style:"Corporate",before:"",after:""}]);
  for(const device of ["desktop","mobile"]) {
    const width=device==="desktop"?520:216;
    const style='<style>body{margin:20px;background:#ebeeed;color:#252928;font:15px system-ui}main{display:grid;grid-template-columns:repeat(2,1fr);gap:20px}img{width:'+width+'px;display:block}figure{margin:0;display:flex;gap:6px}h3{margin:4px auto 12px}</style>';
    const report=path.join(out,device+"-gallery.html");
    const sections=pages.map(r=>'<section><h3>'+r.name+' / '+r.style+'</h3><figure>'+["before","after"].map(phase=>'<a href="'+(r.name==="Chainyard"?"":r.name+"-")+device+"-"+phase+'.png"><img alt="'+r.name+" "+phase+'" src="'+(r.name==="Chainyard"?"":r.name+"-")+device+"-"+phase+'.png"></a>').join("")+'</figure></section>');
    fs.writeFileSync(report,'<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width"><title>AntiSlop 3.0 — '+device+' evidence</title>'+style+'<style>main{grid-template-columns:repeat(auto-fit,minmax(min(100%,'+(width*2+6)+'px),1fr))}figure a{min-width:0}img{max-width:100%}</style><h1>Original and redesigned · '+device+'</h1><p>Select an image to inspect at full size.</p><main>'+sections.join("")+'</main>');
    const target=await send("Target.createTarget",{url:pathToFileURL(report).href});
    const tab=await send("Target.attachToTarget",{targetId:target.targetId,flatten:true});
    await send("Emulation.setDeviceMetricsOverride",{width:width*2+72,height:880,deviceScaleFactor:1,mobile:false},tab.sessionId);
    await sleep(250);
    const boxes=await send("Runtime.evaluate",{expression:"[...document.querySelectorAll('section')].map(el=>{let r=el.getBoundingClientRect();return {x:r.left,y:r.top,width:r.width,height:r.height,scale:1}})",returnByValue:true},tab.sessionId);
    for(let i=0;i<pages.length;i+=3){
      const box=boxes.result.value[i],end=boxes.result.value[i+2];
      const shot=await send("Page.captureScreenshot",{format:"png",captureBeyondViewport:true,clip:{...box,height:end.y+end.height-box.y}},tab.sessionId);
      fs.writeFileSync(path.join(downloads,device+i+".png"),Buffer.from(shot.data,"base64"));
      fs.copyFileSync(path.join(downloads,device+i+".png"),path.join(out,device+i+".png"));
    }
    await send("Target.closeTarget",{targetId:target.targetId});
  }
  for(const r of results){
    if(r.name==="Product")assert.deepEqual(r.artwork,[1,1,1],"Product swatch must remain visible on all three screens");
    if(cases[r.name])assert.equal(r.category,r.name);
    assert(r.safe && r.repeat && !r.added.length && r.fit,r.name+" failed stability checks");
    assert(r.name==="Quiet"?r.unchanged:r.after>r.before,r.name);
  }
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
}).finally(async ()=>{
  if (socket?.readyState===1) await send("Browser.close");
  else browser.kill();
});
setTimeout(()=>{if (browser.exitCode===null) browser.kill();},150000).unref();
