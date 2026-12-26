// Поведение страницы: шаги, модели, конструктор, связки, список, словарь. Тексты лежат в content.js, результаты опытов в data.js
{
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const make = (tag, props = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) k in e ? e[k] = v : e.setAttribute(k, v); e.append(...kids); return e; };
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const keep = { get(k, d) { try { return JSON.parse(localStorage.getItem('vibe-' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('vibe-' + k, JSON.stringify(v)); } catch {} } };
  const ru = n => (Math.round(n * 10) / 10).toLocaleString('ru-RU');

  /* ---------- копирование ---------- */
  async function copy(text, btn, node) {
    let ok = false;
    try { await navigator.clipboard.writeText(text); ok = true; } catch {
      const t = make('textarea', { value: text }); t.style.cssText = 'position:fixed;opacity:0'; (btn.closest('dialog') || document.body).append(t); t.select();
      try { ok = document.execCommand('copy'); } catch {} t.remove();
    }
    if (!ok && node) { getSelection().selectAllChildren(node); }
    const was = btn.dataset.was || (btn.dataset.was = btn.textContent);
    btn.textContent = ok ? 'Скопировано' : 'Выделено, нажми Ctrl+C'; btn.classList.toggle('done', ok);
    clearTimeout(btn._t); btn._t = setTimeout(() => { btn.textContent = was; btn.classList.remove('done'); }, 1800);
  }
  // Листок с промптом: подпись, кнопка, текст. Места в [скобках] подсвечиваются: их надо заменить своим.
  function dress(say) {
    const pre = $('pre', say); if (!pre || $('.copy', say)) return say;
    const text = pre.textContent.trim(); pre.replaceChildren(...text.split(/(\[[^\]]+\])/).map(x => /^\[/.test(x) ? make('em', {}, x) : x));
    const b = make('button', { className: 'copy', type: 'button' }, 'Копировать'); b.addEventListener('click', () => copy(pre.textContent, b, pre));
    say.prepend(make('header', {}, make('span', {}, say.dataset.to || 'Скажи агенту'), b)); return say;
  }
  const say = (text, to) => { const d = make('div', { className: 'say' }, make('pre', {}, text)); d.dataset.to = to || 'Скажи агенту'; return dress(d); };
  $$('.say').forEach(dress);

  /* ---------- лампы в лаборатории ---------- */
  $$('[data-leds]').forEach(d => { const rows = d.dataset.leds.split('|').map(r => [...r].map(Number)); d.classList.add('leds'); d.style.setProperty('--rows', rows.length); d.setAttribute('role', 'img'); for (let x = 0; x < rows[0].length; x++) { if (rows[0].length === 20 && x === 12) d.append(make('i', { className: 'gap' })); rows.forEach(r => d.append(make('i', { className: r[x] ? 'on' : '' }))); } });

  /* ---------- шаги: открыт один, остальные под рукой ---------- */
  const path = $('ol.path'), lis = $$('ol.path > li');
  if (path) { const rail = make('div', { className: 'rail' }), seen = new Set(keep.get('steps', [])); let cur = 0;
    const names = ['Попроси вопросы', 'Ответь цифрами', 'Запиши бриф', 'Собери малое', 'Сохранись', 'Потрогай сам', 'Чини по одной'];
    const show = (i, move) => { if (move) { for (let k = 0; k < i; k++) seen.add(k); keep.set('steps', [...seen]); } cur = i; keep.set('step', i); lis.forEach((l, k) => l.classList.toggle('on', k === i)); [...rail.children].forEach((b, k) => { k === i ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current'); b.classList.toggle('was', seen.has(k) && k !== i); }); };
    lis.forEach((l, i) => { const b = make('button', { type: 'button', 'aria-label': `Шаг ${i + 1}: ${names[i]}` }, make('i', {}, String(i + 1)), make('b', {}, names[i])); b.addEventListener('click', () => { window.Sound?.snap(true); show(i); }); rail.append(b);
      const nav = make('div', { className: 'go2' }); if (i < lis.length - 1) nav.append(Object.assign(make('button', { type: 'button', className: 'btn' }, 'Сделал, дальше'), { onclick: () => { window.Sound?.snap(true); show(i + 1, true); const h = $('h3', lis[i + 1]); h.tabIndex = -1; h.focus({ preventScroll: true }); if (path.getBoundingClientRect().top < 60) rail.scrollIntoView({ block: 'start', behavior: calm.matches ? 'auto' : 'smooth' }); } })); else nav.append(Object.assign(make('button', { type: 'button', className: 'btn' }, 'К шагу 4, следующая просьба'), { onclick: () => { window.Sound?.win(); show(3); rail.scrollIntoView({ block: 'nearest' }); } })); l.append(nav); });
    path.before(rail); show(Math.min(keep.get('step', 0), lis.length - 1)); }

  /* ---------- четыре модели, три просьбы ---------- */
  if ($('#models') && window.MODELS) { const M = window.MODELS, pick = { m: 'opus', a: 'short' };
    const row = (host, list, k) => list.forEach(x => { const b = make('button', { type: 'button' }, x.name, make('small', {}, x.note)); b.dataset.v = x.id; b.addEventListener('click', () => { pick[k] = x.id; window.Sound?.snap(true); draw(); }); host.append(b); });
    row($('#sw-model'), M.models, 'm'); row($('#sw-ask'), M.asks, 'a');
    const draw = () => { const id = pick.m + '-' + pick.a, r = M.runs[id], name = M.models.find(x => x.id === pick.m).name, ask = M.asks.find(x => x.id === pick.a); $$('#sw-model button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === pick.m)); $$('#sw-ask button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === pick.a));
      $('#m-img').src = `img/m-${id}.webp`; $('#m-img').alt = `Сайт барбершопа. Модель ${name}, просьба: ${ask.name.toLowerCase()}`; $('#m-score').textContent = ru(r.s); $('#m-tok').textContent = r.t; $('#m-n').textContent = r.n; $('#m-say').textContent = r.say; Object.assign($('#m-open').dataset, { live: `lab/m-${id}.html`, name: `${name}: ${ask.name.toLowerCase()}`, prompt: ask.prompt }); };
    draw(); }
  $('#opus-cafe')?.append(...(window.TASTE || []).map(t => { const b = make('button', { className: 'sleeve', type: 'button' }, make('img', { src: `img/t-${t.id}.webp`, width: 768, height: 480, alt: t.alt, loading: 'lazy' }), t.cap, make('span', { style: 'display:block;font-weight:400;font-size:15px;color:var(--soft)' }, t.place)); Object.assign(b.dataset, { live: `lab/t-${t.id}.html`, name: 'Кофейня: ' + t.cap.toLowerCase(), prompt: t.prompt }); return b; }));

  /* ---------- конструктор промпта ---------- */
  const form = $('#maker');
  if (form) {
    const ids = ['what', 'who', 'does', 'rules', 'look', 'never', 'done'], sw = ['ask', 'verify', 'secret'], text = $('#made');
    const lines = v => v.split('\n').map(x => x.trim()).filter(Boolean), list = (h, v, num) => { const a = lines(v); return a.length ? `${h}\n${a.map((x, i) => (num ? `${i + 1}. ` : '- ') + x.replace(/^([-•]|\d{1,2}[.)])\s+/, '')).join('\n')}` : ''; };
    const compose = (v0, on) => { const v = Object.fromEntries(ids.map(i => [i, (v0[i] || '').trim()]));
      const dot = s => s && !/[.!?…]$/.test(s) ? s + '.' : s;
      return [dot(v.what), v.who && 'Кто пользуется: ' + dot(v.who), list('Что должно уметь:', v.does, true), list('Мои правила:', v.rules, true), v.look && 'Как выглядит: ' + dot(v.look), list('Чего не делать:', v.never), v.done && 'Готово, когда ' + dot(v.done),
        on.secret && 'Ключи и пароли храни только в файле .env и не клади его в Git. В коде страницы, в тестах и README их быть не должно. Объясни простыми словами, где они лежат.',
        on.verify && 'Перед тем как сказать «готово», проверь сам. Открой результат и пройди весь путь как обычный человек. Потом попробуй сломать: пустые поля, странные значения, очень длинные имена, перезагрузка, узкий экран телефона. Что сломалось, почини и проверь ещё раз. В конце покажи список: что проверил и что получилось.',
        on.ask && 'Сначала задай мне вопросы о том, чего здесь не хватает. Не больше семи, коротко, с вариантами ответа. Пока не отвечу, ничего не делай.'].filter(Boolean); };
    const build = () => { const v = Object.fromEntries(ids.map(i => [i, $('#' + i).value.trim()])), on = Object.fromEntries(sw.map(i => [i, $('#' + i).checked])), parts = compose(v, on);
      $('#made-copy').disabled = !parts.length; text.textContent = parts.join('\n\n') || 'Заполни хотя бы первое поле, и здесь появится промпт.'; keep.set('maker', { v, on, name: now }); };
    let now = ''; const note = $('#note'), mark = p => { now = p?.name || ''; note.replaceChildren(p?.note || ''); note.hidden = !p?.note; if (p?.live) { const b = make('button', { type: 'button', className: 'go' }, p.go); Object.assign(b.dataset, { live: p.live, name: p.title, prompt: compose(p.v, p.on || {}).join('\n\n') }); if (p.w) b.dataset.w = p.w; note.append(b); } $$('#presets button').forEach(b => b.setAttribute('aria-pressed', b.textContent === now)); };
    const fill = d => { ids.forEach(i => $('#' + i).value = d.v?.[i] ?? ''); sw.forEach(i => $('#' + i).checked = !!d.on?.[i]); build(); };
    window.PRESETS?.forEach(p => $('#presets').append(Object.assign(make('button', { type: 'button' }, p.name), { onclick: () => { const d = read(); if (mine(d)) { old = d; undo.hidden = false; } mark(p); fill(p); } })));
    const undo = $('#undo'), read = () => ({ v: Object.fromEntries(ids.map(i => [i, $('#' + i).value])), on: Object.fromEntries(sw.map(i => [i, $('#' + i).checked])) }), mine = d => ids.some(i => d.v[i].trim()) && window.PRESETS.every(p => ids.some(i => (p.v[i] ?? '').trim() !== d.v[i].trim())); let old = null;
    undo.addEventListener('click', () => { if (!old) return; mark(null); fill(old); old = null; undo.hidden = true; });
    form.addEventListener('input', build); form.addEventListener('submit', e => e.preventDefault());
    $('#made-copy').addEventListener('click', e => copy(text.textContent, e.currentTarget, text)); const was = keep.get('maker', null) || window.PRESETS?.[0] || {}; mark(window.PRESETS?.find(p => p.name === was.name)); fill(was);
  }

  /* ---------- живые работы агентов в окне ---------- */
  const dlg = $('#live');
  if (dlg) { const frame = $('iframe', dlg);
    document.addEventListener('click', e => { const b = e.target.closest?.('[data-live]'); if (!b) return; frame.style.maxWidth = b.dataset.w ? b.dataset.w + 'px' : 'none'; $('h3', dlg).textContent = b.dataset.name; const how = make('details', { className: 'how' }, make('summary', {}, 'Промпт, по которому это сделано'), say(b.dataset.prompt, 'Этот текст получил агент')); how.open = b.dataset.prompt.length < 160 && innerHeight > 620; $('footer', dlg).replaceChildren(how); frame.src = b.dataset.live; frame.title = b.dataset.name; dlg.showModal(); });
    frame.addEventListener('load', () => { try { frame.contentWindow.addEventListener('keydown', e => { if (e.key === 'Escape') dlg.close(); }); } catch {} });
    $('#close').addEventListener('click', () => dlg.close()); dlg.addEventListener('close', () => { frame.src = 'about:blank'; }); dlg.addEventListener('click', e => { if (e.target === dlg) dlg.close(); }); }

  /* ---------- связки ---------- */
  const tabs = $('#tabs'), steps = $('#steps');
  if (tabs && window.CHAINS) {
    const pick = (id, focus) => { const c = window.CHAINS.find(x => x.id === id) || window.CHAINS[0]; $$('button', tabs).forEach(b => { const me = b.dataset.id === c.id; b.setAttribute('aria-selected', me); b.tabIndex = me ? 0 : -1; if (me && focus) b.focus(); });
      $('#chain-about').textContent = c.about; $('#chain-proof').textContent = c.proof || ''; $('#chain-shots').replaceChildren(...(c.shots || []).map(x => { const b = make('button', { className: 'sleeve', type: 'button' }, make('img', { src: x.img, width: 390, height: 700, alt: x.alt, loading: 'lazy' }), make('span', {}, x.cap)); Object.assign(b.dataset, { live: x.live, name: x.name, prompt: x.prompt, w: 430 }); return b; }));
      steps.replaceChildren(...c.steps.map((s, i) => { const li = make('li', {}, make('span', { className: 'num', 'aria-hidden': 'true' }, String(i + 1)), make('h3', {}, s.name), make('p', { className: 'where' }, s.chat), say(s.say, 'Скажи агенту')); if (s.got) li.append(make('p', { className: 'got' }, s.got)); return li; })); keep.set('chain', c.id); };
    window.CHAINS.forEach(c => { const b = make('button', { type: 'button', role: 'tab', 'aria-controls': 'chain-box' }, c.name); b.dataset.id = c.id; b.addEventListener('click', () => { window.Sound?.snap(true); pick(c.id); }); tabs.append(b); });
    tabs.addEventListener('keydown', e => { const k = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!k) return; const i = window.CHAINS.findIndex(c => c.id === $('[aria-selected="true"]', tabs).dataset.id); pick(window.CHAINS[(i + k + window.CHAINS.length) % window.CHAINS.length].id, true); });
    pick(keep.get('chain', window.CHAINS[0].id));
  }

  /* ---------- список перед запуском, словарь, меню ---------- */
  const ticks = $$('.check input'), saved = keep.get('ticks', {}), lamps = $('#lamps'), count = () => { $('#left').textContent = ticks.filter(t => t.checked).length + ' из ' + ticks.length; lamps.replaceChildren(...ticks.map(t => make('i', { className: t.checked ? 'on' : '' }))); };
  ticks.forEach(t => { t.checked = !!saved[t.id]; t.addEventListener('change', () => { saved[t.id] = t.checked; keep.set('ticks', saved); count(); }); }); if (ticks.length) count();
  $('#find')?.addEventListener('input', e => { const flat = x => x.toLowerCase().replace(/ё/g, 'е'), q = flat(e.target.value.trim()), also = { git: 'гит', github: 'гитхаб гит хаб', api: 'апи эйпиай', 'api-ключ': 'апи', 'claude.md': 'клод клауд', readme: 'ридми', 'файл .env': 'енв энв' }; let n = 0; $$('.words div').forEach(d => { const hit = flat(d.textContent + ' ' + (also[$('dt', d).textContent.toLowerCase()] || '')).includes(q); d.hidden = !hit; n += hit; }); $('#none').hidden = n > 0; });
  /* ---------- слова с подсказкой ---------- */
  const tip = make('div', { className: 'tip', id: 'tip', role: 'status' }); tip.hidden = true; document.body.append(tip); let owner = null;
  const defs = new Map($$('.words div').map(d => [$('dt', d).textContent.trim().toLowerCase(), $('dd', d).textContent])), shut = () => { tip.hidden = true; owner?.setAttribute('aria-expanded', 'false'); owner = null; };
  $$('.gl').forEach(g => g.setAttribute('aria-expanded', 'false'));
  document.addEventListener('click', e => { const g = e.target.closest?.('.gl'); if (!g) { if (!e.target.closest?.('.tip')) shut(); return; } if (g === owner) return shut(); shut(); owner = g; g.setAttribute('aria-expanded', 'true'); tip.textContent = defs.get(g.dataset.w) || ''; tip.hidden = false; const r = g.getBoundingClientRect(), w = Math.min(320, document.documentElement.clientWidth - 24); tip.style.width = w + 'px'; tip.style.left = Math.max(12, Math.min(r.left + scrollX, document.documentElement.clientWidth - w - 12)) + 'px'; tip.style.top = r.bottom + scrollY + 8 + 'px'; });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && owner) { const g = owner; shut(); g.focus(); } });
  // на узком экране карточки поломок сложены: сначала находишь свою
  if (matchMedia('(max-width: 820px)').matches) $$('.fix details').forEach(d => { d.open = false; });

  const links = $$('.top a[href^="#"]'), marks = links.map(a => $(a.getAttribute('href'))).filter(Boolean);
  const nav = new IntersectionObserver(() => { let now = null; marks.forEach(m => { if (m.getBoundingClientRect().top < innerHeight * .35) now = m.id; }); links.forEach(a => { const me = a.getAttribute('href') === '#' + now, was = a.classList.contains('here'); a.classList.toggle('here', me); if (me && !was) { const box = a.parentElement; if (box.scrollWidth > box.clientWidth) box.scrollTo({ left: a.offsetLeft - 60, behavior: calm.matches ? 'auto' : 'smooth' }); } }); }, { threshold: [0, .1, .5, 1], rootMargin: '-30% 0px -50% 0px' }); marks.forEach(m => nav.observe(m));
}
