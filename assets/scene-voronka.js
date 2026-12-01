// Сцена «Voronka»: поток заявок сквозь три этапа. Одна точка — одна заявка из таблицы отдела продаж
// (knowledge/agentlik-tarixi.md §6). Движение считает шейдер; JS меняет несколько чисел при смене месяца.
// Перенесено из concepts/c/c.js для сцены «доказательство цифрами» на главной.
export function createVoronka(o) {
  const DATA = o.data;          // [{n, q, v}] по месяцам: заявки, качественные, пришли в офис
  const NMAX = 12261;           // самый большой месяц: столько точек в буфере
  const FIRST_WITH = 3;         // с апреля — «с нами»
  const RM = !!o.reduce;
  const gsap = window.gsap;
  const root = o.root, stage = o.stage, canvas = o.canvas;
  const els = { n: o.nums[0], q: o.nums[1], v: o.nums[2], s1: o.sub1El };
  const buttons = o.buttons || [];
  const mark = o.mark;
  const sep = o.thousands || ' ';
  const fmt = (x) => Math.round(x).toString().replace(/\B(?=(\d{3})+(?!\d))/g, sep);

  // ---------- состояние ----------
  const st = { front: 1.4, wave: 0, hot2: 0, hot3: 0, mk: 0, entry: 0 };
  const cnt = { n: 0, q: 0, v: 0 };
  const mouse = { x: -9999, y: 0 };
  const d0 = DATA[0];
  let A = [0, d0.q / d0.n, d0.v / d0.n];
  let B = A.slice();
  let cur = -1, touched = false, running = true, needsDraw = true;
  const L = { vert: false, dpr: 1, w: 0, h: 0, center: 0, band: 0, along: 0, gate: [0.04, 0.47, 0.75], gain: 1 };
  const hasGsap = !!window.gsap;

  function paint() {
    els.n.textContent = fmt(cnt.n); els.q.textContent = fmt(cnt.q); els.v.textContent = fmt(cnt.v);
  }

  function moveMark(i) {
    const b = buttons[i]; if (!b || !mark) return;
    const r = b.getBoundingClientRect(), base = mark.parentElement.getBoundingClientRect();
    const w = Math.max(18, r.width - (parseFloat(getComputedStyle(b).paddingRight) || 0));
    mark.style.transform = `translateX(${r.left - base.left}px) scaleX(${w / 40})`;
  }

  function select(i, instant) {
    if (i === cur) return;
    const d = DATA[i]; cur = i;
    buttons.forEach((b, k) => b.setAttribute('aria-pressed', String(k === i)));
    moveMark(i);
    stage.classList.toggle('is-with', i >= FIRST_WITH);
    if (els.s1) els.s1.textContent = o.sub1 ? o.sub1(i) : '';
    A = B.slice(); B = [d.n, d.q / d.n, d.v / d.n];
    if (instant || !hasGsap) {
      if (hasGsap) gsap.killTweensOf(st, 'front,wave');
      st.front = 1.4; st.wave = 0; cnt.n = d.n; cnt.q = d.q; cnt.v = d.v; paint();
    } else {
      gsap.killTweensOf(st, 'front,wave');
      const from = { n: cnt.n, q: cnt.q, v: cnt.v };
      const at = (g) => { const t = Math.min(1, Math.max(0, (st.front - (g - 0.16)) / 0.5)); return 1 - Math.pow(1 - t, 3); };
      st.front = -0.18; st.wave = 1;
      gsap.to(st, {
        front: 1.3, duration: 2.0, ease: 'power2.inOut',
        onUpdate() {
          const k1 = at(L.gate[0]), k2 = at(L.gate[1]), k3 = at(L.gate[2]);
          cnt.n = from.n + (d.n - from.n) * k1; cnt.q = from.q + (d.q - from.q) * k2; cnt.v = from.v + (d.v - from.v) * k3; paint();
        },
        onComplete() { cnt.n = d.n; cnt.q = d.q; cnt.v = d.v; paint(); },
      });
      gsap.to(st, { wave: 0, duration: 0.6, delay: 1.6, ease: 'power1.out' });
    }
    needsDraw = true;
  }

  buttons.forEach((b) => b.addEventListener('click', () => { touched = true; select(+b.dataset.m, RM); }));

  // ---------- WebGL ----------
  const gl = canvas.getContext('webgl', { alpha: true, antialias: false, premultipliedAlpha: true, powerPreference: 'high-performance' });
  if (!gl) { // без WebGL остаются заголовок, числа и переключатель месяцев
    select(3, true);
    return { select, ok: false };
  }

  const VS = `
    precision highp float;
    attribute float aIdx; attribute float aR; attribute float aLane; attribute float aPhase; attribute float aDepth; attribute float aSeed;
    uniform float uTime, uDpr, uVert, uFront, uWave, uL, uCenter, uBand, uSize, uEnd, uPass, uStep, uGain, uEntry;
    uniform vec2 uRes; uniform vec3 uA, uB, uGate, uMouse; uniform vec2 uHot;
    varying vec3 vCol; varying float vVert; varying float vGlow;
    const float NREF = 12261.0;
    void main() {
      float speed = 0.058 + 0.05 * aDepth;
      float along = fract(aPhase + uTime * speed) * 1.1 - 0.05;

      // смена месяца идёт волной слева направо: левее фронта — новые числа, правее — прежние
      float s = smoothstep(uFront - 0.1, uFront + 0.1, along);
      vec3 m = mix(uB, uA, s);                       // заявок, доля качественных, доля дошедших
      float vis = clamp(m.x - aIdx, 0.0, 1.0);        // точек ровно столько, сколько заявок
      float isQ = 1.0 - smoothstep(m.y - 0.008, m.y + 0.008, aR);
      float isV = 1.0 - smoothstep(m.z - 0.005, m.z + 0.005, aR);

      // ширина потока пропорциональна числу на каждом этапе
      float th1 = m.x / NREF * uBand;
      float th2 = max(th1 * m.y, 3.0 * uDpr);
      float th3 = max(th1 * m.z, 2.0 * uDpr);
      float c2 = smoothstep(uGate.y, uGate.y + 0.12, along);
      float c3 = smoothstep(uGate.z, uGate.z + 0.085, along);
      float th = mix(th1, th2, c2 * isQ);
      th = mix(th, th3, c3 * isV);
      float y = aLane * th;

      // кто не прошёл этап: уходит в сторону и гаснет сразу за линией
      float r2 = smoothstep(uGate.y - 0.002, uGate.y + 0.07, along);
      float r3 = smoothstep(uGate.z - 0.002, uGate.z + 0.06, along);
      float a = vis;
      a *= mix(1.0 - r2, 1.0, isQ);
      a *= mix(1.0 - r3, 1.0, isV);
      float sg = aLane < 0.0 ? -1.0 : 1.0;
      y += sg * (1.0 - isQ) * r2 * r2 * 34.0 * uDpr;
      y += sg * (1.0 - isV) * isQ * r3 * r3 * 24.0 * uDpr;

      float k = clamp(th / (46.0 * uDpr), 0.12, 1.0);
      y += (sin(along * 6.5 + aSeed * 6.2832 + uTime * 0.45) * 2.6 + sin(along * 15.0 - aSeed * 11.0 + uTime * 0.8) * 1.1) * uDpr * k * (0.45 + aDepth);

      vec2 p = vec2(along * uL, y);
      vec2 dm = p - uMouse.xy;                       // курсор раздвигает поток, как камень в воде
      float R = 96.0 * uDpr;
      float f = exp(-dot(dm, dm) / (R * R)) * uMouse.z;
      p += normalize(dm + vec2(0.0001, 0.0)) * f * R * 0.44;

      float gold = isV * smoothstep(uGate.z - 0.012, uGate.z + 0.03, along);
      float qual = isQ * smoothstep(uGate.y - 0.008, uGate.y + 0.028, along);
      vec3 cLead = vec3(0.46, 0.55, 0.80);
      vec3 cQual = vec3(0.96, 0.93, 0.87);
      vec3 cGold = vec3(1.0, 0.80, 0.44);
      vec3 col = mix(cLead, cQual, qual);
      col = mix(col, cGold, gold);
      float bright = mix(0.80, 1.0, qual);
      bright = mix(bright, 1.45, gold);
      // вход в сцену: первые точки золотые — свет окон первого экрана становится потоком
      float ent = uEntry * (1.0 - smoothstep(0.0, 0.5, along));
      col = mix(col, cGold, ent); bright *= 1.0 + 0.9 * ent;
      // наведение на этап показывает его людей во всём потоке, с самого входа
      bright *= mix(1.0, mix(0.30, 1.35, isQ), uHot.x);
      col = mix(col, mix(col, cQual, isQ * (1.0 - gold)), uHot.x);
      bright *= mix(1.0, mix(0.22, 2.1, isV), uHot.y);
      col = mix(col, mix(col, cGold, isV), uHot.y);
      bright *= 1.0 + 0.9 * isQ * exp(-pow((along - uGate.y - 0.012) / 0.014, 2.0)) + 1.1 * isV * exp(-pow((along - uGate.z - 0.012) / 0.014, 2.0));
      bright *= 1.0 + uWave * 1.7 * exp(-pow((along - uFront) / 0.07, 2.0));
      a *= 1.0 - uEnd * smoothstep(0.93, 1.0, along);

      float edge = 1.0 - 0.45 * smoothstep(0.34, 0.54, abs(aLane));   // края потока мягче середины
      float size = uSize * uDpr * mix(0.62, 1.75, aDepth * aDepth) * (1.0 + 0.6 * gold + 0.55 * uHot.y * isV);
      gl_PointSize = max(1.5, size * 5.2);
      vCol = col * bright * a * edge * mix(0.5, 1.0, aDepth) * uGain;
      vGlow = uPass;
      if (uPass > 1.5) {                               // передний план: редкие крупные круги не в фокусе
        if (mod(aIdx, 173.0) > 0.5) { gl_Position = vec4(2.0, 2.0, 0.0, 1.0); gl_PointSize = 1.0; return; }
        gl_PointSize = min(150.0 * uDpr, uSize * uDpr * mix(26.0, 58.0, aSeed));
        vCol = col * a * mix(0.035, 0.075, aPhase) * mix(1.0, 1.5, gold);
        p.y *= 1.1;
      } else if (uPass > 0.5) {                        // мягкое свечение вокруг части точек
        if (mod(aIdx, uStep) > 0.5) { gl_Position = vec4(2.0, 2.0, 0.0, 1.0); gl_PointSize = 1.0; return; }
        gl_PointSize = min(72.0 * uDpr, size * 17.0);
        vCol *= 0.0167 * uStep * uGain * mix(1.0, 1.9, gold);
      }
      vVert = uVert;

      vec2 px = uVert > 0.5 ? vec2(uCenter + p.y, p.x) : vec2(p.x, uCenter + p.y);
      gl_Position = vec4(px.x / uRes.x * 2.0 - 1.0, 1.0 - px.y / uRes.y * 2.0, 0.0, 1.0);
    }`;
  const FS = `
    precision mediump float;
    varying vec3 vCol; varying float vVert; varying float vGlow;
    void main() {
      vec2 p = gl_PointCoord - 0.5;
      if (vVert > 0.5) p = p.yx;
      float al;
      if (vGlow > 1.5) { float r = length(p) * 2.0; al = smoothstep(1.0, 0.72, r) * (0.75 + 0.25 * smoothstep(0.55, 0.95, r)); }
      else if (vGlow > 0.5) { al = exp(-dot(p, p) * 15.0); }
      else {
        float d = p.x * p.x * 4.0 + p.y * p.y * 150.0; // вытянутая по ходу потока искра
        al = exp(-d * 3.0) * smoothstep(1.0, 0.55, d);
        al *= mix(0.35, 1.0, smoothstep(-0.5, 0.3, p.x)); // голова ярче хвоста
      }
      vec3 c = vCol * al;
      gl_FragColor = vec4(c, min(1.0, max(c.r, max(c.g, c.b))));
    }`;

  function sh(type, src) {
    const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
    return s;
  }
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  gl.useProgram(prog);

  // точки: порядок включения, жребий этапа, дорожка, фаза, глубина
  let seed = 20231111;
  const rnd = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const STRIDE = 6, LANES = 76, PHI = 0.6180339887498949;
  const laneDepth = Array.from({ length: LANES }, () => rnd());
  const buf = new Float32Array(NMAX * STRIDE);
  for (let i = 0; i < NMAX; i++) {
    const o = i * STRIDE; let lane, depth;
    if (rnd() < 0.8) { const li = Math.floor(rnd() * LANES); lane = (li + 0.5) / LANES - 0.5 + (rnd() - 0.5) * 0.3 / LANES; depth = laneDepth[li]; }
    else { lane = (rnd() - 0.5) * 1.08; depth = rnd(); }
    buf[o] = i; buf[o + 1] = ((i + 0.5) * PHI) % 1; buf[o + 2] = lane; buf[o + 3] = rnd(); buf[o + 4] = depth; buf[o + 5] = rnd();
  }
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, buf, gl.STATIC_DRAW);
  ['aIdx', 'aR', 'aLane', 'aPhase', 'aDepth', 'aSeed'].forEach((name, k) => {
    const loc = gl.getAttribLocation(prog, name); if (loc < 0) return;
    gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 1, gl.FLOAT, false, STRIDE * 4, k * 4);
  });
  const U = {};
  ['uTime', 'uDpr', 'uVert', 'uFront', 'uWave', 'uL', 'uCenter', 'uBand', 'uSize', 'uEnd', 'uPass', 'uStep', 'uGain', 'uEntry', 'uRes', 'uA', 'uB', 'uGate', 'uMouse', 'uHot'].forEach((n) => { U[n] = gl.getUniformLocation(prog, n); });
  gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE); gl.clearColor(0, 0, 0, 0);

  // ---------- раскладка ----------
  function layout() {
    const r = stage.getBoundingClientRect(); if (!r.width || !r.height) return;
    L.vert = window.innerWidth <= 820;
    L.dpr = Math.min(window.devicePixelRatio || 1, L.vert ? 1.75 : 2);
    L.w = r.width; L.h = r.height;
    canvas.width = Math.round(r.width * L.dpr); canvas.height = Math.round(r.height * L.dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);
    if (L.vert) {
      const foot = 62;                                 // строка месяцев внизу сцены
      L.along = r.height - foot;
      L.center = r.width * 0.72; L.band = Math.min(r.width * 0.5, 200);
      L.gate = [0, 0.35, 0.67];                        // те же доли, что --gy в c.css
    } else {
      // числа этапов сверху, строка месяцев снизу: поток идёт между ними
      let head = 0;
      stage.querySelectorAll('.gate--2 > span').forEach((e) => { const b = e.getBoundingClientRect(); if (b.height && getComputedStyle(e).display !== 'none') head = Math.max(head, b.bottom - r.top); });
      const top = head + 26, bottom = r.height - 96;
      L.along = r.width;
      L.center = (top + bottom) / 2; L.band = Math.max(60, Math.min(bottom - top, 380));
      L.gate = [0.04, 0.47, 0.75];
    }
    // чем теснее сцена, тем плотнее точки: приглушаем, чтобы поток не выгорал в белое пятно
    L.gain = Math.min(1, Math.max(0.42, 0.38 + (0.62 * L.band * L.along) / 200000));
    moveMark(Math.max(cur, 0));
    needsDraw = true;
  }

  const dbg = { stress: 1 };
  let time = RM ? 14 : 0, last = performance.now();
  function draw(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (!RM) time += dt;
    gl.uniform1f(U.uTime, time); gl.uniform1f(U.uDpr, L.dpr); gl.uniform1f(U.uVert, L.vert ? 1 : 0);
    gl.uniform1f(U.uFront, st.front); gl.uniform1f(U.uWave, st.wave);
    gl.uniform1f(U.uL, L.along * L.dpr); gl.uniform1f(U.uCenter, L.center * L.dpr); gl.uniform1f(U.uBand, L.band * L.dpr);
    gl.uniform1f(U.uSize, L.vert ? 1.6 : 2.3); gl.uniform1f(U.uEnd, L.vert ? 1 : 0);
    gl.uniform2f(U.uRes, canvas.width, canvas.height);
    gl.uniform3f(U.uA, A[0], A[1], A[2]); gl.uniform3f(U.uB, B[0], B[1], B[2]);
    gl.uniform3f(U.uGate, L.gate[0], L.gate[1], L.gate[2]);
    const mAlong = L.vert ? mouse.y : mouse.x, mAcross = (L.vert ? mouse.x : mouse.y) - L.center;
    gl.uniform3f(U.uMouse, mAlong * L.dpr, mAcross * L.dpr, st.mk);
    gl.uniform2f(U.uHot, st.hot2, st.hot3); gl.uniform1f(U.uEntry, st.entry || 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    const count = Math.min(NMAX, Math.ceil(Math.max(A[0], B[0])));
    gl.uniform1f(U.uStep, L.vert ? 5 : 3); gl.uniform1f(U.uGain, L.gain);
    for (let k = 0; k < dbg.stress; k++) {             // stress > 1 только для замера запаса по скорости
      gl.uniform1f(U.uPass, 1); gl.drawArrays(gl.POINTS, 0, count);
      gl.uniform1f(U.uPass, 0); gl.drawArrays(gl.POINTS, 0, count);
      if (!L.vert) { gl.uniform1f(U.uPass, 2); gl.drawArrays(gl.POINTS, 0, count); }
    }
  }
  function loop(now) {
    if (running && (!RM || needsDraw)) { draw(now); needsDraw = false; }
    requestAnimationFrame(loop);
  }

  // ---------- курсор ----------
  function setHot(h) {
    if (stage.dataset.hot === String(h)) return;
    if (h) stage.dataset.hot = h; else delete stage.dataset.hot;
    const to = { hot2: h === 2 ? 1 : 0, hot3: h === 3 ? 1 : 0 };
    if (hasGsap && !RM) gsap.to(st, { ...to, duration: 0.5, ease: 'power2.out', overwrite: 'auto' }); else { Object.assign(st, to); needsDraw = true; }
  }
  stage.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    const r = stage.getBoundingClientRect();
    mouse.x = e.clientX - r.left; mouse.y = e.clientY - r.top;
    const inFoot = mouse.y > r.height - 66;
    if (hasGsap && !RM) gsap.to(st, { mk: inFoot ? 0 : 1, duration: 0.5, overwrite: 'auto' });
    const a = (L.vert ? mouse.y : mouse.x) / L.along;
    setHot(inFoot ? 0 : a < L.gate[1] ? 1 : a < L.gate[2] ? 2 : 3);
  });
  stage.addEventListener('pointerleave', () => {
    if (hasGsap) gsap.to(st, { mk: 0, duration: 0.7, overwrite: 'auto' });
    setHot(0);
  });

  // ---------- запуск ----------
  layout();
  new ResizeObserver(layout).observe(stage);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
  new IntersectionObserver((en) => { running = en[0].isIntersecting && !document.hidden; last = performance.now(); }).observe(root);
  document.addEventListener('visibilitychange', () => { running = !document.hidden; last = performance.now(); });
  select(RM ? 3 : 0, true);
  requestAnimationFrame(loop);
  return { select, layout, state: st, ok: true, current: () => cur, touched: () => touched, untouch: () => { touched = false; } };
}
