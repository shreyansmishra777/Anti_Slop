"use strict";

const Audit = (() => {
  const emoji = /\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?(?:\u200D\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?)*/gu;
  const hype = /\b(revolutionary|seamless(?:ly)?|cutting[- ]edge|game[- ]changing|world[- ]class|unparalleled|groundbreaking|best[- ]in[- ]class|next[- ]gen(?:eration)?|innovative|state[- ]of[- ]the[- ]art|disruptive|best[- ]ever|next[- ]level|future[- ]proof|unmatched|exceptional|incredible|effortlessly)\b/i;
  const vague = /^(welcome\b|(?:unlock|transform|reimagine|elevate|empower|supercharge|unleash|discover the future|experience the future)\b|the future\b|take .*next level|next[- ]gen|build better|work smarter|dream bigger|achieve more|do more|all[- ]in[- ]one solution|revolutioni[sz]e|power your|simplify your life|make (?:it|more) happen|the smarter way|anything is possible|designed for you|your (?:success|future|journey)|(?:a )?new era|one platform|everything you need|experience excellence|grow your business|innovation (?:meets|for)|better starts|beyond limits)/i;
  const heroSelector = '[class*="hero" i],#hero,.intro,.banner,[data-hero]';
  const actionSelector = 'a[href],button,[role="button"],input[type="submit"],input[type="button"]';
  const cardSelector = '.card,article,[class*="-card"],[class*="card-"],.feature';
  const generic = /lorem ipsum|insert (?:text|heading|description) here|your (?:text|title) here/i;
  const cssGradient = /gradient\(/i;
  const text = el => (el?.textContent || "").replace(/\s+/g," ").trim();
  const clean = value => value.replace(new RegExp(hype.source + "[ ,]*","gi"),"").replace(/\ban (?=[bcdfghjklmnpqrstvwxyz])/gi, word => word[0] + " ").replace(/\s+/g," ").trim();
  const rgba = value => (value?.match(/[\d.]+/g) || []).map(Number);
  const solid = color => /^rgb\(/.test(color);
  const bright = color => {
    const rgb = rgba(color).slice(0,3);
    return solid(color) && Math.max(...rgb) - Math.min(...rgb) >= 95;
  };
  const protectedColor = '[role=status],[role=alert],[role=meter],[role=progressbar],[role=img],svg,canvas,.chart,.legend,.status,.success,.warning,.error,.danger,.positive,.negative,[data-status],[data-series]';
  function hue(color) {
    const [r,g,b]=rgba(color);
    const top=Math.max(r,g,b), delta=top-Math.min(r,g,b);
    return (360+60*(top===r?(g-b)/delta:top===g?2+(b-r)/delta:4+(r-g)/delta))%360;
  }
  function violet(image) {
    return (image.match(/rgba?\([^)]+\)/g) || []).some(color => {
      const [r,g,b] = rgba(color);
      return b > g + 22 && r > g + 10 && b >= r * .84;
    });
  }
  function contrast(a,b) {
    const luminance = color => rgba(color).slice(0,3).reduce((sum,value,i) => {
      const v = value / 255;
      return sum + [.2126,.7152,.0722][i] * (v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
    }, .05);
    const ratio = luminance(a) / luminance(b);
    return Math.max(ratio, 1 / ratio);
  }
  function backdrop(el, get) {
    while (el) {
      const style = get(el);
      if (style.backgroundImage !== "none" || Number(style.opacity) < 1) return null;
      if (solid(style.backgroundColor)) return style.backgroundColor;
      if (style.backgroundColor !== "rgba(0, 0, 0, 0)") return null;
      el = el.parentElement;
    }
    return "rgb(255, 255, 255)";
  }
  function glow(value) {
    return value.split(/,(?![^(]*\))/).some(shadow => {
      const [x,y,blur] = (shadow.match(/-?[\d.]+px/g) || []).map(parseFloat);
      return blur >= 36 || (blur >= 10 && Math.abs(x) + Math.abs(y) <= 5);
    });
  }
  function purpose(doc, hero) {
    const sources = [...hero.querySelectorAll("p,.subheading,.subtitle,.lead"), doc.querySelector('meta[name="description"]'),...hero.querySelectorAll("h2")];
    for (const node of sources) {
      if (!node || node.closest("nav,footer,blockquote,.badge,.card,form")) continue;
      const line = clean(node.content || text(node)).split(/[.!?]\s/)[0].replace(/[.!]$/, "");
      if (line.length < 16 || line.length > 146 || vague.test(line) || generic.test(line) || /[%$₹]|\d{2}|testimon|trusted by|customers love|\b(never|cannot|not|unavailable|without|won't|can't)\b/i.test(line)) continue;
      const verb = /^(?:track|manage|plan|organize|send|schedule|collect|book|shop|design|build|create|find|buy|compare|store|monitor|share|review|sell|automate|assign|coordinate|publish|edit|record|collaborate|browse|order|analyze|connect|turn|keep|run|reserve|hire|repair|explore|learn|print|rent|pay|monitor|save|download|organise|discover|train|produce|write|ship|paint|prepare|measure|translate)\b/i;
      const task = line.match(/\b(?:to|you)\s+(.+)$/i)?.[1];
      const phrase = task && verb.test(task) ? task : line;
      if (verb.test(phrase) || /\b(?:workspace|dashboard|software|services|repairs|photography|collection|consulting|platform|store|app|management|invoices|projects|planner|design studio|provider|studio|restaurant|marketplace|delivery|hotel|workshop|bakery|handmade|designers?|classes|tutoring)\b/i.test(phrase)) {
        return {title: phrase[0].toUpperCase() + phrase.slice(1), source: +node.getAttribute("data-as-pos"),
          lead:line, standalone:phrase===line || /^an? (workspace|platform|app|tool|solution|dashboard) to /i.test(line)};
      }
    }
    return null;
  }
  function describe(el) {
    const name = el.id ? "#" + el.id : el.localName + [...el.classList].slice(0,2).map(c => "." + c).join("");
    return name.slice(0,70);
  }
  function inspect(doc, width, matches, context, sourceElements) {
    const view = doc.defaultView;
    const get = (el, pseudo = null) => view.getComputedStyle(el,pseudo);
    const query = s => [...doc.body.querySelectorAll(s)];
    const index = el => Number(el.getAttribute("data-as-pos"));
    function flag(id, el, detail, pseudo = "") {
      if (!matches.has(id)) matches.set(id, new Map());
      const group = matches.get(id);
      const pos = index(el);
      const key = pos + pseudo;
      if (!group.has(key)) group.set(key, {pos, pseudo, label: describe(el) + pseudo, detail: String(detail).slice(0,120), widths: []});
      const row = group.get(key);
      if (id === "spacing") {
        row.values ??= {};
        row.values[width] = spacing(get(el));
      }
      if (id === "contrast") row.background = backdrop(el,get);
      if (id === "palette") row.fill = bright(get(el).backgroundColor);
      if (!row.widths.includes(width)) row.widths.push(width);
    }
    const visible = el => {
      const style = get(el);
      return style.visibility === "visible" && style.opacity !== "0" && !!el.getClientRects().length;
    };
    const nodes = [doc.documentElement,doc.body,...query("*")].filter(visible);
    const heading = query("h1").find(visible);
    const hero = heading?.closest('section.hero,header.hero,#hero,[data-hero],.hero,.banner,.intro') ||
      heading?.parentElement?.closest(heroSelector) || heading?.closest("section,header") || heading?.parentElement || doc.body;
    if (!context.category) {
      Object.assign(context,Profile.infer(doc,context.brief));
      context.hero = index(hero);
      const supplied=(context.brief.business||"").trim();
      context.purpose = supplied && supplied.length<=160 && !vague.test(supplied) && !hype.test(supplied) &&
        !generic.test(supplied) && !/[<>]/.test(supplied) && supplied.split(/\s+/).length>=3 ?
        {title:supplied,source:-1,provided:true}:purpose(doc,hero);
      context.title = doc.title || text(heading).slice(0,70) || "Untitled page";
      context.hasContent = !!doc.body.innerText.trim() || nodes.some(el=>el.matches("img,video,canvas,svg,input,button"));
    }
    // Compare the same controls at the same widths, even when surrounding wrappers change.
    const visibleControls=query('a,button,input,textarea,select,summary,[role="button"]').map(el=>{
      if(!visible(el)) return 0;
      for(let n=el;n;n=n.parentElement) if(get(n).opacity==="0") return 0;
      const rect=el.getBoundingClientRect();
      if(rect.width<1||rect.height<1) return 0;
      return Math.min(24,rect.width,rect.height);
    });
    const protectedText=nodes.filter(el=>el.matches("h1,h2,h3,h4,p,li,blockquote,td,dd,figcaption,label,legend") && !el.matches(".badge,.pill,.kicker,.eyebrow")).map(el=>el.localName);
    const overflowCount=Math.max(0,doc.documentElement.scrollWidth-doc.documentElement.clientWidth);
    const clipped=nodes.filter(el=>/hidden|clip/.test(get(el).overflowY) && el.scrollHeight>el.clientHeight+3 && text(el)).length;
    const artwork=nodes.filter(el=>el.closest(protectedColor+",picture,.swatch,.product-image,.product-photo,[itemprop=image]") ||
      /url\(/.test(get(el).backgroundImage)).map(el=>get(el).backgroundImage).filter(value=>value!=="none").sort();
    context.guards.push({visibleControls,protectedText,overflowCount,clipped,artwork});
    context.measurements.push(Metrics.measure(doc,nodes,get,backdrop,contrast,vague,sourceElements));
    const gradients = [], pills = [], centered = [], accents = [], irregular = [], icons = [], loops = [];
    const families = new Map(), labels = new Set(), cards = new Map();
    const actions = [];
    let lastLevel = 0;
    const overflow = doc.documentElement.scrollWidth > doc.documentElement.clientWidth + 3;
    const scanEffects = (el, style, pseudo = "") => {
      const image = style.backgroundImage;
      const artwork=el.closest(protectedColor+",picture,.swatch,.product-image,.product-photo,[itemprop=image]") || /url\(/.test(image);
      const clipped = style.backgroundClip.includes("text");
      if (!artwork && cssGradient.test(image)) {
        if (clipped) flag("gradient-text",el,image,pseudo);
        else gradients.push({el,pseudo,image});
      }
      if (!artwork && (glow(style.boxShadow) || glow(style.textShadow) || /drop-shadow/.test(style.filter) && glow(style.filter))) {
        flag("glow",el,[style.boxShadow,style.textShadow,style.filter].filter(v=>v!=="none").join(" "),pseudo);
      }
      const ornament = pseudo ? /^(""|'')$/.test(style.content) :
        !text(el) && !el.childElementCount && el.matches("div,span,i,b,aside") && !el.matches("[role],[tabindex],[onclick]");
      if (!artwork && ornament && (/blur\(/.test(style.filter) || /radial-gradient/.test(image) ||
          /blob|orb|gloss|glow/i.test(el.getAttribute("class") || "") && /absolute|fixed/.test(style.position) &&
          parseFloat(style.borderRadius) >= 30)) {
        flag("blob",el,style.filter === "none" ? "Empty decorative layer" : style.filter,pseudo);
      }
      if (style.animationName !== "none" && style.animationPlayState !== "paused" && !el.closest('[role="progressbar"],progress,.loading,.spinner,[aria-busy="true"]')) {
        if (/bounce|bobbing|jiggle|float|wiggle|^hop$/i.test(style.animationName)) flag("motion",el,style.animationName,pseudo);
        else if (style.animationIterationCount.includes("infinite")) loops.push({el, pseudo, name:style.animationName});
      }
    };
    for (const el of nodes) {
      const s = get(el);
      const rect = el.getBoundingClientRect();
      const own = [...el.childNodes].filter(n=>n.nodeType===3).map(n=>n.data).join(" ").trim();
      const size = parseFloat(s.fontSize);
      const radius = parseFloat(s.borderTopLeftRadius);
      const isPill = radius >= 40 || radius > 12 && radius >= rect.height / 2 - 1;
      const isControl = el.matches(actionSelector);
      const filled = solid(s.backgroundColor) || cssGradient.test(s.backgroundImage);
      scanEffects(el,s);
      for (const pseudo of ["::before","::after"]) {
        const style = get(el,pseudo);
        if (style.content !== "none" && style.content !== "normal" && style.display !== "none") scanEffects(el,style,pseudo);
      }
      if (isPill && rect.width > rect.height * 1.3 && (isControl || filled || el.matches(cardSelector))) pills.push(el);
      const navControl = el.closest('nav,[role="navigation"]') && el.closest(actionSelector);
      if (own && el.closest('nav,[role="navigation"]') && own.match(emoji) &&
          (own.replace(emoji,"").trim() || navControl && text(navControl).replace(emoji,"").trim())) {
        flag("emoji",el,own);
      }
      if (heading && (heading.compareDocumentPosition(el) & 2) && !el.closest("nav,a,button,form") &&
          el.matches("span,div,small,p,b,strong,label,em") && !el.querySelector("section,article,img,picture,nav,h2,h3") &&
          (isPill || el.matches('.badge,.pill,.kicker,.eyebrow')) && text(el).length < 75 &&
          /introducing|new\b|future|powered|welcome|next[- ]gen|revolution|just launched|#1\b|now live/i.test(text(el)) &&
          !el.querySelector(actionSelector + ",input,select,textarea")) flag("badge",el,text(el));
      if (own && hype.test(own) && !el.closest("blockquote,q,pre,code,textarea")) flag("hype",el,own);
      if (own && generic.test(own)) flag("placeholder",el,own);
      if (own && el.matches("h1,h2,h3,p,section,article,div,blockquote") && s.textAlign.includes("center")) centered.push(el);
      const surface = isControl ? backdrop(el.parentElement,get) : null;
      const prominent = cssGradient.test(s.backgroundImage) || bright(s.backgroundColor) ||
        (solid(s.backgroundColor) && (!surface || contrast(s.backgroundColor,surface) >= 1.5));
      if (isControl && hero.contains(el) && !el.closest("nav,footer,article,.card,form,table,[role=toolbar]") && prominent) {
        actions.push(el);
      }
      if (el.matches('blockquote,.testimonial,.review,[class*="testimonial-"]') && text(el).length > 12 &&
          !el.matches("[cite]") && !el.querySelector('cite,a[href],.author,[itemprop="author"]') && !/[—–]\s*\w+/.test(text(el))) flag("reviews",el,text(el));
      if (!el.closest("nav,table,[role=table]") && el.matches(".stats,.stat-banner,.metrics,.statistics,[class*='stats-'],section,aside") &&
          (text(el).match(/\d[\d,.]*\s*(?:[%+]|[kKmMbB]\b|users|clients|customers|teams)/gi) || []).length >= 2 &&
          !el.querySelector("cite,a[href],.source") && !/source|as of|survey/i.test(text(el))) flag("stats",el,text(el));
      if (own && !el.closest("table,nav,blockquote,[role=grid],.dashboard,figure") &&
          /\b\d[\d,.]*\s*[kmb]?\+?\s+(?:happy |active |satisfied )?(?:users|clients|customers|teams|companies|businesses|downloads|members)\b|\d+% (?:satisfaction|uptime|faster|more|of (?:users|customers))/i.test(own) &&
          !el.closest("cite,[data-source]") && !el.querySelector("cite,.source,a[href]") &&
          !el.parentElement.querySelector(":scope > cite,:scope > .source") && !/source|as of|survey/i.test(own)) flag("stats",el,own);
      if (el.matches("div,section,header,main,footer,article,p,h1,h2,h3,nav,button,a,aside,ul,form,input,select,textarea")) {
        const off = spacing(s);
        if (off.length) irregular.push({el,off});
      }
      if (own) {
        const family = s.fontFamily.split(",")[0].replace(/["']/g,"").trim();
        if (!families.has(family)) families.set(family,el);
        if (size < 13 && size > 0 && (s.textTransform === "uppercase" || /^[A-Z0-9\s./-]{4,}$/.test(own))) flag("caps",el,size+"px · "+own);
        else if (size > 0 && size < 12) flag("small",el,size+"px");
        const bg = backdrop(el,get);
        const fill=s.webkitTextFillColor || s.color;
        if (bg && solid(fill) && !s.backgroundClip.includes("text")) {
          const ratio = contrast(fill,bg);
          if (ratio < (size >= 24 || size >= 18.66 && +s.fontWeight >= 700 ? 3 : 4.5)) flag("contrast",el,ratio.toFixed(2)+" to 1 on "+bg);
        }
      }
      const cardIcon = el.closest(cardSelector) && rect.width >= 16 && rect.width <= 96 &&
        Math.abs(rect.width-rect.height)<=4 && (/^[\p{S}\uFE0F]{1,4}$/u.test(own) || el.querySelector(":scope > svg"));
      if ((cardIcon || el.matches(".icon,.icon-box,.icon-wrapper,[class*='-icon'],[class^='icon-']")) && !isControl &&
          (filled || s.borderTopStyle !== "none" || s.boxShadow !== "none")) icons.push(el);
      if (el.matches("p") && own.length>25 && !el.closest(cardSelector+",nav,footer,blockquote,form")) {
        const copy=text(el).toLowerCase();
        if(cards.has(copy)) flag("repeated",el,"Repeated description · "+copy);
        cards.set(copy,el);
      }
      if (el.matches(cardSelector)) {
        const name=text(el.querySelector("h2,h3,h4"));
        if (/^(feature|card|solution|service|powerful|easy|fast|amazing|simple|innovative|secure)(\s+\d+)?[.!]?$/i.test(name)) flag("cards",el,"Generic name · "+name);
        const copy = text(el.querySelector("p")) || text(el);
        if (generic.test(copy) || /^(?:feature|card|service|solution|powerful|fast|easy|secure|simple|innovative|amazing)(?: \d+)?[.!]?$/i.test(copy)
           || !copy && !el.querySelector("img,video,a,button,input,svg")) flag("cards",el,copy || "Empty card");
        if (copy.length >= 8 && cards.has(copy)) {
          flag("cards",cards.get(copy),"Duplicate · "+copy);
          flag("cards",el,"Duplicate · "+copy);
        }
        cards.set(copy,el);
      }
      if (!el.closest(protectedColor) && !s.backgroundClip.includes("text")) {
        const color = bright(s.backgroundColor) ? s.backgroundColor : own && bright(s.color) ? s.color : null;
        if (color) accents.push({el,color,hue:hue(color)});
      }
      if (overflow && rect.right > doc.documentElement.clientWidth + 3 && rect.width > 100 && !el.closest("svg,pre") &&
          !/absolute|fixed/.test(s.position) && !el.matches("html,body")) flag("fixed",el,Math.round(rect.width)+"px wide in "+width+"px");
      if (el.matches("img:not([alt])")) flag("alt",el,el.getAttribute("src") || "Image");
      if (el.matches("a,button") && /^(click here|learn more|read more|go|more|explore|discover|try now|start now|find out more|see more)$/i.test(text(el)) && !el.getAttribute("aria-label")) flag("links",el,text(el));
      if (/^H[1-6]$/.test(el.tagName)) {
        const level = +el.tagName[1];
        if (level === 1 && el !== heading || level > lastLevel + 1) flag("hierarchy",el,text(el));
        if (labels.has(text(el).toLowerCase())) flag("repeated",el,text(el));
        labels.add(text(el).toLowerCase());
        lastLevel = level;
      }
    }
    if (!heading || !text(heading) || vague.test(text(heading)) || /^(?:the ultimate solution|a better way|everything you need|your journey starts here)[.!]?$/i.test(text(heading))) {
      flag("headline",heading || doc.body,heading ? text(heading) : "No visible h1");
    }
    if (!doc.querySelector('meta[name="viewport" i][content*="device-width" i]')) flag("viewport",doc.documentElement,"Missing device-width");
    for (const {el,pseudo,image} of gradients) {
      if (violet(image) && (gradients.length >= 2 || el.matches("body,main,section,header,"+heroSelector) || pseudo)) flag("purple",el,image,pseudo);
      else if (gradients.length >= 4) flag("gradient",el,image,pseudo);
    }
    if (centered.length >= 3 || centered.filter(el=>text(el).length > 80).length >= 2) {
      centered.forEach(el=>flag("center",el,text(el)));
      for (const el of new Set(actions.map(action=>action.parentElement))) {
        if (get(el).justifyContent==="center") flag("center",el,"Centered action group");
      }
    }
    if (actions.length >= 2) actions.forEach(el=>flag("actions",el,text(el) || el.value));
    if (pills.length >= 2) pills.forEach(el=>flag("radius",el,get(el).borderTopLeftRadius));
    if (irregular.reduce((n,item)=>n+item.off.length,0) >= 3) irregular.forEach(({el,off})=>flag("spacing",el,off.map(([name,n])=>name+" "+n+"px").join(" · ")));
    if (icons.length >= 2) icons.forEach(el=>flag("icons",el,get(el).backgroundColor));
    if (loops.length >= 2) loops.forEach(({el,pseudo,name})=>flag("motion",el,name,pseudo));
    const hues=[];
    for (const a of accents) {
      if (!hues.some(h=>Math.min(Math.abs(a.hue-h),360-Math.abs(a.hue-h))<32)) hues.push(a.hue);
    }
    if (hues.length>=3) accents.forEach(({el,color})=>flag("palette",el,color));
    if (families.size >= 4) families.forEach((el,name)=>flag("fonts",el,name));
    if (heading && (parseFloat(get(heading).fontSize) < 1.55 * parseFloat(get(doc.body).fontSize) ||
        matches.has("hype") && gradients.length >= 2 && get(heading).fontFamily===get(doc.body).fontFamily &&
        (parseFloat(get(heading).letterSpacing)||0)===0)) {
      flag("fonts",heading,get(heading).fontFamily);
    }
  }
  function spacing(s) {
    return ["margin-top","margin-bottom","padding-top","padding-right","padding-bottom","padding-left","row-gap","column-gap"]
      .map(key=>[key,parseFloat(s.getPropertyValue(key))])
      .filter(([,n]) => Number.isInteger(n) && n >= 5 && n <= 96 && n % 4);
  }
  async function analyze(source,brief={}) {
    const doc = View.parse(source);
    const matches = new Map(), context = {measurements:[],guards:[],brief}, limitations = [];
    if (doc.querySelector('link[rel~="stylesheet" i]') || [...doc.querySelectorAll("style")].some(s=>/@import\b/.test(s.textContent))) limitations.push("External stylesheets were blocked. Upload companion CSS.");
    if (doc.querySelector('script,iframe,object,embed,[onclick]')) limitations.push("Dynamic content and scripts were excluded.");
    if (doc.querySelector("img[src]:not([src^='data:']),video,source") || /url\(\s*['"]?(?!data:)[\w/.]/i.test(source.replace(/url\(\s*['"]?data:[^)]+\)/gi,""))) limitations.push("Linked media or fonts may be missing.");
    const sourceElements = View.elements(doc);
    const preview = await View.measure(doc,(page,width)=>inspect(page,width,matches,context,sourceElements));
    if (!context.hasContent) throw Error("No visible static content was found. Provide rendered HTML with its CSS.");
    if (!context.purpose && matches.has("headline")) limitations.push("Confirm the product purpose before rewriting its headline.");
    const metrics = Metrics.summarize(context.measurements);
    return {source:View.html(doc),preview,context,...Quality.score(matches,limitations,metrics)};
  }
  return { analyze, text, emoji, clean, hype, vague, spacing, heroSelector, actionSelector, cardSelector, protectedColor, contrast, violet, glow };
})();
