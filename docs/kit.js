// Первый экран: рамка с деталями. Деталь это твоё правило: отломил, и выдумка модели на экране телефона стала правдой.
{
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const hero = $('.hero'), canvas = $('#relief'), kit = $('#kit'), phone = $('#phone'), parts = $$('#kit .part'), slots = $$('#bay i'), rows = $$('#phone [data-i]'), h1 = $('.hero h1');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  // сколько проверок из 20 закрывает каждая деталь: взято из настоящего запуска Опуса 5.6 с одной строки (10 из 20)
  const give = [1, 3, 2, 1, 2, 1], base = 10, on = new Set();
  const SEA = [32, 196, 178], SUN = [255, 205, 46], INK = [19, 38, 40], RED = [255, 91, 69], WHITE = [246, 250, 249];
  const rr = (c, x, y, w, h, r) => { c.beginPath(); c.roundRect(x, y, w, h, r); };

  // рисунки деталей в квадрате 100 на 100
  const icons = [
    c => { rr(c, 8, 14, 84, 26, 9); c.fill(); for (let i = 0; i < 6; i++) { rr(c, 10 + i * 14, 24, 9, 62, 4.5); c.fill(); } },                                             // расчёска: мастера
    c => { rr(c, 10, 16, 58, 56, [8, 8, 24, 24]); c.fill(); c.lineWidth = 11; c.beginPath(); c.arc(70, 38, 15, -1.45, 1.45); c.stroke(); rr(c, 4, 78, 78, 11, 5.5); c.fill(); }, // чашка: перерыв
    c => { c.beginPath(); c.arc(50, 50, 43, 0, 7); c.fill(); },                                                                                                            // часы: сроки
    c => { c.lineWidth = 23; c.beginPath(); c.moveTo(21, 21); c.lineTo(79, 79); c.moveTo(79, 21); c.lineTo(21, 79); c.stroke(); },                                          // крест: отмена
    c => { rr(c, 23, 5, 54, 90, 13); c.fill(); },                                                                                                                          // телефон: лимит
    c => { c.beginPath(); c.moveTo(46, 8); c.lineTo(84, 8); c.arcTo(92, 8, 92, 16, 8); c.lineTo(92, 54); c.lineTo(52, 92); c.arcTo(46, 98, 40, 92, 8); c.lineTo(8, 60); c.arcTo(2, 54, 8, 48, 8); c.closePath(); c.fill(); }]; // ценник
  const reach = [.36, .36, .4, .16, .26, .38]; // докуда литник доходит до детали
  const carve = [c => { rr(c, 18, 22, 64, 6, 3); c.fill(); }, c => { rr(c, 20, 27, 7, 28, 3.5); c.fill(); },
    c => { c.lineWidth = 8; c.beginPath(); c.moveTo(50, 24); c.lineTo(50, 52); c.lineTo(68, 62); c.stroke(); }, null,
    c => { rr(c, 31, 16, 38, 56, 5); c.fill(); c.beginPath(); c.arc(50, 83, 5, 0, 7); c.fill(); },
    c => { c.beginPath(); c.arc(76, 24, 7, 0, 7); c.fill(); c.lineWidth = 7; c.beginPath(); c.moveTo(56, 38); c.lineTo(36, 74); c.stroke(); c.beginPath(); c.arc(35, 48, 6.5, 0, 7); c.fill(); c.beginPath(); c.arc(58, 65, 6.5, 0, 7); c.fill(); }];

  let st = null, plate = null, sprites = [], P = [], box, dpr = 1, live = false, seen = true, L = { x: 0, y: 0, tx: 0, ty: 0 }, held = 0, hov = -1, shake = 0;
  try { st = window.Relief?.stage(canvas); } catch (e) { console.warn('рельеф не включился:', e.message); }

  const at = el => { const r = el.getBoundingClientRect(); return { x: r.left - box.left, y: r.top - box.top, w: r.width, h: r.height, cx: r.left - box.left + r.width / 2, cy: r.top - box.top + r.height / 2 }; };
  function words(el) { const out = [], cs = getComputedStyle(el), t = el.firstChild, s = t.data, re = /\S+/g; let m; const mc = document.createElement('canvas').getContext('2d'); mc.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`; const k = mc.measureText('Ы'), A = k.fontBoundingBoxAscent, D = k.fontBoundingBoxDescent;
    while ((m = re.exec(s))) { const r = document.createRange(); r.setStart(t, m.index); r.setEnd(t, m.index + m[0].length); const b = r.getBoundingClientRect(); out.push([m[0], b.left - box.left, b.top - box.top + (b.height - A - D) / 2 + A]); } return { out, font: mc.font }; }

  function bake() {
    box = hero.getBoundingClientRect(); const w = box.width, h = box.height; if (!w || !h) return; dpr = Math.min(devicePixelRatio || 1, w > 900 ? 1.35 : 2, Math.sqrt(2.4e6 / (w * h)));
    const k = at(kit), ph = at(phone), ps = parts.map(p => at($('i', p))), T = words(h1), hb = at(h1), cols = ps.filter(p => Math.abs(p.cy - ps[0].cy) < 5).length, R = w < 700 ? 9 : 12;
    const frame = c => { c.lineWidth = R; rr(c, k.x + R / 2, k.y + R / 2, k.w - R, k.h - R, 24); c.stroke(); c.beginPath(); for (let i = 1; i < cols; i++) { const x = (ps[i - 1].cx + ps[i].cx) / 2; c.moveTo(x, k.y + R / 2); c.lineTo(x, k.y + k.h - R / 2); } for (let i = cols; i < 6; i += cols) { const y = (at(parts[i - cols]).y + at(parts[i - cols]).h + at(parts[i]).y) / 2; c.moveTo(k.x + R / 2, y); c.lineTo(k.x + k.w - R / 2, y); } c.stroke(); };
    const gates = c => { c.lineWidth = R * .55; c.beginPath(); ps.forEach((p, i) => { const col = i % cols, lx = col ? (ps[i - 1].cx + p.cx) / 2 : k.x + R / 2, rx = col < cols - 1 ? (p.cx + ps[i + 1].cx) / 2 : k.x + k.w - R / 2; const e = p.w * reach[i]; c.moveTo(lx, p.cy); c.lineTo(p.cx - e, p.cy); c.moveTo(rx, p.cy); c.lineTo(p.cx + e, p.cy); }); c.stroke(); };
    const pads = c => ps.forEach(p => { rr(c, p.x - 5, p.y - 5, p.w + 10, p.h + 10, 18); c.fill(); });
    const kb = [k.x - 4, k.y - 4, k.w + 8, k.h + 8];
    const b = window.Relief.bake(w, h, dpr, SEA, [
      { draw: pads, h: 5, bev: 5, cut: true, box: kb }, { draw: frame, h: 9, bev: R / 2, color: SUN, box: kb }, { draw: gates, h: 6, bev: R * .28, color: SUN, box: kb },
      { draw: c => { c.font = T.font; T.out.forEach(([s, x, y]) => c.fillText(s, x, y)); }, h: 9, bev: 5, color: INK, box: [hb.x - 6, hb.y - 6, hb.w + 40, hb.h + 12] },
      { draw: c => { rr(c, ph.x, ph.y, ph.w, ph.h, 34); c.fill(); }, h: 17, bev: 15, color: INK, box: [ph.x - 2, ph.y - 2, ph.w + 4, ph.h + 4] },
      { draw: c => slots.forEach(s => { const r = at(s); rr(c, r.x, r.y, r.w, r.h, 9); c.fill(); }), h: 6, bev: 4, cut: true, box: [ph.x, ph.y, ph.w, ph.h] }]);
    st.size(w, h, dpr); st.free(plate); plate = st.load(b);
    sprites.forEach(st.free); sprites = icons.map((ic, i) => { const z = ps[i].w, pad = 8, f = c => { c.translate(pad, pad); c.scale(z / 100, z / 100); }, wrap = d => c => { c.save(); f(c); d(c); c.restore(); }; const ly = [{ draw: wrap(ic), h: 13, bev: 9, color: SUN }]; if (carve[i]) ly.push({ draw: wrap(carve[i]), h: 6, bev: 4, cut: true }); return st.load(window.Relief.bake(z + pad * 2, z + pad * 2, Math.min(dpr * 1.3, 2), null, ly)); });
    P = ps.map((p, i) => { const s = at(slots[i]), a = { x: p.cx, y: p.cy, s: 1 }, z = { x: s.cx, y: s.cy, s: s.w * .8 / p.w }, o = P[i], t = on.has(i) ? 1 : 0; return { a, z, t: o ? o.t : t, v: 0, r: o ? o.r : 0, vr: 0, lift: 0, to: t }; });
    if (!held) { L.x = L.tx = w * .3; L.y = L.ty = h * .08; } hero.classList.add('gl'); wake();
  }

  let last = 0;
  function frame(now) {
    const dt = Math.min(.033, (now - last) / 1000 || .016); last = now; let busy = 0; if (!seen || st.lost()) { live = false; return; }
    L.x += (L.tx - L.x) * (1 - Math.exp(-dt * 7)); L.y += (L.ty - L.y) * (1 - Math.exp(-dt * 7)); busy += Math.abs(L.tx - L.x) + Math.abs(L.ty - L.y) > .6;
    st.light(L.x, L.y, 300); st.draw(plate);
    const pose = P.map((p, i) => { p.v += ((p.to - p.t) * 62 - p.v * 11.5) * dt; p.t += p.v * dt; p.vr += (-p.r * 90 - p.vr * 10) * dt; p.r += p.vr * dt; const h = hov === i && !on.has(i) ? 1 : 0; p.lift += (h - p.lift) * (1 - Math.exp(-dt * 14)); busy += Math.abs(p.to - p.t) + Math.abs(p.v) * .05 + Math.abs(p.vr) * .02 + Math.abs(h - p.lift) > .003;
      const t = p.t, air = Math.max(0, Math.sin(Math.min(1, Math.max(0, t)) * Math.PI)), z = air * 120 + p.lift * 16 + (1 - Math.min(1, t)) * 2; return { x: p.a.x + (p.z.x - p.a.x) * t, y: p.a.y + (p.z.y - p.a.y) * t - air * 70, s: (p.a.s + (p.z.s - p.a.s) * t) * (1 + air * .55 + p.lift * .07), r: p.r, z }; });
    pose.forEach((q, i) => { if (q.z > 3) { const dx = (q.x - L.x) / 300, dy = (q.y - L.y) / 300; st.draw(sprites[i], { ...q, x: q.x + dx * q.z * .7 + 2, y: q.y + dy * q.z * .7 + 5, shadow: true, a: .42, blur: Math.min(5, 1 + q.z * .035) }); } });
    pose.forEach((q, i) => st.draw(sprites[i], q));
    if (busy) requestAnimationFrame(frame); else live = false;
  }
  const wake = () => { if (st && plate && !live) { live = true; last = performance.now(); requestAnimationFrame(frame); } };

  /* ---------- телефон ---------- */
  const score = $('#kit-score'), pips = $('#pips'), said = $('#kit-said'); let shown = base, tick = 0;
  pips.append(...Array.from({ length: 20 }, () => document.createElement('i')));
  const paint = () => { const n = base + [...on].reduce((s, i) => s + give[i], 0); clearInterval(tick); const go = () => { shown += Math.sign(n - shown); score.textContent = shown; $$('i', pips).forEach((e, i) => e.classList.toggle('on', i < shown)); if (shown === n) clearInterval(tick); }; if (calm.matches) shown = n; go(); if (shown !== n) tick = setInterval(go, 70);
    rows.forEach(r => { const y = on.has(+r.dataset.i); r.classList.toggle('real', y); $('.v', r).textContent = y ? r.dataset.b : r.dataset.a; $('.w', r).textContent = y ? 'ты сказал' : 'выдумал'; });
    said.textContent = on.size === 6 ? 'Все правила на месте. Столько же, 20 из 20, набрали обе настоящие сборки Опуса с полным брифом.' : on.size ? `Сказано правил: ${on.size} из 6. Остальное модель додумала.` : 'Модель знает только «сделай сайт записи в барбершоп». Остальное додумала.'; };
  const snap = (i, yes) => { yes ? on.add(i) : on.delete(i); parts[i].setAttribute('aria-pressed', yes); if (P[i]) { P[i].to = yes ? 1 : 0; if (calm.matches) { P[i].t = P[i].to; P[i].v = 0; } else P[i].vr = (i % 2 ? -1 : 1) * 9; } window.Sound?.snap(yes); paint(); wake(); $('#kit-all').textContent = on.size === 6 ? 'Вернуть все на рамку' : 'Отломить все'; };
  parts.forEach((p, i) => { p.addEventListener('click', () => snap(i, !on.has(i))); p.addEventListener('pointerenter', () => { hov = i; wake(); }); p.addEventListener('pointerleave', () => { if (hov === i) hov = -1; wake(); }); p.addEventListener('focus', () => { hov = i; wake(); }); p.addEventListener('blur', () => { if (hov === i) hov = -1; wake(); }); });
  $('#kit-all').addEventListener('click', () => { const yes = on.size < 6; parts.forEach((_, i) => { if (on.has(i) !== yes) setTimeout(() => snap(i, yes), calm.matches ? 0 : i * 110); }); });
  paint();

  if (st) {
    hero.addEventListener('pointermove', e => { const b = hero.getBoundingClientRect(); held = 1; L.tx = e.clientX - b.left; L.ty = e.clientY - b.top - 40; wake(); });
    new IntersectionObserver(([e]) => { seen = e.isIntersecting; if (seen) wake(); }).observe(hero);
    let t = 0, was = ''; const again = () => { clearTimeout(t); t = setTimeout(() => { const b = hero.getBoundingClientRect(), k = Math.round(b.width) + 'x' + Math.round(b.height); if (k !== was) { was = k; bake(); } }, 120); };
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); hero.classList.remove('gl'); });
    (document.fonts?.load ? Promise.race([Promise.all([document.fonts.load('800 40px Unbounded', 'Вы'), document.fonts.ready]), new Promise(r => setTimeout(r, 2500))]) : Promise.resolve()).then(() => { again(); new ResizeObserver(again).observe(hero);
      if (!calm.matches) { L.x = -200; setTimeout(() => { if (!held) { L.tx = hero.clientWidth * .62; L.ty = hero.clientHeight * .2; wake(); } }, 500); } });
  }
  window.Kit = { snap, on, bake };
}
