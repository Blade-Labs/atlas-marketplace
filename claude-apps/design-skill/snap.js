// Draw a finished design (HTML text, no scripts) as pictures Claude can look at.
// Works in an artifact: no network except the artifact's own fonts/ folder. Returns PNG/JPEG Blobs, top to bottom.
// fonts/index.json = [{family, style, weight, file}] ; missing fonts are listed in result.missing.
async function snap(html, {w = 1280, slice = 940, scale = 1, type = 'image/png', maxSlices = 8} = {}) {
  const f = document.createElement('iframe');
  f.setAttribute('sandbox', 'allow-same-origin');            // we may read it; its scripts never run
  f.style.cssText = `position:fixed;left:-99999px;top:0;width:${w}px;height:800px;border:0`;
  f.srcdoc = html;
  const loaded = new Promise(r => f.onload = r);
  document.body.append(f);
  try {
    await loaded;
    const d = f.contentDocument, win = f.contentWindow, root = d.documentElement;
    const later = (p, ms) => Promise.race([p, new Promise(r => setTimeout(r, ms))]);
    await later(d.fonts.ready, 4000);
    for (const a of d.getAnimations()) {                      // freeze every animation at its end
      try { a.effect.getComputedTiming().endTime === Infinity ? a.pause() : a.finish(); a.commitStyles() } catch {}
    }
    const h = Math.ceil(Math.max(root.scrollHeight, d.body.scrollHeight));
    // the fonts really used, as data: addresses, because a picture may load nothing
    const used = new Set(), missing = new Set();
    for (const e of d.querySelectorAll('body, body *'))
      for (const p of [null, '::before', '::after']) used.add(win.getComputedStyle(e, p).fontFamily.split(',')[0].replace(/["']/g, '').trim());
    const index = await (await fetch('fonts/index.json')).json(), generic = /^(serif|sans-serif|monospace|cursive|system-ui|ui-.*|Arial|Helvetica|Georgia|Times.*|Courier New)$/i;
    let faces = '';
    for (const name of used) {
      const hits = index.filter(x => x.family === name);
      if (!hits.length && name && !generic.test(name)) missing.add(name);
      for (const x of hits) faces += `@font-face{font-family:"${x.family}";font-style:${x.style};font-weight:${x.weight};src:url(${await dataURL('fonts/' + x.file)})}\n`;
    }
    // canvases lose their picture when copied, so swap in images of them
    for (const c of d.querySelectorAll('canvas')) { const i = d.createElement('img'); i.src = c.toDataURL(); i.style.cssText = c.style.cssText; i.className = c.className; i.width = c.clientWidth; i.height = c.clientHeight; c.replaceWith(i) }
    d.querySelectorAll('link,script,noscript,base,meta').forEach(e => e.remove());
    d.querySelectorAll('input:checked').forEach(e => e.setAttribute('checked', ''));
    // a picture has no links and no window height: write down what those gave us
    for (const a of d.querySelectorAll('a[href]')) { const c = win.getComputedStyle(a); a.style.color = c.color; a.style.textDecoration = c.textDecoration }
    const px = t => t.replace(/(-?\d*\.?\d+)[dsl]?vh\b/g, (_, n) => n * 8 + 'px');
    for (const s of d.querySelectorAll('style')) s.textContent = px(s.textContent.replace(/@import[^;]+;/g, ''));
    for (const e of d.querySelectorAll('[style*="vh"]')) e.setAttribute('style', px(e.getAttribute('style')));
    const st = d.createElement('style');
    st.textContent = faces + '*,*::before,*::after{animation:none!important;transition:none!important}';
    d.head.append(st);
    // body background belongs to the whole page in a browser; in a picture we must paint it ourselves
    const cs = win.getComputedStyle(root), cb = win.getComputedStyle(d.body);
    const clear = c => c.backgroundColor === 'rgba(0, 0, 0, 0)' && c.backgroundImage === 'none';
    const bg = clear(cs) ? cb : cs, rem = cs.fontSize;
    const xml = new XMLSerializer().serializeToString(root);
    const out = []; out.height = h; out.missing = [...missing];
    for (let y = 0; y < h && out.length < maxSlices; y += slice) {
      const sh = Math.min(slice, h - y);
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" style="font-size:${rem}"><foreignObject width="${w}" height="${h}"><div xmlns="http://www.w3.org/1999/xhtml" style="height:${h}px;background:${bg.background.replace(/"/g, "'")}">${xml}</div></foreignObject></svg>`;
      const img = new Image(); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
      await img.decode(); if (!y) { await new Promise(r => setTimeout(r, 150)); await img.decode() }  // Safari needs a second look for fonts
      const c = document.createElement('canvas'); c.width = w * scale; c.height = sh * scale;
      const g = c.getContext('2d'); g.scale(scale, scale); g.drawImage(img, 0, -y, w, h);
      out.push(await new Promise((r, no) => c.toBlob(b => b ? r(b) : no(new Error('no picture')), type, .92)));
    }
    return out;
  } finally { f.remove() }
}
async function dataURL(url) {
  const b = await (await fetch(url)).blob();
  return new Promise(r => { const x = new FileReader(); x.onload = () => r(x.result.replace(/^data:[^;]*/, 'data:font/woff2')); x.readAsDataURL(b) });
}
