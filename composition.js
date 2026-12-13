"use strict";

// Group only simple, static siblings. Existing controls, headings, targets and their order survive.
const Composition=(()=>{
  const put = (el,props)=>{
    for(const [k,v] of Object.entries(props)) el.style.setProperty(k,v,"important");
  };
  function wrap(doc,items,part) {
    const group=doc.createElement("div");
    group.dataset.asPart=part;
    items[0].before(group);
    group.append(...items);
    return group;
  }
  function arrange(doc,hero,t,primary,button,report,sourceNodes) {
    const all=q=>[...doc.body.querySelectorAll(q)];
    const bold=t.name==="Bold", compact=t.name==="Technical", classic=t.name==="Premium";
    const news=t.name==="Editorial", formal=t.name==="Corporate";
    const staticPage=!doc.querySelector("script,[onclick],[contenteditable],[data-reactroot],[data-v-app]");
    const title=hero.querySelector("h1");
    const css=[];
    const safe=el=>!el.closest('[hidden],dialog,[aria-hidden=true],template,[role=dialog],.modal,.carousel,.dropdown,.menu-toggle');
    const units=v=>"round(nearest, "+v+", 4px)";
    const inset=units("max(5%, calc((100% - "+t.width+") / 2))");
    const ink=bold?"#ffffff":t.ink;
    const dark=bold?t.accent:t.background;
    const major=all("body > nav,body > header > nav,main > nav,body > footer,main > footer,body > form");
    const surface=classic?t.tint:t.surface;
    const existing=doc.querySelector("[data-as-composition]");
    doc.body.dataset.asComposition=t.name;
    put(doc.body,{"text-align":"start","font-size":compact?"16px":news?"18px":"17px","line-height":"1.6","font-family":t.body});
    for (const el of major.filter(safe)) {
      const nav=el.matches("nav");
      const foot=el.matches("footer");
      const props={"box-sizing":"border-box","padding-inline":inset,"padding-block":compact?"12px":foot?"32px":"16px",
        "text-align":"start",color:t.ink,background:foot?t.tint:t.surface,"font-family":t.label,
        "font-size":compact?"14px":"16px","line-height":"1.5","column-gap":compact?"16px":"24px","row-gap":"8px",
        "align-items":"center","flex-wrap":"wrap","justify-content":"flex-start"};
      if(foot) props["border-top"]="1px solid "+t.border;
      if(nav || foot || el.childElementCount<=5) props.display="flex";
      if(nav) props["border-bottom"]="1px solid "+t.border;
      put(el,props);
      const brand=el.firstElementChild;
      if((nav||foot) && brand?.matches("strong,b,.logo,.brand,a:first-child[href='/'],[class*='brand']")) {
        put(brand,{"font-family":t.display,"font-size":compact?"19px":classic?"28px":"22px","font-weight":classic?"400":"700",
          "letter-spacing":"-.035em","margin-inline-end":"auto","line-height":"1.25",color:t.ink});
      }
      if(!nav) continue;
      for(const links of el.querySelectorAll(":scope>ul,:scope>div")) {
        if (links.querySelector("a") && !links.querySelector("button,ul ul") && safe(links)) put(links,{"flex-wrap":"wrap","max-width":"100%","column-gap":"20px","row-gap":"4px","align-items":"center"});
      }
      for(const link of el.querySelectorAll("a")) {
        if (!link.closest("li ul") && !link.matches(".btn,.button,.cta,.primary") && safe(link)) put(link,{"display":"inline-flex","align-items":"center","min-height":"40px","font-size":"15px","font-weight":"550"});
      }
    }
    for(const el of all("body>section,main>section,article>section").filter(safe)) {
      if(el===hero || el.contains(title) || el.closest(Audit.protectedColor)) continue;
      const stats=report.issues.some(r=>r.id==="stats"&&r.evidence.some(i=>sourceNodes[i.pos]===el));
      if(!el.style.backgroundImage.includes("url(") && !el.matches(".gallery,.image,.cover,.photo,[role=img]")) {
        put(el,{"background-color":stats||el.querySelector("blockquote")?t.tint:t.background,color:t.ink});
      }
      put(el,{"padding-block":stats?"24px":compact?"28px":classic||news?"56px":"44px",
        "border-top":"1px solid "+t.border,"text-align":"start"});
      if(stats) {
        put(el,{"font-size":"16px",color:t.muted,"justify-content":"flex-start","column-gap":"32px","row-gap":"8px","flex-wrap":"wrap"});
        for(const strong of el.querySelectorAll("strong,b"))put(strong,{"font-size":"inherit","font-weight":"500"});
        const next=el.nextElementSibling;
        if(!existing && staticPage && !el.id && !el.querySelector("a,button,form,[id],[tabindex],img,svg") && next?.matches("section") && next.querySelector("article,.card")) next.after(el);
      }
      const heading=el.querySelector(":scope>h2");
      if(heading) put(heading,{color:t.ink,"text-wrap":"balance","font-size":compact?"26px":bold?"clamp(32px,4vw,56px)":classic||news?"clamp(30px,3.8vw,48px)":"clamp(28px,3.2vw,40px)",
        "font-family":t.display,"font-weight":String(t.weight),"letter-spacing":t.tracking,"margin-bottom":compact?"16px":"28px","max-width":"32ch"});
      for(const p of el.querySelectorAll(":scope>p, :scope>blockquote")) {
        put(p,{"max-width":"min(100%, "+t.reading+")","font-size":p.matches("blockquote")?"clamp(19px,2vw,24px)":"17px","line-height":"1.6",color:t.muted,"margin":"0 0 12px"});
      }
      if(heading && el.children.length>=2 && !el.querySelector("article,.card,table,figure") &&
         [...el.children].every(x=>x.matches("p,h2,blockquote,form,dl,ul")) && el.firstElementChild===heading &&
         !el.querySelector("form form") && !compact) {
        el.dataset.asRow="";
        put(heading,{"margin-bottom":"0"});
      }
    }

    // Replace an empty promotional remainder only when the section supplies the names.
    const subjects=all("main section article h3, main .card h3").filter(safe).map(Audit.text);
    if(subjects.length>=2 && subjects.length<=4 && new Set(subjects).size===subjects.length &&
       subjects.every(s=>/^[\p{L} ]{2,26}$/u.test(s) && !Audit.hype.test(s) && !/feature|solution|simple|easy/i.test(s))) {
      for (const p of hero.querySelectorAll("p")) {
        if(!p.children.length && /^we (?:offer|provide) (?:appointments and )?(?:service|services|solutions|products|support)\.?$/i.test(Audit.text(p))) {
          const noun=Audit.text(p).replace(/^we (offer|provide) /i,"").replace(/\.$/,"");
          p.textContent=noun[0].toUpperCase()+noun.slice(1)+" · "+subjects.join(", ");
        }
      }
    }
    // Relieve repeated containers. A list, a compact matrix and a gallery have different reading orders.
    for(const group of all("[data-as-grid]").filter(safe)) {
      const count=group.children.length;
      const columns=t.features==="matrix"?4:classic?2:Math.min(3,count);
      group.dataset.asList=t.features;
      group.style.removeProperty("gap");
      group.style.removeProperty("column-gap");
      group.style.removeProperty("row-gap");
      css.push("[data-as-list] {grid-template-columns:repeat(auto-fit,minmax(min(100%,max(228px,calc((100% - "+((columns-1)*t.gap)+"px) / "+columns+"))),1fr)) !important;gap:"+t.gap+"px !important}");
      for (const card of group.children) {
        const flat=classic||bold||news;
        put(card,{margin:"0",width:"auto","max-width":"100%",height:"auto",padding:flat?"24px 0":compact?"16px":formal?"24px":"20px 0",
          "background-color":flat||!formal&&!compact?"transparent":surface,"border":"none",
          "border-top":(formal?"3px solid "+t.accent:"1px solid "+t.border),
          "border-radius":"0"});
        if(compact)put(card,{border:"1px solid "+t.border});
        for(const h of card.querySelectorAll("h2,h3,h4")) {
          put(h,{"font-size":bold?"clamp(24px,3vw,42px)":classic||news?"28px":compact?"19px":"22px",
            "font-family":t.display,"font-weight":String(t.weight),"line-height":"1.18","letter-spacing":t.tracking,margin:"0 0 12px"});
        }
        for (const p of card.querySelectorAll("p")) put(p,{"line-height":"1.6","max-width":"54ch",margin:"0 0 12px","font-size":news?"18px":"16px"});
        for(const x of card.querySelectorAll(".icon-box,.symbol,.icon")) if(!x.querySelector("a,button")) put(x,{"margin-bottom":"16px","line-height":"1.3"});
      }
    }
    for (const table of all("table").filter(safe)) {
      if(table.matches("[role=presentation]")) continue;
      put(table,{"border-collapse":"collapse","margin-top":"20px","width":"100%","text-align":"start","font-variant-numeric":"tabular-nums"});
      for(const cell of table.querySelectorAll("td,th")) {
        if(cell.closest(Audit.protectedColor)) put(cell,{padding:"12px 16px","border-bottom":"1px solid "+t.border});
        else put(cell,{"text-align":"start",padding:"12px 16px","border-bottom":"1px solid "+t.border,...(cell.matches("th")?{background:t.tint,color:t.ink,"font-family":t.label}:{})});
      }
    }
    for (const form of all("form").filter(safe)) {
      put(form,{"max-width":"100%","min-width":"0","flex-wrap":"wrap","gap":"12px","align-items":"center"});
      for(const label of form.querySelectorAll("label:has(input)")) put(label,{display:"flex","flex-wrap":"wrap","align-items":"center",gap:"12px","max-width":"100%"});
      if(form.parentElement.hasAttribute("data-as-row"))put(form,{padding:"0",margin:"0"});
      if(form.children.length<=5 && form.querySelector("input,select") && !form.querySelector("textarea,fieldset,div")) put(form,{display:"flex"});
      for(const b of form.querySelectorAll("button:not([type]),button[type=submit],input[type=submit]")) if(!b.disabled && !b.matches("[aria-disabled=true]")) put(b,{"background-color":t.accent,color:"#fff",border:"1px solid "+t.accent,"border-radius":t.radius,padding:"12px 20px","font-family":t.label,"font-size":"16px","font-weight":"600"});
    }
    if(title && !hero.matches("body,html,main,form") && safe(hero)) {
      const visual=[...hero.children].find(c=>c.matches("figure,picture,img,video,aside,.preview,.mockup,.visual,.hero-image,.dashboard")&&safe(c));
      const right=visual && !visual.contains(title);
      const label=title.parentElement;
      const space=compact?32:classic?88:bold?72:64;
      put(hero,{"background-color":bold?dark:classic?t.tint:formal||compact?t.surface:right?t.tint:t.background,
        "padding-block":units("clamp(40px,"+(space/11)+"vw,"+(space+20)+"px)"),"padding-inline":inset,
        "box-sizing":"border-box","height":"auto","min-height":"0","text-align":"start","isolation":"isolate","line-height":"1.45",
        "border-bottom":compact?"1px solid "+t.border:"none"});
      if(formal)put(hero,{"border-top":"4px solid "+t.accent});
      put(title,{"margin":"0",color:ink,"max-width":compact?"27ch":right?"16ch":"20ch",
        "line-height":bold?"1.02":classic?"1.06":"1.1","overflow-wrap":"anywhere","text-wrap":"balance",
        "font-size":"clamp("+(compact?"28px":classic||bold||news?"38px":"34px")+", "+t.scale+"vw, "+Math.round(t.scale*13)+"px)"});
      const parts=[...label.children].filter(el=>safe(el)&&!el.matches("script,style,template") && !report.issues.some(issue=>issue.id==="blob" && issue.evidence.some(r=>!r.pseudo && sourceNodes[r.pos]===el)));
      const after=parts.slice(parts.indexOf(title)+1);
      const simple=after.length && after.every(c=>c.matches("p,a,button,.subtitle,.lead") ||
        c.matches("div") && c.querySelector("a,button") && !c.querySelector("h2,figure,article,form,table"));
      if(staticPage && !existing && simple && !compact && !news && ![...label.childNodes].some(n=>n.nodeType===3 && n.textContent.trim())) {
        const links=after.filter(el=>el.matches("a,button"));
        let support=after;
        if (links.length>=2 && links.every((el,i)=>el===after[after.length-links.length+i])) {
          const row=wrap(doc,links,"actions");
          support=[...after.slice(0,-links.length),row];
        }
        if(!right && label===hero && support.length && support.some(c=>c.matches("p,.lead,.subtitle"))) {
          const lead=parts.slice(0,parts.indexOf(title)+1);
          if(lead.every(el=>el===title||el.matches("small,span,b,strong"))) {
            wrap(doc,lead,"lead");
            wrap(doc,support,"support");
            hero.dataset.asSplit="";
          }
        } else if(right && hero===label) {
          wrap(doc,[title,...support],"lead");
          hero.dataset.asSplit="";
        }
      }
      if(!right && (compact||news)) {
        put(title,{"max-width":news?"21ch":"30ch"});
        if(news) put(hero,{"border-top":"3px solid "+t.ink,"border-bottom":"1px solid "+t.ink});
      }
      if(right) {
        const child=[...hero.children].find(el=>el.contains(title));
        if (child && [...hero.children].filter(el=>safe(el)&&!el.matches("style,script")).length===2) hero.dataset.asSplit="";
        put(visual,{"margin":"0","padding":visual.querySelector("img,video,picture,[role=img]")?"0":compact?"20px":"24px",
          "box-sizing":"border-box","max-width":"100%","min-width":"0","width":"100%","border-radius":t.radius,
          "border":visual.querySelector("img,picture,video,[role=img]")?"none":"1px solid "+t.border});
        for (const media of visual.querySelectorAll("img,video")) put(media,{"max-width":"100%",height:"auto"});
      }
      if(hero.hasAttribute("data-as-split")) {
        for(const prop of ["display","gap","column-gap","row-gap","grid-template-columns","align-items"]) hero.style.removeProperty(prop);
        put(hero,{"grid-template-rows":"auto"});
      }
      for (const p of hero.querySelectorAll("p,.lead,.subtitle")) {
        if(p.closest("form,aside,figure,article,.card,blockquote")||p.contains(title)) continue;
        const inSide=!!p.closest("[data-as-part=support]");
        put(p,{margin:(inSide?"0":"20px")+" 0 24px",color:bold?ink:t.muted,
          "font-family":news?t.body:t.label,"max-width":right?"44ch":"48ch",
          "font-size":compact?"17px":news?"clamp(19px,2vw,24px)":"clamp(17px,1.6vw,21px)","line-height":"1.55"});
      }
      for(const el of hero.querySelectorAll(Audit.actionSelector)) {
        if(el.closest("nav,form,article,figure,aside,p,.card,footer") || !safe(el) || el.disabled) continue;
        button(el);
        const main=el===primary;
        const linkColor=bold?"#fff":t.accent;
        put(el,{"font-family":t.label,display:"inline-flex","align-items":"center","justify-content":"center","min-height":"44px",
          "max-width":"100%","margin":"0",padding:main?"12px 20px":"12px 0",color:main?bold?t.ink:"#fff":linkColor,
          background:main?bold?"#fff":t.accent:"transparent",border:"none",
          "text-decoration":main?"none":"underline","text-underline-offset":".25em","text-decoration-thickness":"1px"});
        const parent=el.parentElement;
        if(parent===label) put(el,{"margin-inline-end":"24px"});
        if(parent.children.length && [...parent.children].every(item=>item.matches(Audit.actionSelector))) {
          if (parent.children.length>2)parent.dataset.asActions="many";
          put(parent,{display:"flex","flex-direction":"row","flex-wrap":"wrap","justify-content":"flex-start",gap:"8px 24px","align-items":"center","padding-inline":"0"});
        }
      }
    }
    const rules="@layer {\n"+css.join("\n")+"\n"+`
      [data-as-split] {display:grid!important;grid-template-columns:${t.hero}!important;gap:${t.gap}px!important;align-items:center!important}
      [data-as-part] {min-width:0!important;text-align:start!important}
      [data-as-part=support] {max-width:54ch!important}
      [data-as-row] {display:grid!important;grid-template-columns:minmax(0,38fr) minmax(0,62fr)!important;gap:8px 32px!important;align-items:start!important}
      [data-as-row]>:not(h2){grid-column:2!important}
      [data-as-list=index],[data-as-list=bands] {display:block!important}
      [data-as-list=index]>*,[data-as-list=bands]>* {display:grid!important;grid-template-columns:minmax(0,${bold?"55":"40"}fr) minmax(0,${bold?"45":"60"}fr)!important;gap:8px 24px!important;align-items:baseline!important}
      [data-as-list=index]>* >:not(h2,h3,h4),[data-as-list=bands]>* >:not(h2,h3,h4){grid-column:2!important}
      [data-as-list=index]>* >:is(h2,h3,h4),[data-as-list=bands]>* >:is(h2,h3,h4){grid-row:1!important;grid-column:1!important}
      [data-as-list=gallery] {grid-template-columns:repeat(2,minmax(0,1fr))!important;column-gap:48px!important}
      [data-as-list=columns] {row-gap:16px!important}
      :is(a,button,input,textarea,select,summary):focus-visible {outline:3px solid var(--as-focus)!important;outline-offset:4px!important;box-shadow:0 0 0 4px white!important}
      a:hover {text-decoration:underline!important;text-underline-offset:4px!important}
      button:enabled:hover {filter:brightness(.9)}
      @media(max-width:800px){
        [data-as-row],[data-as-split]{grid-template-columns:minmax(0,1fr)!important;gap:20px!important}
        [data-as-row]>:not(h2){grid-column:auto!important}
        [data-as-list=index]>*,[data-as-list=bands]>* {display:block!important}
      }
      @media(max-width:600px){
        [data-as-list]{grid-template-columns:minmax(0,1fr)!important;gap:16px!important}
        [data-as-actions=many] > :first-child {flex-basis:100%!important}
        [data-as-part=actions] {align-items:start!important}
      }
    }`;
    // Important declarations in the earliest layer beat high-specificity author rules.
    // Responsive overrides stay in this layer, away from inline grid declarations.
    const gridRules=doc.createElement("style");
    gridRules.setAttribute("data-as-responsive","");
    gridRules.textContent=rules;
    doc.head.querySelector("style[data-as-responsive]")?.remove();
    doc.head.prepend(gridRules);
  }
  return {arrange};
})();
