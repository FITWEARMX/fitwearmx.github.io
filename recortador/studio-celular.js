// FITWEARMX Studio · plantilla "Celular tienda": tu grabación de pantalla (o capturas) dentro de un iPhone negro,
// textos arriba, pasos abajo y tu logo al final. Todo editable: textos (letra, color, tamaño, separación), pasos, logo, color de acento.
// Tus archivos se quedan guardados en este aparato (no se suben a internet). Sale en 4K 60 fps o 1080p.
(function () {
  const W = 1080, H = 1920, SW = 1170, SH = 2672;          // pantalla del cel (px)
  const cl = v => Math.max(0, Math.min(1, v)), k01 = (t, a, b) => cl((t - a) / (b - a));
  const eIO = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, eOut = t => 1 - Math.pow(1 - t, 3);
  const $c = id => document.getElementById(id);
  const AJ = 'fw-celular-v1';

  // ---------- proyecto ----------
  const BASE = () => ({
    acento: '#8B7BFF', ent: 0.7, negro: 0.35, tLogo: 2.8, conLogo: true, ritmo: true, bpm: 96, contorno: true, cal: '2,60',
    L: {
      l1: { t: 'FITWEARMX · DROP DICIEMBRE', f: 'Montserrat', p: 600, s: 24, c: '#A6A6A6', e: 7, may: true },
      l2: { t: 'TODO EL DROP YA ESTÁ', f: 'Anton', p: 400, s: 92, c: '#FFFFFF', e: 3, may: true },
      l3: { t: 'EN FITWEARMX.GITHUB.IO', f: 'Anton', p: 400, s: 72, c: '#FFFFFF', e: 4, may: true },
      paso: { t: 'PASO', f: 'Montserrat', p: 600, s: 24, c: '#999999', e: 7, may: true },
      pasoT: { t: '', f: 'Anton', p: 400, s: 64, c: '#FFFFFF', e: 2, may: true },
    },
    pasos: [[0, 'Entra a la tienda'], [2.1, 'Escoge tu prenda'], [6.1, 'Color y talla'], [8.5, 'Apártala en tu bolsa']],
  });
  let K = BASE();
  try { const g = JSON.parse(localStorage.getItem(AJ) || 'null'); if (g) K = Object.assign(BASE(), g, { L: Object.assign(BASE().L, g.L || {}) }); } catch (e) {}
  const guardarAj = () => { try { localStorage.setItem(AJ, JSON.stringify(K)); } catch (e) {} };
  const M = { pant: [], logo: null, logoFW: null };       // pant: [{ tipo, el, nombre, dur }]

  // ---------- archivos guardados en este aparato ----------
  const DBN = 'fitwearmx-celular';
  const db = () => new Promise((ok, no) => { const r = indexedDB.open(DBN, 1); r.onupgradeneeded = () => r.result.createObjectStore('archivos', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
  async function dbPon(id, f) { try { const d = await db(); d.transaction('archivos', 'readwrite').objectStore('archivos').put({ id, nombre: f.name, blob: f, tipo: f.type }); } catch (e) {} }
  async function dbTodo() { try { const d = await db(); return await new Promise(ok => { const r = d.transaction('archivos').objectStore('archivos').getAll(); r.onsuccess = () => ok(r.result); r.onerror = () => ok([]); }); } catch (e) { return []; } }
  async function dbBorra(id) { try { const d = await db(); d.transaction('archivos', 'readwrite').objectStore('archivos').delete(id); } catch (e) {} }
  async function dbLimpiaPant() { for (const x of await dbTodo()) if (x.id.startsWith('p:')) await dbBorra(x.id); }

  const img = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  const vid = src => new Promise((ok, no) => { const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'; v.onloadeddata = () => ok(v); v.onerror = () => no(new Error('video')); v.src = src; });
  const esVideo = f => /^video/.test(f.type) || /\.(mov|mp4|m4v|webm)$/i.test(f.name);
  async function agregaPant(f, guardar = true) {
    const u = URL.createObjectURL(f);
    const it = esVideo(f) ? { tipo: 'video', el: await vid(u), nombre: f.name } : { tipo: 'foto', el: await img(u), nombre: f.name, dur: 2.5 };
    if (it.tipo === 'video') it.dur = it.el.duration;
    M.pant.push(it); if (guardar) await dbSincroniza();
  }
  async function dbSincroniza() { await dbLimpiaPant(); for (let i = 0; i < M.pant.length; i++) { const it = M.pant[i]; if (it.file) await dbPon('p:' + String(i).padStart(3, '0'), it.file); } }
  async function recuperar() {
    if (M.pant.length) return;
    const xs = (await dbTodo()).sort((a, b) => a.id.localeCompare(b.id));
    for (const x of xs) {
      const f = new File([x.blob], x.nombre, { type: x.tipo });
      if (x.id === 'logo') { M.logo = await img(URL.createObjectURL(f)); M.logo.file = f; }
      else if (x.id.startsWith('p:')) { await agregaPant(f, false); M.pant[M.pant.length - 1].file = f; }
    }
    const dp = (K.durFotos || []); M.pant.forEach((it, i) => { if (it.tipo === 'foto' && dp[i]) it.dur = dp[i]; });
  }

  // ---------- tiempos ----------
  const FIN = () => Math.max(0.5, M.pant.reduce((a, it) => a + it.dur, 0) || 8);
  const TCUT = () => K.ent + FIN();
  const TOT = () => TCUT() + (K.conLogo ? K.negro + K.tLogo : 0.35);
  function dondePant(tp) { let a = 0; for (const it of M.pant) { if (tp < a + it.dur || it === M.pant[M.pant.length - 1]) return { it, lt: Math.min(it.dur, tp - a) }; a += it.dur; } return null; }

  // ---------- pantalla del cel ----------
  const PANT = document.createElement('canvas'); PANT.width = SW; PANT.height = SH; const PX = PANT.getContext('2d');
  function pantalla(tp) {
    PX.fillStyle = '#0a0a0a'; PX.fillRect(0, 0, SW, SH);
    const d = dondePant(tp);
    if (!d) { PX.fillStyle = '#777'; PX.font = '600 54px Inter, sans-serif'; PX.textAlign = 'center'; PX.textBaseline = 'middle'; PX.fillText('Sube tu grabación', SW / 2, SH / 2 - 40); PX.fillText('de pantalla', SW / 2, SH / 2 + 40); return; }
    const { it, lt } = d, el = it.el, w = el.videoWidth || el.width, h = el.videoHeight || el.height;
    if (it.tipo === 'video') { const s = Math.max(SW / w, SH / h); PX.drawImage(el, (SW - w * s) / 2, (SH - h * s) / 2, w * s, h * s); }
    else {   // captura: ancho completo; si es larga, baja despacito
      const s = SW / w, hh = h * s;
      if (hh <= SH) { const s2 = Math.max(SW / w, SH / h); PX.drawImage(el, (SW - w * s2) / 2, (SH - h * s2) / 2, w * s2, h * s2); }
      else { const y = -(hh - SH) * eIO(k01(lt, 0.4, it.dur - 0.3)); PX.drawImage(el, 0, y, SW, hh); }
    }
    PX.fillStyle = 'rgba(255,255,255,.85)'; PX.beginPath(); PX.roundRect(SW / 2 - 210, SH - 34, 420, 15, 8); PX.fill();
  }

  // ---------- iPhone titanio negro ----------
  function iphone(x, cx, cy, ph, tp, rot) {
    pantalla(tp);
    const b2r = .042, ar = SW / SH, pw = ar * ph / (1 - 2 * b2r + 2 * b2r * ar), r = pw * .128;
    x.save(); x.translate(cx, cy); x.rotate(rot);
    const gl = x.createRadialGradient(0, 0, 0, 0, 0, ph * .8); gl.addColorStop(0, 'rgba(255,255,255,.09)'); gl.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gl; x.fillRect(-ph, -ph, ph * 2, ph * 2);
    x.save(); x.shadowColor = 'rgba(0,0,0,.8)'; x.shadowBlur = 90; x.shadowOffsetY = 50; x.beginPath(); x.roundRect(-pw / 2, -ph / 2, pw, ph, r); x.fillStyle = '#000'; x.fill(); x.restore();
    const Mt = ['#0c0c0d', '#6a6c70', '#1a1a1c']; x.fillStyle = Mt[2]; const bx = pw * .014;
    [[-0.305, 0.034], [-0.235, 0.066], [-0.155, 0.066]].forEach(([y, h]) => { x.beginPath(); x.roundRect(-pw / 2 - bx, ph * y, bx * 1.4, ph * h, bx); x.fill(); });
    x.beginPath(); x.roundRect(pw / 2 - bx * .4, ph * -.215, bx * 1.4, ph * .105, bx); x.fill();
    const gm = x.createLinearGradient(-pw / 2, 0, pw / 2, 0); gm.addColorStop(0, Mt[1]); gm.addColorStop(.07, Mt[0]); gm.addColorStop(.93, Mt[0]); gm.addColorStop(1, Mt[1]);
    x.beginPath(); x.roundRect(-pw / 2, -ph / 2, pw, ph, r); x.fillStyle = gm; x.fill();
    const b1 = pw * .013; x.beginPath(); x.roundRect(-pw / 2 + b1, -ph / 2 + b1, pw - 2 * b1, ph - 2 * b1, r - b1); x.fillStyle = '#030303'; x.fill();
    const b2 = pw * b2r, sx = -pw / 2 + b2, sy = -ph / 2 + b2, sw = pw - 2 * b2, sh = ph - 2 * b2, sr = r - b2 * .8;
    x.save(); x.beginPath(); x.roundRect(sx, sy, sw, sh, sr); x.clip(); x.imageSmoothingQuality = 'high'; x.drawImage(PANT, sx, sy, sw, sh);
    const iw = sw * .3, ih = sw * .088; x.beginPath(); x.roundRect(-iw / 2, sy + sw * .028, iw, ih, ih / 2); x.fillStyle = '#000'; x.fill();
    const gr = x.createLinearGradient(sx, sy, sx + sw * .9, sy + sh * .6); gr.addColorStop(0, 'rgba(255,255,255,.08)'); gr.addColorStop(.42, 'rgba(255,255,255,.015)'); gr.addColorStop(.43, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(sx, sy, sw, sh);
    x.restore();
    x.beginPath(); x.roundRect(-pw / 2 + 1.5, -ph / 2 + 1.5, pw - 3, ph - 3, r); x.strokeStyle = 'rgba(255,255,255,.22)'; x.lineWidth = 2.5; x.stroke();
    x.restore();
  }

  // ---------- escena completa ----------
  const LD = (x, k, px, py, op) => Letras.letraDibuja(x, K.L[k], px, py, Object.assign({ sombra: false, maxW: 1000 }, op));
  function fondo(x, u) {
    x.fillStyle = '#050505'; x.fillRect(0, 0, W, H);
    const g = x.createRadialGradient(540, 980 + Math.sin(u * .5) * 30, 40, 540, 980, 1000); g.addColorStop(0, '#1c1c1e'); g.addColorStop(.5, '#0d0d0e'); g.addColorStop(1, '#030303'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    x.save(); x.globalAlpha = .05; x.strokeStyle = '#fff'; x.lineWidth = 1; for (let i = -4; i < 14; i++) { const o = (u * 18) % 160; x.beginPath(); x.moveTo(i * 160 + o, 0); x.lineTo(i * 160 + o - 700, H); x.stroke(); } x.restore();
  }
  function escena(x, u) {
    fondo(x, u);
    const tc = TCUT();
    if (u < tc + K.negro || !K.conLogo) {
      const ke = eOut(k01(u, 0, K.ent)), tp = Math.max(0, u - K.ent);
      x.save(); x.globalAlpha = ke;
      LD(x, 'l1', 540, 150);
      LD(x, 'l2', 540, 238);
      if (K.contorno) LD(x, 'l3', 540, 332, { contorno: 1.6, inclina: .14 }); else LD(x, 'l3', 540, 332);
      x.fillStyle = K.acento; x.fillRect(500, 392, 80, 4); x.restore();
      const fl = Math.sin(u * 1.4) * 6, cy = 1085 + (1 - ke) * 1400 + fl;
      iphone(x, 540, cy, 1240, Math.min(tp, FIN() - 0.001), Math.sin(u * .7) * .01 - (1 - ke) * .1);
      const ps = K.pasos.filter(p => p[1]).sort((a, b) => a[0] - b[0]);
      if (ps.length) {
        let P = ps[0], n = 1; ps.forEach((p, i) => { if (tp >= p[0]) { P = p; n = i + 1; } });
        const kp = eOut(k01(tp, P[0], P[0] + .35)), st = Object.assign({}, K.L.pasoT, { t: P[1] });
        x.save(); x.globalAlpha = ke * kp; x.translate((1 - kp) * 30, 0);
        x.font = Letras.letraFont(st); x.letterSpacing = (st.e || 0) + 'px'; const w = Math.min(980, x.measureText(Letras.letraTexto(st)).width), x0 = 540 - w / 2 + 14;
        x.fillStyle = K.acento; x.fillRect(x0 - 30, 1762, 4, 118);
        Letras.letraDibuja(x, Object.assign({}, K.L.paso, { t: (K.L.paso.t || 'PASO') + ' ' + n }), x0, 1786, { al: 'left', sombra: false });
        Letras.letraDibuja(x, st, x0, 1848, { al: 'left', sombra: false, maxW: 980 }); x.restore();
      }
      const kc = k01(u, tc, tc + (K.conLogo ? K.negro : 0.35)); if (kc > 0) { x.fillStyle = `rgba(0,0,0,${kc})`; x.fillRect(0, 0, W, H); }
    } else {
      const v = u - tc - K.negro, lg = M.logo || M.logoFW; x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
      const g = x.createRadialGradient(540, 900, 10, 540, 900, 700); g.addColorStop(0, 'rgba(255,255,255,.07)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
      if (lg) { const k = eOut(k01(v, 0, .9)), sc = .92 + .08 * k + .02 * v / K.tLogo, lw = 760 * sc, lh = lw * lg.height / lg.width;
        x.save(); x.globalAlpha = k; x.filter = `blur(${(1 - k) * 14}px)`; x.drawImage(lg, 540 - lw / 2, 900 - lh / 2, lw, lh); x.restore(); }
      const kf = k01(v, K.tLogo - .4, K.tLogo); if (kf > 0) { x.fillStyle = `rgba(0,0,0,${kf})`; x.fillRect(0, 0, W, H); }
    }
  }

  // ---------- lienzo y tiempo ----------
  const LZ = document.createElement('canvas'); let LX = LZ.getContext('2d'), ESC = 2, FPS = 60;
  function calidad(esc, fps) { ESC = esc; FPS = fps; LZ.width = W * esc; LZ.height = H * esc; LX = LZ.getContext('2d'); }
  calidad(2, 60);
  function dibujar(u) { LX.setTransform(ESC, 0, 0, ESC, 0, 0); LX.imageSmoothingQuality = 'high'; escena(LX, u); }
  async function momento(u, exacto) {   // pone el video del cel en su segundo
    const tp = Math.max(0, Math.min(u - K.ent, FIN() - 0.001)), d = dondePant(tp);
    for (const it of M.pant) if (it.tipo === 'video' && (!d || it !== d.it) && !it.el.paused) it.el.pause();
    if (!d || d.it.tipo !== 'video') return;
    const v = d.it.el, lt = Math.min(d.lt, v.duration - 0.02);
    if (exacto) { if (Math.abs(v.currentTime - lt) > 0.002) { v.currentTime = lt; await new Promise(r => { v.addEventListener('seeked', r, { once: true }); setTimeout(r, 1500); }); } }
    else if (u >= K.ent && u < TCUT()) { if (v.paused) { v.currentTime = lt; v.play().catch(() => {}); } else if (Math.abs(v.currentTime - lt) > 0.25) v.currentTime = lt; }
    else if (!v.paused) v.pause();
  }
  async function preparar() {
    if (!M.logoFW) try { M.logoFW = await img('logo-fw-blanco.png'); } catch (e) {}
    await Letras.letraCargar(...Object.values(K.L));
  }
  let AUD = null, AUDk = '';
  async function audio(T) {
    if (!K.ritmo) return null;
    const k = K.bpm + ':' + T.toFixed(2); if (AUD && AUDk === k) return AUD;
    const wav = await crearRitmo(K.bpm, T + 1), ac = new (window.AudioContext || window.webkitAudioContext)();
    AUD = await ac.decodeAudioData(await wav.arrayBuffer()); ac.close(); AUDk = k; return AUD;
  }

  // ---------- exportar MP4 ----------
  async function exportar(av = () => {}) {
    if (!window.VideoEncoder) throw new Error('Para crear el MP4 usa Google Chrome en la Mac.');
    await preparar();
    const { Muxer, ArrayBufferTarget } = await import('https://cdn.jsdelivr.net/npm/mp4-muxer@5.1.3/+esm');
    const Wd = LZ.width, Hd = LZ.height, fps = FPS, dur = TOT(), n = Math.ceil(dur * fps), buf = await audio(dur), sr = buf ? buf.sampleRate : 44100;
    const cfgV = { codec: Wd > 2000 ? 'avc1.640034' : 'avc1.640028', width: Wd, height: Hd, bitrate: Wd > 2000 ? 60e6 : 16e6, framerate: fps };
    if (!(await VideoEncoder.isConfigSupported(cfgV)).supported) cfgV.codec = 'avc1.640033';
    const muxer = new Muxer({ target: new ArrayBufferTarget(), fastStart: 'in-memory', video: { codec: 'avc', width: Wd, height: Hd, frameRate: fps }, ...(buf ? { audio: { codec: 'aac', numberOfChannels: 2, sampleRate: sr } } : {}) });
    let error = null;
    const ve = new VideoEncoder({ output: (ch, m) => muxer.addVideoChunk(ch, m), error: e => error = e }); ve.configure(cfgV);
    if (buf) {
      const ae = new AudioEncoder({ output: (ch, m) => muxer.addAudioChunk(ch, m), error: e => error = e });
      ae.configure({ codec: 'mp4a.40.2', numberOfChannels: 2, sampleRate: sr, bitrate: 192000 });
      const largo = Math.floor(dur * sr), L = buf.getChannelData(0), R = buf.getChannelData(buf.numberOfChannels > 1 ? 1 : 0), caida = Math.floor(1.2 * sr);
      for (let i = 0; i < largo; i += 1024) {
        const k = Math.min(1024, largo - i), d = new Float32Array(k * 2);
        for (let j = 0; j < k; j++) { const v = Math.min(1, (largo - i - j) / caida) * 0.8; d[j] = L[i + j] * v; d[k + j] = R[i + j] * v; }
        const ad = new AudioData({ format: 'f32-planar', sampleRate: sr, numberOfFrames: k, numberOfChannels: 2, timestamp: Math.round(i / sr * 1e6), data: d }); ae.encode(ad); ad.close();
      }
      await ae.flush();
    }
    for (let i = 0; i < n && !error; i++) {
      const t = i / fps; await momento(t, true); dibujar(t);
      const vf = new VideoFrame(LZ, { timestamp: Math.round(t * 1e6), duration: Math.round(1e6 / fps) });
      ve.encode(vf, { keyFrame: i % (fps * 2) === 0 }); vf.close();
      if (ve.encodeQueueSize > 6) await new Promise(r => ve.addEventListener('dequeue', r, { once: true }));
      if (i % 20 === 0) av(`Creando cuadro ${i} de ${n}…`);
    }
    await ve.flush(); if (error) throw error;
    muxer.finalize(); return new Blob([muxer.target.buffer], { type: 'video/mp4' });
  }

  // ---------- ventana ----------
  const est = document.createElement('style');
  est.textContent = `.k-caja{width:min(1120px,100%)}.k-cuerpo{display:grid;grid-template-columns:1fr 320px;gap:14px;padding:14px;overflow:auto}
.k-cuerpo h4{margin:12px 0 6px;font-size:.75rem;color:var(--text-muted);text-transform:uppercase;letter-spacing:.06em}.k-cuerpo h4:first-child{margin-top:0}
.k-lista{display:flex;flex-direction:column;gap:5px}.k-it{display:grid;grid-template-columns:40px 1fr auto;gap:8px;align-items:center;background:var(--bg);border:1px solid var(--border);border-radius:10px;padding:5px;font-size:.82rem}
.k-it .ft{width:40px;height:56px;border-radius:6px;background:#222 center/cover;display:grid;place-items:center}.k-it input{width:58px;background:#0008;color:#fff;border:1px solid var(--border);border-radius:6px;padding:2px 4px}
.k-paso{display:grid;grid-template-columns:62px 1fr auto;gap:6px;margin-bottom:5px}.k-paso input{background:#0008;color:#fff;border:1px solid var(--border);border-radius:8px;padding:5px 7px;font:inherit;min-width:0}
.k-fila{display:flex;gap:8px;flex-wrap:wrap;align-items:center;font-size:.82rem;color:var(--text-muted);margin-bottom:6px}.k-fila input[type=number]{width:58px;background:#0008;color:#fff;border:1px solid var(--border);border-radius:6px;padding:3px}
.k-vista canvas{width:100%;max-width:320px;aspect-ratio:9/16;border-radius:12px;background:#000;display:block}.k-vista input[type=range]{width:100%;max-width:320px}
.k-acc{display:flex;gap:8px;flex-wrap:wrap;margin-top:8px}.k-sel{width:100%;background:var(--bg);color:#fff;border:1px solid var(--border);border-radius:10px;padding:7px 9px;font:inherit;margin-top:8px}
@media (max-width:760px){.k-cuerpo{grid-template-columns:1fr}}`;
  document.head.append(est);
  const md = document.createElement('div'); md.className = 'modal'; md.id = 'modalCelular'; md.hidden = true;
  md.innerHTML = `<div class="modal-caja k-caja"><div class="modal-top"><b>📱 Celular tienda · tu pantalla dentro de un iPhone</b><span style="flex:1"></span><button type="button" id="kCerrar">Cerrar</button></div>
<div class="k-cuerpo"><div>
<h4>1 · Pantalla del cel (grabación de pantalla o capturas, en orden)</h4>
<div class="k-acc"><button type="button" class="pri" id="kSubirP">＋ Subir grabación o capturas</button><button type="button" id="kQuitaP">Quitar todas</button></div>
<input type="file" id="kArchP" accept="image/*,video/*,.mov,.mp4,.m4v" multiple hidden><div class="k-lista" id="kLista"></div>
<h4>2 · Textos de arriba</h4><div id="kTextos"></div>
<label class="k-fila"><input type="checkbox" id="kContorno"> Tercera línea solo con contorno e inclinada</label>
<h4>3 · Pasos de abajo (segundo de la pantalla en que cambia)</h4><div id="kPasos"></div><div class="k-acc" style="margin:0 0 6px"><button type="button" id="kMasPaso">＋ Paso</button></div><div id="kTxPasos"></div>
<h4>4 · Final y color</h4>
<div class="k-fila"><label><input type="checkbox" id="kConLogo"> Terminar con logo</label><label>seg <input type="number" id="kTLogo" min="1" max="8" step="0.1"></label>
<button type="button" id="kSubirL">Cambiar logo</button><button type="button" id="kLogoFW">Usar logo FITWEARMX</button><input type="file" id="kArchL" accept="image/*" hidden></div>
<div class="k-fila"><label>Color de acento <input type="color" id="kAcento"></label><label><input type="checkbox" id="kRitmo"> Con ritmo</label><label>bpm <input type="number" id="kBpm" min="70" max="160" step="1"></label></div>
<div class="k-acc"><button type="button" id="kGuardaAj">💾 Guardar ajustes (archivo)</button><button type="button" id="kCargaAj">📂 Cargar ajustes</button><button type="button" id="kReset">Volver a lo de fábrica</button><input type="file" id="kArchAj" accept=".json,application/json" hidden></div>
</div><div class="k-vista"><canvas id="kLienzo" width="540" height="960"></canvas><input type="range" id="kBarra" min="0" max="10" step="0.01" value="1.5">
<select id="kCal" class="k-sel"><option value="2,60">4K · 60 fps</option><option value="1,30">1080p · 30 fps (más rápido)</option></select>
<p class="vacio" id="kAviso"></p><div class="k-acc"><button type="button" id="kVer">▶ Vista previa</button><button type="button" class="pri" id="kCrear">Crear MP4 📱</button></div></div></div></div>`;
  document.body.append(md);
  const kv = $c('kLienzo').getContext('2d'), aviso = t => { $c('kAviso').textContent = t; };
  const vista = u => { const e = ESC; if (ESC !== 0.5) calidad(0.5, FPS); dibujar(u); kv.drawImage(LZ, 0, 0, 540, 960); if (e !== 0.5) calidad(e, FPS); };
  let quieto = 1.5;
  const refresca = () => { guardarAj(); AUD = null; $c('kBarra').max = TOT().toFixed(2); if (!toc) momento(quieto, true).then(() => vista(quieto)); aviso(`Dura ${TOT().toFixed(1)} s`); };

  function pintaLista() {
    const L = $c('kLista'); L.innerHTML = '';
    if (!M.pant.length) { L.innerHTML = '<p class="vacio">Sube tu grabación de pantalla (o capturas largas: bajan solitas).</p>'; }
    M.pant.forEach((it, i) => {
      const d = document.createElement('div'); d.className = 'k-it';
      d.innerHTML = `<div class="ft">${it.tipo === 'video' ? '🎬' : ''}</div><div><b></b><div class="k-fila" style="margin:3px 0 0"></div></div><div><button type="button" data-a="sube">↑</button><button type="button" data-a="baja">↓</button><button type="button" data-a="quita">✕</button></div>`;
      if (it.tipo === 'foto') d.querySelector('.ft').style.backgroundImage = `url("${it.el.src}")`;
      d.querySelector('b').textContent = it.nombre.slice(0, 40);
      const f = d.querySelector('.k-fila');
      if (it.tipo === 'foto') { const l = document.createElement('label'); l.textContent = 'seg '; const inp = document.createElement('input'); inp.type = 'number'; inp.step = 0.1; inp.min = 0.5; inp.value = it.dur; inp.onchange = () => { it.dur = Math.max(0.5, +inp.value || 2.5); K.durFotos = M.pant.map(x => x.dur); refresca(); }; l.append(inp); f.append(l); }
      else f.textContent = `video · ${it.dur.toFixed(1)} s`;
      d.onclick = async e => { const a = e.target.dataset.a; if (!a) { let s = 0; for (let j = 0; j < i; j++) s += M.pant[j].dur; quieto = K.ent + s + Math.min(1, it.dur / 2); $c('kBarra').value = quieto; refresca(); return; }
        if (a === 'quita') M.pant.splice(i, 1); else if (a === 'sube' && i) M.pant.splice(i - 1, 0, ...M.pant.splice(i, 1)); else if (a === 'baja') M.pant.splice(i + 1, 0, ...M.pant.splice(i, 1));
        K.durFotos = M.pant.map(x => x.dur); await dbSincroniza(); pintaLista(); refresca(); };
      L.append(d);
    });
  }
  function pintaPasos() {
    const P = $c('kPasos'); P.innerHTML = '';
    K.pasos.forEach((p, i) => {
      const d = document.createElement('div'); d.className = 'k-paso';
      d.innerHTML = `<input type="number" step="0.1" min="0" title="Segundo"><input placeholder="Texto del paso"><button type="button">✕</button>`;
      const [s, t, b] = d.children; s.value = p[0]; t.value = p[1];
      s.onchange = () => { p[0] = Math.max(0, +s.value || 0); refresca(); }; t.oninput = () => { p[1] = t.value; refresca(); };
      b.onclick = () => { K.pasos.splice(i, 1); pintaPasos(); refresca(); };
      P.append(d);
    });
  }
  function pintaTodo() {
    const T = $c('kTextos'); T.innerHTML = '';
    [['l1', 'Línea chiquita'], ['l2', 'Título'], ['l3', 'Tercera línea (página / frase)']].forEach(([k, n]) => T.append(Letras.letraEditor(K.L[k], refresca, n)));
    const TP = $c('kTxPasos'); TP.innerHTML = '';
    TP.append(Letras.letraEditor(K.L.paso, refresca, 'Letrero “PASO 1”')); const ep = Letras.letraEditor(K.L.pasoT, refresca, 'Letra de los pasos (el texto se escribe arriba)'); ep.querySelector('.le-t').style.display = 'none'; TP.append(ep);
    $c('kContorno').checked = K.contorno; $c('kConLogo').checked = K.conLogo; $c('kTLogo').value = K.tLogo; $c('kAcento').value = K.acento; $c('kRitmo').checked = K.ritmo; $c('kBpm').value = K.bpm; $c('kCal').value = K.cal;
    const [s, f] = K.cal.split(',').map(Number); calidad(s, f);
    pintaLista(); pintaPasos(); refresca();
  }

  let toc = false, raf = 0, ac = null, src = null;
  async function ver() {
    if (toc) return parar();
    await preparar(); const T = TOT(); toc = true; $c('kVer').textContent = '■ Parar';
    const buf = await audio(T); ac = new (window.AudioContext || window.webkitAudioContext)(); let t0 = ac.currentTime + 0.05;
    if (buf) { src = ac.createBufferSource(); src.buffer = buf; src.connect(ac.destination); src.start(t0); }
    const paso = () => { if (!toc) return; const t = ac.currentTime - t0; if (t >= T) return parar(); momento(t, false); vista(t); $c('kBarra').value = t; raf = requestAnimationFrame(paso); };
    paso();
  }
  function parar() { toc = false; cancelAnimationFrame(raf); try { src && src.stop(); ac && ac.close(); } catch (e) {} src = null; M.pant.forEach(it => it.tipo === 'video' && it.el.pause()); $c('kVer').textContent = '▶ Vista previa'; }
  async function crear() {
    if (toc) parar(); $c('kCrear').disabled = true;
    const [s, f] = K.cal.split(',').map(Number); calidad(s, f);
    try {
      const blob = await exportar(aviso), d = new Date(), dos = x => String(x).padStart(2, '0');
      const nom = `celular-tienda-${d.getFullYear()}${dos(d.getMonth() + 1)}${dos(d.getDate())}-${dos(d.getHours())}${dos(d.getMinutes())}-${s === 2 ? '4K60' : '1080p'}.mp4`;
      try { const dbc = await abrirDB(); dbc.transaction('creaciones', 'readwrite').objectStore('creaciones').put({ id: Date.now(), nombre: nom, fecha: d.toISOString(), blob, dur: TOT(), modo: 'Celular tienda' }); } catch (e) {}
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nom; a.textContent = '⬇️ ' + nom + ' (' + (blob.size / 1048576).toFixed(1) + ' MB)';
      $c('kAviso').innerHTML = '✅ Listo. También quedó en Mis creaciones. '; $c('kAviso').append(a); a.click();
    } catch (e) { aviso('No se pudo crear: ' + (e.message || e)); }
    $c('kCrear').disabled = false;
  }

  $c('kCerrar').onclick = () => { parar(); md.hidden = true; };
  md.onclick = e => { if (e.target === md) $c('kCerrar').onclick(); };
  $c('kSubirP').onclick = () => $c('kArchP').click();
  $c('kArchP').onchange = async e => { const fs = [...e.target.files].sort((a, b) => a.name.localeCompare(b.name)); e.target.value = '';
    for (const f of fs) { try { await agregaPant(f, false); M.pant[M.pant.length - 1].file = f; } catch (er) { aviso('No pude abrir ' + f.name); } }
    K.durFotos = M.pant.map(x => x.dur); await dbSincroniza(); pintaLista(); refresca(); };
  $c('kQuitaP').onclick = async () => { if (!M.pant.length || !confirm('¿Quitar todas las pantallas de esta plantilla?')) return; M.pant = []; await dbLimpiaPant(); pintaLista(); refresca(); };
  $c('kMasPaso').onclick = () => { const u = K.pasos.length ? K.pasos[K.pasos.length - 1][0] + 2 : 0; K.pasos.push([+u.toFixed(1), 'Nuevo paso']); pintaPasos(); refresca(); };
  $c('kContorno').onchange = e => { K.contorno = e.target.checked; refresca(); };
  $c('kConLogo').onchange = e => { K.conLogo = e.target.checked; refresca(); };
  $c('kTLogo').onchange = e => { K.tLogo = Math.max(1, +e.target.value || 2.8); refresca(); };
  $c('kAcento').oninput = e => { K.acento = e.target.value; refresca(); };
  $c('kRitmo').onchange = e => { K.ritmo = e.target.checked; refresca(); };
  $c('kBpm').onchange = e => { K.bpm = Math.max(70, Math.min(160, +e.target.value || 96)); refresca(); };
  $c('kCal').onchange = e => { K.cal = e.target.value; guardarAj(); };
  $c('kSubirL').onclick = () => $c('kArchL').click();
  $c('kArchL').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; M.logo = await img(URL.createObjectURL(f)); await dbPon('logo', f); quieto = TOT() - 1; $c('kBarra').value = quieto; refresca(); };
  $c('kLogoFW').onclick = async () => { M.logo = null; await dbBorra('logo'); quieto = TOT() - 1; refresca(); };
  $c('kBarra').oninput = e => { if (toc) parar(); quieto = +e.target.value; momento(quieto, true).then(() => vista(quieto)); };
  $c('kVer').onclick = ver; $c('kCrear').onclick = crear;
  $c('kGuardaAj').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify({ app: 'celular-tienda', ...K }, null, 1)], { type: 'application/json' })); a.download = 'ajustes-celular-tienda.json'; a.click(); };
  $c('kCargaAj').onclick = () => $c('kArchAj').click();
  $c('kArchAj').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { const g = JSON.parse(await f.text()); delete g.app; K = Object.assign(BASE(), g, { L: Object.assign(BASE().L, g.L || {}) }); pintaTodo(); aviso('Ajustes cargados.'); } catch (er) { aviso('Ese archivo no es de ajustes.'); } };
  $c('kReset').onclick = () => { if (!confirm('¿Regresar textos, pasos y colores a como venían?')) return; K = BASE(); pintaTodo(); };

  async function abrir() { md.hidden = false; aviso('Cargando…'); await recuperar(); await preparar(); pintaTodo(); }
  function tarjeta() {
    const d = document.createElement('button'); d.type = 'button'; d.className = 'tarjeta';
    d.innerHTML = '<div class="poster" style="background-image:url(plantilla-celular.jpg)"></div><div class="info"><b>Celular tienda ★</b>'
      + '<span>Tu grabación de pantalla dentro de un iPhone negro: título arriba, pasos abajo (“Entra a la tienda”, “Escoge tu prenda”…) y tu logo al final. Cambias letra, color, tamaño y separación. 4K 60 fps.</span></div>';
    d.onclick = abrir; return d;
  }
  if ($c('rejillaPlantillas')) $c('rejillaPlantillas').prepend(tarjeta());
  if ($c('atajos')) $c('atajos').prepend(tarjeta());
  window.Celular = { K: () => K, M, abrir, exportar, calidad, dibujar, momento, preparar, TOT, LZ, vista, pintaTodo, cargarAjustes: g => { K = Object.assign(BASE(), g, { L: Object.assign(BASE().L, g.L || {}) }); guardarAj(); } };
})();
