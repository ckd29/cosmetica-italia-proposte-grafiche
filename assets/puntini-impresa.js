/* «Questo spazio aspetta la tua impresa» scritto a puntini (Sipario con l'apertura bianca, sessione -8d, 03/12/2026).
   L'utente ha chiesto il foglio chiaro («niente sfondo scuro», tre proposte) e fra le tre anteprime ha scelto questa
   («procedi con la 3»). La seconda riga del titolo sta in una capsula di vetro (.so-cap > .so-w, con i tre .w della pagina)
   e la scrivono i puntini, con il gesto dell'apertura e della filiera (assets/puntini-motore.js, assets/puntini-filiera.js):
   - ingresso: i puntini nascono da un punto al centro della capsula (prima pochi, poi sempre di più), si aprono in una
     nuvola e prendono la forma della parola; dove si posano, la parola vera prende il loro posto;
   - cambio, ogni 4-5 s: la parola esplode nei suoi puntini e si ricompone nella successiva (la tua impresa, il tuo marchio,
     il tuo laboratorio, la tua formula); in volo i puntini hanno la tinta delle polveri dell'apertura (lampone, lilla,
     fondotinta, rosa) e la capsula si allarga o si stringe intorno alla parola nuova;
   - sotto il puntatore la parola lascia il posto ai suoi puntini, senza buco, e si ricompone quando il puntatore se ne va;
   - i puntini in volo restano nella fascia della capsula: non passano sopra la prima riga del titolo né sopra il paragrafo.
   Le parole cambiano solo il testo dei tre .w (nodeValue): il markup resta quello della pagina.
   Lo carica P11-Home-sipario.dc.html (componentDidMount) solo nella bianca e solo se la pagina si anima; parte quando la
   pagina mette data-in sul blocco del foglio. Senza WebGL2, a pagina ferma o con «riduci movimento» (anche se arriva dopo)
   si ferma e resta «la tua impresa». Lo stile è nel blocco @@impresa-bianca della Sipario. Ha nomi suoi (window.__pti,
   .pti-cv, data-imd): gli altri motori stanno nella stessa pagina.
   I valori si possono provare dall'indirizzo con il prefisso «so-» (?so-hold=3200). */
(function () {
  'use strict';
  if (window.__ptiBoot) return;
  window.__ptiBoot = true;

  // le parole della capsula: sempre tre, come i tre .w del markup (cambia solo il loro testo)
  const PAROLE = [['la', 'tua', 'impresa'], ['il', 'tuo', 'marchio'], ['il', 'tuo', 'laboratorio'], ['la', 'tua', 'formula']];
  // la tinta dei puntini in volo, una per parola: lampone, lilla, fondotinta, rosa (le polveri dell'apertura)
  const TINTE = [[.76, .25, .41], [.55, .41, .80], [.90, .60, .47], [.80, .50, .62]];
  const Q = new URLSearchParams(location.search);
  const num = (k, d) => (Q.has('so-' + k) && isFinite(+Q.get('so-' + k)) ? +Q.get('so-' + k) : d);
  const PAR = {
    pitch: num('pitch', 1.5),     // distanza fra i puntini, in px a schermo
    dot: num('dot', 1.12),        // misura del puntino rispetto alla distanza
    enter: num('enter', 2500),    // ms dell'ingresso
    delay: num('delay', 420),     // ms fra l'ingresso del blocco e quello dei puntini (intanto si apre la capsula)
    change: num('change', 1900),  // ms del cambio
    hold: num('hold', 2600),      // ms di riposo fra un cambio e l'altro
    qs: num('qs', .86),           // quando la parola prende il posto dei puntini (in parti dell'ingresso)
    qd: num('qd', .1),            // … e in quanto
    ba: num('ba', .78),           // ampiezza della nuvola
    sw: num('sw', .5),            // giro della nuvola
    erp: num('erp', .46),         // raggio della nuvola dell'ingresso
    ct: num('ct', .75),           // quanto prendono la tinta in volo nei cambi
    hr: num('hr', 56),            // raggio della zona del puntatore, in px
    hc: num('hc', .35),           // la parte al centro della zona dove la parola sparisce del tutto
    hm: num('hm', 16),            // margine attorno alla parola entro cui il puntatore la «tocca», in px
    hin: num('hin', .09),         // secondi per sgranarsi
    hh: num('hh', .2),            // tenuta dopo l'ultimo contatto
    hout: num('hout', .5),        // secondi per ricomporsi
    hfo: num('hfo', 22),          // quanto in fretta la zona segue il puntatore
    hk: num('hk', .45),           // quanti puntini restano accesi sotto il puntatore
    gate: num('gate', 26),        // sfumatura della fascia dei puntini in volo, in px
    edge: num('edge', 40)         // in quanti px i puntini svaniscono prima dei bordi del canvas
  };
  const fx = (v) => (Math.round(v * 1e4) / 1e4).toFixed(4);
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  // numeri a caso ripetibili (la parola nasce uguale a ogni caricamento)
  const rndOf = (seed) => { let a = seed | 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };

  const VS = `#version 300 es
precision highp float;
layout(location=0) in vec2 aA;
layout(location=1) in vec4 aCA;
layout(location=2) in vec2 aB;
layout(location=3) in vec4 aCB;
layout(location=4) in vec4 aR;
uniform vec2 uRes, uSrc, uS, uHw;
uniform float uDpr, uT, uIn, uP, uQ, uPo, uBa, uSw, uErp, uCt, uEdge;
uniform vec3 uTint;
uniform vec4 uHv, uGt;
out vec4 vC;
out float vK;
const float PI = 3.14159265;
mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
vec2 flow(vec2 p, float t){
  return vec2(sin(p.y * 3.1 + t * .9 + sin(p.x * 2.3 - t * .5) * 1.7) + .5 * sin(p.y * 7.3 - t * 1.3 + p.x * 1.1),
              cos(p.x * 2.7 - t * .7 + cos(p.y * 3.3 + t * .6) * 1.5) + .5 * cos(p.x * 6.1 + t * 1.1 - p.y * .9));
}
vec2 cloud(vec2 b, float m, float t){
  vec2 od = b / (length(b) + .08);
  vec2 f1 = flow(b * 2.6 + vec2(3.1, 1.7), t);
  vec2 d1 = (f1 * .58 + od * .42) * m;
  vec2 f2 = flow((b + d1 * uBa) * 2.6 + vec2(3.1, 1.7), t);
  return d1 * .55 + (f2 * .58 + od * .42) * m * .45;
}
void main(){
  float rA = aR.x, rB = aR.y, rC = aR.z, rD = aR.w;
  vec2 hA = (aA - uSrc) / uS, hB = (aB - uSrc) / uS;
  float wA = aCA.a, wB = aCB.a;
  // cambio: ognuno parte con un suo ritardo (prima quelli in basso), vola nella nuvola e atterra nel posto nuovo
  float dl = rA * .36 + clamp(.5 - hA.y, 0., 1.) * .14;
  float tl = clamp(uP * 1.5 - dl, 0., 1.);
  float e = tl * tl * tl * (tl * (tl * 6. - 15.) + 10.);
  // ingresso: nasce dal punto (prima pochi, poi sempre di più), si apre nella nuvola libera, poi va al suo posto
  float tb = .18 * sqrt(rA);
  float x1 = clamp((uIn - tb) / .32, 0., 1.);
  float g1 = 1. - (1. - x1) * (1. - x1) * (1. - x1);
  float x2 = clamp((uIn - .40 - dl * .32) / .36, 0., 1.);
  float g2 = x2 * x2 * x2 * (x2 * (x2 * 6. - 15.) + 10.);
  float bin = max(0., sin(PI * (.5 * g1 + .5 * g2)));
  float bch = sin(PI * e);
  float burst = max(bch, bin);
  float en = step(bch + 1e-4, bin);
  float rE = fract(rA * 37.7 + rD * 113.1), rF = fract(rB * 53.3 + rC * 17.9);
  float ang = rE * 6.2832;
  ang += .35 * sin(ang - rF * 5.) + .15 * sin(2. * ang - rF * 4.5 + .6) + (uIn - tb) * 2.6 * (1.3 - rF);
  float rad = uErp * (pow(rF, .85) + .8 * pow(rF, 7.)) * (1. + .35 * smoothstep(0., .6, uIn - tb));
  vec2 wp = vec2(cos(ang), sin(ang) * .86) * rad;
  vec2 base = mix(mix(mix(vec2(0.), wp, g1), hA, g2), hB, e);
  // il puntatore: intorno a lui i puntini prendono il posto della parola, ognuno scostato in una direzione a caso
  float hz = 0.;
  if (uHv.w > 0.) hz = uHv.w * (1. - smoothstep(uHv.z * ${fx(PAR.hc)}, uHv.z, length(aA - uHv.xy))) * step(.004, wA) * (1. - smoothstep(0., .08, burst));
  float m = .22 + .78 * pow(rB, 2.6);
  vec2 f = flow(base * 2.3 + vec2(rB, rC) * 3., uT * .5 + rD * 6.);
  vec2 p = rot(burst * uSw * mix(1., .7, en) * (.35 + .65 * m)) * base;
  p += cloud(base, m, uT * .22) * uBa * mix(1., .5, en) * burst + (vec2(rC, rD) - .5) * .1 * burst;
  p.y -= burst * .05 * rD;
  float hfd = 1.;
  if (hz > 0.) {
    float ha = rE * 6.2832, hph = fract(uT * (.2 + .24 * rB) + rD * 7.);
    vec2 hdr = vec2(cos(ha), sin(ha));
    p += (hdr * 7. * (.3 + 1.9 * m * m) + (flow(hA * 5. + 2.3, uT * .45) + f * .7) * 2. + uHw * (.25 + .75 * rC)) / uS * hz;
    p += (hdr + vec2(.1, -.3)) * (hph - .5) * 8. * (.5 + 1.5 * rC) / uS * hz;
    hfd = mix(1., pow(sin(PI * hph), .55), hz);
  }
  vec2 px = uSrc + p * uS;
  float fly = burst;
  float dep = (rD - .5) * 2. * fly;
  float big = step(.955, rA);
  float size = uPo * (1. + hz * (.3 * (.1 + 1.5 * rC * rC) + big * 1.5));
  size += 1.96 * fly * (rC * 1.3 + abs(dep) * 2.6) * mix(1., .5, en);
  float w = mix(wA, wB, smoothstep(.15, .85, e));
  float wl = smoothstep(0., .55, w);
  float aRest = (1. - pow(1. - w, .6)) * max(1. - uQ, hz);
  float aFly = mix(.9 * mix(.5, 1., wl), min(.96, .6 * (.45 + 1.1 * rC)) * wl, en);
  float a = mix(aRest, aFly, smoothstep(.12, .5, burst));
  a *= 1. - .68 * abs(dep) * smoothstep(.2, 1., fly);
  a *= smoothstep(0., .12, x1);
  a *= (1. - smoothstep(.1, .6, hz) * smoothstep(${fx(PAR.hk - .05)}, ${fx(PAR.hk + .05)}, fract(rC * 91.7 + rA * 29.3))) * hfd;
  vec3 col = mix(aCA.rgb, aCB.rgb, smoothstep(0., .16, e - (.30 + .30 * rC)));
  // in volo i puntini hanno la tinta della polvere: prendono il blu della parola atterrando
  vec3 tint = uTint * (.74 + .5 * rB) + step(.9, rC) * .12;
  float tf = max((1. - smoothstep(.883, .99, g2)) * .85, bch * uCt);
  col = mix(col, tint, tf);
  if (hz > 0.) col = mix(col, tint, hz * .3 * (.4 + .9 * rC));
  // sul bianco i colori chiari in volo si perdono: un poco più pieni
  col = mix(col, col * col * (3. - 2. * col) * .92, .5 * smoothstep(.1, .5, burst));
  a *= smoothstep(0., uEdge, min(min(px.x, uRes.x - px.x), min(px.y, uRes.y - px.y)));
  // i puntini in volo non passano sopra i testi vicini: fuori dalla fascia della capsula (uGt) svaniscono
  if (uGt.w > 0.) a *= mix(1., smoothstep(uGt.x - uGt.z, uGt.x, px.y) * (1. - smoothstep(uGt.y, uGt.y + uGt.z, px.y)), smoothstep(.02, .25, burst));
  float sz = size * uDpr;
  float soft = 1.25 + (abs(dep) * .22 + big * .3) * sz;
  if (sz < 1.7) { a *= sz * sz / 2.89; sz = 1.7; }
  vC = vec4(col, a);
  vK = (sz + 1.) / soft;
  gl_PointSize = sz + 1.;
  vec2 c = px / uRes * 2. - 1.;
  gl_Position = a > .003 ? vec4(c.x, -c.y, 0., 1.) : vec4(2., 2., 0., 1.);
}`;
  const FS = `#version 300 es
precision mediump float;
in vec4 vC;
in float vK;
out vec4 o;
void main(){
  float r = length(gl_PointCoord - .5);
  float m = clamp((.5 - r) * vK, 0., 1.);
  float a = vC.a * m;
  o = vec4(vC.rgb * a, a);
}`;

  // il testo di un elemento disegnato lettera per lettera dove sta davvero nella pagina (rispetto al canvas); restituisce il riquadro
  const testo = (c2, cr, el, color) => {
    const rg = document.createRange();
    const wk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    let n, x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
    c2.textBaseline = 'alphabetic';
    c2.fillStyle = color;
    while ((n = wk.nextNode())) {
      const cs = getComputedStyle(n.parentElement);
      c2.font = cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
      const asc = c2.measureText('H').fontBoundingBoxAscent;
      const s = n.nodeValue;
      for (let i = 0; i < s.length; i++) {
        if (/\s/.test(s[i])) continue;
        rg.setStart(n, i); rg.setEnd(n, i + 1);
        const r = rg.getBoundingClientRect();
        if (!r.width) continue;
        const x = r.left - cr.left, y = r.top - cr.top + asc;
        c2.fillText(s[i], x, y);
        x0 = Math.min(x0, x); y0 = Math.min(y0, r.top - cr.top); x1 = Math.max(x1, x + r.width); y1 = Math.max(y1, r.bottom - cr.top);
      }
    }
    return x1 > x0 ? [x0 - 4, y0 - 4, x1 + 4, y1 + 4] : null;
  };

  // il motore: restituisce false se non può partire (niente WebGL2, niente misure), e allora resta la parola della pagina
  function avvia(root, block, tit, cap, wd, txt) {
    const cv = document.createElement('canvas');
    cv.className = 'pti-cv';
    cv.setAttribute('aria-hidden', 'true');
    const gl = cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false });
    if (!gl) return false;
    const sh = (type, src) => { const x = gl.createShader(type); gl.shaderSource(x, src); gl.compileShader(x); return gl.getShaderParameter(x, gl.COMPILE_STATUS) ? x : null; };
    const vs = sh(gl.VERTEX_SHADER, VS), fs = sh(gl.FRAGMENT_SHADER, FS);
    if (!vs || !fs) return false;
    const pr = gl.createProgram();
    gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return false;
    gl.useProgram(pr);
    const U = {};
    ['uRes', 'uSrc', 'uS', 'uHw', 'uDpr', 'uT', 'uIn', 'uP', 'uQ', 'uPo', 'uBa', 'uSw', 'uErp', 'uCt', 'uEdge', 'uTint', 'uHv', 'uGt'].forEach((k) => { U[k] = gl.getUniformLocation(pr, k); });
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);
    const buf = gl.createBuffer(), vao = gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    [[0, 2, 0], [1, 4, 8], [2, 2, 24], [3, 4, 32], [4, 4, 48]].forEach((a) => { gl.enableVertexAttribArray(a[0]); gl.vertexAttribPointer(a[0], a[1], gl.FLOAT, false, 64, a[2]); });
    gl.bindVertexArray(null);
    tit.appendChild(cv);

    // la parola k nel DOM: cambia solo il testo dei tre .w
    const dire = (k) => { PAROLE[k].forEach((p, i) => { if (txt[i].nodeValue !== p) txt[i].nodeValue = p; }); };
    const rnd = rndOf(0x2545F491);
    const mc = document.createElement('canvas');
    const c2 = mc.getContext('2d', { willReadFrequently: true });
    let W = 0, H = 0, dpr = 1;
    // cur = la parola ferma, nxt = quella che si sta formando in un cambio; F = le parole seminate; R = i numeri a caso dei puntini
    const s = { cur: 0, nxt: 0, p: 0, chT0: -1, rest0: 0, inT0: -1, N: 0, F: [], R: null, q: 0, cs: [0, 0], cS: [1, 1], cG: null, tint: TINTE[0], widths: [] };

    // la parola com'è adesso nel DOM, disegnata dove sta e seminata a puntini: x, y, r, g, b, opacità
    const semina = (cr) => {
      mc.width = cv.width; mc.height = cv.height;
      c2.setTransform(dpr, 0, 0, dpr, 0, 0);
      const b = testo(c2, cr, wd, '#203262');
      if (!b) return [];
      const st = PAR.pitch * dpr;
      const bx0 = Math.max(0, Math.floor(b[0] * dpr) - 2), by0 = Math.max(0, Math.floor(b[1] * dpr) - 2);
      const bx1 = Math.min(mc.width, Math.ceil(b[2] * dpr) + 2), by1 = Math.min(mc.height, Math.ceil(b[3] * dpr) + 2);
      if (bx1 <= bx0 || by1 <= by0) return [];
      const iw = bx1 - bx0, ih = by1 - by0, id = c2.getImageData(bx0, by0, iw, ih).data, out = [];
      for (let y = st * .5; y < ih; y += st) {
        for (let x = st * .5; x < iw; x += st) {
          const sx = Math.min(iw - 1, Math.max(0, x + (rnd() - .5) * st * .9)), sy = Math.min(ih - 1, Math.max(0, y + (rnd() - .5) * st * .9));
          const k = ((sy | 0) * iw + (sx | 0)) * 4, al = id[k + 3];
          if (al < 28) continue;
          out.push((bx0 + sx) / dpr, (by0 + sy) / dpr, id[k] / 255, id[k + 1] / 255, id[k + 2] / 255, al / 255);
        }
      }
      return out;
    };
    // carica la parola di adesso (A) e quella dopo (B)
    const upload = () => {
      const A = s.F[s.cur], B = s.F[s.nxt], N = s.N, d = new Float32Array(N * 16);
      for (let i = 0; i < N; i++) {
        const o = i * 16, i2 = i * 2, i4 = i * 4;
        d[o] = A.pos[i2]; d[o + 1] = A.pos[i2 + 1];
        d[o + 2] = A.col[i4]; d[o + 3] = A.col[i4 + 1]; d[o + 4] = A.col[i4 + 2]; d[o + 5] = A.col[i4 + 3];
        d[o + 6] = B.pos[i2]; d[o + 7] = B.pos[i2 + 1];
        d[o + 8] = B.col[i4]; d[o + 9] = B.col[i4 + 1]; d[o + 10] = B.col[i4 + 2]; d[o + 11] = B.col[i4 + 3];
        d[o + 12] = s.R[i4]; d[o + 13] = s.R[i4 + 1]; d[o + 14] = s.R[i4 + 2]; d[o + 15] = s.R[i4 + 3];
      }
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, d, gl.DYNAMIC_DRAW);
    };
    // misura: ogni parola si mette nella capsula, ferma (niente transizione), si misura e si semina dove starà davvero
    const measure = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      W = cv.clientWidth; H = cv.clientHeight;
      if (!W || !H) return false;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      tit.setAttribute('data-imd-meas', '');
      cap.style.width = '';
      const cr = cv.getBoundingClientRect();
      const shapes = PAROLE.map((p, k) => { dire(k); s.widths[k] = cap.getBoundingClientRect().width; return semina(cr); });
      const shown = s.chT0 >= 0 ? s.nxt : s.cur;
      dire(shown);
      cap.style.width = s.widths[shown] + 'px';
      void cap.offsetWidth;
      tit.removeAttribute('data-imd-meas');
      if (shapes.some((x) => x.length < 6)) return false;
      let N = 0;
      shapes.forEach((x) => { N = Math.max(N, x.length / 6); });
      s.N = N;
      s.F = shapes.map((x) => {
        const n = x.length / 6, pos = new Float32Array(N * 2), col = new Float32Array(N * 4), idx = new Uint32Array(n);
        // in ordine sparso: fra una parola e l'altra ogni puntino va in un posto qualsiasi (è l'esplosione)
        for (let i = 0; i < n; i++) idx[i] = i;
        for (let i = n - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)), t = idx[i]; idx[i] = idx[j]; idx[j] = t; }
        let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
        for (let i = 0; i < N; i++) {
          // i puntini in più (la parola ne ha meno di altre) sono di riserva: si vedono solo in volo
          const real = i < n, k = (real ? idx[i] : Math.floor(rnd() * n)) * 6;
          pos[i * 2] = x[k] + (real ? 0 : (rnd() - .5) * 3); pos[i * 2 + 1] = x[k + 1] + (real ? 0 : (rnd() - .5) * 3);
          col[i * 4] = x[k + 2]; col[i * 4 + 1] = x[k + 3]; col[i * 4 + 2] = x[k + 4]; col[i * 4 + 3] = real ? x[k + 5] : 0;
          if (real) { x0 = Math.min(x0, x[k]); y0 = Math.min(y0, x[k + 1]); x1 = Math.max(x1, x[k]); y1 = Math.max(y1, x[k + 1]); }
        }
        return { pos, col, box: [x0, y0, x1, y1] };
      });
      if (!s.R || s.R.length !== N * 4) { s.R = new Float32Array(N * 4); for (let i = 0; i < N * 4; i++) s.R[i] = rnd(); }
      // la nuvola nasce al centro della capsula ed è larga quanto il titolo; i puntini in volo restano nella fascia della capsula
      const r = cap.getBoundingClientRect(), fsz = parseFloat(getComputedStyle(wd).fontSize) || 60;
      s.cs = [r.left - cr.left + r.width / 2, r.top - cr.top + r.height / 2];
      s.cS = [fsz * 2.4, fsz * 1.3];
      s.cG = [r.top - cr.top - 4, r.bottom - cr.top + 4, PAR.gate];
      upload();
      gl.viewport(0, 0, cv.width, cv.height);
      return true;
    };

    let raf = 0, dead = false, lastT = 0, wasVis = false, wT = 0, rsT = 0, mx = -1e5, my = -1e5, pmx = -1e5, pmy = -1e5, mseen = false;
    const hv = { x: 0, y: 0, k: 0, last: -1e9, px: 0, py: 0, wx: 0, wy: 0, on: false };
    const kick = () => { if (!raf && !dead) raf = requestAnimationFrame(frame); };
    const atRest = (now) => s.inT0 >= 0 && now - s.inT0 > PAR.enter && s.chT0 < 0 && s.q >= 1;
    const over = (x, y, now) => {
      const b = s.N && s.F[s.cur] && s.F[s.cur].box;
      return !!b && atRest(now) && x >= b[0] - PAR.hm && x <= b[2] + PAR.hm && y >= b[1] - PAR.hm && y <= b[3] + PAR.hm;
    };
    const frame = (now) => {
      raf = 0;
      if (dead) return;
      if (!root.isConnected) { kill(); return; }
      // la pagina non si anima più (finestra molto alta, «riduci movimento» acceso dopo): via i puntini, torna la parola della pagina
      if (!root.hasAttribute('data-rv-on')) { ferma(); return; }
      const dt = Math.min(.05, Math.max(0, (now - lastT) / 1000)); lastT = now;
      const cr = cv.getBoundingClientRect();
      const vis = cr.bottom > -40 && cr.top < window.innerHeight + 40 && !document.hidden;
      // tornando a vedere la capsula la parola resta un riposo intero prima di cambiare
      if (vis && !wasVis && s.chT0 < 0 && s.rest0) s.rest0 = now;
      wasVis = vis;
      let busy = false;
      // il puntatore: la zona si apre subito (anche passando di corsa: si controlla tutto il tratto percorso), tiene un attimo, poi si richiude
      if (mseen) {
        const x = mx - cr.left, y = my - cr.top, ox = pmx - cr.left, oy = pmy - cr.top;
        let hit = false, hx = x, hy = y;
        for (let st = 0; st < 8 && !hit; st++) {
          if (st && pmx < -1e4) break;
          const tx = st ? ox + (x - ox) * st / 8 : x, ty = st ? oy + (y - oy) * st / 8 : y;
          if (over(tx, ty, now)) { hit = true; hx = tx; hy = ty; }
        }
        if (hit) {
          if (!hv.on) { hv.k = 0; hv.x = hx; hv.y = hy; hv.wx = hv.wy = 0; } else if (hv.k <= 0) { hv.x = hx; hv.y = hy; }
          hv.on = true; hv.last = now; hv.px = hx; hv.py = hy;
        }
        pmx = mx; pmy = my;
      }
      if (hv.on) {
        const open = now - hv.last < PAR.hh * 1000;
        hv.k = open ? Math.min(1, hv.k + dt / PAR.hin) : Math.max(0, hv.k - dt / PAR.hout);
        const f = Math.min(1, dt * PAR.hfo), nx = hv.x + (hv.px - hv.x) * f, ny = hv.y + (hv.py - hv.y) * f;
        hv.wx += ((nx - hv.x) * .9 - hv.wx) * .25; hv.wy += ((ny - hv.y) * .9 - hv.wy) * .25;
        hv.x = nx; hv.y = ny;
        if (hv.k <= 0 && !open) {
          hv.on = false; hv.wx = hv.wy = 0;
          // il puntatore se n'è andato: la parola resta almeno 1,2 s prima di cambiare
          if (s.chT0 < 0) s.rest0 = Math.max(s.rest0, now - PAR.hold + 1200);
        }
        busy = true;
      }
      const k = s.inT0 < 0 || now < s.inT0 ? 0 : Math.min(1, (now - s.inT0) / PAR.enter);
      if (s.inT0 >= 0 && k < 1) busy = true;
      if (s.chT0 < 0 && k >= 1 && !s.rest0) s.rest0 = now;
      // il cambio: dopo il riposo, mai sotto il puntatore e mai fuori dallo schermo
      if (s.chT0 < 0 && k >= 1 && now - s.rest0 > PAR.hold && !hv.on && vis) {
        s.nxt = (s.cur + 1) % s.F.length;
        upload();
        s.chT0 = now; s.p = 0;
        dire(s.nxt);
        cap.style.width = s.widths[s.nxt] + 'px';
        s.tint = TINTE[s.nxt];
      }
      if (s.chT0 >= 0) {
        busy = true;
        s.p = Math.min(1, (now - s.chT0) / PAR.change);
        if (s.p >= 1) { s.cur = s.nxt; s.p = 0; s.chT0 = -1; upload(); s.rest0 = now; }
      }
      // la parola vera: arriva a fine ingresso; in un cambio lascia subito il posto ai puntini e torna quando atterrano
      const qi = clamp((k - PAR.qs) / PAR.qd, 0, 1);
      const qc = s.chT0 < 0 ? 1 : clamp((s.p - .86) / .14, 0, 1);
      const q = Math.min(qi, qc);
      if (q < 1 && k > 0) busy = true;
      const ov = q.toFixed(3);
      if (wd.__q !== ov) { wd.__q = ov; wd.style.opacity = ov; }
      s.q = q;
      const near = hv.on && hv.k > 0;
      if (near) {
        const er = wd.getBoundingClientRect();
        const mk = 'radial-gradient(circle ' + PAR.hr.toFixed(1) + 'px at ' + (hv.x + cr.left - er.left).toFixed(1) + 'px ' + (hv.y + cr.top - er.top).toFixed(1) + 'px,rgba(0,0,0,' + (1 - hv.k).toFixed(3) + ') ' + (PAR.hc * 100) + '%,#000 100%)';
        wd.style.webkitMaskImage = mk; wd.style.maskImage = mk; wd.__m = true;
      } else if (wd.__m) { wd.__m = false; wd.style.webkitMaskImage = ''; wd.style.maskImage = ''; }
      gl.clear(gl.COLOR_BUFFER_BIT);
      // prima dell'ingresso, o a riposo con la parola al suo posto e il puntatore lontano, i puntini non si vedono: non si disegnano
      if (vis && k > 0 && s.N && !(q >= 1 && !near && s.chT0 < 0)) {
        gl.bindVertexArray(vao);
        gl.uniform2f(U.uRes, W, H);
        gl.uniform1f(U.uDpr, dpr);
        gl.uniform1f(U.uT, now / 1000);
        gl.uniform1f(U.uPo, PAR.pitch * PAR.dot);
        gl.uniform1f(U.uEdge, PAR.edge);
        gl.uniform2f(U.uSrc, s.cs[0], s.cs[1]);
        gl.uniform2f(U.uS, s.cS[0], s.cS[1]);
        gl.uniform1f(U.uIn, k);
        gl.uniform1f(U.uP, s.chT0 >= 0 ? s.p : 0);
        gl.uniform1f(U.uQ, q);
        gl.uniform1f(U.uBa, PAR.ba);
        gl.uniform1f(U.uSw, PAR.sw);
        gl.uniform1f(U.uErp, PAR.erp);
        gl.uniform1f(U.uCt, PAR.ct);
        gl.uniform3f(U.uTint, s.tint[0], s.tint[1], s.tint[2]);
        gl.uniform4f(U.uGt, s.cG[0], s.cG[1], s.cG[2], 1);
        if (near) { gl.uniform4f(U.uHv, hv.x, hv.y, PAR.hr, hv.k); gl.uniform2f(U.uHw, hv.wx, hv.wy); } else { gl.uniform4f(U.uHv, 0, 0, 1, 0); gl.uniform2f(U.uHw, 0, 0); }
        gl.drawArrays(gl.POINTS, 0, s.N);
        gl.bindVertexArray(null);
      }
      clearTimeout(wT);
      if (!vis) return;
      if (busy) { kick(); return; }
      // a riposo niente disegno a ogni fotogramma: ci si risveglia per il cambio (o per il mouse, o per lo scorrimento)
      if (s.chT0 < 0 && s.rest0) wT = setTimeout(kick, Math.max(16, PAR.hold - (now - s.rest0) + 16));
    };
    const onMove = (e) => { if (e.pointerType === 'touch') return; mx = e.clientX; my = e.clientY; mseen = true; kick(); };
    const onScroll = () => kick();
    const onRs = () => { clearTimeout(rsT); rsT = setTimeout(() => { if (!dead && measure()) kick(); }, 180); };
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onRs);
    document.addEventListener('visibilitychange', onScroll);
    let mo = null, moRv = null, fermo = false;
    const kill = () => {
      dead = true;
      cancelAnimationFrame(raf); clearTimeout(wT); clearTimeout(rsT);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onRs);
      document.removeEventListener('visibilitychange', onScroll);
      if (mo) mo.disconnect();
      if (moRv) moRv.disconnect();
    };
    // fermo: il canvas se ne va e la capsula torna quella della pagina, con la prima parola
    const ferma = () => {
      if (fermo) return;
      fermo = true;
      kill();
      gl.clear(gl.COLOR_BUFFER_BIT);
      cv.remove();
      dire(0);
      cap.style.width = '';
      wd.style.opacity = ''; wd.style.webkitMaskImage = ''; wd.style.maskImage = '';
      tit.removeAttribute('data-imd');
    };
    if (!measure()) { kill(); cv.remove(); dire(0); cap.style.width = ''; return false; }
    // l'ingresso parte quando la pagina mette data-in sul blocco del foglio
    const go = () => {
      if (!block.hasAttribute('data-in')) return false;
      s.inT0 = performance.now() + PAR.delay;
      kick();
      return true;
    };
    if (!go()) {
      mo = new MutationObserver(() => { if (go()) { mo.disconnect(); mo = null; } });
      mo.observe(block, { attributes: true, attributeFilter: ['data-in'] });
    }
    // la pagina smette di animarsi (finestra molto alta, «riduci movimento» acceso dopo): ci si ferma subito, anche se in quel
    // momento il foglio è fuori dallo schermo e non si disegna
    moRv = new MutationObserver(() => { if (!root.hasAttribute('data-rv-on')) ferma(); });
    moRv.observe(root, { attributes: true, attributeFilter: ['data-rv-on'] });
    window.__pti = { PAR, s, measure, kick, kill, ferma };
    return true;
  }

  function boot() {
    const root = document.querySelector('.p11[data-bianca]');
    const so = root && root.querySelector('main > .so');
    const block = so && so.querySelector('[data-rv="so-c"]');
    const tit = so && so.querySelector('.so-t');
    const cap = tit && tit.querySelector('.so-cap');
    const wd = cap && cap.querySelector('.so-w');
    const ws = wd ? Array.prototype.slice.call(wd.querySelectorAll('.w')) : [];
    const txt = ws.map((w) => w.firstChild);
    if (!block || !wd || txt.length !== PAROLE[0].length || txt.some((n) => !n || n.nodeType !== 3)) {
      // la pagina disegna il suo contenuto dopo il caricamento: si aspetta che il foglio ci sia
      if ((boot.n = (boot.n || 0) + 1) < 1200) requestAnimationFrame(boot);
      return;
    }
    const parti = () => {
      // la parola si nasconde subito: la scriveranno i puntini (se il motore non parte, torna com'era)
      tit.setAttribute('data-imd', '');
      const cs = getComputedStyle(ws[0]);
      const font = document.fonts && document.fonts.load ? document.fonts.load(cs.fontWeight + ' 60px ' + cs.fontFamily).catch(() => 0) : Promise.resolve();
      const ready = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
      Promise.race([Promise.all([font, ready]), new Promise((r) => setTimeout(r, 1500))]).then(() => {
        let ok = false;
        try { ok = root.isConnected && root.hasAttribute('data-rv-on') && avvia(root, block, tit, cap, wd, txt); } catch (e) { if (window.console) console.warn('Puntini di «Questo spazio aspetta la tua impresa»: ' + (e && e.message)); }
        if (!ok) tit.removeAttribute('data-imd');
      });
    };
    // si parte solo se la pagina si anima (data-rv-on, lo mette la pagina se la finestra è fra 360 e 1400 px e senza «riduci movimento»)
    if (root.hasAttribute('data-rv-on')) { parti(); return; }
    const mo = new MutationObserver(() => { if (root.hasAttribute('data-rv-on')) { mo.disconnect(); parti(); } });
    mo.observe(root, { attributes: true, attributeFilter: ['data-rv-on'] });
    setTimeout(() => mo.disconnect(), 10000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
