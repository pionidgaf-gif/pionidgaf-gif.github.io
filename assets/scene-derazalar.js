// Сцена «Derazalar»: ночной жилой комплекс, одно окно — один покупатель, пришедший в офис продаж.
// Используется на главной (первый экран и финал). Числа по месяцам — таблица отдела продаж из кейса.
import * as THREE from '../lib/three-0.170.0.module.min.js';

export const TOTAL = 1196; // окон в комплексе столько же, сколько визитов в июне

export function createDerazalar(canvas, stage, opts = {}) {
  const reduce = !!opts.reduce;
  // ---------- комплекс ----------
  const PITCH = 3.4, FLOOR = 3.1, MARGIN = 1.5, BASE = 1.8, PARAPET = 1.5;
  // cx — центр по X, fz — плоскость главного фасада, cols/side — окон на этаж по фасаду и торцу, fl — этажей
  const BLD = [
    { cx: 27.8, fz: -24.8, cols: 10, side: 6, fl: 18 },
    { cx: 96.6, fz: -45.7, cols: 10, side: 5, fl: 14 },
    { cx: 180.9, fz: -74.4, cols: 11, side: 5, fl: 12 },
    { cx: 171.6, fz: -176.4, cols: 13, side: 4, fl: 10 },
    { cx: 263.5, fz: -180.4, cols: 15, side: 4, fl: 9 },
    { cx: 66.5, fz: -180.7, cols: 11, side: 4, fl: 11 },
  ];
  let seed = 20231111;
  const rnd = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

  const fPos = [], fFace = [], fUv = [];  // фасады
  const lamps = [];                       // фонари и свет у подъездов: [x, y, z, размер]
  const ePos = [], eT = [], eW = [];      // линии чертежа
  const wins = [];                        // окна
  let HMAX = 0;
  for (const b of BLD) HMAX = Math.max(HMAX, BASE + b.fl * FLOOR + PARAPET);

  function quad(a, b, c, d, face, uv) { const q = [a, b, c, d]; for (const i of [0, 1, 2, 0, 2, 3]) { const p = q[i]; fPos.push(p[0], p[1], p[2]); fFace.push(face); fUv.push(uv ? uv[i][0] : -9, uv ? uv[i][1] : -9); } }
  function box(x0, x1, y0, y1, z0, z1, grid) {
    const v0 = (y0 - BASE) / FLOOR, v1 = (y1 - BASE) / FLOOR, m = MARGIN / PITCH;
    const uf = grid ? [[-m, v0], [(x1 - x0) / PITCH - m, v0], [(x1 - x0) / PITCH - m, v1], [-m, v1]] : null;
    const us = grid ? [[(z1 - z0) / PITCH - m, v0], [-m, v0], [-m, v1], [(z1 - z0) / PITCH - m, v1]] : null;
    quad([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1], 0, uf); // главный фасад (+Z)
    quad([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0], 1, us); // торец (−X)
    quad([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1], 2); // дальний торец
    quad([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0], 2); // задний фасад
    quad([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0], 3); // кровля
  }
  function line(a, b, ta, tb, w) { ePos.push(a[0], a[1], a[2], b[0], b[1], b[2]); eT.push(ta, tb); eW.push(w, w); }

  BLD.forEach((b, bi) => {
    const w = b.cols * PITCH + 2 * MARGIN, d = b.side * PITCH + 2 * MARGIN, h = BASE + b.fl * FLOOR + PARAPET;
    const x0 = b.cx - w / 2, x1 = b.cx + w / 2, z1 = b.fz, z0 = b.fz - d;
    box(x0, x1, 0, h, z0, z1, true);
    // надстройки на кровле: силуэт живее
    const rw = Math.min(9, w * 0.22);
    box(x0 + w * 0.18, x0 + w * 0.18 + rw, h, h + 3.2, z0 + d * 0.3, z0 + d * 0.3 + 6);
    if (b.cols > 12) box(x1 - w * 0.2 - rw, x1 - w * 0.2, h, h + 3.2, z0 + d * 0.3, z0 + d * 0.3 + 6);

    const delay = bi * 0.035, o = 0.05; // линии чуть снаружи фасада
    // кровля: ограждение и антенны; двор: фонари вдоль фасада и свет у подъездов
    const tyR = delay + (h / (HMAX + 4)) * 0.8;
    line([x0 + 1.2, h + 1, z1 - 1.2], [x1 - 1.2, h + 1, z1 - 1.2], tyR, tyR + 0.05, 0.45);
    line([x0 + 1.2, h + 1, z1 - 1.2], [x0 + 1.2, h + 1, z0 + 1.2], tyR, tyR + 0.05, 0.45);
    for (let a = 0; a < 2; a++) { const ax = x0 + w * (0.34 + 0.36 * a) + (rnd() - 0.5) * 5, az = z0 + d * 0.55, ah = 3.5 + rnd() * 5; line([ax, h, az], [ax, h + ah, az], tyR, tyR + 0.08, 0.6); }
    const near = bi < 3, step = near ? 16 : 26;
    for (let lx = x0 - 8; lx <= x1 + 8; lx += step) { lamps.push([lx, 6.4, z1 + 13, near ? 2.6 : 2.2]); line([lx, 0, z1 + 13], [lx, 6.4, z1 + 13], delay, delay + 0.1, 0.35); }
    for (const k of [0.27, 0.73]) lamps.push([x0 + w * k, 2.5, z1 + 0.4, 1.7]);
    const ty = (y) => delay + (y / (HMAX + 4)) * 0.8;
    // вертикали углов с выносом над кровлей, как на чертеже
    for (const [x, z] of [[x0 - o, z1 + o], [x1 + o, z1 + o], [x0 - o, z0 - o], [x1 + o, z0 - o]]) line([x, 0, z], [x, h + 3.5, z], ty(0), ty(h + 3.5), 1);
    // этажи: главный фасад и видимый торец
    for (let f = 0; f <= b.fl; f++) {
      const y = f === b.fl ? h : BASE + f * FLOOR, t = ty(y), wgt = f === b.fl || f === 0 ? 1 : 0.42;
      line([x0 - 2.2, y, z1 + o], [x1 + 2.2, y, z1 + o], t - 0.03, t + 0.05, wgt);
      line([x0 - o, y, z1 + 2.2], [x0 - o, y, z0 - 2.2], t - 0.03, t + 0.05, wgt);
    }
    line([x1 + o, h, z1], [x1 + o, h, z0], ty(h), ty(h) + 0.04, 1);
    line([x0, h, z0 - o], [x1, h, z0 - o], ty(h), ty(h) + 0.04, 1);
    // оси окон
    for (let c = 0; c <= b.cols; c++) { const x = x0 + MARGIN + c * PITCH; line([x, BASE, z1 + o], [x, h - PARAPET, z1 + o], ty(BASE), ty(h), 0.2); }
    for (let s = 0; s <= b.side; s++) { const z = z1 - MARGIN - s * PITCH; line([x0 - o, BASE, z], [x0 - o, h - PARAPET, z], ty(BASE), ty(h), 0.2); }
    // окна
    for (let f = 0; f < b.fl; f++) {
      const y = BASE + (f + 0.52) * FLOOR;
      for (let c = 0; c < b.cols; c++) wins.push({ x: x0 + MARGIN + (c + 0.5) * PITCH, y, z: z1 + 0.08, side: 0, b: bi, f });
      for (let s = 0; s < b.side; s++) wins.push({ x: x0 - 0.08, y, z: z1 - MARGIN - (s + 0.5) * PITCH, side: 1, b: bi, f });
    }
  });
  if (wins.length !== TOTAL) console.warn('windows', wins.length, 'expected', TOTAL);

  // порядок зажигания: первые 105 окон разбросаны (январь–март), остальные идут волной слева-снизу направо-вверх
  const N = wins.length, order = [...Array(N).keys()];
  for (let i = N - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [order[i], order[j]] = [order[j], order[i]]; }
  const xs = wins.map((w) => w.x), xmin = Math.min(...xs), xmax = Math.max(...xs);
  const wave = (i) => ((wins[i].x - xmin) / (xmax - xmin)) * 0.62 + (wins[i].y / HMAX) * 0.38;
  const rest = order.slice(105).map((i) => ({ i, k: wave(i) + (rnd() - 0.5) * 0.2 })).sort((a, b) => a.k - b.k);
  const aRank = new Float32Array(N), aSeed = new Float32Array(N);
  order.slice(0, 105).forEach((i, r) => { aRank[i] = r; });
  rest.forEach((o, r) => { aRank[o.i] = 105 + r; });
  for (let i = 0; i < N; i++) aSeed[i] = rnd();

  // ---------- сцена ----------
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' });
  renderer.setClearColor(0x090a0e, 1);
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(30, 1, 1, 4000);
  const U = {
    uTime: { value: 0 }, uLit: { value: 0 }, uSpeed: { value: 0 }, uDraw: { value: 0 }, uFill: { value: 0 },
    uEdge: { value: 1 }, uAmb: { value: 0 }, uHor: { value: -0.45 }, uGlowX: { value: 0.66 },
    uAir: { value: 0 }, uFall: { value: 0 }, uHi: { value: -10 }, uPtr: { value: new THREE.Vector2(9, 9) }, uPtrOn: { value: 0 }, uAspect: { value: 1.6 }, uRes: { value: new THREE.Vector2(1, 1) },
  };

  // небо: градиент, звёзды, горы на горизонте, тёплое зарево над комплексом
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
    uniforms: U, depthTest: false, depthWrite: false,
    vertexShader: 'void main(){gl_Position=vec4(position.xy,1.,1.);}',
    fragmentShader: `
      uniform vec2 uRes; uniform float uHor,uAmb,uTime,uGlowX,uAir;
      float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
      float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h1(vec2(i,3.)),h1(vec2(i+1.,3.)),f);}
      void main(){
        vec2 uv=gl_FragCoord.xy/uRes; float y=uv.y*2.-1.;
        float t=clamp((y-uHor)/(1.-uHor),0.,1.);
        vec3 col=mix(vec3(.052,.062,.098),vec3(.012,.015,.028),pow(t,.55));
        float gx=uv.x-uGlowX;
        col+=vec3(.42,.25,.09)*exp(-pow((y-uHor)*2.6,2.))*exp(-gx*gx*3.4)*(.10+.62*uAmb)*(1.-.6*uAir);
        vec2 sp=gl_FragCoord.xy/uRes.y*110.; vec2 id=floor(sp); vec2 f=fract(sp)-.5; float h=h1(id);
        vec2 o=(vec2(h1(id+7.),h1(id+13.))-.5)*.7;
        float st=step(.972,h)*smoothstep(.16,.0,length(f-o))*(.45+.55*sin(uTime*(.6+h*2.)+h*60.));
        // звёзды убраны (разбор 25.11): декор без смысла
        vec2 cp=vec2(gl_FragCoord.x/uRes.y*260.,(y-uHor)*70.); vec2 ci=floor(cp); float ch=h1(ci+91.);
      float city=step(.9,ch)*step(0.,cp.y)*step(cp.y,2.)*smoothstep(.5,.1,length(fract(cp)-.5))*(.55+.45*sin(uTime*(.8+ch*2.)+ch*40.));
      float ridge=uHor+.012+.085*(n1(uv.x*3.1+2.)*.6+n1(uv.x*9.+7.)*.28+n1(uv.x*27.)*.12);
        col=mix(col,vec3(.026,.031,.05),smoothstep(.004,-.004,y-ridge)*.92);
      col+=city*vec3(1.,.74,.42)*.5*(1.-uAir);
        if(y<uHor) col=vec3(.022,.025,.036);
        gl_FragColor=vec4(col,1.);
      }`,
  }));
  sky.frustumCulled = false; sky.renderOrder = -3; scene.add(sky);

  // земля: сетка чертежа и тёплое пятно света у домов
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), new THREE.ShaderMaterial({
    uniforms: U,
    vertexShader: 'varying vec3 vW; varying float vD; void main(){vec4 wp=modelMatrix*vec4(position,1.);vW=wp.xyz;vec4 mv=viewMatrix*wp;vD=-mv.z;gl_Position=projectionMatrix*mv;}',
    fragmentShader: `
      varying vec3 vW; varying float vD; uniform float uAmb,uDraw;
      void main(){
        vec2 g=vW.xz/13.6; vec2 a=abs(fract(g-.5)-.5)/fwidth(g);
        float ln=1.-min(min(a.x,a.y),1.);
        float d=length(vW.xz-vec2(90.,-60.));
        vec3 col=vec3(.022,.025,.036);
        col+=vec3(.9,.7,.32)*ln*exp(-d/120.)*.13*smoothstep(0.,.5,uDraw);
        col+=vec3(.24,.15,.055)*uAmb*exp(-d/95.)*.42;
        col=mix(col,vec3(.022,.025,.036),smoothstep(260.,900.,vD));
        gl_FragColor=vec4(col,1.);
      }`,
  }));
  ground.rotation.x = -Math.PI / 2; ground.renderOrder = -2; scene.add(ground);

  // фасады
  const fGeo = new THREE.BufferGeometry();
  fGeo.setAttribute('position', new THREE.Float32BufferAttribute(fPos, 3));
  fGeo.setAttribute('aFace', new THREE.Float32BufferAttribute(fFace, 1));
  fGeo.setAttribute('aUv', new THREE.Float32BufferAttribute(fUv, 2));
  const facades = new THREE.Mesh(fGeo, new THREE.ShaderMaterial({
    uniforms: U, side: THREE.DoubleSide,
    vertexShader: 'attribute float aFace; attribute vec2 aUv; varying float vFace,vFog; varying vec3 vW; varying vec2 vG; void main(){vFace=aFace;vG=aUv;vec4 wp=modelMatrix*vec4(position,1.);vW=wp.xyz;vec4 mv=viewMatrix*wp;vFog=smoothstep(150.,520.,-mv.z);gl_Position=projectionMatrix*mv;}',
    fragmentShader: `
      varying float vFace,vFog; varying vec3 vW; varying vec2 vG; uniform float uFill,uAmb;
      void main(){
        float sh=vFace<.5?1.:(vFace<1.5?.58:(vFace<2.5?.46:.75));
        vec3 col=vec3(.056,.061,.08)*sh*(.8+.34*smoothstep(0.,58.,vW.y));
        if(vG.x>-5.){ // простенки между окнами и плиты перекрытий: фасад перестаёт быть гладкой коробкой
          float pier=1.-smoothstep(.07,.13,abs(fract(vG.x+.5)-.5));
          float slab=1.-smoothstep(.035,.075,abs(fract(vG.y+.5)-.5));
          col*=1.+.5*pier+.85*slab;
          col*=1.-.22*smoothstep(.0,.5,abs(fract(vG.y)-.5))*step(0.,vG.y);
        }
        col+=vec3(.2,.125,.045)*uAmb*sh*exp(-vW.y/22.);
        col+=vec3(.11,.075,.035)*sh*exp(-vW.y/6.)*(.35+.65*uAmb); // дымка у земли
        col=mix(col,vec3(.034,.04,.064),vFog*.86);
        col=mix(vec3(.026,.03,.046),col,uFill);
        gl_FragColor=vec4(col,1.);
      }`,
  }));
  scene.add(facades);

  // линии чертежа
  const eGeo = new THREE.BufferGeometry();
  eGeo.setAttribute('position', new THREE.Float32BufferAttribute(ePos, 3));
  eGeo.setAttribute('aT', new THREE.Float32BufferAttribute(eT, 1));
  eGeo.setAttribute('aW', new THREE.Float32BufferAttribute(eW, 1));
  const edges = new THREE.LineSegments(eGeo, new THREE.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false,
    vertexShader: 'attribute float aT,aW; varying float vT,vWt,vFog; void main(){vT=aT;vWt=aW;vec4 mv=modelViewMatrix*vec4(position,1.);vFog=smoothstep(150.,520.,-mv.z);gl_Position=projectionMatrix*mv;}',
    fragmentShader: `
      varying float vT,vWt,vFog; uniform float uDraw,uEdge;
      void main(){
        if(vT>uDraw) discard;
        float head=smoothstep(.07,0.,uDraw-vT);
        vec3 col=mix(vec3(.85,.69,.36),vec3(1.,.9,.62),head);
        float a=(uEdge*vWt+head*.9)*(1.-vFog*.75);
        gl_FragColor=vec4(col,a);
      }`,
  }));
  edges.renderOrder = 3; scene.add(edges);

  // окна, свечение, отражение на мокрой площади
  const winVert = (sx, sy, mirror, fall) => `
    attribute float aRank,aSeed; uniform float uLit,uSpeed,uAspect,uPtrOn,uFall,uHi; uniform vec2 uPtr;
    varying vec2 vUv; varying float vOn,vSeed,vFlash,vFog,vPtr,vY,vHi;
    void main(){
      vUv=uv; vSeed=aSeed;
      vec4 c=instanceMatrix*vec4(0.,0.,0.,1.);
      vec4 p=instanceMatrix*vec4(position.x*${sx.toFixed(2)},position.y*${sy.toFixed(2)},0.,1.);
      ${mirror ? 'vY=c.y; p.y=-c.y-position.y*(2.2+c.y*.3); c.y=-c.y;' : 'vY=0.;'}
      ${fall ? 'p.xyz=c.xyz+(p.xyz-c.xyz)*(1.-.62*uFall); p.y-=uFall*uFall*(24.+aSeed*74.);' : ''}
      vec4 mv=modelViewMatrix*p; gl_Position=projectionMatrix*mv;
      float d=uLit-aRank;
      vOn=smoothstep(0.,9.,d);
      vFlash=vOn*(1.-smoothstep(0.,110.,d))*uSpeed;
      vFog=smoothstep(150.,520.,-mv.z);
      vec4 cc=projectionMatrix*modelViewMatrix*c; vec2 dd=(cc.xy/cc.w-uPtr)*vec2(uAspect,1.);
      vPtr=exp(-dot(dd,dd)*20.)*uPtrOn;
      vHi=1.-step(.5,abs(aRank-uHi));
    }`;
  const warm = `
    vec3 warm(float s){ vec3 w=mix(vec3(1.,.70,.34),vec3(1.,.89,.68),fract(s*7.31)); return w; }`;
  const plane = () => new THREE.PlaneGeometry(1, 1);
  const dummy = new THREE.Object3D();
  function instanced(geo, mat, count) {
    geo.setAttribute('aRank', new THREE.InstancedBufferAttribute(aRank, 1));
    geo.setAttribute('aSeed', new THREE.InstancedBufferAttribute(aSeed, 1));
    const m = new THREE.InstancedMesh(geo, mat, count);
    wins.forEach((w, i) => { dummy.position.set(w.x, w.y, w.z); dummy.rotation.set(0, w.side ? -Math.PI / 2 : 0, 0); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); });
    m.instanceMatrix.needsUpdate = true; m.frustumCulled = false; return m;
  }
  const mirror = instanced(plane(), new THREE.ShaderMaterial({
    uniforms: U, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false,
    vertexShader: winVert(1.7, 1, true),
    fragmentShader: `${warm}
      varying vec2 vUv; varying float vOn,vSeed,vFlash,vFog,vY;
      void main(){
        vec2 q=vUv-.5; float g=exp(-q.x*q.x*9.)*smoothstep(.5,.1,abs(q.y));
        float a=g*vOn*(.36+vFlash*.4)*exp(-vY/40.)*(1.-vFog*.7);
        gl_FragColor=vec4(warm(vSeed)*a,1.);
      }`,
  }), N);
  mirror.renderOrder = -1; scene.add(mirror);

  const panes = instanced(plane(), new THREE.ShaderMaterial({
    uniforms: U,
    vertexShader: winVert(1.78, 1.62, false),
    fragmentShader: `${warm}
      varying vec2 vUv; varying float vOn,vSeed,vFlash,vFog,vPtr,vHi; uniform float uTime;
      void main(){
        vec2 q=vUv;
        float bar=max(smoothstep(.022,.008,abs(q.x-.5)),smoothstep(.02,.006,abs(q.y-.66)));
        float blind=step(.72,fract(vSeed*13.7))*smoothstep(.5,.42,q.y)*.5;
        float fl=1.+.05*sin(uTime*(1.2+vSeed*2.6)+vSeed*40.);
        float hx=q.x-.5-(fract(vSeed*31.7)-.5)*.34;
      float man=step(.84,fract(vSeed*17.3))*max(smoothstep(.115,.085,length(vec2(hx,(q.y-.44)*1.25))),smoothstep(.2,.17,length(vec2(hx*.9,(q.y-.12)*.8))));
      vec3 lit=warm(vSeed)*mix(.7,1.12,q.y)*fl*(1.-blind)*(1.-man*.78)*(1.+vFlash*1.5+vPtr*.5);
      lit=mix(lit,vec3(1.7,1.6,1.35),vHi*(.6+.35*sin(uTime*5.)));
        vec3 dark=vec3(.036,.042,.06)+vec3(.03,.036,.055)*q.y+vec3(.2,.14,.06)*vPtr;
        vec3 col=mix(dark,lit,vOn)*mix(1.,.3,bar);
        col=mix(col,vec3(.034,.04,.064),vFog*(.86-.5*vOn));
        gl_FragColor=vec4(col,1.);
      }`,
  }), N);
  panes.renderOrder = 1; scene.add(panes);

  const glow = instanced(plane(), new THREE.ShaderMaterial({
    uniforms: U, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
    vertexShader: winVert(6.2, 6.2, false, true),
    fragmentShader: `${warm}
      varying vec2 vUv; varying float vOn,vSeed,vFlash,vFog,vPtr,vHi; uniform float uFall;
      void main(){
        vec2 q=vUv-.5; float g=exp(-dot(q,q)*15.);
        float a=g*vOn*(.27+vFlash*1.05+vPtr*.3)*(1.-vFog*.5)*(1.+vHi*4.5+uFall*2.4);
        gl_FragColor=vec4(warm(vSeed)*a,1.);
      }`,
  }), N);
  glow.renderOrder = 2; scene.add(glow);

  // фонари вдоль домов и свет у подъездов: горят всегда, двор живой и в январе
  const lampPos = new Float32Array(lamps.length * 3), lampSize = new Float32Array(lamps.length);
  lamps.forEach((l, i) => { lampPos.set([l[0], l[1], l[2]], i * 3); lampSize[i] = l[3]; });
  const lampGeo = (g) => { g.setAttribute('aPos', new THREE.InstancedBufferAttribute(lampPos, 3)); g.setAttribute('aSize', new THREE.InstancedBufferAttribute(lampSize, 1)); return g; };
  const lampMesh = new THREE.InstancedMesh(lampGeo(plane()), new THREE.ShaderMaterial({
    uniforms: U, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false,
    vertexShader: 'attribute vec3 aPos; attribute float aSize; varying vec2 vUv; varying float vFog; void main(){vUv=uv;vec4 mv=modelViewMatrix*vec4(aPos,1.);vFog=smoothstep(150.,520.,-mv.z);mv.xy+=position.xy*aSize*2.6;gl_Position=projectionMatrix*mv;}',
    fragmentShader: 'varying vec2 vUv; varying float vFog; uniform float uFill; void main(){vec2 q=vUv-.5;float r=dot(q,q);float a=(exp(-r*90.)*1.2+exp(-r*14.)*.22)*uFill*(1.-vFog*.7);gl_FragColor=vec4(vec3(1.,.86,.6)*a,1.);}',
  }), lamps.length);
  lampMesh.frustumCulled = false; lampMesh.renderOrder = 2; scene.add(lampMesh);
  const poolGeo = lampGeo(new THREE.PlaneGeometry(1, 1)); poolGeo.rotateX(-Math.PI / 2);
  const pools = new THREE.InstancedMesh(poolGeo, new THREE.ShaderMaterial({
    uniforms: U, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false,
    vertexShader: 'attribute vec3 aPos; attribute float aSize; varying vec2 vUv; varying float vFog; void main(){vUv=uv;vec3 p=vec3(aPos.x,0.02,aPos.z)+position*aSize*9.;vec4 mv=modelViewMatrix*vec4(p,1.);vFog=smoothstep(150.,520.,-mv.z);gl_Position=projectionMatrix*mv;}',
    fragmentShader: 'varying vec2 vUv; varying float vFog; uniform float uFill; void main(){vec2 q=vUv-.5;float a=exp(-dot(q,q)*13.)*.17*uFill*(1.-vFog*.8);gl_FragColor=vec4(vec3(1.,.8,.5)*a,1.);}',
  }), lamps.length);
  pools.frustumCulled = false; pools.renderOrder = -1; scene.add(pools);

  // ---------- камера: уровень держим горизонтально, как при архитектурной съёмке ----------
  const S = { lit: 0, dolly: 0, air: 0, fin: 0, fall: 0, px: 0, py: 0, tx: 0, ty: 0 };
  let view = null;
  function layout() {
    const w = stage.clientWidth, h = stage.clientHeight, narrow = w < 820;
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, narrow ? 1.75 : 2));
    renderer.setSize(w, h, false);
    renderer.getDrawingBufferSize(U.uRes.value);
    cam.aspect = w / h; U.uAspect.value = cam.aspect;
    view = narrow
      ? { x: -66, y: 3.2, z: 138, yaw: 0.555, hfov: 31, shiftX: -0.12, hor: -0.22, airY: 96, airBack: 120, airHor: 0.8, airShiftX: -0.34, finShiftX: -0.12 }
      : { x: -66, y: 3.2, z: 138, yaw: 0.555, hfov: 50, shiftX: 0.345, hor: -0.36, airY: 88, airBack: 44, airHor: 0.88, airShiftX: 0.04, finShiftX: 0.52 };
    cam.fov = Math.min(64, (2 * Math.atan(Math.tan((view.hfov * Math.PI) / 360) / cam.aspect) * 180) / Math.PI);
    U.uGlowX.value = narrow ? 0.5 : 0.7;
  }
  function frameCamera() {
    const e = S.air, yaw = view.yaw + S.px * 0.022 * (1 - e * 0.6);
    const dx = Math.sin(yaw), dz = -Math.cos(yaw), dol = S.dolly - view.airBack * e + (reduce ? 0 : Math.sin(U.uTime.value * 0.22) * 2.2);
    cam.position.set(view.x + dx * dol, view.y + view.airY * e, view.z + dz * dol);
    cam.lookAt(cam.position.x + dx, cam.position.y, cam.position.z + dz);
    cam.updateProjectionMatrix();
    const hor = view.hor + view.airHor * e + S.py * 0.012;
    cam.projectionMatrix.elements[8] = -(view.shiftX + (view.airShiftX - view.shiftX) * e + (view.finShiftX - view.shiftX) * S.fin);
    cam.projectionMatrix.elements[9] = -hor;
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    U.uHor.value = hor;
  }


  // ---------- кадр ----------
  let last = performance.now(), prevLit = 0, running = false;
  function frame(dt) {
    U.uTime.value += dt;
    const v = Math.abs(S.lit - prevLit) / Math.max(dt, 0.001); prevLit = S.lit;
    U.uSpeed.value += (Math.min(1, v / 420) - U.uSpeed.value) * 0.12;
    U.uLit.value = S.lit; U.uAmb.value = S.lit / TOTAL; U.uAir.value = S.air; U.uFall.value = S.fall;
    S.px += (S.tx - S.px) * 0.06; S.py += (S.ty - S.py) * 0.06;
    frameCamera();
    renderer.render(scene, cam);
    if (opts.onFrame) opts.onFrame(S);
  }
  function tick(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    frame(dt);
    requestAnimationFrame(tick);
  }
  function start() { if (!running) { running = true; last = performance.now(); requestAnimationFrame(tick); } }
  function stop() { running = false; }
  function once() { frame(0.016); }
  addEventListener('resize', () => { layout(); if (!running) once(); });
  if (matchMedia('(hover: hover)').matches && !reduce) {
    addEventListener('pointermove', (e) => {
      const r = stage.getBoundingClientRect();
      if (e.clientY > r.bottom) return;
      const x = ((e.clientX - r.left) / r.width) * 2 - 1, y = -(((e.clientY - r.top) / r.height) * 2 - 1);
      U.uPtr.value.set(x, y); U.uPtrOn.value = 1; S.tx = x; S.ty = y;
    }, { passive: true });
  }
  layout(); frameCamera();
  const compile = () => (renderer.compileAsync ? renderer.compileAsync(scene, cam) : Promise.resolve()); // шейдеры собираются в фоне, первый кадр без рывка
  // финал: «своё» окно. Кандидаты — окна главного фасада ближнего дома, выше третьего этажа
  const cand = wins.map((w, i) => (w.b === 0 && w.side === 0 && w.f > 2 ? i : -1)).filter((i) => i >= 0);
  const pick = (h) => cand[h % cand.length];
  const highlight = (i) => { U.uHi.value = i < 0 ? -10 : aRank[i]; };
  const v3 = new THREE.Vector3();
  const project = (i) => { const w = wins[i]; v3.set(w.x, w.y, w.z).project(cam); return { x: (v3.x * 0.5 + 0.5) * stage.clientWidth, y: (-v3.y * 0.5 + 0.5) * stage.clientHeight }; };
  return { S, U, layout, start, stop, once, compile, pick, highlight, project, isRunning: () => running };
}
