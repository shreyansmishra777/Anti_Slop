"use strict";

const Quality = (() => {
  const categories = ["Visual hierarchy","Layout & spacing","Typography","Content clarity","Color & identity","Accessibility","Component consistency","Motion & clutter"];
  const weights = [20,20,15,15,10,10,5,5];
  // ID, category, base deduction, confidence, intervention, title, reason, proposed change
  const rules = [
    ["purple",4,6,"High","quick","Purple gradients","Repeated violet fills compete with the main action.","Use a solid surface and a single action color."],
    ["gradient-text",2,5,"High","quick","Gradient lettering","Color shifts across letters can obscure the heading.","Restore a solid text fill with readable contrast."],
    ["glow",7,5,"High","quick","Glowing effects","Large luminous shadows distract from text and controls.","Remove the glow and keep a clear control edge."],
    ["blob",7,3,"Medium","quick","Decorative blobs","Blurred ornaments add visual noise behind the content.","Replace glossy decorations with a simple section rule."],
    ["emoji",7,2,"Medium","quick","Navigation emoji","Redundant symbols interrupt scanning of written labels.","Keep the words and remove decorative emoji."],
    ["badge",3,3,"Medium","quick","Generic headline badge","A promotional label delays the page’s main message.","Use the page title as a plain label when it identifies the page."],
    ["headline",3,7,"Medium","smart","Unclear headline","Visitors need a concrete description of the offer.","Use a specific description already on the page, or clarify the purpose manually."],
    ["hype",3,4,"High","smart","Marketing clichés","Superlatives obscure what someone can actually do.","Remove promotional modifiers while preserving factual copy."],
    ["center",1,4,"Medium","smart","Excessive centering","Several centered text blocks slow down scanning.","Align paragraphs and headings to the reading edge."],
    ["actions",0,6,"Medium","smart","Competing primary actions","Equally prominent controls make the next step ambiguous.","Highlight one primary task and restyle the other actions as secondary."],
    ["reviews",3,3,"Low","review","Testimonial needs a source","The page provides no visible attribution or citation for this endorsement.","Check the original quote and permission, then add a verifiable attribution."],
    ["spacing",1,3,"Medium","smart","Irregular spacing","Several gaps fall outside a consistent four-pixel rhythm.","Round irregular margins, padding and gaps to a 4px scale."],
    ["radius",6,3,"Medium","quick","Repeated pill shapes","Pill silhouettes repeat across large controls or panels.","Use smaller corner radii to distinguish controls and surfaces."],
    ["fonts",2,4,"Medium","smart","Undifferentiated typography","A default type stack with weak hierarchy or many families makes sections hard to distinguish.","Use a purposeful heading face and a consistent body scale."],
    ["stats",3,3,"Low","review","Statistics need context","These figures have no visible source or methodology.","Verify each figure and add its source and reporting period."],
    ["caps",2,3,"High","quick","Tiny uppercase text","Small capital letters are hard to distinguish.","Increase text size and restore natural casing where available."],
    ["icons",6,3,"Medium","smart","Repetitive icon boxes","Repeated icon containers give decorative symbols too much weight.","Keep the icon and remove the surrounding decorative box."],
    ["cards",3,4,"Medium","review","Uninformative cards","A placeholder or duplicate description gives little reason to choose this feature.","Provide a distinct task or outcome for each card using verified information."],
    ["motion",7,5,"Medium","quick","Distracting motion","Bouncing or repeated nonessential motion draws attention away from the task.","Stop the decorative loop while retaining functional indicators."],
    ["palette",4,4,"Medium","smart","Competing accent colors","Several strongly saturated colors compete for attention.","Give the primary task the strongest accent and quiet secondary surfaces."],
    ["fixed",1,6,"High","quick","Horizontal overflow","This element extends beyond its container on a tested screen.","Constrain width and allow long text to wrap."],
    ["small",2,3,"High","quick","Very small type","Small text is difficult to read at standard zoom.","Raise small text to a readable size."],
    ["placeholder",3,4,"High","review","Placeholder copy","Placeholder content hides the actual offer.","Replace filler with a verified description."],
    ["links",5,3,"Medium","review","Ambiguous link label","The link is unclear out of context.","Include the destination or task in the link label."],
    ["alt",5,5,"High","review","Missing image alternatives","An image lacks an alt attribute.","Describe informative images and use empty alt text for decorative images."],
    ["viewport",5,5,"High","quick","Missing mobile viewport","Mobile browsers may use a desktop layout width.","Declare device width and initial scale."],
    ["repeated",3,2,"Medium","review","Repetitive copy","Identical headings or descriptions make sections difficult to tell apart.","Name each section’s distinct purpose."],
    ["hierarchy",5,4,"Medium","review","Heading order","Heading levels skip a step or multiple page titles compete.","Use one page title and nest headings in order."],
    ["contrast",5,6,"High","smart","Low text contrast","Foreground and solid background have insufficient contrast at this size.","Select dark or light text against the measured background."],
    ["gradient",4,3,"Medium","smart","Repeated gradients","Repeated gradient backgrounds dilute emphasis.","Reserve the accent for primary actions and simplify the other surfaces."]
  ].map(([id, group, weight, confidence, mode, title, why, fix]) => ({
    id, group, weight, confidence, mode, title, why, fix,
    severity: weight >= 5 ? "High" : weight >= 3 ? "Medium" : "Low"
  }));
  const byId = Object.fromEntries(rules.map(rule => [rule.id, rule]));

  // Related symptoms share one deduction. Frequency is evidence, never a multiplier.
  const families = {purple:"gradient", gradient:"gradient", cards:"placeholder", placeholder:"placeholder",
    caps:"small", small:"small", repeated:"placeholder", glow:"ornament", blob:"ornament"};
  function score(matches, limitations, metrics = []) {
    const html = !!metrics.length;
    const issues = rules.filter(r=>matches.get(r.id)?.size).map(rule=>({
      ...rule,evidence:[...matches.get(rule.id).values()],penalty:0
    })).sort((a,b)=>b.weight-a.weight);
    const groups = categories.map((label,i)=>{
      const earned = metrics.filter(m=>m.group===i).reduce((n,m)=>n+m.points,0);
      const seen = new Set();
      const applicable = issues.filter(r=>r.group===i).filter(r=>{
        const family = families[r.id] || r.id;
        if (seen.has(family)) {r.shared = family;return false;}
        seen.add(family);
        return true;
      });
      const burden = applicable.reduce((n,r)=>n+r.weight,0);
      // Saturation is local to a category. No finding can erase unrelated strengths.
      const penalty = html ? Math.round(earned * burden / (weights[i]+burden)) : burden;
      let used=0;
      for (const rule of applicable) {
        rule.penalty = Math.round((used+rule.weight)*penalty/burden)-Math.round(used*penalty/burden);
        used+=rule.weight;
      }
      return {label,max:weights[i],earned,burden,penalty,points:earned-penalty};
    });
    const earned = html ? groups.reduce((n,g)=>n+g.earned,0) : 72;
    const deductions = groups.map(g=>g.penalty);
    const penalty = deductions.reduce((n,p)=>n+p,0);
    const uncertainty = html ? 0 : 4 * limitations.length;
    const total = Math.max(0,earned-penalty-uncertainty);
    const band = !html ? "CSS only" : total >= 90 ? "Excellent" : total >= 75 ? "Good" :
      total >= 55 ? "Average" : "Needs work";
    const coverage = {checked:html?rules.length:7, core:html?20:5,
      confidence:!html || limitations.length>=2?"Low":limitations.length || issues.some(r=>r.confidence==="Low")?"Medium":"High"};
    return {issues, groups, deductions, earned, penalty, uncertainty, metrics, band, total, limitations, coverage};
  }

  function compare(before, after) {
    const resolved = [];
    const pending = [];
    const added = [];
    for (const old of before.issues) {
      const current = after.issues.find(item => item.id === old.id);
      if (!current) resolved.push(old);
      else pending.push(current);
    }
    for (const issue of after.issues) {
      if (!before.issues.some(old => old.id === issue.id)) added.push(issue);
    }
    return {resolved, pending, added};
  }
  return {categories, rules, byId, score, compare};
})();
