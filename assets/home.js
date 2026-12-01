// Главная v3: связывает девять сцен с прокруткой.
// 3D (дома), поток заявок и лента роликов подгружаются после первого показа текста.
window.__home = true; // главный скрипт загрузился: запасной статичный вид не нужен
const MM = window.MM || {};
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
const narrow = () => innerWidth <= 820;
const gsap = window.gsap, ST = window.ScrollTrigger;
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
if (gsap && ST) { gsap.registerPlugin(ST); ST.config({ ignoreMobileResize: true }); }

// ───────── плавная прокрутка (только мышь и тачпад) ─────────
let lenis = null;
if (!reduce && fine && window.Lenis && gsap) {
  lenis = new window.Lenis({ lerp: 0.11, wheelMultiplier: 1 });
  if (ST) lenis.on('scroll', ST.update);
  gsap.ticker.add((t) => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]'); if (!a) return;
  const t = $(a.getAttribute('href')); if (!t) return;
  e.preventDefault();
  if (lenis) lenis.scrollTo(t, { duration: 1.6 }); else t.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
});

// ───────── появление блоков ─────────
const rvSel = '.rv, .reels-head, .people-shots > h3, .bcard, .people-l, .people-rev, .model-head, .s-clients > h2, .vmap, .clients-b > div, .price-l > *, .price-r > h3, .steps li, .steps-note, .free, .faq-l, .q, .final-in > *, .foot-slogan';
const io = new IntersectionObserver((es) => es.forEach((en) => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } }), { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
$$(rvSel).forEach((el) => {
  const i = el.parentElement ? [...el.parentElement.children].indexOf(el) : 0;
  el.setAttribute('data-rv', ''); el.style.setProperty('--d', (Math.min(i, 7) % 8) * 0.06 + 's'); io.observe(el);
});
$$('.row').forEach((el) => io.observe(el));

// ───────── окна роликов: полный ролик со звуком и ролик со страницы агентства в Instagram ─────────
let reels = null;
function lightbox(node, back) {
  const lb = document.createElement('div'); lb.className = 'lb'; lb.setAttribute('role', 'dialog'); lb.setAttribute('aria-modal', 'true');
  const b = document.createElement('button'); b.type = 'button'; b.textContent = MM.close || 'Close';
  lb.append(node, b); document.body.appendChild(lb); if (lenis) lenis.stop(); if (reels) reels.hold(true);
  requestAnimationFrame(() => lb.classList.add('in'));
  const close = () => { if (node.pause) node.pause(); lb.remove(); if (lenis) lenis.start(); if (reels) reels.hold(false); document.removeEventListener('keydown', onKey); if (back) back.focus(); };
  const onKey = (ev) => { if (ev.key === 'Escape') close(); };
  lb.addEventListener('click', (ev) => { if (ev.target === lb || ev.target === b) close(); });
  document.addEventListener('keydown', onKey); b.focus();
}
function openVideo(id, back) {
  const v = document.createElement('video'); v.src = (MM.rel || '') + 'assets/video/' + id + '.mp4'; v.controls = true; v.autoplay = true; v.playsInline = true;
  v.addEventListener('loadedmetadata', () => { if (v.videoWidth > v.videoHeight) v.classList.add('wide'); }, { once: true }); // горизонтальный ролик для экрана
  lightbox(v, back);
}
function openEmbed(id, back) { // внешний ролик грузится только после нажатия
  const f = document.createElement('iframe'); f.src = 'https://www.instagram.com/reel/' + encodeURIComponent(id) + '/embed/'; f.allow = 'autoplay; encrypted-media'; f.title = 'Instagram';
  lightbox(f, back);
}
const act = (sel, fn) => $$(sel).forEach((el) => {
  el.addEventListener('click', () => fn(el));
  if (el.tagName !== 'BUTTON') el.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(el); } });
});
act('.bcard', (el) => { // ролик со съёмок или, когда файлы появятся, видеоотзыв клиента
  if (el.dataset.src) { const v = document.createElement('video'); v.src = el.dataset.src; v.controls = true; v.autoplay = true; v.playsInline = true; lightbox(v, el); } else openVideo(el.dataset.v, el);
});
act('[data-ig]', (el) => openEmbed(el.dataset.ig, el));
act('.vcard', (el) => openVideo(el.dataset.v, el)); // ролики на странице проектов

// ───────── меню: на узком экране выезжает справа ─────────
const burger = $('.burger'), menu = $('#menu');
if (burger && menu) {
  const setMenu = (on) => {
    document.body.classList.toggle('menu-open', on); burger.setAttribute('aria-expanded', on ? 'true' : 'false');
    if (lenis) { if (on) lenis.stop(); else lenis.start(); }
    document.documentElement.style.overflow = on ? 'hidden' : '';
  };
  burger.addEventListener('click', () => setMenu(!document.body.classList.contains('menu-open')));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && document.body.classList.contains('menu-open')) { setMenu(false); burger.focus(); } });
  matchMedia('(min-width: 1181px)').addEventListener('change', () => setMenu(false));
}

// ───────── блог: поиск по списку статей ─────────
const bq = $('#bq');
if (bq) {
  const cards = $$('#posts .bpost'), cnt = $('#bcount'), none = $('#bnone');
  bq.addEventListener('input', () => {
    const q = bq.value.trim().toLowerCase(); let n = 0;
    cards.forEach((c) => { const ok = !q || c.textContent.toLowerCase().includes(q); c.hidden = !ok; if (ok) { n++; c.classList.add('in'); } });
    cnt.textContent = q ? bq.dataset.found.replace('{n}', n) : ''; none.hidden = n > 0;
  });
}

// ───────── 1 и 9. дома: первый экран и финал ─────────
const hero = $('#hero'), finalS = $('#ariza'), stage = $('#stage'), canvas = $('#scene');
const hudEl = $('#hud'), elNum = $('#num'), elMon = $('#mon'), elPhase = $('#phase'), elCap = $('#cap'), monthBtns = $$('#months button');
const proj = $('#proj'), yours = $('#yours');
const VISITS = MM.visits || [88, 105, 93, 1022, 1164, 1196];
const H = { lit: VISITS[3], air: 0, dolly: 0, fall: 0 };   // состояние первого экрана; финал его не трогает
const sep = MM.thousands || ' ';
function setDigits(el, n) { // ячейки одной ширины; узлы переиспользуются, чтобы число не дрожало и не пересоздавалось
  const s = String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  while (el.children.length < s.length) el.appendChild(document.createElement('i'));
  while (el.children.length > s.length) el.lastChild.remove();
  for (let k = 0; k < s.length; k++) { const c = el.children[k], sp = s[k] === ' '; if (sp !== c.classList.contains('sp')) c.classList.toggle('sp', sp); const t = sp ? '' : s[k]; if (c.textContent !== t) c.textContent = t; }
}
let shownNum = -1, target = 3, capOn = true, scene = null, mode = 'hero', intro = null, hiIdx = -1;
function showMonth(i) { // подпись месяца меняется только вместе с его числом
  elMon.textContent = MM.months[i]; elPhase.textContent = i < 3 ? MM.before : MM.after;
}
function aim(i) { // куда идёт число: кнопки и «было» реагируют сразу, подпись месяца ждёт своего числа
  target = i;
  monthBtns.forEach((b, k) => b.setAttribute('aria-pressed', k === i ? 'true' : 'false'));
  hudEl.classList.toggle('solo', i === 0);
}
function hud() {
  const n = Math.round(H.lit);
  if (n !== shownNum) { shownNum = n; setDigits(elNum, n); }
  const settled = n === VISITS[target];
  if (settled) showMonth(target);
  if (settled !== capOn) { capOn = settled; elCap.classList.toggle('is-moving', !settled); }
}
function go(i, dur = 1.4) {
  aim(i);
  if (gsap && !reduce) gsap.to(H, { lit: VISITS[i], duration: dur, ease: 'power2.inOut', overwrite: 'auto' }); else { H.lit = VISITS[i]; hud(); }
}
function apply() { // переносим состояние в сцену перед кадром
  if (!scene) return;
  const S = scene.S;
  if (mode === 'final') {
    S.lit += (VISITS[3] - S.lit) * (hero ? 0.08 : 0.02); S.air += ((narrow() ? 0 : 0.92) - S.air) * 0.06; S.fin += ((narrow() ? 0 : 1) - S.fin) * 0.06; S.dolly = 0; S.fall = 0; // на телефоне дома остаются крупно вверху, как в первом экране
    if (hiIdx >= 0 && yours && !yours.hidden) { const p = scene.project(hiIdx); yours.style.transform = `translate(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px) translate(-50%,-190%)`; }
  } else { S.lit = H.lit; S.air = H.air; S.dolly = H.dolly; S.fall = H.fall; S.fin = 0; }
}
monthBtns.forEach((b) => b.addEventListener('click', () => go(+b.dataset.m)));

function heroScroll() { // первый экран короткий: текст и кнопка остаются, на уходе свет окон падает вниз, к потоку заявок
  if (!gsap || !ST || reduce) return;
  gsap.timeline({ scrollTrigger: { trigger: hero, start: 'top top', end: 'bottom top', scrub: 0.4 }, defaults: { ease: 'none' } })
    .fromTo(H, { air: 0 }, { air: 0.16, duration: 1, immediateRender: false }, 0)
    .fromTo(H, { fall: 0 }, { fall: 1, duration: 0.7, ease: 'power1.in', immediateRender: false }, 0.3)
    .to(narrow() ? ['#hud', '#copy'] : (quiz ? [] : ['#hud']), { autoAlpha: 0, y: narrow() ? -18 : 0, duration: narrow() ? 0.22 : 0.1 }, 0.1); // с анкетой число стоит в колонке текста и не гаснет // гаснут раньше, чем доедут до окон (на телефоне — до шапки)
}

async function initScene() {
  if (!stage || !canvas || (!hero && !finalS)) return;
  let mod;
  try { mod = await import('./scene-derazalar.js'); } catch (err) { console.warn('3D scene failed', err); stage.classList.add('poster'); return; }
  try { scene = mod.createDerazalar(canvas, stage, { reduce, onFrame: hero ? hud : null }); } catch (err) { console.warn('WebGL unavailable', err); stage.classList.add('poster'); return; }
  try { await scene.compile(); } catch (err) { /* соберутся при первом кадре */ }
  if (gsap) gsap.ticker.add(apply);
  if (!hero) { // страница контактов: квартал сразу в позе финала, окна зажигаются при открытии
    mode = 'final'; window.__scene = true;
    scene.U.uDraw.value = 2; scene.U.uFill.value = 1; scene.U.uEdge.value = 0.2;
    if (reduce || !gsap) { scene.S.lit = VISITS[3]; scene.S.air = narrow() ? 0 : 0.92; scene.S.fin = narrow() ? 0 : 1; scene.once(); canvas.classList.add('is-ready'); return; }
    scene.S.lit = VISITS[0]; scene.S.air = narrow() ? 0 : 0.5; canvas.classList.add('is-ready');
    new IntersectionObserver((es) => { if (es[0].isIntersecting && !document.hidden) scene.start(); else scene.stop(); }, { threshold: 0 }).observe(finalS);
    document.addEventListener('visibilitychange', () => { if (document.hidden) scene.stop(); else scene.start(); });
    return;
  }
  const vis = new Set();
  const so = new IntersectionObserver((es) => {
    es.forEach((en) => { if (en.isIntersecting) vis.add(en.target); else vis.delete(en.target); });
    mode = vis.has(finalS) && !vis.has(hero) ? 'final' : 'hero';
    if (yours && mode !== 'final') yours.hidden = true; else if (yours && hiIdx >= 0) yours.hidden = false;
    if (vis.size && !document.hidden) scene.start(); else scene.stop();
  }, { threshold: 0 });
  so.observe(hero); so.observe(finalS);
  document.addEventListener('visibilitychange', () => { if (document.hidden) scene.stop(); else if (vis.size) scene.start(); });

  window.__scene = true;
  const ready = () => { scene.U.uDraw.value = 2; scene.U.uFill.value = 1; scene.U.uEdge.value = 0.2; H.lit = VISITS[3]; aim(3); if (hero) { built = 3; hero.classList.remove('quiz-wait'); } };
  if (reduce || !gsap) { ready(); apply(); scene.S.lit = H.lit; scene.once(); canvas.classList.add('is-ready'); hud(); return; }
  // страницу открыли не с начала или сцена опоздала (вкладка была в фоне, уже показан статичный кадр): сразу готовая сцена
  if (scrollY > innerHeight * 0.5 || stage.classList.contains('poster')) { ready(); canvas.classList.add('is-ready'); heroScroll(); ST.refresh(); return; }
  H.lit = 0; H.dolly = -26; aim(0); apply(); scene.once(); canvas.classList.add('is-ready');
  const U = scene.U;
  if (!quiz) { // анкеты нет: прежнее вступление целиком
    intro = gsap.timeline({ delay: 0.15 });
    intro.to(U.uDraw, { value: 1.3, duration: 1.9, ease: 'power2.inOut' }, 0)
      .to(U.uFill, { value: 1, duration: 1.3, ease: 'power2.out' }, 0.95)
      .to(U.uEdge, { value: 0.2, duration: 1.8, ease: 'power2.out' }, 1.2)
      .to(H, { lit: VISITS[0], duration: 0.9, ease: 'power1.out' }, 1.5)
      .to(H, { dolly: 0, duration: 6.2, ease: 'power2.out' }, 0)
      .add(() => aim(3), 3.0)
      .to(H, { lit: VISITS[3], duration: 2.7, ease: 'power2.inOut' }, 3.0)
      .add(() => { heroScroll(); }, 5.75);
    return;
  }
  // анкета: на старте чертёж нижних этажей, камера подъезжает; дом строят ответы (buildTo)
  gsap.to(U.uDraw, { value: 0.34, duration: 2.6, ease: 'power2.out', delay: 0.15 });
  gsap.to(H, { dolly: 0, duration: 6.2, ease: 'power2.out' });
  heroScroll();
  if (built) buildTo(built, true);
}

// ───────── анкета: «Quruvchimisiz? Sizga 3 ta savolimiz bor» ─────────
// Каждый ответ меняет заголовок и строит следующий этап дома: 1 — каркас из линий, 2 — стены, 3 — свет в окнах и число 88 → 1 022.
const quiz = $('#quiz');
let built = 0;
function buildTo(n, fast) {
  built = Math.max(built, n);
  const instant = fast || reduce || !gsap;
  const set = (o, k, v, d, ease) => { if (instant) o[k] = v; else gsap.to(o, { [k]: v, duration: d, ease: ease || 'power2.inOut', overwrite: 'auto' }); };
  if (scene) {
    const U = scene.U;
    if (n >= 1) set(U.uDraw, 'value', n >= 2 ? 2 : 1.3, 1.8);
    if (n >= 2) { set(U.uFill, 'value', 1, 1.4, 'power2.out'); set(U.uEdge, 'value', n >= 3 ? 0.2 : 0.55, 1.8, 'power2.out'); } // контур виден, пока свет не зажёгся
  }
  if (n >= 3) {
    hero.classList.remove('quiz-wait');
    if (instant) { H.lit = VISITS[3]; aim(3); hud(); return; }
    aim(0);
    gsap.timeline({ onUpdate: hud })
      .to(H, { lit: VISITS[0], duration: 0.9, ease: 'power1.out' })            // январь: 88 окон
      .add(() => aim(3), '+=0.5')
      .to(H, { lit: VISITS[3], duration: 2.7, ease: 'power2.inOut' });         // апрель: 1 022
  }
}
function resetBuild() {
  built = 0; hero.classList.add('quiz-wait');
  if (!scene) return;
  const U = scene.U;
  if (reduce || !gsap) { U.uDraw.value = 0.34; U.uFill.value = 0; U.uEdge.value = 1; H.lit = 0; return; }
  gsap.to(H, { lit: 0, duration: 0.6, overwrite: 'auto' });
  gsap.to(U.uFill, { value: 0, duration: 0.8, overwrite: 'auto' });
  gsap.to(U.uEdge, { value: 1, duration: 0.8, overwrite: 'auto' });
  gsap.to(U.uDraw, { value: 0.34, duration: 1.2, ease: 'power2.inOut', overwrite: 'auto' });
}
if (quiz) {
  const h1 = $('#h1'), h1First = h1.textContent, steps = $$('.qz-step', quiz), bars = $$('.qz-n i', quiz), nEl = $('#qz-n');
  const done = $('#qz-done'), tips = $('#qz-tips'), copied = $('#qz-copied'), hint = $('#qz-hint');
  if (hudEl && tips) { tips.after(hudEl); hudEl.classList.add('in-quiz'); } // число 88 → 1 022 — сразу под советами, в одной колонке с ними
  const answers = [];
  const setH1 = (txt) => {
    if (reduce) { h1.textContent = txt; return; }
    h1.classList.add('swap'); setTimeout(() => { h1.textContent = txt; h1.classList.remove('swap'); }, 260);
  };
  const show = (i) => {
    steps.forEach((s, k) => { const on = k === i; s.classList.toggle('is-on', on); s.hidden = !on; });
    bars.forEach((b, k) => b.classList.toggle('on', k <= Math.min(i, 2)));
    nEl.textContent = quiz.dataset.step.replace('{n}', Math.min(i + 1, 3));
    nEl.parentElement.hidden = i > 2;
  };
  const toast = $('#qz-toast'), doneTxt = (quiz.dataset.done || '').split('|');
  let toastT = 0;
  const say = (txt) => { // после каждого ответа над домом — что именно построено
    if (!toast || !txt) return;
    toast.textContent = txt; toast.classList.add('on');
    clearTimeout(toastT); toastT = setTimeout(() => toast.classList.remove('on'), 3200);
  };
  const pick = (i, b, text) => {
    const s = steps[i];
    $$('.qz-opts > button', s).forEach((x) => x.classList.toggle('picked', x === b));
    answers[i] = { q: $('.qz-q', s).textContent, a: text, tip: b.dataset.tip };
    buildTo(i + 1); say(doneTxt[i]);
    setTimeout(() => {
      if (i < 2) { setH1(b.dataset.h); show(i + 1); const nb = $('button', steps[i + 1]); if (nb && !matchMedia('(hover: none)').matches) nb.focus({ preventScroll: true }); return; }
      setH1(b.dataset.h || quiz.dataset.final); show(3); // финальный заголовок — из последнего ответа человека
      tips.innerHTML = ''; answers.forEach((x) => { const li = document.createElement('li'); li.textContent = x.tip; tips.appendChild(li); });
      done.hidden = false; copied.hidden = true; if (hint) hint.hidden = false; hero.classList.add('quiz-end');
      const tg = $('#qz-tg'); if (tg) tg.focus({ preventScroll: true });
    }, reduce ? 0 : 320);
  };
  steps.forEach((s, i) => {
    const other = $('.qz-other', s), form = $('.qz-free', s), inp = form && $('input', form);
    $$('.qz-opts > button:not(.qz-other)', s).forEach((b) => b.addEventListener('click', () => { if (form) { form.hidden = true; other.setAttribute('aria-expanded', 'false'); } pick(i, b, b.textContent.trim()); }));
    if (!other || !form) return;
    other.addEventListener('click', () => { // свой ответ: поле ввода под вариантами
      const open = form.hidden; form.hidden = !open; other.setAttribute('aria-expanded', String(open));
      other.classList.toggle('is-open', open); if (open) inp.focus();
    });
    form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const v = inp.value.trim(); if (!v) { inp.focus(); return; }
      form.hidden = true; other.classList.remove('is-open'); pick(i, other, v);
    });
  });
  $('#qz-tg').addEventListener('click', () => { // текст ответов — в буфер, чтобы вставить его в чат
    const txt = quiz.dataset.prefix + '\n' + answers.map((x) => x.q + ' ' + x.a).join('\n');
    try { if (navigator.clipboard) navigator.clipboard.writeText(txt).then(() => { copied.hidden = false; if (hint) hint.hidden = true; }, () => {}); } catch (err) { /* без буфера ссылка всё равно откроет Telegram */ }
  });
  $('#qz-re').addEventListener('click', () => {
    answers.length = 0; done.hidden = true; hero.classList.remove('quiz-end'); $$('.picked', quiz).forEach((x) => x.classList.remove('picked'));
    setH1(h1First); show(0); resetBuild(); $$('.qz-free', quiz).forEach((f) => { f.hidden = true; $('input', f).value = ''; }); const fb = $('button', steps[0]); if (fb) fb.focus({ preventScroll: true });
  });
  // ушли вниз, не ответив: дом достраивается сразу, сцены ниже не должны ждать анкету
  addEventListener('scroll', function early() {
    if (scrollY > innerHeight * 0.35 && built < 3) { buildTo(3, true); }
    if (built >= 3) removeEventListener('scroll', early);
  }, { passive: true });
}

// шапка и нижняя полоса телефона: меняются после первого экрана, в финале уступают место кнопкам сцены
if (ST && hero) {
  ST.create({ trigger: hero, start: 'bottom 62%', onEnter: () => document.body.classList.add('past-hero'), onLeaveBack: () => document.body.classList.remove('past-hero') });
}
if (ST && finalS) ST.create({ trigger: finalS, start: 'top 55%', onEnter: () => document.body.classList.add('at-final'), onLeaveBack: () => document.body.classList.remove('at-final') });

// финал: название проекта зажигает «своё» окно в макете
if (proj && yours) {
  const hash = (s) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  proj.addEventListener('input', () => {
    const name = proj.value.trim();
    if (!scene) return;
    if (!name) { hiIdx = -1; scene.highlight(-1); yours.hidden = true; return; }
    hiIdx = scene.pick(hash(name.toLowerCase())); scene.highlight(hiIdx);
    yours.textContent = name; yours.hidden = mode !== 'final';
  });
}

// ───────── 2. поток заявок ─────────
async function initVoronka() {
  const root = $('#raqamlar'), vstage = $('#vstage'); if (!root) return;
  let mod; try { mod = await import('./scene-voronka.js'); } catch (err) { console.warn('funnel failed', err); return; }
  const data = MM.leads.map((n, i) => ({ n, q: MM.quality[i], v: MM.visits[i] }));
  const v = mod.createVoronka({
    root, stage: vstage, canvas: $('#funnel'), nums: [$('#vn1'), $('#vn2'), $('#vn3')], sub1El: $('#vs1'),
    buttons: $$('#vmonths button'), mark: $('#vmark'), data, thousands: sep, reduce,
    sub1: (i) => `${MM.months[i]} · ${i < 3 ? MM.before : MM.after}`,
  });
  if (narrow()) v.select(3, true);
  if (reduce || !ST) return;
  // вход в сцену: первые точки потока золотые — это люди из окон первого экрана
  if (gsap && v.state) {
    let seen = false;
    new IntersectionObserver((es, ob) => { if (es[0].isIntersecting && !seen) { seen = true; ob.disconnect(); v.state.entry = 1; gsap.to(v.state, { entry: 0, duration: 3.2, ease: 'power1.inOut', delay: 0.5 }); } }, { threshold: 0.35 }).observe(vstage);
  }
  let byScroll = -1;
  ST.create({
    trigger: $('.track', root), start: 'top top', end: 'bottom bottom',
    onUpdate(self) { // прокрутка ведёт по месяцам: январь → апрель → май → июнь
      const p = self.progress, want = narrow() ? (p < 0.45 ? 3 : p < 0.75 ? 4 : 5) : p < 0.1 ? 0 : p < 0.55 ? 3 : p < 0.8 ? 4 : 5; // телефон: сразу месяц с нами
      if (want === byScroll) return;
      // докрутили быстро — показываем месяц сразу, без волны: поток не должен стоять пустым
      const fast = Math.abs(self.getVelocity()) > 3200 && want >= 3;
      byScroll = want; v.select(want, fast);
    },
  });
}

// ───────── 3. ролики в полном цвете ─────────
async function initReels() {
  const sec = $('#roliklar'), strip = $('#rstrip'); if (!sec || !strip) return;
  const track = $('.rtrack', strip);
  let mod; try { mod = await import('./scene-reels.js'); } catch (err) { console.warn('reels failed', err); return; }
  reels = mod.createReels({ strip, track, cards: $$('.rcard', track), reduce, media: (MM.rel || '') + 'assets/reels/', onOpen: (card) => openVideo(card.dataset.v, card) });
  new IntersectionObserver((es) => { if (es[0].isIntersecting) reels.start(); else reels.stop(); }, { threshold: 0.05 }).observe(sec);
}

// ───────── 5. текст, который проявляется по словам ─────────
function initStatement() {
  const el = $('[data-words]'); if (!el || reduce) return;
  const words = el.textContent.trim().split(/\s+/);
  el.setAttribute('aria-label', el.textContent.trim());
  el.innerHTML = words.map((w) => `<span class="w" aria-hidden="true">${w}</span>`).join(' ');
  const spans = $$('.w', el);
  if (el.hasAttribute('data-auto')) { let k = 0; const tick = () => { if (k < spans.length) { spans[k++].classList.add('on'); setTimeout(tick, 75); } }; setTimeout(tick, 550); return; }
  const upd = () => {
    const r = el.getBoundingClientRect(), vh = innerHeight;
    const p = clamp((vh * 0.94 - r.top) / (vh * 0.36)); // фраза проявляется сразу после входа в кадр и дальше читается целиком
    const n = Math.round(p * spans.length);
    spans.forEach((s, i) => s.classList.toggle('on', i < n));
  };
  addEventListener('scroll', upd, { passive: true }); upd();
}

// ───────── 5. путь: огонёк идёт от объявления к офису ─────────
function initPath() {
  const path = $('#path'); if (!path) return;
  const sts = $$('.st', path);
  if (reduce) { path.style.setProperty('--p', 1); sts.forEach((x) => x.classList.add('on')); return; }
  const setP = (p) => {
    const vert = narrow();
    path.style.setProperty('--p', p.toFixed(4));
    sts.forEach((x) => { const at = vert ? x.offsetTop / path.offsetHeight : x.offsetLeft / path.offsetWidth; x.classList.toggle('on', p >= at - 0.004); });
  };
  if (path.hasAttribute('data-auto') && gsap && !narrow()) { const o = { p: 0 }; setP(0); gsap.to(o, { p: 1, duration: 3.6, delay: 0.8, ease: 'power1.inOut', onUpdate: () => setP(o.p) }); return; }
  const upd = () => {
    const r = path.getBoundingClientRect(), vh = innerHeight, vert = narrow();
    setP(vert ? clamp((vh * 0.6 - r.top) / r.height) : clamp((vh * 0.86 - r.top) / (vh * 0.6)));
  };
  addEventListener('scroll', upd, { passive: true }); addEventListener('resize', upd); upd();
}

// ───────── 6. карта: Ташкент и Ферганская долина; точки проектов загораются при прокрутке, при наведении — подсказка ─────────
function initMap() {
  const wrap = $('#mapwrap'); if (!wrap) return;
  const fig = $('.umap-fig', wrap), tip = $('#umap-tip'), dots = $$('.pj', wrap), lis = $$('.citylist li[data-i]', wrap);
  const igText = $('.citylist', wrap).dataset.ig;
  const byI = (i) => dots.find((d) => d.dataset.i === String(i));
  let shown = -1, cur = null;
  const set = (n) => { if (n === shown) return; shown = n; dots.forEach((d) => d.classList.toggle('on', +d.dataset.r < n)); };
  const show = (d) => {
    if (cur) cur.classList.toggle('hi', false);
    cur = d;
    lis.forEach((l) => l.classList.toggle('hi', !!d && l.dataset.i === d.dataset.i));
    if (!d) { tip.hidden = true; return; }
    d.classList.add('hi');
    $('b', tip).textContent = d.dataset.n;
    $('.t-d', tip).textContent = d.dataset.d || '';
    $('.t-w', tip).textContent = d.dataset.w;
    $('em', tip).textContent = d.dataset.ig ? d.dataset.ig + ' · ' + (d.dataset.lt || igText) + ' →' : '';
    tip.hidden = false;
    const f = fig.getBoundingClientRect(), r = d.getBoundingClientRect();
    const x = r.left + r.width / 2 - f.left, y = r.top - f.top;
    tip.style.left = Math.max(8, Math.min(f.width - tip.offsetWidth - 8, x - tip.offsetWidth / 2)) + 'px';
    tip.style.top = (y - tip.offsetHeight - 12 < 0 ? y + r.height + 12 : y - tip.offsetHeight - 12) + 'px';
  };
  dots.forEach((d) => {
    d.addEventListener('pointerenter', () => show(d));
    d.addEventListener('focus', () => show(d));
    d.addEventListener('pointerleave', (ev) => { if (ev.pointerType === 'mouse') show(null); });
    d.addEventListener('blur', () => show(null));
    d.addEventListener('click', (ev) => { // на телефоне первое касание показывает подсказку, второе открывает Instagram
      if (matchMedia('(hover: none)').matches && cur !== d) { ev.preventDefault(); show(d); }
    });
  });
  $$('.citylist li[data-k]', wrap).forEach((l) => { // строка партнёра подсвечивает все его огни
    const grp = dots.filter((d) => d.dataset.k === l.dataset.k);
    l.addEventListener('pointerenter', () => { set(dots.length); show(null); grp.forEach((d) => d.classList.add('hi')); l.classList.add('hi'); });
    l.addEventListener('pointerleave', () => { grp.forEach((d) => d.classList.remove('hi')); l.classList.remove('hi'); });
  });
  lis.forEach((l) => {
    l.addEventListener('pointerenter', () => { set(dots.length); show(byI(l.dataset.i)); });
    l.addEventListener('pointerleave', () => show(null));
  });
  document.addEventListener('click', (ev) => { if (cur && !ev.target.closest('.pj')) show(null); });
  // приближение: клик по области (Ташкент, долина) — плавный зум; клик вне области или Esc — назад
  const svg = $('.vmap', wrap), vb = svg.viewBox.baseVal, full = [vb.x, vb.y, vb.width, vb.height];
  let view = full.slice(), raf = 0, zoomed = null;
  const setView = (v) => { view = v; svg.setAttribute('viewBox', v.map((n) => n.toFixed(2)).join(' ')); svg.style.setProperty('--z', (full[2] / v[2]).toFixed(3)); };
  const animTo = (to, done) => {
    cancelAnimationFrame(raf);
    const from = view.slice(), t0 = performance.now(), dur = reduce ? 1 : 700;
    const step = (now) => {
      const k = Math.min(1, (now - t0) / dur), q = k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;
      setView(from.map((a, i) => a + (to[i] - a) * q));
      if (k < 1) raf = requestAnimationFrame(step); else if (done) done();
    };
    raf = requestAnimationFrame(step);
  };
  const fit = (b) => {
    const pad = Math.max(b.width, b.height) * 0.1 + 6, ar = full[2] / full[3];
    let w = b.width + pad * 2, h = b.height + pad * 2;
    if (w / h > ar) h = w / ar; else w = h * ar;
    w = Math.min(w, full[2]); h = Math.min(h, full[3]);
    return [b.x + b.width / 2 - w / 2, b.y + b.height / 2 - h / 2, w, h];
  };
  const zoomOut = () => { if (!zoomed) return; zoomed = null; show(null); wrap.classList.remove('zc'); animTo(full, () => wrap.classList.remove('zoomed')); };
  $$('.reg.is-f', svg).forEach((p) => p.addEventListener('click', (ev) => {
    ev.stopPropagation();
    if (zoomed === p) return;
    zoomed = p; show(null); set(dots.length); wrap.classList.remove('zc'); wrap.classList.add('zoomed');
    animTo(fit(p.getBBox()));
  }));
  // город: клик по подписи или по пятну огней — приближаемся вплотную, чтобы каждый проект был виден отдельно
  $$('.cityz, .ct[data-bb]', svg).forEach((c) => c.addEventListener('click', (ev) => {
    ev.stopPropagation();
    const [x, y, w, h] = c.dataset.bb.split(' ').map(Number), m = Math.max(w, h, 26);
    zoomed = c; show(null); set(dots.length); wrap.classList.add('zoomed', 'zc');
    animTo(fit({ x: x + w / 2 - m / 2, y: y + h / 2 - m / 2, width: m, height: m }));
  }));
  document.addEventListener('click', (ev) => { if (zoomed && !ev.target.closest('.reg.is-f, .pj, .cityz, .ct[data-bb]')) zoomOut(); });
  addEventListener('keydown', (ev) => { if (ev.key === 'Escape') zoomOut(); });
  if (reduce) { set(dots.length); return; }
  if (wrap.hasAttribute('data-auto')) { let k = 0; const step = () => { set(++k); if (k < dots.length) setTimeout(step, 90); }; setTimeout(step, 700); return; }
  const upd = () => { const r = wrap.getBoundingClientRect(), vh = innerHeight; set(Math.round(clamp((vh * 0.85 - r.top) / (vh * 0.5)) * dots.length)); };
  addEventListener('scroll', upd, { passive: true }); addEventListener('resize', upd); upd();
}

// ───────── 8. вопросы: плавное раскрытие ─────────
function initFaq() {
  $$('.q').forEach((d) => {
    const sum = $('summary', d), body = $('.q-a', d);
    sum.addEventListener('click', (e) => {
      if (reduce || !body.animate) return;
      e.preventDefault();
      if (d.open) {
        const a = body.animate({ height: [body.offsetHeight + 'px', '0px'] }, { duration: 380, easing: 'cubic-bezier(.65,0,.35,1)' });
        a.onfinish = () => { d.open = false; };
      } else {
        d.open = true;
        body.animate({ height: ['0px', body.offsetHeight + 'px'] }, { duration: 460, easing: 'cubic-bezier(.16,1,.3,1)' });
      }
    });
  });
}

// ───────── 9. заявка ─────────
// Форма есть на странице, только когда задан адрес приёма (lead_endpoint в src/v3.json): заявка уходит туда.
// Без адреса формы нет: человек пишет в Telegram или звонит сам, страница ничего не обещает отправить.
function initForm() {
  const f = $('#lead'); if (!f) return;
  const err = $('.lead-err', f), btn = $('button[type=submit]', f);
  f.addEventListener('submit', async (e) => {
    e.preventDefault();
    const d = f.phone.value.replace(/\D/g, '');
    if (!(d.length === 9 || (d.length === 12 && d.startsWith('998')))) { err.textContent = f.dataset.err; err.hidden = false; f.phone.focus(); return; }
    err.hidden = true; btn.disabled = true;
    const label = btn.firstChild; const was = label.textContent; label.textContent = f.dataset.sending;
    try {
      const r = await fetch(f.dataset.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: f.name.value.trim(), project: f.project.value.trim(), phone: f.phone.value.trim(), lang: document.documentElement.lang, page: location.pathname }) });
      if (!r.ok) throw new Error('HTTP ' + r.status);
      const done = document.createElement('div'); done.className = 'lead lead-done'; done.setAttribute('role', 'status');
      const p = document.createElement('p'); p.textContent = f.dataset.ok; done.append(p); f.replaceWith(done);
    } catch (x) { // не ушло — говорим как есть, контакты рядом
      btn.disabled = false; label.textContent = was; err.textContent = f.dataset.fail; err.hidden = false;
    }
  });
}

// ───────── запуск ─────────
initStatement(); initPath(); initMap(); initFaq(); initForm();
const later = (fn) => ('requestIdleCallback' in window ? requestIdleCallback(fn, { timeout: 600 }) : setTimeout(fn, 60));
requestAnimationFrame(() => requestAnimationFrame(() => { initScene(); later(initVoronka); later(initReels); }));
addEventListener('load', () => { if (ST) ST.refresh(); });
