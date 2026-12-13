"use strict";

// The same rubric runs on each rendered document without access to redesign state.
const Metrics = (() => {
  const rubric = [
    ["Heading emphasis", 0, 10, "Use a clear size or weight change between the page title and body."],
    ["Section hierarchy", 0, 10, "Make section headings distinct from body text and subordinate to the page title."],
    ["Descriptive title", 3, 5, "Name a specific task or subject in the visible heading."],
    ["Supporting information", 3, 6, "Add concrete details beyond the headline. Repeated wording earns no extra credit."],
    ["Useful labels", 3, 4, "Use distinct action labels, destinations and section names."],
    ["Reading size", 2, 5, "Check the size of normal reading text, especially on phones."],
    ["Line spacing", 2, 5, "Give paragraphs breathing room relative to their type size."],
    ["Line length", 2, 5, "Constrain long lines without squeezing text into narrow columns."],
    ["Side margins", 1, 7, "Keep readable space between text and both viewport edges."],
    ["Grouping", 1, 7, "Keep related headings and paragraphs close, with more space between topics."],
    ["Responsive fit", 1, 6, "Avoid clipped text and horizontal page overflow at every width."],
    ["Page structure", 5, 4, "Provide a page title, language, main landmark and one visible h1."],
    ["Control usability", 5, 6, "Name controls and give standalone targets room for touch."],
    ["Contrast coverage", 4, 6, "Use readable text against backgrounds that can be measured."],
    ["Visual stability", 7, 5, "Keep primary content visible and avoid ongoing motion across reading areas."],
    ["Surface separation",4,4,"Make actions distinguishable from surrounding surfaces. Avoid relying on color alone."],
    ["Component rhythm",6,5,"Use consistent type, padding and corner treatment for controls with similar roles."]
  ];
  const clamp = value => Math.min(1,Math.max(0,value));
  const ramp = (value,low,high) => clamp((value-low)/(high-low));
  const average = (values,empty=0) => values.length ? values.reduce((sum,n)=>sum+n,0)/values.length : empty;
  const words = value => new Set((value.toLowerCase().match(/[\p{L}\p{N}]+/gu) || [])
    .filter(word=>! /^(a|an|and|at|be|by|for|from|in|is|it|of|on|or|our|the|to|we|with|you|your|better|more|great|amazing|future|everything|today|best|new|solution|solutions|next|level|easy|simple|powerful|modern|world)$/i.test(word)));
  function measure(doc, nodes, get, backdrop, contrast, vague, sourceElements) {
    const visible = selector=>nodes.filter(el=>el.matches(selector));
    const title = visible("h1")[0];
    const titles = visible("h2,h3");
    const reading = visible("p,li,dd,td,blockquote,figcaption,article,section,div,main,body")
      .filter(el=> !el.closest("nav,footer,button,aside[aria-hidden=true]") &&
        (el.matches("p,dd,td,figcaption") || !el.querySelector("p,div,h1,h2,h3,li,table,section,article,ul,ol")) &&
        el.innerText?.trim().length >= 12 && el.getBoundingClientRect().height>0);
    const font = el=>parseFloat(get(el).fontSize);
    const bodySize = average(reading.map(font),font(doc.body)) || 16;
    const headingSize = title ? font(title) : 0;
    const weight = title ? clamp((Number(get(title).fontWeight)-400)/300) : 0;
    const emphasis = ramp(headingSize/bodySize,1.45,2.65)*.8 + weight*.2;
    const controls = visible('a[href],button,[role=button],input,select,textarea');
    const hierarchy = average(titles.map(el=>{
      const ratio = font(el)/bodySize;
      const distinction = ramp(ratio,1,1.5)*.7 + ramp(Number(get(el).fontWeight),400,700)*.3;
      return distinction*ramp(headingSize/font(el),1,1.55);
    }), title && (reading.length || controls.length) ? .45 : 0);
    const headline = title?.innerText.trim() || "";
    const topic = words(headline);
    const specificity = clamp(topic.size/4) * (vague.test(headline) ? .25 : 1);
    const details = new Set();
    for (const el of reading) {
      for (const word of words(Audit.clean(el.innerText))) if (!topic.has(word)) details.add(word);
    }
    const links = visible("a[href],button,[role=button],input[type=submit]");
    const name = el=> (el.getAttribute("aria-label") || el.innerText || el.value || el.querySelector("img")?.alt || "").trim();
    const destinations = new Set();
    const labels = new Set();
    let useful = 0;
    for (const el of [...links,...titles]) {
      const label = name(el).toLowerCase();
      if (!words(label).size || labels.has(label) || /^(more|click|click here|learn more|go|ok|read more|get started|submit|features|here)$/.test(label)) continue;
      labels.add(label);
      // The preview neutralizes URLs. Inspect the corresponding original attribute without navigating.
      if (el.matches("a[href]")) {
        const href = sourceElements[Number(el.getAttribute("data-as-pos"))]?.getAttribute("href")?.trim();
        if (!href || destinations.has(href) || /^javascript:/i.test(href)) continue;
        if (href.startsWith("#") && !doc.getElementById(href.slice(1))) continue;
        destinations.add(href);
      }
      useful++;
    }
    const labelQuality = useful/Math.max(1,links.length+titles.length);

    const viewport = doc.documentElement.clientWidth;
    // A form can have a title and short labels with no prose. Inspect its actual text.
    const copy = reading.length ? reading : visible("label,button,summary").filter(el=>el.innerText.trim());
    const samples = copy.map(el=>{
      const s = get(el);
      const rect = el.getBoundingClientRect();
      const size = font(el) || 1;
      const leading = parseFloat(s.lineHeight)/size || 1.2;
      const chars = rect.width/(size*.51);
      return {
        size:ramp(size,13,17)*ramp(size,32,22),
        leading:ramp(leading,1.18,1.55)*ramp(leading,2.3,1.8),
        measure:reading.length ? ramp(chars,12,30)*(el.innerText.trim().length<=76 ? 1 : ramp(chars,112,72)) : .5
      };
    });
    const blocks = [...copy,...titles,...(title?[title]:[])];
    const gutters = average(blocks.map(el=>{
      const rect = el.getBoundingClientRect();
      return ramp(Math.min(rect.left,viewport-rect.right),8,Math.min(48,viewport*.06));
    }));
    const spaces = [];
    const ordered = nodes.filter(el=>el.matches("h1,h2,h3,p,form") && el.innerText.trim());
    for (let i=1;i<ordered.length;i++) {
      const el=ordered[i], prev=ordered[i-1];
      const box = el.getBoundingClientRect(), prior = prev.getBoundingClientRect();
      if (box.top<prior.bottom-1 || box.left>=prior.right || prior.left>=box.right) continue;
      const gap = (box.top-prior.bottom)/bodySize;
      const newTopic = el.matches("h2,h3");
      spaces.push(newTopic ? ramp(gap,.6,2) : ramp(gap,.28,1)*ramp(gap,4,1.8));
    }
    const fit = clamp(viewport/Math.max(viewport,doc.documentElement.scrollWidth)) *
      average(blocks.map(el=>{
        const style = get(el);
        const clippedX = /hidden|clip/.test(style.overflowX) && el.scrollWidth>el.clientWidth+2;
        const clippedY = /hidden|clip/.test(style.overflowY) && el.scrollHeight>el.clientHeight+2;
        return Number(!clippedX && !clippedY);
      }));
    const structure = [!!doc.title.trim(),!!doc.documentElement.lang,visible('main,[role=main]').length===1,visible("h1").length===1];
    const usability = average(controls.map(el=>{
      const box=el.getBoundingClientRect();
      const labelled = el.matches("input:not([type=submit]),select,textarea")
        ? el.labels?.length || el.getAttribute("aria-label") : name(el);
      const reference = el.getAttribute("aria-labelledby")?.split(/\s+/).some(id=>doc.getElementById(id)?.textContent.trim());
      const target = el.closest("p") && el.matches("a") ? 1 : ramp(Math.min(box.width,box.height),16,44);
      return (labelled || reference) ? .45 + .55*target : 0;
    }), reading.length ? .7 : 0);
    const coverage = average([...blocks,...links].map(el=>{
      const bg = backdrop(el,get);
      const style = get(el);
      if (!bg || !style.color.startsWith("rgb(") || style.backgroundClip.includes("text")) return 0;
      const threshold = font(el)>=24 || font(el)>=18.66 && +style.fontWeight>=700 ? 3 : 4.5;
      return ramp(contrast(style.webkitTextFillColor || style.color,bg),threshold-1,threshold+1);
    }));
    const separation = average(links.map(el=>{
      const s=get(el), bg=backdrop(el.parentElement,get);
      if (!bg || !s.color.startsWith("rgb(")) return 0;
      if (s.backgroundColor.startsWith("rgb(") && contrast(s.backgroundColor,bg)>=2) return 1;
      if (s.textDecorationLine.includes("underline") || s.borderTopStyle!=="none") return .9;
      return el.closest("nav") ? .8 : .45;
    }), coverage*.7);
    const kinds = new Map();
    for(const el of [...links,...titles,...reading]) {
      const s = get(el);
      const key=el.localName+"-"+!!el.closest("nav,footer")+"-"+!!el.closest("form");
      if (!kinds.has(key)) kinds.set(key,[]);
      kinds.get(key).push([s.fontFamily,s.fontSize,s.padding,s.borderRadius].join("/"));
    }
    const consistency=average([...kinds.values()].filter(a=>a.length>1).map(a=>1-(new Set(a).size-1)/a.length),.5);
    const animations = doc.getAnimations().filter(animation=>animation.effect?.getTiming().iterations===Infinity);
    const stability = blocks.length ? 1/(1+animations.length) : 0;
    return [
      emphasis,hierarchy,specificity,clamp(details.size/28),labelQuality,
      average(samples.map(s=>s.size)),average(samples.map(s=>s.leading)),average(samples.map(s=>s.measure)),
      gutters,average(spaces,.25),fit,average(structure.map(Number)),usability,coverage,stability,separation,consistency
    ];
  }
  function summarize(views) {
    return rubric.map(([label,group,max,advice],i)=>{
      const values = views.map(view=>view[i]);
      const fraction = (2*average(values)+Math.min(...values))/3;
      return {label,group,max,advice,points:Math.round(max*fraction),widths:values.map(v=>Math.round(v*max))};
    });
  }
  return {measure,summarize};
})();
