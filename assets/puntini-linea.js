/* ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════
   LINEA DEI PASSAGGI A PUNTINI — filiera «Dalla formula al flacone» della Sipario con l'apertura bianca
   (sessione -2d, 03/12/2026: fra tre anteprime l'utente ha scelto «Filo di puntini»)

   La caricano P11-Home-sipario.dc.html solo nella bianca (data-pt-avvio="bianco"), come assets/puntini-filiera.js, e lo
   stile nel blocco @@linea-filiera dello stesso file. Al posto del filo sottile con i tondini cerchiati, una colonna di
   puntini, la materia degli oggetti, disegnata su un canvas aggiunto in fondo all'elenco dei passaggi (li.lf, in posizione
   assoluta: l'elenco non cambia altezza).
   - Il passaggio in scena è un tondo pieno; i puntini già percorsi sono blu, gli altri chiari. Sul desktop, dove lo
     scorrimento è fermo sulla filiera, il confine segue la rotella.
   - Al cambio di passaggio (data-s sulla sezione) il tondo si sgrana nella sua polvere, che corre lungo il filo e si
     ricompone nel nuovo passaggio: stessa partenza e stessa durata del cambio dell'oggetto (window.__ptf, se c'è).
   - Ingresso: nasce da un punto, si apre in una piccola nuvola e prende posto. Sul desktop con l'orologio dell'ingresso
     dell'oggetto, che le sta accanto; sul telefono e dove la filiera non è ferma, quando entra l'elenco.
   - Vicino al mouse i puntini si scostano; il passaggio sotto il mouse si accende un poco.
   - Pagina ferma (niente data-rv-on) o «riduci movimento»: disegno fermo, niente polvere né mouse.
   Parametro di prova: ?lf-n=230 (granelli della polvere).
   ═══════════════════════════════════════════════════════════════════════════════════════════════════════════════════ */
(function () {
  'use strict';
  if (typeof window === 'undefined' || window.__pfl) return;
  const L = { ok: false, inn: 0, chg: false };
  window.__pfl = L;

  const sstep = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const mix = (a, b, t) => a + (b - a) * t;
  const eio = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const eout = (t) => 1 - Math.pow(1 - t, 3);
  const hash = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
  const Q = new URLSearchParams(location.search);
  const qn = (k, d) => (Q.has('lf-' + k) && isFinite(+Q.get('lf-' + k)) ? +Q.get('lf-' + k) : d);
  const rmq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;

  const PX = 46, PY = 48, AX = 5, WR = 30;               // il canvas sporge 46 px a sinistra e 48 sopra e sotto; asse a 5 px dall'elenco
  const INK = 'rgb(32,50,98)', B2 = 'rgb(31,89,161)', B3 = 'rgb(118,140,196)';
  let C = null, raf = 0, tries = 0;

  // ── montaggio: canvas in fondo all'elenco, ascolto del mouse sulla sezione ──────────────────────────────────────────
  function start(fa, lis) {
    const steps = fa.querySelector('.fa-steps'), root = fa.closest('.p11');
    const li = document.createElement('li');
    li.className = 'lf'; li.setAttribute('aria-hidden', 'true'); li.setAttribute('role', 'presentation');
    const cv = document.createElement('canvas');
    li.appendChild(cv); steps.appendChild(li);
    const N = Math.round(qn('n', 230)), pw = [];
    for (let i = 0; i < N; i++) pw.push({ a: hash(i * 3 + 1) * 6.2832, r: Math.sqrt(hash(i * 3 + 2)), k: hash(i * 7 + 5), d: hash(i * 11 + 3), z: hash(i * 13 + 7), u: hash(i * 17 + 9), v: hash(i * 19 + 4) });
    C = {
      fa, steps, root, li, cv, g: cv.getContext('2d'), lis: Array.from(lis), btns: Array.from(lis).map((x) => x.querySelector('.fa-b')),
      y: [0, 0, 0, 0, 0], H: 0, R: null, b: 0, ua: 0, p: 1, chg: false, u: 0, uf: 0, live: false, still: true, inn: 0,
      cx: -9999, cy: -9999, mx: -9999, my: -9999, mon: false, hov: -1, t: 0, dt: .016, last: 0,
      own: { ua: 0, b: -1, p: 1, on: false }, fb: { t: 0, on: false, since: 0 },
      N, pw, act: [0, 0, 0, 0, 0], hv: [0, 0, 0, 0, 0], ms: 0, pmx: 0, pmy: 0, hmax: 0, sig: ''
    };
    const pm = (e) => {
      if (e.pointerType && e.pointerType !== 'mouse') return;
      C.cx = e.clientX; C.cy = e.clientY; C.mon = true;
      const x = e.target && e.target.closest ? e.target.closest('.fa-st') : null;
      C.hov = x ? C.lis.indexOf(x) : -1;
    };
    const pl = () => { C.mon = false; C.hov = -1; };
    fa.addEventListener('pointermove', pm, { passive: true });
    fa.addEventListener('pointerleave', pl);
    fa.addEventListener('pointercancel', pl);
    C.off = () => { fa.removeEventListener('pointermove', pm); fa.removeEventListener('pointerleave', pl); fa.removeEventListener('pointercancel', pl); if (li.parentNode) li.parentNode.removeChild(li); };
    L.ok = true;
    if (!raf) raf = requestAnimationFrame(frame);
  }
  function stop() { if (C && C.off) C.off(); C = null; L.ok = false; }
  // la Sipario c'è già quando questo file arriva; se la pagina viene rifatta (React), si rimonta
  function boot() {
    const fa = document.querySelector('.p11[data-bianca] .fa');
    const lis = fa ? fa.querySelectorAll('.fa-steps > .fa-st') : [];
    if (fa && lis.length === 5) { start(fa, lis); return; }
    if (++tries < 240) setTimeout(boot, 250);
  }

  // ── ogni fotogramma: misure, orologi, disegno ──────────────────────────────────────────────────────────────────────
  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (!C) return;
    if (!C.fa.isConnected || !C.steps.isConnected) { stop(); tries = 0; boot(); return; }
    if (!C.li.isConnected) C.steps.appendChild(C.li);
    const dt = C.last ? Math.min(.05, (now - C.last) / 1000) : .016;
    C.last = now; C.t += dt; C.dt = dt;
    const R = C.steps.getBoundingClientRect();
    if (R.bottom < -300 || R.top > window.innerHeight + 300 || R.height < 1) return;
    for (let i = 0; i < 5; i++) { const q = C.btns[i].getBoundingClientRect(); C.y[i] = q.top + q.height / 2 - R.top; }
    C.H = R.height; C.R = R;
    C.mx = C.cx - R.left; C.my = C.cy - R.top;
    const s = clamp(parseInt(C.fa.getAttribute('data-s'), 10) || 1, 1, 5) - 1;
    C.live = C.root.hasAttribute('data-live');
    C.still = !C.root.hasAttribute('data-rv-on') || !!(rmq && rmq.matches);
    // dove sei con la rotella, in passaggi (solo dove la filiera è ferma e scorre sotto)
    const r = C.fa.getBoundingClientRect(), span = r.height - window.innerHeight;
    const P = C.live && span > 1 ? clamp(-r.top / span, 0, 1) * 5 : -1;
    // il motore dell'oggetto: da lui la durata del cambio e, sul desktop, l'orologio dell'ingresso
    const E = window.__ptf, eOk = !!(E && E.ready && E.gl && !E.rm && !E.flat);
    const eOff = !!(E && E.ready && (!E.gl || E.rm || E.flat));
    const D = (eOk && E.PAR && E.PAR.change) || 1900;
    const own = C.own;
    if (own.b < 0) { own.b = s; own.ua = s; own.p = 1; own.on = false; }
    if (s !== own.b) {
      // parte un cambio (anche a metà di un altro: riparte da dove la linea si trova adesso)
      const uNow = own.on ? mix(own.ua, own.b, eio(clamp((own.p - .1) / .74, 0, 1))) : own.b;
      const mid = own.on;
      own.ua = uNow; own.b = s; own.on = !C.still; own.p = C.still ? 1 : (mid ? .1 : 0);
    }
    if (own.on) {
      own.p += dt * 1000 / D;
      if (eOk && E.t0 && E.next === own.b && Math.abs(E.p - own.p) < .08) own.p = E.p;
      if (own.p >= 1) { own.p = 1; own.on = false; own.ua = own.b; }
    }
    C.b = own.b; C.ua = own.ua; C.p = own.on ? own.p : 1; C.chg = own.on;
    C.u = own.on ? mix(own.ua, own.b, eio(clamp((own.p - .1) / .74, 0, 1))) : own.b;
    C.uf = P >= 0 ? clamp(P, 0, 4) : C.u;
    // ingresso: sul desktop con l'oggetto accanto (si aspetta il motore anche mentre carica); altrove quando entra l'elenco
    const fb = C.fb, byEng = C.live && !eOff;
    let inn = 0;
    if (byEng && eOk) inn = E.i0 ? E.inn : (E.entered ? 1 : 0);
    if (!C.still && inn <= 0 && !fb.on && C.steps.hasAttribute('data-in')) {
      fb.since += dt;
      if (fb.since > (byEng ? (E ? 4.5 : 1.5) : .05)) fb.on = true;
    }
    if (fb.on) fb.t = Math.min(1, fb.t + dt / 2.2);
    C.inn = C.still ? 1 : Math.max(inn, fb.on ? fb.t : 0);
    L.inn = C.inn; L.chg = C.chg;
    draw(C);
  }

  // ── disegno ────────────────────────────────────────────────────────────────────────────────────────────────────────
  function draw(C) {
    const g = C.g, cv = C.cv, y = C.y, p = C.p, chg = C.chg, inn = C.inn;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = PX + AX + WR, h = Math.ceil(C.H + PY * 2);
    if (h > C.hmax || h < C.hmax - 400) C.hmax = h + 24;
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(C.hmax * dpr)) {
      cv.width = Math.round(w * dpr); cv.height = Math.round(C.hmax * dpr);
      cv.style.width = w + 'px'; cv.style.height = C.hmax + 'px'; C.sig = '';
    }
    const ax = PX + AX, oy = PY;
    // spazio a sinistra dell'asse fino al bordo della finestra (sul telefono è poco: la polvere si stringe)
    const kL = clamp((C.R.left + AX - 6) / 40, .25, 1);
    // il tondo del passaggio in scena: all'inizio del cambio si sgrana dove si trova, alla fine si forma dove arriva
    for (let i = 0; i < 5; i++) {
      let t = 0;
      if (!chg) t = i === C.b ? 1 : 0;
      else {
        if (i === C.b) t = sstep(.9, 1, p);
        if (Math.abs(i - C.ua) < .02) t = Math.max(t, 1 - sstep(0, .07, p));
      }
      if (inn < 1) t *= sstep(.9, .99, inn);
      C.act[i] = t;
      C.hv[i] += ((!C.still && C.hov === i && i !== C.b ? 1 : 0) - C.hv[i]) * (1 - Math.exp(-C.dt * 12));
    }
    // il mouse vicino al filo
    const near = !C.still && C.mon && C.mx > -70 && C.mx < 64 && C.my > y[0] - 60 && C.my < y[4] + 60 && inn >= 1;
    C.ms += ((near ? 1 : 0) - C.ms) * (1 - Math.exp(-C.dt * 9));
    if (C.ms < .003) { C.pmx = C.mx; C.pmy = C.my; }
    C.pmx += (C.mx - C.pmx) * (1 - Math.exp(-C.dt * 20)); C.pmy += (C.my - C.pmy) * (1 - Math.exp(-C.dt * 20));
    // si ridisegna solo se qualcosa è cambiato
    const sig = chg || inn < 1 ? '' : [y.map((v) => v.toFixed(1)).join(','), C.uf.toFixed(3), C.ms.toFixed(3), C.ms > .003 ? C.pmx.toFixed(1) + ',' + C.pmy.toFixed(1) : '', C.hv.map((v) => v.toFixed(2)).join(','), C.act.join(','), dpr, C.hmax].join('|');
    if (sig && sig === C.sig) return;
    C.sig = sig;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, w, C.hmax);
    if (inn <= 0) return;
    const dot = (x, yy, r) => { g.beginPath(); g.arc(x, yy, r, 0, 6.2832); g.fill(); };
    const yU = (u) => { const i = Math.min(3, Math.max(0, Math.floor(u))); return y[i] + (y[i + 1] - y[i]) * clamp(u - i, 0, 1); };
    const yF = yU(C.uf);
    const rA = [0, 0, 0, 0, 0];
    for (let i = 0; i < 5; i++) rA[i] = mix(2.5, 5, eout(C.act[i])) + .9 * C.hv[i];
    // cometa del cambio: dove passa la polvere, i puntini del filo si scostano
    const ya = yU(C.ua), yb = y[C.b];
    const yC = chg ? mix(ya, yb, eio(clamp((p - .12) / .7, 0, 1))) : 0;
    const env = chg ? Math.pow(Math.sin(Math.PI * clamp((p - .03) / .9, 0, 1)), .7) : 0;
    const Ox = ax, Oy = oy + y[C.b], span = Math.max(1, y[4] - y[0]);
    // ingresso: nasce (tb), si apre nella nuvola (x1), prende posto (x2) dall'alto verso il basso
    const ent = (hx, hy, o, h1, h2, h3, late) => {
      const tb = h1 * .18;
      const x1 = eout(clamp((inn - tb) / .3, 0, 1));
      const te = late ? .56 + .14 * h1 : .38 + .24 * o + .04 * h2;
      const x2 = eio(clamp((inn - te) / (late ? .3 : .32), 0, 1));
      const ang = h2 * 6.2832 + 2.6 * inn * (.6 + .8 * h3);
      const rad = (4 + 26 * Math.pow(h3, .8)) * x1 * (1 + .25 * sstep(0, .6, inn - tb));
      let cx = Ox + Math.cos(ang) * rad;
      const cy = Oy + Math.sin(ang) * rad * 1.2;
      cx = Ox + (cx - Ox) * (cx > Ox ? .5 : kL);
      return [mix(cx, hx, x2), mix(cy, hy, x2), sstep(tb, tb + .05, inn) * mix(.7, 1, x2), x2];
    };
    g.fillStyle = INK;
    // ── i puntini del filo
    const PITCH = 6;
    for (let i = 0; i < 4; i++) {
      const y0 = y[i], y1 = y[i + 1];
      for (let j = 1; j < 400; j++) {
        const yy = y0 + PITCH * j;
        if (yy > y1 - 3.2) break;
        let al = sstep(y1 - 3.2, y1 - 6.2, yy);
        for (let m = i; m <= i + 1; m++) { const c = rA[m] + 3.4; al *= sstep(c - 1.6, c + 1.2, Math.abs(yy - y[m])); }
        if (al < .01) continue;
        const lit = sstep(yF + 3.5, yF - 3.5, yy);
        const hs = i * 131 + j;
        // come la cipria: non tutti uguali; verso il tondo in scena si fanno più grandi
        let r = (1.02 + .2 * lit) * (.84 + .36 * hash(hs + .9));
        for (let m = i; m <= i + 1; m++) r += 1.25 * C.act[m] * Math.exp(-Math.pow((yy - y[m]) / 20, 2));
        let x = ax, yd = oy + yy;
        if (chg) {
          const wv = Math.exp(-Math.pow((yy - yC) / 30, 2)) * env;
          x += (-(3 + 9 * hash(hs)) + (hash(hs + .5) - .5) * 5) * wv * kL;
          yd += (hash(hs + .25) - .5) * 12 * wv;
          r *= 1 + .35 * wv;
        }
        if (C.ms > .01) {
          const dx = AX - C.pmx, dy = yy - C.pmy, d = Math.hypot(dx, dy);
          if (d < 58) {
            const k = Math.pow(1 - d / 58, 2) * C.ms;
            x += (dx / (d + .001)) * 6 * k + (hash(hs + .7) - .5) * 15 * k;
            yd += (dy / (d + .001)) * 9 * k;
            r *= 1 + .5 * k;
          }
        }
        if (inn < 1) {
          const e = ent(x, yd, (yy - y[0]) / span, hash(hs + .1), hash(hs + .2), hash(hs + .3), false);
          x = e[0]; yd = e[1]; al *= e[2]; r *= mix(1.3, 1, e[3]);
        }
        g.globalAlpha = al * mix(.27, 1, lit);
        dot(x, yd, r);
      }
    }
    // ── i passaggi: tondini piccoli; quello in scena è il tondo pieno
    for (let i = 0; i < 5; i++) {
      const lit = Math.max(C.act[i], sstep(yF + 2.5, yF - 2.5, y[i] - 1), C.hv[i] * .6);
      let x = ax, yd = oy + y[i], al = mix(.34, 1, lit);
      const r = rA[i];
      if (chg && C.act[i] < .5) x += -(2 + 4 * hash(i + 50)) * Math.exp(-Math.pow((y[i] - yC) / 30, 2)) * env * kL;
      if (inn < 1 && C.act[i] < .02) {
        const e = ent(x, yd, (y[i] - y[0]) / span, hash(i + 60.1), hash(i + 60.2), hash(i + 60.3), false);
        x = e[0]; yd = e[1]; al *= e[2];
      }
      g.globalAlpha = al;
      dot(x, yd, r);
    }
    // ── la polvere del tondo: in volo durante il cambio, e all'ingresso finché il tondo non si forma
    const fly = chg && p < .995, born = inn < 1;
    if (fly || born) {
      for (let pass = 0; pass < 3; pass++) {
        g.fillStyle = pass === 0 ? INK : (pass === 1 ? B2 : B3);
        for (let n = 0; n < C.N; n++) {
          const q = C.pw[n];
          if ((q.u < .68 ? 0 : (q.u < .9 ? 1 : 2)) !== pass) continue;
          const hx = Math.cos(q.a) * q.r * 4.5, hy = Math.sin(q.a) * q.r * 4.5;
          let x, yd, al, r = mix(.6, 1.5, q.z * q.z);
          if (born) {
            const e = ent(ax + hx, oy + y[C.b] + hy, 0, q.d, q.k, q.z, true);
            x = e[0]; yd = e[1]; al = e[2] * (1 - sstep(.93, 1, inn)) * mix(.62, 1, e[3]);
            r *= mix(1.25, 1, e[3]);
          } else {
            const tt = clamp((p - q.d * .24) / .7, 0, 1), e = eio(tt), ev = Math.pow(Math.sin(Math.PI * tt), .85);
            const ang = q.a + 2.4 * ev * (q.u - .3) + (q.v - .5) * 1.4;
            const mag = (6 + 30 * Math.pow(q.k, 2.6)) * ev;
            let ox = Math.cos(ang) * mag + Math.sin(q.v * 40 + C.t * 1.7) * 2 * ev;
            const oyy = Math.sin(ang) * mag * .9 + Math.cos(q.u * 37 + C.t * 1.3) * 2 * ev;
            ox *= ox > 0 ? .45 : kL;
            x = ax + hx + ox; yd = oy + mix(ya, yb, e) + hy + oyy;
            al = sstep(0, .05, p) * (1 - sstep(.92, .995, p)) * mix(1, .5 + .42 * q.z, ev);
            r *= 1 + .3 * ev;
          }
          al *= sstep(0, 7, x) * sstep(w, w - 5, x);
          if (al < .01) continue;
          g.globalAlpha = al;
          dot(x, yd, r);
        }
      }
    }
    g.globalAlpha = 1;
  }

  boot();
})();
