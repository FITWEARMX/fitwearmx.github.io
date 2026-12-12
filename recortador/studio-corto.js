// FITWEARMX Studio · Cortometraje: fotos y cortes de video al ritmo, como cortometraje (1-3 fotos → corte de video → 1-2 fotos → corte…).
// Se carga al final de comercial.html; usa $ (studio-base), crearRitmo (studio-ritmo) y abrirDB (studio-creaciones).
// Cada cambio lleva su transición: foto→foto "golpe" (corte con zoom), foto→video "zoom de paso", video→foto "destello".
// A cada corte de video se le escoge el pedazo (desde qué segundo) y el encuadre; lo feo se brinca. Export MP4 con WebCodecs + mp4-muxer.

const CW = 1080, CH = 1920;
const CTRANS = { corte: 'Corte seco', golpe: 'Golpe (corte con zoom)', zoom: 'Zoom de paso', destello: 'Destello', negro: 'Sale de negro' };
// textos editables (letra, color, tamaño, separación) — studio-letras.js
const CL = { sub: { t: 'DROP DICIEMBRE', f: 'Anton', p: 400, s: 96, c: '#F4F1EC', e: 10, may: true }, c1: { t: 'DROP DICIEMBRE', f: 'Anton', p: 400, s: 122, c: '#EFE6D6', e: 8, may: true },
  c2: { t: 'Ordena con anticipo', f: 'Montserrat', p: 700, s: 40, c: '#FFFFFF', e: 8, may: true }, c3: { t: 'Link en mi perfil', f: 'Montserrat', p: 700, s: 30, c: '#FFFFFF', e: 6, may: true } };
const cL = (k, x, y, alfa) => window.Letras ? Letras.letraDibuja(cx, CL[k], x, y, { alfa, base: 'alphabetic', maxW: 1000 }) : cLetras(CL[k].t, '96px Anton', x, y, CL[k].c, 8, 'center', alfa);
const C = { material: [], plan: [], bpm: 120, fps: 60, esc: 2, titulo: true, sub: 'DROP DICIEMBRE', cierre1: 'DROP DICIEMBRE', cierre2: 'Ordena con anticipo', cierre3: 'Link en mi perfil',
  marca: 'logo-breathe-blanco.png', audio: null, tocando: false, raf: 0, ac: null, fuente: null, imgs: {} };
const cc = document.createElement('canvas'); cc.width = CW * C.esc; cc.height = CH * C.esc;
let cx = cc.getContext('2d');
const cBeat = () => 60 / C.bpm;

// ---------- material ----------
const cImg = src => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = no; im.src = src; });
// el video se carga completo en memoria (blob) para poder brincar a cualquier segundo; si no, algunos servidores lo dejan congelado en el primer cuadro
const cVid = async src => { if (!/^blob:/.test(src)) src = URL.createObjectURL(await (await fetch(src)).blob()); return cVidUrl(src); };
const cVidUrl = src => new Promise((ok, no) => { const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.src = src; v.onloadeddata = () => ok(v); v.onerror = no; });
async function cAgregar(src, nombre, esVideo) {
  const m = { id: nombre + '·' + C.material.length, nombre, tipo: esVideo ? 'video' : 'foto' };
  if (esVideo) m.vid = await cVid(src); else { m.img = await cImg(src); m.mini = src; }
  C.material.push(m); return m;
}
async function cSubir(files) {
  for (const f of files) {
    const v = f.type.startsWith('video') || /\.(mov|mp4|m4v)$/i.test(f.name);
    try { await cAgregar(URL.createObjectURL(f), f.name, v); cGuardarMat(f); cAviso(`Subiendo… ${C.material.length}`); } catch (e) { cAviso('No pude abrir ' + f.name); }
  }
  C.pedazos = []; cAviso(`Listo: ${C.material.filter(m => m.tipo === 'video').length} videos y ${C.material.filter(m => m.tipo === 'foto').length} fotos. Pica “🎞 Elegir pedacitos y fotos”.`);
}
const cTam = m => m.vid ? [m.vid.videoWidth, m.vid.videoHeight] : [m.img.naturalWidth, m.img.naturalHeight];
async function cLogo(src) { if (src === 'sin-logo' || /^subido:/.test(src)) return C.imgs[src] || null; if (!C.imgs[src]) C.imgs[src] = await cImg(src); return C.imgs[src]; }

// ---------- armar solo: grupos de 1-3 fotos y entre cada grupo un corte de video ----------
// Cada video se parte en pedazos distintos (se brinca el primer 0.4 s y el último 0.6 s); encuadres abierto/medio/cerrado para que no se repita.
function cArmar(op = {}) {
  const b = cBeat(), fotos = op.fotos || C.material.filter(m => m.tipo === 'foto'), vids = C.material.filter(m => m.tipo === 'video');
  const grupos = [], tam = op.grupos || [3, 2, 1, 2, 3, 2, 1, 2];
  for (let i = 0, g = 0; i < fotos.length; g++) { const n = tam[g % tam.length]; grupos.push(fotos.slice(i, i + n)); i += n; }
  const nCortes = Math.max(1, grupos.length + (op.abreConVideo === false ? 0 : 1) - 1);
  const pedazos = [], encuadre = [1, 1.35, 1.7, 1.15, 1.55], focos = [[0.5, 0.42], [0.36, 0.34], [0.64, 0.5], [0.5, 0.28], [0.42, 0.58], [0.6, 0.36]];
  vids.forEach((m, k) => {
    const n = Math.ceil(nCortes / vids.length) + (k === 0 ? 1 : 0), d = m.vid.duration, a = 0.4, z = Math.max(a + 1, d - 0.6 - 2 * b);
    for (let j = 0; j < n; j++) pedazos.push({ m, ini: +(a + (z - a) * (n === 1 ? 0 : j / (n - 1))).toFixed(2), zoom: encuadre[(j + k * 2) % encuadre.length], fx: focos[(j + k * 3) % focos.length][0], fy: focos[(j + k * 3) % focos.length][1] });
  });
  // revolver los pedazos alternando videos (o usar los que eligió el dueño, en su orden)
  const porVid = vids.map(v => pedazos.filter(p => p.m === v));
  let cola = [];
  if (op.pedazos) cola = op.pedazos.map(p => ({ m: p.m, ini: p.ini, zoom: 1, fx: 0.5, fy: 0.45 }));
  else for (let j = 0; cola.length < pedazos.length; j++) porVid.forEach(l => l[j] && cola.push(l[j]));
  const plan = [], idx = m => C.material.indexOf(m);
  const tomaVideo = (p, dur, extra = {}) => plan.push({ m: idx(p.m), ini: p.ini, dur, zoom: p.zoom, fx: p.fx, fy: p.fy, entra: plan.length ? 'zoom' : 'negro', ...extra });
  if (op.abreConVideo !== false && cola.length) tomaVideo(cola.shift(), 4 * b, { zoom: 1, fx: 0.5, fy: 0.42, titulo: C.titulo });
  grupos.forEach((g, gi) => {
    g.forEach((f, fi) => plan.push({ m: idx(f), dur: (op.fotoBeats || 1) * b, zoom: 1, fx: 0.5, fy: 0.4, ajuste: 'cubrir', entra: fi === 0 && plan.length ? (C.material[plan[plan.length - 1].m].tipo === 'video' ? 'destello' : 'golpe') : (plan.length ? 'golpe' : 'negro') }));
    if (gi < grupos.length - 1 && cola.length) tomaVideo(cola.shift(), (op.videoBeats || 2) * b);
  });
  while (op.pedazos && cola.length) tomaVideo(cola.shift(), (op.videoBeats || 2) * b);   // que salgan todos los pedacitos que eligió
  plan.push({ cierre: true, dur: 6 * b, entra: 'negro' });
  C.plan = plan; return plan;
}
const cTotal = () => C.plan.reduce((s, p) => s + p.dur, 0);
function cDonde(t) {
  let a = 0;
  for (let i = 0; i < C.plan.length; i++) { const p = C.plan[i]; if (t < a + p.dur || i === C.plan.length - 1) return { i, p, tl: Math.max(0, t - a), ini: a }; a += p.dur; }
}

// ---------- dibujo ----------
const cGranos = [...Array(4)].map(() => {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), d = g.createImageData(256, 256);
  for (let i = 0; i < d.data.length; i += 4) { const v = Math.random() * 255; d.data[i] = d.data[i + 1] = d.data[i + 2] = v; d.data[i + 3] = 255; }
  g.putImageData(d, 0, 0); return c;
});
const ease = p => p * p * (3 - 2 * p);
const ZT = 0.22;   // largo del zoom de paso
function cFuente(m, src, s, fx, fy, blur, filtro) {
  const [w, h] = cTam(m); if (!w) return;
  const W = w * s, H = h * s; let x = CW / 2 - fx * W, y = CH / 2 - fy * H;
  x = Math.min(0, Math.max(CW - W, x)); y = Math.min(0, Math.max(CH - H, y));
  cx.save(); cx.filter = filtro + (blur > 0.3 ? ` blur(${blur.toFixed(1)}px)` : ''); cx.drawImage(src, x, y, W, H); cx.restore();
}
function cToma(i, tl) {
  const p = C.plan[i], m = C.material[p.m]; if (!m) return;
  const sig = C.plan[i + 1], [w, h] = cTam(m), cub = Math.max(CW / w, CH / h), pr = Math.min(1, tl / p.dur);
  let s = cub * p.zoom * (1 + (m.tipo === 'foto' ? 0.06 : 0.1) * pr), blur = 0;
  if (p.entra === 'golpe' || p.entra === 'destello') s *= 1 + 0.07 * Math.exp(-tl * 11);
  if (p.entra === 'zoom' && tl < ZT) { const e = 1 - ease(tl / ZT); s *= 1 + 0.32 * e; blur += 22 * e; }
  if (sig && sig.entra === 'zoom' && p.dur - tl < ZT) { const e = ease(1 - (p.dur - tl) / ZT); s *= 1 + 0.45 * e * e; blur += 26 * e; }
  const filtro = m.tipo === 'video' ? 'brightness(1.28) contrast(1.12) saturate(1.05)' : 'contrast(1.06) saturate(1.04)';
  if (m.tipo === 'foto' && p.ajuste === 'completo') {
    cFuente(m, m.img, cub * 1.1, 0.5, 0.5, 34, 'brightness(.3) ' + filtro);
    const sf = CW / w * (1 + 0.04 * pr) * (s / (cub * p.zoom * (1 + 0.06 * pr))), W = w * sf, H = h * sf;
    cx.save(); cx.filter = filtro + (blur > 0.3 ? ` blur(${blur.toFixed(1)}px)` : ''); cx.drawImage(m.img, (CW - W) / 2, (CH - H) / 2, W, H); cx.restore();
  } else cFuente(m, m.vid || m.img, s, p.fx, p.fy, blur, filtro);
  if (p.entra === 'destello' && tl < 0.16) { cx.fillStyle = `rgba(255,255,255,${0.85 * (1 - tl / 0.16)})`; cx.fillRect(0, 0, CW, CH); }
  if (p.entra === 'negro' && tl < 0.3) { cx.fillStyle = `rgba(0,0,0,${1 - ease(tl / 0.3)})`; cx.fillRect(0, 0, CW, CH); }
  if (p.titulo) cTitulo(tl, p.dur);
}
function cLetras(t, font, x, y, color, esp = 0, al = 'center', alfa = 1) {
  cx.save(); cx.globalAlpha = alfa; cx.font = font; cx.letterSpacing = esp + 'px'; cx.textAlign = al; cx.textBaseline = 'alphabetic'; cx.fillStyle = color;
  cx.shadowColor = 'rgba(0,0,0,.6)'; cx.shadowBlur = 18; cx.fillText(t, x + (al === 'center' ? esp / 2 : 0), y); cx.restore();
}
const MORADO = '#8b7bff';
function cTitulo(tl, dur) {
  const a = Math.min(1, Math.max(0, (tl - 0.2) / 0.35)) * Math.min(1, Math.max(0, (dur - tl) / 0.2)), lg = C.imgs[C.marca];
  cx.save(); cx.fillStyle = `rgba(0,0,0,${0.35 * a})`; cx.fillRect(0, 0, CW, CH); cx.restore();
  if (lg) { const w = 820 * (0.96 + 0.04 * ease(Math.min(1, tl / 1.2))), h = w * lg.height / lg.width; cx.save(); cx.globalAlpha = a; cx.shadowColor = 'rgba(0,0,0,.7)'; cx.shadowBlur = 30; cx.drawImage(lg, (CW - w) / 2, 860 - h, w, h); cx.restore(); }
  cx.save(); cx.globalAlpha = a; cx.fillStyle = MORADO; const lw = 140 * ease(Math.min(1, Math.max(0, (tl - 0.35) / 0.4))); cx.fillRect(CW / 2 - lw / 2, 900, lw, 4); cx.restore();
  cL('sub', CW / 2, 1030, Math.min(1, Math.max(0, (tl - 0.45) / 0.3)) * Math.min(1, (dur - tl) / 0.2));
}
function cCierre(tl, dur) {
  // fondo: la última foto borrosa y oscura
  const ult = [...C.plan].reverse().find(p => !p.cierre && C.material[p.m] && C.material[p.m].tipo === 'foto'), m = ult && C.material[ult.m];
  cx.fillStyle = '#07070b'; cx.fillRect(0, 0, CW, CH);
  if (m) { const [w, h] = cTam(m); cFuente(m, m.img, Math.max(CW / w, CH / h) * (1.12 + 0.04 * tl / dur), 0.5, 0.45, 26, 'brightness(.32) saturate(.8)'); }
  const ap = (d, l = 0.35) => Math.min(1, Math.max(0, (tl - d) / l));
  const lg = C.imgs[C.marca], fw = C.imgs['logo-fw-blanco.png'];
  if (lg) { const w = 640, h = w * lg.height / lg.width; cx.save(); cx.globalAlpha = ap(0.1); cx.drawImage(lg, (CW - w) / 2, 700 - h + 20 * (1 - ap(0.1)), w, h); cx.restore(); }
  cL('c1', CW / 2, 850 + 18 * (1 - ap(0.25)), ap(0.25));
  cx.save(); cx.fillStyle = MORADO; const lw = 160 * ease(ap(0.45)); cx.fillRect(CW / 2 - lw / 2, 900, lw, 4); cx.restore();
  cL('c2', CW / 2, 985, ap(0.6));
  if (fw) { const w = 300, h = w * fw.height / fw.width; cx.save(); cx.globalAlpha = ap(0.95) * 0.95; cx.drawImage(fw, (CW - w) / 2, 1070, w, h); cx.restore(); }
  cx.save(); cx.globalAlpha = ap(1.25); cx.beginPath(); cx.roundRect(CW / 2 - 230, 1290, 460, 74, 37); cx.strokeStyle = 'rgba(255,255,255,.75)'; cx.lineWidth = 2; cx.stroke(); cx.restore();
  cL('c3', CW / 2, 1338, ap(1.25));
  if (tl < 0.3) { cx.fillStyle = `rgba(0,0,0,${1 - ease(tl / 0.3)})`; cx.fillRect(0, 0, CW, CH); }
}
function cCuadro(t) {
  if (C.estilo === 'cine' && window.mCuadro) return mCuadro(t);   // estilo intro de cine (studio-corto-cine.js)
  cx.setTransform(C.esc, 0, 0, C.esc, 0, 0);
  cx.fillStyle = '#000'; cx.fillRect(0, 0, CW, CH);
  if (!C.plan.length) return;
  const { i, p, tl } = cDonde(t);
  if (p.cierre) cCierre(tl, p.dur); else cToma(i, tl);
  const vi = cx.createRadialGradient(CW / 2, CH / 2, CH * 0.3, CW / 2, CH / 2, CH * 0.78);
  vi.addColorStop(0, 'rgba(0,0,0,0)'); vi.addColorStop(1, 'rgba(0,0,0,.5)'); cx.fillStyle = vi; cx.fillRect(0, 0, CW, CH);
  cx.save(); cx.globalAlpha = 0.06; cx.globalCompositeOperation = 'overlay'; cx.fillStyle = cx.createPattern(cGranos[Math.floor(t * 30) % 4], 'repeat'); cx.fillRect(0, 0, CW, CH); cx.restore();
  const T = cTotal(); if (t > T - 0.5) { cx.fillStyle = `rgba(0,0,0,${(t - (T - 0.5)) / 0.5})`; cx.fillRect(0, 0, CW, CH); }
}
// videos al segundo exacto (para exportar) o aproximado (vista previa)
function cMomento(t, exacto) {
  const { p, tl } = cDonde(t), proms = [];
  if (p && !p.cierre) {
    const m = C.material[p.m];
    if (m && m.vid) {
      const obj = Math.min(m.vid.duration - 0.05, (p.ini || 0) + tl);
      if (exacto && Math.abs(m.vid.currentTime - obj) > 0.004) proms.push(new Promise(r => { m.vid.addEventListener('seeked', r, { once: true }); m.vid.currentTime = obj; }));
      else if (!exacto && Math.abs(m.vid.currentTime - obj) > 0.25) m.vid.currentTime = obj;
    }
  }
  return Promise.all(proms);
}
async function cPreparar() { await Promise.all([cLogo(C.marca), cLogo('logo-fw-blanco.png')]); if (window.Letras) await Letras.letraCargar(...Object.values(CL)); try { await document.fonts.load('96px Anton'); await document.fonts.load('700 40px Montserrat'); } catch (e) {} }

// ---------- música (ritmo propio sin derechos) ----------
async function cAudio() {
  const T = cTotal();
  if (C.audio && C.audio.duration >= T) return C.audio;
  if (C.musica) return (C.audio = cRecorta(C.musica, C.musicaDesde || 0, T + 0.5));
  if (C.estilo === 'cine' && window.mRitmo) return (C.audio = await mRitmo(T + 0.5));
  const wav = await crearRitmo(C.bpm, T + 1), ac = new (window.AudioContext || window.webkitAudioContext)();
  C.audio = await ac.decodeAudioData(await wav.arrayBuffer()); ac.close(); return C.audio;
}

// ---------- exportar MP4 (regresa el blob) ----------
async function cExportar(av = () => {}) {
  if (!window.VideoEncoder || !window.AudioEncoder) throw new Error('Para crear el MP4 usa Google Chrome en la Mac.');
  await cPreparar();
  const { Muxer, ArrayBufferTarget } = await import('https://cdn.jsdelivr.net/npm/mp4-muxer@5.1.3/+esm');
  const W = cc.width, H = cc.height, fps = C.fps, buf = await cAudio(), sr = buf.sampleRate, dur = cTotal(), n = Math.ceil(dur * fps);
  const cfgV = { codec: W > 2000 ? 'avc1.640034' : 'avc1.640028', width: W, height: H, bitrate: C.mbps ? C.mbps * 1e6 : (W > 2000 ? 60e6 : 20e6),   // C.mbps = versión ligera para mandar
    framerate: fps };
  if (!(await VideoEncoder.isConfigSupported(cfgV)).supported) cfgV.codec = 'avc1.640033';
  const muxer = new Muxer({ target: new ArrayBufferTarget(), fastStart: 'in-memory', video: { codec: 'avc', width: W, height: H, frameRate: fps }, audio: { codec: 'aac', numberOfChannels: 2, sampleRate: sr } });
  let error = null;
  const ve = new VideoEncoder({ output: (ch, meta) => muxer.addVideoChunk(ch, meta), error: e => error = e }); ve.configure(cfgV);
  const ae = new AudioEncoder({ output: (ch, meta) => muxer.addAudioChunk(ch, meta), error: e => error = e });
  ae.configure({ codec: 'mp4a.40.2', numberOfChannels: 2, sampleRate: sr, bitrate: 192000 });
  const largo = Math.floor(dur * sr), L = buf.getChannelData(0), R = buf.getChannelData(buf.numberOfChannels > 1 ? 1 : 0), caida = Math.floor(0.8 * sr);
  for (let i = 0; i < largo; i += 1024) {
    const k = Math.min(1024, largo - i), d = new Float32Array(k * 2);
    for (let j = 0; j < k; j++) { const v = Math.min(1, (largo - i - j) / caida); d[j] = L[i + j] * v; d[k + j] = R[i + j] * v; }
    const ad = new AudioData({ format: 'f32-planar', sampleRate: sr, numberOfFrames: k, numberOfChannels: 2, timestamp: Math.round(i / sr * 1e6), data: d }); ae.encode(ad); ad.close();
  }
  for (let i = 0; i < n && !error; i++) {
    const t = i / fps; await cMomento(t, true); cCuadro(t);
    const vf = new VideoFrame(cc, { timestamp: Math.round(t * 1e6), duration: Math.round(1e6 / fps) });
    ve.encode(vf, { keyFrame: i % (fps * 2) === 0 }); vf.close();
    if (ve.encodeQueueSize > 6) await new Promise(r => ve.addEventListener('dequeue', r, { once: true }));
    if (i % 20 === 0) av(`Creando cuadro ${i} de ${n}…`);
  }
  await ve.flush(); await ae.flush(); if (error) throw error;
  muxer.finalize(); return new Blob([muxer.target.buffer], { type: 'video/mp4' });
}
function cCalidad(esc, fps) { C.esc = esc; C.fps = fps; cc.width = CW * esc; cc.height = CH * esc; cx = cc.getContext('2d'); }

// ---------- ventana ----------
const cEst = document.createElement('style');
cEst.textContent = `.c-caja{width:min(1100px,100%)}.c-cuerpo{display:grid;grid-template-columns:1fr 320px;gap:14px;padding:14px;overflow:auto}
.c-cuerpo h4{margin:12px 0 6px;font-size:.75rem;color:var(--text-muted);text-transform:uppercase;letter-spacing:.06em}.c-cuerpo h4:first-child{margin-top:0}
.c-campo{width:100%;background:var(--bg);color:#fff;border:1px solid var(--border);border-radius:10px;padding:7px 9px;font:inherit;box-sizing:border-box;margin-bottom:6px}
.c-tomas{display:flex;flex-direction:column;gap:6px;max-height:56vh;overflow:auto}.c-toma{display:grid;grid-template-columns:44px 1fr auto;gap:8px;align-items:center;background:var(--bg);border:1px solid var(--border);border-radius:10px;padding:6px}
.c-toma .ft{width:44px;height:56px;border-radius:6px;background:#222 center/cover;display:grid;place-items:center;font-size:1.2rem}.c-toma .ed{display:flex;gap:6px;flex-wrap:wrap;align-items:center;font-size:.8rem;color:var(--text-muted)}
.c-toma input,.c-toma select{background:#0008;color:#fff;border:1px solid var(--border);border-radius:6px;padding:2px 4px;font:inherit;font-size:.8rem;width:64px}.c-toma select{width:auto}.c-toma .bt button{padding:2px 7px}
.c-vista{position:sticky;top:0;align-self:start}.c-vista canvas{width:100%;max-width:300px;aspect-ratio:9/16;border-radius:12px;background:#000;display:block}.c-acc{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}
@media (max-width:760px){.c-cuerpo{grid-template-columns:1fr}}`;
document.head.append(cEst);
const cModal = document.createElement('div'); cModal.className = 'modal'; cModal.id = 'modalCorto'; cModal.hidden = true;
cModal.innerHTML = `<div class="modal-caja c-caja"><div class="modal-top"><b>🎬 Cortometraje · fotos y cortes de video al ritmo</b><span style="flex:1"></span><button type="button" id="cCerrar">Cerrar</button></div>
<div class="c-cuerpo"><div><h4>1 · Material (fotos y videos, todos los que quieras)</h4>
<div class="c-acc"><button type="button" id="cSubirB">＋ Subir fotos o videos</button><button type="button" id="cCarpetaB">📁 Subir carpeta</button><button type="button" class="pri" id="cElegirB">🎞 Elegir pedacitos y fotos</button><button type="button" id="cArmarB">✨ Armar solo</button></div>
<input type="file" id="cArchivos" accept="image/*,video/*,.mov,.mp4,.m4v" multiple hidden><input type="file" id="cCarpeta" webkitdirectory multiple hidden>
<div id="cAjustes"></div><h4>2 · Tomas (cada video: desde qué segundo y qué tan cerca; picas una para verla)</h4><div class="c-tomas" id="cTomas"><p class="vacio">Sube tu material y pica “Armar solo”.</p></div></div>
<div class="c-vista"><h4>Estilo</h4><select id="cEstilo" class="c-campo"><option value="cine">🎬 Intro de cine (negro, parpadeos, bass) ★</option><option value="normal">Normal (color, destellos)</option></select>
<canvas id="cLienzo" width="540" height="960"></canvas><input type="range" id="cBarra" min="0" max="10" step="0.01" value="0" style="width:100%;max-width:300px">
<select id="cCal" class="c-campo"><option value="2,60" selected>Descargar en 4K · 60 fps</option><option value="1,30">Descargar en 1080p · 30 fps (más rápido)</option></select><p class="vacio" id="cAviso"></p>
<div class="c-acc"><button type="button" id="cVer">▶ Vista previa</button><button type="button" class="pri" id="cCrear">Crear MP4 🎬</button></div></div></div></div>`;
document.body.append(cModal);
const cv = $('cLienzo').getContext('2d');
const cAviso = t => { $('cAviso').textContent = t; };
const cVista = t => { cCuadro(t); cv.drawImage(cc, 0, 0, 540, 960); };
function cPintar() {
  const L = $('cTomas'); L.innerHTML = '';
  C.plan.forEach((p, i) => {
    const d = document.createElement('div'); d.className = 'c-toma'; const m = C.material[p.m];
    d.innerHTML = `<div class="ft"></div><div><b></b><div class="ed"></div></div><div class="bt"><button type="button" data-a="sube">↑</button><button type="button" data-a="baja">↓</button><button type="button" data-a="quita">✕</button></div>`;
    const ft = d.querySelector('.ft'); if (!m) ft.textContent = p.cierre ? '🏁' : p.negro ? '⬛' : '✨'; else if (m.mini) ft.style.backgroundImage = `url("${m.mini}")`; else ft.textContent = '🎬';
    d.querySelector('b').textContent = !m ? (p.cierre ? 'Cierre' : p.negro ? 'Silencio en negro' : 'Golpe de luz') : (p.hoja ? 'Hojeado · ' : '') + (m.tipo === 'video' ? 'Corte de video' : 'Foto') + ' · ' + m.nombre.slice(0, 28);
    const ed = d.querySelector('.ed'), campo = (txt, k, paso, conv = Number) => { const l = document.createElement('label'); l.textContent = txt + ' '; const inp = document.createElement('input'); inp.type = 'number'; inp.step = paso; inp.value = p[k]; inp.onchange = () => { p[k] = conv(inp.value); C.audio = null; cAviso(`Dura ${cTotal().toFixed(1)} s`); let a = 0; for (let j = 0; j < i; j++) a += C.plan[j].dur; cIr(a + p.dur * 0.5); }; l.append(inp); ed.append(l); };
    campo('seg', 'dur', 0.25);
    if (m && m.tipo === 'video') campo('desde', 'ini', 0.1);
    if (m && !p.hoja) { if (p.zoom == null) p.zoom = 1; if (p.fy == null) p.fy = 0.45; campo('cerca', 'zoom', 0.05); campo('↕', 'fy', 0.05); }
    if (m && !p.hoja && C.estilo !== 'cine') { const s = document.createElement('select'); for (const [k, v] of Object.entries(CTRANS)) s.add(new Option(v, k, false, p.entra === k)); s.onchange = () => p.entra = s.value; ed.append(s); }
    d.onclick = e => { const a = e.target.dataset.a; let ini = 0; for (let j = 0; j < i; j++) ini += C.plan[j].dur;
      if (a === 'quita') C.plan.splice(i, 1); else if (a === 'sube' && i) C.plan.splice(i - 1, 0, ...C.plan.splice(i, 1)); else if (a === 'baja') C.plan.splice(i + 1, 0, ...C.plan.splice(i, 1)); else { cIr(ini + p.dur * 0.5); return; }
      C.audio = null; cPintar(); };
    L.append(d);
  });
  $('cBarra').max = cTotal().toFixed(2);
  if (C.plan.length) { cAviso(`${C.plan.length} tomas · ${cTotal().toFixed(1)} s`); cPreparar().then(() => cIr(Math.min(cQuieto, cTotal() - 0.05))); }
}
async function cVer() {
  if (C.tocando) return cParar();
  if (!C.plan.length) return cAviso('Primero sube material y pica “Armar solo”.');
  await cPreparar(); const buf = await cAudio(), T = cTotal();
  C.ac = new (window.AudioContext || window.webkitAudioContext)(); C.fuente = C.ac.createBufferSource(); C.fuente.buffer = buf; C.fuente.connect(C.ac.destination);
  const t0 = C.ac.currentTime + 0.05; C.fuente.start(t0); C.tocando = true; $('cVer').textContent = '■ Parar';
  const ant = C.esc; cCalidad(1, C.fps);
  const paso = () => { const t = C.ac.currentTime - t0; if (t >= T) { cCalidad(ant, C.fps); return cParar(); } cMomento(Math.max(0, t), false); cVista(Math.max(0, t)); $('cBarra').value = t; C.raf = requestAnimationFrame(paso); };
  paso();
}
function cParar() { cancelAnimationFrame(C.raf); C.tocando = false; $('cVer').textContent = '▶ Vista previa'; try { C.fuente && C.fuente.stop(); C.ac && C.ac.close(); } catch (e) {} if (C.esc !== +$('cCal').value.split(',')[0]) cCalidad(+$('cCal').value.split(',')[0], C.fps); }
async function cCrear() {
  if (!C.plan.length) return cAviso('Primero sube material y pica “Armar solo”.');
  if (C.tocando) cParar(); $('cCrear').disabled = true;
  try {
    const blob = await cExportar(cAviso), d = new Date(), dos = x => String(x).padStart(2, '0');
    const nom = `cortometraje-fitwearmx-${d.getFullYear()}${dos(d.getMonth() + 1)}${dos(d.getDate())}-${dos(d.getHours())}${dos(d.getMinutes())}.mp4`;
    try { const db = await abrirDB(); db.transaction('creaciones', 'readwrite').objectStore('creaciones').put({ id: Date.now(), nombre: nom, fecha: d.toISOString(), blob, dur: cTotal(), modo: 'Cortometraje' }); } catch (e) {}
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nom; a.textContent = '⬇️ ' + nom + ' (' + (blob.size / 1048576).toFixed(1) + ' MB)';
    $('cAviso').innerHTML = '✅ Listo. También quedó en Mis creaciones. '; $('cAviso').append(a); a.click();
  } catch (e) { cAviso('No se pudo crear: ' + (e.message || e)); }
  $('cCrear').disabled = false;
}
$('cCerrar').onclick = () => { if (C.tocando) cParar(); cModal.hidden = true; };
cModal.onclick = e => { if (e.target === cModal) $('cCerrar').onclick(); };
$('cSubirB').onclick = () => $('cArchivos').click();
$('cArchivos').onchange = e => { cSubir([...e.target.files]); e.target.value = ''; };
const cEsCine = () => $('cEstilo').value === 'cine' && window.mArmar;
function cArmarSegun(fotos, pedazos) {
  C.ultFotos = fotos; C.ultPed = pedazos;
  if (cEsCine()) {
    const fs = fotos || C.material.filter(m => m.tipo === 'foto');
    const ps = pedazos || C.material.filter(m => m.tipo === 'video').flatMap(m => [0.25, 0.5, 0.75].map(f => ({ m, ini: +(m.vid.duration * f).toFixed(2) })));
    mArmar(fs, ps);
  } else { C.estilo = 'normal'; C.bpm = 120; cArmar(fotos || pedazos ? { fotos, pedazos } : {}); }
  C.audio = null; cPintar();
}
$('cArmarB').onclick = () => cArmarSegun();
$('cEstilo').onchange = () => { if (C.plan.length) cArmarSegun(); };
$('cCarpetaB').onclick = () => $('cCarpeta').click();
$('cCarpeta').onchange = e => { cSubir([...e.target.files].filter(f => /^(image|video)\//.test(f.type) || /\.(mov|mp4|m4v|jpe?g|png|webp)$/i.test(f.name)).sort((a, b) => a.name.localeCompare(b.name))); e.target.value = ''; };
// ---------- vista en un segundo exacto (barra de abajo) ----------
let cQuieto = 1;
async function cIr(t) { if (C.tocando) cParar(); cQuieto = Math.max(0, t); $('cBarra').value = cQuieto; await cPreparar(); await cMomento(cQuieto, true); cVista(cQuieto); }
$('cBarra').oninput = e => cIr(+e.target.value);
// ---------- canción propia (en lugar del beat) ----------
function cRecorta(buf, desde, T) {
  const sr = buf.sampleRate, n = Math.ceil(T * sr), o = new AudioBuffer({ numberOfChannels: 2, length: n, sampleRate: sr }), d0 = Math.floor(desde * sr), vol = (window.ciObj ? ciObj().volumen : 1);
  for (let ch = 0; ch < 2; ch++) { const src = buf.getChannelData(Math.min(ch, buf.numberOfChannels - 1)), dst = o.getChannelData(ch);
    for (let i = 0; i < n; i++) { const j = d0 + i; dst[i] = j < src.length ? src[j] * vol * Math.min(1, i / (0.03 * sr)) : 0; } }
  return o;
}
// ---------- ajustes: todo lo del estilo se puede cambiar ----------
function cAjustes() {
  const A = $('cAjustes'); A.innerHTML = ''; if (!window.Letras || !window.ciObj) return;
  const { ajCampo: F, ajGrupo: G } = Letras, ci = ciObj();
  let esp = 0; const ver = () => { ciGuarda(); C.audio = null; clearTimeout(esp); esp = setTimeout(() => cIr(cQuieto), 120); };   // espera a que sueltes para no trabarse
  const rearma = () => { ciGuarda(); if (C.plan.length) cArmarSegun(C.ultFotos, C.ultPed); };
  const pct = v => Math.round(v * 100) + '%';
  const g1 = G('🎨 Color y efectos', true), c1 = g1.cuerpo;
  c1.append(F(ci, 'tono', 'Tono', { tipo: 'select', op: [['crema', 'Blanco y negro crema'], ['neutro', 'Blanco y negro puro'], ['color', 'Color natural']] }, ver),
    F(ci, 'rojo', 'Dejar el rojo a color', { tipo: 'check' }, ver),
    F(ci, 'contraste', 'Contraste', { tipo: 'rango', min: 0.8, max: 1.9, paso: 0.02, fmt: pct }, ver), F(ci, 'brillo', 'Brillo', { tipo: 'rango', min: 0.6, max: 1.6, paso: 0.02, fmt: pct }, ver),
    F(ci, 'parpadeo', 'Parpadeos', { tipo: 'rango', min: 0, max: 1.5, paso: 0.05, fmt: pct }, ver), F(ci, 'grano', 'Grano de película', { tipo: 'rango', min: 0, max: 0.35, paso: 0.01, fmt: v => Math.round(v / 0.35 * 100) + '%' }, ver),
    F(ci, 'vineta', 'Orillas oscuras', { tipo: 'rango', min: 0, max: 0.95, paso: 0.01, fmt: pct }, ver), F(ci, 'rayas', 'Rayitas de película', { tipo: 'check' }, ver),
    F(ci, 'fondo', 'Color de fondo', { tipo: 'color' }, ver), F(ci, 'barra', 'Color de la rayita', { tipo: 'color' }, ver));
  const g2 = G('⏱ Ritmo y orden'), c2 = g2.cuerpo;
  c2.append(F(ci, 'bpm', 'Velocidad (bpm)', { tipo: 'rango', min: 70, max: 140, paso: 1 }, (k, v) => { const ant = C.bpm || 92; C.plan.forEach(p => { if (!p.luz && !p.fin) p.dur *= ant / v; }); C.bpm = v; ciGuarda(); C.audio = null; cPintar(); }),
    F(ci, 'porBloque', 'Fotos entre cada video', { tipo: 'rango', min: 1, max: 8, paso: 1 }, rearma),
    F(ci, 'durFoto', 'Cuánto dura cada foto', { tipo: 'select', op: [[0.5, 'Medio tiempo (rápido)'], [1, '1 tiempo'], [2, '2 tiempos (lento)']] }, (k, v) => { ci.durFoto = +v; rearma(); }),
    F(ci, 'durVideo', 'Cuánto dura cada video', { tipo: 'select', op: [[1, '1 tiempo'], [1.5, '1½ tiempos'], [2, '2 tiempos'], [3, '3 tiempos']] }, (k, v) => { ci.durVideo = +v; rearma(); }),
    F(ci, 'hojeado', 'Fotos del hojeado (inicio)', { tipo: 'rango', min: 0, max: 30, paso: 1 }, rearma));
  const g3 = G('🎵 Música'), c3 = g3.cuerpo;
  c3.append(F(ci, 'volumen', 'Volumen', { tipo: 'rango', min: 0, max: 1.5, paso: 0.05, fmt: pct }, ver));
  const mu = document.createElement('div'); mu.className = 'aj-ancho c-acc'; mu.innerHTML = `<button type="button" id="cMusB">🎵 Usar mi canción</button><button type="button" id="cMusQ">Usar el beat</button><label style="font-size:.8rem;color:var(--text-muted)">desde seg <input type="number" id="cMusD" min="0" step="0.5" value="${C.musicaDesde || 0}" style="width:60px"></label><input type="file" id="cMusA" accept="audio/*,.mp3,.m4a,.wav" hidden><span id="cMusN" style="font-size:.8rem;color:var(--text-muted)">${C.musicaNom ? '🎵 ' + C.musicaNom : 'Beat propio del estilo'}</span>`;
  c3.append(mu);
  const g4 = G('🏁 Final y logos'), c4 = g4.cuerpo;
  c4.append(F(ci, 'fotosFondo', 'Fotos rápidas detrás del logo', { tipo: 'check' }, ver), F(ci, 'fwLogo', 'Logo FITWEARMX', { tipo: 'check' }, ver), F(ci, 'boton', 'Cuadrito del botón', { tipo: 'check' }, ver),
    F(ci, 'marcaTam', 'Tamaño del logo de marca', { tipo: 'rango', min: 300, max: 1000, paso: 10 }, ver));
  const lo = document.createElement('div'); lo.className = 'aj-ancho c-acc'; lo.innerHTML = `<button type="button" id="cLogoB">Cambiar logo de marca</button><button type="button" id="cLogoQ">Sin logo de marca</button><input type="file" id="cLogoA" accept="image/*" hidden>`; c4.append(lo);
  const g5 = G('🔤 Textos (letra, color, tamaño, separación)'); g5.cuerpo.id = 'cTextos';
  const re = document.createElement('div'); re.className = 'c-acc'; re.innerHTML = '<button type="button" id="cAjReset">Volver los ajustes a como venían</button>';
  A.append(g1, g2, g3, g4, g5, re);
  $('cMusB').onclick = () => $('cMusA').click();
  $('cMusA').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { const ac = new (window.AudioContext || window.webkitAudioContext)(); C.musica = await ac.decodeAudioData(await f.arrayBuffer()); ac.close(); C.musicaNom = f.name; C.audio = null; $('cMusN').textContent = '🎵 ' + f.name; } catch (er) { cAviso('No pude abrir esa canción.'); } };
  $('cMusQ').onclick = () => { C.musica = null; C.musicaNom = ''; C.audio = null; $('cMusN').textContent = 'Beat propio del estilo'; };
  $('cMusD').onchange = e => { C.musicaDesde = Math.max(0, +e.target.value || 0); C.audio = null; };
  $('cLogoB').onclick = () => $('cLogoA').click();
  $('cLogoA').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; const k = 'subido:' + f.name; C.imgs[k] = await cImg(URL.createObjectURL(f)); C.marca = k; cGuardarMat(new File([f], '__marca__' + f.name, { type: f.type })); cIrFinal(); };
  $('cLogoQ').onclick = () => { C.marcaAntes = C.marca; C.marca = 'sin-logo'; C.imgs['sin-logo'] = null; cIrFinal(); };
  $('cAjReset').onclick = () => { if (!confirm('¿Regresar color, efectos, ritmo y final a como venían?')) return; ciPon({}); cAjustes(); ver(); };
  cTextos();
}
function cIrFinal() { let a = 0; for (const p of C.plan) { if (p.cierre) break; a += p.dur; } cIr(a + 3.2); }
function cTextos() {
  const T = $('cTextos'); if (!T) return; T.innerHTML = ''; if (!window.Letras) return;
  const ver = () => { if (!C.plan.length || C.tocando) return; let a = 0; for (const p of C.plan) { if (p.cierre) break; a += p.dur; } cPreparar().then(() => cVista(a + 3)); };
  [['c1', 'Final · título'], ['c2', 'Final · frase'], ['c3', 'Final · botón'], ['sub', 'Inicio (estilo normal)']].forEach(([k, n]) => T.append(Letras.letraEditor(CL[k], ver, n)));
}
setTimeout(cAjustes, 0);
$('cCal').onchange = e => { const [s, f] = e.target.value.split(',').map(Number); cCalidad(s, f); };
$('cVer').onclick = cVer; $('cCrear').onclick = cCrear;
document.querySelectorAll('[data-corto]').forEach(b => b.onclick = e => { e.preventDefault(); cModal.hidden = false; cPintar(); });
// ---------- elegir: cada video se corta en pedacitos y el dueño escoge cuáles van y qué fotos (en el orden que los pica) ----------
C.pedazos = []; C.elegidos = { ped: [], fotos: [] };
async function cCortar(seg = 1.5) {
  C.pedazos = []; const mc = document.createElement('canvas'); mc.width = 135; mc.height = 240; const mx = mc.getContext('2d');
  for (const m of C.material.filter(m => m.tipo === 'video')) {
    const d = m.vid.duration, nv = C.material.filter(x => x.tipo === 'video').indexOf(m) + 1;
    for (let a = 0.3; a + seg <= d - 0.2; a += seg) {
      m.vid.currentTime = a + seg / 2; await new Promise(r => m.vid.addEventListener('seeked', r, { once: true }));
      const [w, h] = cTam(m), s = Math.max(135 / w, 240 / h); mx.fillStyle = '#000'; mx.fillRect(0, 0, 135, 240);
      mx.filter = 'brightness(1.3) contrast(1.1)'; mx.drawImage(m.vid, (135 - w * s) / 2, (240 - h * s) / 2, w * s, h * s); mx.filter = 'none';
      C.pedazos.push({ id: m.id + '@' + a.toFixed(1), m, ini: +a.toFixed(2), fin: +(a + seg).toFixed(2), mini: mc.toDataURL('image/jpeg', 0.75), nombre: 'Video ' + nv + ' · ' + a.toFixed(1) + '–' + (a + seg).toFixed(1) + ' s' });
    }
  }
}
const eEst = document.createElement('style');
eEst.textContent = `.e-caja{width:min(1200px,100%)}.e-cuerpo{padding:14px;overflow:auto;max-height:80vh}.e-cuerpo h4{margin:14px 0 6px;font-size:.78rem;color:var(--text-muted);text-transform:uppercase;letter-spacing:.06em}
.e-rej{display:grid;grid-template-columns:repeat(auto-fill,minmax(96px,1fr));gap:8px}.e-it{position:relative;aspect-ratio:9/16;border-radius:8px;background:#111 center/cover;border:2px solid transparent;cursor:pointer;overflow:hidden}
.e-it.foto{aspect-ratio:4/5}.e-it.on{border-color:var(--accent)}.e-it b{position:absolute;top:4px;left:4px;min-width:22px;height:22px;border-radius:11px;background:var(--accent);color:#fff;font-size:.75rem;display:none;place-items:center;padding:0 4px}
.e-it.on b{display:grid}.e-it span{position:absolute;left:0;right:0;bottom:0;background:#000a;color:#fff;font-size:.65rem;padding:2px 4px}.e-ver{display:flex;gap:14px;align-items:flex-start}
.e-ver video{width:150px;aspect-ratio:9/16;background:#000;border-radius:10px;object-fit:cover;filter:brightness(1.3) contrast(1.1)}.e-ver p{margin:0;color:var(--text-muted);font-size:.85rem;max-width:520px}`;
document.head.append(eEst);
const eModal = document.createElement('div'); eModal.className = 'modal'; eModal.id = 'modalElegir'; eModal.hidden = true;
eModal.innerHTML = `<div class="modal-caja e-caja"><div class="modal-top"><b>🎞 Elige tus pedacitos de video y tus fotos</b><span style="flex:1"></span><button type="button" id="eQuitar">Quitar todo</button><button type="button" class="pri" id="eListo">Armar con lo que elegí</button><button type="button" id="eCerrar">Cerrar</button></div>
<div class="e-cuerpo"><div class="e-ver"><video id="eVideo" muted playsinline loop></video><p id="eAviso">Pica un pedacito para verlo aquí y para escogerlo. El número es el orden en que sale. Pícalo otra vez para quitarlo. Luego escoge las fotos de la misma forma.</p></div>
<h4>1 · Pedacitos de video (cada uno 1.5 s)</h4><div class="e-rej" id="ePed"><p class="vacio">Cortando los videos…</p></div><h4>2 · Fotos</h4><div class="e-rej" id="eFotos"></div></div></div>`;
document.body.append(eModal);
let eLazo = null;
function eVer(p) {
  const v = $('eVideo'); clearInterval(eLazo); v.src = p.m.vid.src; v.currentTime = p.ini; v.play().catch(() => {});
  eLazo = setInterval(() => { if (v.currentTime >= p.fin || v.currentTime < p.ini - 0.1) v.currentTime = p.ini; }, 60);
}
function ePintar() {
  const E = C.elegidos, rej = (id, lista, clave, foto) => {
    const R = $(id); R.innerHTML = '';
    lista.forEach(it => { const d = document.createElement('div'); d.className = 'e-it' + (foto ? ' foto' : ''); const k = foto ? C.material.indexOf(it) : it.id, n = E[clave].indexOf(k);
      if (n >= 0) d.classList.add('on'); d.style.backgroundImage = `url("${it.mini}")`; d.innerHTML = `<b>${n + 1}</b><span></span>`; d.querySelector('span').textContent = foto ? it.nombre : it.nombre;
      d.onclick = () => { const i = E[clave].indexOf(k); if (i >= 0) E[clave].splice(i, 1); else E[clave].push(k); if (!foto) eVer(it); ePintar(); };
      R.append(d); });
  };
  rej('ePed', C.pedazos, 'ped', false); rej('eFotos', C.material.filter(m => m.tipo === 'foto'), 'fotos', true);
  $('eAviso').textContent = `Llevas ${E.ped.length} pedacitos de video y ${E.fotos.length} fotos. El número es el orden en que salen. Pícalo otra vez para quitarlo.`;
}
async function eAbrir() {
  if (!C.material.length) return cAviso('Primero sube tus fotos y videos.');
  eModal.hidden = false; if (!C.pedazos.length) { $('ePed').innerHTML = '<p class="vacio">Cortando los videos en pedacitos…</p>'; await cCortar(); }
  ePintar();
}
$('cElegirB').onclick = eAbrir;
$('eCerrar').onclick = () => { clearInterval(eLazo); $('eVideo').pause(); eModal.hidden = true; };
$('eQuitar').onclick = () => { C.elegidos = { ped: [], fotos: [] }; ePintar(); };
$('eListo').onclick = () => {
  const E = C.elegidos; if (!E.fotos.length && !E.ped.length) return ($('eAviso').textContent = 'Escoge al menos un pedacito o una foto.');
  $('eCerrar').onclick(); cArmarSegun(E.fotos.map(i => C.material[i]), E.ped.map(id => C.pedazos.find(p => p.id === id)));
};
// ---------- recortar a mano: escoges el video, lo recorres y marcas inicio y fin; el pedazo queda escogido ----------
const eRec = document.createElement('div'); eRec.className = 'e-rec';
eRec.innerHTML = `<div class="e-vids" id="eVids"></div><input type="range" id="eBarra" min="0" max="10" step="0.01" value="0" style="width:100%">
<div class="c-acc"><button type="button" id="eTocar">▶</button><button type="button" id="eIni">⏺ Inicio aquí</button><button type="button" class="pri" id="eFin">⏹ Fin aquí y agregar</button><span id="eMarca" style="color:var(--text-muted);font-size:.85rem"></span></div>`;
eModal.querySelector('.e-ver').append(eRec);
eEst.textContent += `.e-ver{flex-wrap:wrap}.e-rec{flex:1;min-width:260px;display:flex;flex-direction:column;gap:8px}.e-vids{display:flex;gap:6px;flex-wrap:wrap}.e-vids button.on{background:var(--accent);color:#fff}`;
const ER = { m: null, ini: null };
function eVids() {
  const L = $('eVids'); L.innerHTML = ''; const vs = C.material.filter(m => m.tipo === 'video');
  vs.forEach((m, i) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = '🎬 ' + (m.nombre.length > 22 ? 'Video ' + (i + 1) : m.nombre); b.className = ER.m === m ? 'on' : '';
    b.onclick = () => { ER.m = m; ER.ini = null; const v = $('eVideo'); clearInterval(eLazo); v.src = m.vid.src; v.currentTime = 0; $('eBarra').max = m.vid.duration.toFixed(2); $('eMarca').textContent = 'Recórrelo y marca el inicio.'; eVids(); };
    L.append(b); });
  if (!vs.length) L.textContent = 'Sube tus videos para recortarlos.';
}
$('eBarra').oninput = e => { const v = $('eVideo'); clearInterval(eLazo); v.pause(); v.currentTime = +e.target.value; };
$('eVideo').ontimeupdate = () => { if (ER.m) $('eBarra').value = $('eVideo').currentTime; };
$('eTocar').onclick = () => { const v = $('eVideo'); clearInterval(eLazo); v.paused ? v.play() : v.pause(); };
$('eIni').onclick = () => { if (!ER.m) return ($('eMarca').textContent = 'Primero escoge un video arriba.'); ER.ini = +$('eVideo').currentTime.toFixed(2); $('eMarca').textContent = `Inicio en ${ER.ini.toFixed(2)} s. Ahora marca el fin.`; };
$('eFin').onclick = async () => {
  if (!ER.m || ER.ini == null) return ($('eMarca').textContent = 'Marca primero el inicio.');
  const fin = +$('eVideo').currentTime.toFixed(2); if (fin - ER.ini < 0.2) return ($('eMarca').textContent = 'El fin tiene que ir después del inicio.');
  const m = ER.m, mc = document.createElement('canvas'); mc.width = 135; mc.height = 240; const mx = mc.getContext('2d'), v = $('eVideo');
  v.pause(); v.currentTime = (ER.ini + fin) / 2; await new Promise(r => v.addEventListener('seeked', r, { once: true }));
  const [w, h] = cTam(m), sc = Math.max(135 / w, 240 / h); mx.drawImage(v, (135 - w * sc) / 2, (240 - h * sc) / 2, w * sc, h * sc);
  const p = { id: m.id + '✂' + ER.ini + '-' + fin, m, ini: ER.ini, fin, mini: mc.toDataURL('image/jpeg', 0.75), nombre: '✂ ' + ER.ini.toFixed(1) + '–' + fin.toFixed(1) + ' s (tuyo)' };
  C.pedazos.unshift(p); C.elegidos.ped.push(p.id); ER.ini = null; $('eMarca').textContent = `Agregado (${(fin - p.ini).toFixed(1)} s). Marca otro inicio si quieres.`; ePintar();
};
const eAbrirBase = eAbrir;
eAbrir = async function () { await eAbrirBase(); eVids(); };
$('cElegirB').onclick = () => eAbrir();

// ---------- tu material se queda guardado en este aparato (no se sube a internet) ----------
const DB_CORTO = 'fitwearmx-corto';
const cDB = () => new Promise((ok, no) => { const r = indexedDB.open(DB_CORTO, 1); r.onupgradeneeded = () => r.result.createObjectStore('archivos', { keyPath: 'nombre' }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
async function cGuardarMat(f) { try { const d = await cDB(); d.transaction('archivos', 'readwrite').objectStore('archivos').put({ nombre: f.name, blob: f, tipo: f.type }); } catch (e) { console.warn('no se guardó', f.name, e); } }
async function cRecuperarMat() {
  if (C.material.length) return;
  try {
    const d = await cDB(), lista = await new Promise((ok, no) => { const r = d.transaction('archivos').objectStore('archivos').getAll(); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
    lista.sort((a, b) => a.nombre.localeCompare(b.nombre));
    for (const x of lista.filter(x => x.nombre.startsWith('__marca__'))) { const k = 'subido:' + x.nombre.slice(9); C.imgs[k] = await cImg(URL.createObjectURL(x.blob)); C.marca = k; }
    for (const x of lista.filter(x => !x.nombre.startsWith('__marca__'))) { const v = /^video/.test(x.tipo) || /\.(mov|mp4|m4v)$/i.test(x.nombre); try { await cAgregar(URL.createObjectURL(x.blob), x.nombre, v); } catch (e) {} }
    if (lista.length) cAviso(`Tu material guardado: ${C.material.filter(m => m.tipo === 'video').length} videos y ${C.material.filter(m => m.tipo === 'foto').length} fotos. Pica “🎞 Elegir pedacitos y fotos”.`);
  } catch (e) { console.warn('no pude recuperar el material', e); }
}
async function cBorrarMat() { const d = await cDB(); d.transaction('archivos', 'readwrite').objectStore('archivos').clear(); }

// ---------- plantilla "Intro de cine" ----------
function cAbrirCine() { cModal.hidden = false; if (!$('cAjustes').children.length) cAjustes(); $('cEstilo').value = 'cine'; cPintar(); cRecuperarMat(); }
document.querySelectorAll('[data-corto]').forEach(b => b.onclick = e => { e.preventDefault(); cModal.hidden = false; if (!$('cAjustes').children.length) cAjustes(); cPintar(); cRecuperarMat(); });
function tarjetaCine() {
  const d = document.createElement('button'); d.type = 'button'; d.className = 'tarjeta';
  d.innerHTML = '<div class="poster" style="background-image:url(plantilla-cine.jpg)"></div><div class="info"><b>Intro de cine ★</b>'
    + '<span>Fondo negro: fotos que pasan como libro con parpadeos, entra el bass y va foto, foto, foto, foto → 1 s de video en cámara lenta. Blanco y negro con el rojo a color. Tú eliges las prendas y recortas tus videos.</span></div>';
  d.onclick = cAbrirCine; return d;
}
if ($('rejillaPlantillas')) $('rejillaPlantillas').prepend(tarjetaCine());
if ($('atajos')) $('atajos').prepend(tarjetaCine());
window.Corto = { C, CL, cL, cCortar, eAbrir: () => eAbrir(), cGuardarMat, cRecuperarMat, cBorrarMat, cAbrirCine, cAgregar, cArmar, cPintar, cCuadro, cMomento, cPreparar, cExportar, cCalidad, cTotal, cc };
