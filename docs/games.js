// Звук и три мини-игры: «Отломи лишнее», «Сломай сайт», «Угадай промпт»
{
  const $ = (s, r = document) => r.querySelector(s), make = (tag, props = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) k in e ? e[k] = v : e.setAttribute(k, v); e.append(...kids.filter(k => k != null)); return e; };
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const keep = { get(k, d) { try { return JSON.parse(localStorage.getItem('vibe-' + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem('vibe-' + k, JSON.stringify(v)); } catch {} } };

  /* ---------- звук: щелчок пластика, всё считается на месте ---------- */
  let ac = null, loud = keep.get('sound', true); const sw = $('#sound');
  const label = () => { sw.textContent = loud ? 'Звук включён' : 'Звук выключен'; sw.setAttribute('aria-pressed', loud); }; label();
  sw.addEventListener('click', () => { loud = !loud; keep.set('sound', loud); label(); window.Sound.snap(true); });
  const start = () => { if (!loud) return null; try { ac ||= new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); return ac; } catch { return null; } };
  const hit = (f, len, vol, type = 'triangle', when = 0) => { const a = start(); if (!a) return; const t = a.currentTime + when, o = a.createOscillator(), g = a.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * .72, t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0006, t + len); o.connect(g).connect(a.destination); o.start(t); o.stop(t + len); };
  const click = (vol, cut) => { const a = start(); if (!a) return; const n = a.sampleRate * .03, b = a.createBuffer(1, n, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 9); const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = cut; f.Q.value = 1.4; g.gain.value = vol; s.connect(f).connect(g).connect(a.destination); s.start(); };
  window.Sound = { snap(yes) { click(.55, yes ? 2600 : 1700); hit(yes ? 640 : 420, .09, .1); if (yes) hit(210, .13, .12, 'sine', .3); }, good() { hit(523, .14, .1); hit(784, .24, .1, 'triangle', .09); }, bad() { hit(170, .24, .13, 'square'); }, win() { [523, 659, 784, 1047].forEach((f, i) => hit(f, .3, .1, 'triangle', i * .1)); } };

  const box = $('#game'), tabs = [...document.querySelectorAll('.pickg button')];
  const best = (k, v) => { const b = Math.max(keep.get('best-' + k, 0), v); keep.set('best-' + k, b); return b; };
  const focus = e => { e.tabIndex = -1; e.focus({ preventScroll: true }); };

  /* ---------- 1. Отломи лишнее ---------- */
  const LINES = [
    ['Стрижка 45 минут, 1500 ₽', 1, 'Цену агент не угадает. Опус без неё придумал 6 000 тенге.'],
    ['Думай шаг за шагом', 0, 'Сильная модель и так думает. В руководстве к Опусу 5.5 советуют попробовать такие фразы убрать.'],
    ['С 14 до 15 перерыв', 1, 'Все девять сборок по одной фразе записывали клиентов на обед.'],
    ['Ты лучший программист в мире', 0, 'Комплимент ничего не говорит о твоём сайте.'],
    ['Лена работает с четверга по понедельник', 1, 'Это знаешь только ты.'],
    ['Сделай красиво и современно', 0, 'На «красивый сайт» Sonnet четыре раза сделал почти одно и то же. Назови мир, цвет, буквы.'],
    ['Клиенты записываются с телефона, на бегу', 1, 'Кто и где пользуется, это факт. От него зависит весь экран.'],
    ['Не ленись и не забудь ни одного пункта', 0, 'Строка без сведений. Опус с лекцией написал на треть больше текста и прошёл столько же проверок.'],
    ['Как первая полоса газеты 1960-х', 1, 'Вот это вместо «красиво». Каждая страница с описанным миром вышла своей.'],
    ['Оцени себя от 1 до 10 и доработай до десятки', 0, 'Оценка самому себе не проверка. Проси открыть страницу и пройти путь.'],
    ['Готово, когда клиент сам записался и отменил запись', 1, 'По такой строке агент может проверить себя сам.'],
    ['Сначала составь план из двенадцати пунктов', 0, 'На маленькой задаче план сильной модели не нужен. Попроси его, если меняешь большой проект.']];
  function sorter() {
    const order = LINES.map((l, i) => [Math.sin(i * 91.7 + performance.now()), l]).sort((a, b) => a[0] - b[0]).map(x => x[1]); let i = 0, ok = 0, busy = false; const kept = [];
    const dots = make('div', { className: 'dots', 'aria-hidden': 'true' }, ...order.map(() => make('i'))), count = make('span', {}, '1 из ' + order.length), stand = make('div', { className: 'cardbox' }), why = make('div', { className: 'why', 'aria-live': 'polite' }, 'Оставь то, чего модель не знает. Лишний пластик отломи.');
    const no = make('button', { className: 'btn red', type: 'button' }, 'Отломить'), yes = make('button', { className: 'btn', type: 'button' }, 'Оставить'); box.replaceChildren(make('div', { className: 'bar' }, make('h3', {}, 'Отломи лишнее'), count, dots), stand, make('div', { className: 'two-b' }, no, yes), why);
    let card; const deal = () => { if (i >= order.length) return end(); busy = false; count.textContent = `${i + 1} из ${order.length}`; card = make('div', { className: 'fact' }, order[i][0]); drag(card); stand.replaceChildren(card); if (!calm.matches) card.animate([{ transform: 'translateY(-26px) scale(.94)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 210, easing: 'cubic-bezier(.2,.9,.3,1.2)' }); };
    const answer = keepIt => { if (busy) return; busy = true; const [text, good, note] = order[i], right = !!good === keepIt; if (right) ok++; if (good) kept.push(text); dots.children[i].className = right ? 'y' : 'n'; right ? window.Sound.good() : window.Sound.bad();
      why.className = 'why ' + (right ? 'yes' : 'no'); why.replaceChildren(make('b', {}, right ? 'Верно' : good ? 'Нет, это надо оставить' : 'Нет, это лишнее'), note); card.classList.add('fly'); card.style.transform = `translateX(${keepIt ? 130 : -130}%) rotate(${keepIt ? 14 : -14}deg)`; card.style.opacity = 0; i++; setTimeout(deal, calm.matches ? 60 : 380); };
    const drag = c => { let x0 = null, dx = 0; c.addEventListener('pointerdown', e => { x0 = e.clientX; c.setPointerCapture(e.pointerId); }); c.addEventListener('pointermove', e => { if (x0 === null || busy) return; dx = e.clientX - x0; c.style.transform = `translateX(${dx}px) rotate(${dx / 22}deg)`; }); const up = () => { if (x0 === null) return; x0 = null; if (Math.abs(dx) > 90) answer(dx > 0); else { c.style.transform = ''; } dx = 0; }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up); };
    no.addEventListener('click', () => answer(false)); yes.addEventListener('click', () => answer(true)); keys = e => { if (e.key === 'ArrowLeft') answer(false); else if (e.key === 'ArrowRight') answer(true); else return; e.preventDefault(); };
    const end = () => { keys = null; const b = best('sort', ok); window.Sound.win(); const text = 'Сделай сайт записи в мой барбершоп.\n\n' + kept.map(k => '- ' + k).join('\n'); const h = make('h3', {}, ok >= 11 ? 'Глаз как у мастера' : ok >= 8 ? 'Почти чистая деталь' : 'Попробуй ещё раз, уже зная ответы'); box.replaceChildren(make('div', { className: 'end' }, make('div', { className: 'big' }, `${ok} из ${order.length}`), h, make('p', {}, `Лучший результат: ${b}. Вот что осталось от промпта, когда лишнее отломили:`), make('div', { className: 'say', style: 'text-align:left;width:min(100%,560px);margin:0' }, make('pre', { style: 'padding-top:16px' }, text)), again(sorter))); focus(h); };
    deal();
  }
  const again = f => make('button', { className: 'btn', type: 'button', onclick: f }, 'Сыграть ещё раз');

  /* ---------- 2. Сломай сайт: шесть ошибок, каждую мы видели в сборках агентов (P2, P3, P5, P11, P12, O3) ---------- */
  const BUGS = {
    lunch: ['Записал на обед', 'С 14 до 15 перерыв, но время 14:30 открыто.', 'Попробуй занять время, когда мастер ест.', 'В 14:30 перерыв, а сайт записывает. Закрой время с 14:00 до 15:00.'],
    late: ['Стрижка после закрытия', 'Начало в 19:30, конец в 20:15, а двери закрыли в 20:00.', 'Посмотри, сколько длится стрижка, и выбери самое позднее время.', 'Стрижка в 19:30 кончается после закрытия. Не предлагай время, если услуга не успевает до 20:00.'],
    clean: ['Забыл про уборку', 'Одна стрижка кончается в 11:45, и следующая начинается в 11:45. Кресло не убрано.', 'Запиши две стрижки подряд в один день.', 'После каждого клиента нужно 10 минут на уборку. После стрижки в 11:00 следующая запись не раньше 11:55.'],
    phone: ['Лимит обошли', 'Один телефон, записанный по-разному, считается разными людьми.', 'Лимит две записи на телефон. Для третьей напиши тот же номер с 8 вместо +7.', 'Номера +7 900 и 8 900 это один человек. Приводи номер к одному виду, потом считай лимит.'],
    kid: ['Скидка не туда', 'Во вторник скидка на всё, кроме детской стрижки, а она тоже подешевела.', 'Сравни цену детской стрижки в среду и во вторник.', 'Во вторник детская стрижка должна стоить 1000 ₽, без скидки.'],
    tel: ['Принял кривой телефон', 'Мастер не сможет позвонить на такой номер.', 'Впиши вместо телефона три цифры.', 'Сайт принимает телефон из трёх цифр. Проверяй, что в номере 11 цифр, и только потом записывай.'] };
  function breaker() {
    const found = new Set(), hints = new Set(), st = { day: 'ср', svc: 'Стрижка', time: '', book: [], n: 0 }, price = { 'Стрижка': 1500, 'Борода': 900, 'Детская': 1000 }, long = { 'Стрижка': 45, 'Борода': 30, 'Детская': 30 }, digits = t => t.replace(/\D/g, '');
    const list = make('ul', { className: 'bugs' }), shop = make('div', { className: 'shop' }), msg = make('p', { 'aria-live': 'polite', style: 'font-weight:600;min-height:26px' }, 'Сайт готов! Записывайтесь.'), score = make('span', {});
    const name = make('input', { autocomplete: 'off', maxLength: 40, id: 'g-name' }), tel = make('input', { autocomplete: 'off', inputMode: 'tel', maxLength: 20, id: 'g-tel' }); name.value = 'Аня'; tel.value = '+7 900 111-22-33';
    const cost = () => Math.round(price[st.svc] * (st.day === 'вт' ? .9 : 1));
    const caught = k => { if (found.has(k)) return; found.add(k); window.Sound.good(); draw(); if (found.size === 6) setTimeout(end, 1300); };
    const pick = (arr, cur, set, off = () => false) => { const r = make('div', { className: 'r' }); arr.forEach(v => { const b = make('button', { type: 'button', 'aria-pressed': v === cur, disabled: off(v) }, v); if (off(v)) b.style.opacity = .4; b.addEventListener('click', () => { set(v); window.Sound.snap(true); site(); }); r.append(b); }); return r; };
    const norm = t => digits(t).replace(/^8/, '7'), mine = make('ul', { className: 'mine' });
    const book = () => { const key = st.day + st.time; if (!st.time) { msg.textContent = 'Выберите время.'; return; } if (!name.value.trim()) { msg.textContent = 'Введите имя.'; return; } if (!tel.value.trim()) { msg.textContent = 'Введите телефон.'; return; }
      if (st.book.filter(b => b.tel === tel.value.trim()).length >= 2) { msg.textContent = 'На этот телефон уже две записи.'; return; } if (st.book.some(b => b.key === key)) { msg.textContent = 'Это время занято.'; return; } const early = { '11:45': '11:00', '11:00': '11:45' }[st.time], first = st.time === '11:00' ? st.svc : st.book.find(b => b.key === st.day + '11:00')?.svc, dirty = early && first === 'Стрижка' && st.book.some(b => b.key === st.day + early), over = digits(tel.value).length > 9 && st.book.filter(b => norm(b.tel) === norm(tel.value)).length >= 2;
      st.book.push({ id: ++st.n, key, svc: st.svc, name: name.value, tel: tel.value.trim(), text: `${st.day}, ${st.time}` }); msg.textContent = `Готово! ${st.svc}, ${st.day}, ${st.time}, ${cost()} ₽.`; site(); if (st.time === '14:30') caught('lunch'); if (st.time === '19:30' && long[st.svc] > 30) caught('late'); if (dirty) caught('clean'); if (digits(tel.value).length < 10) caught('tel'); if (over) caught('phone'); };
    const site = () => { if (st.svc === 'Детская' && st.day === 'вт') caught('kid'); const act = document.activeElement, id = act?.id;
      const go = make('button', { className: 'btn', type: 'button' }, `Записаться за ${cost()} ₽`); go.addEventListener('click', book); mine.replaceChildren(...st.book.map(b => { const x = make('button', { type: 'button' }, 'Отменить'); x.addEventListener('click', () => { st.book = st.book.filter(q => q !== b); msg.textContent = 'Запись отменена.'; site(); }); return make('li', {}, make('span', {}, `${b.text}, ${b.svc.toLowerCase()}, «${b.name}»`), x); }));
      shop.replaceChildren(make('h4', {}, 'Барбершоп'), make('p', { style: 'font-size:15px' }, 'Открыты с 10 до 20, перерыв с 14 до 15, после каждого клиента 10 минут уборки. Стрижка 45 минут, борода и детская по 30. По вторникам скидка 10%, кроме детской стрижки. На один телефон не больше двух записей.'), pick(['Стрижка', 'Борода', 'Детская'], st.svc, v => st.svc = v), pick(['вт', 'ср', 'чт'], st.day, v => st.day = v), pick(['11:00', '11:45', '14:30', '16:00', '19:30'], st.time, v => st.time = v, v => st.book.some(b => b.key === st.day + v)), make('div', { className: 'f2' }, make('label', {}, 'Имя', name), make('label', {}, 'Телефон', tel)), go, msg, mine); if (id === 'g-name') name.focus(); };
    const draw = () => { score.textContent = `Поймано ${found.size} из 6`; list.replaceChildren(...Object.entries(BUGS).map(([k, b], i) => { if (found.has(k)) return make('li', { className: 'hit' }, make('b', {}, b[0]), b[1]); const li = make('li', {}, make('b', {}, `Ошибка ${i + 1}`)); if (hints.has(k)) li.append(b[2]); else li.append(make('button', { type: 'button', onclick: () => { hints.add(k); draw(); } }, 'Подсказка')); return li; })); };
    const end = () => { const h = make('h3', {}, 'Все шесть пойманы'); window.Sound.win(); const text = Object.values(BUGS).map((b, i) => `${i + 1}. ${b[3]}`).join('\n'); const say = make('div', { className: 'say', style: 'text-align:left;width:min(100%,720px);margin:0' }, make('pre', { style: 'padding-top:16px' }, text)); box.replaceChildren(make('div', { className: 'end' }, make('div', { className: 'big' }, '6 из 6'), h, make('p', {}, `Подсказок взято: ${hints.size}. Вот как рассказать о них агенту, коротко и по делу:`), say, again(breaker))); focus(h); };
    keys = null; box.replaceChildren(make('div', { className: 'bar' }, make('h3', {}, 'Сломай сайт'), score), make('p', { style: 'max-width:760px;margin-bottom:20px' }, 'Агент сказал «готово». В записи шесть ошибок, и каждую мы видели в работах своих агентов. Нажимай, вводи ерунду, лови.'), make('div', { className: 'hunt' }, shop, list)); draw(); site();
  }

  /* ---------- 3. Угадай промпт ---------- */
  function guesser() {
    const all = window.GUESS || [], order = all.map((g, i) => [Math.sin(i * 57.3 + performance.now()), g]).sort((a, b) => a[0] - b[0]).map(x => x[1]).slice(0, 8); let i = 0, ok = 0; const dots = make('div', { className: 'dots', 'aria-hidden': 'true' }, ...order.map(() => make('i'))), count = make('span'), stage = make('div'); keys = null;
    box.replaceChildren(make('div', { className: 'bar' }, make('h3', {}, 'Угадай промпт'), count, dots), stage);
    const deal = () => { if (i >= order.length) return end(); const g = order[i], why = make('div', { className: 'why', 'aria-live': 'polite', style: 'text-align:left;margin:16px 0 0;min-height:0' }), next = make('button', { className: 'btn', type: 'button', style: 'margin-top:16px' }, i === order.length - 1 ? 'Итог' : 'Дальше'); next.hidden = true; next.addEventListener('click', () => { i++; deal(); }); count.textContent = `${i + 1} из ${order.length}`;
      const opts = make('div', { className: 'opts' }), mix = g.opts.map((o, k) => [Math.sin(k * 33.1 + i * 7 + performance.now()), k]).sort((a, b) => a[0] - b[0]).map(x => x[1]);
      mix.forEach(k => { const b = make('button', { type: 'button' }, g.opts[k]); b.dataset.k = k; b.addEventListener('click', () => { const right = k === 0; if (right) ok++; dots.children[i].className = right ? 'y' : 'n'; right ? window.Sound.good() : window.Sound.bad(); [...opts.children].forEach(x => { x.disabled = true; if (x.dataset.k === '0') x.className = 'y'; else if (x === b) x.className = 'n'; }); why.className = 'why ' + (right ? 'yes' : 'no'); why.replaceChildren(make('b', {}, right ? 'Угадал' : 'Мимо'), g.why); next.hidden = false; next.focus({ preventScroll: true }); }); opts.append(b); });
      stage.replaceChildren(make('div', { className: 'guess' }, make('img', { src: g.img, alt: g.alt, width: 640, height: 400 }), make('div', {}, make('p', { style: 'font-weight:600;margin-bottom:12px' }, 'Какую просьбу получил агент?'), opts, why, next))); };
    const end = () => { const b = best('guess', ok), h = make('h3', {}, ok >= 7 ? 'Ты читаешь мысли агентов' : ok >= 5 ? 'Хорошее чутьё' : 'Агенты тебя удивили'); window.Sound.win(); box.replaceChildren(make('div', { className: 'end' }, make('div', { className: 'big' }, `${ok} из ${order.length}`), h, make('p', {}, `Лучший результат: ${b}. Общие слова дают общий сайт, а по точному описанию его легко узнать.`), again(guesser))); focus(h); };
    deal();
  }

  let keys = null; const games = { sort: sorter, bugs: breaker, guess: guesser };
  const open = t => { tabs.forEach(b => b.setAttribute('aria-selected', b === t)); games[t.dataset.g](); };
  tabs.forEach(t => t.addEventListener('click', () => { window.Sound.snap(true); open(t); if (innerWidth < 860) box.scrollIntoView({ block: 'start', behavior: calm.matches ? 'auto' : 'smooth' }); }));
  let near = false; new IntersectionObserver(([e]) => near = e.isIntersecting, { threshold: .4 }).observe(box);
  document.addEventListener('keydown', e => { if (keys && near && !/INPUT|TEXTAREA|SELECT/.test(e.target.tagName) && !e.target.closest?.('dialog,[role=tablist]:not(.pickg)')) keys(e); });
  open(tabs[0]);
}
