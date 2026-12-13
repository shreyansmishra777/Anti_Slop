"use strict";

// With no HTML there is no layout to measure. Restrict transformations to explicit declarations.
const StylesOnly = (() => {
  function process(css, selected = []) {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(css);
    const matches = new Map();
    const limits = ["CSS only. Add HTML to measure layout, content and computed styles."];
    const variables = new Map();
    // Only resolve unambiguous global values. Scoped or competing declarations need a DOM.
    function collect(group) {
      for (const rule of group.cssRules) {
        if (rule.cssRules) collect(rule);
        if (!rule.style) continue;
        for (const key of rule.style) {
          if (!key.startsWith("--")) continue;
          const global = rule.selectorText === ":root" && group === sheet && !variables.has(key);
          variables.set(key,global ? rule.style.getPropertyValue(key).trim() : null);
        }
      }
    }
    collect(sheet);
    if (/@import\b/i.test(css)) limits.push("CSS imports are skipped. Supply a standalone stylesheet to edit it.");
    let pos = 0;
    function walk(group) {
      for (const rule of group.cssRules) {
        if (rule.cssRules) walk(rule);
        if (!rule.selectorText || !rule.style) continue;
        const s = rule.style;
        pos++;
        function finding(id,detail,fix) {
          if (!matches.has(id)) matches.set(id,new Map());
          matches.get(id).set(pos,{pos,label:rule.selectorText,detail,widths:[]});
          if (selected.includes(id)) {
            for (const [key,value] of Object.entries(fix)) s.setProperty(key,value,"important");
          }
        }
        const image = (s.backgroundImage || s.background).replace(/var\(\s*(--[\w-]+)\s*\)/g,(raw,key)=>variables.get(key) || raw);
        const probe = document.createElement("div").style;
        probe.backgroundImage = image;
        // CSSOM can expose a blank backgroundImage when background:var(...) is
        // followed by a longhand. Clearing the fill together with the clip keeps text readable.
        const gradient = probe.backgroundImage.includes("gradient(");
        if (s.backgroundClip === "text" && (gradient || s.webkitTextFillColor==="transparent" || s.color==="transparent")) {
          finding("gradient-text",image || "Transparent fill clipped to text",{
            background:"none","background-clip":"border-box",color:"#172e30","-webkit-text-fill-color":"currentColor"
          });
        } else if (gradient && (Audit.violet(probe.backgroundImage) || /\b(?:purple|violet|indigo|rebeccapurple)\b/i.test(image))) {
          finding("purple",image,{background:"#eef4f3",color:"#172e30"});
        }
        if (Audit.glow(s.boxShadow) || Audit.glow(s.textShadow)) finding("glow",s.boxShadow||s.textShadow,{"box-shadow":"none","text-shadow":"none"});
        if (/px$/.test(s.width) && parseFloat(s.width)>=600 && !s.maxWidth) finding("fixed",s.width,{"max-width":"100%","box-sizing":"border-box"});
        if (/bounce|jiggle|\bhop\b|wiggle|bobbing/i.test(s.animationName)) finding("motion",s.animationName,{animation:"none"});
        if (/px$/.test(s.fontSize) && parseFloat(s.fontSize)<12) finding(s.textTransform==="uppercase"?"caps":"small",s.fontSize,{"font-size":"14px"});
      }
    }
    walk(sheet);
    if (!pos) throw Error("Enter a static HTML page or a stylesheet with valid CSS selectors.");
    if (selected.length) {
      const edited=[...sheet.cssRules].map(rule=>rule.cssText).join("\n");
      if (/background-image:\s*;/.test(edited)) {
        throw Error("The browser could not preserve a variable background. Include the HTML to transform this stylesheet.");
      }
      return edited;
    }
    const context = {category:"General",title:"Stylesheet"};
    return {source:css,cssOnly:true,context,...Quality.score(matches,limits)};
  }
  return {process};
})();

const Engine = (() => {
  async function analyze(source,brief) {
    if (!source.trim()) throw Error("Paste HTML or CSS, choose files, or load an example.");
    if (source.length > View.limit) throw Error("Use source up to 1 MB.");
    if (!source.trim().startsWith("<")) return StylesOnly.process(source);
    return Audit.analyze(source,brief);
  }
  function controls(doc) {
    return [...doc.querySelectorAll("a,area,form,button,input,textarea,select,option,summary,[role=button],[onclick]")].map(el =>
      [el.tagName,...["id","name","type","href","action","method","onclick","value","disabled","required","checked","for","form","min","max","pattern","aria-label","aria-labelledby","target","selected","multiple"].map(name=>el.getAttribute(name))]);
  }
  function verify(before, after) {
    if (!before.cssOnly && JSON.stringify(controls(View.parse(before.source))) !== JSON.stringify(controls(View.parse(after.source)))) {
      throw Error("A proposed change affected an interaction. The original has been kept.");
    }
    return Quality.compare(before,after);
  }
  function regression(base,next) {
    const diff=verify(base,next);
    if(base.cssOnly) return diff.added.length?"New CSS finding":"";
    const earlier=base.context.guards;
    for (const [i,v] of next.context.guards.entries()) {
      const old=earlier[i];
      if(JSON.stringify(old.artwork)!==JSON.stringify(v.artwork)) return "A product image or chart changed";
      if(old.visibleControls.some((size,j)=>size>0 && (!(v.visibleControls[j]>0) || (size>=24 && v.visibleControls[j]<23.5)))) return "Control disappeared or became too small";
      if(v.overflowCount>Math.max(3,old.overflowCount) || v.clipped>old.clipped) return "Content would clip or overflow";
      if (v.protectedText.length<old.protectedText.length) return "A reading block disappeared";
    }
    const integrity=doc=>[...doc.querySelectorAll("input,option,textarea,label,blockquote,video,img,svg,script,form")].map(el=>
      [el.localName,el.id,el.getAttribute("src"),el.getAttribute("alt"),el.matches("blockquote,option,textarea,script")?el.textContent:""]);
    const orig=View.parse(base.source), revised=View.parse(next.source);
    if(JSON.stringify(integrity(orig))!==JSON.stringify(integrity(revised)))return "Protected content changed";
    for (const el of orig.querySelectorAll("[id]")) if(el.id && !revised.getElementById(el.id)) return "Anchor target lost";
    for (const rule of ["contrast","fixed","small","alt","hierarchy","links","actions","palette","motion"]) {
      const count=r=>r.issues.find(i=>i.id===rule)?.evidence.length || 0;
      if(count(next)>count(base)) return "More "+Quality.byId[rule].title.toLowerCase();
    }
    if(diff.added.length) return "New finding · "+diff.added[0].title;
    return "";
  }

  async function redesign(report,mode,single,options={}) {
    const limit=Math.min(5,Math.max(1,Math.floor(+options.limit || 3)));
    let best=report, cursor=report, steps=[], previousLoss=Infinity;
    const seen=new Set([report.source]);
    const theme=options.style || report.context.recommended;
    const config={...options,style:theme};
    const plan=Design.plan(report,mode,single,config);
    if (!plan.selected.length && !plan.compose || report.cssOnly && /@import\b/i.test(report.source)) return report;
    const loss=page=>page.issues.reduce((n,row)=>n+row.weight,0);
    for(let pass=0;pass<limit;pass++) {
      let source;
      const useTarget=pass>0;
      if(report.cssOnly) {
        if(pass)break;
        source=StylesOnly.process(report.source,plan.selected.map(i=>i.id));
      } else if(!useTarget) {
        source=Design.transform(report,mode,single,config);
      } else {
        // First correct new conflicts using current measurements, without reapplying the whole theme.
        const pending=cursor.issues.filter(i=>
          !report.issues.some(r=>r.id===i.id) || plan.selected.some(r=>r.id===i.id) ||
          i.evidence.length>(report.issues.find(r=>r.id===i.id)?.evidence.length || 0));
        const only=pending.filter(i=>Design.canFix(cursor,i)).map(i=>i.id);
        if(!only.length || previousLoss<=loss(cursor)) {
          // A rejected composition may still have useful independent repairs.
          if(best!==report || !plan.compose || single) break;
          cursor=report;
          source=Design.transform(report,mode,null,{...config,targeted:true,restyle:false});
        } else {
          previousLoss=loss(cursor);
          source=Design.transform(cursor,"smart",null,{...config,only,targeted:true,restyle:false});
        }
      }
      if(seen.has(source)) break;
      seen.add(source);
      let next;
      try {
        next=report.cssOnly?StylesOnly.process(source):await Audit.analyze(source,report.context.brief);
        const diff=verify(report,next);
        const blocked=regression(report,next);
        const step={iteration:pass+1,total:next.total,added:diff.added.map(r=>r.id),resolved:diff.resolved.map(r=>r.id),
          open:diff.pending.map(r=>r.id),reason:blocked};
        const better=next.total>best.total || next.total===best.total && loss(next)<loss(best);
        if (!blocked && better && (!single || diff.resolved.some(r=>r.id===single) || next.issues.find(i=>i.id===single)?.evidence.length<report.issues.find(i=>i.id===single)?.evidence.length)) {
          best=next;
          step.accepted=true;
        } else if(!blocked) step.reason="No net improvement";
        steps.push(step);
        cursor=next;
        if(!next.issues.length && best===next)break;
      } catch(error) {
        steps.push({iteration:pass+1,reason:error.message});
        break;
      }
    }
    return {...best,steps,direction:best===report?report.direction:theme,mode};
  }
  return {analyze,redesign,verify,regression};
})();
