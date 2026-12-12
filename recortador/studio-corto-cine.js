// FITWEARMX Studio · Cortometraje estilo "intro de cine" (como el intro de Marvel, pero nuestro).
// Arranca con fotos que pasan como libro hojeado, en blanco y negro con parpadeos y ruido de vinil; entra el bass y empieza:
// foto, foto, foto, foto → 1 s de video en cámara lenta → … ; antes del final medio segundo de silencio en negro; cierra el logo con parpadeo.
// Color: blanco y negro con tono crema y SOLO el rojo de la prenda a color (nada de azul, café ni dorado). Usa studio-corto.js (C, cx, cTam, cFuente, cDonde, cTotal).

const MBPM = 92, MROJO = '#c8102e', MCREMA = '#efe6d6';
// ajustes que el dueño puede cambiar (se guardan en este aparato)
const CI_BASE = () => ({ tono: 'crema', rojo: true, contraste: 1.32, brillo: 1, grano: 0.11, parpadeo: 1, vineta: 0.62, rayas: true, bpm: MBPM, volumen: 1,
  fondo: '#000000', fotosFondo: true, barra: MROJO, fwLogo: true, marcaTam: 800, boton: true, porBloque: 4, durFoto: 1, hojeado: 16, durVideo: 1.5 });
let CI = CI_BASE(); try { Object.assign(CI, JSON.parse(localStorage.getItem('fw-cine-v1') || '{}')); } catch (e) {}
const ciGuarda = () => { try { localStorage.setItem('fw-cine-v1', JSON.stringify(CI)); } catch (e) {} };
const mB = () => 60 / CI.bpm;
// color del estilo: blanco y negro (crema o neutro) con el rojo a color, o color natural; con contraste y brillo
function mPix(p, gan, centro, ka) {
  const k = CI.contraste * ka, br = CI.brillo * gan, col = CI.tono === 'color', rojo = CI.rojo, tg = CI.tono === 'crema' ? 0.955 : 1, tb = CI.tono === 'crema' ? 0.87 : 1;
  for (let i = 0; i < p.length; i += 4) {
    const r = p[i] * br, g = p[i + 1] * br, b = p[i + 2] * br;
    if (col) { p[i] = (r - centro) * k + centro; p[i + 1] = (g - centro) * k + centro; p[i + 2] = (b - centro) * k + centro; continue; }
    let gr = 0.3 * r + 0.59 * g + 0.11 * b; gr = (gr - centro) * k + centro;
    let w8 = 0; if (rojo && r > g * 1.3 && r > b * 1.25) { const mx = r, mn = Math.min(g, b), sat = (mx - mn) / mx; if (sat > 0.3) w8 = Math.min(1, (sat - 0.3) / 0.25) * Math.min(1, (r - g * 1.3) / 40); }
    p[i] = gr * (1 - w8) + Math.min(255, r * 1.1) * w8; p[i + 1] = gr * tg * (1 - w8) + g * 0.85 * w8; p[i + 2] = gr * tb * (1 - w8) + b * 0.85 * w8;
  }
}

// ---------- foto en blanco y negro crema con el rojo a color (se prepara una vez por foto) ----------
function mRojo(m) {
  const clave = [CI.tono, CI.rojo, CI.contraste, CI.brillo].join();
  if (m.rojo && m.rojoK === clave) return m.rojo;
  const [w, h] = cTam(m), k = Math.min(1, 3840 / h), W = Math.round(w * k), H = Math.round(h * k);
  const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); x.drawImage(m.img, 0, 0, W, H);
  const d = x.getImageData(0, 0, W, H); mPix(d.data, 1, 118, 1);
  x.putImageData(d, 0, 0); m.rojo = c; m.rojoK = clave; return c;
}
const mFiltroVideo = 'grayscale(1) sepia(.16) contrast(1.38) brightness(1.5)';
// dibuja una toma cubriendo el cuadro, con vaivén de película (gate weave)
function mPinta(m, s, fx, fy, t) {
  const src = m.vid || mRojo(m), [w0, h0] = m.vid ? cTam(m) : [src.width, src.height], cub = Math.max(CW / w0, CH / h0) * s;
  const W = w0 * cub, H = h0 * cub, f = Math.floor(t * 12), j = (n) => (Math.sin(f * 12.9898 + n * 78.233) * 43758.5453 % 1);
  let x = CW / 2 - fx * W + j(1) * 3, y = CH / 2 - fy * H + j(2) * 3; x = Math.min(0, Math.max(CW - W, x)); y = Math.min(0, Math.max(CH - H, y));
  if (m.vid) return mVideoRojo(src, x, y, W, H);
  cx.save(); cx.drawImage(src, x, y, W, H); cx.restore();
}
// cuadro de video en blanco y negro crema con el rojo a color (igual que las fotos), a 1080×1920
// en la vista previa se calcula a media resolución (4 veces más rápido); en el MP4, completo
const mLienzos = [1, 0.5].map(q => { const c = document.createElement('canvas'); c.width = CW * q; c.height = CH * q; return { q, c, x: c.getContext('2d', { willReadFrequently: true }) }; });
function mVideoRojo(src, x, y, W, H) {
  const L = mLienzos[C.tocando ? 1 : 0], q = L.q, mTx = L.x, mTmp = L.c;
  mTx.fillStyle = '#000'; mTx.fillRect(0, 0, mTmp.width, mTmp.height); mTx.drawImage(src, x * q, y * q, W * q, H * q);
  const d = mTx.getImageData(0, 0, mTmp.width, mTmp.height); mPix(d.data, 1.35, 110, 1.045);
  mTx.putImageData(d, 0, 0); cx.drawImage(mTmp, 0, 0, CW, CH);
}
// parpadeo de entrada (como proyector): negro, golpe de luz, medio, normal
function mParpadeo(tl, fuerte = 1) {
  fuerte *= CI.parpadeo; if (!fuerte) return;
  const k = Math.floor(tl * 60); let a = 0, col = '0,0,0';
  if (k === 0) a = 0.92 * fuerte; else if (k === 1) { a = 0.28 * fuerte; col = '255,248,235'; } else if (k === 2) a = 0.5 * fuerte; else if (k === 4) a = 0.18 * fuerte;
  if (a) { cx.fillStyle = `rgba(${col},${a})`; cx.fillRect(0, 0, CW, CH); }
}

// ---------- armar: hojeado → bass → (4 fotos + 1 s de video) … → silencio → logo ----------
function mArmar(fotos, pedazos, op = {}) {
  const b = mB(), plan = [], idx = m => C.material.indexOf(m);
  // 1) hojeado de 6 tiempos: cada foto más rápido que la anterior
  const nf = op.hojeado || CI.hojeado, durs = [...Array(nf)].map((_, i) => 0.36 * Math.pow(0.82, i)), suma = durs.reduce((a, c) => a + c, 0);
  // en el hojeado también pasan pedacitos de video (uno de cada tres), cada uno desde otro segundo
  const pv = [...pedazos].reverse(); let fi = 0;
  durs.forEach((d, i) => { const dd = d * (6 * b - 0.12) / suma, v = i % 3 === 2 && pv.length ? pv[(i / 3 | 0) % pv.length] : null;
    plan.push(v ? { hoja: true, m: idx(v.m), ini: +(v.ini + 0.4).toFixed(2), dur: dd, n: i } : { hoja: true, m: idx(fotos[fi++ % fotos.length]), dur: dd, n: i }); });
  plan.push({ luz: true, dur: 0.12 });
  // 2) bass: arranca con el video
  // si el dueño recortó el pedazo a mano (ini–fin), dura lo que él cortó (entre 0.5 y 3 s)
  const ped = [...pedazos], toma = (p, dur) => plan.push({ m: idx(p.m), ini: p.ini, dur: p.fin ? Math.min(3, Math.max(0.5, p.fin - p.ini)) : dur, zoom: p.zoom || 1.08, fx: 0.5, fy: 0.45, golpe: true });
  if (ped.length) toma(ped.shift(), 2 * b);
  const nb = Math.max(1, CI.porBloque | 0);
  for (let i = 0; i < fotos.length; i += nb) {
    fotos.slice(i, i + nb).forEach((f, k) => plan.push({ m: idx(f), dur: b * CI.durFoto, zoom: 1, fx: 0.5, fy: 0.4, golpe: k === 0 }));
    if (ped.length && (i + nb < fotos.length || ped.length)) toma(ped.shift(), CI.durVideo * b);
  }
  while (ped.length) toma(ped.shift(), CI.durVideo * b);   // ningún pedazo elegido se queda fuera
  plan.push({ negro: true, dur: b });
  plan.push({ cierre: true, dur: 8 * b });
  C.estilo = 'cine'; C.bpm = CI.bpm; C.plan = plan; C.audio = null; return plan;
}

// ---------- cuadro ----------
function mCuadro(t) {
  cx.setTransform(C.esc, 0, 0, C.esc, 0, 0); cx.fillStyle = CI.fondo; cx.fillRect(0, 0, CW, CH);
  if (!C.plan.length) return;
  const { i, p, tl, ini } = cDonde(t), b = mB(), m = C.material[p.m];
  if (p.hoja && m) {
    // hojeado: foto en b/n, un poquito más grande cada vez, con parpadeo
    mPinta(m, 1.02 + (p.n % 3) * 0.05 + tl * 0.08, 0.5, 0.42, t); mParpadeo(tl, 0.8);
  } else if (p.luz) {
    cx.fillStyle = `rgba(255,248,235,${1 - tl / p.dur * 0.6})`; cx.fillRect(0, 0, CW, CH);
  } else if (p.negro) {
    // silencio antes del final
  } else if (p.cierre) {
    mCierre(tl, p.dur, t);
  } else if (m) {
    const pr = tl / p.dur, gol = p.golpe ? 0.06 * Math.exp(-tl * 7) : 0.025 * Math.exp(-tl * 10);
    mPinta(m, (p.zoom || 1) * (1 + 0.045 * pr + gol), p.fx, p.fy, t); mParpadeo(tl, p.golpe ? 1 : 0.7);
    // parpadeo suave en cada tiempo del beat
    const enBeat = ((t - (C.plan[0] && 0)) % b) / b; if (enBeat < 0.06 && tl > 0.1 && CI.parpadeo) { cx.fillStyle = `rgba(0,0,0,${0.18 * Math.min(1, CI.parpadeo)})`; cx.fillRect(0, 0, CW, CH); }
  }
  mAcabado(t);
}
function mAcabado(t) {
  const vi = cx.createRadialGradient(CW / 2, CH / 2, CH * 0.28, CW / 2, CH / 2, CH * 0.75);
  vi.addColorStop(0, 'rgba(0,0,0,0)'); vi.addColorStop(1, `rgba(0,0,0,${CI.vineta})`); cx.fillStyle = vi; cx.fillRect(0, 0, CW, CH);
  if (CI.grano > 0) { cx.save(); cx.globalAlpha = CI.grano; cx.globalCompositeOperation = 'overlay'; cx.fillStyle = cx.createPattern(cGranos[Math.floor(t * 24) % 4], 'repeat'); cx.fillRect(0, 0, CW, CH); cx.restore(); }
  // rayita de película de vez en cuando
  const f = Math.floor(t * 24); if (CI.rayas && f % 37 < 2) { cx.fillStyle = 'rgba(255,248,235,.12)'; cx.fillRect((f * 131) % CW, 0, 2, CH); }
  // flicker de proyector (muy leve)
  cx.fillStyle = `rgba(0,0,0,${(0.04 + 0.04 * Math.abs(Math.sin(f * 2.3))) * Math.min(1.5, CI.parpadeo)})`; cx.fillRect(0, 0, CW, CH);
}
function mCierre(tl, dur, t) {
  const b = mB(), ap = (d, l = 0.3) => Math.min(1, Math.max(0, (tl - d) / l));
  // las fotos pasan rapidísimo detrás del logo y se apagan
  const fotos = C.plan.filter(p => !p.hoja && !p.cierre && C.material[p.m] && C.material[p.m].tipo === 'foto');
  if (CI.fotosFondo && tl < 1.4 && fotos.length) { const k = Math.floor(tl / 0.07), p = fotos[k % fotos.length]; mPinta(C.material[p.m], 1.08, 0.5, 0.42, t); cx.fillStyle = `rgba(0,0,0,${0.35 + 0.55 * tl / 1.4})`; cx.fillRect(0, 0, CW, CH); }
  const lg = C.imgs[C.marca], fw = C.imgs['logo-fw-blanco.png'];
  const parp = tl < 1.4 ? (Math.floor(tl * 30) % 3 === 0 ? 0.35 : 1) : 1;
  if (lg) { const w = CI.marcaTam * (1.06 - 0.06 * ease(Math.min(1, tl / 1.6))), h = w * lg.height / lg.width; cx.save(); cx.globalAlpha = ap(0.05, 0.15) * parp; cx.shadowColor = 'rgba(0,0,0,.8)'; cx.shadowBlur = 30; cx.drawImage(lg, (CW - w) / 2, 760 - h, w, h); cx.restore(); }
  cx.save(); cx.fillStyle = CI.barra; const lw = 170 * ease(ap(1.5, 0.4)); cx.fillRect(CW / 2 - lw / 2, 800, lw, 5); cx.restore();
  cL('c1', CW / 2, 950 + 16 * (1 - ap(1.6)), ap(1.6));
  cL('c2', CW / 2, 1035, ap(2.0));
  if (fw && CI.fwLogo) { const w = 270, h = w * fw.height / fw.width; cx.save(); cx.globalAlpha = ap(2.4) * 0.95; cx.drawImage(fw, (CW - w) / 2, 1110, w, h); cx.restore(); }
  if (CI.boton) { cx.save(); cx.globalAlpha = ap(2.8); cx.beginPath(); cx.roundRect(CW / 2 - 230, 1300, 460, 74, 37); cx.strokeStyle = 'rgba(239,230,214,.8)'; cx.lineWidth = 2; cx.stroke(); cx.restore(); }
  cL('c3', CW / 2, 1348, ap(2.8));
  if (tl > dur - 0.6) { cx.fillStyle = `rgba(0,0,0,${(tl - (dur - 0.6)) / 0.6})`; cx.fillRect(0, 0, CW, CH); }
}

// ---------- beat propio (sin derechos): vinil, bass pesado tipo boom-bap, silencio antes del final y golpe ----------
async function mRitmo(T) {
  const sr = 44100, oc = new OfflineAudioContext(2, Math.ceil(sr * T), sr), b = mB(), M = oc.createGain(); M.gain.value = 0.9 * CI.volumen; M.connect(oc.destination);
  const plan = C.plan, inicio = k => plan.slice(0, k).reduce((s, p) => s + p.dur, 0);
  const iDrop = plan.findIndex(p => !p.hoja && !p.luz), tDrop = inicio(iDrop), iNeg = plan.findIndex(p => p.negro), tNeg = inicio(iNeg), tFin = tNeg + plan[iNeg].dur;
  const ruido = (seg) => { const bf = oc.createBuffer(1, Math.ceil(sr * seg), sr), d = bf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return bf; };
  // vinil: soplido + chasquidos
  const vin = oc.createBufferSource(), vb = oc.createBuffer(1, Math.ceil(sr * T), sr), vd = vb.getChannelData(0);
  for (let i = 0; i < vd.length; i++) { vd[i] = (Math.random() * 2 - 1) * 0.012 + (Math.random() < 0.00018 ? (Math.random() - 0.5) * 0.9 : 0); }
  vin.buffer = vb; const vf = oc.createBiquadFilter(); vf.type = 'bandpass'; vf.frequency.value = 2500; vf.Q.value = 0.6; const vg = oc.createGain(); vg.gain.value = 0.9;
  vin.connect(vf); vf.connect(vg); vg.connect(M); vin.start(0);
  const golpe = (t, f0 = 110, f1 = 42, dec = 0.45, vol = 1) => { const o = oc.createOscillator(), g = oc.createGain(); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + 0.09); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dec); o.connect(g); g.connect(M); o.start(t); o.stop(t + dec + 0.05); };
  const tarola = (t, vol = 0.5) => { const s = oc.createBufferSource(); s.buffer = ruido(0.25); const f = oc.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1900; f.Q.value = 0.8; const g = oc.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.2); s.connect(f); f.connect(g); g.connect(M); s.start(t);
    const o = oc.createOscillator(), g2 = oc.createGain(); o.frequency.value = 190; g2.gain.setValueAtTime(vol * 0.5, t); g2.gain.exponentialRampToValueAtTime(0.001, t + 0.12); o.connect(g2); g2.connect(M); o.start(t); o.stop(t + 0.15); };
  const hat = (t, vol = 0.09) => { const s = oc.createBufferSource(); s.buffer = ruido(0.06); const f = oc.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = 7500; const g = oc.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.05); s.connect(f); f.connect(g); g.connect(M); s.start(t); };
  const ocho = (t, f, dur, vol = 0.75) => { const o = oc.createOscillator(), g = oc.createGain(), sh = oc.createWaveShaper(); const cu = new Float32Array(256); for (let i = 0; i < 256; i++) { const x = i / 128 - 1; cu[i] = Math.tanh(x * 2.2); } sh.curve = cu;
    o.frequency.setValueAtTime(f * 1.9, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.06); g.gain.setValueAtTime(vol, t); g.gain.setTargetAtTime(0.0001, t + dur * 0.6, dur * 0.25); o.connect(sh); sh.connect(g); g.connect(M); o.start(t); o.stop(t + dur + 0.3); };
  const acorde = (t, fs, dur, vol = 0.05) => fs.forEach(f => { const o = oc.createOscillator(), lp = oc.createBiquadFilter(), g = oc.createGain(); o.type = 'sawtooth'; o.frequency.value = f; lp.type = 'lowpass'; lp.frequency.value = 900; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.02); g.gain.setTargetAtTime(0.0001, t + 0.15, dur * 0.3); o.connect(lp); lp.connect(g); g.connect(M); o.start(t); o.stop(t + dur + 0.5); });
  // intro: subida de ruido hasta el bass y latidos graves
  const sub = oc.createBufferSource(); sub.buffer = ruido(tDrop); const hp = oc.createBiquadFilter(); hp.type = 'bandpass'; hp.Q.value = 1.2; hp.frequency.setValueAtTime(300, 0); hp.frequency.exponentialRampToValueAtTime(6000, tDrop);
  const sg = oc.createGain(); sg.gain.setValueAtTime(0.0001, 0); sg.gain.exponentialRampToValueAtTime(0.35, tDrop - 0.05); sg.gain.linearRampToValueAtTime(0, tDrop); sub.connect(hp); hp.connect(sg); sg.connect(M); sub.start(0);
  for (let t = 0; t < tDrop - 0.3; t += b * 2) golpe(t, 70, 38, 0.6, 0.35);
  // el bass: golpe enorme y patrón boom-bap hasta el silencio
  golpe(tDrop, 140, 32, 1.4, 1.2); ocho(tDrop, 55, 2 * b);
  const notas = [55, 43.65, 65.41, 49]; const ac = [[220, 261.6, 329.6], [174.6, 220, 261.6], [261.6, 329.6, 392], [196, 246.9, 293.7]];
  for (let t = tDrop, k = 0; t < tNeg - 0.05; t += b, k++) {
    const beat = k % 4, bar = Math.floor(k / 4) % 4;
    if (beat === 0 && k) golpe(t, 120, 42, 0.45, 1);
    if (beat === 0) { ocho(t, notas[bar], 1.4 * b); acorde(t, ac[bar], 2 * b); }
    if (beat === 2) { golpe(t + b * 0.5, 120, 42, 0.4, 0.85); ocho(t + b * 0.5, notas[bar], 0.9 * b, 0.6); }
    if (beat === 1 || beat === 3) tarola(t);
    hat(t); hat(t + b * 0.58, 0.06);
  }
  // final: golpe grande y cola
  golpe(tFin, 150, 30, 2.2, 1.3); ocho(tFin, 41.2, 4 * b, 0.85); acorde(tFin, [110, 164.8, 220, 261.6], 6 * b, 0.06); tarola(tFin, 0.6);
  // silencio total en el negro (sólo vinil bajito)
  vg.gain.setValueAtTime(0.9, tNeg); vg.gain.linearRampToValueAtTime(0.25, tNeg + 0.05); vg.gain.setValueAtTime(0.25, tFin - 0.01); vg.gain.linearRampToValueAtTime(0.9, tFin);
  return oc.startRendering();
}
window.ciObj = () => CI; window.ciGuarda = ciGuarda; window.CI_BASE = CI_BASE; window.ciPon = o => { CI = Object.assign(CI_BASE(), o); ciGuarda(); };
window.mCuadro = mCuadro; window.mRitmo = mRitmo; window.mArmar = mArmar; window.mRojo = mRojo;
