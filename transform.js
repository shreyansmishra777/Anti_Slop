"use strict";

const Design = (() => {
  const modes = {quick:"Quick Cleanup", smart:"Smart Redesign", full:"Full Transformation"};
  const tokens=Profile.tokens;
  const direct = el => [...el.childNodes].filter(n=>n.nodeType === Node.TEXT_NODE);
  const interactive = 'a,button,input,select,textarea,form,summary,details,video,audio,[tabindex],[role="button"],[contenteditable],[onclick]';
  function linkedDetail(card) {
    const paragraph = card.querySelector("p");
    const links = card.querySelectorAll('a[href^="#"]');
    if (!paragraph || paragraph.children.length || links.length !== 1) return null;
    const target = card.ownerDocument.getElementById(links[0].getAttribute("href").slice(1));
    if (!target?.matches("p,dd,li") || card.contains(target) || target.closest("[hidden],[aria-hidden=true],blockquote,form") ||
        target.children.length || target.style.display==="none") return null;
    const copy = Audit.text(target);
    if (copy.length<12 || copy.length>160 || Audit.hype.test(copy) || copy===Audit.text(paragraph)) return null;
    return {paragraph,copy};
  }
  function destination(el) {
    const ref=el.getAttribute("href");
    if (!ref?.startsWith("#") || el.children.length || el.hasAttribute("aria-label")) return "";
    const target=el.ownerDocument.getElementById(ref.slice(1));
    const title=Audit.text(target?.matches("h2,h3,h4")?target:target?.querySelector("h2,h3,h4"));
    return title && title.length<=48 && !Audit.hype.test(title) && !Audit.vague.test(title) ? title : "";
  }
  function canFix(report, issue) {
    if (issue.id==="links") {
      const elements=View.elements(View.parse(report.source));
      return issue.evidence.some(row=>destination(elements[row.pos]));
    }
    if (issue.id === "cards") {
      const elements=View.elements(View.parse(report.source));
      return issue.evidence.some(row=>linkedDetail(elements[row.pos]));
    }
    if (issue.mode === "review" || report.cssOnly && /@import\b/i.test(report.source)) return false;
    if (issue.id === "headline") {
      const target = View.elements(View.parse(report.source))[issue.evidence[0].pos];
      return !!report.context.purpose && target?.matches("h1") && !target.querySelector(interactive + ",img,svg");
    }
    return true;
  }

  function plan(report, mode, single, options={}) {
    const selected = report.issues.filter(issue => !options.exclude?.includes(issue.id) && (!options.only || options.only.includes(issue.id)) && canFix(report,issue) &&
      (single ? issue.id === single : mode !== "quick" || issue.mode === "quick"));
    const compose = !single && mode !== "quick" && !options.targeted && (options.restyle || selected.some(issue =>
      ["purple","gradient-text","gradient","center","fonts","palette","headline","actions","icons","blob","radius"].includes(issue.id)));
    return {selected,compose,mode};
  }
  function set(el, props) {
    for (const [key,value] of Object.entries(props)) el.style.setProperty(key,value,"important");
  }
  function transform(report, mode, single, options={}) {
    const doc = View.parse(report.source);
    const els = View.elements(doc);
    const {category, purpose} = report.context;
    const theme = tokens(report.context,options.style);
    const {selected,compose} = plan(report,mode,single,options);
    if (!selected.length && !compose) return report.source;
    let hero = els[report.context.hero];
    const pseudoRules = [];
    const iconPositions = new Set(selected.find(item=>item.id==="icons")?.evidence.map(row=>row.pos));
    function style(el, props, pseudo) {
      if (!pseudo) return set(el,props);
      const key = /^r\d+$/.test(el.dataset.antislopLayer||"") ? el.dataset.antislopLayer : "r" + els.indexOf(el);
      el.setAttribute("data-antislop-layer",key);
      const css = Object.entries(props).map(([prop,value])=>prop+": "+value+" !important;").join(" ");
      pseudoRules.push('[data-antislop-layer="'+key+'"]'+pseudo+" { "+css+" }");
    }
    const actions = [...hero.querySelectorAll(Audit.actionSelector)].filter(el=>!el.closest("nav,footer"));
    const competing = report.issues.find(issue=>issue.id==="actions")?.evidence.map(row=>els[row.pos]) || [];
    const candidates = competing.length ? competing : actions;
    const goal=(report.context.brief?.goal||"").toLowerCase().match(/[a-z]{3,}/g)||[];
    const match=el=>goal.filter(w=>(el.value||Audit.text(el)).toLowerCase().includes(w)).length;
    const preferred=goal.length && [...candidates].sort((a,b)=>match(b)-match(a))[0];
    const primary = preferred && match(preferred) ? preferred : candidates.find(el=>/start|sign up|buy|book|add to|create|try |request|shop|order|get (?:a |the )?quote/i.test(el.value || Audit.text(el))) || candidates[0];
    const button = el => set(el,{
      "background":el===primary ? theme.accent : theme.surface,
      "color":el===primary ? "#fff" : theme.ink,
      "-webkit-text-fill-color":"currentColor",
      "border":"1px solid "+(el===primary ? theme.accent : "#b6c2be"),
      "box-shadow":"none","text-shadow":"none","border-radius":theme.radius,
      "text-decoration":"none","font-weight":"600","max-width":"100%","white-space":"normal",
      "box-sizing":"border-box","line-height":"1.5","padding":"12px 20px","font-size":"16px"
    });
    for (const {id,evidence} of selected) {
      for (const row of evidence) {
        const el = els[row.pos];
        const apply = props => style(el,props,row.pseudo);
        switch (id) {
          case "gradient":
          case "purple": {
            const control = el.matches(Audit.actionSelector);
            apply({"background-image":"none","background-color":control ? theme.accent : theme.tint,
              color:control ? "#fff" : theme.ink});
            break;
          }
          case "gradient-text":
            apply({background:"none","background-clip":"border-box","-webkit-text-fill-color":"currentColor",color:theme.ink});
            break;
          case "glow":
            apply({"text-shadow":"none","box-shadow":"none"});
            if (/drop-shadow/.test(row.detail)) apply({filter:"none"});
            break;
          case "blob":
            apply({background:"#b6c6c3",filter:"none","box-shadow":"none","border-radius":"0",
              width:"100%",height:"1px",inset:row.pseudo?"0 0 auto":"auto 0 0",transform:"none","pointer-events":"none"});
            break;
          case "emoji":
            for (const node of direct(el)) {
              const next = node.data.replace(Audit.emoji,"");
              const link=el.closest(Audit.actionSelector);
              if (next.trim() || link && Audit.text(link).replace(Audit.emoji,"").trim()) node.data = next;
            }
            break;
          case "badge": {
            const label=doc.title.trim();
            const pitch=Audit.text(el).replace(Audit.emoji,"").trim();
            if (!el.id && !el.children.length && !el.matches(interactive) && !el.attributes.getNamedItem("role") &&
                /^(?:introducing the future|welcome to the future|just launched|new\s*[•·-]?\s*(?:ai[- ]powered|just launched)|next[- ]gen(?:eration)?|now live)[.!]*$/i.test(pitch) &&
                !doc.querySelector("script") && mode==="full" && !single) {
              el.remove();
              break;
            }
            if (/^(introducing the future|welcome to the future|just launched|new|new\s*[•·-]?\s*(?:ai[- ]powered|just launched)|now live|ai[- ]powered|next[- ]gen(?:eration)?)[.!]*$/i.test(pitch) && label && label.length<=90 && !Audit.hype.test(label) && !Audit.vague.test(label) &&
                !el.matches(interactive) && !el.children.length && !el.querySelector(interactive+",img,svg") && !/\d/.test(Audit.text(el))) {
              el.textContent=label;
              apply({background:"transparent","border-radius":"0",border:"none",padding:"0",color:theme.muted,
                "letter-spacing":"normal","font-size":"16px","font-weight":"500",margin:"0 0 12px",display:"block"});
            }
            break;
          }
          case "links": {
            const title=destination(el);
            if (title) el.textContent=title;
            break;
          }
          case "headline":
            if (purpose && el.matches("h1") && !el.querySelector(interactive+",img,svg")) {
              if(el.querySelector("[id],[aria-label],[role],picture,video") || /\d|[%₹$€]/.test(Audit.text(el))) break;
              el.textContent = purpose.title;
              const from = els[purpose.source];
              if (purpose.standalone && from?.matches("p") && !from.children.length) {
                const paragraph = Audit.clean(Audit.text(from));
                if (paragraph.startsWith(purpose.lead)) {
                  const rest = paragraph.slice(purpose.lead.length).replace(/^[.!?]\s*/, "");
                  if (rest) from.textContent = rest;
                }
              }
            }
            break;
          case "hype":
            if (!el.matches("script,style,textarea,pre,code,option") && !el.closest("[contenteditable],blockquote,.review,.testimonial")) {
              for (const node of direct(el)) {
                if (!Audit.hype.test(node.data)) continue;
                let value = Audit.clean(node.data);
                if (!value || !/[a-z]/i.test(value)) continue;
                if (/^[A-Z]/.test(node.data)) value = value[0].toUpperCase() + value.slice(1);
                node.data = (/^\s/.test(node.data) ? " " : "") + value + (/\s$/.test(node.data) ? " " : "");
              }
            }
            break;
          case "center":
            apply({"text-align":"start"});
            if (row.detail==="Centered action group") apply({"justify-content":"flex-start"});
            break;
          case "actions": button(el); break;
          case "spacing": {
            const ranges={390:"(max-width: 600px)",768:"(width > 600px) and (width < 960px)",1024:"(min-width: 960px)"};
            for (const [width,values] of Object.entries(row.values)) {
              const responsive=[];
              for (const [property,value] of values) {
                const rounded=4*Math.round(value/4)+"px";
                if (el.style.getPropertyValue(property) || View.widths.every(w=>row.values[w]?.some(([key,n])=>key===property && n===value))) {
                  apply({[property]:rounded});
                } else responsive.push(property+": "+rounded+" !important;");
              }
              if (responsive.length) {
                el.setAttribute("data-antislop-gap",row.pos);
                pseudoRules.push('@media '+ranges[width]+' { [data-antislop-gap="'+row.pos+'"] { '+responsive.join(" ")+' } }');
              }
            }
            break;
          }
          case "radius": apply({"border-radius":theme.radius}); break;
          case "fonts":
            apply({"font-family":el.matches("h1,h2,h3") ? theme.display : "system-ui,sans-serif"});
            if (el.matches("h1")) apply({"font-size":"clamp(32px,5vw,64px)","line-height":"1.08"});
            break;
          case "caps":
          case "small": apply({"font-size":"14px","text-transform":"none","letter-spacing":"normal"}); break;
          case "icons": apply({background:"transparent",border:"none","box-shadow":"none",padding:"0",color:theme.accent,width:"auto",height:"auto"}); break;
          case "cards": {
            const detail=linkedDetail(el);
            if (detail && /^(?:all the power you need|(?:all |everything )?(?:you need|you want)|lorem ipsum.*|insert (?:text|description) here|feature \d+|fast|simple|easy|powerful|built for you|generic description)[!.]?$/i.test(Audit.text(detail.paragraph))) detail.paragraph.textContent=detail.copy;
            break;
          }
          case "motion": apply({animation:"none"}); break;
          case "palette":
            if (iconPositions.has(row.pos) || el.closest(Audit.protectedColor)) break;
            if (el.matches("a") && !row.fill && !competing.includes(el)) apply({color:theme.accent,"text-decoration":"underline"});
            else if (el.matches(Audit.actionSelector)) button(el);
            else apply(row.fill ? {"background-color":theme.tint,color:theme.ink,"-webkit-text-fill-color":"currentColor"} : {color:theme.ink,"-webkit-text-fill-color":"currentColor"});
            break;
          case "fixed":
            apply({"max-width":"100%","min-width":"0","box-sizing":"border-box","overflow-wrap":"anywhere","white-space":"normal"});
            break;
          case "contrast":
            apply({color:Audit.contrast("rgb(255, 255, 255)",row.background) >= 4.5 ? "#fff" : "#000","-webkit-text-fill-color":"currentColor"});
            break;
          case "viewport": {
            const meta = doc.querySelector('meta[name="viewport" i]') || doc.createElement("meta");
            meta.name = "viewport";
            meta.content = "width=device-width, initial-scale=1";
            if (!meta.parentNode) doc.head.prepend(meta);
            break;
          }
        }
      }
    }
    if (pseudoRules.length) {
      const layer = doc.createElement("style");
      layer.textContent = "@layer {\n"+pseudoRules.join("\n")+"\n}";
      doc.head.prepend(layer);
    }
    if (compose) {
      if(mode==="full" && hero.matches("main,body") && !doc.querySelector("script,[onclick],[contenteditable]")) {
        const title=hero.querySelector(":scope > h1");
        if(title) {
          const group=[title];
          let n=title.nextElementSibling;
          while(n && n.matches("p,a,button,figure,picture,.actions,.buttons,.ctas") && !n.matches("[hidden]") && group.length<8) {
            group.push(n);
            n=n.nextElementSibling;
          }
          const children=[...hero.childNodes], first=children.indexOf(title),last=children.indexOf(group.at(-1));
          if (group.length>1 && !children.slice(first,last).some(el=>el.nodeType===3 && el.textContent.trim())) {
            const section=doc.createElement("section");
            section.setAttribute("data-hero","");
            title.before(section);
            section.append(...group);
            hero=section;
          }
        }
      }
      layout(doc,hero,theme,category,mode,button);
      if (mode==="full") Composition.arrange(doc,hero,theme,primary,button,report,els);
      for (const link of doc.querySelectorAll("a[href]")) {
        if (link.closest(Audit.protectedColor+",nav") || link.style.getPropertyPriority("background-color")==="important") continue;
        set(link,{color:theme.accent,"text-decoration":"underline","text-underline-offset":".18em"});
      }
    }
    return View.html(doc);
  }

  function layout(doc,hero,t,category,mode,button) {
    const full = mode==="full";
    const compact = t.name==="Technical";
    const editorial = t.name==="Editorial" || t.name==="Premium";
    const style = doc.createElement("style");
    // Generation uses trusted tokens only. Preserve the original selectors, IDs and DOM order.
    style.setAttribute("data-antislop-system","");
    doc.querySelector("head > style[data-antislop-system]")?.remove();
    style.textContent = [
      ":root { --as-ink:"+t.ink+"; --as-accent:"+t.accent+"; --as-muted:"+t.muted+"; --as-bg:"+t.background+"; --as-surface:"+t.surface+"; --as-border:"+t.border+"; --as-hover:"+t.hover+"; --as-focus:"+t.focus+"; --as-radius:"+t.radius+"; --as-unit:4px; }",
      "body { overflow-wrap:anywhere; }",
      "img, video, canvas { max-width:100%; }",
      "a:focus-visible, button:focus-visible, input:focus-visible { outline:3px solid currentColor; outline-offset:4px; }",
      "[data-as-grid] { display:grid !important; grid-template-columns:repeat(auto-fit,minmax(min(100%,240px),1fr)) !important; gap:24px !important; }",
      "[data-as-split] { display:grid !important; grid-template-columns:"+t.hero+" !important; align-items:center !important; gap:"+t.gap+"px !important; }",
      "[data-as-split] > * { min-width:0; }",
      "@media(max-width:800px) { [data-as-split] { grid-template-columns:minmax(0,1fr) !important; gap:28px !important; } }"
    ].join("\n");
    doc.head.append(style);
    const heading = hero.querySelector("h1");
    const all = selector => [...doc.body.querySelectorAll(selector)];
    const body = doc.body;
    set(body,{"font-family":t.body,"font-size":compact?"15px":"16px","line-height":"1.55",color:t.ink,"background-color":t.background});
    const alignSpacing = value => CSS.supports("padding","round(nearest, 5vw, 4px)") ?
      "round(nearest, "+value+", 4px)" : value;
    const inset = compact ? "24px" : alignSpacing("max(5%, calc((100% - "+t.width+") / 2))");
    const section = {"box-sizing":"border-box","max-width":"100%","padding-inline":inset};
    const headingStyle = {
      "font-family":t.display,"font-weight":String(t.weight),
      "line-height":"1.07","letter-spacing":t.tracking,
      "text-align":"start",color:t.ink,"-webkit-text-fill-color":"currentColor","text-wrap":"balance",
      "font-size":"clamp("+(compact?30:36)+"px,"+t.scale+"vw,"+Math.round(t.scale*13)+"px)",
      "margin":"0 0 20px","max-width":editorial ? "19ch" : "18ch"
    };
    if (heading) set(heading,headingStyle);
    if (!hero.matches("body,html,main")) {
      set(hero,{color:t.ink,"background-color":editorial?t.background:t.tint,"text-align":"start"});
      for (const p of hero.querySelectorAll("p")) {
        if (p.closest("figure,article,form,.card,aside")) continue;
        set(p,{"max-width":"54ch","font-size":"clamp(16px,1.8vw,20px)","line-height":"1.55",color:t.muted,margin:"0 0 24px","text-align":"start"});
      }
    }
    for (const el of all("progress, input[type=range], input[type=checkbox], input[type=radio]")) {
      set(el,{"accent-color":t.accent});
    }
    for (const el of all(".track > i, .progress-bar, .progress-fill")) {
      if (!el.closest(Audit.protectedColor)) set(el,{"background-color":t.accent});
    }
    for (const el of hero.querySelectorAll(Audit.actionSelector)) {
      if (!el.closest("nav,form,article,.card,figure,aside") && (el.matches("button,.btn,.button,.primary,.cta,[class*='btn'],[role='button']") || el.parentElement.matches(".actions,.buttons,.ctas"))) {
        button(el);
        set(el,{"display":"inline-block","margin":"4px 8px 4px 0"});
      }
    }
    const groups = new Map();
    for (const card of all(Audit.cardSelector)) {
      if (card.matches("p,a,span,li") || card.closest("figure,nav,form") || card.querySelector("h1")) continue;
      const parent = card.parentElement;
      groups.set(parent,(groups.get(parent)||0)+1);
      const flat = editorial || t.features==="grid" || t.features==="bands";
      set(card,{"background-color":flat ? "transparent" : t.surface, color:t.ink,
        "border-radius":flat?"0":t.radius, "box-shadow":"none","text-align":"start",
        border:flat ? "none" : "1px solid #d6deda","border-top":"1px solid #c5d1cd",
        padding:flat?"20px 0":"24px","min-width":"0","max-width":"100%","box-sizing":"border-box"});
      for (const block of card.querySelectorAll("h2,h3,h4,p")) set(block,{
        color:block.matches("p")?t.muted:t.ink,margin:"8px 0","text-align":"start","line-height":"1.45",
        "font-size":block.matches("p")?"16px":"20px"});
    }
    if (!full) return;
    set(body,{margin:"0"});
    for (const input of all("form input:is([type=text],[type=email],[type=search],[type=number],[type=tel],:not([type])), form textarea, form select")) {
      set(input,{"box-sizing":"border-box","max-width":"100%","min-width":"0","border-radius":t.radius,
        "background-color":t.surface,color:t.ink,"border":"1px solid #778581",padding:"12px","font-size":"16px"});
    }
    for (const submit of all("form button[type=submit],form input[type=submit]")) {
      if (!submit.disabled && !submit.matches("[aria-disabled=true]")) {
        set(submit,{background:t.ink,color:"#fff",border:"1px solid "+t.ink,"border-radius":t.radius,padding:"12px 16px","font-weight":"600"});
      }
    }
    for (const nav of all("body > nav,body > header > nav,main > nav")) {
      set(nav,{...section,"padding-block":"20px","flex-wrap":"wrap","row-gap":"12px",background:t.surface,
        "border-bottom":"1px solid #dfe5e3",color:t.ink});
      for (const a of nav.querySelectorAll("a")) {
        if (!a.matches(".primary,.button,.btn,.cta")) set(a,{color:t.ink,"text-decoration":"none","font-weight":"500"});
      }
    }
    for (const [group,count] of groups) {
      if (count>=2 && count===group.children.length && !group.matches("body,main,table,form")) {
        group.setAttribute("data-as-grid","");
        group.style.removeProperty("display");
        group.style.removeProperty("grid-template-columns");
      }
    }
    for (const el of all("body > section,main > section,body > footer")) {
      if (el===hero || el.matches("[hidden],.modal") || el.querySelector("h1")) continue;
      set(el,{...section,"padding-block":compact?"24px":"40px","text-align":"start"});
      for (const title of el.querySelectorAll(":scope > h2")) {
        set(title,{"font-size":compact?"24px":"clamp(26px,3vw,40px)","font-family":t.display,"line-height":"1.18",
          "letter-spacing":"-.03em",margin:"0 0 24px","font-weight":editorial?"400":"700","text-align":"start"});
      }
    }
    if (hero.matches("body,html,main") || !heading) return;
    set(hero,{...section,"padding-block":compact?"28px":alignSpacing("clamp(40px,6vw,88px)"),
      "min-height":"0",height:"auto","align-items":"start","justify-content":"start"});
    const children = [...hero.children].filter(child=>!child.hidden && child.style.display!=="none" && !child.matches("script,style"));
    const media = children.find(el=>el.matches("figure,picture,img,aside,video,.mockup,.preview,.visual,.hero-image,.dashboard"));
    const copy = children.find(el=>el.contains(heading));
    if (media && copy && copy!==media && children.length===2) {
      hero.setAttribute("data-as-split","");
      hero.style.removeProperty("display");
      hero.style.removeProperty("grid-template-columns");
      set(media,{margin:"0","max-width":"100%","box-sizing":"border-box"});
      if (media.matches("figure,aside,.preview,.mockup,.dashboard")) {
        set(media,{"background-color":t.surface,color:t.ink,border:"1px solid #cedad6","border-radius":t.radius,"box-shadow":"none"});
      }
    }
    for (const group of hero.querySelectorAll(".actions,.buttons,.ctas")) {
      set(group,{"justify-content":"flex-start","flex-wrap":"wrap","gap":"4px"});
    }
  }
  return {modes,tokens,canFix,plan,transform};
})();
