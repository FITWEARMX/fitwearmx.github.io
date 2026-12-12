// FITWEARMX Studio · letras editables para las plantillas (tipo de letra, color, tamaño, separación, mayúsculas).
// Cada texto es un objeto { t, f, p, s, c, e, may, cur }; el editor lo cambia y la plantilla lo dibuja igual en vista previa y en el MP4.

const LETRAS_FUENTES = [
  ['Anton', 'Anton', [400]], ['Bebas Neue', 'Bebas Neue', [400]], ['Oswald', 'Oswald', [500, 700]], ['Barlow Condensed', 'Barlow Condensed', [500, 600, 700]],
  ['Montserrat', 'Montserrat', [500, 600, 700, 800]], ['Inter', 'Inter', [400, 600, 800]], ['Archivo Black', 'Archivo Black', [400]],
  ['Teko', 'Teko', [500, 600]], ['Russo One', 'Russo One', [400]], ['Playfair Display', 'Playfair Display (elegante)', [700]],
  ['UnifrakturCook', 'Gótica (metal)', [700]], ['Permanent Marker', 'Marcador', [400]],
];
(function cargarFuentes() {   // una sola hoja con todas (Google Fonts, gratis)
  const fam = LETRAS_FUENTES.map(([f, , w]) => 'family=' + f.replace(/ /g, '+') + (w.length > 1 || w[0] !== 400 ? ':wght@' + w.join(';') : '')).join('&');
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?' + fam + '&display=swap'; document.head.append(l);
})();

const letraFont = st => `${st.cur ? 'italic ' : ''}${st.p || 400} ${st.s}px "${st.f}", Anton, sans-serif`;
const letraTexto = st => (st.may ? String(st.t || '').toUpperCase() : String(st.t || ''));
async function letraCargar(...sts) { try { await Promise.all(sts.map(st => document.fonts.load(letraFont(st), letraTexto(st) || 'A'))); } catch (e) {} }

// dibuja el texto; op: { alfa, al ('center'|'left'|'right'), base, sombra, contorno (solo línea), inclina, maxW }
function letraDibuja(x, st, px, py, op = {}) {
  const t = letraTexto(st); if (!t) return 0;
  x.save(); x.globalAlpha *= op.alfa == null ? 1 : op.alfa; x.font = letraFont(st); x.letterSpacing = (st.e || 0) + 'px';
  x.textAlign = op.al || 'center'; x.textBaseline = op.base || 'middle';
  let w = x.measureText(t).width; const esc = op.maxW && w > op.maxW ? op.maxW / w : 1;
  x.translate(px + (x.textAlign === 'center' ? (st.e || 0) / 2 * esc : 0), py);
  if (op.inclina) x.transform(1, 0, -op.inclina, 1, 0, 0);
  if (esc !== 1) x.scale(esc, esc);
  if (op.sombra !== false) { x.shadowColor = 'rgba(0,0,0,.6)'; x.shadowBlur = op.sombra || 18; }
  if (op.contorno) { x.lineWidth = op.contorno; x.strokeStyle = st.c; x.strokeText(t, 0, 0); }
  else { x.fillStyle = st.c; x.fillText(t, 0, 0); }
  x.restore(); return w * esc;
}

// editor de un texto: texto · letra · color · tamaño · separación · Aa (mayúsculas)
function letraEditor(st, alCambiar, nombre) {
  const d = document.createElement('div'); d.className = 'le-caja';
  d.innerHTML = `<div class="le-nom"></div><input class="le-t" placeholder="Escribe el texto"><div class="le-fila">
<select class="le-f" title="Tipo de letra"></select><input type="color" class="le-c" title="Color">
<label title="Tamaño">Tam <input type="number" class="le-s" min="10" max="400" step="2"></label>
<label title="Separación entre letras">Sep <input type="range" class="le-e" min="-5" max="40" step="1"></label>
<button type="button" class="le-may" title="Mayúsculas">AA</button><button type="button" class="le-cur" title="Cursiva"><i>I</i></button></div>`;
  d.querySelector('.le-nom').textContent = nombre || '';
  const $q = s => d.querySelector(s), sel = $q('.le-f');
  for (const [f, n] of LETRAS_FUENTES) sel.add(new Option(n, f, false, f === st.f));
  if (!LETRAS_FUENTES.some(([f]) => f === st.f)) sel.add(new Option(st.f, st.f, true, true));
  const pinta = () => { $q('.le-t').value = st.t || ''; $q('.le-c').value = st.c; $q('.le-s').value = st.s; $q('.le-e').value = st.e || 0; $q('.le-may').classList.toggle('on', !!st.may); $q('.le-cur').classList.toggle('on', !!st.cur); sel.style.fontFamily = `"${st.f}"`; };
  const ya = async () => { pinta(); await letraCargar(st); alCambiar && alCambiar(st); };
  $q('.le-t').oninput = e => { st.t = e.target.value; ya(); };
  sel.onchange = () => { st.f = sel.value; const w = (LETRAS_FUENTES.find(([f]) => f === st.f) || [, , [400]])[2]; if (!w.includes(st.p)) st.p = w[w.length - 1]; ya(); };
  $q('.le-c').oninput = e => { st.c = e.target.value; ya(); };
  $q('.le-s').oninput = e => { st.s = Math.max(10, +e.target.value || st.s); ya(); };
  $q('.le-e').oninput = e => { st.e = +e.target.value; ya(); };
  $q('.le-may').onclick = () => { st.may = !st.may; ya(); };
  $q('.le-cur').onclick = () => { st.cur = !st.cur; ya(); };
  pinta(); return d;
}
(function () {
  const e = document.createElement('style');
  e.textContent = `.le-caja{background:var(--bg,#111);border:1px solid var(--border,#333);border-radius:10px;padding:7px;margin-bottom:6px}
.le-nom{font-size:.7rem;color:var(--text-muted,#999);text-transform:uppercase;letter-spacing:.05em;margin-bottom:4px}
.le-t{width:100%;box-sizing:border-box;background:#0008;color:#fff;border:1px solid var(--border,#333);border-radius:8px;padding:6px 8px;font:inherit;margin-bottom:5px}
.le-fila{display:flex;gap:6px;flex-wrap:wrap;align-items:center;font-size:.78rem;color:var(--text-muted,#999)}
.le-fila select{flex:1;min-width:110px;background:#0008;color:#fff;border:1px solid var(--border,#333);border-radius:8px;padding:4px;font-size:.9rem}
.le-fila input[type=color]{width:34px;height:28px;border:none;background:none;padding:0}
.le-fila input[type=number]{width:52px;background:#0008;color:#fff;border:1px solid var(--border,#333);border-radius:6px;padding:3px}
.le-fila input[type=range]{width:70px;vertical-align:middle}.le-fila button{padding:3px 8px;min-width:30px}.le-fila button.on{background:var(--accent,#7c5cff);color:#fff}`;
  document.head.append(e);
})();
// control sencillo para ajustes de plantilla: o = { tipo: 'rango'|'color'|'check'|'select'|'numero', min, max, paso, op: [[valor, texto]], fmt }
function ajCampo(obj, k, nombre, o, alCambiar) {
  const l = document.createElement('label'); l.className = 'aj-c' + (o.tipo === 'check' ? ' aj-ch' : '');
  const n = document.createElement('span'); n.textContent = nombre; let inp, val = document.createElement('b');
  if (o.tipo === 'select') { inp = document.createElement('select'); for (const [v, t] of o.op) inp.add(new Option(t, v, false, String(obj[k]) === String(v))); }
  else { inp = document.createElement('input'); inp.type = { rango: 'range', color: 'color', check: 'checkbox', numero: 'number' }[o.tipo];
    if (o.min != null) inp.min = o.min; if (o.max != null) inp.max = o.max; if (o.paso != null) inp.step = o.paso;
    if (o.tipo === 'check') inp.checked = !!obj[k]; else inp.value = obj[k]; }
  const fmt = () => { val.textContent = o.tipo === 'rango' ? (o.fmt ? o.fmt(obj[k]) : obj[k]) : ''; };
  inp.addEventListener(o.tipo === 'select' || o.tipo === 'check' ? 'change' : 'input', () => {
    obj[k] = o.tipo === 'check' ? inp.checked : o.tipo === 'color' || (o.tipo === 'select' && isNaN(+inp.value)) ? inp.value : +inp.value; fmt(); alCambiar && alCambiar(k, obj[k]); });
  if (o.tipo === 'check') l.append(inp, n); else l.append(n, inp, val); fmt(); return l;
}
// grupo que se abre y se cierra
function ajGrupo(titulo, abierto) { const d = document.createElement('details'); d.className = 'aj-g'; d.open = !!abierto; const s = document.createElement('summary'); s.textContent = titulo; d.append(s); const c = document.createElement('div'); c.className = 'aj-cuerpo'; d.append(c); d.cuerpo = c; return d; }
(function () {
  const e = document.createElement('style');
  e.textContent = `.aj-g{border:1px solid var(--border,#333);border-radius:12px;margin:8px 0;background:var(--bg,#111)}.aj-g>summary{cursor:pointer;padding:9px 12px;font-weight:700;font-size:.88rem;list-style:none}
.aj-g>summary::before{content:'▸ ';color:var(--accent,#7c5cff)}.aj-g[open]>summary::before{content:'▾ '}.aj-cuerpo{padding:4px 12px 10px;display:grid;grid-template-columns:1fr 1fr;gap:6px 14px}
.aj-c{display:grid;grid-template-columns:1fr auto;gap:2px 6px;align-items:center;font-size:.8rem;color:var(--text-muted,#aaa)}.aj-c input[type=range],.aj-c select{grid-column:1/-1;width:100%}
.aj-c b{font-weight:600;color:#fff;font-size:.75rem}.aj-c input[type=color]{width:40px;height:26px;border:none;background:none;padding:0}.aj-c input[type=number]{width:70px}
.aj-c select,.aj-c input[type=number]{background:#0008;color:#fff;border:1px solid var(--border,#333);border-radius:7px;padding:4px}.aj-ch{grid-template-columns:auto 1fr;cursor:pointer}
.aj-cuerpo .le-caja,.aj-cuerpo .aj-ancho{grid-column:1/-1}@media (max-width:600px){.aj-cuerpo{grid-template-columns:1fr}}`;
  document.head.append(e);
})();
window.Letras = { LETRAS_FUENTES, letraFont, letraTexto, letraCargar, letraDibuja, letraEditor, ajCampo, ajGrupo };
