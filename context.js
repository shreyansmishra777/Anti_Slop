"use strict";

// Local, explainable signals. A phrase in navigation cannot outweigh several independent cues.
const Profile = (() => {
  const categories = [
    ["Hospitality",/restaurant|reservations?|reserve a table|book a (room|table)|wine list|dinner|café|bistro|hotel|guesthouse|tasting menu|check.in date/i,'[itemtype*="Restaurant"],[itemtype*="Hotel"],.menu-item,.room-rate',"Premium"],
    ["Shop",/add to (cart|bag|basket)|shop now|checkout|new collection|shop collection|buy now|luxury fashion|free shipping|shopping cart|sold out/i,'[itemtype*="Product"],[itemprop="price"],.product,.price,[name="quantity"]',"Premium"],
    ["Finance",/account balance|recent transactions|net worth|banking|portfolio balance|cash flow|investment dashboard/i,".ledger,[data-currency]","Technical"],
    ["Dashboard",/analytics|dashboard|reports overview|active sessions|monthly revenue|workspace settings|activity log|current usage/i,'[role=grid],table,.chart,.sidebar,[role=meter],.kpi',"Technical"],
    ["Portfolio",/my (work|projects)|selected (work|projects)|portfolio|about me|freelance (designer|photographer|illustrator)\b|creative director|case studies of my/i,'[itemtype*="Person"],.portfolio,.projects,.gallery',"Bold"],
    ["Editorial",/read (more|next)|journal|articles?|newsletter|editorial|published|latest (posts|stories)|magazine|\bblog\b|min read|essays?/i,"article time,.byline,[rel=author],[itemprop=datePublished],.post","Editorial"],
    ["Corporate",/investor relations|annual report|company profile|our company|leadership|our people|our mission|board of directors|shareholders|careers/i,".investors,.leadership,.company-info","Corporate"],
    ["Services",/book (a |an )?(call|visit|appointment|consultation|repair)|our services|request (a )?quote|plumbing|law firm|consulting|\brepairs?\b|schedule (a )?visit|legal advice|dental/i,'[itemtype*="LocalBusiness"],.service,.booking',"Corporate"],
    ["Software",/workspace|software|platform|start free|free trial|project management|plan projects|project overview|track .*tasks|integrations|api reference|automate|developer tools|saas/i,".integrations,.pricing-plan,pre code","Modern Minimal"]
  ];
  function infer(doc,brief={}) {
    const select=selector=>[...doc.querySelectorAll(selector)].slice(0,10).map(el=>el.innerText || el.content || "").join(" ");
    const fields=[[brief.business||"",6,"brief"],[doc.title+" "+select('meta[name=description],meta[property="og:description"]'),3,"metadata"],
      [select("h1,h2"),3,"headings"],[select(".hero p,.intro p,header p,main > p:first-of-type"),2,"introduction"],[select("nav,.cta,button,a.btn,a.button"),2,"navigation"],[doc.body.innerText.slice(0,8000),1,"text"]];
    const rows=categories.map(([category,pattern,structure,recommended])=>{
      const signals=fields.filter(([s])=>pattern.test(s));
      let score=signals.reduce((n,[,w])=>n+w,0);
      const reasons=signals.map(([, ,name])=>name);
      if(doc.querySelector(structure)) {
        score+=category==="Dashboard" && !signals.length?1:3;
        reasons.push("structure");
      }
      if(category==="Dashboard" && !doc.querySelector(structure)) score*=.45;
      return {category,score,reasons,recommended};
    }).sort((a,b)=>b.score-a.score);
    const best=rows[0];
    const sure=best.score>=3;
    const category=sure?best.category:"General";
    let recommended=sure?best.recommended:"Modern Minimal";
    const personality=brief.personality || "";
    const preference=Object.entries({
      Bold:/bold|vibrant|playful|loud|expressive/i, Editorial:/literary|editorial|artistic/i, Premium:/luxur|premium|elegant|refined/i,
      Corporate:/corporate|trust|formal|professional/i,Technical:/technical|precise|dense|engineering/i,"Modern Minimal":/simple|minimal|clean|quiet/i
    }).find(([,p])=>p.test(personality));
    if (preference) recommended=preference[0];
    else if (/developer|engineer|analyst|scientist/i.test(brief.audience||"")) recommended="Technical";
    else if (/executive|enterprise|employers|investors/i.test(brief.audience||"")) recommended="Corporate";
    const confidence=!sure||best.score-rows[1].score<2?"Low":best.score>=7?"High":"Medium";
    return {category,confidence,reasons:best.reasons,recommended,brief,brand:brand(doc)};
  }
  function brand(doc) {
    const view=doc.defaultView;
    const css=view.getComputedStyle(doc.documentElement);
    for (const name of ["--brand","--brand-color","--primary-color","--color-primary","--accent"]) {
      const value=css.getPropertyValue(name).trim();
      if (!/^(#[0-9a-f]{3,8}|rgb\([\d ,.]+\)|hsl\([\d ,.%]+\)|[a-z]+)$/i.test(value) || !CSS.supports("color",value) || /currentcolor|inherit|unset|initial/i.test(value)) continue;
      const probe=doc.createElement("span");
      probe.style.setProperty("color",value,"important");
      doc.body.append(probe);
      const color=view.getComputedStyle(probe).color;
      probe.remove();
      if (/^rgb\(/.test(color)) return color;
    }
    return null;
  }
  const serif='Georgia, "Times New Roman", serif', sans='system-ui, "Segoe UI", sans-serif';
  const mono='Consolas, "Courier New", monospace';
  // Proportions, type and composition are independent of the source palette.
  const directions = {
    Editorial:{display:serif,body:serif,label:sans,weight:400,scale:7.2,tracking:"-.045em",width:1192,radius:0,gap:40,
      colors:["#252420","#55524b","#953a21","#fcfaf4","#fffefb","#f1eee5","#c8c1b4"],hero:"58fr 42fr",features:"index"},
    "Modern Minimal":{display:sans,body:sans,label:sans,weight:650,scale:5.2,tracking:"-.05em",width:1168,radius:8,gap:32,
      colors:["#142f32","#465d61","#006556","#ffffff","#ffffff","#eef6f4","#c6d9d4"],hero:"50fr 50fr",features:"grid"},
    Premium:{display:serif,body:'"Segoe UI", Arial, sans-serif',label:sans,weight:400,scale:6.1,tracking:"-.035em",width:1280,radius:2,gap:48,
      colors:["#2f2924","#61534a","#73402a","#faf7f1","#fffdf8","#eee8de","#cfc2b5"],hero:"43fr 57fr",features:"gallery"},
    Bold:{display:'"Arial Black", Arial, sans-serif',body:'Arial, sans-serif',label:sans,weight:900,scale:8.4,tracking:"-.06em",width:1376,radius:0,gap:24,
      colors:["#151720","#42434a","#243ec4","#f9f9f6","#ffffff","#eff0f9","#a3a5ae"],hero:"65fr 35fr",features:"bands"},
    Corporate:{display:'"Segoe UI", system-ui, sans-serif',body:sans,label:sans,weight:700,scale:4.9,tracking:"-.035em",width:1152,radius:4,gap:24,
      colors:["#102b43","#41596e","#124f87","#ffffff","#ffffff","#edf4f9","#b9ccdb"],hero:"55fr 45fr",features:"columns"},
    Technical:{display:mono,body:sans,label:mono,weight:700,scale:3.7,tracking:"-.045em",width:1440,radius:3,gap:16,
      colors:["#17252c","#415663","#075c77","#f7f9fa","#ffffff","#eaf0f3","#bacad2"],hero:"39fr 61fr",features:"matrix"}
  };
  function tokens(info,choice) {
    const context=typeof info==="string"?{category:info}:info;
    const name=directions[choice]?choice:context.recommended || categories.find(c=>c[0]===context.category)?.[3] || "Modern Minimal";
    const system=directions[name];
    const [ink,muted,base,background,surface,tint,border]=system.colors;
    let accent=base;
    if (context.brand) {
      // Keep the brand hue, lowering lightness only when necessary for white labels.
      const rgb=context.brand.match(/\d+/g).map(Number);
      if(Math.max(...rgb)-Math.min(...rgb)>20) {
        for(let n=100;n>=20;n-=5) {
          const variant="rgb("+rgb.map(c=>Math.round(c*n/100)).join(",")+")";
          if (Audit.contrast(variant,"rgb(255,255,255)")>=5.6) {accent=variant;break;}
        }
      }
    }
    const dense=/Dashboard|Finance/.test(context.category);
    return {...system,name,ink,muted,accent,background,surface,tint,border,hover:ink,focus:accent,
      radius:system.radius+"px",width:system.width+"px",scale:dense?Math.min(4,system.scale):system.scale,
      reading:context.category==="Editorial"?"64ch":"60ch"};
  }
  return {infer,directions,tokens};
})();
