/* Apertura «a puntini». L'oggetto è una foto vera; dietro di lui c'è una nuvola di puntini (la cipria della foto),
   e sono i puntini a essere vivi: all'ingresso nascono da un punto, si aprono in una nuvola e compongono insieme l'oggetto e la sua cipria;
   il mouse li sposta, e a ogni cambio esplodono insieme all'oggetto, cambiano colore e si ricompongono dietro l'oggetto
   successivo. Quando il puntatore passa sopra l'oggetto, lì intorno la foto lascia il posto ai suoi puntini. Le posizioni le calcola la scheda grafica (WebGL2).
   Sul bianco la pagina può accendere le ombre (window.__PT_PAR: scena, wsh, wc, wg…): l'ombra dell'oggetto la proiettano i suoi puntini, dove stanno
   in quell'istante, quindi arriva e se ne va con loro; in volo puntini e granelli non fanno ombra. E può mettere una forma dietro il canvas
   (.pt-disco, valori in __PT_PAR.disco) che nasce dal punto dei puntini e prende il colore dell'oggetto. Senza quei valori disegna come prima. */
(function () {
  'use strict';

  const PT_SCENES = [{"id": "pennello", "ar": 1.322, "obj": {"src": "./assets/puntini-pennello.webp", "r": [0.44625, 0.36436, 0.65408, 1.155]}, "pol": {"src": "./assets/puntini-pennello-pol.webp"}, "o": [0.54769, 0.44194], "a": [0.5465, 0.5], "s": 1, "bottom": true, "tint": null, "tintW": null, "right": 0, "cy": 0, "cyt": 0, "ent": [0, 1], "dxt": 0, "gy": 0, "gx": 0, "tr": 0.2, "rim": 0.3}, {"id": "profumo", "ar": 1.322, "obj": {"src": "./assets/puntini-profumo.webp", "r": [0.46483, 0.40643, 0.61566, 1.05149]}, "pol": {"src": "./assets/puntini-profumo-pol.webp"}, "o": [0.53211, 0.41883], "a": [0.5465, 0.5], "s": 1, "bottom": true, "tint": [[212, 138, 162], [255, 226, 236]], "tintW": [[165, 110, 130], [216, 170, 186]], "right": 0, "cy": 0, "cyt": 0, "ent": [0, 1], "dxt": 0.16, "gy": 30, "gx": 0, "tr": 0.2, "rim": 0.3}, {"id": "rossetto", "ar": 1.322, "obj": {"src": "./assets/puntini-rossetto.webp", "r": [0.41595, 0.37566, 0.60313, 1.31455]}, "pol": {"src": "./assets/puntini-rossetto-pol.webp"}, "o": [0.54146, 0.46722], "a": [0.5465, 0.5], "s": 1, "bottom": true, "tint": [[200, 40, 84], [255, 150, 178]], "tintW": [[158, 24, 64], [224, 98, 130]], "right": 0, "cy": 0, "cyt": 0, "ent": [0, 1], "dxt": 0.1, "gy": 44, "gx": 30, "tr": 0.2, "rim": 0.3}];
  // dove vive: di suo nella pagina di anteprima (.pt); con CFG può essere montata dentro un'altra pagina (l'apertura della Sipario):
  // scope = l'elemento che contiene testi e pulsanti, sel = i loro selettori, live = [selettore, attributo] che dice quando la pagina
  // è «dal vivo» (senza, tutto fermo e composto), hide = attributo sullo scope che dice «coperta, non disegnare»
  const CFG = {"scope": ".hx", "wait": true, "live": [".p11", "data-rv-on"], "hide": "data-cv", "ring": 100, "ringVar": "--ptk", "tone": ["data-sht", "d", "l"], "sel": {"root": ".hx .pt", "hero": "", "cv": ".pt-cv", "txt": ".hx-p", "cta": ".hx-cta", "lines": ".h1 .ln>span, .hx-p", "oc": ".hx-h .lab", "th": ".hx-nk", "pa": ".hx-np", "sw": ""}};
  const SEL = Object.assign({ root: '.pt', hero: '.pt-hero', cv: '.pt-cv', txt: '.pt-txt', cta: '.pt-cta', lines: '.pt-h1 .ln>span, .pt-p', oc: '.pt-oc', th: '.pt-th', pa: '.pt-pa', sw: '.pt-sw button' }, CFG.sel || {});
  const Q = new URLSearchParams(location.search);
  // la pagina può dare i suoi valori di partenza in window.__PT_PAR (l'apertura bianca della Sipario accende così ombre e disco); l'indirizzo vince comunque
  const PG = window.__PT_PAR || {};
  const num = (k, d) => (Q.has(k) && isFinite(+Q.get(k)) ? +Q.get(k) : (typeof PG[k] === 'number' ? PG[k] : d));

  // ── valori regolabili (anche dall'indirizzo, per le prove) ──
  const PAR = {
    pitch: num('pitch', 1.75),    // distanza fra i puntini della nuvola, in px a schermo
    dot: num('dot', 1.12),        // diametro del puntino rispetto alla distanza
    opitch: num('opitch', 1.5),   // distanza fra i puntini dell'oggetto (solo nei cambi)
    gain: num('gain', 1.0),       // quanta cipria
    front: num('front', .16),     // parte della nuvola che passa davanti all'oggetto
    maxN: num('maxn', 240000),
    hold: num('hold', 5600),      // ms di riposo fra un cambio e l'altro
    change: num('change', 2800),  // ms del cambio
    enter: num('enter', 2500),    // ms dell'ingresso
    eo: num('eo', 1),             // l'ingresso «nasce da un punto» (0 = come una volta: la foto sale dal basso e la cipria esce dalle setole)
    eb: num('eb', .18),           // … per quanto continuano a nascere puntini (prima pochi, poi sempre di più); come tutti i tempi, in parti dell'ingresso
    ed1: num('ed1', .32),         // … quanto ci mette ognuno ad aprirsi nella nuvola
    etc: num('etc', .40),         // … quando la nuvola comincia a prendere forma
    est: num('est', .32),         // … quanto sono scalati i puntini nel prendere posto (prima quelli in basso)
    ed2: num('ed2', .36),         // … quanto ci mette ognuno ad andare al suo posto
    erp: num('erp', .27),         // … raggio della nuvola libera, in altezze della foto
    erx: num('erx', .85),         // … quanto è più fitta al centro (0,5 = uguale dappertutto)
    ea1: num('ea1', .35),         // … un braccio solo, come un ricciolo di fumo
    ea2: num('ea2', .15),         // … e un secondo più debole
    ero: num('ero', 2.6),         // … quanto gira su sé stessa
    eam: num('eam', .5),          // … quanto la muovono le correnti (rispetto ai cambi)
    esw: num('esw', .35),         // … e quanto la torcono
    eal: num('eal', .6),          // … opacità dei puntini in volo
    esz: num('esz', .5),          // … e quanto crescono in volo (rispetto ai cambi)
    eoq: num('eoq', .09),         // … in quanto la foto dell'oggetto prende il posto dei suoi puntini
    eot: num('eot', .85),         // … in volo i puntini dell'oggetto hanno il colore della cipria
    egx: num('egx', 150),         // … in quanti px la nuvola in volo si dirada prima del testo (schermi larghi)
    egy: num('egy', 70),          // … e sotto il testo (telefono)
    burst: num('burst', .31),     // ampiezza della nuvola nel cambio
    swirl: num('swirl', .50),     // rotazione della nuvola
    turb: num('turb', .58),       // quanto la nuvola segue le correnti (0 = solo verso l'esterno)
    mag0: num('mag0', .22),       // spostamento minimo di ogni puntino nella nuvola
    magp: num('magp', 2.6),       // pochi puntini vanno lontano
    scat: num('scat', .10),       // polvere fine
    fq: num('fq', 2.6),           // finezza delle correnti
    delr: num('delr', .36),       // ritardi a caso (grana che si stacca)
    dels: num('dels', .14),       // ritardo dal basso verso l'alto
    jit: num('jit', .9),          // irregolarità della griglia
    sv: num('sv', .7),            // differenza di misura fra i puntini
    wave: num('wave', 1),         // onda d'aria che passa a riposo
    flow: num('flow', 1),         // la cipria che continua a muoversi
    dust: num('dust', 1),         // polvere sui bordi
    // solo per la versione blu
    glow: num('glow', 1.6),       // alone di luce intorno ai granelli
    go: num('go', .28),           // quanto alone fanno i puntini dell'oggetto durante i cambi
    gp: num('gp', .42),           // l'alone si abbassa mentre tutto è in volo
    g0: num('g0', .30), g1: num('g1', .26), g2: num('g2', .24), g3: num('g3', .22), g4: num('g4', .20),   // dal più stretto al più largo
    fog: num('fog', 1),           // i granelli lontani più scuri, quelli nella luce più accesi
    sat: num('sat', 1.3),        // colori della cipria più pieni
    lk: num('lk', .3),            // quanto la luce accende i granelli
    far: num('far', .7),          // opacità dei granelli lontani
    grain: num('grain', 2.4),       // grana fine del fondale
    lean: num('lean', 1),         // la luce segue appena il puntatore
    ml: num('ml', 1),             // il puntatore porta con sé una luce morbida che accende i granelli vicini
    // solo per la versione bianca: la scena attorno all'oggetto. Con «scena» a 0 il bianco resta com'era.
    ws: num('scena', 0),
    wm: num('wm', .55),           // nebbia di cipria: i granelli, sfocati, tingono appena il bianco
    wmk: num('wmk', 1.2),         // … quanto in fretta diventa piena dove i granelli sono fitti
    wmp: num('wmp', .45),         // … quanto è più chiara dei granelli
    wmf: num('wmf', .15),         // … la parte che passa davanti all'oggetto
    m0: num('m0', .05), m1: num('m1', .12), m2: num('m2', .22), m3: num('m3', .30), m4: num('m4', .31),   // dalla più stretta alla più larga
    wp: num('wp', .22),           // lo sbuffo di cipria dietro la testa dell'oggetto
    wsh: num('wsh', .17),         // ombra morbida dell'oggetto sul fondo
    wsx: num('wsx', -.030), wsy: num('wsy', .040),   // … spostata dalla parte opposta alla luce (in altezze della foto)
    wsb: num('wsb', .034),        // … quanto è sfocata (in altezze della foto)
    wsl: num('wsl', 0),           // … quanto la luce segue il puntatore (le ombre si spostano dalla parte opposta)
    wc: num('wc', 0),             // seconda ombra, stretta e vicina all'oggetto (ombra di contatto)
    wcb: num('wcb', .008), wcx: num('wcx', .010), wcy: num('wcy', .012),
    wcr: num('wcr', .20), wcg: num('wcg', .22), wcu: num('wcu', .42),   // colore delle ombre
    wsi: num('wsi', .58), wsj: num('wsj', .90),   // ingresso: da quando a quando cresce l'ombra dell'oggetto (in parti dell'ingresso): finisce con la foto, niente in coda
    wsd: num('wsd', .12),         // … di quanto arriva dopo l'ombra di contatto
    wso: num('wso', .30),         // cambio: entro quando si dirada l'ombra dell'oggetto che se ne va (in parti del cambio)
    wsq: num('wsq', .66),         // … e da quando cresce quella dell'oggetto che arriva
    wsp: num('wsp', 1),           // l'ombra dell'oggetto la proiettano i suoi puntini (0 = la sagoma sfocata, con i tempi qui sopra)
    wsn: num('wsn', 1),           // … quanto vale l'interno dell'oggetto (1 = come la sagoma di prima, misurato)
    wm2: num('wm2', .5), wm0: num('wm0', .4),   // … quanto sono morbide: ombra larga (1 = più stretta) e ombra di contatto (1 = più stretta)
    wsf: num('wsf', 1),           // … quanto si alleggerisce l'ombra di un puntino mentre vola (per puntino: torna mentre atterra)
    wsg: num('wsg', 2),           // … con che curva torna (più alto = più tardi, più vicino all'arrivo)
    wsk: num('wsk', 1),           // … l'oggetto copre la propria ombra: fra i suoi puntini non se ne vede (0 = si vede)
    wm3: num('wm3', .55), wm4: num('wm4', 1.05),   // … da che densità di puntini l'oggetto copre
    wsz: num('wsz', 1),           // … quanto si alleggerisce sotto il puntatore, dove l'oggetto si sgrana (0 = resta piena)
    wg: num('wg', 0),             // ombra dei granelli (0–1)
    wgx: num('wgx', .004), wgy: num('wgy', .005), wgz: num('wgz', 1),   // … spostamento (in altezze della foto) e quanto cambia con l'altezza del granello
    wgs: num('wgs', 1.9),         // … quanto è morbido il bordo
    wgk: num('wgk', 0),           // … quanto prende il colore del granello, scurito (0 = il colore delle ombre)
    wgf: num('wgf', 1),           // … quanto si alleggerisce mentre il granello vola (torna mentre atterra)
    wr: num('wr', .26),           // la luce del fondo bianco gira attorno ai bordi dell'oggetto
    wl: num('wl', .03),           // … e alza appena i suoi neri
    wd: num('wd', 1),             // i granelli fuori fuoco: più grandi, morbidi e leggeri
    // il puntatore sopra l'oggetto: lì intorno la foto lascia il posto ai suoi puntini, che si scostano appena dal loro posto
    // e restano sospesi; nessuno viene spinto via, quindi attorno al puntatore non si apre un vuoto
    hv: num('hv', 1),             // acceso o spento
    hr: Q.get('hov') === 'tutto' ? 9 : num('hr', .18),   // raggio della zona, in altezze della foto (?hov=tutto: tutto l'oggetto)
    hc: num('hc', .35),           // … la parte al centro dove la foto sparisce del tutto
    hm: num('hm', 20),            // margine attorno alla sagoma entro cui il puntatore «tocca» l'oggetto, in px
    hin: num('hin', .09),         // secondi per sgranarsi: subito, anche se il puntatore passa di corsa
    hh: num('hh', .2),            // … resta sgranato per questo tempo dopo l'ultimo contatto (un passaggio veloce si vede per intero)
    hout: num('hout', .5),        // … e poi si ricompone in questi secondi
    hfo: num('hfo', 22),          // quanto in fretta la zona segue il puntatore (1/s)
    hs: num('hs', .012),          // quanto si scostano i puntini (in altezze della foto)
    hf: num('hf', .0035),         // quanto ondeggiano
    ht: num('ht', .014),          // quanto è lungo il breve viaggio che ognuno fa prima di svanire e ricomparire
    hwk: num('hwk', .2),          // sul bianco ne restano accesi un po' meno (0–1)
    hk: num('hk', .8),            // quanti restano accesi (gli altri si spengono: fra i puntini si vede il fondo)
    hz: num('hz', .3),            // quanto crescono
    hl: num('hl', .7),            // sul blu i puntini delle parti nere prendono il colore della cipria (sparirebbero nel buio)
    hb: num('hb', .3),            // … e tutti sono un poco più chiari della foto, come polvere nella luce
    hwd: num('hwd', .8),          // sul bianco i puntini delle parti nere diventano cipria scura (isolati sul bianco sembrerebbero pepe)
    hwt: num('hwt', .8),          // … quanto è scura la cipria scura (rispetto al colore medio della cipria)
    hwl: num('hwl', .6),          // … e gli altri si avvicinano al colore della cipria (i più chiari, da soli, si perderebbero)
    hd: num('hd', .028)           // quanto seguono il movimento del puntatore
  };
  const DEF_TEMA = '';
  const FONDI = ['notte', 'luce', 'fascio'];

  // ── la luce della versione blu. La stessa funzione serve al fondale e ai granelli (che si accendono dove c'è luce).
  //    q = posizione rispetto al punto luce, in altezze della foto, y verso il basso. Tre luci: alone, faro, fascio.
  const LIGHTS = `
vec3 lights(vec2 q){
  float r = length(q / vec2(.50, .52));
  float lA = exp(-r * r * 2.3);
  vec2 qb = q - vec2(-.03, -.04);
  float lB = exp(-dot(qb, qb) / .235);
  vec2 d = normalize(vec2(-.52, 1.)), n = vec2(d.y, -d.x);
  vec2 qc = q - vec2(.04, -.02);
  float al = dot(qc, d), pd = dot(qc, n);
  float w1 = .088 + .046 * (al + 1.), w2 = .30 + .10 * (al + 1.);
  float lC = (exp(-pd * pd / (2. * w1 * w1)) * .74 + exp(-pd * pd / (2. * w2 * w2)) * .26) * mix(1., .16, smoothstep(-.8, .95, al));
  return vec3(lA, lB, lC);
}`;

  const VS = `#version 300 es
precision highp float;
layout(location=0) in vec2 aHA;
layout(location=1) in vec4 aCA;
layout(location=2) in vec2 aHB;
layout(location=3) in vec4 aCB;
layout(location=4) in vec4 aR;
uniform vec2 uRes, uC, uSrcA, uPar;
uniform float uS, uT, uP, uIn, uPt, uPo, uDpr, uLive, uTheme, uQA, uQB;
uniform float uBurst, uSwirl, uTurb, uWave, uDust, uMag0, uMagP, uScat, uDelR, uDelS, uSV, uFq, uFlow;
uniform vec2 uLc;
uniform vec3 uW, uMl;
uniform float uDk, uOn, uPS, uGk, uGo, uSat, uLk, uFar, uWs, uFr, uHt;
uniform vec4 uEo, uEq, uEc, uFd, uGt;
uniform vec4 uHl;
uniform vec2 uEm, uEv;
uniform vec3 uEa;
uniform vec4 uHv, uHp, uHw;
uniform vec4 uSh;
uniform vec3 uShC;
uniform float uShK;
uniform sampler2D uField;
out vec4 vC;
out float vK;
const float PI = 3.14159265;
${LIGHTS}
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
void main(){
  float rA = aR.x, rB = aR.y, rC = aR.z, rD = aR.w;
  bool mote = rA > 1.5;
  if (mote) rA -= 2.;
  // nel quarto numero del colore: 0–127 puntino della nuvola (densità), 128–255 puntino dell'oggetto (opacità)
  float wa = aCA.a * 255., wb = aCB.a * 255.;
  float oA = step(127.5, wa), oB = step(127.5, wb);
  float dA = mix(wa / 127., (wa - 128.) / 127., oA), dB = mix(wb / 127., (wb - 128.) / 127., oB);

  // ── cambio d'immagine: ogni puntino parte con un suo ritardo, vola nella nuvola e atterra nel posto nuovo.
  //    La nuvola segue correnti morbide: i puntini vicini vanno dalla stessa parte e disegnano dei fili di polvere.
  float dl = rA * uDelR + clamp(.5 - aHA.y, 0., 1.) * uDelS;
  float tl = clamp(uP * (1. + uDelR + uDelS) - dl, 0., 1.);
  float e = tl * tl * tl * (tl * (tl * 6. - 15.) + 10.);
  // ── ingresso. I puntini (quelli dell'oggetto e quelli della cipria) nascono da un punto, dove sarà la testa dell'oggetto:
  //    prima pochi, poi sempre di più. Si aprono in una nuvola libera, un disco morbido che gira piano e non somiglia ancora a niente;
  //    poi la nuvola prende forma: ognuno va al suo posto con il suo ritardo, e oggetto e cipria si compongono insieme.
  float tb = uEo.x * sqrt(rA);
  float x1 = clamp((uIn - tb) / uEo.y, 0., 1.);
  float g1 = 1. - (1. - x1) * (1. - x1) * (1. - x1);
  float x2 = clamp((uIn - uEo.z - dl * uEq.x) / uEq.y, 0., 1.);
  float g2 = x2 * x2 * x2 * (x2 * (x2 * 6. - 15.) + 10.);
  float bin = sin(PI * (.5 * g1 + .5 * g2)) * uEo.w;
  float bch = sin(PI * e);
  float burst = max(bch, bin);
  float en = step(bch + 1e-4, bin);                            // 1 = il puntino sta entrando (non è un cambio)
  float rE = fract(rA * 37.7 + rD * 113.1), rF = fract(rB * 53.3 + rC * 17.9);
  // (bracci morbidi e irregolari, come un piccolo vortice: girando si avvolgono; pochi granelli vanno più lontano)
  float ang = rE * 6.2832;
  ang += uEa.x * sin(ang - rF * 5.) + uEa.y * sin(2. * ang - rF * 4.5 + .6) + (uIn - tb) * uEq.w * (1.3 - rF);
  float rad = uEq.z * (pow(rF, uEa.z) + .8 * pow(rF, 7.)) * (1. + .35 * smoothstep(0., .6, uIn - tb));
  vec2 wp = uSrcA + vec2(cos(ang), sin(ang) * .86) * rad;
  vec2 base = mix(mix(aHA, mix(mix(uSrcA, wp, g1), aHA, g2), uEo.w), aHB, e);
  float se = smoothstep(.15, .85, e);
  float w = mix(dA, dB, se);
  float ob = mix(oA, oB, step(.5, e));
  // ── il puntatore sopra l'oggetto (uHv = dove, raggio, quanto): intorno a lui i puntini dell'oggetto prendono il posto della foto.
  //    hz = quanto, per questo puntino: pieno al centro della zona, zero al bordo; niente mentre si vola (ingresso e cambi)
  float hz = 0.;
  if (uHv.w > 0.) hz = uHv.w * (1. - smoothstep(uHv.z * uHw.w, uHv.z, length(uC + aHA * uS + uPar - uHv.xy))) * oA * (1. - smoothstep(0., .08, burst));
  float m = uMag0 + (1. - uMag0) * pow(rB, uMagP);
  vec2 f = flow(base * 2.3 + vec2(rB, rC) * 3., uT * .5 + rD * 6.);
  vec2 p = rot(burst * uSwirl * mix(1., uEm.y, en) * (.35 + .65 * m)) * base;
  p += cloud(base, m, uT * .22) * uBurst * mix(1., uEm.x, en) * burst + (vec2(rC, rD) - .5) * uScat * burst;
  p.y -= burst * .05 * rD;
  // (sgranato dal puntatore: ognuno si scosta dal suo posto in una direzione a caso, pochi vanno più lontano; poi ondeggia
  //  con i vicini e per conto suo, e segue appena il movimento del puntatore. Nessuna spinta dal centro: non si apre un vuoto)
  float hfd = 1.;
  if (hz > 0.) {
    float ha = rE * 6.2832, hph = fract(uT * (.2 + .24 * rB) + rD * 7.);
    vec2 hdr = vec2(cos(ha), sin(ha));
    p += (hdr * uHp.x * (.3 + 1.9 * m * m) + (flow(aHA * 5. + 2.3, uT * .45) + f * .7) * uHp.y + uHw.xy * (.25 + .75 * rC)) * hz;
    // (e restano vivi come la cipria a riposo: ognuno fa un breve viaggio, svanisce e ricompare)
    p += (hdr + vec2(.1, -.3)) * (hph - .5) * uHt * (.5 + 1.5 * rC) * hz;
    hfd = mix(1., pow(sin(PI * hph), .55), hz * min(1., uHt * 400.));
  }

  // ── l'ingresso di una volta (solo con «eo» a 0): la cipria esce dalle setole come uno sbuffo, si allarga e resta sospesa
  float far = length(aHA - uSrcA);
  float idl = rA * .26 + clamp(far * .55, 0., .3);
  float il = clamp(uIn * 1.56 - idl, 0., 1.);
  float k = pow(1. - il, 3.2) * (1. - ob) * (1. - uEo.w);
  vec2 rel = p - uSrcA;
  p = uSrcA + rot(k * 1.5 * (rD - .35)) * rel * (1. - k) + (vec2(rC, rB) - .5) * .02 * k;
  p += cloud(base + 5.3, m, uT * .22 + 3.) * .09 * k * (1. - k) * 4.;

  // ── vita a riposo (solo la nuvola)
  float calm = (1. - burst) * (1. - k) * uLive * (1. - ob);
  // la nuvola si gonfia e si sposta piano, come polvere sospesa
  p += flow(base * 1.7 + 7., uT * .2) * .013 * calm;
  // un'onda d'aria che l'attraversa
  vec2 wn = normalize(vec2(.78, -.62));
  float wc = fract(uT / 6.2);
  float front = mix(-1.3, 1.3, wc);
  float ws = dot(base, wn) + (rB - .5) * .06;
  float wg = exp(-pow((ws - front) / .17, 2.)) * smoothstep(0., .12, wc) * smoothstep(1., .88, wc) * uWave * calm;
  p += wn * wg * (.008 + .022 * rC * rC) + vec2(0., -1.) * wg * .006 * rD;
  // i granelli continuano a uscire dall'oggetto e a perdersi: ognuno fa un breve viaggio e ricompare
  float ph = fract(uT * (.07 + .09 * rB) + rD * 7.);
  vec2 od = (base - uSrcA) / (length(base - uSrcA) + .05);
  float loose = 1. - smoothstep(.2, .75, w);
  float trip = (.03 + .065 * rC + .07 * loose * uDust) * uFlow;
  p += (od * .75 + vec2(.1, -.3) + f * .45) * (ph - .5) * trip * calm;
  float fade = mix(1., pow(sin(PI * ph), .55), uFlow * calm * (.75 + .25 * loose));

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
  float fly = max(burst, k);
  float dep = (rD - .5) * 2. * fly;
  float big = step(.955, rA);                                   // pochi granelli grandi e fuori fuoco
  float sC = uPt * (1. - uSV * .5 + uSV * rC * rC * 1.6) * mix(.7, 1., w) * (1. + big * 1.9);
  float size = mix(sC, uPo, ob);
  size *= 1. + hz * (uHp.w * (.1 + 1.5 * rC * rC) + big * 1.5);
  size *= 1. + wg * .45;
  size += uPt * fly * (rC * 1.3 + abs(dep) * 2.6) * mix(1., uEv.y, en);
  float aCl = smoothstep(0., .05, w) * mix(.62, .96, w) * fade * (1. - big * .5);
  float aA = mix(aCl, (1. - pow(1. - dA, .6)) * max(1. - uQA, hz), oA), aB = mix(aCl, (1. - pow(1. - dB, .6)) * (1. - uQB), oB);
  float a = mix(aA, aB, se);
  // (sgranato dal puntatore: una parte dei puntini si spegne, così fra gli altri si vede il fondo)
  a *= (1. - smoothstep(.1, .6, hz) * smoothstep(uHp.z - .05, uHp.z + .05, fract(rC * 91.7 + rA * 29.3))) * hfd;
  // nei cambi i puntini in volo sono pieni; all'ingresso la nuvola è più leggera, e i puntini di riserva restano nascosti
  a = mix(a, mix(.92, min(.96, uEv.x * (.45 + 1.1 * rC)) * max(ob, step(.004, w)), en), smoothstep(.12, .5, burst));
  a *= 1. - .68 * abs(dep) * smoothstep(.2, 1., fly);
  a *= mix(smoothstep(0., .06, il), smoothstep(0., .12, x1), uEo.w);
  a *= 1. - .42 * mf;
  size *= 1. + .3 * mf * rC;
  vec3 col = mix(aCA.rgb, aCB.rgb, smoothstep(.0, .16, e - (.30 + .30 * rC)));
  // all'ingresso i puntini dell'oggetto in volo sono cipria (il suo colore, accesa dalla luce): prendono i colori della foto atterrando
  float tf = (1. - smoothstep(.883, .99, g2)) * uEc.a * oA;
  col = mix(col, uEc.rgb * (.70 + .66 * rB) + step(.9, rC) * .16, tf);
  // qualche granello prende la luce
  // (sgranato dal puntatore: sul blu i puntini delle parti nere sparirebbero nel buio, e prendono il colore della cipria;
  //  sul bianco, isolati, i neri sembrerebbero pepe e i chiari si perderebbero: i primi diventano cipria scura, gli altri si avvicinano al suo colore)
  if (hz > 0.) {
    float hlm = max(col.r, max(col.g, col.b)), hdn = 1. - smoothstep(.10, .46, hlm);
    col = mix(col, uEc.rgb * (.30 + .55 * rB), hz * uHl.x * hdn);
    col = mix(col, uEc.rgb * mix(uHw.z, 1.05, smoothstep(.1, .8, hlm)) * (.85 + .3 * rB), hz * mix(uHl.w, uHl.z, hdn));
  }
  float tw = pow(max(0., sin(uT * (1.1 + 1.7 * rB) + rD * 40.)), 18.) * step(.7, rC) * max(calm, hz * uLive);
  col = mix(col, mix(vec3(1.), col * .55, uTheme), tw * .55);
  size *= 1. + tw * .5;
  // sul bianco i colori chiari si perdono: li si rende un poco più pieni
  col = mix(col, col * col * (3. - 2. * col) * .92, uTheme * .6 * (1. - ob * (1. - hz)));
  // sul blu la cipria è illuminata: colori più pieni, i granelli lontani più piccoli e più trasparenti, quelli nella luce più accesi
  float lg = dot(lights((px - uLc) / uS), uW) * uOn;
  float dk = uDk * (1. - ob * (1. - tf));
  col = mix(col, pow(col, vec3(uSat)), dk);
  // … e quelli vicini al puntatore, che porta con sé una luce morbida
  vec2 dm = (px - uMl.xy) / uS;
  float ml = uMl.z * exp(-dot(dm, dm) / .045);
  col *= mix(1., 1. - uLk + uLk * 1.6 * lg + .55 * ml, dk);
  a *= mix(1., min(1., mix(uFar, 1., smoothstep(0., .7, rD)) + .5 * ml), dk);
  size *= mix(1., mix(.84, 1.10, rD), dk);
  // (sgranato dal puntatore, sul blu: polvere nella luce, un poco più chiara della foto, di più dove passa il fascio e vicino al puntatore)
  if (hz > 0.) col = mix(col, sqrt(col), min(1., hz * uHl.y * (.4 + .3 * lg + .5 * ml)));
  // sul bianco, con la scena accesa: come in una foto a fuoco sull'oggetto, i granelli più lontani o più vicini
  // sono un poco più grandi, più morbidi e più leggeri; quelli che passano davanti all'oggetto di più
  float wsc = uWs * (1. - ob);
  float df = clamp(abs(rD - .42) * 2.4 - .5 + uFr * .3, 0., 1.) * wsc;
  size *= 1. + df * .6;
  a *= 1. - df * .38;

  // all'ingresso la nuvola in volo non passa sopra il testo che sta comparendo: si dirada prima, come fa la cipria a riposo
  float gt = (uGt.x >= 0. ? smoothstep(uGt.x - uGt.z, uGt.x + uGt.z * .45, px.x) : 1.) * (uGt.y >= 0. ? smoothstep(uGt.y - uGt.w * .4, uGt.y + uGt.w, px.y) : 1.);
  a *= mix(1., gt, (1. - smoothstep(.8, 1., g2)) * uEo.w);
  // dove la foto dell'oggetto sfuma (il manico che esce dall'inquadratura) sfumano anche i suoi puntini
  vec2 fd = mix(uFd.xy, uFd.zw, step(.5, e));
  float ff = fd.y > 0. ? clamp((fd.x - px.y) / fd.y, 0., 1.) : 1.;
  a *= mix(1., ff * ff * (3. - 2. * ff), ob);

  if (mote) {
    // pulviscolo: pochi puntini liberi che attraversano piano tutta l'apertura
    vec2 mp = fract(vec2(rB, rC) + vec2(.010, -.016) * uT * (.4 + rD) * uLive + .02 * flow(vec2(rB, rC) * 4., uT * .2 * uLive));
    px = mp * uRes * 1.1 - uRes * .05 + d * .6 + uPar * (.3 + 2. * rD);
    size = (1.4 + rD * rD * 5.) * uDpr * (uRes.y / (900. * uDpr) * .5 + .5);
    a = (.10 + .26 * rA) * (1. - .5 * rD) * min(1., uIn * 3.);
    a *= mix(1., .6, uTheme);
    col = mix(aCA.rgb, aCB.rgb, smoothstep(.3, .7, uP));
    // il pulviscolo si vede soprattutto dove passa la luce
    vec2 dq = (px - uMl.xy) / uS;
    a *= mix(1., .30 + 1.9 * dot(lights((px - uLc) / uS), uW) * uOn + 1.6 * uMl.z * exp(-dot(dq, dq) / .045), uDk);
    dep = rD; big = 0.;
  }
  // (ombre sul bianco) i puntini dell'oggetto proiettano l'ombra grande: qui si disegnano da soli, pieni e bianchi, nel foglio che poi viene sfocato.
  // Non conta la foto (che a riposo li nasconde): conta dove sono in questo momento
  // quanto sta in alto il puntino: in volo (cambio), oppure nato e non ancora atterrato (ingresso). Fa ombra solo vicino al piano:
  // niente ombra nel punto in cui nasce la nuvola, nessuna mentre vola, torna mentre atterra
  float hgt = max(max(bch, cos(PI * .5 * g2) * uEo.w), k);
  if (uSh.z < 0.) {
    float cA = oA * (1. - pow(1. - dA, .6)), cB = oB * (1. - pow(1. - dB, .6));
    a = mix(cA, cB, se) * mix(smoothstep(0., .06, il), smoothstep(0., .12, x1), uEo.w) * (ff * ff * (3. - 2. * ff));
    // sotto il puntatore l'oggetto si sgrana (una parte dei puntini si spegne, gli altri vanno e vengono): l'ombra si alleggerisce con loro
    a *= mix(1., (1. - smoothstep(.1, .6, hz) * smoothstep(uHp.z - .05, uHp.z + .05, fract(rC * 91.7 + rA * 29.3))) * hfd, ${PAR.wsz.toFixed(3)});
    a *= mix(1., gt, (1. - smoothstep(.8, 1., g2)) * uEo.w);
    if (mote) a = 0.;
    // rosso = quanto pesa nell'ombra (in volo il puntino sta in alto: la sua ombra torna mentre atterra); verde = c'è (serve a coprire l'ombra sotto l'oggetto)
    size = uPo; col = vec3(mix(1., pow(1. - min(hgt, 1.), ${PAR.wsg.toFixed(3)}), uSh.w), 1., 0.); dep = 0.; big = 0.; df = 0.; hz = 0.;
  }
  // (ombre sul bianco) l'ombra dei granelli: lo stesso puntino, spostato (di più se sta più in alto) e a tinta piena
  // (in volo un granello sta in alto e la sua ombra si perde: torna mentre atterra. I puntini dell'oggetto non ne hanno: la loro ombra è quella dell'oggetto)
  if (uSh.z > 0.) { px += uSh.xy * mix(1., .35 + 1.3 * rD, uSh.w); col = mix(uShC, col * .34, uShK); a *= uSh.z * (1. - ob) * mix(1., pow(1. - min(hgt, 1.), 2.), ${PAR.wgf.toFixed(3)}); }
  // (la stessa scena si disegna anche in piccolo, per ricavarne l'alone di luce)
  size *= uPS;

  float soft = 1.25 + (abs(dep) * .22 + big * .3 + df * .34) * size;
  if (uSh.z > 0.) soft *= ${PAR.wgs.toFixed(3)};
  if (size < 1.7) { a *= size * size / 2.89; size = 1.7; }
  vC = vec4(col, a * uGk * mix(1., mix(uGo, 1., hz * uHl.y * .7), ob));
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
uniform float uQ, uTr, uRim, uWr, uWl, uLod;
uniform vec2 uFade, uRd;
uniform vec4 uHv;
uniform float uHc;
in vec2 vUv;
in vec2 vPx;
out vec4 o;
void main(){
  vec4 t = texture(uTex, vUv);
  if (uTr > 0. || uRim > 0.) {
    // sul blu: le parti nere lasciano passare un po' del fondale (prendono la luce dell'ambiente) e il bordo rivolto alla luce si accende
    float lum = max(t.r, max(t.g, t.b)) / max(t.a, 1e-4);
    float rim = (clamp(t.a - texture(uTex, vUv + uRd).a, 0., 1.) + clamp(t.a - texture(uTex, vUv + uRd * 2.6).a, 0., 1.)) * .5;
    float dark = 1. - smoothstep(.10, .50, lum);
    t *= 1. - uTr * (1. - smoothstep(.02, .34, lum));
    t.rgb += vec3(.30, .46, .95) * rim * uRim * dark;
  }
  if (uWr > 0. || uWl > 0.) {
    // sul bianco: la luce del fondo gira attorno ai bordi (li schiarisce appena) e un velo alza i neri, come in una foto su fondo chiaro
    float ab = textureLod(uTex, vUv, uLod).a;
    float e = clamp((1. - ab) * 1.5, 0., 1.);
    t.rgb = mix(t.rgb, vec3(t.a), min(1., uWr * e + uWl));
  }
  float f = uFade.y > 0. ? clamp((uFade.x - vPx.y) / uFade.y, 0., 1.) : 1.;
  // il puntatore sopra l'oggetto: lì intorno la foto lascia il posto ai suoi puntini
  float hz = uHv.w > 0. ? uHv.w * (1. - smoothstep(uHv.z * uHc, uHv.z, length(vPx - uHv.xy))) : 0.;
  o = t * (uQ * f * f * (3. - 2. * f) * (1. - hz));
}`;
  // l'ombra dell'oggetto sul fondo bianco: la sua sagoma, sfocata una volta per tutte al caricamento
  const SF = `#version 300 es
precision highp float;
uniform sampler2D uTex;
uniform float uQ;
uniform vec2 uFade;
uniform vec3 uCol;
in vec2 vUv;
in vec2 vPx;
out vec4 o;
float hash(vec2 p, float s){
  uvec2 u = uvec2(p) + uvec2(uint(s) * 7919u, uint(s) * 104729u);
  uint h = u.x * 1664525u + u.y * 1013904223u;
  h ^= h >> 15; h *= 2246822519u; h ^= h >> 13; h *= 3266489917u; h ^= h >> 16;
  return float(h) * (1. / 4294967296.);
}
void main(){
  float f = uFade.y > 0. ? clamp((uFade.x - vPx.y) / uFade.y, 0., 1.) : 1.;
  float a = texture(uTex, vUv).r * uQ * f * f * (3. - 2. * f);
  // un filo di grana: senza, una sfumatura così larga sul bianco farebbe le bande
  o = max(vec4(uCol * a, a) + vec4(vec3(hash(gl_FragCoord.xy, 6.) - .5), hash(gl_FragCoord.xy, 7.) - .5) / 255., 0.);
}`;

  // triangolo a tutto schermo (fondale e passaggi dell'alone)
  const TV = `#version 300 es
precision highp float;
layout(location=0) in vec2 aP;
out vec2 vUv;
void main(){ vUv = aP * .5 + .5; gl_Position = vec4(aP, 0., 1.); }`;
  const HASH = `
float hash(vec2 p, float s){
  uvec2 u = uvec2(p) + uvec2(uint(s) * 7919u, uint(s) * 104729u);
  uint h = u.x * 1664525u + u.y * 1013904223u;
  h ^= h >> 15; h *= 2246822519u; h ^= h >> 13; h *= 3266489917u; h ^= h >> 16;
  return float(h) * (1. / 4294967296.);
}`;
  // il fondale della versione blu: tre proposte, tutte con una luce dietro l'oggetto
  const BF = `#version 300 es
precision highp float;
uniform vec2 uRes, uLc;
uniform float uS, uA, uOn, uT, uPulse, uGrain;
uniform vec3 uW, uTint, uMl;
out vec4 o;
${LIGHTS}
${HASH}
vec3 c8(float r, float g, float b){ return vec3(r, g, b) * (1. / 255.); }
void main(){
  vec2 px = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y);
  vec2 uv = px / uRes;
  vec3 L = lights((px - uLc) / uS) * uOn * (1. + .22 * uPulse);
  vec3 col = vec3(0.);
  if (uW.x > .001) {
    // «notte»: blu notte in alto, una fascia cobalto all'altezza dell'oggetto, più scuro in basso; alone dietro l'oggetto
    vec3 c = mix(c8(5., 20., 62.), c8(4., 10., 33.), smoothstep(.0, 1., uv.y));
    float by = uv.y - .37;
    c = mix(c, c8(27., 62., 134.), exp(-by * by / (by < 0. ? .075 : .105)) * .92);
    c *= 1. - .40 * (1. - smoothstep(0., 1., length((uv - vec2(.08, .46)) / vec2(.62, .80))));
    c = mix(c, mix(c8(84., 132., 255.), uTint, .10), L.x * .36);
    col += c * uW.x;
  }
  if (uW.y > .001) {
    // «luce»: il blu del marchio, con un faro morbido dietro l'oggetto e gli angoli più scuri
    float v = length((uv - vec2(.56, .46)) * vec2(1., .92));
    vec3 c = mix(c8(32., 50., 98.), c8(14., 22., 54.), smoothstep(.22, .86, v) * .92);
    c = mix(c, mix(c8(58., 118., 236.), uTint, .08), L.y * .84);
    col += c * uW.y;
  }
  if (uW.z > .001) {
    // «fascio»: buio blu, attraversato da un fascio di luce in diagonale
    vec3 c = mix(c8(9., 20., 62.), c8(4., 9., 31.), smoothstep(.0, 1., uv.y * .9 + (1. - uv.x) * .18));
    c = mix(c, mix(c8(62., 128., 250.), uTint, .08), L.z * .74);
    c += c8(150., 190., 255.) * L.z * L.z * .11;
    col += c * uW.z;
  }
  // la luce del puntatore
  vec2 dm = (px - uMl.xy) / uS;
  col += c8(70., 120., 235.) * uMl.z * exp(-dot(dm, dm) / .06) * .17;
  float n = hash(gl_FragCoord.xy, 1.) + hash(gl_FragCoord.xy, 2.) - 1.;
  col += n * (1.1 + .9 * uGrain) / 255.;
  o = vec4(max(col, 0.) * uA, uA);
}`;
  // sfocatura in una direzione (nove campioni, letti con cinque letture)
  const KF = `#version 300 es
precision mediump float;
uniform sampler2D uTex;
uniform vec2 uD;
in vec2 vUv;
out vec4 o;
void main(){
  vec4 c = texture(uTex, vUv) * .227027;
  c += (texture(uTex, vUv + uD * 1.384615) + texture(uTex, vUv - uD * 1.384615)) * .316216;
  c += (texture(uTex, vUv + uD * 3.230769) + texture(uTex, vUv - uD * 3.230769)) * .070270;
  o = c;
}`;
  // l'alone: cinque sfocature sempre più larghe, sommate sopra la scena
  const CF = `#version 300 es
precision highp float;
uniform sampler2D u0, u1, u2, u3, u4;
uniform vec4 uGa;
uniform float uGb;
in vec2 vUv;
out vec4 o;
${HASH}
void main(){
  vec3 g = texture(u0, vUv).rgb * uGa.x + texture(u1, vUv).rgb * uGa.y + texture(u2, vUv).rgb * uGa.z + texture(u3, vUv).rgb * uGa.w + texture(u4, vUv).rgb * uGb;
  // dove la luce è tanta si comprime senza sbiancare: il colore della cipria resta
  float l = max(g.r, max(g.g, g.b));
  g *= (1. - exp(-l * 1.15)) / max(l * 1.15, 1e-4) ;
  g = max(g + (hash(gl_FragCoord.xy, 3.) - .5) / 255., 0.);
  o = vec4(g, 0.);
}`;

  // la nebbia di cipria della versione bianca: le stesse cinque sfocature dei granelli, ma al posto della luce una tinta leggera
  const MF = `#version 300 es
precision highp float;
uniform sampler2D u0, u1, u2, u3, u4;
uniform vec4 uGa;
uniform float uGb, uK, uPale, uAmt, uPa;
uniform vec2 uRes, uPc, uPr;
uniform vec3 uPt;
in vec2 vUv;
out vec4 o;
${HASH}
void main(){
  vec4 g = texture(u0, vUv) * uGa.x + texture(u1, vUv) * uGa.y + texture(u2, vUv) * uGa.z + texture(u3, vUv) * uGa.w + texture(u4, vUv) * uGb;
  vec3 c = mix(g.rgb / max(g.a, 1e-4), vec3(1.), uPale);       // il colore dei granelli lì intorno, schiarito
  float a = (1. - exp(-g.a * uK)) * uAmt;
  vec4 m = vec4(c * a, a);
  // uno sbuffo chiarissimo dietro la testa dell'oggetto, da dove la cipria esce: l'oggetto sta dentro la polvere, non davanti
  vec2 q = (vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) - uPc) / uPr;
  float pa = exp(-dot(q, q)) * uPa;
  m += vec4(mix(uPt, vec3(1.), uPale) * pa, pa) * (1. - m.a);
  o = max(m + vec4(vec3(hash(gl_FragCoord.xy, 4.) - .5), hash(gl_FragCoord.xy, 5.) - .5) / 255., 0.);
}`;

  // (ombre sul bianco) l'ombra dell'oggetto dai suoi puntini: i fogli sfocati, spostati e tinti. Larga = fogli 2 e 3, di contatto = fogli 0 e 1
  const WF = `#version 300 es
precision highp float;
uniform sampler2D u0, u1, u2, u3, uR;
uniform vec2 uRes;
uniform vec4 uOf, uAm, uMx, uMk;
uniform vec3 uCol;
in vec2 vUv;
out vec4 o;
${HASH}
// lineare finché i puntini sono fitti come nella foto, poi si ferma: un mucchio di puntini non fa un'ombra più scura dell'oggetto
float lim(float x){ x = max(x, 0.); return x / pow(1. + pow(x, 8.), .125); }
void main(){
  vec2 a = vUv - uOf.xy / uRes * vec2(1., -1.), b = vUv - uOf.zw / uRes * vec2(1., -1.);
  float sl = (texture(u2, a).r * uMx.x + texture(u3, a).r * uMx.y) * uAm.z;
  float sc = (texture(u0, b).r * uMx.z + texture(u1, b).r * uMx.w) * uAm.z;
  float x = 1. - (1. - lim(sl) * uAm.x) * (1. - lim(sc) * uAm.y);
  // l'oggetto copre la propria ombra: dove stanno i suoi puntini (anche prima che arrivi la foto) non se ne vede
  x *= 1. - uMk.z * smoothstep(uMk.x, uMk.y, texture(uR, vUv).g * uAm.z);
  // un filo di grana, solo dove c'è ombra: senza, una sfumatura così larga farebbe le bande
  vec4 n = vec4(vec3(hash(gl_FragCoord.xy, 6.) - .5), hash(gl_FragCoord.xy, 7.) - .5) / 255. * min(1., x * 60.);
  o = max(vec4(uCol * x, x) + n, 0.);
}`;

  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const eOut = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
  const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

  class Puntini {
    constructor(root) {
      this.root = root;
      this.scope = (CFG.scope && root.closest(CFG.scope)) || root;
      this.hero = (SEL.hero && this.scope.querySelector(SEL.hero)) || root;
      this.cv = root.querySelector(SEL.cv);
      this.off = false; this.stillFn = null; this.hideFn = null;
      this.cur = clamp(num('img', 0) | 0, 0, Math.max(0, PT_SCENES.length - 1));
      this.next = this.cur;
      this.pend = -1;
      this.p = 0; this.inn = 0; this.t = 0;
      this.t0 = 0; this.i0 = 0; this.holdAcc = 0;
      this.paused = Q.has('fermo');
      this.entered = false;
      this.theme = root.getAttribute('data-tema') === 'bianco' ? 1 : 0; this.themeTo = this.theme;
      // il fondale della versione blu (notte, luce, fascio); «piatto» è il blu a tinta unica di prima, per i confronti
      this.flat = root.getAttribute('data-fondo') === 'piatto';
      this.bg = Math.max(0, FONDI.indexOf(root.getAttribute('data-fondo'))); this.bgTo = this.bg;
      this.bgw = [0, 0, 0]; this.bgw[this.bg] = 1;
      this.lsh = { x: 0, y: 0 };
      this.lean = { x: 0, y: 0 };
      this.ml = { x: 0, y: 0, a: 0 };
      this.hv = { x: 0, y: 0, a: 0, vx: 0, vy: 0, hold: 0, lx: -9999, ly: 0 };
      this.G = null; this.G2 = null;
      this.rm = false;
      this.ms = { x: -9999, y: -9999, px: -9999, py: -9999, vx: 0, vy: 0, on: false, inside: false, ui: false, last: 0, imp: 0 };
      this.par = { x: 0, y: 0 };
      this.fld = null;
      this.dbg = { t: null, p: null, inn: null, ml: null, hv: null };
      this.raf = 0;
      this.ready = false;
    }

    // ── immagini: per ogni scena la foto dell'oggetto (ritagliata) e la mappa della cipria (colore a sinistra, densità a destra)
    async load() {
      const sc = [];
      const img = async (src) => { const im = new Image(); im.decoding = 'async'; im.src = src; await im.decode(); return im; };
      // le immagini si chiedono tutte insieme: da un sito vero, una dopo l'altra, l'ingresso partirebbe più tardi
      const all = PT_SCENES.map((it) => [img(it.pol.src), img(it.obj.src), it.obj.srcW ? img(it.obj.srcW) : null]);
      all.forEach((l) => l.forEach((p) => { if (p) p.catch(() => {}); }));
      for (let n = 0; n < PT_SCENES.length; n++) {
        const it = PT_SCENES[n];
        const s = { id: it.id, ar: it.ar, r: it.obj.r, o: it.o, a: it.a, s: it.s || 1, bottom: !!it.bottom, right: it.right || 0, cyk: it.cy || 0, cyt: it.cyt || 0, ent: it.ent || [0, 1], dxt: it.dxt || 0, gy: it.gy || 0, gx: it.gx || 0, tr: it.tr || 0, rim: it.rim || 0, tint: it.tint || null, tintW: it.tintW || null };
        const pim = await all[n][0];
        const w = pim.naturalWidth >> 1, h = pim.naturalHeight;
        let c = document.createElement('canvas'); c.width = w * 2; c.height = h;
        let x = c.getContext('2d', { willReadFrequently: true });
        x.drawImage(pim, 0, 0);
        const d = x.getImageData(0, 0, w * 2, h).data;
        const rgb = new Uint8Array(w * h * 3), den = new Uint8Array(w * h);
        for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
          const q = (j * w * 2 + i) * 4, o = j * w + i;
          rgb[o * 3] = d[q]; rgb[o * 3 + 1] = d[q + 1]; rgb[o * 3 + 2] = d[q + 2];
          den[o] = d[q + w * 4];
        }
        s.pol = { w: w, h: h, rgb: rgb, den: den };
        // l'oggetto: la foto intera per la scheda grafica e una copia ridotta da cui prendere i suoi puntini
        const oim = await all[n][1];
        s.oim = oim;
        const ow = Math.min(oim.naturalWidth, 420), oh = Math.round(oim.naturalHeight * ow / oim.naturalWidth);
        c = document.createElement('canvas'); c.width = ow; c.height = oh;
        x = c.getContext('2d', { willReadFrequently: true });
        x.imageSmoothingQuality = 'high';
        x.drawImage(oim, 0, 0, ow, oh);
        s.opx = { w: ow, h: oh, d: x.getImageData(0, 0, ow, oh).data };
        if (it.obj.srcW) {
          // lo stesso oggetto preparato per il fondo bianco (vetro e bianchi cambiano)
          s.oimW = await all[n][2];
          x.clearRect(0, 0, ow, oh); x.drawImage(s.oimW, 0, 0, ow, oh);
          s.opxW = { w: ow, h: oh, d: x.getImageData(0, 0, ow, oh).data };
        }
        s.tw = oim.naturalWidth;
        // (la sagoma sfocata serve solo se l'ombra non la proiettano i puntini: altrimenti non si calcola)
        const sil = !(PAR.wsp > 0 && (PAR.wsh > 0 || PAR.wc > 0));
        s.shw = sil ? this.mkShadow(oim, s, PAR.wsb) : null;
        s.shw2 = sil && PAR.wc > 0 ? this.mkShadow(oim, s, PAR.wcb) : null;
        sc.push(s);
      }
      this.sc = sc;
    }

    // l'ombra morbida dell'oggetto (versione bianca): la sua sagoma in piccolo, sfocata con tre medie mobili (quasi una gaussiana)
    mkShadow(im, s, blur) {
      blur = blur || .034;
      const rw = (s.r[2] - s.r[0]) * s.s, rh = (s.r[3] - s.r[1]) * s.s;
      const SW = clamp(Math.round(8.2 * rw / (blur * .85)), 72, 300), SH = Math.max(8, Math.min(1500, Math.round(SW * rh / rw)));
      const rb = Math.max(1, Math.round(blur / rw * SW * .85)), P = rb * 3 + 2;         // sfocatura larga (il 3,4% dell'altezza della foto): un'ombra d'ambiente, non il bordo di un adesivo
      const w = SW + P * 2, h = SH + P * 2;
      const c = document.createElement('canvas'); c.width = w; c.height = h;
      const x = c.getContext('2d', { willReadFrequently: true });
      x.imageSmoothingQuality = 'high';
      x.drawImage(im, P, P, SW, SH);
      const d = x.getImageData(0, 0, w, h).data, n = w * h, k = 1 / (2 * rb + 1);
      const a = new Float32Array(n), b = new Float32Array(n);
      for (let i = 0; i < n; i++) a[i] = d[i * 4 + 3] / 255;
      for (let pass = 0; pass < 3; pass++) {
        for (let j = 0; j < h; j++) {
          const o = j * w; let acc = 0;
          for (let i = -rb; i <= rb; i++) acc += a[o + clamp(i, 0, w - 1)];
          for (let i = 0; i < w; i++) { b[o + i] = acc * k; acc += a[o + Math.min(w - 1, i + rb + 1)] - a[o + Math.max(0, i - rb)]; }
        }
        for (let i = 0; i < w; i++) {
          let acc = 0;
          for (let j = -rb; j <= rb; j++) acc += b[clamp(j, 0, h - 1) * w + i];
          for (let j = 0; j < h; j++) { a[j * w + i] = acc * k; acc += b[Math.min(h - 1, j + rb + 1) * w + i] - b[Math.max(0, j - rb) * w + i]; }
        }
      }
      const out = new Uint8Array(n);
      for (let i = 0; i < n; i++) out[i] = Math.round(clamp(a[i], 0, 1) * 255);
      return { w: w, h: h, d: out, px: P / SW * rw, py: P / SH * rh };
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
      try { this.P = prog(VS, FS); this.Qp = prog(QV, QF); this.Bp = prog(TV, BF); this.Kp = prog(TV, KF); this.Cp = prog(TV, CF); this.Mp = prog(TV, MF); this.Sp = prog(QV, SF); this.Wp = prog(TV, WF); } catch (e) { if (window.console) console.warn('Puntini: ' + e.message); return false; }
      gl.disable(gl.DEPTH_TEST); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.clearColor(0, 0, 0, 0);
      this.gl = gl;
      // l'alone si calcola su immagini piccole: a mezzi toni fini se la scheda lo permette, altrimenti a 8 bit
      const hf = gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float');
      this.gfmt = hf ? { i: gl.RGBA16F, t: gl.HALF_FLOAT, k: 1 } : { i: gl.RGBA8, t: gl.UNSIGNED_BYTE, k: .5 };
      this.G = null; this.G2 = null;
      this.bufT = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.bufT); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
      this.bufR = gl.createBuffer();
      this.bufQ = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.bufQ); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
      this.bufs = [];
      this.ftex = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, this.ftex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      // le foto degli oggetti
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      const mkTex = (im) => {
        const t = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        return t;
      };
      this.sc.forEach((s) => { s.tex = mkTex(s.oim); s.texW = s.oimW ? mkTex(s.oimW) : null; });
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
      // le ombre degli oggetti
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      this.sc.forEach((s) => {
        const up = (S) => {
          const tx = gl.createTexture();
          gl.bindTexture(gl.TEXTURE_2D, tx);
          gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, S.w, S.h, 0, gl.RED, gl.UNSIGNED_BYTE, S.d);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
          gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
          return tx;
        };
        s.shT = s.shw ? up(s.shw) : null; s.shT2 = s.shw2 ? up(s.shw2) : null;
      });
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
      if (!this._ev) {
        this._ev = true;
        this.cv.addEventListener('webglcontextlost', (ev) => { ev.preventDefault(); this.lost = true; });
        this.cv.addEventListener('webglcontextrestored', () => { this.lost = false; if (this.glInit()) this.build(); });
      }
      return true;
    }

    // ── i fogli dell'ombra dell'oggetto (solo bianco, con le ombre accese): gli stessi cinque dell'alone, a parte
    shInit(W, H) {
      const gl = this.gl, g = this.G; this.G = this.G2 || null;
      gl.activeTexture(gl.TEXTURE7);
      if (this.G2 && this.G2.raw) { gl.deleteTexture(this.G2.raw.t); gl.deleteFramebuffer(this.G2.raw.f); }
      this.glowInit(W, H);
      const G = this.G2 = this.G, L = this.L; this.G = g;
      // il foglio non sfocato: dice dove sta l'oggetto in questo momento, per coprire la sua ombra
      { const t = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texImage2D(gl.TEXTURE_2D, 0, this.gfmt.i, G.lv[0].w, G.lv[0].h, 0, gl.RGBA, this.gfmt.t, null);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        G.raw = { t: t, f: f }; }
      // quanto vale nel foglio l'interno dell'oggetto a riposo (puntini fitti come la foto, a nido d'ape): serve a riportarlo a 1
      const st = this.opitch * L.fh * L.dpr * 1.55 * G.ps, sz = Math.max(st, 1.7), al = st < 1.7 ? st * st / 2.89 : 1;
      const vK = (sz + 1) / 1.25, r0 = Math.max(0, .5 - 1 / vK);
      const I = 2 * Math.PI * (r0 * r0 / 2 + vK * (1 / 48 - .25 * r0 * r0 + r0 * r0 * r0 / 3));
      const op = this.opitch * L.fh * L.dpr * G.ps;
      G.c0 = Math.max(.05, this.gfmt.k * al * (sz + 1) * (sz + 1) * I * 1.1547 / (op * op));
    }
    // ── alone di luce dei granelli (solo versione blu): cinque immagini sempre più piccole, due per misura
    glowInit(W, H) {
      const gl = this.gl, L = this.L;
      if (this.G) this.G.lv.forEach((l) => { gl.deleteTexture(l.ta); gl.deleteTexture(l.tb); gl.deleteFramebuffer(l.fa); gl.deleteFramebuffer(l.fb); });
      const mk = (w, h, f) => {
        const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texImage2D(gl.TEXTURE_2D, 0, f.i, w, h, 0, gl.RGBA, f.t, null);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        const fb = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
        return { t: t, f: fb, ok: gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE };
      };
      // un punto dell'alone vale circa 2 px a schermo su un'apertura alta 900: così l'alone cresce con la figura
      const texel = clamp(L.fh / 460, 1.2, 4) * L.dpr;
      let w = Math.max(16, Math.round(W / texel)), h = Math.max(16, Math.round(H / texel));
      const probe = mk(4, 4, this.gfmt);
      if (!probe.ok) this.gfmt = { i: gl.RGBA8, t: gl.UNSIGNED_BYTE, k: .5 };
      gl.deleteTexture(probe.t); gl.deleteFramebuffer(probe.f);
      const lv = [];
      for (let k = 0; k < 5; k++) {
        const a = mk(w, h, this.gfmt), b = mk(w, h, this.gfmt);
        lv.push({ w: w, h: h, ta: a.t, fa: a.f, tb: b.t, fb: b.f });
        w = Math.max(4, Math.ceil(w / 2)); h = Math.max(4, Math.ceil(h / 2));
      }
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      this.G = { W: W, H: H, fh: L.fh, lv: lv, ps: lv[0].w / W };
    }

    // ── misure: dove sta la figura nell'apertura. L'unità è l'altezza della foto (fh), l'origine è il centro dell'oggetto.
    layout() {
      const hb = this.hero.getBoundingClientRect();
      const W = hb.width, H = hb.height;
      const tall = W < 860;
      let cx, cy, fh;
      const tx = this.scope.querySelector(SEL.txt), ct = this.scope.querySelector(SEL.cta);
      if (tall) {
        // telefono: il testo sta in alto, l'oggetto occupa tutto lo spazio fra il testo e i pulsanti
        const top = tx ? tx.getBoundingClientRect().bottom - hb.top : H * .3;
        const bot = ct ? ct.getBoundingClientRect().top - hb.top : H * .86;
        const zone = Math.max(120, bot - top);
        fh = clamp(Math.min(zone * 1.42, W * 1.7), 260, 980);
        cx = W * .54; cy = top + zone * .5;
        this.gate = { x: -1, y: top };
        this.zone = { top: top, bot: bot };
      } else {
        let tr = 0;
        this.scope.querySelectorAll(SEL.lines).forEach((el) => { tr = Math.max(tr, el.getBoundingClientRect().right - hb.left); });
        if (!tr) tr = W * .42;
        // dove la nuvola deve fermarsi: alla fine del testo più largo, compresa la riga piccola sopra il titolo
        // (sugli schermi stretti è lei la più lunga). La misura della figura continua a dipendere solo da titolo e paragrafo.
        let gx = tr;
        const oc = this.scope.querySelector(SEL.oc);
        if (oc && document.createRange) { const rg = document.createRange(); rg.selectNodeContents(oc); const rr = rg.getBoundingClientRect(); if (rr.width > 0) gx = Math.max(gx, rr.right - hb.left); }
        this.gate = { x: gx, y: -1 };
        cx = W * .715;
        // la nuvola arriva a circa mezza altezza a sinistra dell'oggetto: non deve finire sopra il titolo
        fh = Math.min(H * 1.02, (cx - tr + W * .03) / .47, 1500);
        fh = Math.max(fh, Math.min(H * .78, 520));
        cy = H * .52;
      }
      const dpr = clamp(window.devicePixelRatio || 1, 1, 2);
      let sc = dpr;
      const maxPx = 5.2e6;
      if (W * H * sc * sc > maxPx) sc = Math.sqrt(maxPx / (W * H));
      this.L = { W: W, H: H, cx: cx, cy: cy, fh: fh, dpr: sc, tall: tall };
      const cw = Math.max(2, Math.round(W * sc)), ch = Math.max(2, Math.round(H * sc));
      if (this.cv.width !== cw || this.cv.height !== ch) { this.cv.width = cw; this.cv.height = ch; }
      return this.L;
    }
    // dove mettere il centro di una scena: gli oggetti che escono dal fondo della foto (il manico) si appoggiano al fondo dell'apertura
    place(s) {
      const L = this.L;
      let cy = L.cy;
      if (s.bottom && !L.tall) cy = L.H - (1 - s.a[1]) * s.s * L.fh + Math.max(L.fh * .016, (L.fh * s.s - L.H) * .5);
      // sul telefono la testa dell'oggetto sta nella parte alta dello spazio libero, il manico scende e sfuma prima dei pulsanti
      else if (s.bottom && L.tall && this.zone) cy = this.zone.top + (this.zone.bot - this.zone.top) * .34 + (s.a[1] - s.o[1]) * s.s * L.fh;
      // gli oggetti che escono dal lato destro della foto (il manico in diagonale) si agganciano al lato destro dell'apertura:
      // l'ultimo tratto della foto, dove l'inquadratura taglia il manico, resta fuori
      if (s.right) {
        const cx = L.W - ((1 - s.right) * s.ar - s.a[0]) * s.s * L.fh;
        cy = L.tall && this.zone ? this.zone.top + (this.zone.bot - this.zone.top) * (s.cyt || .56) : L.H * (s.cyk || .62);
        return { cx: cx, cy: cy };
      }
      // sul telefono un oggetto può stare un poco più a destra (lo spruzzo del profumo ha bisogno di spazio a sinistra)
      return { cx: L.cx + (L.tall ? s.dxt * L.W : 0), cy: cy };
    }

    // ── il puntatore è sopra l'oggetto in scena? Si guarda la sagoma della foto (la copia ridotta da cui nascono i suoi puntini),
    //    allargata di un margine: così anche un manico sottile si prende facilmente
    over(x, y) {
      const L = this.L, s = this.sc[this.cur], pl = this.place(s), O = s.opx, OW = s.opxW;
      const x0 = pl.cx + (s.r[0] - s.a[0]) * s.s * L.fh, y0 = pl.cy + (s.r[1] - s.a[1]) * s.s * L.fh;
      const w = (s.r[2] - s.r[0]) * s.s * L.fh, h = (s.r[3] - s.r[1]) * s.s * L.fh, mg = PAR.hm;
      for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
        const u = (x + i * mg - x0) / w, v = (y + j * mg - y0) / h;
        if (u < 0 || u >= 1 || v < 0 || v >= 1) continue;
        const q = (((v * O.h) | 0) * O.w + ((u * O.w) | 0)) * 4 + 3;
        if (O.d[q] > 64 || (OW && OW.d[q] > 64)) return true;
      }
      return false;
    }

    // ── i puntini della nuvola di una scena: griglia a nido d'ape molto mossa, più rada dove la cipria è poca
    sampleCloud(s, pitch, rnd) {
      const P = s.pol, W = P.w, H = P.h, rgb = P.rgb, den = P.den, ar = s.ar, k = s.s;
      const L = this.L, pl = this.place(s), G = this.gate || { x: -1, y: -1 };
      const dx = pitch / k, dy = pitch * .8660254 / k;
      const rows = Math.ceil(1 / dy) + 1, cols = Math.ceil(ar / dx) + 1;
      const pos = [], col = [], colW = [], tint = s.tint, tintW = s.tintW || s.tint;
      for (let j = 0; j < rows; j++) {
        const off = (j & 1) ? .5 : 0;
        for (let i = 0; i < cols; i++) {
          const u = (i + off + (rnd() - .5) * PAR.jit) * dx / ar, v = (j + .5 + (rnd() - .5) * PAR.jit) * dy;
          const r1 = rnd(), r2 = rnd();
          if (u < 0 || u >= 1 || v < 0 || v >= 1) continue;
          const fx = u * W - .5, fy = v * H - .5;
          const x0 = clamp(fx | 0, 0, W - 1), y0 = clamp(fy | 0, 0, H - 1), x1 = Math.min(x0 + 1, W - 1), y1 = Math.min(y0 + 1, H - 1);
          const ax = clamp(fx - x0, 0, 1), ay = clamp(fy - y0, 0, 1);
          const i00 = y0 * W + x0, i10 = y0 * W + x1, i01 = y1 * W + x0, i11 = y1 * W + x1;
          const w00 = (1 - ax) * (1 - ay), w10 = ax * (1 - ay), w01 = (1 - ax) * ay, w11 = ax * ay;
          let D = (den[i00] * w00 + den[i10] * w10 + den[i01] * w01 + den[i11] * w11) / 255;
          const qx = (u * ar - s.a[0]) * k, qy = (v - s.a[1]) * k;
          // la nuvola si dirada prima di arrivare sul testo
          if (G.x >= 0) D *= sstep(G.x - 40 + s.gx, G.x + 60 + s.gx, pl.cx + qx * L.fh);
          // (sul telefono una nuvola che sale verso il testo si ferma un poco più in basso: s.gy, in px)
          if (G.y >= 0) D *= sstep(G.y - 46 + s.gy, G.y + 30 + s.gy, pl.cy + qy * L.fh);
          if (D < .01 || r1 > Math.pow(D, .78) * 1.1 * PAR.gain) continue;
          pos.push(qx, qy);
          let r = rgb[i00 * 3] * w00 + rgb[i10 * 3] * w10 + rgb[i01 * 3] * w01 + rgb[i11 * 3] * w11,
            g = rgb[i00 * 3 + 1] * w00 + rgb[i10 * 3 + 1] * w10 + rgb[i01 * 3 + 1] * w01 + rgb[i11 * 3 + 1] * w11,
            b = rgb[i00 * 3 + 2] * w00 + rgb[i10 * 3 + 2] * w10 + rgb[i01 * 3 + 2] * w01 + rgb[i11 * 3 + 2] * w11;
          const l0 = (r * .3 + g * .5 + b * .2) / 255, tt = clamp(l0 * 1.25 - .1, 0, 1);
          // ogni granello un poco più chiaro o più scuro, come la polvere vera sotto la luce
          const lv = .82 + r2 * .36 + (r2 > .9 ? .25 : 0), dd = Math.min(127, Math.round(D * 127));
          const put = (arr, tn) => {
            let R = r, G = g, B = b;
            if (tn) { R = tn[0][0] + (tn[1][0] - tn[0][0]) * tt; G = tn[0][1] + (tn[1][1] - tn[0][1]) * tt; B = tn[0][2] + (tn[1][2] - tn[0][2]) * tt; }
            arr.push(Math.min(255, R * lv), Math.min(255, G * lv + (r2 > .9 ? 14 : 0)), Math.min(255, B * lv + (r2 > .9 ? 10 : 0)), dd);
          };
          put(col, tint); put(colW, tintW);
        }
      }
      return { n: pos.length >> 1, pos: pos, col: col, colW: colW };
    }
    // ── i puntini dell'oggetto: fitti, coprono la foto (servono solo nei cambi, quando l'oggetto si sgrana)
    sampleObj(s, pitch, rnd) {
      const O = s.opx, W = O.w, H = O.h, d = O.d, r = s.r, k = s.s, dW = s.opxW ? s.opxW.d : d;
      const rw = r[2] - r[0], rh = r[3] - r[1];
      const dx = pitch / k, dy = pitch * .8660254 / k;
      const rows = Math.ceil(rh / dy) + 1, cols = Math.ceil(rw / dx) + 1;
      const pos = [], col = [], colW = [];
      for (let j = 0; j < rows; j++) {
        const off = (j & 1) ? .5 : 0;
        for (let i = 0; i < cols; i++) {
          const x = (i + off + (rnd() - .5) * .5) * dx, y = (j + .5 + (rnd() - .5) * .5) * dy;
          const r1 = rnd();
          if (x < 0 || x >= rw || y < 0 || y >= rh) continue;
          const px = clamp((x / rw * W) | 0, 0, W - 1), py = clamp((y / rh * H) | 0, 0, H - 1), q = (py * W + px) * 4;
          const a = d[q + 3] / 255, aW = dW[q + 3] / 255, am = Math.max(a, aW);
          if (am < .12 || r1 > am * 1.6) continue;
          pos.push((r[0] + x - s.a[0]) * k, (r[1] + y - s.a[1]) * k);
          col.push(d[q], d[q + 1], d[q + 2], 128 + Math.round(clamp(a * 1.15, 0, 1) * 127));
          colW.push(dW[q], dW[q + 1], dW[q + 2], 128 + Math.round(clamp(aW * 1.15, 0, 1) * 127));
        }
      }
      return { n: pos.length >> 1, pos: pos, col: col, colW: colW };
    }

    // ── costruisce i puntini di tutte le scene. Due strati: quelli dietro l'oggetto e quelli davanti (con i puntini dell'oggetto).
    //    In ogni strato sono ordinati per zona: così nel cambio ogni puntino resta più o meno dove si trovava.
    build() {
      const L = this.L, gl = this.gl;
      let pitch = PAR.pitch * (L.tall ? .9 : 1) / L.fh;
      const opitch = PAR.opitch * (L.tall ? .9 : 1) / L.fh;
      let seed = 1234567;
      const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
      let sets = null;
      for (let tr = 0; tr < 4; tr++) {
        seed = 1234567;
        sets = this.sc.map((s) => {
          const c = this.sampleCloud(s, pitch, rnd), o = this.sampleObj(s, opitch, rnd);
          // quali granelli della nuvola passano davanti all'oggetto
          const bk = { pos: [], col: [], colW: [] }, fr = { pos: o.pos.slice(), col: o.col.slice(), colW: o.colW.slice() };
          for (let i = 0; i < c.n; i++) {
            const t = rnd() < PAR.front ? fr : bk;
            t.pos.push(c.pos[i * 2], c.pos[i * 2 + 1]); t.col.push(c.col[i * 4], c.col[i * 4 + 1], c.col[i * 4 + 2], c.col[i * 4 + 3]);
            t.colW.push(c.colW[i * 4], c.colW[i * 4 + 1], c.colW[i * 4 + 2], c.colW[i * 4 + 3]);
          }
          return { bk: bk, fr: fr, nc: c.n, no: o.n };
        });
        const mx = Math.max.apply(null, sets.map((s) => (s.bk.pos.length + s.fr.pos.length) >> 1));
        if (mx <= PAR.maxN) break;
        pitch *= Math.sqrt(mx / PAR.maxN) * 1.03;
      }
      const nB = Math.max.apply(null, sets.map((s) => s.bk.pos.length >> 1));
      const nF = Math.max.apply(null, sets.map((s) => s.fr.pos.length >> 1));
      const M = Math.round(clamp(L.W * L.H / 3000, 140, 520));     // pulviscolo
      const N = M + nB + nF;
      this.N = N; this.M = M; this.nB = nB; this.nF = nF; this.pitch = pitch; this.opitch = opitch;
      this.counts = sets.map((s) => ({ cloud: s.nc, obj: s.no }));
      const mean = (c) => {
        const n = c.length >> 2; let r = 0, g = 0, b = 0;
        for (let i = 0; i < n; i += 7) { r += c[i * 4]; g += c[i * 4 + 1]; b += c[i * 4 + 2]; }
        const k = Math.max(1, Math.ceil(n / 7)) * 255;
        return n ? [r / k, g / k, b / k] : [.5, .6, 1];
      };
      this.tints = sets.map((s) => mean(s.bk.col));
      this.tintsW = sets.map((s) => mean(s.bk.colW));
      const order = (src, K) => {
        // riempie fino a K con granelli nascosti (compaiono solo in volo), poi ordina a strisce: dall'alto in basso, e in ogni striscia da sinistra a destra
        const n = src.pos.length >> 1;
        const px = new Float32Array(K), py = new Float32Array(K), cc = new Uint8Array(K * 4), cw = new Uint8Array(K * 4);
        for (let i = 0; i < n; i++) { px[i] = src.pos[i * 2]; py[i] = src.pos[i * 2 + 1]; for (let q = 0; q < 4; q++) { cc[i * 4 + q] = src.col[i * 4 + q]; cw[i * 4 + q] = src.colW[i * 4 + q]; } }
        for (let i = n; i < K; i++) { const j = n ? (rnd() * n) | 0 : 0; px[i] = (n ? px[j] : 0) + (rnd() - .5) * pitch * 3; py[i] = (n ? py[j] : 0) + (rnd() - .5) * pitch * 3; for (let q = 0; q < 3; q++) { cc[i * 4 + q] = cc[j * 4 + q]; cw[i * 4 + q] = cw[j * 4 + q]; } cc[i * 4 + 3] = 0; cw[i * 4 + 3] = 0; }
        const S = Math.max(4, Math.round(Math.sqrt(K) * .9)), LEN = Math.ceil(K / S);
        const idx = new Uint32Array(K);
        const ord = Array.from({ length: K }, (_, i) => i).sort((a, b) => py[a] - py[b]);
        for (let k = 0; k < S; k++) {
          const part = ord.slice(k * LEN, Math.min(K, (k + 1) * LEN)).sort((a, b) => px[a] - px[b]);
          for (let i = 0; i < part.length; i++) idx[k * LEN + i] = part[i];
        }
        return { px: px, py: py, cc: cc, cw: cw, idx: idx };
      };
      this.data = sets.map((s) => {
        const pos = new Float32Array(N * 2), col = new Uint8Array(N * 4), colW = new Uint8Array(N * 4);
        const put = (o, K, at) => {
          for (let i = 0; i < K; i++) { const j = o.idx[i], t = at + i; pos[t * 2] = o.px[j]; pos[t * 2 + 1] = o.py[j]; for (let q = 0; q < 4; q++) { col[t * 4 + q] = o.cc[j * 4 + q]; colW[t * 4 + q] = o.cw[j * 4 + q]; } }
        };
        const B = order(s.bk, nB), F = order(s.fr, nF);
        put(B, nB, M); put(F, nF, M + nB);
        // il pulviscolo prende i colori più chiari della nuvola
        const nb = s.bk.pos.length >> 1;
        for (let i = 0; i < M; i++) {
          let best = 0, bl = -1;
          for (let t = 0; t < 5 && nb; t++) { const j = (rnd() * nb) | 0; const l = s.bk.col[j * 4] + s.bk.col[j * 4 + 1] + s.bk.col[j * 4 + 2]; if (l > bl) { bl = l; best = j; } }
          for (let q = 0; q < 3; q++) { col[i * 4 + q] = s.bk.col[best * 4 + q]; colW[i * 4 + q] = s.bk.colW[best * 4 + q]; }
          col[i * 4 + 3] = 100; colW[i * 4 + 3] = 100;
        }
        return { pos: pos, col: col, colW: colW };
      });
      // quattro numeri a caso per puntino, uguali per tutte le scene
      const R = new Float32Array(N * 4);
      let s2 = 987654321; const r2 = () => { s2 = (s2 * 1664525 + 1013904223) >>> 0; return s2 / 4294967296; };
      for (let i = 0; i < N; i++) { R[i * 4] = r2() + (i < M ? 2 : 0); R[i * 4 + 1] = r2(); R[i * 4 + 2] = r2(); R[i * 4 + 3] = r2(); }
      if (gl) {
        gl.bindBuffer(gl.ARRAY_BUFFER, this.bufR); gl.bufferData(gl.ARRAY_BUFFER, R, gl.STATIC_DRAW);
        this.data.forEach((d, i) => {
          const b = this.bufs[i] || (this.bufs[i] = { pos: gl.createBuffer(), col: gl.createBuffer(), colW: gl.createBuffer() });
          gl.bindBuffer(gl.ARRAY_BUFFER, b.pos); gl.bufferData(gl.ARRAY_BUFFER, d.pos, gl.STATIC_DRAW);
          gl.bindBuffer(gl.ARRAY_BUFFER, b.col); gl.bufferData(gl.ARRAY_BUFFER, d.col, gl.STATIC_DRAW);
          gl.bindBuffer(gl.ARRAY_BUFFER, b.colW); gl.bufferData(gl.ARRAY_BUFFER, d.colW, gl.STATIC_DRAW);
        });
      }
      this.fieldInit();
    }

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

    // ── tempo e stati
    start() {
      const now = performance.now();
      this.rm = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) || !!(this.stillFn && this.stillFn());
      if (this.rm || Q.has('still')) { this.inn = 1; this.entered = true; this.root.setAttribute('data-in', 'done'); }
      else this.warm = 2;
      this.ready = true;
      this.draw();
      this.run(true);
    }
    run(on) {
      if (on && !this.raf) { this.last = 0; this.raf = requestAnimationFrame((t) => this.frame(t)); }
      else if (!on && this.raf) { cancelAnimationFrame(this.raf); this.raf = 0; }
    }
    go(j) {
      const n = this.sc.length;
      j = ((j % n) + n) % n;
      if (this.t0) { this.pend = j; return; }
      if (j === this.cur) return;
      this.next = j;
      if (this.rm || !this.gl) { this.cur = j; this.p = 0; this.sync(); if (this.gl) this.draw(); else this.draw2d(); return; }
      this.t0 = performance.now();
      this.sync();
    }
    setPaused(v) { this.paused = v; this.sync(); }
    setTheme(name, fondo) {
      this.themeTo = name === 'bianco' ? 1 : 0;
      this.root.setAttribute('data-tema', name);
      if (name !== 'bianco' && fondo) {
        this.flat = fondo === 'piatto';
        this.bgTo = Math.max(0, FONDI.indexOf(fondo));
        this.root.setAttribute('data-fondo', fondo);
        // dal bianco si arriva direttamente sul fondale scelto, senza passare per quello di prima
        if (this.theme > .98 || this.rm || !this.ready) { this.bg = this.bgTo; this.bgw = [0, 0, 0]; this.bgw[this.bg] = 1; }
      }
      if (this.rm || !this.gl) { this.theme = this.themeTo; if (this.gl) this.draw(); else if (this.data) this.draw2d(); }
    }
    sync() { if (this.onState) this.onState(this); }

    frame(now) {
      this.raf = requestAnimationFrame((t) => this.frame(t));
      if (!this.ready || this.lost) return;
      // fuori dallo schermo o coperta da un'altra sezione: niente disegno (il tempo riparte da dove era)
      if (this.off || (this.hideFn && this.hideFn())) { this.last = 0; this.hv.a = this.hv.hold = 0; this.hv.lx = -9999; return; }
      const dt = this.last ? Math.min(.05, (now - this.last) / 1000) : .016;
      this.last = now;
      this.t += dt;
      if (this.warm) { if (--this.warm === 0) { this.i0 = now + 120; this.root.setAttribute('data-in', 'go'); } }
      if (this.i0) {
        const x = (now - this.i0) / PAR.enter;
        if (x >= 1) { this.inn = 1; this.i0 = 0; this.entered = true; this.holdAcc = 0; this.root.setAttribute('data-in', 'done'); this.sync(); }
        else this.inn = Math.max(0, x);
      }
      if (this.t0) {
        const x = (now - this.t0) / PAR.change;
        if (x >= 1) {
          this.cur = this.next; this.p = 0; this.t0 = 0; this.holdAcc = 0;
          if (this.pend >= 0 && this.pend !== this.cur) { const j = this.pend; this.pend = -1; this.go(j); } else { this.pend = -1; this.sync(); }
        } else this.p = x;
      } else if (this.entered && !this.paused && !this.rm && this.sc.length > 1) {
        this.holdAcc += dt * 1000;
        if (this.holdAcc >= PAR.hold) this.go(this.cur + 1);
      }
      if (this.onTick) this.onTick(this.t0 ? 1 : clamp(this.holdAcc / PAR.hold, 0, 1));
      if (this.theme !== this.themeTo) { const s = Math.sign(this.themeTo - this.theme); this.theme = clamp(this.theme + s * dt / .6, 0, 1); if ((this.themeTo - this.theme) * s <= 0) this.theme = this.themeTo; }
      if (this.bg !== this.bgTo || this.bgw[this.bgTo] < 1) {
        const st = dt / .7;
        for (let i = 0; i < 3; i++) this.bgw[i] = clamp(this.bgw[i] + (i === this.bgTo ? st : -st), 0, 1);
        if (this.bgw[this.bgTo] >= 1) { this.bg = this.bgTo; this.bgw = [0, 0, 0]; this.bgw[this.bg] = 1; }
      }
      const m = this.ms, L = this.L;
      if (m.on) {
        if (m.px < -9000) { m.px = m.x; m.py = m.y; }
        const ivx = (m.x - m.px) / dt, ivy = (m.y - m.py) / dt;
        m.vx += (ivx - m.vx) * .35; m.vy += (ivy - m.vy) * .35;
        m.px = m.x; m.py = m.y;
        if (now - m.last > 1500) m.on = false;
      } else { m.vx = m.vy = 0; m.px = -9999; }
      // profondità: la scena segue appena il puntatore
      const tx = m.x > -9000 && this.entered ? clamp((m.x / L.W - .5) * 2, -1, 1) : 0, ty = m.y > -9000 && this.entered ? clamp((m.y / L.H - .5) * 2, -1, 1) : 0;
      this.par.x += (-tx * L.fh * .009 - this.par.x) * Math.min(1, dt * 3.2);
      this.par.y += (-ty * L.fh * .006 - this.par.y) * Math.min(1, dt * 3.2);
      this.lean.x += (tx - this.lean.x) * Math.min(1, dt * 2.2);
      this.lean.y += (ty - this.lean.y) * Math.min(1, dt * 2.2);
      // (ombre sul bianco) la luce delle ombre segue il puntatore da subito, non solo a ingresso finito: a oggetto composto la sua ombra è già al suo posto
      { const sx = m.x > -9000 ? clamp((m.x / L.W - .5) * 2, -1, 1) : 0, sy = m.x > -9000 ? clamp((m.y / L.H - .5) * 2, -1, 1) : 0, sk = Math.min(1, dt * 2.2);
        this.lsh.x += (sx - this.lsh.x) * sk; this.lsh.y += (sy - this.lsh.y) * sk; }
      // la luce del puntatore: lo segue con un filo di ritardo, si accende quando entra nell'apertura e si spegne quando esce
      const ML = this.ml, inside = m.inside && this.entered && m.x > -9000;
      if (inside && ML.a < .02) { ML.x = m.x; ML.y = m.y; }
      else if (inside) { ML.x += (m.x - ML.x) * Math.min(1, dt * 9); ML.y += (m.y - ML.y) * Math.min(1, dt * 9); }
      ML.a = clamp(ML.a + (inside ? dt / .45 : -dt / .8), 0, 1);
      // il puntatore sopra l'oggetto: la zona sgranata si apre subito dove lo tocca e lo segue con un filo di ritardo; resta
      // aperta un attimo dopo l'ultimo contatto e poi si richiude, lì dov'era (anche quando parte un cambio: lì l'oggetto si
      // sgrana tutto per conto suo). Se il puntatore passa di corsa, fra un fotogramma e l'altro può saltare l'oggetto:
      // si guarda tutto il tratto percorso, e la zona si apre nel punto in cui l'ha attraversato
      const HV = this.hv, act = PAR.hv > 0 && inside && !m.ui && !this.t0;
      let hit = null;
      if (act) {
        if (this.over(m.x, m.y)) hit = [m.x, m.y];
        else if (HV.lx > -9000) {
          const sx = m.x - HV.lx, sy = m.y - HV.ly, n = Math.min(40, Math.ceil(Math.hypot(sx, sy) / 10));
          for (let i = n - 1; i > 0 && !hit; i--) { const x = HV.lx + sx * i / n, y = HV.ly + sy * i / n; if (this.over(x, y)) hit = [x, y]; }
        }
      }
      HV.lx = inside ? m.x : -9999; HV.ly = m.y;
      if (hit) {
        if (HV.a <= 0) { HV.x = hit[0]; HV.y = hit[1]; HV.vx = HV.vy = 0; }
        else { const k = Math.min(1, dt * PAR.hfo); HV.x += (hit[0] - HV.x) * k; HV.y += (hit[1] - HV.y) * k; }
        HV.hold = PAR.hh;
      } else HV.hold = this.t0 ? 0 : Math.max(0, HV.hold - dt);
      HV.a = clamp(HV.a + (hit || HV.hold > 0 ? dt / PAR.hin : -dt / PAR.hout), 0, 1);
      HV.vx += ((m.on ? m.vx : 0) - HV.vx) * Math.min(1, dt * 5); HV.vy += ((m.on ? m.vy : 0) - HV.vy) * Math.min(1, dt * 5);
      this.fieldStep(dt);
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
      const plA = this.place(sA), plB = this.place(sB);
      // il centro si sposta da una scena all'altra durante il cambio (di solito coincidono)
      const mixp = sstep(.2, .8, p);
      const bob = live ? Math.sin(t * .62) * L.fh * .005 : 0;
      const cx = plA.cx + (plB.cx - plA.cx) * mixp, cy0 = plA.cy + (plB.cy - plA.cy) * mixp, cy = cy0 + bob;
      const parx = this.par.x * dpr * live, pary = this.par.y * dpr * live;
      // la foto dell'oggetto lascia il posto ai suoi puntini all'inizio del cambio e torna alla fine;
      // all'ingresso arriva quando i puntini che la compongono sono al loro posto
      // (eoe = a che punto dell'ingresso tutti i puntini sono al loro posto)
      const eo = PAR.eo > 0, ein = eo && inn < 1, eoe = Math.min(.98, PAR.etc + .5 * PAR.est + PAR.ed2), qI = ein ? sstep(eoe - PAR.eoq, eoe, inn) : 1;
      const qA = (B === A ? 1 : 1 - sstep(0, .05, p)) * qI, qB = B === A ? 1 : sstep(.9, 1, p);
      // se la foto dell'oggetto finisce prima del fondo dell'apertura (telefono), il manico sfuma
      const fadeOf = (s) => {
        const yb = (cy + (s.r[3] - s.a[1]) * s.s * L.fh) * dpr;
        if (s.bottom && L.tall && this.zone) return [(this.zone.bot - 4) * dpr, Math.min(110, L.fh * .16) * dpr];
        if (s.bottom && yb < H - 2) return [yb, L.fh * .16 * dpr];
        return [0, 0];
      };

      // ── versione blu: quanto è accesa, dove sta la luce (dietro il punto da cui esce la cipria), di che colore è la cipria
      const dk = this.flat ? 0 : 1 - this.theme;
      const bw = this.bgw;
      const lit = sstep(.02, .5, inn), bgA = dk * sstep(0, .16, inn);
      const sxA = (sA.o[0] - sA.a[0]) * sA.s, syA = (sA.o[1] - sA.a[1]) * sA.s, sxB = (sB.o[0] - sB.a[0]) * sB.s, syB = (sB.o[1] - sB.a[1]) * sB.s;
      const lcx = (cx + (sxA + (sxB - sxA) * mixp) * L.fh + this.lean.x * L.fh * .04 * live * PAR.lean) * dpr;
      const lcy = (cy0 + (syA + (syB - syA) * mixp) * L.fh + this.lean.y * L.fh * .03 * live * PAR.lean) * dpr;
      const tA = this.tints[A], tB = this.tints[B], tm = sstep(.3, .62, p);
      const pulse = B === A ? 0 : Math.sin(Math.PI * sstep(.04, .96, p));
      const fly = Math.max(pulse, ein ? .5 * (1 - sstep(eoe * .5, eoe, inn)) : 0);

      const glow = dk > .004 && PAR.glow > 0 ? dk * PAR.glow * (bw[0] * 1.0 + bw[1] * .85 + bw[2] * 1.0) : 0;
      // versione bianca: quanto è accesa la scena attorno all'oggetto (nebbia di cipria, ombra, luce del fondo)
      const wh = this.theme * PAR.ws, mist = wh * PAR.wm * (1 - .25 * pulse), shd = wh * PAR.wsh;
      if ((glow > 0 || mist > 0) && (!this.G || this.G.W !== W || this.G.H !== H || this.G.fh !== L.fh)) this.glowInit(W, H);
      const G = this.G;

      const P = this.P, u = P.u;
      gl.useProgram(P.p);
      gl.uniform2f(u.uRes, W, H);
      gl.uniform2f(u.uC, cx * dpr, cy * dpr);
      gl.uniform2f(u.uPar, parx, pary);
      gl.uniform1f(u.uS, L.fh * dpr);
      gl.uniform2f(u.uSrcA, sxA, syA);
      gl.uniform1f(u.uT, t); gl.uniform1f(u.uP, p); gl.uniform1f(u.uIn, inn);
      gl.uniform1f(u.uPt, this.pitch * L.fh * dpr * PAR.dot);
      gl.uniform1f(u.uPo, this.opitch * L.fh * dpr * 1.55);
      gl.uniform1f(u.uDpr, dpr); gl.uniform1f(u.uLive, live); gl.uniform1f(u.uTheme, this.theme);
      gl.uniform1f(u.uQA, qA); gl.uniform1f(u.uQB, qB);
      gl.uniform1f(u.uBurst, PAR.burst); gl.uniform1f(u.uSwirl, PAR.swirl); gl.uniform1f(u.uTurb, PAR.turb);
      gl.uniform1f(u.uWave, PAR.wave); gl.uniform1f(u.uDust, PAR.dust); gl.uniform1f(u.uFlow, PAR.flow);
      gl.uniform1f(u.uMag0, PAR.mag0); gl.uniform1f(u.uMagP, PAR.magp); gl.uniform1f(u.uScat, PAR.scat); gl.uniform1f(u.uDelR, PAR.delr); gl.uniform1f(u.uDelS, PAR.dels); gl.uniform1f(u.uSV, PAR.sv); gl.uniform1f(u.uFq, PAR.fq);
      const mla = this.ml.a * this.ml.a * (3 - 2 * this.ml.a) * live * PAR.ml * (D.ml != null ? 0 : 1) + (D.ml != null ? D.ml[2] : 0);
      const mlx = (D.ml != null ? D.ml[0] : this.ml.x) * dpr, mly = (D.ml != null ? D.ml[1] : this.ml.y) * dpr;
      gl.uniform2f(u.uLc, lcx, lcy); gl.uniform3f(u.uW, bw[0], bw[1], bw[2]); gl.uniform3f(u.uMl, mlx, mly, mla);
      gl.uniform1f(u.uDk, dk * PAR.fog); gl.uniform1f(u.uOn, lit); gl.uniform1f(u.uPS, 1); gl.uniform1f(u.uGk, 1); gl.uniform1f(u.uGo, 1); gl.uniform1f(u.uSat, PAR.sat); gl.uniform1f(u.uLk, PAR.lk); gl.uniform1f(u.uFar, PAR.far);
      gl.uniform1f(u.uWs, this.theme * PAR.ws * PAR.wd); gl.uniform1f(u.uFr, 0);
      const tE = (this.theme > .5 ? this.tintsW : this.tints)[A], fA = fadeOf(sA), fB = fadeOf(sB);
      gl.uniform4f(u.uEo, PAR.eb, PAR.ed1, PAR.etc, eo ? 1 : 0);
      gl.uniform4f(u.uEq, PAR.est, PAR.ed2, PAR.erp, PAR.ero);
      gl.uniform2f(u.uEm, PAR.eam, PAR.esw); gl.uniform2f(u.uEv, PAR.eal, PAR.esz); gl.uniform3f(u.uEa, PAR.ea1, PAR.ea2, PAR.erx);
      gl.uniform4f(u.uEc, tE[0], tE[1], tE[2], ein ? PAR.eot : 0);
      gl.uniform4f(u.uFd, fA[0], fA[1], fB[0], fB[1]);
      const Gt = this.gate || { x: -1, y: -1 };
      gl.uniform4f(u.uGt, Gt.x >= 0 ? Gt.x * dpr : -1, Gt.y >= 0 ? Gt.y * dpr : -1, PAR.egx * dpr, PAR.egy * dpr);
      // il puntatore sopra l'oggetto (fermo con «riduci movimento»; D.hv = [x, y, quanto] per le catture ripetibili)
      const HV = this.hv, hvs = Math.hypot(HV.vx, HV.vy), hvk = hvs > 0 ? Math.min(1, 900 / hvs) * PAR.hd / L.fh : 0;
      const hv = D.hv != null ? [D.hv[0] * dpr, D.hv[1] * dpr, PAR.hr * L.fh * dpr, D.hv[2]] : [HV.x * dpr, HV.y * dpr, PAR.hr * L.fh * dpr, HV.a * HV.a * (3 - 2 * HV.a) * live];
      this.hvU = hv;
      gl.uniform4f(u.uHv, hv[0], hv[1], hv[2], hv[3]);
      gl.uniform4f(u.uHp, PAR.hs, PAR.hf, PAR.hk * (1 - PAR.hwk * this.theme), PAR.hz);
      gl.uniform4f(u.uHw, D.hv != null ? 0 : HV.vx * hvk, D.hv != null ? 0 : HV.vy * hvk, PAR.hwt, PAR.hc);
      gl.uniform1f(u.uHt, PAR.ht * live);
      gl.uniform4f(u.uHl, PAR.hl * dk, PAR.hb * dk, PAR.hwd * this.theme, PAR.hwl * this.theme);
      const F = this.fld;
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.ftex);
      if (F.dirty) { gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, F.gw, F.gh, gl.RG, gl.FLOAT, F.d); F.dirty = false; }
      gl.uniform1i(u.uField, 0);
      const points = (first, n) => {
        const a = this.bufs[A], b = this.bufs[B], wh = this.theme > .5;
        gl.useProgram(P.p);
        gl.uniform1f(u.uFr, first >= this.M + this.nB ? 1 : 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, a.pos); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, wh ? a.colW : a.col); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.UNSIGNED_BYTE, true, 0, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, b.pos); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 0, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, wh ? b.colW : b.col); gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 4, gl.UNSIGNED_BYTE, true, 0, 0);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.bufR); gl.enableVertexAttribArray(4); gl.vertexAttribPointer(4, 4, gl.FLOAT, false, 0, 0);
        gl.drawArrays(gl.POINTS, first, n);
      };
      // la foto dell'oggetto (con «eo» a 0 all'ingresso sale dal basso, come prima)
      const oe = inn >= 1 || eo ? 1 : eOut(inn * PAR.enter / 1150);
      const quadAttr = () => {
        for (let i = 1; i < 5; i++) gl.disableVertexAttribArray(i);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.bufQ); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
      };
      // l'ombra dell'oggetto sul fondo (solo versione bianca): è più lontana, quindi segue meno il puntatore
      const shadow = (s, q, qc) => {
        if ((q <= .001 && qc <= .001) || !s.shT) return;
        const fd = fadeOf(s), qq = q * Math.min(1, oe * 1.6) * wh, qqc = qc * Math.min(1, oe * 1.6) * wh;
        // la luce segue appena il puntatore: le ombre si spostano dalla parte opposta
        const lx = PAR.wsl * this.lsh.x * live, ly = PAR.wsl * this.lsh.y * live * .7;
        const off = (x, y) => { const h = Math.hypot(x, y); return [x - lx * h, y - ly * h]; };
        const soft = (T, S, o, amt) => {
          if (!T || amt <= .001) return;
          const v = this.Sp.u;
          gl.useProgram(this.Sp.p); quadAttr();
          gl.uniform2f(v.uRes, W, H);
          gl.uniform2f(v.uC, (cx + ((1 - oe) * .2 * s.ent[0] + o[0]) * L.fh) * dpr, (cy + ((1 - oe) * .2 * s.ent[1] + o[1]) * L.fh) * dpr);
          gl.uniform2f(v.uPar, parx * .6, pary * .6);
          gl.uniform1f(v.uS, L.fh * dpr);
          gl.uniform4f(v.uRect, (s.r[0] - s.a[0]) * s.s - S.px, (s.r[1] - s.a[1]) * s.s - S.py, (s.r[2] - s.a[0]) * s.s + S.px, (s.r[3] - s.a[1]) * s.s + S.py);
          gl.uniform2f(v.uFade, fd[0], fd[1]);
          gl.uniform1f(v.uQ, amt);
          gl.uniform3f(v.uCol, PAR.wcr, PAR.wcg, PAR.wcu);
          gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, T); gl.uniform1i(v.uTex, 1);
          gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        };
        soft(s.shT, s.shw, off(PAR.wsx, PAR.wsy), qq * PAR.wsh);
        soft(s.shT2, s.shw2, off(PAR.wcx, PAR.wcy), qqc * PAR.wc);
      };
      const quad = (s, q) => {
        if (q <= .001) return;
        const Qp = this.Qp, v = Qp.u;
        gl.useProgram(Qp.p);
        for (let i = 1; i < 5; i++) gl.disableVertexAttribArray(i);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.bufQ); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        gl.uniform2f(v.uRes, W, H);
        gl.uniform2f(v.uC, (cx + (1 - oe) * L.fh * .2 * s.ent[0]) * dpr, (cy + (1 - oe) * L.fh * .2 * s.ent[1]) * dpr);
        gl.uniform2f(v.uPar, parx, pary);
        gl.uniform1f(v.uS, L.fh * dpr);
        gl.uniform4f(v.uRect, (s.r[0] - s.a[0]) * s.s, (s.r[1] - s.a[1]) * s.s, (s.r[2] - s.a[0]) * s.s, (s.r[3] - s.a[1]) * s.s);
        const fd = fadeOf(s); gl.uniform2f(v.uFade, fd[0], fd[1]);
        gl.uniform4f(v.uHv, this.hvU[0], this.hvU[1], this.hvU[2], s === sA ? this.hvU[3] : 0); gl.uniform1f(v.uHc, PAR.hc);
        // sul bianco la luce del fondo gira attorno ai bordi: la sfocatura della sagoma si legge dalle copie ridotte della foto
        const tpp = s.tw / ((s.r[2] - s.r[0]) * s.s * L.fh * dpr);
        gl.uniform1f(v.uWr, wh * PAR.wr); gl.uniform1f(v.uWl, wh * PAR.wl); gl.uniform1f(v.uLod, Math.log2(Math.max(1, L.fh * dpr * .012 * tpp)));
        // la luce del fondale sull'oggetto (solo versione blu): più diretta con il fascio, più diffusa nelle altre due
        const rd = L.fh * .0042, lw = bw[0] * .55 + bw[1] * .8 + bw[2];
        gl.uniform1f(v.uTr, dk * s.tr); gl.uniform1f(v.uRim, dk * lit * s.rim * lw);
        gl.uniform2f(v.uRd, rd * .46 / ((s.r[2] - s.r[0]) * s.s * L.fh), -rd * .89 / ((s.r[3] - s.r[1]) * s.s * L.fh));
        gl.activeTexture(gl.TEXTURE1); gl.uniform1i(v.uTex, 1);
        const qq = q * Math.min(1, oe * 1.6), th = s.texW ? this.theme : 0;
        if (th < .999) { gl.bindTexture(gl.TEXTURE_2D, s.tex); gl.uniform1f(v.uQ, qq * (1 - th)); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
        if (th > .001) { gl.bindTexture(gl.TEXTURE_2D, s.texW); gl.uniform1f(v.uQ, qq * th); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4); }
      };
      const tri = () => {
        for (let i = 1; i < 5; i++) gl.disableVertexAttribArray(i);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.bufT); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
      };
      const nBack = this.M + this.nB;

      // 0 · (solo blu) la luce dei granelli: la stessa scena in piccolo, con l'oggetto che fa ombra, poi sfocata cinque volte
      if (glow > 0 || mist > 0) {
        const lv = G.lv;
        gl.bindFramebuffer(gl.FRAMEBUFFER, lv[0].fa); gl.viewport(0, 0, lv[0].w, lv[0].h); gl.clear(gl.COLOR_BUFFER_BIT);
        gl.useProgram(P.p); gl.uniform1f(u.uPS, G.ps); gl.uniform1f(u.uGk, this.gfmt.k); gl.uniform1f(u.uGo, PAR.go);   // i puntini dell'oggetto fanno poca luce: la foto non deve «bruciare» quando si sgrana
        gl.blendFunc(gl.ONE, gl.ONE);
        points(0, nBack);
        // (sul bianco la nebbia continua anche dietro l'oggetto: lì l'oggetto non fa ombra)
        gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_ALPHA);
        quad(sA, qA * (1 - wh));
        if (B !== A) quad(sB, qB * (1 - wh));
        gl.blendFunc(gl.ONE, gl.ONE);
        points(nBack, this.nF);
        gl.uniform1f(u.uPS, 1); gl.uniform1f(u.uGk, 1); gl.uniform1f(u.uGo, 1);
        gl.disable(gl.BLEND);
        const K = this.Kp;
        gl.useProgram(K.p); gl.activeTexture(gl.TEXTURE2); gl.uniform1i(K.u.uTex, 2);
        for (let k = 0; k < lv.length; k++) {
          const l = lv[k], src = k ? lv[k - 1] : l;
          gl.viewport(0, 0, l.w, l.h);
          gl.bindFramebuffer(gl.FRAMEBUFFER, l.fb); gl.bindTexture(gl.TEXTURE_2D, src.ta); gl.uniform2f(K.u.uD, 1 / l.w, 0); tri();
          gl.bindFramebuffer(gl.FRAMEBUFFER, l.fa); gl.bindTexture(gl.TEXTURE_2D, l.tb); gl.uniform2f(K.u.uD, 0, 1 / l.h); tri();
        }
        gl.enable(gl.BLEND);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      }

      // 0b · (solo bianco, con le ombre accese) i puntini dell'oggetto proiettano l'ombra grande: si disegnano da soli in un foglio piccolo, poi sfocato quattro volte
      const castOn = wh > .001 && PAR.wsp > 0 && (PAR.wsh > 0 || PAR.wc > 0);
      if (castOn) {
        if (!this.G2 || this.G2.W !== W || this.G2.H !== H || this.G2.fh !== L.fh) this.shInit(W, H);
        const lv = this.G2.lv;
        gl.bindFramebuffer(gl.FRAMEBUFFER, this.G2.raw.f); gl.viewport(0, 0, lv[0].w, lv[0].h); gl.clear(gl.COLOR_BUFFER_BIT);
        gl.useProgram(P.p); gl.uniform1f(u.uPS, this.G2.ps); gl.uniform1f(u.uGk, this.gfmt.k); gl.uniform4f(u.uSh, 0, 0, -1, PAR.wsf);
        gl.blendFunc(gl.ONE, gl.ONE);
        points(nBack, this.nF);
        gl.useProgram(P.p); gl.uniform1f(u.uPS, 1); gl.uniform1f(u.uGk, 1); gl.uniform4f(u.uSh, 0, 0, 0, 0);
        gl.disable(gl.BLEND);
        const K = this.Kp;
        gl.useProgram(K.p); gl.activeTexture(gl.TEXTURE2); gl.uniform1i(K.u.uTex, 2);
        for (let k = 0; k < 4; k++) {
          const l = lv[k];
          gl.viewport(0, 0, l.w, l.h);
          gl.bindFramebuffer(gl.FRAMEBUFFER, l.fb); gl.bindTexture(gl.TEXTURE_2D, k ? lv[k - 1].ta : this.G2.raw.t); gl.uniform2f(K.u.uD, 1 / l.w, 0); tri();
          gl.bindFramebuffer(gl.FRAMEBUFFER, l.fa); gl.bindTexture(gl.TEXTURE_2D, l.tb); gl.uniform2f(K.u.uD, 0, 1 / l.h); tri();
        }
        gl.enable(gl.BLEND);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      }

      gl.viewport(0, 0, W, H); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      // 1 · (solo blu) il fondale con la sua luce
      if (bgA > .002) {
        const b = this.Bp.u;
        gl.useProgram(this.Bp.p);
        gl.uniform2f(b.uRes, W, H); gl.uniform2f(b.uLc, lcx, lcy); gl.uniform1f(b.uS, L.fh * dpr);
        gl.uniform1f(b.uA, bgA); gl.uniform1f(b.uOn, lit); gl.uniform1f(b.uT, t); gl.uniform1f(b.uPulse, pulse); gl.uniform1f(b.uGrain, PAR.grain);
        gl.uniform3f(b.uW, bw[0], bw[1], bw[2]); gl.uniform3f(b.uMl, mlx, mly, mla);
        gl.uniform3f(b.uTint, tA[0] + (tB[0] - tA[0]) * tm, tA[1] + (tB[1] - tA[1]) * tm, tA[2] + (tB[2] - tA[2]) * tm);
        tri();
      }
      // 1b · (solo bianco) l'ombra dell'oggetto sul fondo e la nebbia di cipria
      const fog = (amt, puff) => {
        const c = this.Mp.u, lv = G.lv, k = 1 / this.gfmt.k;
        gl.useProgram(this.Mp.p);
        gl.uniform2f(c.uRes, W, H);
        gl.uniform2f(c.uPc, (cx + (sxA + (sxB - sxA) * mixp) * L.fh) * dpr + parx, (cy + (syA + (syB - syA) * mixp) * L.fh) * dpr + pary);
        gl.uniform2f(c.uPr, L.fh * dpr * .17, L.fh * dpr * .13);
        gl.uniform3f(c.uPt, tA[0] + (tB[0] - tA[0]) * tm, tA[1] + (tB[1] - tA[1]) * tm, tA[2] + (tB[2] - tA[2]) * tm);
        gl.uniform1f(c.uPa, puff);
        for (let j = 0; j < 5; j++) { gl.activeTexture(gl.TEXTURE2 + j); gl.bindTexture(gl.TEXTURE_2D, lv[j].ta); gl.uniform1i(c['u' + j], 2 + j); }
        gl.uniform4f(c.uGa, PAR.m0 * k, PAR.m1 * k, PAR.m2 * k, PAR.m3 * k); gl.uniform1f(c.uGb, PAR.m4 * k);
        gl.uniform1f(c.uK, PAR.wmk); gl.uniform1f(c.uPale, PAR.wmp); gl.uniform1f(c.uAmt, amt);
        tri();
      };
      if (wh > .001 && PAR.wg > 0) {
        const lx = PAR.wsl * this.lsh.x * live, ly = PAR.wsl * this.lsh.y * live * .7, hh = Math.hypot(PAR.wgx, PAR.wgy);
        gl.useProgram(P.p);
        gl.uniform4f(u.uSh, (PAR.wgx - lx * hh) * L.fh * dpr, (PAR.wgy - ly * hh) * L.fh * dpr, wh * PAR.wg, PAR.wgz);
        gl.uniform3f(u.uShC, PAR.wcr, PAR.wcg, PAR.wcu); gl.uniform1f(u.uShK, PAR.wgk);
        points(0, nBack); points(nBack, this.nF);
        gl.useProgram(P.p); gl.uniform4f(u.uSh, 0, 0, 0, 0);
      }
      if (castOn) {
        // l'ombra dai puntini: i fogli sfocati, spostati (la luce segue appena il puntatore; l'ombra è più lontana, segue meno il mouse) e tinti
        const v = this.Wp.u, lv = this.G2.lv;
        const lx = PAR.wsl * this.lsh.x * live, ly = PAR.wsl * this.lsh.y * live * .7;
        const off = (x, y) => { const h = Math.hypot(x, y); return [(x - lx * h) * L.fh * dpr - parx * .4, (y - ly * h) * L.fh * dpr - pary * .4]; };
        const o1 = off(PAR.wsx, PAR.wsy), o2 = off(PAR.wcx, PAR.wcy);
        gl.useProgram(this.Wp.p);
        for (let j = 0; j < 4; j++) { gl.activeTexture(gl.TEXTURE2 + j); gl.bindTexture(gl.TEXTURE_2D, lv[j].ta); gl.uniform1i(v['u' + j], 2 + j); }
        gl.uniform2f(v.uRes, W, H);
        gl.uniform4f(v.uOf, o1[0], o1[1], o2[0], o2[1]);
        gl.uniform4f(v.uAm, wh * PAR.wsh * PAR.wsn, wh * PAR.wc * PAR.wsn, 1 / this.G2.c0, 0);
        gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, this.G2.raw.t); gl.uniform1i(v.uR, 6);
        gl.uniform4f(v.uMk, PAR.wm3, PAR.wm4, PAR.wsk, 0);
        gl.uniform4f(v.uMx, PAR.wm2, 1 - PAR.wm2, PAR.wm0, 1 - PAR.wm0);
        gl.uniform3f(v.uCol, PAR.wcr, PAR.wcg, PAR.wcu);
        tri();
      } else if (wh > .001 && (PAR.wsh > 0 || PAR.wc > 0)) {
        // l'ombra non segue la foto (che compare in un attimo sopra i suoi puntini): cresce mentre i puntini prendono posto e si dirada mentre si staccano
        const shI = (d) => (ein ? sstep(PAR.wsi + d, PAR.wsj + d * .15, inn) : 1);
        const shO = (k) => (B === A ? 1 : 1 - sstep(.04 * k, PAR.wso * k, p));
        const shN = (d) => (B === A ? 1 : sstep(PAR.wsq + d, .95 + d * .3, p));
        shadow(sA, shI(0) * shO(1), shI(PAR.wsd) * shO(.7));
        if (B !== A) shadow(sB, shN(0), shN(PAR.wsd));
      }
      if (mist > .001) fog(mist * (1 - PAR.wmf), wh * PAR.wp * (1 - pulse) * sstep(.12, .7, inn));
      // 2 · pulviscolo e puntini dietro l'oggetto
      points(0, nBack);
      // 3 · la foto dell'oggetto
      quad(sA, qA);
      if (B !== A) quad(sB, qB);
      // 4 · puntini dell'oggetto e granelli davanti
      points(nBack, this.nF);
      // 4b · (solo bianco) un velo della stessa nebbia passa davanti a tutto
      if (mist > .001 && PAR.wmf > 0) fog(mist * PAR.wmf, 0);
      // 5 · (solo blu) l'alone di luce, sommato sopra tutto
      if (glow > 0) {
        const c = this.Cp.u, lv = G.lv, g = glow * (1 - PAR.gp * fly) / this.gfmt.k;
        gl.useProgram(this.Cp.p);
        for (let k = 0; k < 5; k++) { gl.activeTexture(gl.TEXTURE2 + k); gl.bindTexture(gl.TEXTURE_2D, lv[k].ta); gl.uniform1i(c['u' + k], 2 + k); }
        gl.uniform4f(c.uGa, PAR.g0 * g, PAR.g1 * g, PAR.g2 * g, PAR.g3 * g); gl.uniform1f(c.uGb, PAR.g4 * g);
        // somma «a schermo»: schiarisce il buio fra i granelli senza bruciare quelli già chiari
        gl.blendFunc(gl.ONE_MINUS_DST_COLOR, gl.ONE);
        tri();
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      }
      // per le forme dietro il canvas (il disco): dove sta il punto da cui nasce la cipria, e a che punto sono ingresso e cambio
      if (this.onDraw) this.onDraw({ x: cx + (sxA + (sxB - sxA) * mixp) * L.fh, y: cy0 + (syA + (syB - syA) * mixp) * L.fh, cx: cx, cy: cy0, fh: L.fh, W: L.W, H: L.H, A: A, B: B, p: p, inn: inn, tm: tm, px: this.par.x * live, py: this.par.y * live, tall: L.tall });
    }

    // ── senza WebGL2: la scena composta, ferma, disegnata una volta
    draw2d() {
      const L = this.L, d = this.data[this.cur], s = this.sc[this.cur], x = this.cv.getContext('2d');
      if (!x || !d) return;
      const col = this.theme > .5 ? d.colW : d.col;
      const dpr = L.dpr, pl = this.place(s), r = this.pitch * L.fh * dpr * PAR.dot * .5;
      x.clearRect(0, 0, this.cv.width, this.cv.height);
      const dots = (from, to) => {
        for (let i = from; i < to; i++) {
          const w = col[i * 4 + 3]; if (w < 3 || w > 127) continue;
          x.fillStyle = 'rgba(' + col[i * 4] + ',' + col[i * 4 + 1] + ',' + col[i * 4 + 2] + ',' + (.62 + .34 * w / 127).toFixed(2) + ')';
          x.beginPath(); x.arc((pl.cx + d.pos[i * 2] * L.fh) * dpr, (pl.cy + d.pos[i * 2 + 1] * L.fh) * dpr, r * (.7 + .3 * w / 127), 0, 6.2832); x.fill();
        }
      };
      dots(this.M, this.M + this.nB);
      x.drawImage(this.theme > .5 && s.oimW ? s.oimW : s.oim, (pl.cx + (s.r[0] - s.a[0]) * s.s * L.fh) * dpr, (pl.cy + (s.r[1] - s.a[1]) * s.s * L.fh) * dpr, (s.r[2] - s.r[0]) * s.s * L.fh * dpr, (s.r[3] - s.r[1]) * s.s * L.fh * dpr);
      dots(this.M + this.nB, this.N);
      // le forme dietro il canvas (il disco) ci sono anche qui, ferme al loro posto
      if (this.onDraw) this.onDraw({ x: pl.cx + (s.o[0] - s.a[0]) * s.s * L.fh, y: pl.cy + (s.o[1] - s.a[1]) * s.s * L.fh, cx: pl.cx, cy: pl.cy, fh: L.fh, W: L.W, H: L.H, A: this.cur, B: this.cur, p: 0, inn: 1, tm: 0, px: 0, py: 0, tall: L.tall });
    }
  }

  // ── pagina: pulsanti, tondini, pausa, versione
  function boot() {
    const root = document.querySelector(SEL.root);
    if (!root || !root.querySelector(SEL.cv)) {
      // montata in una pagina che disegna il suo contenuto dopo il caricamento: si aspetta che il canvas ci sia
      if (CFG.wait && (boot.n = (boot.n || 0) + 1) < 900) requestAnimationFrame(boot);
      return;
    }
    const eng = new Puntini(root);
    const scope = eng.scope;
    window.__pt = eng; eng.PAR = PAR;
    (function () {
      const disco = root.querySelector('.pt-disco');
      if (!disco) return;
      const DC = PG.disco || {}, cols = DC.col || [], lerp = (a, b, k) => a + (b - a) * k, df = (v, d) => (v == null ? d : v);
      let last = '';
      eng.onDraw = (o) => {
        const T = (o.tall && DC.t) || {}, dv = (k, d) => df(T[k], df(DC[k], d));   // sul telefono (apertura stretta) il disco può avere misure sue: disco.t
        const d = o.fh * dv('d', .6), e = sstep(df(DC.e0, .05), df(DC.e1, .7), o.inn);
        const k = e * (1 - df(DC.b, .08) * Math.sin(Math.PI * sstep(.05, .95, o.p)));
        const pk = df(DC.par, .35);
        const bx = o.x + o.px * pk, by = o.y + o.py * pk;   // il punto da cui nasce la cipria
        let x = bx + dv('x', 0) * o.fh; const y = by + dv('y', 0) * o.fh;
        // … e può restare dentro i lati dello schermo (disco.t.m = margine in px), crescendo comunque dal punto della cipria (disco.t.g)
        const mg = dv('m', -1); if (mg >= 0 && d + 2 * mg <= o.W) x = clamp(x, d / 2 + mg, o.W - d / 2 - mg);
        const og = dv('g', 0) ? (bx - x + d / 2).toFixed(1) + 'px ' + (by - y + d / 2).toFixed(1) + 'px' : '';
        const ca = cols[o.A] || [230, 222, 248], cb = cols[o.B] || ca;
        const c = [0, 1, 2].map((i) => Math.round(lerp(ca[i], cb[i], o.tm)));
        const st = 'translate3d(' + (x - d / 2).toFixed(2) + 'px,' + (y - d / 2).toFixed(2) + 'px,0) scale(' + k.toFixed(4) + ')';
        const key = st + c.join() + d.toFixed(1) + og;
        if (key === last) return; last = key;
        disco.style.width = disco.style.height = d.toFixed(1) + 'px';
        disco.style.transformOrigin = og;
        disco.style.transform = st;
        disco.style.backgroundColor = 'rgb(' + c.join(',') + ')';
      };
    })();
    const dots = Array.prototype.slice.call(scope.querySelectorAll(SEL.th));
    const pauseB = scope.querySelector(SEL.pa);
    const sw = SEL.sw ? Array.prototype.slice.call(scope.querySelectorAll(SEL.sw)) : [];
    const CIRC = 2 * Math.PI * 21;
    eng.onState = () => {
      const on = eng.t0 ? eng.next : eng.cur;
      dots.forEach((b, i) => { if (i === on) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current'); });
      if (pauseB) { pauseB.setAttribute('aria-pressed', eng.paused ? 'true' : 'false'); pauseB.setAttribute('aria-label', eng.paused ? 'Riprendi il cambio delle immagini' : 'Metti in pausa il cambio delle immagini'); }
      root.toggleAttribute('data-pausa', eng.paused);
    };
    let lastK = -1;
    eng.onTick = (k) => {
      if (Math.abs(k - lastK) < .004) return; lastK = k;
      scope.style.setProperty(CFG.ringVar || '--k', ((CFG.ring || CIRC) * (1 - k)).toFixed(2));
    };
    dots.forEach((b, i) => b.addEventListener('click', () => { eng.holdAcc = 0; eng.go(i); }));
    if (pauseB) pauseB.addEventListener('click', () => eng.setPaused(!eng.paused));
    const setTheme = (name, fondo) => {
      eng.setTheme(name, fondo);
      const f = root.getAttribute('data-fondo');
      sw.forEach((b) => b.setAttribute('aria-pressed', b.getAttribute('data-v') === name && (name === 'bianco' || b.getAttribute('data-f') === f) ? 'true' : 'false'));
      // montata in un'altra pagina: il tema si scrive anche sull'elemento che contiene testi e pulsanti (per i loro colori) e,
      // se chiesto (tone = [attributo, valore sul blu, valore sul bianco]), su un attributo che dice alla pagina il tono
      // dell'apertura: nella Sipario è data-sht, da cui la testata prende i suoi colori chiari o scuri
      if (scope !== root) {
        scope.setAttribute('data-pt-tema', name);
        if (CFG.tone) { scope.setAttribute(CFG.tone[0], name === 'bianco' ? CFG.tone[2] : CFG.tone[1]); window.dispatchEvent(new Event('scroll')); }
      }
    };
    sw.forEach((b) => b.addEventListener('click', () => setTheme(b.getAttribute('data-v'), b.getAttribute('data-f'))));
    const qf = Q.get('fondo');
    if (qf === 'piatto' || FONDI.indexOf(qf) >= 0) setTheme('blu', qf);
    // la versione bianca si apre con ?tema=bianco, oppure quando la pagina è montata dentro un elemento con data-pt-avvio="bianco"
    // (la pagina «Sipario bianca» importa la Sipario così)
    if (Q.get('tema') === 'bianco' || (Q.get('tema') !== 'blu' && ((DEF_TEMA === 'bianco' && !Q.has('fondo')) || !!root.closest('[data-pt-avvio="bianco"]')))) setTheme('bianco');
    root.querySelectorAll('a[href="#"]').forEach((a) => a.addEventListener('click', (ev) => ev.preventDefault()));

    const hero = eng.hero, evEl = scope !== root ? scope : hero;
    const fine = !!(window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches);
    evEl.addEventListener('pointermove', (ev) => {
      if (ev.pointerType === 'touch') return;
      const b = hero.getBoundingClientRect();
      eng.ms.x = ev.clientX - b.left; eng.ms.y = ev.clientY - b.top; eng.ms.on = true; eng.ms.inside = true; eng.ms.last = performance.now();
      eng.ms.ui = !!(ev.target && ev.target.closest && ev.target.closest('a,button'));
    }, { passive: true });
    evEl.addEventListener('pointerleave', () => { eng.ms.on = false; eng.ms.inside = false; });
    evEl.addEventListener('pointerdown', (ev) => {
      if (ev.target.closest && ev.target.closest('a,button')) return;
      if (!eng.entered || eng.rm) return;
      const b = hero.getBoundingClientRect();
      eng.ms.x = ev.clientX - b.left; eng.ms.y = ev.clientY - b.top; eng.ms.imp = fine ? 520 : 760;
    }, { passive: true });

    let rz = 0, lastW = 0, lastH = 0;
    const relay = () => {
      const L0 = eng.L ? { fh: eng.L.fh, tall: eng.L.tall } : null;
      const L = eng.layout();
      if (!eng.data) return;
      // i puntini si rifanno solo se la figura cambia misura in modo sensibile
      if (!L0 || L0.tall !== L.tall || Math.abs(L0.fh - L.fh) / L0.fh > .1) eng.build(); else eng.fieldInit();
      if (!eng.gl) eng.draw2d(); else if (eng.rm || !eng.raf) eng.draw();
    };
    const onRz = () => { const b = hero.getBoundingClientRect(); if (Math.abs(b.width - lastW) < 1 && Math.abs(b.height - lastH) < 1) return; lastW = b.width; lastH = b.height; clearTimeout(rz); rz = setTimeout(relay, 140); };
    window.addEventListener('resize', onRz);
    if (window.ResizeObserver) new ResizeObserver(onRz).observe(hero);
    document.addEventListener('visibilitychange', () => { if (eng.ready && eng.gl && !eng.rm) eng.run(!document.hidden); });
    const mq = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    const liveEl = CFG.live ? document.querySelector(CFG.live[0]) : null;
    if (liveEl) eng.stillFn = () => !liveEl.hasAttribute(CFG.live[1]);
    if (CFG.hide) eng.hideFn = () => scope.hasAttribute(CFG.hide);
    if (window.IntersectionObserver) new IntersectionObserver((l) => { eng.off = !l[l.length - 1].isIntersecting; }, { threshold: 0 }).observe(hero);
    const still = () => {
      eng.rm = !!(mq && mq.matches) || !!(eng.stillFn && eng.stillFn());
      if (!eng.ready) return;
      if (eng.rm) { eng.inn = 1; eng.i0 = 0; eng.entered = true; if (eng.t0) { eng.cur = eng.next; eng.t0 = 0; eng.p = 0; } root.setAttribute('data-in', 'done'); eng.run(false); eng.draw(); eng.sync(); }
      else if (eng.gl) eng.run(true);
    };
    if (mq && mq.addEventListener) mq.addEventListener('change', still);
    if (liveEl && window.MutationObserver) new MutationObserver(still).observe(liveEl, { attributes: true, attributeFilter: [CFG.live[1]] });

    const fonts = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
    const T0 = performance.now();
    Promise.all([eng.load(), Promise.race([fonts, new Promise((r) => setTimeout(r, 1500))])]).then(() => {
      const b = hero.getBoundingClientRect(); lastW = b.width; lastH = b.height;
      eng.layout();
      const T1 = performance.now();
      const ok = eng.glInit();
      const T2 = performance.now();
      eng.build();
      eng.tm = { load: Math.round(T1 - T0), gl: Math.round(T2 - T1), build: Math.round(performance.now() - T2), at: Math.round(performance.now()) };
      eng.sync();
      if (!ok) { root.setAttribute('data-in', 'done'); root.setAttribute('data-fermo', ''); eng.entered = true; eng.inn = 1; eng.draw2d(); return; }
      eng.start();
      if (eng.rm) { eng.run(false); eng.draw(); }
    }).catch((e) => { root.setAttribute('data-in', 'done'); if (window.console) console.warn('Puntini: ' + (e && e.message)); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
