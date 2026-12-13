"use strict";

const studioFlow = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>StudioFlow</title>
<style>
* { box-sizing: border-box; }
body { margin: 0; font: 16px system-ui, sans-serif; color: #231238; background: #fbf8ff; }
nav { display: flex; justify-content: space-between; padding: 20px; background: #fff; }
.hero { position: relative; overflow: hidden; padding: 55px 24px; text-align: center; background: linear-gradient(135deg, #efd9ff, #bda1fb); }
.blob { position: absolute; width: 110px; height: 110px; border-radius: 50%; background: #9755ec; filter: blur(40px); pointer-events: none; }
.badge { display: inline-block; border-radius: 999px; padding: 6px 15px; background: #fff; }
h1 { font-size: clamp(30px, 7vw, 58px); line-height: 1; margin: 18px auto; background: linear-gradient(90deg, #521076, #8b35df); -webkit-background-clip: text; background-clip: text; color: transparent; }
p { line-height: 1.6; }
.button { display: inline-block; color: #fff; background: linear-gradient(90deg, #6b21a8, #7c27c7); padding: 12px 16px; border-radius: 999px; box-shadow: 0 0 25px #a34bff; }
.features { padding: 24px; text-align: center; }
.card { width: 680px; text-align: center; }
</style>
</head>
<body>
<nav><strong>✨ StudioFlow</strong><a href="#features">🚀 Features</a></nav>
<section class="hero">
<div class="blob" aria-hidden="true"></div>
<span class="badge">✨ Introducing the future</span>
<h1>Transform the way you work</h1>
<p>A revolutionary workspace for freelance designers to track client approvals.</p>
<a class="button primary" href="#features">Explore features</a>
<a class="button primary" href="#features">Get started</a>
</section>
<section class="features" id="features"><h2>Keep client feedback in one place</h2><p class="card">Share a design, collect comments, and see who has approved the final version.</p></section>
</body>
</html>`;


const novaBoost = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>NovaBoost</title>
<style>
*{box-sizing:border-box}
:root{--brand:linear-gradient(125deg,#923ad8,#5941ef)}
body{margin:0;color:#221c36;font:18px/1.55 Arial,sans-serif;background:#fcfaff}
nav,nav div,.actions,.line,.board header{display:flex;align-items:center;gap:24px}
nav,.board header{justify-content:space-between}
nav{padding:20px 5%;background:white;flex-wrap:wrap}
nav strong{font-size:26px;letter-spacing:-1px}
nav a{color:inherit;text-decoration:none;font-size:16px}
.hero{text-align:center;padding:54px 5% 45px;position:relative;background:linear-gradient(120deg,#f6e1ff,#d5c3ff);overflow:hidden}
.hero::before{content:"";width:270px;height:270px;position:absolute;top:-100px;left:-80px;border-radius:50%;background:#b050fb;filter:blur(70px);pointer-events:none}
.badge{display:inline-block;color:#6b23b0;background:white;padding:7px 19px;font-size:15px;border-radius:999px}
h1{font-size:clamp(40px,6vw,76px);letter-spacing:-.05em;line-height:1.04;margin:23px auto;font-weight:800;max-width:17ch;background:var(--brand);background-clip:text;-webkit-text-fill-color:transparent}
.hero p{max-width:560px;margin:0 auto 22px;font-size:21px}
.actions{justify-content:center;flex-wrap:wrap;gap:14px}
.button{background:var(--brand);padding:14px 28px;border-radius:999px;color:white;text-decoration:none;box-shadow:0 0 24px #a155ed;font-weight:700}
.board{margin:40px auto 0;text-align:left;background:white;padding:24px;width:100%;max-width:700px;border-radius:32px;box-shadow:0 0 42px #b9a0f2;font-size:16px}
.board header{font-size:18px;margin-bottom:16px}
.board small{font-size:14px;color:#505d5b}
.line{border-top:1px solid #e3e8e6;padding:16px 0;gap:12px}
.line span:first-child{flex:1;font-weight:500}
.line span:last-child{font:14px monospace;width:4ch;text-align:right}
.track{height:8px;width:26%;background:#e9edec;border-radius:2px;overflow:hidden}
.track i{display:block;height:100%;background:#8d43ef}
#features{text-align:center;padding:28px 5% 52px}
.cards{display:grid;grid-template-columns:repeat(3,1fr);gap:19px}
.card{padding:21px;background:#fff;border-radius:28px;box-shadow:0 0 20px #ecdfff}
.icon-box{padding:12px;background:#f4eaff;display:inline-block;border-radius:16px;font-size:24px;line-height:1}
h3{margin:8px 0}.card p{margin:0;font-size:16px}
footer{padding:24px 5%;border-top:1px solid #ddd}
footer a{color:inherit}
@media(max-width:740px){.cards{grid-template-columns:1fr}nav div{gap:12px}nav{gap:12px}.board{padding:16px}.line{font-size:14px}}
</style>
</head>
<body>
<nav><strong>🚀 NovaBoost</strong><div><a href="#features">✨ Features</a><a href="#projects">Projects</a><a href="#contact">Contact</a></div></nav>
<main>
<section class="hero">
<div>
<span class="badge">✨ Introducing the future</span>
<h1>Transform the way you work</h1>
<p>A revolutionary workspace to plan projects and track team progress. Assign tasks, set deadlines and see what’s on schedule.</p>
<div class="actions"><a class="button" href="#projects">Get started</a><a class="button" href="#features">Explore features</a></div>
</div>
<figure id="projects" class="board">
<header><strong>Project overview</strong><small>Progress</small></header>
<div class="line"><span>Website launch</span><span class="track"><i style="width:84%"></i></span><span>84%</span></div>
<div class="line"><span>Brand refresh</span><span class="track"><i style="width:62%"></i></span><span>62%</span></div>
<div class="line"><span>Product research</span><span class="track"><i style="width:40%"></i></span><span>40%</span></div>
<div class="line"><span>Mobile release</span><span class="track"><i style="width:28%"></i></span><span>28%</span></div>
</figure>
</section>
<section id="features"><h2>From kickoff to delivery</h2>
<div class="cards">
<article class="card"><span class="icon-box">☷</span><h3>Plan projects</h3><p>Break a project into tasks and set a deadline for each one.</p></article>
<article class="card"><span class="icon-box">◎</span><h3>Assign owners</h3><p>See who is responsible for the next step on each task.</p></article>
<article class="card"><span class="icon-box">↗</span><h3>Track progress</h3><p>Compare completed tasks with the work still in progress.</p></article>
</div></section>
</main>
<footer id="contact"><a href="mailto:hello@example.com">Contact NovaBoost</a></footer>
</body></html>`;
