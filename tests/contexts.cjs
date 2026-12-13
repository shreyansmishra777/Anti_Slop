"use strict";
const pages={
  Hospitality:["Amber Table · Restaurant","Reserve a table","Dinner at the harbour","Our kitchen serves hand-cut pasta and seasonal vegetables near the ferry pier.","Tonight’s menu","Wild mushroom ravioli","Brown butter, sage and walnuts","Lemon tart","Fresh curd and pistachio, baked each morning"],
  Editorial:["Rill Journal","Read next","Notes from the salt marsh","Field recordings trace one spring tide in the old harbour.","Latest stories","The high water line","An essay on rebuilding the eastern sea wall.","Listening to reeds","A field diary from the last ferry crossing."],
  Corporate:["Northwind","Investor relations","Annual report","Our company maintains regional freight depots and rail interchanges.","Our company","Governance","Meet the board of directors and read the charter.","Careers","View current roles at the western depot."],
  Dashboard:["Water usage dashboard","Activity log","Monthly revenue","Monitor water usage across two buildings.","Current usage","West building","Readings are collected every Monday.","East building","The second meter supplies the studios."],
  Services:["Oak Street Workshop","Book a repair","Transform the way you work","Book bicycle repairs on Oak Street. We check brakes and gears before pickup.","Our services","Gears","Cable tension and limit stops checked while you wait.","Brakes","Pad replacement and lever adjustment."],
  Software:["Workshop software","Start free trial","Unlock your potential","Track workshop orders and delivery dates. Share schedules with your team.","Project overview","Cut list","Sort each job by length and material.","Deliveries","Compare the assigned van and arrival time."],
  Shop:["Spindle","Shop collection","Discover the future of wool","Shop hand-dyed wool from the valley. All yarns are priced per skein.","Winter collection","Indigo","Soft blue merino · ₹650","Persimmon","Rust orange wool · ₹540"],
  Portfolio:["Lin Roe · Portfolio","My projects","Lin Roe, book designer","I design illustrated books for independent publishers.","Selected work","Sea level","Typesetting an atlas of coastlines.","One valley","Art direction for a local history."],
  General:["Meeting room","Hours","Visit the reading room","The reading room is open on weekday mornings.","Hours","East entrance","Use the ramp on the river side.","West entrance","Collect keys from the front desk."]
};
module.exports=Object.fromEntries(Object.entries(pages).map(([category,[title,action,heading,copy,section,a,ad,b,bd]])=>[category,`<!doctype html><html lang="en"><head><meta name="viewport" content="width=device-width"><title>${title}</title>
<style>:root{--brand-color:#a14520;--pop:linear-gradient(45deg,#6731ee,#d250fa)}
body{margin:0;text-align:center;font:16px/1.25 Arial;color:#231838}
nav,section,footer{padding:29px 6%}nav{display:flex;justify-content:space-between}
.hero{background:linear-gradient(40deg,#eee3ff,#d19ffe)}h1{font-size:52px;background:var(--pop);background-clip:text;color:transparent}
.hero a{display:inline-block;background:var(--pop);color:white;padding:13px 25px;box-shadow:0 0 22px #9141ec;border-radius:80px;margin:9px}
.items{display:flex;gap:19px} article{padding:23px;border-radius:60px;box-shadow:0 0 22px #e4cefc;flex:1}
footer{background:#fcf5ff} @media(max-width:600px){.items{display:block}article{margin-bottom:20px}}
</style></head><body><nav><strong>${title.split(" · ")[0]}</strong><a href="#list">✨ ${section}</a></nav><main>
<section class="hero"><h1>${heading}</h1><p>${copy}</p><a class="btn" href="#list">${action}</a><a class="btn" href="#visit">Contact</a></section>
<section id="list"><h2>${section}</h2><div class="items"><article><h3>${a}</h3><p>${ad}</p></article><article><h3>${b}</h3><p>${bd}</p></article></div>
${category==="Dashboard"?'<table><tr><th>Meter</th><th>Status</th></tr><tr><td>Studio</td><td class="status" style="color:#096635">Online</td></tr></table>':""}</section></main>
<footer id="visit"><strong>${title.split(" · ")[0]}</strong><a href="mailto:desk@example.com">Contact the team</a></footer></body></html>`]));
