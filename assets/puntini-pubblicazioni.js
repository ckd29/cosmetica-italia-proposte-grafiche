/* Pubblicazioni «a puntini» (Sipario con l'apertura bianca: sessione -45, 03/12/2026; ingresso «si posa»: sessione -ad, 03/12/2026).
   È il motore della filiera (assets/puntini-filiera.js, sessione -32; a sua volta quello dell'apertura, sessioni -fb e -38)
   con nomi suoi (.ptp, window.__ptp) e un ingresso suo, «si posa»: niente punto e niente nuvola, i puntini nascono un po' alla
   volta già dentro la forma della copertina, sparsi su tutta la card e poco lontano dal loro posto, poi si posano e, posandosi,
   prendono i colori della foto (l'utente: «non mi piace animazione iniziale a nuvola, vorrei mantenere i puntini [...] tipo la
   forma della card»; con ?pb-forma=0 torna la nuvola della filiera). Stessi cambi (la copertina esplode nei suoi puntini e si
   ricompone in quella dopo), stesso mouse (sotto il puntatore la foto lascia il posto ai suoi puntini). Di diverso ancora: le
   scene e i punti d'aggancio li dà la pagina (window.__ptpCfg); in volo i puntini tengono i colori della foto; se la scena è la
   fila di tre copertine (tri) ogni copertina ha la sua card e la sua tinta.
   Si rigenera con tools/mkmotore.py dal motore della filiera com'era al commit 9022c8b (git show 9022c8b:assets/puntini-filiera.js;
   quello di oggi ha in più i colori per scena, che qui non servono): non modificarlo a mano. */
(function () {
  'use strict';
  if (window.__ptpBoot) return;
  window.__ptpBoot = true;
  const EXT = window.__ptpCfg || {};

  const PT_SCENES = EXT.scenes || [];
  // dove vive: scope = la sezione (da lei arrivano mouse, passaggio in scena e «coperta»), root = il riquadro del canvas dentro il
  // palco, stage = il palco (la figura è alta quanto lui), site = il contenitore da cui dipende la versione telefono,
  // live = [selettore, attributo] che dice quando la pagina è «dal vivo» (senza, tutto fermo e composto),
  // gateT e gateB = i testi a sinistra del palco, la nuvola si ferma prima (dei primi conta fin dove arrivano le righe scritte,
  // dei secondi il riquadro), pin = la parte della sezione che resta ferma nella finestra durante lo scorrimento
  const CFG = Object.assign({ scope: '.nu-pubs', root: '.nu-pubs .ptp', cv: '.ptp-cv', stage: '.ptp-st', site: '.p11c', step: 'data-pbs', live: ['.p11', 'data-rv-on'], hide: 'data-cv', gateT: '.ptp-nessuno', gateB: '.ptp-nessuno', gateR: null, gateY: null, bounds: null, pin: null, ui: '.lk,button', sample: 420 }, EXT.cfg || {});
  const Q = new URLSearchParams(location.search);
  // i valori si possono provare dall'indirizzo con il prefisso «fa-» (?fa-change=2400): senza prefisso sono quelli dell'apertura
  const DEF = EXT.par || {};
  const num = (k, d) => (Q.has('pb-' + k) && isFinite(+Q.get('pb-' + k)) ? +Q.get('pb-' + k) : (k in DEF ? DEF[k] : d));

  const PAR = {
    opitch: num('opitch', 1.5),   // distanza fra i puntini dell'oggetto, in px a schermo
    pitch: num('pitch', 1.75),    // misura dei puntini di riserva e di quanto crescono in volo (come la cipria dell'apertura)
    dot: num('dot', 1.12),
    maxN: num('maxn', 170000),
    change: num('change', 1900),  // ms del cambio
    rush: num('rush', 1.9),       // quanto accelera un cambio se la pagina ne ha già chiesto un altro (scorrimento veloce)
    enter: num('enter', 2500),    // ms dell'ingresso
    eb: num('eb', .18),           // l'ingresso: per quanto continuano a nascere puntini (in parti dell'ingresso, come i tempi che seguono)
    ed1: num('ed1', .32),         // … quanto ci mette ognuno ad aprirsi nella nuvola
    etc: num('etc', .40),         // … quando la nuvola comincia a prendere forma
    est: num('est', .32),         // … quanto sono scalati i puntini nel prendere posto (prima quelli in basso)
    ed2: num('ed2', .36),         // … quanto ci mette ognuno ad andare al suo posto
    erp: num('erp', .27),         // … raggio della nuvola libera, in altezze del palco
    erx: num('erx', .85),         // … quanto è più fitta al centro
    ea1: num('ea1', .35),         // … un braccio solo, come un ricciolo di fumo
    ea2: num('ea2', .15),         // … e un secondo più debole
    ero: num('ero', 2.6),         // … quanto gira su sé stessa
    eam: num('eam', .5),          // … quanto la muovono le correnti (rispetto ai cambi)
    esw: num('esw', .35),         // … e quanto la torcono
    eal: num('eal', .6),          // … opacità dei puntini in volo
    esz: num('esz', .5),          // … e quanto crescono in volo (rispetto ai cambi)
    eoq: num('eoq', .09),         // … in quanto la foto dell'oggetto prende il posto dei suoi puntini
    eot: num('eot', .85),         // … in volo i puntini hanno il colore dell'oggetto (la sua tinta), non ancora quelli della foto
    egx: num('egx', 90),          // in quanti px i puntini in volo si diradano prima dei testi (schermi larghi)
    egy: num('egy', 70),          // … e sotto il titolo (telefono)
    edge: num('edge', 56),        // in quanti px i puntini svaniscono prima dei bordi (della finestra, della testata, del canvas)
    nt: num('nt', .6),            // in volo i grigi dell'oggetto (vetro, porcellana, ombre) prendono un filo di blu
    burst: num('burst', .31),     // ampiezza della nuvola nel cambio
    swirl: num('swirl', .50),     // rotazione della nuvola
    turb: num('turb', .58),       // quanto la nuvola segue le correnti (0 = solo verso l'esterno)
    mag0: num('mag0', .22),       // spostamento minimo di ogni puntino nella nuvola
    magp: num('magp', 2.6),       // pochi puntini vanno lontano
    scat: num('scat', .10),       // polvere fine
    fq: num('fq', 2.6),           // finezza delle correnti
    delr: num('delr', .36),       // ritardi a caso (grana che si stacca)
    dels: num('dels', .14),       // ritardo dal basso verso l'alto
    sv: num('sv', .7),            // differenza di misura fra i puntini
    // il puntatore sopra l'oggetto: lì intorno la foto lascia il posto ai suoi puntini (gli stessi valori dell'apertura, versione bianca)
    hv: num('hv', 1),             // acceso o spento
    hr: num('hr', .18),           // raggio della zona, in altezze del palco
    hc: num('hc', .35),           // … la parte al centro dove la foto sparisce del tutto
    hm: num('hm', 20),            // margine attorno alla sagoma entro cui il puntatore «tocca» l'oggetto, in px
    hin: num('hin', .30),         // secondi per sgranarsi
    hout: num('hout', .55),       // … e per ricomporsi
    hs: num('hs', .012),          // quanto si scostano i puntini (in altezze del palco)
    hf: num('hf', .0035),         // quanto ondeggiano
    ht: num('ht', .014),          // quanto è lungo il breve viaggio che ognuno fa prima di svanire e ricomparire
    hwk: num('hwk', .45),         // sul bianco ne restano accesi meno (0–1)
    hk: num('hk', .38),           // quanti restano accesi (gli altri si spengono: fra i puntini si vede il fondo)
    hz: num('hz', .3),            // quanto crescono
    hwd: num('hwd', .8),          // i puntini delle parti nere diventano nuvola scura (isolati sul bianco sembrerebbero pepe)
    hwt: num('hwt', .8),          // … quanto è scura (rispetto al colore medio della nuvola)
    hwl: num('hwl', .2),          // … e gli altri si avvicinano appena alla tinta dell'oggetto (qui gli oggetti hanno più colori)
    hd: num('hd', .028),          // quanto seguono il movimento del puntatore
    fd: num('fd', 0),             // in volo i colori chiari diventano più pieni (0 = come la filiera)
    px: num('px', 1),             // quanto la scena segue appena il puntatore (0 = ferma)
    // l'ingresso «si posa» (forma = 1; con 0 torna la nuvola della filiera, con i valori e… qui sopra): i puntini nascono già
    // dentro la forma della card, un po' alla volta, poco lontano dal loro posto; poi si posano e prendono i colori della foto
    forma: num('forma', 1),
    pn: num('pn', .36),           // … per quanto continuano a nascere puntini (in parti dell'ingresso): prima pochi, poi sempre di più
    pv: num('pv', .5),            // … quanto ci mette ognuno a posarsi, da quando nasce
    pst: num('pst', .06),         // … di quanto si posano prima quelli in basso
    pr: num('pr', .14),           // … quanto lontano dal suo posto nasce ognuno, in altezze della card
    pu: num('pu', 0),             // … e quanto a caso nella card (0 = vicino al suo posto, 1 = ovunque nella card)
    pam: num('pam', .1),          // … quanto lo muovono le correnti mentre si posa
    psz: num('psz', .35),         // … quanto crescono i puntini in volo
    pal: num('pal', .72),         // … opacità in volo
    pc: num('pc', .3),            // … da che punto del volo prendono i colori della foto (0–1)
    pq: num('pq', .24)            // … in quanto arriva la foto sotto i puntini che si posano (i vuoti fra loro si riempiono di foto, non di bianco)
  };

  const VS = `#version 300 es
precision highp float;
layout(location=0) in vec2 aHA;
layout(location=1) in vec4 aCA;
layout(location=2) in vec2 aHB;
layout(location=3) in vec4 aCB;
layout(location=4) in vec4 aR;
uniform vec2 uRes, uC, uSrcA, uPar;
uniform float uS, uT, uP, uIn, uPt, uPo, uDpr, uLive, uQA, uQB, uEf, uHt, uNt, uTri, uFd, uGr, uMo, uPc;
uniform float uBurst, uSwirl, uTurb, uMag0, uMagP, uScat, uDelR, uDelS, uSV, uFq;
uniform vec4 uEo, uEq, uEc, uGt, uHv, uHp, uHw, uBd, uCd, uPq, uPw;
uniform vec2 uEm, uEv, uHl;
uniform vec3 uEa, uTa, uTb, uTc;
uniform sampler2D uField;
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
  vec2 f1 = flow(b * uFq + vec2(3.1, 1.7), t);
  vec2 d1 = (f1 * uTurb + od * (1. - uTurb)) * m;
  vec2 f2 = flow((b + d1 * uBurst) * uFq + vec2(3.1, 1.7), t);
  return d1 * .55 + (f2 * uTurb + od * (1. - uTurb)) * m * .45;
}
float gate(vec2 px){
  return (uGt.x >= 0. ? smoothstep(uGt.x - uGt.z, uGt.x + uGt.z * .45, px.x) : 1.) * (uGt.y >= 0. ? smoothstep(uGt.y - uGt.w * .4, uGt.y + uGt.w, px.y) : 1.) * (uGr >= 0. ? 1. - smoothstep(uGr - uGt.z * .45, uGr + uGt.z, px.x) : 1.);
}
void main(){
  float rA = aR.x, rB = aR.y, rC = aR.z, rD = aR.w;
  // nel quarto numero del colore: 128–255 puntino dell'oggetto (opacità); 0 puntino di riserva (in questa scena non c'è:
  // si vede solo mentre vola verso una scena dove c'è, o da una dove c'era)
  float wa = aCA.a * 255., wb = aCB.a * 255.;
  float oA = step(127.5, wa), oB = step(127.5, wb);
  float dA = mix(wa / 127., (wa - 128.) / 127., oA), dB = mix(wb / 127., (wb - 128.) / 127., oB);

  // ── cambio d'immagine: ogni puntino parte con un suo ritardo, vola nella nuvola e atterra nel posto nuovo.
  //    La nuvola segue correnti morbide: i puntini vicini vanno dalla stessa parte e disegnano dei fili di polvere.
  float dl = rA * uDelR + clamp(.5 - aHA.y, 0., 1.) * uDelS;
  float tl = clamp(uP * (1. + uDelR + uDelS) - dl, 0., 1.);
  float e = tl * tl * tl * (tl * (tl * 6. - 15.) + 10.);
  // ── ingresso. I puntini (quelli dell'oggetto e quelli della nuvola) nascono da un punto: prima pochi, poi sempre di più.
  //    Si aprono in una nuvola libera, un disco morbido che gira piano e non somiglia ancora a niente; poi la nuvola prende forma:
  //    ognuno va al suo posto con il suo ritardo, e oggetto e nuvola si compongono insieme.
  float tb = uEo.x * sqrt(rA);
  float x1 = clamp((uIn - tb) / uEo.y, 0., 1.);
  float g1 = 1. - (1. - x1) * (1. - x1) * (1. - x1);
  float x2 = clamp((uIn - uEo.z - dl * uEq.x) / uEq.y, 0., 1.);
  float g2 = x2 * x2 * x2 * (x2 * (x2 * 6. - 15.) + 10.);
  // ── ingresso «si posa» (uMo = 1): niente punto e niente nuvola. I puntini nascono un po' alla volta (prima pochi, poi sempre
  //    di più) già dentro la forma della copertina, sparsi su tutta la card e poco lontano dal loro posto; ognuno, appena nato,
  //    comincia a posarsi (quelli in basso appena prima) e posandosi prende i colori della foto. g1 = 1: si parte da wp, qui sotto
  if (uMo > .5) {
    tb = uPq.x * sqrt(rA);
    x1 = clamp((uIn - tb) / uEo.y, 0., 1.);
    g1 = 1.;
    x2 = clamp((uIn - tb - clamp(.5 - aHA.y, 0., 1.) * uPq.z) / uPq.y, 0., 1.);
    g2 = x2 * x2 * x2 * (x2 * (x2 * 6. - 15.) + 10.);
  }
  float bin = max(0., sin(PI * (.5 * g1 + .5 * g2)));
  float bch = sin(PI * e);
  float burst = max(bch, bin);
  float en = step(bch + 1e-4, bin);                            // 1 = il puntino sta entrando (non è un cambio)
  float rE = fract(rA * 37.7 + rD * 113.1), rF = fract(rB * 53.3 + rC * 17.9);
  // (bracci morbidi e irregolari, come un piccolo vortice: girando si avvolgono; pochi granelli vanno più lontano)
  float ang = rE * 6.2832;
  ang += uEa.x * sin(ang - rF * 5.) + uEa.y * sin(2. * ang - rF * 4.5 + .6) + (uIn - tb) * uEq.w * (1.3 - rF);
  float rad = uEq.z * (pow(rF, uEa.z) + .8 * pow(rF, 7.)) * (1. + .35 * smoothstep(0., .6, uIn - tb));
  vec2 src = uSrcA;
  if (uTri > 0.) src.x += (clamp(floor(aHA.x / uTri + 1.5), 0., 2.) - 1.) * uTri;
  vec2 wp = src + vec2(cos(ang), sin(ang) * .86) * rad;
  if (uMo > .5) {
    // dove nasce: poco lontano dal suo posto (pr), o anche più a caso nella card (pu). Se esce da un lato della card rientra a
    // specchio: la forma resta quella della copertina e sui bordi i puntini non si addensano
    float kc = uTri > 0. ? clamp(floor(aHA.x / uTri + 1.5), 0., 2.) : 1.;
    vec2 cc = uCd.xy + vec2((kc - 1.) * uTri, 0.), lo = cc - uCd.zw, hi = cc + uCd.zw;
    float a2 = fract(rA * 71.3 + rC * 19.7) * 6.2832, r2 = uPq.w * sqrt(fract(rB * 41.9 + rD * 83.1));
    vec2 q = mix(aHA + vec2(cos(a2), sin(a2)) * r2, mix(lo, hi, vec2(fract(rC * 61.7 + rE * 7.3), fract(rD * 29.1 + rF * 53.9))), uPw.x);
    q = mix(q, 2. * lo - q, 1. - step(lo, q));
    q = mix(q, 2. * hi - q, step(hi, q));
    wp = q;
  }
  vec2 base = mix(mix(mix(src, wp, g1), aHA, g2), aHB, e);
  float se = smoothstep(.15, .85, e);
  float w = mix(dA, dB, se);
  float ob = mix(oA, oB, step(.5, e));
  // ── il puntatore sopra l'oggetto (uHv = dove, raggio, quanto): intorno a lui i puntini dell'oggetto prendono il posto della foto.
  //    hz = quanto, per questo puntino: pieno al centro della zona, zero al bordo; niente mentre si vola (ingresso e cambi)
  float hz = 0.;
  if (uHv.w > 0.) hz = uHv.w * (1. - smoothstep(uHv.z * uHw.w, uHv.z, length(uC + aHA * uS + uPar - uHv.xy))) * oA * (1. - smoothstep(0., .08, burst));
  float m = uMag0 + (1. - uMag0) * pow(rB, uMagP);
  vec2 f = flow(base * 2.3 + vec2(rB, rC) * 3., uT * .5 + rD * 6.);
  float pe = uMo * en;                                          // 1 = si sta posando: niente giro, poche correnti
  vec2 p = rot(burst * uSwirl * mix(1., uEm.y, en) * (1. - pe) * (.35 + .65 * m)) * base;
  p += cloud(base, m, uT * .22) * uBurst * mix(1., mix(uEm.x, uPw.y, uMo), en) * burst + (vec2(rC, rD) - .5) * uScat * burst * (1. - .8 * pe);
  p.y -= burst * .05 * rD * (1. - pe);
  // (sgranato dal puntatore: ognuno si scosta dal suo posto in una direzione a caso, pochi vanno più lontano; poi ondeggia
  //  con i vicini e per conto suo, e segue appena il movimento del puntatore. Nessuna spinta dal centro: non si apre un vuoto)
  float hfd = 1.;
  if (hz > 0.) {
    float ha = rE * 6.2832, hph = fract(uT * (.2 + .24 * rB) + rD * 7.);
    vec2 hdr = vec2(cos(ha), sin(ha));
    p += (hdr * uHp.x * (.3 + 1.9 * m * m) + (flow(aHA * 5. + 2.3, uT * .45) + f * .7) * uHp.y + uHw.xy * (.25 + .75 * rC)) * hz;
    // (e restano vivi come la nuvola a riposo: ognuno fa un breve viaggio, svanisce e ricompare)
    p += (hdr + vec2(.1, -.3)) * (hph - .5) * uHt * (.5 + 1.5 * rC) * hz;
    hfd = mix(1., pow(sin(PI * hph), .55), hz * min(1., uHt * 400.));
  }

  // la profondità: spostando il mouse i puntini vicini e lontani scorrono in modo diverso
  float z = mix(.25 + 1.5 * rD, 1., ob);
  vec2 px = uC + p * uS + uPar * z;

  // ── il mouse sposta i puntini (campo di spostamenti calcolato a parte); l'oggetto resta fermo
  vec2 d = textureLod(uField, px / uRes, 0.).xy * uDpr;
  float g = (.28 + 1.5 * rC * rC) * (1. - ob * (1. - smoothstep(0., .1, burst)));
  vec2 dd = rot((rB - .5) * 1.1) * d * g;
  px += dd;
  float mf = clamp(length(dd) / (uS * .045), 0., 1.);

  // ── aspetto
  float fly = burst;
  float dep = (rD - .5) * 2. * fly;
  float big = step(.955, rA);                                   // pochi granelli grandi e fuori fuoco
  float sC = uPt * (1. - uSV * .5 + uSV * rC * rC * 1.6) * mix(.7, 1., w) * (1. + big * 1.9);
  float size = mix(sC, uPo, ob);
  size *= 1. + hz * (uHp.w * (.1 + 1.5 * rC * rC) + big * 1.5);
  size += uPt * fly * (rC * 1.3 + abs(dep) * 2.6) * mix(1., mix(uEv.y, uPw.z, uMo), en);
  float aCl = smoothstep(0., .05, w) * mix(.62, .96, w) * (1. - big * .5);
  float aA = mix(aCl, (1. - pow(1. - dA, .6)) * max(1. - uQA, hz), oA), aB = mix(aCl, (1. - pow(1. - dB, .6)) * (1. - uQB), oB);
  float a = mix(aA, aB, se);
  // (sgranato dal puntatore: una parte dei puntini si spegne, così fra gli altri si vede il fondo)
  a *= (1. - smoothstep(.1, .6, hz) * smoothstep(uHp.z - .05, uHp.z + .05, fract(rC * 91.7 + rA * 29.3))) * hfd;
  // nei cambi i puntini in volo sono pieni; all'ingresso la nuvola è più leggera, e i puntini di riserva restano nascosti.
  // I puntini delle parti chiare dell'oggetto (ombre, riflessi, porcellana bianca) restano leggeri anche in volo:
  // sul bianco sarebbero dei tondini bianchi sopra gli altri
  float wo = mix(1., smoothstep(0., .55, w), ob);
  a = mix(a, mix(.92 * wo, min(.96, mix(uEv.x, uPw.w, uMo) * (.45 + 1.1 * rC)) * mix(step(.004, w), wo, ob), en), smoothstep(.12, .5, burst));
  a *= 1. - .68 * abs(dep) * smoothstep(.2, 1., fly);
  a *= smoothstep(0., .12, x1);
  a *= 1. - .42 * mf;
  size *= 1. + .3 * mf * rC;
  vec3 col = mix(aCA.rgb, aCB.rgb, smoothstep(.0, .16, e - (.30 + .30 * rC)));
  // all'ingresso i puntini in volo hanno la tinta dell'oggetto: prendono i colori della foto atterrando
  float tf = (1. - smoothstep(mix(.883, uPc, uMo), .99, g2)) * uEc.a * oA;
  vec3 tnt = uEc.rgb;
  if (uTri > 0.) { float kk = clamp(floor(aHA.x / uTri + 1.5), 0., 2.); tnt = kk < .5 ? uTa : (kk < 1.5 ? uTb : uTc); }
  col = mix(col, tnt * (.70 + .66 * rB) + step(.9, rC) * .16, tf);
  // in volo i grigi dell'oggetto (vetro, porcellana, ombre) prendono un filo di blu: sul bianco una nuvola grigia sembra fumo
  float nmx = max(col.r, max(col.g, col.b)), nmn = min(col.r, min(col.g, col.b));
  col = mix(col, mix(vec3(.125, .196, .384), vec3(.74, .84, .98), smoothstep(.15, .9, nmx)), (1. - smoothstep(.05, .2, nmx - nmn)) * ob * smoothstep(.1, .45, burst) * uNt);
  float flm = dot(col, vec3(.3, .59, .11));
  col = mix(col, col * col, smoothstep(.1, .45, burst) * uFd * smoothstep(.45, .8, flm));
  // (sgranato dal puntatore: isolati sul bianco i neri sembrerebbero pepe e i chiari si perderebbero: i primi diventano
  //  nuvola scura, gli altri si avvicinano al suo colore)
  if (hz > 0.) {
    float hlm = max(col.r, max(col.g, col.b)), hdn = 1. - smoothstep(.10, .46, hlm);
    col = mix(col, tnt * mix(uHw.z, 1.05, smoothstep(.1, .8, hlm)) * (.85 + .3 * rB), hz * mix(uHl.y, uHl.x, hdn));
  }
  // qualche granello prende la luce
  float tw = pow(max(0., sin(uT * (1.1 + 1.7 * rB) + rD * 40.)), 18.) * step(.7, rC) * hz * uLive;
  col = mix(col, col * .55, tw * .55);
  size *= 1. + tw * .5;
  // sul bianco i colori chiari si perdono: li si rende un poco più pieni
  col = mix(col, col * col * (3. - 2. * col) * .92, .6 * (1. - ob * (1. - hz)));

  // i puntini in volo (ingresso e cambi) non passano sopra i testi: si diradano prima
  a *= mix(1., gate(px), max(1. - smoothstep(.8, 1., g2), smoothstep(.02, .25, bch)));

  // nessun puntino arriva ai bordi (finestra, testata, canvas): svanisce prima
  a *= smoothstep(0., uEf, min(min(px.x - uBd.x, uBd.z - px.x), min(px.y - uBd.y, uBd.w - px.y)));

  float soft = 1.25 + (abs(dep) * .22 + big * .3) * size;
  if (size < 1.7) { a *= size * size / 2.89; size = 1.7; }
  vC = vec4(col, a);
  vK = (size + 1.) / soft;
  gl_PointSize = size + 1.;
  vec2 c = px / uRes * 2. - 1.;
  // i puntini che in questo momento non si vedono (quelli dell'oggetto a riposo, quelli di riserva) non si disegnano affatto
  gl_Position = vC.a > 0. ? vec4(c.x, -c.y, 0., 1.) : vec4(2., 2., 0., 1.);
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

  // la foto dell'oggetto, disegnata fra i puntini dietro e quelli davanti
  const QV = `#version 300 es
precision highp float;
layout(location=0) in vec2 aP;
uniform vec2 uRes, uC, uPar;
uniform vec4 uRect;
uniform float uS;
out vec2 vUv;
out vec2 vPx;
void main(){
  vUv = aP;
  vec2 p = mix(uRect.xy, uRect.zw, aP);
  vPx = uC + p * uS + uPar;
  vec2 c = vPx / uRes * 2. - 1.;
  gl_Position = vec4(c.x, -c.y, 0., 1.);
}`;
  const QF = `#version 300 es
precision mediump float;
uniform sampler2D uTex;
uniform float uQ, uHc;
uniform vec4 uHv;
in vec2 vUv;
in vec2 vPx;
out vec4 o;
void main(){
  // il puntatore sopra l'oggetto: lì intorno la foto lascia il posto ai suoi puntini
  float hz = uHv.w > 0. ? uHv.w * (1. - smoothstep(uHv.z * uHc, uHv.z, length(vPx - uHv.xy))) : 0.;
  o = texture(uTex, vUv, -.4) * (uQ * (1. - hz));
}`;

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const tick = () => new Promise((r) => setTimeout(r, 0));
  class Puntini {
    constructor(root) {
      this.root = root;
      this.scope = root.closest(CFG.scope) || root;
      this.stage = this.scope.querySelector(CFG.stage) || root;
      this.site = root.closest(CFG.site);
      this.cv = root.querySelector(CFG.cv);
      this.off = false; this.seen = false; this.stillFn = null; this.hideFn = null;
      this.cur = 0; this.next = 0; this.pend = -1;
      this.p = 0; this.inn = 0; this.t = 0;
      this.t0 = 0; this.i0 = 0;
      this.entered = false;
      this.rm = false;
      this.hv = { x: 0, y: 0, a: 0, vx: 0, vy: 0 };
      this.ms = { x: -9999, y: -9999, px: -9999, py: -9999, vx: 0, vy: 0, on: false, inside: false, ui: false, last: 0, imp: 0 };
      this.par = { x: 0, y: 0 };
      this.fld = null;
      this.dbg = { t: null, p: null, inn: null, hv: null };
      this.raf = 0;
      this.ready = false; this.flat = false; this.busy = false; this.again = false;
    }

    // ── immagini: per ogni scena la foto dell'oggetto (fondo trasparente, ombre comprese). Sui palchi piccoli (telefono) si prende
    //    quella a metà misura.
    async load() {
      const st = this.stage.getBoundingClientRect();
      const small = st.height * clamp(window.devicePixelRatio || 1, 1, 2) <= 860;
      const img = async (src) => { const im = new Image(); im.decoding = 'async'; im.src = src; await im.decode(); return im; };
      // le immagini si chiedono tutte insieme
      const all = PT_SCENES.map((it) => img(small && it.obj.srcS ? it.obj.srcS : it.obj.src));
      all.forEach((p) => p.catch(() => {}));
      const sc = [];
      for (let n = 0; n < PT_SCENES.length; n++) {
        const it = PT_SCENES[n];
        const s = { id: it.id, r: it.obj.r, o: it.o, a: it.a, s: it.s || 1, tint: it.tint, tri: it.tri || 0, tints: it.tints || null, nohv: it.nohv || null };
        // la foto intera va alla scheda grafica; da una copia ridotta si prendono i puntini e la sagoma (per il mouse)
        const oim = await all[n];
        s.oim = oim;
        const ow = Math.min(oim.naturalWidth, it.sample || CFG.sample), oh = Math.round(oim.naturalHeight * ow / oim.naturalWidth);
        const c = document.createElement('canvas'); c.width = ow; c.height = oh;
        const x = c.getContext('2d', { willReadFrequently: true });
        x.imageSmoothingQuality = 'high';
        x.drawImage(oim, 0, 0, ow, oh);
        s.opx = { w: ow, h: oh, d: x.getImageData(0, 0, ow, oh).data };
        let cov = 0;
        for (let i = 3, e = ow * oh * 4; i < e; i += 4) { const a = s.opx.d[i] / 255; if (a >= .12) cov += Math.min(1, a * 1.6); }
        s.covO = cov / (ow * oh);                                 // quanta parte del riquadro è oggetto (per stimare i puntini)
        sc.push(s);
        await tick();
      }
      this.sc = sc;
    }

    // ── WebGL
    glInit() {
      let gl = null;
      try { gl = this.cv.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' }); } catch (e) {}
      if (!gl) return false;
      const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader'); return s; };
      const prog = (vs, fs) => {
        const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(p);
        if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p) || 'link');
        const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
        for (let i = 0; i < n; i++) { const inf = gl.getActiveUniform(p, i); u[inf.name] = gl.getUniformLocation(p, inf.name); }
        return { p: p, u: u };
      };
      try { this.P = prog(VS, FS); this.Qp = prog(QV, QF); } catch (e) { if (window.console) console.warn('Puntini delle pubblicazioni: ' + e.message); return false; }
      gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0);
      this.gl = gl;
      this.bufR = gl.createBuffer();
      this.bufQ = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.bufQ); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
      this.bufs = [];
      this.ftex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, this.ftex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      // le foto degli oggetti
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      this.sc.forEach((s) => {
        s.tex = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, s.tex);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, s.oim);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      });
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      if (!this._ev) {
        this._ev = true;
        this.cv.addEventListener('webglcontextlost', (ev) => { ev.preventDefault(); this.lost = true; });
        this.cv.addEventListener('webglcontextrestored', () => { this.lost = false; if (this.glInit()) { this.build(); this.draw(); } });
      }
      return true;
    }

    // ── misure: il canvas è un riquadro attorno al palco (lo mette il CSS). L'unità è l'altezza del palco (fh), l'origine il suo centro.
    layout() {
      const hb = this.root.getBoundingClientRect(), st = this.stage.getBoundingClientRect();
      const W = Math.max(2, hb.width), H = Math.max(2, hb.height);
      const tall = (this.site ? this.site.getBoundingClientRect().width : window.innerWidth) <= 860;
      const cx = st.left - hb.left + st.width / 2, cy = st.top - hb.top + st.height / 2, fh = Math.max(160, st.height);
      // dove la nuvola deve fermarsi: sugli schermi larghi alla fine dei testi a sinistra del palco (del titolo conta fin dove
      // arrivano le righe scritte, non il suo riquadro), sul telefono sotto il titolo
      let gx = -1;
      if (!tall) {
        const lim = st.left + st.width * .5, add = (r) => { if (r.width > 0 && r.right < lim) gx = Math.max(gx, r.right - hb.left); };
        // (dei riquadri conta il posto nella pagina, non com'è in questo momento: all'arrivo della sezione entrano rimpiccioliti)
        const ox = (el) => { let x = 0; for (let e = el; e; e = e.offsetParent) x += e.offsetLeft; return x; };
        const x0 = ox(this.root) - hb.left;
        this.scope.querySelectorAll(CFG.gateB).forEach((el) => { if (el.offsetWidth > 0) { const l = ox(el) - x0; add({ width: el.offsetWidth, right: l + el.offsetWidth }); } });
        this.scope.querySelectorAll(CFG.gateT).forEach((el) => { const rg = document.createRange(); rg.selectNodeContents(el); const l = rg.getClientRects(); for (let i = 0; i < l.length; i++) add(l[i]); });
      }
      let gr = -1;
      if (!tall && CFG.gateR) { const lim2 = st.left + st.width * .5; this.scope.querySelectorAll(CFG.gateR).forEach((el) => { const r = el.getBoundingClientRect(); if (r.width > 0 && r.left > lim2) gr = gr < 0 ? r.left - hb.left : Math.min(gr, r.left - hb.left); }); }
      let gy = -1;
      if (!tall && CFG.gateY) { const oy = (el) => { let y = 0; for (let e = el; e; e = e.offsetParent) y += e.offsetTop; return y; }; const y0r = oy(this.root); this.scope.querySelectorAll(CFG.gateY).forEach((el) => { if (el.offsetHeight > 0) gy = Math.max(gy, oy(el) + el.offsetHeight - y0r); }); }
      this.gate = tall ? { x: -1, y: st.top - hb.top - 8, r: -1 } : { x: gx, y: gy, r: gr };
      // i bordi oltre i quali non si vede niente: ai lati quelli della sezione (la finestra); sopra e sotto, se la sezione resta ferma
      // nella finestra durante lo scorrimento, quelli della sua parte ferma (sotto la testata), altrimenti quelli della sezione
      const sb = ((CFG.bounds && this.scope.closest(CFG.bounds)) || this.scope).getBoundingClientRect(), pin = CFG.pin ? this.scope.querySelector(CFG.pin) : null;
      let y0 = sb.top, y1 = sb.bottom;
      if (pin && getComputedStyle(pin).position === 'sticky') { const pr = pin.getBoundingClientRect(); y0 = pr.top + (parseFloat(getComputedStyle(pin).paddingTop) || 0) - 14; y1 = pr.bottom; }
      this.bd = { x0: Math.max(0, sb.left - hb.left), y0: Math.max(0, y0 - hb.top), x1: Math.min(W, sb.right - hb.left), y1: Math.min(H, y1 - hb.top) };
      const dpr = clamp(window.devicePixelRatio || 1, 1, 2);
      let sc = dpr;
      const maxPx = 5.2e6;
      if (W * H * sc * sc > maxPx) sc = Math.sqrt(maxPx / (W * H));
      this.L = { W: W, H: H, cx: cx, cy: cy, fh: fh, dpr: sc, tall: tall };
      const cw = Math.max(2, Math.round(W * sc)), ch = Math.max(2, Math.round(H * sc));
      if (this.cv.width !== cw || this.cv.height !== ch) { this.cv.width = cw; this.cv.height = ch; }
      return this.L;
    }

    // ── i puntini dell'oggetto: fitti, coprono la foto (si vedono all'ingresso, nei cambi, quando l'oggetto si sgrana, e sotto il mouse).
    //    Sul bianco ognuno ha il colore che si vede (la foto sopra il bianco), non quello «sotto» l'ombra: così ombre e riflessi
    //    restano chiari anche quando volano, e a volare sono soprattutto i colori dell'oggetto.
    sampleObj(s, pitch, rnd) {
      const O = s.opx, W = O.w, H = O.h, d = O.d, r = s.r, k = s.s;
      const rw = r[2] - r[0], rh = r[3] - r[1];
      const dx = pitch / k, dy = pitch * .8660254 / k;
      const rows = Math.ceil(rh / dy) + 1, cols = Math.ceil(rw / dx) + 1;
      const pos = [], col = [];
      for (let j = 0; j < rows; j++) {
        const off = (j & 1) ? .5 : 0;
        for (let i = 0; i < cols; i++) {
          const x = (i + off + (rnd() - .5) * .5) * dx, y = (j + .5 + (rnd() - .5) * .5) * dy;
          const r1 = rnd();
          if (x < 0 || x >= rw || y < 0 || y >= rh) continue;
          const px = clamp((x / rw * W) | 0, 0, W - 1), py = clamp((y / rh * H) | 0, 0, H - 1), q = (py * W + px) * 4;
          const a = d[q + 3] / 255;
          if (a < .12 || r1 > a * 1.6) continue;
          pos.push((r[0] + x - s.a[0]) * k, (r[1] + y - s.a[1]) * k);
          const wh = 255 * (1 - a);
          col.push(d[q] * a + wh, d[q + 1] * a + wh, d[q + 2] * a + wh, 128 + Math.round(clamp(a * 1.15, 0, 1) * 127));
        }
      }
      return { n: pos.length >> 1, pos: pos, col: col };
    }

    // ── costruisce i puntini di tutte le scene, ordinati per zona: così nel cambio ogni puntino resta più o meno dove si trovava.
    //    È fatto a passi (uno per scena): al caricamento si lascia respirare la pagina fra un passo e l'altro.
    *steps() {
      const L = this.L, gl = this.gl;
      const tk = L.tall ? .9 : 1;
      let pitch = PAR.pitch * tk / L.fh, opitch = PAR.opitch * tk / L.fh;
      // quanti puntini verrebbero con questo passo: se sono troppi, il passo si allarga
      let mx = 1;
      this.sc.forEach((s) => { mx = Math.max(mx, s.covO * (s.r[2] - s.r[0]) * (s.r[3] - s.r[1]) / (opitch * opitch) * s.s * s.s / .8660254); });
      if (mx > PAR.maxN) { const f = Math.sqrt(mx / PAR.maxN) * 1.02; pitch *= f; opitch *= f; }
      let seed = 1234567;
      const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
      const sets = [];
      for (let n = 0; n < this.sc.length; n++) { sets.push(this.sampleObj(this.sc[n], opitch, rnd)); yield 0; }
      const N = Math.max.apply(null, sets.map((s) => s.n));
      const BIT = 2097152;                                         // 2^21: l'indice del puntino sta nei bit bassi della chiave
      const order = (src, K) => {
        // riempie fino a K con puntini di riserva (nascosti: compaiono solo in volo), poi ordina a strisce: dall'alto in basso, e in
        // ogni striscia da sinistra a destra. (Si ordinano numeri soli, posizione e indice insieme: molto più svelto che con un confronto.)
        const n = src.n;
        const px = new Float32Array(K), py = new Float32Array(K), cc = new Uint8Array(K * 4);
        for (let i = 0; i < n; i++) { px[i] = src.pos[i * 2]; py[i] = src.pos[i * 2 + 1]; }
        cc.set(src.col);
        for (let i = n; i < K; i++) { const j = n ? (rnd() * n) | 0 : 0; px[i] = (n ? px[j] : 0) + (rnd() - .5) * pitch * 3; py[i] = (n ? py[j] : 0) + (rnd() - .5) * pitch * 3; for (let q = 0; q < 3; q++) cc[i * 4 + q] = cc[j * 4 + q]; cc[i * 4 + 3] = 0; }
        let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
        for (let i = 0; i < K; i++) { if (px[i] < x0) x0 = px[i]; if (px[i] > x1) x1 = px[i]; if (py[i] < y0) y0 = py[i]; if (py[i] > y1) y1 = py[i]; }
        const kx = 1048575 / Math.max(1e-6, x1 - x0), ky = 1048575 / Math.max(1e-6, y1 - y0);
        const S = Math.max(4, Math.round(Math.sqrt(K) * .9)), LEN = Math.ceil(K / S);
        const key = new Float64Array(K), idx = new Uint32Array(K);
        for (let i = 0; i < K; i++) key[i] = Math.floor((py[i] - y0) * ky) * BIT + i;
        key.sort();
        const part = new Float64Array(LEN);
        for (let k = 0; k < S; k++) {
          const a = k * LEN, m = Math.min(K, a + LEN) - a;
          if (m <= 0) break;
          const pt = m === LEN ? part : part.subarray(0, m);
          for (let i = 0; i < m; i++) { const j = key[a + i] % BIT; pt[i] = Math.floor((px[j] - x0) * kx) * BIT + j; }
          pt.sort();
          for (let i = 0; i < m; i++) idx[a + i] = pt[i] % BIT;
        }
        return { px: px, py: py, cc: cc, idx: idx };
      };
      const data = [];
      for (let n = 0; n < sets.length; n++) {
        const o = order(sets[n], N);
        const pos = new Float32Array(N * 2), col = new Uint8Array(N * 4);
        for (let i = 0; i < N; i++) { const j = o.idx[i]; pos[i * 2] = o.px[j]; pos[i * 2 + 1] = o.py[j]; col[i * 4] = o.cc[j * 4]; col[i * 4 + 1] = o.cc[j * 4 + 1]; col[i * 4 + 2] = o.cc[j * 4 + 2]; col[i * 4 + 3] = o.cc[j * 4 + 3]; }
        data.push({ pos: pos, col: col });
        yield 1;
      }
      // quattro numeri a caso per puntino, uguali per tutte le scene
      const R = new Float32Array(N * 4);
      let s2 = 987654321; const r2 = () => { s2 = (s2 * 1664525 + 1013904223) >>> 0; return s2 / 4294967296; };
      for (let i = 0; i < N * 4; i++) R[i] = r2();
      // tutto insieme, alla fine: fino a qui si è continuato a disegnare con i puntini di prima
      this.N = N; this.pitch = pitch; this.opitch = opitch;
      this.counts = sets.map((s) => s.n);
      this.data = data;
      if (gl) {
        gl.bindBuffer(gl.ARRAY_BUFFER, this.bufR); gl.bufferData(gl.ARRAY_BUFFER, R, gl.STATIC_DRAW);
        data.forEach((d, i) => {
          const b = this.bufs[i] || (this.bufs[i] = { pos: gl.createBuffer(), col: gl.createBuffer() });
          gl.bindBuffer(gl.ARRAY_BUFFER, b.pos); gl.bufferData(gl.ARRAY_BUFFER, d.pos, gl.STATIC_DRAW);
          gl.bindBuffer(gl.ARRAY_BUFFER, b.col); gl.bufferData(gl.ARRAY_BUFFER, d.col, gl.STATIC_DRAW);
        });
      }
      this.fieldInit();
    }
    build() { const it = this.steps(); while (!it.next().done) { /* tutto di seguito */ } }
    async buildSoft() { this.busy = true; try { const it = this.steps(); while (!it.next().done) await tick(); } finally { this.busy = false; } }

    // ── campo degli spostamenti del mouse: una griglia di molle che il puntatore spinge e trascina
    fieldInit() {
      const L = this.L;
      const cell = clamp(L.W / 96, 9, 20);
      const gw = Math.ceil(L.W / cell) + 1, gh = Math.ceil(L.H / cell) + 1;
      this.fld = { gw: gw, gh: gh, cell: cell, d: new Float32Array(gw * gh * 2), v: new Float32Array(gw * gh * 2), live: false, dirty: true };
      const gl = this.gl;
      if (gl) { gl.bindTexture(gl.TEXTURE_2D, this.ftex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RG16F, gw, gh, 0, gl.RG, gl.FLOAT, this.fld.d); }
    }
    fieldStep(dt) {
      const F = this.fld, m = this.ms, L = this.L;
      if (!F) return;
      const gw = F.gw, gh = F.gh, cell = F.cell, d = F.d, v = F.v;
      const sp = Math.hypot(m.vx, m.vy), sN = clamp(sp / 900, 0, 1);
      // la spinta dura finché il puntatore si muove: da fermo i puntini tornano al loro posto
      const since = performance.now() - m.last, actv = 1 - clamp((since - 180) / 620, 0, 1);
      const R0 = clamp(L.fh * .125, 56, 150), R = R0 * (.85 + .45 * sN);
      let act = false;
      if (m.on && this.entered && !this.rm && actv > 0) {
        const i0 = Math.max(0, Math.floor((m.x - R) / cell)), i1 = Math.min(gw - 1, Math.ceil((m.x + R) / cell));
        const j0 = Math.max(0, Math.floor((m.y - R) / cell)), j1 = Math.min(gh - 1, Math.ceil((m.y + R) / cell));
        const push = (560 + 2200 * sN) * actv, drag = 5.0 * actv;
        for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
          const rx = i * cell - m.x, ry = j * cell - m.y, dist = Math.hypot(rx, ry);
          if (dist >= R) continue;
          let w = 1 - (dist / R) * (dist / R); w *= w;
          const o = (j * gw + i) * 2, inv = 1 / (dist + 10);
          v[o] += (rx * inv * push + m.vx * drag) * w * dt;
          v[o + 1] += (ry * inv * push + m.vy * drag) * w * dt;
        }
        act = true;
      }
      if (m.imp) {
        // tocco o clic: un soffio che allarga i puntini intorno
        const R2 = R0 * 1.9, I = m.imp; m.imp = 0;
        for (let j = 0; j < gh; j++) for (let i = 0; i < gw; i++) {
          const rx = i * cell - m.x, ry = j * cell - m.y, dist = Math.hypot(rx, ry);
          if (dist >= R2) continue;
          let w = 1 - (dist / R2) * (dist / R2); w *= w;
          const o = (j * gw + i) * 2, inv = 1 / (dist + 6);
          v[o] += rx * inv * I * w; v[o + 1] += ry * inv * I * w;
        }
        act = true;
      }
      if (!act && !F.live) return;
      const k = 42, c = Math.exp(-5.0 * dt), mxd = L.fh * .15;
      let en = 0;
      for (let o = 0, n = gw * gh * 2; o < n; o += 2) {
        let vx = v[o], vy = v[o + 1], dx = d[o], dy = d[o + 1];
        if (vx === 0 && vy === 0 && dx === 0 && dy === 0) continue;
        vx = (vx - k * dx * dt) * c; vy = (vy - k * dy * dt) * c;
        dx += vx * dt; dy += vy * dt;
        const l = Math.hypot(dx, dy);
        if (l > mxd) { dx *= mxd / l; dy *= mxd / l; }
        const s = Math.abs(dx) + Math.abs(dy) + (Math.abs(vx) + Math.abs(vy)) * .05;
        if (s < .02) { dx = dy = vx = vy = 0; } else en += s;
        v[o] = vx; v[o + 1] = vy; d[o] = dx; d[o + 1] = dy;
      }
      F.live = en > 0;
      F.dirty = true;
    }

    // ── il puntatore è sopra l'oggetto in scena? Si guarda la sagoma della foto (la copia ridotta da cui nascono i suoi puntini),
    //    allargata di un margine
    over(x, y) {
      const L = this.L, s = this.sc[this.cur], O = s.opx;
      const x0 = L.cx + (s.r[0] - s.a[0]) * s.s * L.fh, y0 = L.cy + (s.r[1] - s.a[1]) * s.s * L.fh;
      const w = (s.r[2] - s.r[0]) * s.s * L.fh, h = (s.r[3] - s.r[1]) * s.s * L.fh, mg = PAR.hm;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
        const u = (x + i * mg - x0) / w, v = (y + j * mg - y0) / h;
        if (u < 0 || u >= 1 || v < 0 || v >= 1) continue;
        if (s.nohv && s.nohv.some((q) => u >= q[0] && u <= q[1])) continue;
        if (O.d[(((v * O.h) | 0) * O.w + ((u * O.w) | 0)) * 4 + 3] > 64) return true;
      }
      return false;
    }

    // ── tempo e stati
    start() {
      this.rm = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) || !!(this.stillFn && this.stillFn());
      if (this.rm || Q.has('pb-still')) { this.inn = 1; this.entered = true; this.root.setAttribute('data-in', 'done'); }
      this.ready = true;
      this.draw();
      this.run(true);
      this.enter();
    }
    // l'ingresso parte quando il palco è entrato nella finestra (lo dice la pagina: seen)
    enter() {
      if (!this.ready || this.entered || this.i0 || this.rm || !this.seen) return;
      this.i0 = performance.now() + 80;
      this.root.setAttribute('data-in', 'go');
    }
    run(on) {
      if (on && !this.raf) { this.last = 0; this.raf = requestAnimationFrame((t) => this.frame(t)); }
      else if (!on && this.raf) { cancelAnimationFrame(this.raf); this.raf = 0; }
    }
    // la pagina chiede un passaggio. Prima dell'ingresso si cambia scena e basta; durante l'ingresso o un cambio la richiesta
    // aspetta (vale l'ultima); fermi o fuori vista si cambia di colpo.
    go(j) {
      const n = PT_SCENES.length;
      j = clamp(j | 0, 0, n - 1);
      if (this.flat) { this.cur = this.next = j; this.draw2d(); return; }
      if (!this.data || (!this.entered && !this.i0)) { this.cur = this.next = j; this.pend = -1; return; }
      if (this.i0 || this.t0) { this.pend = j; return; }
      if (j === this.cur) return;
      this.next = j;
      if (this.rm || !this.gl || this.hidden()) { this.cur = j; this.p = 0; if (this.gl) this.draw(); else this.draw2d(); return; }
      this.t0 = 1; this.p = 0; this.hv.a = 0;
    }
    hidden() { return this.off || !!(this.hideFn && this.hideFn()); }
    // chiude di colpo quello che è in corso (pagina ferma, sezione fuori vista)
    finish() {
      if (this.t0 || this.pend >= 0) { this.cur = this.pend >= 0 ? this.pend : this.next; this.next = this.cur; this.pend = -1; this.t0 = 0; this.p = 0; this.dirty = true; }
    }

    frame(now) {
      this.raf = requestAnimationFrame((t) => this.frame(t));
      if (!this.ready || this.lost || this.busy) return;
      // fuori dallo schermo o coperta da un'altra sezione: niente disegno; un cambio a metà si chiude lì
      if (this.hidden()) { this.finish(); this.last = 0; this.hv.a = 0; this.dirty = true; return; }
      const dt = this.last ? Math.min(.05, (now - this.last) / 1000) : .016;
      this.last = now;
      this.t += dt;
      if (this.i0) {
        const x = (now - this.i0) / PAR.enter;
        if (x >= 1) {
          this.inn = 1; this.i0 = 0; this.entered = true; this.dirty = true; this.root.setAttribute('data-in', 'done');
          if (this.pend >= 0 && this.pend !== this.cur) { const j = this.pend; this.pend = -1; this.go(j); } else this.pend = -1;
        } else this.inn = Math.max(0, x);
      }
      if (this.t0) {
        // se la pagina ha già chiesto un altro passaggio, questo cambio si sbriga
        this.p += dt * 1000 / PAR.change * (this.pend >= 0 && this.pend !== this.next ? PAR.rush : 1);
        if (this.p >= 1) {
          this.cur = this.next; this.p = 0; this.t0 = 0; this.dirty = true;
          if (this.pend >= 0 && this.pend !== this.cur) { const j = this.pend; this.pend = -1; this.go(j); } else this.pend = -1;
        }
      }
      const m = this.ms, L = this.L;
      if (m.on) {
        if (m.px < -9000) { m.px = m.x; m.py = m.y; }
        const ivx = (m.x - m.px) / dt, ivy = (m.y - m.py) / dt;
        m.vx += (ivx - m.vx) * .35; m.vy += (ivy - m.vy) * .35;
        m.px = m.x; m.py = m.y;
        if (now - m.last > 1500) m.on = false;
      } else { m.vx = m.vy = 0; m.px = -9999; }
      // profondità: la scena segue appena il puntatore (rispetto al centro del palco)
      const act = m.x > -9000 && this.entered && m.inside;
      const tx = act ? clamp((m.x - L.cx) / (L.fh * .8), -1, 1) : 0, ty = act ? clamp((m.y - L.cy) / (L.fh * .6), -1, 1) : 0;
      const px0 = this.par.x, py0 = this.par.y;
      this.par.x += (-tx * L.fh * .009 * PAR.px - this.par.x) * Math.min(1, dt * 3.2);
      this.par.y += (-ty * L.fh * .006 * PAR.px - this.par.y) * Math.min(1, dt * 3.2);
      // il puntatore sopra l'oggetto: la zona sgranata lo segue con un filo di ritardo; si apre quando lo tocca e si richiude,
      // lì dov'era, quando se ne va (o quando parte un cambio: lì l'oggetto si sgrana tutto per conto suo)
      const HV = this.hv, over = PAR.hv > 0 && act && !m.ui && !this.t0 && this.over(m.x, m.y);
      if (over && HV.a <= 0) { HV.x = m.x; HV.y = m.y; HV.vx = HV.vy = 0; }
      else if (over) { HV.x += (m.x - HV.x) * Math.min(1, dt * 14); HV.y += (m.y - HV.y) * Math.min(1, dt * 14); }
      const hv0 = HV.a;
      HV.a = clamp(HV.a + (over ? dt / PAR.hin : -dt / PAR.hout), 0, 1);
      HV.vx += ((m.on ? m.vx : 0) - HV.vx) * Math.min(1, dt * 5); HV.vy += ((m.on ? m.vy : 0) - HV.vy) * Math.min(1, dt * 5);
      // il mouse sposta solo i puntini in volo
      const fly = !!(this.i0 || this.t0), fl = !!(this.fld && this.fld.live);
      if (fly || fl) this.fieldStep(dt); else m.imp = 0;
      // fermo, l'oggetto è solo la sua foto: si ridisegna soltanto quando qualcosa cambia (un volo, il mouse sopra l'oggetto,
      // la scena che segue appena il puntatore)
      // (hv0: l'ultimo fotogramma della zona sgranata che si richiude va disegnato, con la foto di nuovo intera)
      // (dbg: i fotogrammi forzati dalle prove si disegnano sempre)
      const D = this.dbg, forced = D.p !== null || D.inn !== null || D.hv !== null || D.t !== null;
      if (!(fly || fl || forced || this.dirty || HV.a > 0 || hv0 > 0 || Math.abs(this.par.x - px0) + Math.abs(this.par.y - py0) > .004)) return;
      this.dirty = false;
      this.draw();
    }

    draw() {
      const gl = this.gl, L = this.L;
      if (!gl || !this.data) return;
      const D = this.dbg;
      const W = this.cv.width, H = this.cv.height, dpr = L.dpr;
      const t = D.t != null ? D.t : this.t, p = D.p != null ? D.p : this.p, inn = D.inn != null ? D.inn : this.inn;
      const live = this.rm ? 0 : 1;
      const A = this.cur, B = (this.t0 || D.p != null) ? this.next : this.cur;
      const sA = this.sc[A], sB = this.sc[B];
      const cx = L.cx, cy = L.cy;
      const parx = this.par.x * dpr * live, pary = this.par.y * dpr * live;
      // la foto dell'oggetto lascia il posto ai suoi puntini all'inizio del cambio e torna alla fine;
      // all'ingresso arriva quando i puntini che la compongono sono al loro posto (eoe = a che punto lo sono tutti)
      const ein = inn < 1, eoe = PAR.forma > .5 ? Math.min(.98, PAR.pn + .5 * PAR.pst + PAR.pv) : Math.min(.98, PAR.etc + .5 * PAR.est + PAR.ed2), qI = ein ? sstep(eoe - (PAR.forma > .5 ? PAR.pq : PAR.eoq), eoe, inn) : 1;
      const qA = (B === A ? 1 : 1 - sstep(0, .05, p)) * qI, qB = B === A ? 1 : sstep(.9, 1, p);
      // il punto da cui nascono i puntini all'ingresso (durante un cambio passa da quello di una scena a quello dell'altra)
      const mixp = sstep(.2, .8, p);
      const sx = (sA.o[0] - sA.a[0]) * sA.s * (1 - mixp) + (sB.o[0] - sB.a[0]) * sB.s * mixp, sy = (sA.o[1] - sA.a[1]) * sA.s * (1 - mixp) + (sB.o[1] - sB.a[1]) * sB.s * mixp;

      gl.viewport(0, 0, W, H); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      const P = this.P, u = P.u;
      gl.useProgram(P.p);
      gl.uniform2f(u.uRes, W, H);
      gl.uniform2f(u.uC, cx * dpr, cy * dpr);
      gl.uniform2f(u.uPar, parx, pary);
      gl.uniform1f(u.uS, L.fh * dpr);
      gl.uniform2f(u.uSrcA, sx, sy);
      gl.uniform1f(u.uT, t); gl.uniform1f(u.uP, p); gl.uniform1f(u.uIn, inn);
      gl.uniform1f(u.uPt, this.pitch * L.fh * dpr * PAR.dot);
      gl.uniform1f(u.uPo, this.opitch * L.fh * dpr * 1.55);
      gl.uniform1f(u.uDpr, dpr); gl.uniform1f(u.uLive, live);
      gl.uniform1f(u.uQA, qA); gl.uniform1f(u.uQB, qB);
      gl.uniform1f(u.uBurst, PAR.burst); gl.uniform1f(u.uSwirl, PAR.swirl); gl.uniform1f(u.uTurb, PAR.turb);
      gl.uniform1f(u.uMag0, PAR.mag0); gl.uniform1f(u.uMagP, PAR.magp); gl.uniform1f(u.uScat, PAR.scat); gl.uniform1f(u.uDelR, PAR.delr); gl.uniform1f(u.uDelS, PAR.dels); gl.uniform1f(u.uSV, PAR.sv); gl.uniform1f(u.uFq, PAR.fq);
      const tE = sA.tint;                                           // la tinta dell'oggetto: i suoi puntini in volo all'ingresso, e sotto il mouse
      gl.uniform4f(u.uEo, PAR.eb, PAR.ed1, PAR.etc, 1);
      gl.uniform4f(u.uEq, PAR.est, PAR.ed2, PAR.erp, PAR.ero);
      gl.uniform2f(u.uEm, PAR.eam, PAR.esw); gl.uniform2f(u.uEv, PAR.eal, PAR.esz); gl.uniform3f(u.uEa, PAR.ea1, PAR.ea2, PAR.erx);
      gl.uniform4f(u.uEc, tE[0], tE[1], tE[2], ein ? PAR.eot : 0);
      const Gt = this.gate || { x: -1, y: -1, r: -1 };
      gl.uniform1f(u.uGr, Gt.r >= 0 ? Gt.r * dpr : -1);
      gl.uniform4f(u.uGt, Gt.x >= 0 ? Gt.x * dpr : -1, Gt.y >= 0 ? Gt.y * dpr : -1, PAR.egx * dpr, PAR.egy * dpr);
      gl.uniform1f(u.uEf, PAR.edge * dpr);
      gl.uniform4f(u.uBd, this.bd.x0 * dpr, this.bd.y0 * dpr, this.bd.x1 * dpr, this.bd.y1 * dpr);
      gl.uniform1f(u.uNt, PAR.nt);
      gl.uniform1f(u.uTri, sA.tri || 0);
      gl.uniform1f(u.uFd, PAR.fd);
      // l'ingresso «si posa»: la card (centro della copertina di mezzo e mezze misure, in altezze del palco) e i suoi tempi
      gl.uniform1f(u.uMo, PAR.forma > .5 ? 1 : 0); gl.uniform1f(u.uPc, PAR.pc);
      { const k = sA.s, rw = (sA.r[2] - sA.r[0]) * k, rh = (sA.r[3] - sA.r[1]) * k, cw = sA.tri ? rw - 2 * sA.tri : rw;
        gl.uniform4f(u.uCd, ((sA.r[0] + sA.r[2]) / 2 - sA.a[0]) * k, ((sA.r[1] + sA.r[3]) / 2 - sA.a[1]) * k, cw / 2, rh / 2); }
      gl.uniform4f(u.uPq, PAR.pn, PAR.pv, PAR.pst, PAR.pr); gl.uniform4f(u.uPw, PAR.pu, PAR.pam, PAR.psz, PAR.pal);
      if (sA.tints) { const T3 = sA.tints; gl.uniform3f(u.uTa, T3[0][0], T3[0][1], T3[0][2]); gl.uniform3f(u.uTb, T3[1][0], T3[1][1], T3[1][2]); gl.uniform3f(u.uTc, T3[2][0], T3[2][1], T3[2][2]); }
      // il puntatore sopra l'oggetto (fermo con «riduci movimento»; D.hv = [x, y, quanto] per le catture ripetibili)
      const HV = this.hv, hvs = Math.hypot(HV.vx, HV.vy), hvk = hvs > 0 ? Math.min(1, 900 / hvs) * PAR.hd / L.fh : 0;
      const hv = D.hv != null ? [D.hv[0] * dpr, D.hv[1] * dpr, PAR.hr * L.fh * dpr, D.hv[2]] : [HV.x * dpr, HV.y * dpr, PAR.hr * L.fh * dpr, HV.a * HV.a * (3 - 2 * HV.a) * live];
      gl.uniform4f(u.uHv, hv[0], hv[1], hv[2], hv[3]);
      gl.uniform4f(u.uHp, PAR.hs, PAR.hf, PAR.hk * (1 - PAR.hwk), PAR.hz);
      gl.uniform4f(u.uHw, D.hv != null ? 0 : HV.vx * hvk, D.hv != null ? 0 : HV.vy * hvk, PAR.hwt, PAR.hc);
      gl.uniform1f(u.uHt, PAR.ht * live);
      gl.uniform2f(u.uHl, PAR.hwd, PAR.hwl);
      const F = this.fld;
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.ftex);
      if (F.dirty) { gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, F.gw, F.gh, gl.RG, gl.FLOAT, F.d); F.dirty = false; }
      gl.uniform1i(u.uField, 0);
      const points = (first, n) => {
        const a = this.bufs[A], b = this.bufs[B];
        gl.useProgram(P.p);
        gl.bindBuffer(gl.ARRAY_BUFFER, a.pos); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, a.col); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.UNSIGNED_BYTE, true, 0, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, b.pos); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, b.col); gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 4, gl.UNSIGNED_BYTE, true, 0, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.bufR); gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 4, gl.FLOAT, false, 0, 0);
        gl.drawArrays(gl.POINTS, first, n);
      };
      const quad = (s, q, h) => {
        if (q <= .001) return;
        const v = this.Qp.u;
        gl.useProgram(this.Qp.p);
        for (let i = 1; i < 5; i++) gl.disableVertexAttribArray(i);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.bufQ); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        gl.uniform2f(v.uRes, W, H);
        gl.uniform2f(v.uC, cx * dpr, cy * dpr);
        gl.uniform2f(v.uPar, parx, pary);
        gl.uniform1f(v.uS, L.fh * dpr);
        gl.uniform4f(v.uRect, (s.r[0] - s.a[0]) * s.s, (s.r[1] - s.a[1]) * s.s, (s.r[2] - s.a[0]) * s.s, (s.r[3] - s.a[1]) * s.s);
        gl.uniform4f(v.uHv, hv[0], hv[1], hv[2], h); gl.uniform1f(v.uHc, PAR.hc);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, s.tex); gl.uniform1i(v.uTex, 1);
        gl.uniform1f(v.uQ, q);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      };
      // 1 · la foto dell'oggetto (e, alla fine di un cambio, quella dell'oggetto che arriva)
      quad(sA, qA, hv[3]);
      if (B !== A) quad(sB, qB, 0);
      // 2 · i puntini: a riposo non si vedono, salvo quelli sotto il mouse
      points(0, this.N);
    }

    // ── senza WebGL2: la foto dell'oggetto in scena, ferma
    draw2d() {
      const L = this.L, s = this.sc[this.cur], x = this.cv.getContext('2d');
      if (!x || !s) return;
      const dpr = L.dpr;
      x.clearRect(0, 0, this.cv.width, this.cv.height);
      x.drawImage(s.oim, (L.cx + (s.r[0] - s.a[0]) * s.s * L.fh) * dpr, (L.cy + (s.r[1] - s.a[1]) * s.s * L.fh) * dpr, (s.r[2] - s.r[0]) * s.s * L.fh * dpr, (s.r[3] - s.r[1]) * s.s * L.fh * dpr);
    }
  }

  // ── pagina: il passaggio in scena, il mouse, le misure, quando partire
  function boot() {
    const root = document.querySelector(CFG.root);
    if (!root || !root.querySelector(CFG.cv)) {
      // la pagina disegna il suo contenuto dopo il caricamento: si aspetta che il canvas ci sia
      if ((boot.n = (boot.n || 0) + 1) < 1200) requestAnimationFrame(boot);
      return;
    }
    const eng = new Puntini(root);
    const scope = eng.scope, stage = eng.stage;
    window.__ptp = eng; eng.PAR = PAR;
    // il passaggio lo decide la pagina (scorrimento, clic sui passaggi, giro lento): sta in data-s sulla sezione, da 1 a 5
    const step = () => (parseInt(scope.getAttribute(CFG.step), 10) || 1) - 1;
    eng.cur = eng.next = clamp(Q.has('pb-img') ? num('img', 0) | 0 : step(), 0, Math.max(0, PT_SCENES.length - 1));
    if (window.MutationObserver) new MutationObserver(() => eng.go(step())).observe(scope, { attributes: true, attributeFilter: [CFG.step] });

    const fine = !!(window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches);
    scope.addEventListener('pointermove', (ev) => {
      if (ev.pointerType === 'touch') return;
      const b = root.getBoundingClientRect();
      eng.ms.x = ev.clientX - b.left; eng.ms.y = ev.clientY - b.top; eng.ms.on = true; eng.ms.inside = true; eng.ms.last = performance.now();
      eng.ms.ui = !!(ev.target && ev.target.closest && ev.target.closest(CFG.ui));
    }, { passive: true });
    scope.addEventListener('pointerleave', () => { eng.ms.on = false; eng.ms.inside = false; });
    scope.addEventListener('pointerdown', (ev) => {
      if (ev.target.closest && ev.target.closest('a,button')) return;
      // (un tocco o un clic durante un volo: un soffio che allarga i puntini intorno)
      if (!eng.entered || eng.rm || !eng.fld || !eng.t0) return;
      const b = root.getBoundingClientRect();
      eng.ms.x = ev.clientX - b.left; eng.ms.y = ev.clientY - b.top; eng.ms.imp = fine ? 520 : 760;
    }, { passive: true });

    let rz = 0, lastW = 0, lastH = 0, lastS = 0;
    const relay = () => {
      if (!eng.sc) return;
      if (eng.busy) { eng.again = true; return; }
      // (quanto spazio c'è attorno al centro del palco: fino ai testi, fino ai bordi)
      const room = () => { const l = eng.L, g = eng.gate, b = eng.bd; return [g.x >= 0 ? g.x - l.cx : g.y - l.cy, b.x0 - l.cx, b.x1 - l.cx, b.y0 - l.cy, b.y1 - l.cy, g.r >= 0 ? g.r - l.cx : 0]; };
      const L0 = eng.L ? { fh: eng.L.fh, tall: eng.L.tall, r: room() } : null;
      const L = eng.layout();
      if (eng.flat) { eng.draw2d(); return; }
      if (!eng.data) return;
      const r1 = room();
      // i puntini si rifanno solo se la figura cambia misura in modo sensibile (o cambia lo spazio che la nuvola ha intorno)
      if (!L0 || L0.tall !== L.tall || Math.abs(L0.fh - L.fh) / L0.fh > .1 || r1.some((v, i) => Math.abs(v - L0.r[i]) > 28)) eng.build(); else eng.fieldInit();
      if (eng.rm || !eng.raf) eng.draw(); else eng.dirty = true;
    };
    const onRz = () => {
      const b = root.getBoundingClientRect(), s = stage.getBoundingClientRect();
      if (Math.abs(b.width - lastW) < 1 && Math.abs(b.height - lastH) < 1 && Math.abs(s.left - b.left - lastS) < 1) return;
      lastW = b.width; lastH = b.height; lastS = s.left - b.left;
      clearTimeout(rz); rz = setTimeout(relay, 140);
    };
    window.addEventListener('resize', onRz);
    if (window.ResizeObserver) { const ro = new ResizeObserver(onRz); ro.observe(root); ro.observe(scope); }
    document.addEventListener('visibilitychange', () => { if (eng.ready && eng.gl && !eng.rm) { eng.dirty = true; eng.run(!document.hidden); } });
    const mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    const liveEl = CFG.live ? document.querySelector(CFG.live[0]) : null;
    if (liveEl) eng.stillFn = () => !liveEl.hasAttribute(CFG.live[1]);
    if (CFG.hide) { const sheet = scope.closest('[data-sht]') || scope; eng.hideFn = () => sheet.hasAttribute(CFG.hide); }
    const still = () => {
      eng.rm = !!(mq && mq.matches) || !!(eng.stillFn && eng.stillFn());
      if (!eng.ready) return;
      if (eng.rm) { eng.inn = 1; eng.i0 = 0; eng.entered = true; eng.finish(); root.setAttribute('data-in', 'done'); eng.run(false); eng.draw(); }
      else if (eng.gl) { eng.run(true); eng.enter(); }
    };
    if (mq && mq.addEventListener) mq.addEventListener('change', still);
    if (liveEl && window.MutationObserver) new MutationObserver(still).observe(liveEl, { attributes: true, attributeFilter: [CFG.live[1]] });

    // si parte quando la sezione si avvicina (una finestra e mezza prima): immagini, puntini, poi l'ingresso quando il palco si vede
    let kicked = false;
    const kick = () => {
      if (kicked) return;
      kicked = true;
      const fonts = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
      const T0 = performance.now();
      Promise.all([eng.load(), Promise.race([fonts, new Promise((r) => setTimeout(r, 1500))])]).then(async () => {
        const b = root.getBoundingClientRect(), s = stage.getBoundingClientRect(); lastW = b.width; lastH = b.height; lastS = s.left - b.left;
        eng.layout();
        const T1 = performance.now();
        const ok = eng.glInit();
        const T2 = performance.now();
        eng.cur = eng.next = clamp(Q.has('pb-img') ? num('img', 0) | 0 : step(), 0, PT_SCENES.length - 1);
        // senza WebGL2 niente puntini: resta la foto dell'oggetto in scena, che cambia di colpo
        if (!ok) { root.setAttribute('data-in', 'done'); root.setAttribute('data-fermo', ''); eng.flat = true; eng.entered = true; eng.inn = 1; eng.draw2d(); return; }
        await eng.buildSoft();
        eng.tm = { load: Math.round(T1 - T0), gl: Math.round(T2 - T1), build: Math.round(performance.now() - T2), at: Math.round(performance.now()) };
        if (eng.again) { eng.again = false; relay(); }
        eng.cur = eng.next = clamp(Q.has('pb-img') ? num('img', 0) | 0 : step(), 0, PT_SCENES.length - 1);
        eng.start();
        if (eng.rm) { eng.run(false); eng.draw(); }
      }).catch((e) => { root.setAttribute('data-ko', ''); if (window.console) console.warn('Puntini delle pubblicazioni: ' + (e && e.message)); });
    };
    if (window.IntersectionObserver) {
      new IntersectionObserver((l) => { eng.off = !l[l.length - 1].isIntersecting; }, { threshold: 0 }).observe(root);
      const near = new IntersectionObserver((l) => { if (l.some((x) => x.isIntersecting)) { near.disconnect(); kick(); } }, { rootMargin: '150% 0px 150% 0px' });
      near.observe(scope);
      const see = new IntersectionObserver((l) => { if (l.some((x) => x.isIntersecting)) { see.disconnect(); eng.seen = true; eng.enter(); } }, { threshold: .3 });
      see.observe(stage);
    } else { eng.seen = true; kick(); }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
