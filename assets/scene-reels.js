// Сцена роликов в полном цвете: лента роликов, снятых для застройщиков. Крупно, без затемнения.
// Chrome снижает частоту кадров всей страницы до 30 в секунду, когда на ней играют два и больше <video>.
// Поэтому ролики склеены в один файл-мозаику 4×4 (assets/reels/reels-16.mp4, для телефона reels-16s.mp4):
// играет одно скрытое видео, его плитки рисуются на холстах карточек. Полный ролик со звуком открывается по нажатию.
const G = 4; // сетка мозаики, см. tools/make_mosaic.py
export function createReels(o) {
  const RM = !!o.reduce;
  const strip = o.strip, track = o.track, cards = [...o.cards];
  const mobile = matchMedia('(max-width: 820px)');
  const live = cards.map((el) => ({ el, tile: +el.dataset.tile, vis: false, cv: null, ctx: null, on: false }));
  const byEl = new Map(live.map((l) => [l.el, l]));
  const io = new IntersectionObserver((es) => es.forEach((en) => { const l = byEl.get(en.target); if (l) l.vis = en.isIntersecting; }), { threshold: 0.15 });
  live.forEach((l) => io.observe(l.el));

  // ——— видео: один файл-мозаика ———
  let vid = null, tw = 0, th = 0, lastDraw = -1, running = false, hold = false;
  function startVideo() {
    if (vid || RM) return;
    vid = document.createElement('video');
    vid.muted = true; vid.loop = true; vid.playsInline = true; vid.preload = 'auto';
    vid.setAttribute('muted', ''); vid.setAttribute('playsinline', ''); vid.setAttribute('aria-hidden', 'true');
    vid.style.cssText = 'position:absolute;left:0;top:0;width:2px;height:2px;opacity:0;pointer-events:none';
    vid.src = o.media + (mobile.matches ? 'reels-16s.mp4' : 'reels-16.mp4');
    vid.addEventListener('loadedmetadata', () => {
      tw = vid.videoWidth / G; th = vid.videoHeight / G;
      for (const l of live) {
        const cv = document.createElement('canvas'); cv.width = Math.max(tw, 270); cv.height = Math.max(th, 480); cv.setAttribute('aria-hidden', 'true');
        const box = l.el.querySelector('.rmedia'); box.insertBefore(cv, box.querySelector('.rplay'));
        l.cv = cv; l.ctx = cv.getContext('2d', { alpha: false });
      }
    }, { once: true });
    strip.appendChild(vid);
    const p = vid.play(); if (p) p.catch(() => {});
  }
  function draw() {
    if (!vid || !tw) return;
    const want = running && !hold && !document.hidden;
    if (want && vid.paused) { const p = vid.play(); if (p) p.catch(() => {}); } else if (!want && !vid.paused) vid.pause();
    if (vid.readyState < 2 || vid.paused) return;
    const t = vid.currentTime;
    if (Math.abs(t - lastDraw) < 0.038) return; // ролики идут 24 кадра/с
    lastDraw = t;
    for (const l of live) {
      if (!l.vis || !l.ctx) continue;
      l.ctx.drawImage(vid, (l.tile % G) * tw, Math.floor(l.tile / G) * th, tw, th, 0, 0, l.cv.width, l.cv.height);
      if (!l.on) { l.on = true; l.el.classList.add('is-live'); }
    }
  }

  // ——— движение ленты (компьютер): медленно плывёт, её можно тащить; на телефоне — обычная прокрутка пальцем ———
  let pos = 0, dir = 1, max = 0, paused = false, drag = null, moved = 0, last = performance.now();
  const measure = () => { // сколько лента может уехать влево: её ширина минус видимая часть между полями
    const pad = parseFloat(getComputedStyle(strip).paddingLeft) || 0;
    max = mobile.matches ? 0 : Math.max(0, track.scrollWidth - (strip.clientWidth - 2 * pad));
    pos = Math.min(pos, max);
  };
  function frame() {
    if (!running) return;
    const now = performance.now(), dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!mobile.matches && !RM && max > 0) {
      if (!paused && !drag) { pos += dir * 24 * dt; if (pos >= max) { pos = max; dir = -1; } if (pos <= 0) { pos = 0; dir = 1; } }
      track.style.transform = `translate3d(${(-pos).toFixed(2)}px,0,0)`;
    }
    draw();
  }
  if (!RM) {
    strip.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') paused = true; });
    strip.addEventListener('pointerleave', () => { paused = false; });
    strip.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse' || mobile.matches) return; drag = { x: e.clientX, p: pos }; moved = 0; strip.classList.add('is-drag'); });
    addEventListener('pointermove', (e) => { if (!drag) return; const dx = e.clientX - drag.x; moved = Math.max(moved, Math.abs(dx)); pos = Math.min(max, Math.max(0, drag.p - dx)); });
    addEventListener('pointerup', () => { if (drag) { drag = null; strip.classList.remove('is-drag'); } });
    strip.addEventListener('wheel', (e) => { if (mobile.matches || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; e.preventDefault(); pos = Math.min(max, Math.max(0, pos + e.deltaX)); }, { passive: false });
  }
  // карточка в фокусе с клавиатуры — довозим её в кадр
  cards.forEach((c) => c.addEventListener('focus', () => { if (mobile.matches || RM) return; pos = Math.min(max, Math.max(0, c.offsetLeft - 40)); }));
  const open = (card) => { if (card && moved < 6 && o.onOpen) o.onOpen(card); };
  strip.addEventListener('click', (e) => open(e.target.closest('.rcard')));
  strip.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { const c = e.target.closest('.rcard'); if (c) { e.preventDefault(); moved = 0; open(c); } } });

  function loop() { if (!running) return; frame(); requestAnimationFrame(loop); }
  function start() { if (running) return; running = true; last = performance.now(); measure(); setTimeout(startVideo, 300); loop(); }
  function stop() { running = false; if (vid && !vid.paused) vid.pause(); }
  addEventListener('resize', measure);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(measure);
  measure();
  return { start, stop, hold: (v) => { hold = v; } };
}
