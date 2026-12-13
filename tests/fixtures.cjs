"use strict";

const base = `
*{box-sizing:border-box}
body{margin:0;color:#202e32;background:#fff;font:16px/1.5 system-ui,sans-serif}
main{max-width:1160px;margin:auto}
nav{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;padding:20px 5%}
a{color:#1c5067} h1,h2,p{margin:0 0 16px}h1{font-size:clamp(36px,5vw,64px);line-height:1.12}
section{padding:40px 5%}
form{display:flex;align-items:center;flex-wrap:wrap;gap:12px;padding:24px 5%}
input,button{font:inherit;padding:8px;max-width:100%}
`;
const noisy = `
:root{--loud:linear-gradient(120deg,#7c36df,#9825c7)}
#pitch.hero{background:linear-gradient(120deg,#efdaff,#c6a4ff) !important;text-align:center;padding:51px 6%;position:relative}
.hero h1{background:var(--loud);background-clip:text;color:transparent}
.hero .button{background:var(--loud);border-radius:99px;padding:13px 23px;text-decoration:none;color:white;display:inline-block;box-shadow:0 0 28px purple;margin:8px 4px}
.badge{border-radius:999px;background:white;display:inline-block;padding:7px 21px;margin-bottom:19px}
.hero p{max-width:520px;margin:0 auto 20px}
@media(max-width:480px){#pitch.hero::after{content:"";position:absolute;width:60px;height:60px;top:2px;right:2px;filter:blur(20px);background:var(--loud)}}
`;
function page(name,body,css="") {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${name}</title><style>${base}\n${css}</style></head><body>${body}</body></html>`;
}
const form = '<form action="#contact" method="get" id="contact"><label for="address">Email</label><input type="email" required name="email" id="address"><button type="submit">Contact us</button></form>';
const shop = page("Fenn • Shop",`
<nav><strong>Fenn Studio</strong><a href="#shop">🛍️ Shop collection</a></nav>
<main><section class="hero" id="pitch">
<div><span class="badge">New • Just launched</span>
<h1>Discover the future of style</h1><p>Shop handwoven linen bags. Made in small batches in Kochi.</p>
<a href="#shop" class="button" style="box-shadow:0 0 32px #ae36eb !important">Shop now</a>
<a href="#care" class="button">Fabric care</a></div>
<figure><div class="fabric" role="img" aria-label="Rust and cream woven stripe sample"></div><figcaption>Rust stripe · natural linen</figcaption></figure>
</section>
<section id="shop"><h2>Market tote</h2><p>Natural linen · ₹1,650</p><form action="#shop"><label>Quantity <input type="number" name="quantity" value="1" min="1"></label><button>Add to cart</button></form></section>
<section id="care"><h2>Fabric care</h2><p>Hand wash in cold water and dry flat.</p></section></main>`,
noisy+".fabric{background:repeating-linear-gradient(110deg,#a44322 0 24px,#f0debd 24px 48px);height:224px}figure{margin:16px auto 0;max-width:420px}figcaption{font-size:14px;padding:8px}");
const portfolio = page("Mira Das • Portfolio",`
<nav><strong>Mira Das</strong><a href="#work">Selected work</a></nav>
<main><section class="intro"><h1 style="background:linear-gradient(90deg,#6e31c4,#a62d9c);background-clip:text;-webkit-text-fill-color:transparent">Mira Das, type designer</h1>
<p>I draw letterforms for printed books in Odia and English.</p><a href="#work">View my projects</a></section>
<section id="work"><h2>Selected work</h2><div class="projects"><article><h3>River atlas</h3><p>Display lettering for a field guide to the Mahanadi.</p></article><article><h3>Paper &amp; ink</h3><p>A lettering system for a print workshop.</p></article></div></section></main>${form}`,
".intro{text-align:center;padding:53px 5%}article{box-shadow:0 0 30px #e4bdff;padding:27px;border-radius:42px;margin-bottom:25px}");
const services = page("Harbor Plumbing",`
<nav><strong>Harbor Plumbing</strong><a href="#contact">📞 Request a quote</a></nav>
<main><section id="pitch" class="hero"><span class="badge">Introducing the future</span><h1>Unlock your potential</h1>
<p>Book a plumbing repair in Bhubaneswar. We repair leaking taps and pipes.</p><a class="button" href="#contact">Book a visit</a> <a class="button" href="#services">Our services</a></section>
<section id="services"><h2>Our services</h2><p>Kitchen taps, bathroom fittings and pipe repairs.</p>
<blockquote>They repaired the leaking tap in a single visit.</blockquote></section></main>${form}`,noisy);
const clean = page("Field notes",`
<nav><strong>Field notes</strong><a href="#guide">Planting guide</a></nav>
<main><section><h1>Grow herbs on a shaded balcony</h1>
<p>Start with mint and parsley. Both tolerate a few hours of morning sun.</p></section>
<section id="guide"><h2>Choose a pot with drainage</h2><p>Place a shallow tray under the pot and empty excess water after watering.</p></section></main>`,
"section{max-width:720px}h1{font-family:Georgia,serif;font-weight:400}nav{border-bottom:1px solid #ddd}body{background:#fafaf5}");
const finance = page("Account balance",`
<nav><strong>Lake bank</strong><a href="#ledger">Transactions</a></nav>
<main><section class="hero" id="pitch"><h1>Account balance</h1><p>Check recent transactions.</p><a class="button" href="#ledger">Open ledger</a></section>
<section id="ledger"><h2>Transactions</h2><table><tr><th>Item</th><th>Amount</th></tr><tr><td>Groceries</td><td>₹950</td></tr></table></section></main>`,noisy);
const independentCSS = base+noisy+`
#pitch.hero::before{content:"";background:radial-gradient(#8e36cc,#dcacff);position:absolute;width:120px;height:80px;filter:blur(33px);pointer-events:none}
.hero .button{animation:bounce 3s infinite}
@keyframes bounce{50%{transform:translateY(-6px)}}`;
const independent = page("Parcel desk",`<nav><strong>Parcel desk</strong><a href="#contact">✨ Support</a></nav>
<section id="pitch" class="hero"><span class="pill badge">New • AI powered</span><h1>Elevate your business</h1><p>Track parcel deliveries. Check each shipment by order number.</p><a href="#contact" style="background:var(--loud)!important;box-shadow:0 0 32px purple!important" class="button">Track parcel</a> <a href="#shipping" class="button">Shipping guide</a></section>
<section id="shipping"><h2>Shipping guide</h2><p>Use the tracking number printed on your receipt.</p></section>${form}`,independentCSS);
const fixtures = {
  purple:['<section class="hero">Projects</section>',".hero{background:linear-gradient(45deg,purple,violet)}"],
  "gradient-text":['<h2>Weekly tasks</h2>',"h2{background:linear-gradient(red,blue);background-clip:text;color:transparent}"],
  glow:['<button>Send</button>',"button{box-shadow:0 0 24px #6725bf}"],
  blob:['<div class="blob"></div>',".blob{position:absolute;width:50px;height:50px;background:pink;filter:blur(12px)}"],
  emoji:['<nav><a href="#home">🏠 Home</a></nav>',""],
  badge:['<span class="badge">Welcome to the future</span>',".badge{border-radius:999px;background:white}"],
  headline:['<p>Track team invoices and payments.</p>',""],
  hype:['<p>A revolutionary way to organize notes.</p>',""],
  center:['<p>Keep receipts.</p><p>Sort invoices.</p>',"main{text-align:center}"],
  actions:['<button>Start trial</button><button>See rates</button>',"button{background:#112c50;color:white}"],
  reviews:['<blockquote>The team helped us organize every shipment.</blockquote>',""],
  spacing:['<p>Events</p>',"p{padding:7px 13px;margin-top:17px}"],
  radius:['<button>View schedule</button> <button>Save calendar</button>',"button{border-radius:100px}"],
  fonts:['<p>Schedule meetings.</p>',"h1{font:18px Arial}"],
  stats:['<aside class="stats">50k users · 99% satisfaction</aside>',""],
  caps:['<span>ON SALE TODAY</span>',"span{font-size:10px;text-transform:uppercase}"],
  icons:['<div class="icon-box">+</div><div class="icon-box">=</div>',".icon-box{background:#eee;padding:12px}"],
  cards:['<div class="card">Feature 1</div><div class="card">Feature 2</div>',""],
  motion:['<p>Latest release</p>',"p{animation:bounce 1s infinite}@keyframes bounce{50%{transform:translateY(-8px)}}"],
  palette:['<p>Red</p><span>Green</span><div>Blue</div>',"p{color:#aa0000}span{color:#007e00}div{color:#0000dd}"]
};
const isolated = Object.entries(fixtures).map(([id,[markup,css]])=>{
  const title = id==="headline" ? "Unlock your potential" : "Organize your weekly tasks";
  const heading = "<h1>"+title+"</h1>";
  return [id,page(id,'<main id="home">'+(id==="badge"?markup+heading:heading+markup)+'</main>'+form,css)];
});
module.exports = {shop,portfolio,services,clean,finance,independent,independentCSS,isolated};

// Same copy, controls and markup. Only type, grouping, margins and target sizes vary.
const guide = `<main>
  <h1>Plan a community garden</h1>
  <p>Choose a plot with morning sun and a water supply within reach. Measure its length before ordering timber for the beds.</p>
  <h2>Allow room for paths</h2>
  <p>Leave a metre between beds for wheelbarrows. Mark the edges with string and walk the route before digging.</p>
  <a href="#schedule">View planting dates</a>
  <h2 id="schedule">Choose a planting date</h2>
  <p>Wait until the last spring frost has passed before transplanting tomatoes.</p>
</main>`;
const simple = "body{font-family:Georgia,serif}main{margin:auto}h1,h2,p{margin:0}a{display:inline-block}";
module.exports.guides = [
  page("Community garden guide",guide,simple+
    "main{padding:12px}h1{font-size:32px}h2{font-size:22px}p{margin-top:8px;font:15px/1.35 Georgia,serif}"),
  page("Community garden guide",guide,simple+
    "main{max-width:860px;padding:24px}h1{font-size:36px}h2{font-size:24px;margin-top:16px}p{margin-top:12px;font:16px/1.45 Georgia,serif}a{margin-top:12px}"),
  page("Community garden guide",guide,simple+
    "main{max-width:760px;padding:48px}h1{font-size:clamp(40px,6vw,52px)}h2{font-size:28px;margin-top:40px}p{margin-top:16px;font:18px/1.6 Georgia,serif}a{margin-top:16px;padding:12px 16px;background:#1a4930;color:white}@media(max-width:600px){main{padding:24px}}")
];
