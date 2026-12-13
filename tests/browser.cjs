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
  const portalVisible = "ui.workspace.hidden && !ui.portal.hidden && !ui.code.value && !document.querySelector('iframe') && [ui.upload,ui.code,ui.analyze].every(el=>el.getClientRects().length) && document.documentElement.scrollWidth<=innerWidth";
  assert(await evaluate(portalVisible), "Open directly on the empty upload form");
  await capture("portal");
  await send("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:1,mobile:true},sessionId);
  assert(await evaluate(portalVisible), "Mobile upload form should fit the screen");
  await capture("portal-mobile");
  await send("Emulation.setDeviceMetricsOverride",{width:1440,height:900,deviceScaleFactor:1,mobile:false},sessionId);
  await evaluate("ui.analyze.click()");
  await ready();
  assert(await evaluate("ui.inputStatus.classList.contains('error') && ui.workspace.hidden"),"An empty input should leave the form open");
  await evaluate("ui.sample.click()");
  assert(await evaluate("ui.workspace.hidden && !ui.inputDialog.open && ui.code.value===novaBoost"),"Examples must be opt-in");
  await evaluate("ui.analyze.click()");
  await ready();
  assert(await evaluate("!ui.workspace.hidden && ui.portal.hidden && ui.original.querySelector('iframe')!==null"),"Analysis should open the workspace");
  await capture("workspace");
  console.log(await evaluate("({status:ui.status.innerText, start:original?.total,end:result()?.total, before:original?.issues.map(i=>i.id),after:result()?.issues.map(i=>[i.id,i.evidence[0].label,i.evidence[0].detail])})"));
  const fixtures = require("./fixtures.cjs");
  function call(fn,...args) {
    return evaluate("("+fn.toString()+")(..."+JSON.stringify(args)+")");
  }
  const failures = [];
  let passed = 0;
  async function test(label,run) {
    try {
      await run();
      passed++;
    } catch (err) {
      failures.push(label+" · "+err.message.slice(0,350));
      console.log("FAIL",failures.at(-1));
    }
  }
  const demo = await evaluate("novaBoost");
  const pages = {novaboost:demo,shop:fixtures.shop,portfolio:fixtures.portfolio,services:fixtures.services,
    clean:fixtures.clean,finance:fixtures.finance,independent:fixtures.independent,studioflow:await evaluate("studioFlow")};
  const expected = {novaboost:"Software",shop:"Shop",portfolio:"Portfolio",services:"Services",finance:"Finance"};
  const manual = new Set(["reviews","stats","cards"]);
  async function examine(source,rule) {
    return call(async (source,rule)=>{
      const a=await Engine.analyze(source);
      const b=await Engine.redesign(a,"full",rule);
      const c=await Engine.analyze(b.source);
      const d=await Engine.redesign(c,"full",rule);
      const expected=report=>{
        const points=report.metrics.reduce((sum,item)=>sum+item.points,0);
        const groups = [20,20,15,15,10,10,5,5];
        const deductions=groups.map((limit,i)=>{
          const earned=report.metrics.filter(m=>m.group===i).reduce((n,m)=>n+m.points,0);
          const weight=report.issues.filter(issue=>issue.group===i && !issue.shared).reduce((n,r)=>n+r.weight,0);
          return Math.round(earned*weight/(limit+weight));
        });
        if (report.metrics.reduce((n,m)=>n+m.max,0)!==100 || deductions.reduce((a,b)=>a+b,0)!==report.issues.reduce((n,r)=>n+r.penalty,0)) return -1;
        return points-deductions.reduce((n,v)=>n+v,0);
      };
      function proof(report) {
        return report.issues.every(issue=>issue.evidence.length && issue.evidence.every(item=>item.widths.length && item.label));
      }
      const holder=document.createElement("div");
      holder.className="probe";
      document.body.append(holder);
      async function measure(report,raw) {
        const results=[];
        for(const width of [1024,768,390]) {
          const frame=await View.mount(holder,raw?report.source:report.preview,width,"Render test");
          const doc=frame.contentDocument;
          const view=frame.contentWindow;
          doc.getAnimations().forEach(anim=>anim.pause());
          const nodes=[...doc.body.querySelectorAll("*")].filter(el=>el.getClientRects().length && !el.matches("script,style"));
          const signature=nodes.map(el=>{
            const s=view.getComputedStyle(el);
            return [el.tagName,s.backgroundImage,s.color,s.backgroundColor,s.fontFamily,s.fontSize,s.boxShadow,s.animationName,s.textAlign,
              s.borderTopLeftRadius,s.padding,s.margin,s.filter,s.webkitTextFillColor,s.letterSpacing,s.textShadow,
              view.getComputedStyle(el,"::before").content,view.getComputedStyle(el,"::after").content];
          });
          results.push({
            text:doc.body.innerText,
            signature,
            overflow:doc.documentElement.scrollWidth > doc.documentElement.clientWidth+2,
            controls:nodes.filter(el=>el.matches("a,button,input,form,select,textarea")).length
          });
        }
        return results;
      }
      const pre=await measure(a,false);
      const post=await measure(b,false);
      const raw=await measure(b,true);
      holder.remove();
      const changed=JSON.stringify(pre)!==JSON.stringify(post);
      const equal=JSON.stringify(raw)===JSON.stringify(post);
      return {before:a.total,after:b.total,category:a.context.category,ids:a.issues.map(i=>i.id),left:b.issues.map(i=>i.id),
        evidence:proof(a)&&proof(b),scores:a.total===expected(a)&&b.total===expected(b)&&c.total===b.total&&d.total===b.total,
        same:d.source===c.source,unchanged:a.source===b.source,changed,equal,overflow:post.map(row=>row.overflow),
        preserved:pre.every((row,i)=>row.controls===post[i].controls),text:post[0].text,
        effects:post.some(row=>JSON.stringify(row.signature).includes("gradient(")),source:rule?"":b.source};
    },source,rule);
  }
  function check(result) {
    assert(result.evidence,"Missing element evidence");
    assert(result.scores,"Calculation or repeat score mismatch");
    assert(result.equal,"Export rendered differently");
    assert(result.same,"Repeated fix changed exported HTML");
    assert(result.preserved,"A visible control disappeared");
    assert(!result.overflow.some(Boolean),"Overflow after at "+result.overflow);
  }
  const report = [];
  for (const [name,source] of Object.entries(pages)) {
    await test(name,async()=>{
      const result=await examine(source);
      console.log(name,result.category,result.before,result.after,result.left.join(","));
      report.push([name,result.before,result.after,result.ids.join(", "),result.left.join(", ")]);
      if(expected[name]) assert.equal(result.category,expected[name]);
      check(result);
      if(name==="clean") {
        assert(result.unchanged && !result.changed && result.after===result.before);
        assert(result.after < 100 && result.after > report[0][1]);
      } else {
        assert(result.changed && result.after>result.before,"No visible improvement");
      }
      if (name==="novaboost" || name==="independent") {
        assert(!result.effects && !/revolutionary|introducing the future|transform the way|elevate your business|AI powered/i.test(result.text));
        assert(!result.left.some(id=>["headline","badge","glow","purple","actions","blob","gradient-text","motion"].includes(id)));
      }
      if(name==="services") assert(result.left.includes("reviews"));
      if(name==="shop") assert(result.text.includes("₹1,650") && result.effects,"Linen sample or price lost");
      if (name==="novaboost" || name==="independent") {
        for (const [phase,markup] of [["before",source],["after",result.source]]) {
          const file=path.join(downloads,name+"-"+phase+".html");
          fs.writeFileSync(file,markup);
          const target=await send("Target.createTarget",{url:pathToFileURL(file).href});
          const tab=await send("Target.attachToTarget",{targetId:target.targetId,flatten:true});
          for(const [device,w,h] of [["desktop",1280,960],["mobile",390,844]]) {
            await send("Emulation.setDeviceMetricsOverride",{width:w,height:h,deviceScaleFactor:1,mobile:device==="mobile"},tab.sessionId);
            await sleep(250);
            const metrics=await send("Page.getLayoutMetrics",{},tab.sessionId);
            const shot=await send("Page.captureScreenshot",{format:"png",captureBeyondViewport:true,clip:{x:0,y:0,width:w,height:Math.max(h,Math.ceil(metrics.cssContentSize.height)),scale:1}},tab.sessionId);
            fs.writeFileSync(path.join(screenshots,[name,device,phase].join("-")+".png"),Buffer.from(shot.data,"base64"));
          }
          await send("Target.closeTarget",{targetId:target.targetId});
        }
      }
    });
  }
  for(const [id,source] of fixtures.isolated) {
    await test("rule "+id,async()=>{
      const result=await examine(source,id);
      assert(result.ids.includes(id),"Missed rule. Detected "+result.ids);
      check(result);
      if(manual.has(id)) assert(result.left.includes(id) && result.unchanged && !result.changed && result.before===result.after);
      else assert(!result.left.includes(id) && result.changed && result.before<result.after,"Remaining "+result.left+" scores "+result.before+" → "+result.after);
    });
  }
  async function click(selector) {
    await call(selector=>{
      const button = document.querySelector(selector);
      if (!button || button.disabled || !button.getClientRects().length) throw Error("Unavailable "+selector);
      button.click();
    },selector);
    await ready();
  }
  async function pickMode(mode) {
    await call(value=>{
      ui.mode.value=value;
      ui.mode.dispatchEvent(new Event("change"));
    },mode);
    await ready();
  }
  await test("individual fix, approval, history, undo and modes",async()=>{
    await click("#undo");
    assert(await evaluate("!draft && ui.improved.querySelector('iframe')===null && ui.undo.disabled"));
    const index=await evaluate("[...ui.findings.querySelectorAll('.name')].findIndex(el=>el.textContent==='Purple gradients')+1");
    await click("#findings details:nth-child("+index+") summary");
    await click("#findings details[open] button");
    assert(await evaluate("draft.total>original.total && current===original"));
    await click("#approve");
    await click("[data-tab=history]");
    assert(await evaluate("stack.length===2 && !draft && ui.history.innerText.includes('Purple gradients')"));
    await click("#undo");
    await click("#fix");
    assert(await evaluate("draft.total>original.total && draft.issues.some(item=>item.id==='headline')"));
    await pickMode("smart");
    const smart=await evaluate("draft.source");
    await pickMode("full");
    assert.notEqual(smart,await evaluate("draft.source"));
    await click("[data-tab=scores]");
    assert(await evaluate("ui.scores.innerText.includes('Accessibility')"));
    await click("#scores details:nth-of-type(3) summary");
    assert(await evaluate("ui.scores.innerText.includes('Line spacing') && ui.scores.innerText.includes('Desktop, tablet, mobile')"));
    await capture("score-breakdown");
    await click("#generate");
    assert(await evaluate("ui.infoDialog.querySelector('textarea').value.includes('gradient') || ui.infoDialog.querySelector('textarea').value.includes('solid')"));
    await click("#infoDialog [data-close]");
  });
  await test("rendered frames, device switches, scrolling, mobile workspace",async()=>{
    for(const width of [768,390,1024]) {
      await click('[data-width="'+width+'"]');
      await sleep(90);
      const result=await evaluate("[ui.original,ui.improved].map(host=>host.firstChild.contentWindow.innerWidth)");
      assert.deepEqual(result,[width,width]);
    }
    await click('[data-view=after]');
    await click('#expand');
    await click('#expand');
    await click('[data-view=both]');
    await send("Emulation.setDeviceMetricsOverride",{width:1280,height:650,deviceScaleFactor:1,mobile:false},sessionId);
    await sleep(100);
    await evaluate("ui.original.firstChild.contentWindow.scrollTo(0,220)");
    await sleep(160);
    assert(await evaluate("ui.improved.firstChild.contentWindow.scrollY > 0"));
    await click("#sync");
    assert(await evaluate("ui.sync.getAttribute('aria-pressed')==='false'"));
    await click("#sync");
    await click('[data-width="390"]');
    await evaluate("[ui.original,ui.improved].forEach(host=>host.firstChild.contentWindow.scrollTo(0,0))");
    await send("Emulation.setDeviceMetricsOverride",{width:390,height:844,deviceScaleFactor:1,mobile:true},sessionId);
    await sleep(120);
    assert(await evaluate("document.documentElement.scrollWidth<=innerWidth && ui.improved.firstChild.contentWindow.innerWidth===390"));
    await capture("workspace-mobile");
    await send("Emulation.setDeviceMetricsOverride",{width:1440,height:900,deviceScaleFactor:1,mobile:false},sessionId);
    await click('[data-width="1024"]');
  });
  async function upload(input) {
    await click("#import");
    await call(async entries=>{
      const transfer=new DataTransfer();
      for(const [file,text] of entries) transfer.items.add(new File([text],file));
      ui.files.files=transfer.files;
      await ui.files.onchange();
    },input);
    await click("#analyze");
    assert(await evaluate("!ui.inputDialog.open"),await evaluate("ui.inputStatus.textContent"));
  }
  async function downloaded(name) {
    const file=path.join(downloads,name);
    for(let i=0;i<60 && !fs.existsSync(file);i++) await sleep(75);
    return fs.readFileSync(file,"utf8");
  }
  await test("independent HTML and CSS upload, export and prompt",async()=>{
    const html=fixtures.independent.replace(/<style>[\s\S]*?<\/style>/,'<link rel="stylesheet" href="css/site.css">');
    await upload([["parcel.html",html],["site.css",fixtures.independentCSS]]);
    assert(await evaluate("draft.total>original.total && !draft.issues.length && ui.filename.textContent==='parcel.html'"));
    assert(await evaluate("ui.improved.firstChild.contentDocument.body.innerText.includes('Track parcel deliveries')"));
    await click("#export");
    await click("#infoBody .primary");
    const output=await downloaded("antislop-improved.html");
    assert.equal(output,await evaluate("current.source"));
    assert(output.includes('action="#contact"') && !output.includes('data-as-pos'));
    assert(await call(async html=> (await Engine.analyze(html)).total===current.total,output));
    await click("#export");
    await click("#infoBody .buttonlist button:nth-child(2)");
    assert((await downloaded("embedded.css")).includes("--as-accent"));
    await click("#infoDialog [data-close]");
    await click("#generate");
    assert(await evaluate("ui.infoDialog.querySelector('textarea').value.includes('Parcel desk')"));
    await click("#infoDialog [data-close]");
  });
  await test("CSS-only analysis, HTML-free download and reanalysis",async()=>{
    await upload([["colors.css","main{width:850px;color:#222;box-shadow:0 0 28px purple}"]]);
    assert(await evaluate("draft.cssOnly && draft.total>original.total && draft.source.includes('max-width') && draft.source.includes('color:')"));
    await click("#export");
    await click("#infoBody .primary");
    assert.equal(await downloaded("antislop-improved.css"),await evaluate("current.source"));
  });
  await test("untrusted static preview and neutral edit",async()=>{
    const result=await call(async()=>{
      const source='<meta http-equiv="refresh" content="0;url=https://example.invalid/"><h1>Organize tasks</h1><script>parent.testFlag=1<\/script><a href="https://example.invalid/">Visit</a><input onfocus="parent.testFlag=1">';
      const a=await Engine.analyze(source);
      const b=await Engine.analyze(source.replace("<h1>","<h1 data-test='neutral'>"));
      const box=document.createElement("div");
      document.body.append(box);
      const frame=await View.mount(box,a.preview,390,"Test isolation");
      const safe=!frame.sandbox.contains("allow-scripts") && !frame.contentDocument.querySelector("script,[onfocus],meta[http-equiv=refresh]") && !window.testFlag && frame.contentDocument.querySelector("a").getAttribute("href")==="#";
      box.remove();
      return safe && a.total===b.total && a.source.includes("parent.testFlag") && a.limitations.length>0;
    });
    assert(result);
  });
  await test("unclear purpose and attributed claims",async()=>{
    const result=await call(async()=>{
      const source='<meta name="viewport" content="width=device-width"><h1>Unlock your potential</h1><blockquote cite="report">The team was very helpful.</blockquote><div class="stats">25k users · 98% approval <cite>Annual report</cite></div>';
      const a=await Engine.analyze(source);
      const b=await Engine.redesign(a,"full");
      return a.total===b.total && !a.issues.some(i=>["reviews","stats"].includes(i.id)) && b.issues.some(i=>i.id==="headline");
    });
    assert(result);
  });
  await test("manual review and reversible source edits",async()=>{
    await upload([["services.html",fixtures.services]]);
    await click("#findings summary");
    await click("#findings details[open] button");
    await evaluate('ui.infoBody.querySelector("textarea").value=ui.infoBody.querySelector("textarea").value.replace("</blockquote>", "<cite>Test attribution</cite></blockquote>")');
    await click("#infoBody .primary");
    assert(await evaluate("!draft.issues.some(issue=>issue.id==='reviews') && original.issues.some(issue=>issue.id==='reviews')"));
    await click("#approve");
    await click("#undo");
    assert(await evaluate("current.source===original.source"));
  });
  await test("empty source, client-rendered shell, CSS imports",async()=>{
    assert(await call(async()=>{
      let rejected=0;
      for (const source of ["","<main id='root'></main><script>run()</script>"]) {
        try {await Engine.analyze(source);} catch {rejected++;}
      }
      const css=await Engine.analyze('@import "other.css";main{width:800px}');
      return rejected===2 && (await Engine.redesign(css,"full")).source===css.source;
    }));
  });
  await test("quality tiers with identical markup and zero findings",async()=>{
    const variants=await call(async inputs=>{
      const results=[];
      for(const input of inputs) {
        const page=await Engine.analyze(input);
        results.push([page.band,page.total,page.issues.map(i=>i.id),page.metrics.map(m=>m.points).join(" ")]);
      }
      return results;
    },fixtures.guides);
    console.log("Same content",variants);
    assert(variants.every(row=>row[2].length===0));
    assert.deepEqual(variants.map(row=>row[0]),["Average","Good","Excellent"]);
    assert(variants[1][1]-variants[0][1]>=7 && variants[2][1]-variants[1][1]>=7);
  });
  await test("mobile-only typography deterioration reduces credit without a new rule match",async()=>{
    const verified=await call(async html=>{
      const normal=await Engine.analyze(html);
      const cramped=await Engine.analyze(html.replace("</style>","@media(max-width:420px){p{line-height:1.05}}</style>"));
      const leading=report=>report.metrics.find(item=>item.label==="Line spacing").widths;
      const good=leading(normal),poor=leading(cramped);
      return cramped.total<normal.total && !cramped.issues.length && good[0]===poor[0] && good[1]===poor[1] && good[2]>poor[2];
    },fixtures.guides[2]);
    assert(verified);
  });
  await test("clean redesign scores reflect measured differences",async()=>{
    const scores=report.filter(row=>!row[4]).map(row=>row[2]);
    assert(scores.length>=5 && new Set(scores).size>=4 && Math.max(...scores)-Math.min(...scores)>=10);
  });
  console.log("Passed",passed,"Failed",failures.length);
  if(failures.length) throw Error(failures.join("\n"));

})().catch(error => {
  console.error(error);
  process.exitCode = 1;
}).finally(async ()=>{
  if (socket?.readyState===1) await send("Browser.close");
  else browser.kill();
});
setTimeout(()=>{if (browser.exitCode===null) browser.kill();},150000).unref();
