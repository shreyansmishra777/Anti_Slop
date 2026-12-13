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
  const fixtures=require("./fixtures.cjs");
  const cases = require("./contexts.cjs");
  const call=(fn,...args)=>evaluate("("+fn.toString()+")(..."+JSON.stringify(args)+")");
  const click=async selector=>{
    await call(sel=>{
      const el=document.querySelector(sel);
      if(!el||el.disabled||!el.getClientRects().length) throw Error("Inactive "+sel);
      el.click();
    },selector);await ready();await sleep(80);
  };
  async function select(selector,value) {
    await call((s,v)=>{const el=document.querySelector(s);el.value=v;el.dispatchEvent(new Event("change"))},selector,value);
    await ready();
  }
  async function load(source){
    if(!await evaluate("!ui.portal.hidden"))await click("#import");
    await call(input=>{ui.code.value=input;ui.code.dispatchEvent(new Event("input"))},source);
    await click("#analyze");
    assert(await evaluate("!ui.inputDialog.open && ui.portal.hidden"),"Failed to load");
  }
  const check=async(expr,message)=>{assert(await evaluate(expr),message);console.log("PASS",message)};
  await load(cases.Software);
  await click("#candidates");
  await check('alternatives.length===3 && ui.infoDialog.open && new Set(alternatives.map(r=>r.source)).size===3',"three distinct candidates");
  await capture("directions");
  const choice=await evaluate("alternatives[1].direction");
  await click("#infoBody .comparison button:nth-last-child(2)");
  await check('draft.direction==='+JSON.stringify(choice),'preview alternative');
  await select("#direction","Editorial");
  await check('draft.direction==="Editorial" && draft.source.includes("data-as-list=\\"index\\"")',"manual system");
  await click("#views [data-view=wipe]");
  await evaluate("ui.divider.value=72;ui.divider.dispatchEvent(new Event('input'))");
  await check("getComputedStyle(ui.improved).clipPath.includes('72%')","wipe comparison");
  await capture("slider");
  await click("#views [data-view=both]");
  await evaluate("ui.divider.value=65;ui.divider.dispatchEvent(new Event('input'))");
  await check("ui.original.clientWidth>ui.improved.clientWidth","resize");
  await click("#sizeMenu");
  await evaluate("ui.infoBody.querySelector('input').value=850;ui.infoBody.querySelector('select').value=1.25");
  await click("#infoBody .primary");
  await check("ui.original.querySelector('iframe').contentWindow.innerWidth===850 && ui.improved.firstChild.style.transform.includes('1.25')","custom width and zoom");
  await click("#sizeMenu");
  await evaluate("ui.infoBody.querySelector('input').value=1024;ui.infoBody.querySelector('select').value=0");
  await click("#infoBody .primary");
  await click("#expand");
  await check("ui.workspace.classList.contains('expanded') && !ui.panel.getClientRects().length","expanded preview");
  await click("#expand");
  await click("#findings details:first-child summary");
  await click("#findings details[open] .locate");
  await check("ui.original.firstChild.contentDocument.getAnimations().some(a=>a.effect.getKeyframes().some(f=>f.outlineColor || f.outline))","evidence highlight");
  await click("#findings details[open] .buttonlist button");
  await check("stack.length===2&&draft&&current.source!==draft.source","individual approval");
  await click("#findings details:has(.buttonlist) summary");
  await click("#findings details[open] .buttonlist button:last-child");
  await check("excluded.length===1&&result().issues.some(i=>i.id===excluded[0])","reject rule and remeasure");
  await click("[data-tab=history]");
  await click("#history button");
  await check("ui.infoBody.querySelector('iframe').contentDocument.body.innerText.includes('Workshop software')","visual history");
  await click("#infoDialog .close");
  await click("#undo");
  await click("#undo");
  await check("current===original && !draft","undo approval and remainder");
  await load('<html lang=en><title>Winter</title><meta name=viewport content="width=device-width"><main><section><h1>Transform the way you work</h1><p>Trusted by 5,000 clients.</p><a href="#next">Explore</a></section><h2 id="next">Service hours</h2></main></html>');
  await check('result().issues.some(r=>r.id==="headline")&&result().issues.some(r=>r.id==="stats")',"no invented headline or unsupported claim removal");
  await click("#brief");
  await evaluate(`[...ui.infoBody.querySelectorAll("input")].forEach((el,i)=>el.value=["Book private lessons in Jaipur","Students","Editorial","Service",2][i])`);
  await click("#infoBody .primary");
  await check('draft && draft.direction==="Editorial" && draft.steps.length<=2 && ui.improved.firstChild.contentDocument.querySelector("h1").textContent==="Book private lessons in Jaipur"',"brief and pass limit");
  await click("#generate");
  await click("#infoBody button:nth-of-type(2)");
  await check("ui.infoBody.querySelector('textarea').value.includes('5,000') && ui.infoBody.querySelector('textarea').value.includes('Jaipur')","semantic prompt");
  await click("#infoDialog .close");
  await click("#findings details:first-child summary");
  await click("#findings details[open] .detail > button:nth-of-type(2)");
  await evaluate('ui.infoBody.querySelector("textarea").value="Lessons are held in Jaipur."');
  await click("#infoBody .primary");
  await check("draft.source.includes('Lessons are held in Jaipur.')&&!draft.issues.some(i=>i.id==='stats')","manual verified copy edit");
  const probes=await call(async source=>{
  const a=await Engine.analyze(source);
  const one=await Engine.redesign(a,"full",null,{limit:1});
  const three=await Engine.redesign(a,"full",null,{limit:3});
  const repeat=await Engine.redesign(await Engine.analyze(three.source),"full");
  const bad=await Engine.analyze(source.replace("<button","<button hidden"));
  return {a:a.total,one:one.steps,three:three.steps,after:three.total,same:repeat.source===three.source,reason:Engine.regression(a,bad),ids:three.issues.map(i=>i.id)};
},'<!DOCTYPE html><html lang="en"><title>Tides</title><meta name=viewport content="width=device-width"><style>body{margin:0;font:16px/1.55 Arial}.hero{background:linear-gradient(45deg,purple,violet);text-align:center}.hero h1{font:22px Arial}.hero span{color:white!important}button{box-shadow:0 0 25px purple}</style><main><section class="hero"><h1>Reimagine the future</h1><p>Book boat tickets in Kochi. <span>Bring your receipt.</span></p><button>Book now</button></section></main></html>');
console.log(JSON.stringify(probes));assert.equal(probes.one.length,1);assert(probes.three.length>1 && probes.three.length<=3);assert(probes.three[0].added.includes("contrast"));assert(!probes.ids.includes("contrast"));assert(probes.same && probes.reason && probes.after>probes.a);
  const audit=await call(async (cases,fixtures)=>{
    const page='<html lang=en><meta name=viewport content="width=device-width"><title>Ceramics workshop</title><style>:root{--brand:#9c3415}body{margin:0}main>h1{font-size:32px}h1{background:linear-gradient(45deg,purple,pink);background-clip:text;color:transparent}a{color:#653588}.hero{color:purple}</style><nav>Clay club</nav><main><h1>Unlock your potential</h1><p>Book pottery classes in Puri. Bring an apron.</p><a href="#fee">See fee</a><section id="fee"><h2>Fees</h2><p>Each class costs ₹490.</p></section></main></html>';
    const a=await Engine.analyze(page),b=await Engine.redesign(a,"full");
    const styles=[];
    for (const style in Profile.directions) {
      const r=await Engine.redesign(await Engine.analyze(cases.Software),"full",null,{style});
      const host=document.createElement("div");document.body.append(host);
      const frame=await View.mount(host,r.preview,1024,"Direction");
      const doc=frame.contentDocument, get=el=>frame.contentWindow.getComputedStyle(el);
      const h=get(doc.querySelector("h1"));
      styles.push([h.fontFamily,h.fontSize,get(doc.querySelector("section")).gridTemplateColumns,get(doc.querySelector(".items")).display].join("/"));
      host.remove();
    }
    const meter=await Engine.analyze(cases.Dashboard);
    const meterAfter=await Engine.redesign(meter,"full");
    const status=View.parse(meterAfter.source).querySelector(".status").style.color;
    const oversize=await Engine.analyze(page.replace("Unlock your potential","Unlock your ₹500 credit"));
    const noLoss=await Engine.redesign(oversize,"full");
    const typography=await Engine.analyze(fixtures.clean.replace("Georgia,serif","Inter,Arial,sans-serif"));
    const good=await Engine.analyze(fixtures.excellent);
    const repeated=await Engine.analyze(page.replace("</main>",'<h2>Fees</h2>'.repeat(20)+"</main>"));
    const repeatedGroup=repeated.issues.find(r=>r.id==="repeated");
    return {direct:b.source.includes("data-as-part") && b.source.includes("₹490") && b.source.includes("Book pottery classes in Puri"),
      designs:new Set(styles).size,brand:b.source.includes("rgb(156, 52, 21)")||b.source.includes("rgb(156,52,21)"),
      data:status==="rgb(9, 102, 53)",headline:noLoss.source.includes("₹500 credit"),inter:!typography.issues.some(r=>r.id==="fonts"),
      preserved:(await Engine.redesign(good,"full")).source===good.source,
      cap:repeatedGroup.evidence.length>=19 && repeatedGroup.penalty<=repeatedGroup.weight && repeated.total>0};
  },cases,{clean:fixtures.clean,excellent:fixtures.guides[2]});
  console.log(audit);
  assert.equal(audit.designs,6);
  assert(Object.values(audit).every(Boolean));
})().catch(error => {
  console.error(error);
  process.exitCode = 1;
}).finally(async ()=>{
  if (socket?.readyState===1) await send("Browser.close");
  else browser.kill();
});
setTimeout(()=>{if (browser.exitCode===null) browser.kill();},150000).unref();
