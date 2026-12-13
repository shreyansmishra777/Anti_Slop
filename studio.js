"use strict";
let zoom=0, brief={}, maxPasses=3, excluded=[], lastSteps=[], alternatives=[];
let optionBase, optionConfig;
for (const style of Object.keys(Profile.directions)) ui.direction.append(new Option(style,style));

function settings(extra={}) {
  return {style:ui.direction.value,limit:maxPasses,exclude:excluded,targeted:excluded.length>0,...extra};
}
async function withBrief(report) {
  if(report.cssOnly || JSON.stringify(brief)===JSON.stringify(report.context.brief || {}))return report;
  return Engine.analyze(report.source,brief);
}
function resetStudio(next) {
  brief={}; maxPasses=3; excluded=[]; lastSteps=next.steps||[]; alternatives=[];
  ui.direction.value="";
  ui.views.firstElementChild.click();
  ui.sizeMenu.textContent=width+" · "+(zoom?Math.round(zoom*100)+"%":"Fit");
}
function studioState(after,changed) {
  const ctx=after.context;
  ui.art.hidden=ui.brief.hidden=ui.candidates.hidden=ui.sizeMenu.hidden=!!after.cssOnly;
  const recommendation=Object.keys(brief).length && draft?ctx:current.context;
  const recommended=recommendation.recommended;
  ui.direction.options[0].textContent="Auto · "+(recommended || "Original");
  ui.direction.disabled=ui.mode.value==="quick";
  ui.candidates.textContent=ui.preview.hidden?"Compare directions":"Options";
  ui.candidates.title="Generate up to three full redesigns";
  ui.views.lastElementChild.hidden=!!after.cssOnly;
  ui.views.lastElementChild.disabled=!changed;
  if(!changed && ui.stage.dataset.view==="wipe") ui.views.firstElementChild.click();
  if(!after.cssOnly) {
    ui.purpose.textContent=ui.mode.value==="quick"?descriptions.quick:
      (recommendation.category+" · "+recommendation.confidence.toLowerCase()+" confidence"+(after.issues.some(r=>r.id==="headline")?" · Describe the offer in Edit brief":""));
    ui.purpose.title=descriptions[ui.mode.value];
    ui.direction.title="Suggested by "+(recommendation.reasons.join(", ")||"a general fallback");
  }
}
function field(name,value,placeholder,max=100) {
  const label=node("label",name);
  const input=node("input");
  input.type="text"; input.value=value || ""; input.maxLength=max;
  input.placeholder=placeholder;
  label.append(input);
  return {label,input};
}
ui.brief.onclick=()=>{
  const form=node("form",undefined,"settings");
  const rows=[
    ["business","What do you do?","Use the exact headline you want for an unclear title",160],
    ["audience","Who is it for?","For example, architects or finance teams"],
    ["personality","Brand personality","For example, precise, playful or formal"],
    ["goal","Primary action","Use the words on an existing button"]
  ];
  const fields=rows.map(([key,name,placeholder,max])=>[key,field(name,brief[key],placeholder,max)]);
  const count=field("Maximum redesign passes",maxPasses,"");
  Object.assign(count.input,{type:"number",min:1,max:5,required:true});
  const save=node("button","Update redesign","primary");
  form.append(...fields.map(([,f])=>f.label),count.label,save);
  const {category,confidence,reasons}=result().context;
  info("Design brief",node("p",category+" · "+confidence+" confidence · "+(reasons.join(", ")||"limited signals")),
    node("p","Your description can replace a vague headline. Audience and personality guide automatic styling. The goal prioritizes a matching action. Updating replaces the draft."),form);
  form.onsubmit=e=>{
    e.preventDefault();
    const values=Object.fromEntries(fields.map(([key,f])=>[key,f.input.value.trim()]).filter(([,v])=>v));
    ui.infoDialog.close();
    run(async()=>{
      brief=values; maxPasses=+count.input.value;
      excluded=[];
      if(ui.mode.value==="quick")ui.mode.value="full";
      await propose(ui.mode.value);
    });
  };
};
ui.direction.onchange=()=>run(async()=>{
  excluded=[];
  await propose(ui.mode.value,null,false,true);
});

function focusEvidence(row,resolved) {
  const host=resolved||!ui.improved.querySelector("iframe")?ui.original:ui.improved;
  if ((host===ui.original && ui.stage.dataset.view==="after")||(host===ui.improved && ui.stage.dataset.view==="before")||ui.stage.dataset.view==="wipe") ui.views.firstElementChild.click();
  const el=host.querySelector("iframe")?.contentDocument.querySelector('[data-as-pos="'+row.pos+'"]');
  if(!el) return;
  if(!el.getClientRects().length) {
    ui.status.textContent="Switch to "+row.widths.join(" or ")+"px to see this element.";
    return;
  }
  host.scrollIntoView({block:"nearest"});
  el.scrollIntoView({block:"center",inline:"nearest",behavior:"instant"});
  const highlight={outline:"3px solid #de530c",outlineOffset:"-3px"};
  el.animate([highlight,highlight],{duration:2600});
  ui.status.textContent=(host===ui.original?"Original":"Redesign")+" · "+row.label+" · "+width+"px";
}
function copyReview(row,issue) {
  const doc=View.parse(result().source);
  const target=View.elements(doc)[row.pos];
  const label=node("label","Verified replacement");
  const box=node("textarea");
  box.value=Audit.text(target);
  label.append(box);
  const note=node("p","Replace the existing words with verified details. Links and attributes will be preserved.");
  const apply=action("Review edited copy",()=>{
    if(!box.value.trim()){note.textContent="Enter the verified wording.";return;}
    target.textContent=box.value.trim();
    ui.infoDialog.close();
    run(async()=>{
      const next=await Engine.analyze(View.html(doc),brief);
      draft=next.source===current.source?null:next;
      draftName="Edited copy · "+issue.title;
      lastSteps=[];
      await render("Review your wording and the recalculated findings.");
    });
  },"primary");
  info("Edit copy",node("p",issue.fix),label,note,apply);
}
function studioFinding(item,body,heading,issue,resolved,fresh,marked) {
  const pending=current.issues.find(r=>r.id===issue.id);
  if(!resolved && !fresh && !Design.canFix(result(),issue))heading.querySelector("small").textContent="Manual review";
  if(marked.length) {
    item.addEventListener("toggle",()=>{if(item.open)focusEvidence(marked[0][0],resolved);});
    for(const [row,code] of marked) {
      const show=node("a","Locate","locate");
      show.href="#stage"; show.onclick=e=>{e.preventDefault();focusEvidence(row,resolved);};
      code.append(show);
    }
    if(!resolved && ["headline","hype","cards","repeated","badge","links","stats","reviews","placeholder"].includes(issue.id)) {
      const els=View.elements(View.parse(result().source));
      for(const [row] of marked.slice(0,8)) {
        const target=els[row.pos];
        if(target && !target.children.length && target.matches("p,a,button,h1,h2,h3,h4,span,blockquote,strong,small,div,article"))
          body.append(action("Edit wording · "+row.label,()=>copyReview(row,issue)));
      }
    }
  }
  if(!draft || !resolved || !pending || !Design.canFix(current,pending) || draftName.startsWith("Manual")||draftName.startsWith("Edited"))return;
  const group=node("div",undefined,"buttonlist");
  group.append(action("Approve this fix",()=>run(async()=>{
    const base=await withBrief(current);
    const next=await Engine.redesign(base,"smart",issue.id,settings({exclude:[]}));
    if(next.source===base.source) {ui.status.textContent="Cannot separate this fix safely. Review the draft.";return;}
    stack.push({name:issue.title,report:next});current=next;
    const remaining=Quality.compare(current,draft).resolved.map(i=>i.id);
    if(!remaining.length && current.source===draft.source)draft=null;
    await render("Approved "+issue.title+". Other changes stay in draft.");
  })),action("Reject this fix",()=>run(async()=>{
    const omit=[...excluded,issue.id];
    const keep=Quality.compare(current,draft).resolved.map(i=>i.id).filter(id=>!omit.includes(id));
    const next=await Engine.redesign(await withBrief(current),"smart",null,settings({only:keep,exclude:omit,targeted:true}));
    if(!next.issues.some(i=>i.id===issue.id)) {
      ui.status.textContent="This change depends on other fixes. Review the source or undo the draft.";
      return;
    }
    excluded=omit;draft=next.source===current.source?null:next;
    draftName="Selected fixes";lastSteps=next.steps||[];
    await render("Rebuilt independent fixes. Shared layout changes were left out.");
  })));
  body.append(node("p","Rejecting rebuilds independent fixes and leaves out shared layout changes."),group);
}
function studioHistory(after) {
  const diff=Quality.compare(current,after);
  if(diff.resolved.length)ui.history.append(node("p","In this draft · "+diff.resolved.map(i=>i.title).join(", ")));
  for(const [index,entry] of stack.entries()) {
    if(entry.report.cssOnly)continue;
    ui.history.append(action("View "+(index+1)+" · "+entry.name,()=>{
      const host=node("div",undefined,"historyPreview");
      info(entry.name,metric("Quality estimate",entry.report.total+" / 100"),host);
      View.mount(host,entry.report.preview,width,"Saved version").then(frame=>{
        const scale=Math.min(1,host.clientWidth/width);
        frame.height=host.clientHeight/scale;frame.style.transform="scale("+scale+")";
      });
    }));
  }
  if(lastSteps.length)ui.history.append(node("h3","Last redesign passes"));
  for (const step of lastSteps) {
    ui.history.append(node("p","Pass "+step.iteration+" · "+(step.total??"—")+" / 100 · "+(step.accepted?"Accepted":step.reason)+
      (step.added?.length?" · New: "+step.added.join(", "):"")+(step.open?.length?" · Open: "+step.open.join(", "):"")));
  }
}

function splitMode(){
  const wipe=ui.stage.dataset.view==="wipe";
  ui.divider.min=wipe?1:22;
  ui.divider.max=wipe?99:78;
  ui.divider.setAttribute("aria-label",wipe?"Reveal original website":"Resize preview panels");
  ui.divider.value=50;ui.divider.oninput();
  ui.sync.disabled=wipe;
  if (wipe) {
    for (const host of [ui.original,ui.improved]) host.querySelector("iframe")?.contentWindow.scrollTo(0,0);
  }
}
ui.divider.oninput=()=>ui.stage.style.setProperty("--split",ui.divider.value+"%");
ui.sizeMenu.onclick=()=>{
  const form=node("form",undefined,"settings");
  const pixels=field("Preview width in CSS pixels",width,"");
  Object.assign(pixels.input,{type:"number",min:280,max:2560,required:true});
  const label=node("label","Zoom");
  const size=node("select");
  for(const option of [0,.5,.75,1,1.25,1.5])size.append(new Option(option?option*100+"%":"Fit to panel",option));
  size.value=zoom;label.append(size);
  form.append(pixels.label,label,node("button","Apply preview size","primary"));
  info("Preview size",node("p","Preview any width from 280 to 2560px. Scoring always measures 390, 768 and 1024px."),form);
  form.onsubmit=e=>{
    e.preventDefault();width=+pixels.input.value;zoom=+size.value;
    ui.infoDialog.close();
    for(const button of ui.devices.children)button.setAttribute("aria-pressed",+button.dataset.width===width);
    ui.sizeMenu.textContent=width+" · "+(zoom?Math.round(zoom*100)+"%":"Fit");
    for (const host of [ui.original,ui.improved]) {
      host.style.maxWidth=(width*(zoom||1))+"px";sizeFrame(host);
    }
    ui.status.textContent="Preview · "+width+"px";
  };
};
async function toggleFullscreen(){
  const on=!ui.workspace.classList.contains("expanded");
  ui.workspace.classList.toggle("expanded",on);
  ui.expand.setAttribute("aria-pressed",on);
  ui.expand.title=on?"Exit full screen":"Full screen";
  try {
    if(on && document.fullscreenEnabled)await ui.workspace.requestFullscreen();
    else if(!on && document.fullscreenElement) await document.exitFullscreen();
  } catch { /* The expanded CSS layout also works in embedded browsers. */ }
}
document.addEventListener("fullscreenchange",()=>{
  if(!document.fullscreenElement && ui.workspace.classList.contains("expanded")) toggleFullscreen();
});
document.addEventListener("keydown",event=>{
  if(event.key==="Escape" && !document.fullscreenElement && ui.workspace.classList.contains("expanded") && !ui.infoDialog.open) toggleFullscreen();
});

function compareOptions(rows,base) {
  const table=node("div",undefined,"comparison");
  table.style.setProperty("--options",rows.length);
  const recommended=rows[0];
  const metricRow=(name,read)=>{
    table.append(node("strong",name));
    for(const r of rows) table.append(node("span",read(r)));
  };
  if(rows.length){
    metricRow("Direction",r=>r.direction);
    metricRow("Design quality",r=>r.total+" / 100");
    for (const index of [6,0,5])metricRow(Quality.categories[index],r=>r.groups[index].points+" / "+r.groups[index].max);
    metricRow("Responsive fit",r=>r.metrics.find(m=>m.label==="Responsive fit").widths.join(" · ")+" / 6");
    metricRow("Text retained",r=>r.kept+"%");
    metricRow("Still open",r=>r.issues.map(i=>i.title).join(", ") || "None detected");
    table.append(node("span",""));
    for(const r of rows) {
      const btn=action("Preview",()=>{
        ui.infoDialog.close();
        run(async()=>{
          ui.mode.value="full";ui.direction.value=r.direction;
          draft=r;draftName=r.direction;lastSteps=r.steps || [];excluded=[];
          ui.views.firstElementChild.click();
          await render("Previewing "+r.direction+" · Approve to keep this version");
        });
      },r===recommended?"primary":"");
      btn.setAttribute("aria-label","Preview "+r.direction);
      table.append(btn);
    }
  }
  info("Compare directions",node("p",recommended?"Recommended · "+recommended.direction+" — "+recommended.reason:
    "No distinct full redesign beat the current version without new findings. Try editing your brief or reviewing the source."),
    table,node("p","Responsive fit is measured at desktop, tablet and phone widths. Text retained counts original words, including promotional copy. All options passed the control and content checks. Only verified improvements appear here."));
}
ui.candidates.onclick=()=>run(async()=>{
  const key=JSON.stringify([brief,maxPasses]);
  const choice=ui.direction.value;
  const base=await withBrief(current);
  if(optionBase===current && key===optionConfig && alternatives.some(a=>a.direction===(choice || base.context.recommended))){
    compareOptions(alternatives,base);return;
  }
  const shortlist=[...new Set([choice||base.context.recommended,base.context.recommended,
    ...(/Shop|Hospitality|Portfolio|Editorial/.test(base.context.category)?["Editorial","Bold","Premium","Modern Minimal"]:["Modern Minimal","Corporate","Technical","Editorial"])])].slice(0,3);
  const options=[];
  const words=source=>Audit.text(View.parse(source).body).toLowerCase().match(/[\p{L}\p{N}]+/gu)||[];
  const before=words(base.preview);
  for(const [i,style] of shortlist.entries()) {
    ui.status.textContent="Checking "+(i+1)+" of "+shortlist.length+" · "+style;
    const r=await Engine.redesign(base,"full",null,{style,limit:maxPasses,restyle:true});
    if(r.source===base.source || options.some(o=>o.source===r.source) || View.parse(r.source).body.dataset.asComposition!==style)continue;
    const tokens=words(r.preview);
    const counts=new Map();
    tokens.forEach(w=>counts.set(w,(counts.get(w)||0)+1));
    let matched=0;
    for(const word of before)if(counts.get(word)){matched++;counts.set(word,counts.get(word)-1);}
    const kept=Math.round(100*matched/Math.max(1,before.length));
    const fit=r.metrics.find(m=>m.label==="Responsive fit").points;
    const preferred=style===choice, matches=style===base.context.recommended;
    const rank=(preferred?16:0)+(matches?9:0)+r.groups[5].points+r.groups[0].points*.4+r.groups[6].points+fit+kept*.1-r.issues.length*2;
    const reason=preferred?"matches your selection":matches?"fits the brief and page category":"strongest balance of access, hierarchy, consistency and text retention";
    options.push({...r,rank,kept,reason});
  }
  optionBase=current;optionConfig=key;
  alternatives=options.sort((a,b)=>b.rank-a.rank);
  ui.status.textContent=alternatives.length+" verified directions · "+width+"px";
  compareOptions(alternatives,base);
});
