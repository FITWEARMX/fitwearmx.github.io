// FITWEARMX Studio · Mapa 3D con países (18-nov-2026): la silueta de Estados Unidos y México en 3D,
// con los mismos colores del mapa de siempre (azul noche, orillas azules que brillan, ruta morada).
// La ruta sale de Los Ángeles, cruza Texas, pasa la ADUANA en Laredo y llega a Monterrey.
// Se usa con el clip "Mapa con ruta" eligiendo Estilo: "Países".

const CIUDADES = [[-118.2,34.05,14],[-122.4,37.8,10],[-112.07,33.45,9],[-106.5,31.8,7],[-104.99,39.74,8],[-122.3,47.6,8],[-96.8,32.78,11],[-95.37,29.76,12],[-98.5,29.42,9],[-97.74,30.27,7],[-99.5,27.5,5],
  [-87.63,41.88,13],[-74.0,40.71,15],[-80.19,25.76,9],[-84.39,33.75,9],[-93.27,44.98,7],[-90.2,38.6,6],[-115.14,36.17,8],[-111.89,40.76,6],
  [-100.31,25.67,12],[-99.13,19.43,15],[-103.35,20.67,10],[-106.42,23.25,5],[-110.95,29.07,6],[-115.47,32.62,6],[-117.03,32.53,7],[-104.66,24.02,4],[-101.0,22.15,5],[-96.13,19.17,5],[-89.62,20.97,5],[-86.85,21.16,5],[-106.09,28.63,6],[-96.8,46.9,7],[-96.7,43.5,7],[-95.9,41.25,9],[-94.6,39.1,10],[-97.3,37.7,8],[-97.5,35.5,9],[-97.3,32.75,8],[-95.99,36.15,7],[-97.4,49.0,4]];
const PAISES = {
  usa: [[-124.7,48.4],[-123,49],[-95,49],[-89.6,48],[-84.8,46.5],[-82.4,45.3],[-82.5,43],[-79,43.3],[-76.5,44.2],[-75,45],[-71.5,45],[-69.2,47.4],[-67.8,47.1],[-67,44.8],[-70,43.7],[-70.6,42],[-70,41.6],[-72,41.1],[-74,40.5],[-74,39.5],[-75.5,38.5],[-76,37],[-75.5,35.2],[-77,34.5],[-79,33.5],[-81,31.5],[-81.3,30],[-80.1,27],[-80.4,25.2],[-81.1,25.1],[-81.8,26.5],[-82.7,28],[-82.8,29.2],[-84,30],[-85.4,29.7],[-86.5,30.4],[-89,30.3],[-89.6,29.3],[-90.4,29.1],[-92,29.6],[-93.8,29.7],[-94.8,29.3],[-96.4,28.3],[-97.3,27.5],[-97.2,25.9],[-99.1,26.4],[-99.5,27.5],[-100.3,28.5],[-101.4,29.8],[-102.4,29.8],[-103.1,29],[-104.4,29.6],[-104.7,30.3],[-106.5,31.8],[-108.2,31.8],[-108.2,31.3],[-111.1,31.3],[-114.8,32.5],[-117.1,32.5],[-117.3,33.2],[-118.5,34],[-120.6,34.6],[-121.9,36.6],[-122.5,37.8],[-123.7,38.9],[-124.3,40.4],[-124.2,42],[-124,43.7],[-123.9,46.2]],
  mex: [[-117.1,32.5],[-114.8,32.5],[-111.1,31.3],[-108.2,31.3],[-108.2,31.8],[-106.5,31.8],[-104.7,30.3],[-104.4,29.6],[-103.1,29],[-102.4,29.8],[-101.4,29.8],[-100.3,28.5],[-99.5,27.5],[-99.1,26.4],[-97.2,25.9],[-97.7,24.2],[-97.8,22.3],[-97.2,20.6],[-96.2,19.2],[-94.8,18.5],[-92.5,18.6],[-91,18.9],[-90.5,19.9],[-90.4,21],[-88.4,21.6],[-86.8,21.3],[-87.5,19.5],[-88.2,18.4],[-89.1,17.9],[-90.9,17.8],[-91.4,17.2],[-90.4,16.4],[-92.2,15],[-92.2,14.5],[-93.9,15.9],[-96.5,15.7],[-98.6,16.4],[-101,17.3],[-103.5,18.3],[-105.3,19.9],[-105.6,21.5],[-106.9,23.3],[-108.4,25.1],[-109.4,26.5],[-111,27.9],[-112.2,29.3],[-113.2,31],[-114.7,31.7],[-114.8,30.2],[-113.6,29],[-112.3,27],[-110.6,24.3],[-109.4,23.2],[-110.3,23.6],[-112.2,25.2],[-113.6,26.8],[-114.4,27.9],[-115.1,29.3],[-115.9,30.4],[-116.7,31.6]],
  // [lon, lat, edificios] de ciudades grandes (para el detalle)
  // frontera con Canadá → Fargo → Sioux Falls → Omaha → Wichita → Oklahoma → Dallas → San Antonio → Laredo (aduana) → Monterrey
  ruta: [[-97.4,49.0],[-96.9,46.9],[-96.8,43.6],[-96.0,41.3],[-97.4,37.7],[-97.5,35.5],[-96.9,32.8],[-98.5,29.4],[-99.5,27.5],[-100.31,25.67]],
  aduana: [-99.5,27.5]
};

function dibMapaPaises(c, lt) {
  const a = alfa(c, lt), K = 0.62;
  const X = lon => (lon + 101) * K, Z = lat => (lat - 24.2) * K;   // Monterrey cerca de la cámara, el norte al fondo
  const prog = eInOut(clamp((lt - 0.25) / (c.dur * 0.7)));
  // ruta: puntos hasta donde va
  const W0 = PAISES.ruta.map(([lo, la]) => [X(lo), Z(la)]), R = [];
  for (let i = 0; i < W0.length - 1; i++) {   // curva suave entre ciudades
    const p0 = W0[Math.max(0, i - 1)], p1 = W0[i], p2 = W0[i + 1], p3 = W0[Math.min(W0.length - 1, i + 2)];
    for (let k = 0; k < 24; k++) { const u = k / 24, u2 = u * u, u3 = u2 * u;
      R.push([0, 1].map(d => 0.5 * ((2 * p1[d]) + (-p0[d] + p2[d]) * u + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * u2 + (-p0[d] + 3 * p1[d] - 3 * p2[d] + p3[d]) * u3))); }
  }
  R.push(W0[W0.length - 1]);
  const lens = R.slice(1).map((p, i) => Math.hypot(p[0] - R[i][0], p[1] - R[i][1])), total = lens.reduce((s, v) => s + v, 0);
  let falta = total * prog; const pts = [R[0]];
  for (let i = 1; i < R.length && falta > 0; i++) {
    const k = Math.min(1, falta / lens[i - 1]), [x0, z0] = R[i - 1], [x1, z1] = R[i];
    pts.push([x0 + (x1 - x0) * k, z0 + (z1 - z0) * k]); falta -= lens[i - 1];
  }
  const [hx, hz] = pts[pts.length - 1];
  // cámara: de frente al norte, se acerca poco a poco y sigue la punta
  const t = eInOut(clamp(lt / c.dur));
  // cámara de dron: alta, inclinada hacia abajo, se acerca despacito
  const camX = lerp(1.5, 1.0, t) + Math.sin(lt * 0.35) * 0.12, camZ = lerp(-4.2, -3.3, t), camH = lerp(12.5, 11.2, t), F = 1420, hor = 300;
  const th = 0.80, cs = Math.cos(th), sn = Math.sin(th);
  const P = (x, y, z) => { const dz = z - camZ, dy = camH - y, zc = dz * cs + dy * sn, yc = dy * cs - dz * sn;
    return zc < 0.3 ? null : { x: W / 2 + (x - camX) * F / zc, y: H / 2 + yc * F / zc }; };
  ctx.save(); ctx.globalAlpha = a;
  const fondo = ctx.createLinearGradient(0, 0, 0, H);
  fondo.addColorStop(0, '#05070c'); fondo.addColorStop(0.3, '#0b1424'); fondo.addColorStop(1, '#04060b');
  ctx.fillStyle = fondo; ctx.fillRect(0, 0, W, H);
  // mar con rejilla fina
  ctx.save(); ctx.strokeStyle = 'rgba(90,180,255,.10)'; ctx.lineWidth = 1.5; ctx.beginPath();
  for (let lo = -130; lo <= -60; lo += 2) { const p = P(X(lo), 0, Z(12)), q = P(X(lo), 0, Z(52)); if (p && q) { ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); } }
  for (let la = 12; la <= 52; la += 2) { const p = P(X(-130), 0, Z(la)), q = P(X(-60), 0, Z(la)); if (p && q) { ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); } }
  ctx.stroke(); ctx.restore();
  // un país: grosor (lado) + cara de arriba + orilla que brilla
  const pais = (poly, arriba, lado, orilla, alto, calles) => {
    const top = poly.map(([lo, la]) => P(X(lo), alto, Z(la))), base = poly.map(([lo, la]) => P(X(lo), 0, Z(la)));
    if (top.some(p => !p)) return;
    ctx.beginPath(); base.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.closePath(); ctx.fillStyle = lado; ctx.fill();
    for (let i = 0; i < top.length; i++) {   // paredes del grosor
      const j = (i + 1) % top.length;
      ctx.beginPath(); ctx.moveTo(base[i].x, base[i].y); ctx.lineTo(base[j].x, base[j].y); ctx.lineTo(top[j].x, top[j].y); ctx.lineTo(top[i].x, top[i].y); ctx.closePath(); ctx.fill();
    }
    ctx.beginPath(); top.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.closePath();
    const g = ctx.createLinearGradient(0, hor, 0, H); g.addColorStop(0, arriba[0]); g.addColorStop(1, arriba[1]);
    ctx.fillStyle = g; ctx.fill();
    ctx.save(); ctx.clip();   // calles que brillan, como el mapa de la ciudad
    ctx.strokeStyle = calles; ctx.lineWidth = 1.6; ctx.shadowColor = '#3b9cff'; ctx.shadowBlur = 8; ctx.beginPath();
    for (let lo = -126; lo <= -66; lo += 0.75) { const p = P(X(lo), alto, Z(13)), q = P(X(lo), alto, Z(50)); if (p && q) { ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); } }
    for (let la = 13; la <= 50; la += 0.75) { const p = P(X(-126), alto, Z(la)), q = P(X(-66), alto, Z(la)); if (p && q) { ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); } }
    ctx.stroke(); ctx.restore();
    ctx.beginPath(); top.forEach((p, i) => i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)); ctx.closePath();
    ctx.save(); ctx.strokeStyle = orilla; ctx.lineWidth = 4; ctx.shadowColor = '#3b9cff'; ctx.shadowBlur = 22; ctx.stroke(); ctx.restore();
    return top;
  };
  pais(PAISES.usa, ['#101b30', '#18284a'], '#060a13', 'rgba(110,190,255,.8)', 0.18, 'rgba(90,180,255,.22)');
  pais(PAISES.mex, ['#15183a', '#201d50'], '#07081a', 'rgba(150,140,255,.85)', 0.18, 'rgba(140,130,255,.24)');
  // frontera (morada, punteada)
  ctx.save(); ctx.setLineDash([14, 12]); ctx.strokeStyle = hexA(c.color, 0.9); ctx.lineWidth = 4; ctx.shadowColor = c.color; ctx.shadowBlur = 14; ctx.beginPath();
  let ok = false; for (const [lo, la] of PAISES.mex.slice(0, 15)) { const p = P(X(lo), 0.19, Z(la)); if (!p) continue; ok ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); ok = true; }
  ctx.stroke(); ctx.restore();
  // nombres de los países, acostados en el piso
  const nombre = (txt, lo, la, tam) => { const p = P(X(lo), 0.2, Z(la)); if (!p) return; const s = 1.05;
    ctx.save(); ctx.translate(p.x, p.y); ctx.scale(1, 0.55); ctx.font = `800 ${tam * s}px ${FUENTE}`; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(200,220,255,.14)';
    if ('letterSpacing' in ctx) ctx.letterSpacing = `${tam * s * 0.18}px`; ctx.fillText(txt, 0, 0); ctx.restore(); };
  nombre('ESTADOS UNIDOS', -101, 40.5, 120); nombre('CANADÁ', -100, 51.5, 110); nombre('MÉXICO', -102.5, 23.2, 110);
  // ciudades con edificios 3D que se prenden cuando pasa la ruta
  const cercaRuta = (x, z) => { let m = 1e9; for (const [px, pz] of pts) m = Math.min(m, Math.hypot(px - x, pz - z)); return m; };
  const bloques = [];
  for (const [lo, la, n, nombreC] of CIUDADES) {
    const cx = X(lo), cz = Z(la); let r = Math.abs(Math.round(lo * 131 + la * 17)) + 3; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
    const luz = clamp(1 - cercaRuta(cx, cz) / 1.2);
    for (let k = 0; k < n; k++) { const ang = rnd() * 6.283, d = Math.sqrt(rnd()) * 0.5 * Math.sqrt(n / 10), x0 = cx + Math.cos(ang) * d, z0 = cz + Math.sin(ang) * d, s2 = 0.07 + rnd() * 0.10;
      bloques.push({ x0, z0, x1: x0 + s2, z1: z0 + s2, h: 0.18 + 0.06 + rnd() * rnd() * (0.35 + n / 30), luz }); }
    const pc = P(cx, 0.19, cz); if (pc) { const g = ctx.createRadialGradient(pc.x, pc.y, 0, pc.x, pc.y, 60 + luz * 60); g.addColorStop(0, `rgba(120,200,255,${0.35 + luz * 0.4})`); g.addColorStop(1, 'rgba(120,200,255,0)'); ctx.fillStyle = g; ctx.fillRect(pc.x - 130, pc.y - 130, 260, 260); }
  }
  bloques.sort((p, q) => q.z0 - p.z0);
  for (const b of bloques) {
    const f0 = P(b.x0, 0.18, b.z0), f1 = P(b.x1, 0.18, b.z0), f2 = P(b.x1, b.h, b.z0), f3 = P(b.x0, b.h, b.z0), t0 = P(b.x0, b.h, b.z1), t1 = P(b.x1, b.h, b.z1);
    if (!f0 || !f1 || !f2 || !f3 || !t0 || !t1) continue;
    ctx.beginPath(); ctx.moveTo(f0.x, f0.y); ctx.lineTo(f1.x, f1.y); ctx.lineTo(f2.x, f2.y); ctx.lineTo(f3.x, f3.y); ctx.closePath();
    ctx.fillStyle = `rgb(${20 + b.luz * 90},${26 + b.luz * 50},${42 + b.luz * 20})`; ctx.fill();
    ctx.beginPath(); ctx.moveTo(f3.x, f3.y); ctx.lineTo(f2.x, f2.y); ctx.lineTo(t1.x, t1.y); ctx.lineTo(t0.x, t0.y); ctx.closePath();
    ctx.fillStyle = `rgb(${32 + b.luz * 140},${40 + b.luz * 80},${58 + b.luz * 30})`; ctx.fill();
    ctx.strokeStyle = 'rgba(140,190,255,.18)'; ctx.lineWidth = 1; ctx.stroke();
  }
  // ruta
  const linea = (ancho, blur, color) => {
    ctx.beginPath(); let ok2 = false;
    for (const [x, z] of pts) { const p = P(x, 0.22, z); if (!p) continue; ok2 ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); ok2 = true; }
    ctx.lineWidth = ancho; ctx.lineCap = ctx.lineJoin = 'round'; ctx.strokeStyle = color; ctx.shadowColor = c.color; ctx.shadowBlur = blur; ctx.stroke();
  };
  linea(34, 80, hexA(c.color, 0.28)); linea(14, 38, c.color); linea(4.5, 0, '#fffbeb');
  ctx.save(); ctx.setLineDash([26, 70]); ctx.lineDashOffset = -lt * 520; linea(9, 26, 'rgba(255,251,235,.9)'); ctx.restore();   // luz que corre
  { const pc = P(hx, 0.24, hz); if (pc) { const g = ctx.createRadialGradient(pc.x, pc.y, 0, pc.x, pc.y, 120); g.addColorStop(0, hexA('#fffbeb', 0.85)); g.addColorStop(0.25, hexA(c.color, 0.6)); g.addColorStop(1, hexA(c.color, 0)); ctx.fillStyle = g; ctx.fillRect(pc.x - 120, pc.y - 120, 240, 240); } }
  ctx.shadowBlur = 0;
  // aduana en Laredo: aparece al llegar la ruta y se pone la palomita
  const ax = X(PAISES.aduana[0]), az = Z(PAISES.aduana[1]), pa = P(ax, 0.22, az);
  let iA = 0, dA = 1e9; R.forEach(([x, z], i) => { const d = Math.hypot(x - ax, z - az); if (d < dA) { dA = d; iA = i; } });
  const hasta = lens.slice(0, iA).reduce((s2, v) => s2 + v, 0) / total, paso = clamp((prog - hasta + 0.01) / 0.04);
  if (pa) {
    const k = eOut(clamp((prog - hasta + 0.10) / 0.08));
    if (k > 0) {
      ctx.save(); ctx.globalAlpha = a * k; ctx.font = `700 44px ${FUENTE}`; ctx.textAlign = 'center';
      const txt = paso >= 1 ? 'Aduana ✓' : 'Aduana', w = ctx.measureText(txt).width + 110, y = pa.y - 120, bx = Math.min(pa.x + 40, W - w - 30);
      ctx.beginPath(); ctx.roundRect(bx, y, w, 74, 37); ctx.fillStyle = paso >= 1 ? 'rgba(24,40,30,.92)' : 'rgba(20,16,30,.9)'; ctx.fill();
      ctx.strokeStyle = paso >= 1 ? '#4ade80' : hexA(c.color, 0.8); ctx.lineWidth = 3; ctx.stroke();
      ctx.fillText('🛃', bx + 42, y + 52); ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.fillText(txt, bx + 80, y + 52);
      ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(bx, y + 37); ctx.lineTo(pa.x, pa.y); ctx.stroke();
      ctx.restore();
    }
  }
  // pin en la punta
  const pn = P(hx, 0.22, hz);
  if (pn) {
    const sal = Math.sin(lt * 6) * 6;
    ctx.save(); ctx.translate(pn.x, pn.y - 70 + sal);
    ctx.shadowColor = c.color; ctx.shadowBlur = 50; ctx.fillStyle = c.color;
    ctx.beginPath(); ctx.arc(0, 0, 34, Math.PI * 0.85, Math.PI * 2.15); ctx.lineTo(0, 62); ctx.closePath(); ctx.fill();
    ctx.shadowBlur = 0; ctx.fillStyle = '#fffbeb'; ctx.beginPath(); ctx.arc(0, 0, 13, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    ctx.beginPath(); ctx.ellipse(pn.x, pn.y, 46 + sal, 14, 0, 0, Math.PI * 2); ctx.fillStyle = hexA(c.color, 0.35); ctx.fill();
  }
  // etiquetas de salida y llegada
  const etiqueta = (x, z, txt, k, abajo = 0) => {
    const p = P(x, 0.22, z); if (!p || k <= 0) return;
    ctx.save(); ctx.globalAlpha = a * k; ctx.font = `700 46px ${FUENTE}`; ctx.textAlign = 'center';
    const w = ctx.measureText(txt).width + 44;
    ctx.beginPath(); ctx.roundRect(p.x - w / 2, p.y - 150 + abajo, w, 70, 35); ctx.fillStyle = 'rgba(20,16,30,.85)'; ctx.fill();
    ctx.strokeStyle = hexA(c.color, 0.7); ctx.lineWidth = 2; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.fillText(txt, p.x, p.y - 100 + abajo); ctx.restore();
  };
  etiqueta(R[0][0], R[0][1], c.origen, clamp(lt / 0.4) * clamp(1 - (prog - 0.25) / 0.1));
  etiqueta(R[R.length - 1][0], R[R.length - 1][1], c.destino, clamp((prog - 0.85) / 0.15), 190);
  // tarjeta de seguimiento (igual que el mapa de siempre)
  const pasos = String(c.pasos || '').split(',').map(x => x.trim()).filter(Boolean);
  if (pasos.length) {
    const tw = 900, th = 270, tx = (W - tw) / 2, ty = 170, kin = eOut(clamp((lt - 0.1) / 0.5));
    ctx.save(); ctx.globalAlpha = a * kin; ctx.translate(0, (1 - kin) * 40);
    ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 40;
    ctx.beginPath(); ctx.roundRect(tx, ty, tw, th, 34); ctx.fillStyle = 'rgba(28,30,36,.82)'; ctx.fill();
    ctx.shadowBlur = 0; ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.textAlign = 'left'; ctx.fillStyle = '#fff'; ctx.font = `700 54px ${FUENTE}`; ctx.fillText(c.titulo, tx + 44, ty + 78);
    ctx.fillStyle = '#a1a1aa'; ctx.font = `500 34px ${FUENTE}`; ctx.fillText(c.sub, tx + 44, ty + 124);
    const y = ty + 180, x0 = tx + 70, x1 = tx + tw - 70, pso = (x1 - x0) / (pasos.length - 1), lleno = x0 + (x1 - x0) * prog;
    ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(255,255,255,.18)'; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
    ctx.strokeStyle = c.color; ctx.shadowColor = c.color; ctx.shadowBlur = 16; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(lleno, y); ctx.stroke(); ctx.shadowBlur = 0;
    pasos.forEach((p, i) => {
      const px = x0 + pso * i, hecho = px <= lleno + 1;
      ctx.beginPath(); ctx.arc(px, y, 13, 0, Math.PI * 2); ctx.fillStyle = hecho ? c.color : '#52525b'; ctx.fill();
      ctx.fillStyle = hecho ? '#e4e4e7' : '#71717a'; ctx.font = `600 26px ${FUENTE}`; ctx.textAlign = 'center'; ctx.fillText(p, px, y + 52);
    });
    ctx.restore();
  }
  ctx.restore();
}

const dibMapaCiudad = DIBUJAR.mapa;
DIBUJAR.mapa = (c, lt) => c.estilo === 'paises' ? dibMapaPaises(c, lt) : dibMapaCiudad(c, lt);
TIPOS.mapa.campos.unshift(['estilo', 'Estilo', 'sel', { ciudad: 'Ciudad', paises: 'Países (USA → México con aduana)' }]);

// ---------- Estilo "Pro": ruta real bodega → aduana → Monterrey → envíos a todo México ----------
// Pensado como motion graphics profesional: pocos efectos, tierra con textura de puntos, luz suave, línea elegante.
const JUEGO = {
  ruta: [[-118.24,34.05],[-112.07,33.45],[-110.97,32.22],[-106.49,31.76],[-98.49,29.42],[-99.51,27.5],[-100.31,25.67]],
  aduana: [-99.51,27.5], bodega: [-118.24,34.05], mty: [-100.31,25.67],
  envios: [[-101.0,25.42,''],[-103.41,25.54,''],[-106.09,28.63,''],[-110.95,29.07,'Hermosillo'],[-117.03,32.53,'Tijuana'],[-107.39,24.8,''],
    [-103.35,20.67,'Guadalajara'],[-100.39,20.59,''],[-99.13,19.43,'CDMX'],[-98.2,19.04,''],[-96.13,19.17,''],[-97.86,22.25,''],
    [-100.98,22.15,''],[-101.68,21.12,''],[-96.72,17.06,''],[-89.62,20.97,'Mérida'],[-86.85,21.16,'Cancún']]
};
const CARRETERAS = (() => {   // red de carreteras principales (aprox.) entre ciudades: [lon,lat] → [lon,lat]
  const C = { LA:[-118.24,34.05], SD:[-117.16,32.72], LV:[-115.14,36.17], PHX:[-112.07,33.45], TUC:[-110.97,32.22], ELP:[-106.49,31.76], ABQ:[-106.65,35.08], DEN:[-104.99,39.74],
    SA:[-98.49,29.42], HOU:[-95.37,29.76], DAL:[-96.8,32.78], AUS:[-97.74,30.27], LAR:[-99.51,27.5], OKC:[-97.52,35.47], KC:[-94.58,39.1], STL:[-90.2,38.63], CHI:[-87.63,41.88],
    MEM:[-90.05,35.15], NO:[-90.07,29.95], ATL:[-84.39,33.75], MIA:[-80.19,25.76], NSH:[-86.78,36.16], SLC:[-111.89,40.76], SF:[-122.42,37.77], SEA:[-122.33,47.61], POR:[-122.68,45.52],
    MSP:[-93.27,44.98], OMA:[-95.94,41.26], NY:[-74.0,40.71], DC:[-77.04,38.9], CLT:[-80.84,35.23], JAX:[-81.66,30.33],
    MTY:[-100.31,25.67], SAL:[-101.0,25.42], TRC:[-103.41,25.54], CHH:[-106.09,28.63], CJS:[-106.42,31.69], DGO:[-104.67,24.02], MZT:[-106.42,23.25], CUL:[-107.39,24.8], HMO:[-110.95,29.07],
    NOG:[-110.94,31.31], MXL:[-115.47,32.62], TIJ:[-117.03,32.53], SLP:[-100.98,22.15], QRO:[-100.39,20.59], CDMX:[-99.13,19.43], PUE:[-98.2,19.04], VER:[-96.13,19.17], GDL:[-103.35,20.67],
    LEO:[-101.68,21.12], TAM:[-97.86,22.25], OAX:[-96.72,17.06], VSA:[-92.93,17.99], MID:[-89.62,20.97], CUN:[-86.85,21.16], TEP:[-104.89,21.5], ZAC:[-102.58,22.77], AGS:[-102.29,21.88] };
  const pares = 'LA-SD LA-LV LA-PHX LA-SF SF-POR POR-SEA LV-SLC SLC-DEN PHX-TUC TUC-ELP PHX-ABQ ABQ-ELP ABQ-DEN ELP-SA SA-HOU SA-AUS AUS-DAL DAL-OKC OKC-KC KC-STL STL-CHI DAL-HOU HOU-NO NO-ATL ATL-CLT CLT-DC DC-NY ATL-JAX JAX-MIA DAL-MEM MEM-NSH NSH-ATL MEM-STL KC-OMA OMA-MSP MSP-CHI DEN-KC SA-LAR LAR-MTY MTY-SAL SAL-TRC TRC-CHH CHH-CJS CJS-ELP TRC-DGO DGO-MZT MZT-CUL CUL-HMO HMO-NOG NOG-TUC HMO-MXL MXL-TIJ TIJ-SD MTY-SLP SLP-QRO QRO-CDMX CDMX-PUE PUE-VER VER-VSA VSA-MID MID-CUN CDMX-OAX QRO-LEO LEO-GDL GDL-TEP TEP-MZT SLP-ZAC ZAC-AGS AGS-LEO MTY-TAM TAM-VER ZAC-DGO SAL-SLP'.split(' ');
  const tramos = pares.map(p => p.split('-').map(k => C[k])), vistos = new Set(pares);
  const ks = Object.keys(C);
  for (const k of ks) { const cer = ks.filter(o => o !== k).sort((x, y) => Math.hypot(C[x][0] - C[k][0], C[x][1] - C[k][1]) - Math.hypot(C[y][0] - C[k][0], C[y][1] - C[k][1])).slice(0, 3);
    for (const o of cer) { const id = [k, o].sort().join('-'); if (vistos.has(id) || vistos.has(k + '-' + o) || vistos.has(o + '-' + k)) continue; vistos.add(id);
      if (Math.hypot(C[o][0] - C[k][0], C[o][1] - C[k][1]) < 9) tramos.push([C[k], C[o]]); } }
  return { ciudades: C, tramos };
})();
function dibMapaJuego(c, lt) {
  const a = alfa(c, lt), K = 0.6, X = lo => (lo + 104) * K, Z = la => (la - 24.5) * K;
  const suave = x => x * x * x * (x * (x * 6 - 15) + 10), tRuta = 0.6, prog = suave(clamp((lt - 0.25) / (c.dur * tRuta))), envP = clamp((lt - 0.3 - c.dur * tRuta) / (c.dur * 0.32));
  const t = eInOut(clamp(lt / c.dur));
  const W0 = JUEGO.ruta.map(([lo, la]) => [X(lo), Z(la)]), R = [];
  for (let i = 0; i < W0.length - 1; i++) { const p0 = W0[Math.max(0, i - 1)], p1 = W0[i], p2 = W0[i + 1], p3 = W0[Math.min(W0.length - 1, i + 2)];
    for (let k = 0; k < 28; k++) { const u = k / 28, u2 = u * u, u3 = u2 * u;
      R.push([0, 1].map(d => 0.5 * ((2 * p1[d]) + (-p0[d] + p2[d]) * u + (2 * p0[d] - 5 * p1[d] + 4 * p2[d] - p3[d]) * u2 + (-p0[d] + 3 * p1[d] - 3 * p2[d] + p3[d]) * u3))); } }
  R.push(W0[W0.length - 1]);
  const lens = R.slice(1).map((p, i) => Math.hypot(p[0] - R[i][0], p[1] - R[i][1])), total = lens.reduce((s2, v) => s2 + v, 0);
  let falta = total * prog; const pts = [R[0]];
  for (let i = 1; i < R.length && falta > 0; i++) { const k = Math.min(1, falta / lens[i - 1]), [x0, z0] = R[i - 1], [x1, z1] = R[i];
    pts.push([x0 + (x1 - x0) * k, z0 + (z1 - z0) * k]); falta -= lens[i - 1]; }
  // cámara de comercial: sigue al punto por la ruta y al llegar se abre para enseñar los envíos
  const cH = (() => { const pr = suave(clamp((lt - 0.25) / (c.dur * tRuta))); let f = total * pr, x = R[0][0], z = R[0][1];
    for (let i = 1; i < R.length && f > 0; i++) { const k = Math.min(1, f / lens[i - 1]); x = R[i - 1][0] + (R[i][0] - R[i - 1][0]) * k; z = R[i - 1][1] + (R[i][1] - R[i - 1][1]) * k; f -= lens[i - 1]; } return [x, z]; })();
  const abre = suave(clamp((lt - c.dur * 0.48) / (c.dur * 0.4)));
  const deriva = clamp(lt / c.dur) * 0.55;   // la cámara nunca se queda quieta
  const sx = lerp(W0[0][0], cH[0], 0.7), sz = lerp(W0[0][1], cH[1], 0.7);   // sigue la ruta pero sin jalones
  const camX = lerp(sx + 0.9, 3.0, abre) + deriva * 0.4, camZ = lerp(sz - 8.2, -8.6, abre) + deriva, camH = lerp(7.4, 9.4, abre) - deriva * 0.5, F = lerp(1180, 1150, abre), th = lerp(0.66, 0.78, abre), cs = Math.cos(th), sn = Math.sin(th);
  const P = (x, y, z) => { const dz = z - camZ, dy = camH - y, zc = dz * cs + dy * sn, yc = dy * cs - dz * sn;
    return zc < 0.3 ? null : { x: W / 2 + (x - camX) * F / zc, y: H / 2 + 120 + yc * F / zc, s: F / zc }; };
  const [hx, hz] = pts[pts.length - 1], alto = 0.14;
  ctx.save(); ctx.globalAlpha = a;
  // fondo limpio con viñeta
  const fondo = ctx.createRadialGradient(W / 2, H * 0.55, 100, W / 2, H * 0.55, H * 0.85);
  fondo.addColorStop(0, '#0d1226'); fondo.addColorStop(1, '#03040a'); ctx.fillStyle = fondo; ctx.fillRect(0, 0, W, H);
  // cuadrícula de latitud/longitud (fina, como mapa de comando)
  ctx.save(); ctx.strokeStyle = 'rgba(120,160,255,.10)'; ctx.lineWidth = 1.2; ctx.beginPath();
  for (let lo = -130; lo <= -70; lo += 5) { let ok = false; for (let la = 8; la <= 54; la += 2) { const p = P(X(lo), 0, Z(la)); if (!p) { ok = false; continue; } ok ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); ok = true; } }
  for (let la = 10; la <= 50; la += 5) { let ok = false; for (let lo = -132; lo <= -68; lo += 2) { const p = P(X(lo), 0, Z(la)); if (!p) { ok = false; continue; } ok ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); ok = true; } }
  ctx.stroke(); ctx.restore();
  // tierra real: grosor + cara con luz + orilla fina que brilla
  const anillo = (r, y) => { ctx.beginPath(); let ok = false; for (const [lo, la] of r) { const p = P(X(lo), y, Z(la)); if (!p) continue; ok ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); ok = true; } ctx.closePath(); return ok; };
  const tierra = (rings, cara, orilla, brillo) => {
    for (const r of rings) { if (anillo(r, 0)) { ctx.fillStyle = '#05070f'; ctx.fill(); } }   // base (sombra del grosor)
    for (const r of rings) { if (!anillo(r, alto)) continue;
      const g = ctx.createLinearGradient(0, H * 0.25, W * 0.35, H); g.addColorStop(0, cara[0]); g.addColorStop(1, cara[1]); ctx.fillStyle = g; ctx.fill();
      ctx.save(); ctx.lineJoin = 'round'; ctx.strokeStyle = orilla; ctx.lineWidth = 2; ctx.shadowColor = brillo; ctx.shadowBlur = 12; ctx.stroke(); ctx.restore(); }
  };
  tierra(GEO.otros, ['#111a2e', '#0c1324'], 'rgba(120,150,220,.35)', '#3b6bd6');
  tierra(GEO.usa, ['#172a52', '#0f1d3d'], 'rgba(225,235,255,.9)', '#6d9dff');
  tierra(GEO.mex, ['#251c58', '#171240'], 'rgba(235,225,255,.9)', '#a855f7');
  // divisiones de estados (EE.UU.)
  ctx.save(); ctx.strokeStyle = 'rgba(160,200,255,.22)'; ctx.lineWidth = 1.1; for (const r of GEO.estados) { if (anillo(r, alto + 0.003)) ctx.stroke(); } ctx.restore();
  // carreteras: red que brilla (como mapa de navegación); más fuerte cerca de la ruta
  ctx.save(); ctx.lineCap = 'round';
  for (const [[lo1, la1], [lo2, la2]] of CARRETERAS.tramos) {
    const mlo = (lo1 + lo2) / 2 + (la2 - la1) * 0.08, mla = (la1 + la2) / 2 - (lo2 - lo1) * 0.08;
    const p1 = P(X(lo1), alto + 0.005, Z(la1)), pm = P(X(mlo), alto + 0.005, Z(mla)), p2 = P(X(lo2), alto + 0.005, Z(la2)); if (!p1 || !p2 || !pm) continue;
    const mxm = X(mlo), mzm = Z(mla); let cerca = 1e9; for (let i = 0; i < pts.length; i += 6) cerca = Math.min(cerca, Math.hypot(pts[i][0] - mxm, pts[i][1] - mzm));
    const luz = clamp(1 - cerca / 1.4);
    ctx.beginPath(); ctx.moveTo(p1.x, p1.y); ctx.quadraticCurveTo(pm.x, pm.y, p2.x, p2.y);
    ctx.strokeStyle = `rgba(${170 + luz * 70},${150 + luz * 60},255,${0.42 + luz * 0.45})`; ctx.lineWidth = 2 + luz * 1.5; ctx.shadowColor = '#8b7bff'; ctx.shadowBlur = 8 + luz * 10; ctx.stroke();
  }
  ctx.restore();
  // ciudades: pin morado tipo gota con brillo
  const pin = (x, y, e, col) => { ctx.save(); ctx.translate(x, y); ctx.scale(e, e);
    ctx.beginPath(); ctx.ellipse(0, 0, 10, 4, 0, 0, 7); ctx.fillStyle = hexA(col, 0.45); ctx.fill();
    ctx.beginPath(); ctx.moveTo(0, -2); ctx.bezierCurveTo(-9, -14, -12, -22, -12, -28); ctx.arc(0, -28, 12, Math.PI, 0); ctx.bezierCurveTo(12, -22, 9, -14, 0, -2); ctx.closePath();
    const g = ctx.createLinearGradient(0, -40, 0, 0); g.addColorStop(0, '#e9d5ff'); g.addColorStop(0.5, col); g.addColorStop(1, '#5b21b6'); ctx.fillStyle = g; ctx.shadowColor = col; ctx.shadowBlur = 16; ctx.fill();
    ctx.shadowBlur = 0; ctx.beginPath(); ctx.arc(0, -28, 4.5, 0, 7); ctx.fillStyle = '#fff'; ctx.fill(); ctx.restore(); };
  for (const [lo, la] of Object.values(CARRETERAS.ciudades)) { const p = P(X(lo), alto + 0.01, Z(la)); if (!p) continue;
    pin(p.x, p.y, Math.max(0.55, Math.min(1.25, p.s / 900)), '#a855f7'); }
  // nombres de países discretos
  const nombre = (txt, lo, la, tam) => { const p = P(X(lo), alto, Z(la)); if (!p) return;
    ctx.save(); ctx.font = `600 ${tam}px ${FUENTE}`; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(255,255,255,.28)';
    if ('letterSpacing' in ctx) ctx.letterSpacing = `${tam * 0.45}px`; ctx.fillText(txt, p.x, p.y); ctx.restore(); };
  nombre('ESTADOS UNIDOS', -100, 38.5, 34);
  // envíos desde Monterrey: arcos finos, uno tras otro
  const [mx, mz] = [X(JUEGO.mty[0]), Z(JUEGO.mty[1])];
  if (envP > 0) JUEGO.envios.forEach(([lo, la, nom], i) => {
    const k = eOut(clamp(envP * 1.5 - i * 0.03)); if (k <= 0) return;
    const ex = X(lo), ez = Z(la), d = Math.hypot(ex - mx, ez - mz), alt = 0.25 + d * 0.16, N = 36;
    ctx.save(); ctx.beginPath(); let ok = false;
    for (let s2 = 0; s2 <= N * k; s2++) { const u = s2 / N, p = P(mx + (ex - mx) * u, alto + Math.sin(Math.PI * u) * alt, mz + (ez - mz) * u); if (!p) continue; ok ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); ok = true; }
    ctx.strokeStyle = 'rgba(232,200,255,.75)'; ctx.lineWidth = 2.2; ctx.shadowColor = '#c084fc'; ctx.shadowBlur = 8; ctx.stroke(); ctx.restore();
    if (k >= 1) { const pe = P(ex, alto, ez); if (pe) { ctx.save(); ctx.beginPath(); ctx.arc(pe.x, pe.y, 6, 0, 7); ctx.fillStyle = '#f5f3ff'; ctx.shadowColor = '#c084fc'; ctx.shadowBlur = 12; ctx.fill();
      if (nom) { ctx.shadowBlur = 0; ctx.font = `600 24px ${FUENTE}`; ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(255,255,255,.75)'; if ('letterSpacing' in ctx) ctx.letterSpacing = '1px'; ctx.fillText(nom.toUpperCase(), pe.x, pe.y - 16); }
      ctx.restore(); } }
  });
  // ruta: una línea limpia con brillo suave
  const linea = (ancho, blur, color) => { ctx.beginPath(); let ok = false;
    for (const [x, z] of pts) { const p = P(x, alto + 0.02, z); if (!p) continue; ok ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y); ok = true; }
    ctx.lineWidth = ancho; ctx.lineCap = ctx.lineJoin = 'round'; ctx.strokeStyle = color; ctx.shadowColor = c.color; ctx.shadowBlur = blur; ctx.stroke(); };
  ctx.save(); linea(18, 34, hexA(c.color, 0.45)); linea(7, 14, '#f5f3ff'); ctx.restore();
  // punto que avanza (sin efectos de más)
  if (prog < 1) { const ph = P(hx, alto + 0.02, hz); if (ph) { ctx.save(); ctx.beginPath(); ctx.arc(ph.x, ph.y, 11, 0, 7); ctx.fillStyle = '#ffffff'; ctx.shadowColor = c.color; ctx.shadowBlur = 26; ctx.fill(); ctx.restore(); } }
  // profundidad de campo: lo lejano (arriba) se ve desenfocado, como cámara real
  { const L2 = lienzo, tmp = capaPrenda(L2.width, L2.height), q = tmp.getContext('2d'); q.setTransform(1, 0, 0, 1, 0, 0); q.clearRect(0, 0, tmp.width, tmp.height);
    q.filter = `blur(${Math.round(L2.width / 260)}px)`; q.drawImage(L2, 0, 0); q.filter = 'none'; q.globalCompositeOperation = 'destination-in';
    const gm = q.createLinearGradient(0, 0, 0, tmp.height); gm.addColorStop(0, 'rgba(0,0,0,1)'); gm.addColorStop(0.28, 'rgba(0,0,0,.85)'); gm.addColorStop(0.46, 'rgba(0,0,0,0)'); q.fillStyle = gm; q.fillRect(0, 0, tmp.width, tmp.height);
    q.globalCompositeOperation = 'source-over'; ctx.save(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.drawImage(tmp, 0, 0); ctx.restore(); }
  // etiquetas limpias
  const tag = (lo, la, titulo, sub, color, k, lado) => {
    const p = P(X(lo), alto, Z(la)); if (!p || k <= 0) return;
    ctx.save(); ctx.globalAlpha = a * k;
    ctx.beginPath(); ctx.arc(p.x, p.y, 9, 0, 7); ctx.fillStyle = color; ctx.fill(); ctx.beginPath(); ctx.arc(p.x, p.y, 16, 0, 7); ctx.strokeStyle = hexA(color, 0.5); ctx.lineWidth = 2; ctx.stroke();
    ctx.font = `700 34px ${FUENTE}`; const w1 = ctx.measureText(titulo).width; ctx.font = `500 25px ${FUENTE}`; const w2 = ctx.measureText(sub).width;
    const w = Math.max(w1, w2) + 48, h = 92, bx = Math.max(24, Math.min(W - w - 24, lado > 0 ? p.x + 30 : p.x - w - 30)), by = p.y - h / 2 - 70 + (1 - k) * 16;
    ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(lado > 0 ? bx : bx + w, by + h / 2); ctx.strokeStyle = 'rgba(255,255,255,.45)'; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.beginPath(); ctx.roundRect(bx, by, w, h, 16); ctx.fillStyle = 'rgba(10,12,26,.82)'; ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.14)'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.fillStyle = color; ctx.fillRect(bx, by + 14, 4, h - 28);
    ctx.textAlign = 'left'; ctx.fillStyle = '#fff'; ctx.font = `700 34px ${FUENTE}`; ctx.fillText(titulo, bx + 24, by + 42);
    ctx.fillStyle = 'rgba(255,255,255,.62)'; ctx.font = `500 25px ${FUENTE}`; ctx.fillText(sub, bx + 24, by + 74);
    ctx.restore();
  };
  let iA = 0, dA = 1e9; R.forEach(([x, z], i) => { const d = Math.hypot(x - X(JUEGO.aduana[0]), z - Z(JUEGO.aduana[1])); if (d < dA) { dA = d; iA = i; } });
  const fA = lens.slice(0, iA).reduce((s2, v) => s2 + v, 0) / total, cruzo = prog >= fA;
  tag(JUEGO.bodega[0], JUEGO.bodega[1], 'Bodega YoungLA', 'Los Ángeles, CA', '#7dd3fc', eOut(clamp(lt / 0.4)), 1);
  tag(JUEGO.aduana[0], JUEGO.aduana[1], cruzo ? 'Aduana ✓' : 'Aduana', 'Nuevo Laredo', cruzo ? '#4ade80' : '#fbbf24', eOut(clamp((prog - fA + 0.1) / 0.08)), 1);
  tag(JUEGO.mty[0], JUEGO.mty[1], 'Monterrey, N.L.', 'Envíos a todo México', '#d8b4fe', eOut(clamp((prog - 0.94) / 0.06)), -1);
  // tarjeta de seguimiento
  const pasos = String(c.pasos || '').split(',').map(x => x.trim()).filter(Boolean), avance = clamp(prog * 0.75 + envP * 0.25);
  if (pasos.length) {
    const tw = 900, th2 = 270, tx = (W - tw) / 2, ty = 170, kin = eOut(clamp((lt - 0.1) / 0.5));
    ctx.save(); ctx.globalAlpha = a * kin; ctx.translate(0, (1 - kin) * 40);
    ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 40;
    ctx.beginPath(); ctx.roundRect(tx, ty, tw, th2, 30); ctx.fillStyle = 'rgba(14,16,30,.86)'; ctx.fill();
    ctx.shadowBlur = 0; ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.lineWidth = 1.5; ctx.stroke();
    ctx.textAlign = 'left'; ctx.fillStyle = '#fff'; ctx.font = `700 54px ${FUENTE}`; ctx.fillText(c.titulo, tx + 44, ty + 78);
    ctx.fillStyle = '#a1a1aa'; ctx.font = `500 34px ${FUENTE}`; ctx.fillText(c.sub, tx + 44, ty + 124);
    const y = ty + 180, x0 = tx + 70, x1 = tx + tw - 70, pso = (x1 - x0) / (pasos.length - 1), lleno = x0 + (x1 - x0) * avance;
    ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(255,255,255,.16)'; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
    ctx.strokeStyle = c.color; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(lleno, y); ctx.stroke();
    pasos.forEach((p, i) => { const px = x0 + pso * i, hecho = px <= lleno + 1;
      ctx.beginPath(); ctx.arc(px, y, 12, 0, Math.PI * 2); ctx.fillStyle = hecho ? c.color : '#52525b'; ctx.fill();
      ctx.fillStyle = hecho ? '#e4e4e7' : '#71717a'; ctx.font = `600 26px ${FUENTE}`; ctx.textAlign = 'center'; ctx.fillText(p, px, y + 52); });
    ctx.restore();
  }
  ctx.restore();
}
const dibMapaAntes = DIBUJAR.mapa;
DIBUJAR.mapa = (c, lt) => c.estilo === 'juego' ? dibMapaJuego(c, lt) : dibMapaAntes(c, lt);
TIPOS.mapa.campos[0][3].juego = 'Ruta real (bodega → aduana → Monterrey → todo México)';
