# Writes index.html: the Atlas Marketplace page. Run: python3 build.py
import re,pathlib
H=pathlib.Path(__file__).parent;B=H.parent/'claude-apps/design-skill/brand'
svg=lambda n:re.sub(r'\s*\n\s*',' ',(B/n).read_text())
atlas=svg('atlas.svg').replace(' role="img" aria-label="Atlas"',' class="lock" aria-hidden="true"').replace('<path fill="#001910" d="M503','<path class="word" d="M503')
assert 'class="word"' in atlas
blade=svg('blade-labs.svg');APP='https://claude.ai/artifact/Ue1Hu5SYmeAewqw3d4tG1u'
arrow='<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>'
soon=[
('writing','Writing','Sounds like you, not like AI.','Writing skill','mint','''<div class="t w1"><p><s>In today’s fast-paced world,</s></p><p><s>we’re excited to announce</s></p><p><mark>The new menu starts Monday.</mark></p></div>'''),
('writing','Posts','LinkedIn and X, in your voice.','Posts skill','sky','''<div class="t post"><i class="av">M</i><b>Mara Lind</b><span>Baker</span><p>We threw out 40 loaves on Tuesday. Here is what we changed.</p></div>'''),
('writing','Newsletter','One idea, one clear next step.','Newsletter skill','butter','''<div class="t mail"><p class="on"><b>Why we close on Mondays</b><span>09:12</span></p><p><b>Rye is back</b><span>1 Jun</span></p><p><b>Three recipes for old bread</b><span>4 May</span></p></div>'''),
('writing','Reports','The answer first, then the proof.','Report skill','lilac','''<div class="t rep"><b>Sales rose 12%</b><div class="bars"><i style="height:38%"></i><i style="height:52%"></i><i style="height:47%"></i><i style="height:70%"></i><i class="hi" style="height:92%"></i></div></div>'''),
('business','Your customer','Who buys, and what made them look.','Customer file','coral','''<div class="t cust"><i class="av">J</i><b>Jonas, café owner</b><p>“I need bread at six, every day.”</p><div><span>Switched after 3 late deliveries</span></div></div>'''),
('business','Your offer','What you promise, and the price.','Offer file','mint','''<div class="t off"><span>Café plan</span><b>€90 <small>a week</small></b><p>✓ At your door by six</p><p>✓ Late once? That day is free</p></div>'''),
('business','Your business','Stop explaining it in every chat.','Company file','sky','''<div class="t fact"><p><span>We are</span><b>A bakery in Leeds</b></p><p><span>We sell to</span><b>12 cafés</b></p><p><span>Never say</span><b>“Artisanal”</b></p></div>'''),
('business','Decisions','What was decided, and why.','Decision file','butter','''<div class="t dec"><p class="no">Open a second shop</p><p class="yes">Deliver to cafés</p><span>Why: rent is up 30%</span></div>''')]
cards=''.join(f'''<li class="card soon" data-k="{k}"><div class="art {c}" aria-hidden="true">{a}</div><h3>{n}</h3><p>{d}</p><div class="foot"><span class="get">{f}</span><span class="tag">Coming soon</span></div></li>''' for k,n,d,f,c,a in soon)
H_=f'''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Atlas Marketplace</title>
<meta name="description" content="Free apps that run in your own Claude. Each one gives you finished work and a skill you keep.">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Quicksand:wght@600;700&display=swap">
<style>{(H/'page.css').read_text()}</style></head><body>
<header><a class="by" href="https://console.bladelabs.io/atlas" aria-label="Atlas Marketplace, by Blade Labs">{atlas}<b>marketplace</b><em>by</em><span class="blade">{blade}</span></a><nav><a href="https://bladelabs.io/atlas/guide/">Guide</a><a class="btn lime" href="https://console.bladelabs.io/atlas">Get Atlas</a></nav></header>
<main><div class="top"><div><h1>Teach Claude how you work.</h1><p><strong class="free">Free</strong> apps that run in your own Claude. Each one leaves you with finished work and a skill or file you keep.</p></div>
<div class="seg" role="group" aria-label="Show"><button aria-pressed="true" data-f="all">All</button><button aria-pressed="false" data-f="design">Design</button><button aria-pressed="false" data-f="writing">Writing</button><button aria-pressed="false" data-f="business">Business</button></div></div>
<ul class="grid" id="grid"><li class="card main" data-k="design"><a href="{APP}" target="_blank" rel="noopener" aria-label="Open Design in Claude"><div class="art lime" aria-hidden="true"><img class="p1" src="img/web-payroll.jpg" alt=""><img class="p2" src="img/deck-chart.jpg" alt=""><img class="p3" src="img/pdf-dark.jpg" alt=""></div>
<div class="body"><div><h2>Design</h2><p>Make a website, deck or PDF with Claude. Pick what you like, and it learns your taste.</p><div class="foot"><span class="get">Design skill</span><span class="get">Website, deck or PDF</span></div></div><span class="btn go">Open in Claude {arrow}</span></div></a></li>{cards}</ul>
<section class="how"><h2>Every app adds to one folder</h2><ol><li><i class="n butter">1</i><h3>Make something real</h3><p>You choose, Claude does the work. You leave with the finished piece.</p></li><li><i class="n sky">2</i><h3>Keep what it learned</h3><p>Download it, or save it to My Atlas in your Google Drive or OneDrive.</p></li><li><i class="n lilac">3</i><h3>Add the next one</h3><p>Design, then writing, then your business. The folder knows you better each time.</p></li></ol></section>
<section class="end"><div class="big">{atlas}</div><div><h2>Give all your AI apps this folder</h2><p>Atlas is a desktop app. Open My Atlas in it, connect your AI apps, and they can all use what you saved.</p></div><a class="btn lime" href="https://console.bladelabs.io/atlas">Get Atlas</a></section></main>
<footer><span>Names and numbers in the pictures are invented examples.</span></footer>
<script>const g=document.getElementById('grid');for(const b of document.querySelectorAll('[data-f]'))b.onclick=()=>{{const f=b.dataset.f,go=()=>{{for(const x of document.querySelectorAll('[data-f]'))x.setAttribute('aria-pressed',x===b);for(const c of g.children)c.hidden=f!=='all'&&c.dataset.k!==f;g.dataset.f=f}};document.startViewTransition&&!matchMedia('(prefers-reduced-motion:reduce)').matches?document.startViewTransition(go):go()}}</script></body></html>'''
(H/'index.html').write_text(H_)
