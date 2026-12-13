let chooser;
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
    if (message.method==="Page.fileChooserOpened") chooser = message.params.backendNodeId;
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

  const crypto = require("node:crypto");
  const hash = bytes=>crypto.createHash("sha256").update(bytes).digest("hex");
  const runDir = path.join(__dirname,process.argv[2] || "retest");
  fs.mkdirSync(runDir,{recursive:true});
  const save = (name,bytes)=>fs.writeFileSync(path.join(runDir,name),bytes);
  const files=["chainyard.html","paint.css"].map(name=>path.join(__dirname,name));
  const hashes=files.map(file=>hash(fs.readFileSync(file)));
  assert.deepEqual(hashes,["e16435e22391d02c7e7f25bb08d3ca31a1f4b7ce506185038c08ee2401b3d47d","507bc2ef05d4bf3e5bd596f8536b074941ad1d781bec79851c2ad2a3fdf268c7"]);
  const log={hashes, browser:(await send("Browser.getVersion")).product, tests:{},views:{}};
  function record(label,value) {
    log.tests[label]=value;
    save("observations.json",JSON.stringify(log,null,2));
    console.log(label,value);
  }
  async function until(check) {
    for (let i=0;i<120;i++) {
      if (await check()) return;
      await sleep(75);
    }
    throw Error("Timed out on "+check.toString());
  }
  const read=(fn,arg)=>evaluate("("+fn.toString()+")("+JSON.stringify(arg)+")");
  const waitUI=async()=> {
    await sleep(140);
    await until(()=>evaluate('!document.querySelector("main").inert && document.querySelector("#scoreA").innerText!=="–"'));
  };
  const app=(method,params={})=>send(method,params,sessionId);
  async function click(selector) {
    const position=await read(sel=>{
      const el=document.querySelector(sel);
      if (!el || el.disabled || !el.getClientRects().length) throw Error("Unavailable control "+sel);
      el.scrollIntoView({block:"center"});
      const r=el.getBoundingClientRect();
      return {x:r.left+r.width/2,y:r.top+r.height/2};
    },selector);
    for (const type of ["mouseMoved","mousePressed","mouseReleased"]) {
      await app("Input.dispatchMouseEvent",{type,...position,button:"left",clickCount:1});
    }
    await sleep(50);
  }
  const key=async (key,code,modifiers=0)=>{
    for(const type of ["keyDown","keyUp"]) await app("Input.dispatchKeyEvent",{type,key,windowsVirtualKeyCode:code,modifiers});
  };
  async function upload(paths) {
    if (!await evaluate('document.querySelector("#upload").getClientRects().length')) await click("#import");
    chooser=null;
    await click("#upload");
    await until(()=>chooser);
    await app("DOM.setFileInputFiles",{files:paths,backendNodeId:chooser});
    await until(()=>evaluate("document.querySelector('#code').value.length>0"));
    await click("#analyze");
    await waitUI();
    assert(await evaluate("!document.querySelector('#inputDialog').open"));
  }
  const summary=()=>evaluate('["filename","mode","scoreA","scoreB","summary","draft"].map(id=>{const e=document.getElementById(id);return e.value||e.innerText})');
  const viewport=async(w,h,id=sessionId)=>{
    await send("Emulation.setDeviceMetricsOverride",{width:w,height:h,deviceScaleFactor:1,mobile:false},id);
    await sleep(140);
  };
  const shot=async (id,clip)=>Buffer.from((await send("Page.captureScreenshot",{format:"png",clip,captureBeyondViewport:true},id)).data,"base64");
  const tab=async(url)=>{
    const target=await send("Target.createTarget",{url});
    const {sessionId:id}=await send("Target.attachToTarget",{targetId:target.targetId,flatten:true});
    await sleep(120);
    return id;
  };
  async function inspect(id,fn,arg) {
    const response=await send("Runtime.evaluate",{expression:"("+fn.toString()+")("+JSON.stringify(arg)+")",returnByValue:true,awaitPromise:true},id);
    if (response.exceptionDetails) throw Error(JSON.stringify(response.exceptionDetails));
    return response.result.value;
  }
  function measurements(selector) {
    const win=selector?document.querySelector(selector).contentWindow:window;
    const d=win.document;
    const selectors=["nav","nav a","#pitch",".pearl",".flag","h1","#pitch p",".choices",".jump",".numbers","#work small","article",".symbol","article p","#prices h2","blockquote","form","button"];
    const rows={};
    const properties=["display","visibility","opacity","color","backgroundColor","backgroundImage","webkitTextFillColor","fontFamily","fontSize","textAlign","boxShadow","filter","borderRadius","padding","gap","animationName","transform","borderBottomWidth"];
    for(const key of selectors) {
      rows[key]=[...d.querySelectorAll(key)].map(el=>{
        const s=win.getComputedStyle(el);
        const rect=el.getBoundingClientRect();
        return {text:el.innerText,box:[rect.x,rect.y,rect.width,rect.height],...Object.fromEntries(properties.map(p=>[p,s[p]]))};
      });
    }
    rows.pseudo=win.getComputedStyle(d.querySelector("#pitch"),"::after").backgroundImage;
    rows.motion=d.getAnimations().map(anim=>anim.animationName);
    rows.offGrid=[];
    for(const el of d.body.querySelectorAll("*")) {
      const style=win.getComputedStyle(el);
      for(const prop of ["paddingTop","paddingRight","paddingBottom","paddingLeft","rowGap","columnGap","marginTop","marginBottom"]) {
        const value=parseFloat(style[prop]);
        if(value>0 && value%4!==0) rows.offGrid.push([el.tagName+"."+el.className,prop,value]);
      }
    }
    rows.overflow=d.documentElement.scrollWidth-win.innerWidth;
    rows.hidden=[...d.body.querySelectorAll("*")].filter(el=>!el.getClientRects().length || win.getComputedStyle(el).visibility==="hidden" || +win.getComputedStyle(el).opacity===0).map(el=>el.outerHTML.slice(0,120));
    return rows;
  }
  await app("Page.enable");
  await app("Page.setInterceptFileChooserDialog",{enabled:true});
  await until(()=>evaluate('document.readyState==="complete" && !!document.querySelector("#upload").getClientRects().length'));
  await upload(files);
  record("file-picker full redesign",await summary());
  log.findings=await evaluate('[...document.querySelectorAll("#findings details")].map(el=>[el.querySelector(".name").textContent,el.querySelector("small").textContent,el.querySelector(".detail p").textContent,...[...el.querySelectorAll("code")].map(item=>item.textContent)])');
  console.log(log.findings.map(r=>r[0]+":"+r[1]).join(", "));
  save("workspace.png",await shot(sessionId));
  for (const [width,device] of [[1024,"desktop"],[390,"mobile"]]) {
    await click('[data-width="'+width+'"]');
    for (const [state,host] of [["before","original"],["after","improved"]]) {
      await click('[data-view="'+state+'"]');
      const selector="#"+host+" iframe";
      await viewport(1500,980);
      const height=await read(sel=>{
        const f=document.querySelector(sel);
        return f.contentDocument.documentElement.scrollHeight+innerHeight-f.contentWindow.innerHeight+2;
      },selector);
      await viewport(1500,height);
      const clip=await read(sel=>{
        const r=document.querySelector(sel).getBoundingClientRect();
        return {x:r.left,y:r.top,width:r.width,height:r.height,scale:1};
      },selector);
      assert.equal(clip.width,width);
      const rows=await read(measurements,selector);
      await sleep(240);
      rows.secondTransform=await read(sel=>document.querySelector(sel).contentWindow.getComputedStyle(document.querySelector(sel).contentDocument.querySelector(".jump")).transform,selector);
      log.views[device+"-"+state]={clip,rows};
      const bytes=await shot(sessionId,clip);
      save(device+"-"+state+".png",bytes);
    }
  }
  await viewport(1440,900);
  await click('[data-width="1024"]');
  await click('[data-view="both"]');
  await click("#export");
  const download=async (sel,name)=>{
    await click(sel);
    const filename=path.join(downloads,name);
    await until(()=>fs.existsSync(filename));
    const data=fs.readFileSync(filename);
    return data;
  };
  for (const [i,name] of ["chainyard.html","paint.css"].entries()) {
    const data=await download("#infoBody .buttonlist button:nth-child("+(3+i)+")",name);
    record(name+" original byte equality",hash(data)===hashes[i]);
  }
  const css=await download("#infoBody .buttonlist button:nth-child(2)","embedded.css");
  const html=await download("#infoBody .primary","antislop-improved.html");
  await waitUI();
  save("download.html",html);
  save("embedded.css",css);
  record("approval",await summary());
  const exported=await tab(pathToFileURL(path.join(runDir,"download.html")).href);
  const styles=await inspect(exported,()=>[...document.querySelectorAll("style")].map(el=>el.textContent).join("\n"));
  record("CSS matches style blocks",styles===css.toString());
  const diffTab=await tab("about:blank");
  async function compare([a,b]) {
    const load=async data=>{
      const image=new Image();
      image.src="data:image/png;base64,"+data;
      await image.decode();
      const canvas=document.createElement("canvas");
      canvas.width=image.width;canvas.height=image.height;
      const context=canvas.getContext("2d");
      context.drawImage(image,0,0);
      return context.getImageData(0,0,image.width,image.height);
    };
    const A=await load(a),B=await load(b);
    if(A.width!==B.width || A.height!==B.height) throw Error("different dimensions");
    let differences=0, corners=0;
    for(let i=0;i<A.data.length;i+=4) {
      if(A.data[i]===B.data[i] && A.data[i+1]===B.data[i+1] && A.data[i+2]===B.data[i+2] && A.data[i+3]===B.data[i+3]) continue;
      differences++;
      const x=i/4%A.width,y=Math.floor(i/4/A.width);
      if ((x<6||x>=A.width-6)&&(y<6||y>=A.height-6)) corners++;
    }
    return {pixels:A.width*A.height,differences,corners};
  }
  for(const device of ["desktop","mobile"]) {
    const {clip,rows}=log.views[device+"-after"];
    await send("Page.bringToFront",{},exported);
    await viewport(clip.width,clip.height,exported);
    const exportedRows=await inspect(exported,measurements,null);
    const previewRows={...rows};
    delete previewRows.secondTransform;
    const mismatch=Object.keys(previewRows).filter(k=>JSON.stringify(previewRows[k])!==JSON.stringify(exportedRows[k]));
    record(device+" changed selectors",mismatch);
    const bytes=await shot(exported);
    save(device+"-export.png",bytes);
    await send("Page.bringToFront",{},diffTab);
    record(device+" pixel comparison",await inspect(diffTab,compare,[fs.readFileSync(path.join(runDir,device+"-after.png")).toString("base64"),bytes.toString("base64")]));
  }
  record("targets and form",await inspect(exported,()=>({
    links:[...document.links].map(el=>[el.hash,!!document.getElementById(el.hash.slice(1))]),
    required:!document.querySelector("form").checkValidity(),
    method:document.querySelector("form").method
  })));
  // Re-link the exported style blocks in a separate replay copy of the downloaded HTML.
  // Keep the original fixture, the preview and both downloaded files intact.
  const linked=await inspect(exported,()=>{
    const page=document.documentElement.cloneNode(true);
    const link=document.createElement("link");
    link.href="embedded.css";
    link.rel="stylesheet";
    page.querySelector("style").replaceWith(link);
    page.querySelectorAll("style").forEach(el=>el.remove());
    return "<!doctype html>\n"+page.outerHTML;
  });
  save("css-replay.html",linked);
  const replay=await tab(pathToFileURL(path.join(runDir,"css-replay.html")).href);
  for (const device of ["desktop","mobile"]) {
    await send("Page.bringToFront",{},replay);
    const {clip}=log.views[device+"-after"];
    await viewport(clip.width,clip.height,replay);
    const bytes=await shot(replay);
    await send("Page.bringToFront",{},diffTab);
    record(device+" CSS replay",await inspect(diffTab,compare,[fs.readFileSync(path.join(runDir,device+"-after.png")).toString("base64"),bytes.toString("base64")]));
  }
  await send("Page.bringToFront",{},exported);
  await inspect(exported,()=>document.querySelector("nav a").click());
  await sleep(200);
  record("live exported link",await inspect(exported,()=>location.hash));
  await inspect(exported,()=>{document.querySelector("#bike").value="Road bike";document.querySelector("button").click();});
  await sleep(300);
  record("live exported GET",await inspect(exported,()=>location.search+location.hash));
  await app("Page.bringToFront");
  await click("#limits");
  record("preview limits",await evaluate("document.querySelector('#infoBody').innerText.includes('scripts')"));
  await click("#infoDialog [data-close]");
  await click('[data-tab="history"]');
  record("history",await evaluate("document.querySelector('#history').innerText"));
  await click('[data-tab="scores"]');
  await click("#scores details summary");
  record("breakdown",await evaluate("document.querySelector('#scores').innerText"));
  await click('[data-tab="findings"]');
  await click('#findings details summary');
  await click('#findings details[open] button');
  await click('#infoBody textarea');
  await key("End",35,2);
  await app("Input.insertText",{text:"\n "});
  await click('#infoBody .primary');
  await waitUI();
  record("manual no-op rescan",await summary());
  if(await evaluate("!document.querySelector('#approve').disabled")) {
    await click("#undo");await waitUI();
  }
  await click("#undo");
  await waitUI();
  record("undo to input",await summary());
  const glowSelector=await evaluate('[...document.querySelectorAll("#findings details")].findIndex(d=>d.querySelector(".name").textContent.includes("Glowing"))+1');
  await click("#findings details:nth-child("+glowSelector+") summary");
  await click("#findings details[open] button");
  await waitUI();
  record("individual glow",await read(measurements,"#improved iframe").then(rows=>[rows[".jump"][0].boxShadow,rows[".jump"][0].backgroundImage]));
  await click("#fix");
  await waitUI();
  record("bulk from single",await summary());
  record("quick visual",await read(measurements,"#improved iframe").then(rows=>[rows[".jump"][0].boxShadow,rows[".jump"][0].backgroundImage,rows.h1[0].text]));
  async function mode(value) {
    await click("#mode");
    await key("Home",36);
    for(let i=0;i<value;i++) await key("ArrowDown",40);
    await key("Enter",13);
    await waitUI();
  }
  for (const i of [0,1,2]) {
    await mode(i);
    record(["Quick","Smart","Full"][i],await summary());
  }
  await click("#approve");await waitUI();
  await click("#preview");await waitUI();
  record("repeat full",await summary());
  await click('[data-width="768"]');
  record("tablet",await read(measurements,"#improved iframe").then(rows=>[rows.overflow,rows.hidden,rows.motion]));
  await click("#expand");
  record("expand",await evaluate("!document.querySelector('#panel').getClientRects().length"));
  await click("#expand");
  await app("Input.dispatchMouseEvent",{type:"mouseWheel",x:220,y:340,deltaX:0,deltaY:250});
  await sleep(440);
  const scrolls=()=>evaluate("[...document.querySelectorAll('iframe')].map(frame=>frame.contentWindow.scrollY)");
  record("linked scroll",await scrolls());
  await click("#sync");
  await app("Input.dispatchMouseEvent",{type:"mouseWheel",x:220,y:340,deltaX:0,deltaY:110});
  await sleep(440);
  record("unlinked scroll",await scrolls());
  await click("#generate");
  record("custom prompt",await evaluate("document.querySelector('#infoBody textarea').value.includes('Chainyard')"));
  const promptText=await evaluate("document.querySelector('#infoBody textarea').value");
  const clipboard=process.argv.includes("--test-clipboard");
  if(clipboard){
  await click("#infoBody button");
  await sleep(200);
  record("copy feedback",await evaluate("document.querySelector('#infoBody button').innerText"));
  } else record("system clipboard","unverified · use --test-clipboard to opt in");
  await click("#infoDialog [data-close]");
  await click("#source");
  record("source editor",await evaluate("document.querySelector('#code').value.includes('Elevate your everyday')"));
  await click("#inputDialog [data-close]");
  await click("#import");
  await click("#analyze");
  await sleep(150);
  record("empty input validation",await evaluate("document.querySelector('#inputStatus').innerText"));
  await click("#code");
  if(clipboard){
  await key("v",86,2);
  await sleep(150);
  record("copied prompt round trip",await read(expected=>document.querySelector("#code").value===expected,promptText));
  await key("a",65,2);
  }
  await app("Input.insertText",{text:html.toString()});
  await click("#analyze");await waitUI();
  record("pasted download",await summary());
  await upload([files[1]]);
  record("standalone CSS",await summary());
  await click("#export");
  const standalone=await download("#infoBody .primary","antislop-improved.css");
  await waitUI();
  record("CSS editor download matches",standalone.toString()===await evaluate("document.querySelector('#improved pre').innerText"));
  save("standalone.css",standalone);
  const cssPage=await tab(pathToFileURL(files[0]).href);
  const cssReport=await inspect(cssPage,async css=>{
    const link=document.querySelector("link");
    const sheet=document.createElement("style");
    sheet.textContent=css;
    link.replaceWith(sheet);
    await document.fonts.ready;
    const properties=selector=>{
      const s=getComputedStyle(document.querySelector(selector));
      return [s.backgroundImage,s.webkitTextFillColor,s.animationName,s.boxShadow];
    };
    return ["#pitch","h1",".jump"].map(properties);
  },standalone.toString());
  record("standalone stylesheet rendered on original DOM",cssReport);
  assert(!cssReport[1][1].endsWith(", 0)"),"The standalone CSS export left the heading transparent");
  assert(cssReport.every(row=>row[0]==="none" && row[2]==="none" && row[3]==="none"));
  await app("Page.bringToFront");
  await click("#import");
  await click("#legacy");
  await click("#analyze");await waitUI();
  record("legacy loader",await summary());
  await click("#import");
  await click("#sample");
  await click("#analyze");await waitUI();
  record("sample loader",await summary());
  await viewport(390,844);
  record("phone workspace fit",await evaluate("document.documentElement.scrollWidth<=innerWidth"));
  const expected=["purple","gradient-text","glow","blob","emoji","badge","headline","hype","center","actions","reviews","spacing","radius","fonts","stats","caps","icons","cards","motion","palette"];
  const ids=log.findings.map(row=>row[2].split(" ")[0]);
  assert(expected.every(id=>ids.includes(id)));
  for (const device of ["desktop","mobile"]) {
    const {rows}=log.views[device+"-after"];
    assert.equal(log.tests[device+" pixel comparison"].differences,0);
    assert.equal(log.tests[device+" CSS replay"].differences,0);
    assert.equal(rows.hidden.length+rows.motion.length+rows.overflow,0);
    assert.deepEqual(rows.offGrid,[]);
    assert(!rows.nav[0].text.match(/\p{Extended_Pictographic}/u));
    assert(rows[".symbol"].every(item=>item.backgroundColor==="rgba(0, 0, 0, 0)"));
    assert.equal(new Set(rows["article p"].map(item=>item.text)).size,3);
    assert.equal(rows[".jump"].length,3);
  }

})().catch(error=>{console.error(error);process.exitCode=1;}).finally(async()=>{
  if (socket?.readyState===1) await send("Browser.close");
  else browser.kill();
});
