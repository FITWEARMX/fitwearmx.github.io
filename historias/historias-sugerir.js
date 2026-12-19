/* 🔥 Qué subir hoy (18-dic-2026): sugiere de 5 a 8 prendas de TU TIENDA para historias.
   Solo sugiere: tú escoges, la app arma la historia (recibirProducto) y tú la subes. No publica nada.
   Orden: entrega inmediata → lo más vendido de la marca → lo que ya vendiste (Facturas) → lo recién llegado a tu tienda.
   - Más vendido de Gymshark: se lee de su página (deja leerse). Otras marcas y drops: los manda la extensión con
     localStorage 'historias_sugExt' = {t:ms, top:[{marca,nombre,color?,rango}], drops:[{marca,nombre,fecha?}]}
   - Facturas: solo se leen los nombres de las prendas, nunca clientes.
   - Lo que agregas a tu lista no se vuelve a sugerir en 10 días ('historias_sugVistas').
   - Varias a la vez (19-dic-2026): palomita en cada prenda y "Agregar las N a mi lista" (agregarVarias). */
(function(){
'use strict';
const TIENDA='https://fitwearmx.github.io/tienda/', MAX=8, DIA=864e5, DIAS_VISTA=10, DIAS_NUEVO=10, DIAS_VENTA=60;
const $=s=>document.querySelector(s);
const num=v=>{const n=parseFloat(String(v==null?'':v).replace(/[^0-9.\-]/g,''));return isFinite(n)?n:0;};
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const leer=(k,d)=>{ try{ return JSON.parse(localStorage.getItem(k))||d; }catch(e){ return d; } };
const guardar=(k,v)=>{ try{ localStorage.setItem(k,JSON.stringify(v)); }catch(e){} };
// nombre comparable: sin acentos, sin número de modelo, sin signos; "T-shirt" = "tshirt"
const norm=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/^\s*w?\d+\s*-?\s+/,'').replace(/t-shirt/g,'tshirt').replace(/\bnew\b/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const clave=(m,n)=>String(m||'').toLowerCase().replace(/[^a-z]/g,'')+'|'+norm(n);
const piezas=c=>Object.values(c.tallas||{}).reduce((s,x)=>s+num(x),0);
const dinero=v=>'$'+Math.round(v).toLocaleString('en-US');
const hace=(t,dias)=>t&&Date.now()-t<dias*DIA;

/* ---------- datos ---------- */
async function bajarTienda(){ const r=await fetch(TIENDA+'datos.json?v='+Date.now(),{cache:'no-store'}); if(!r.ok) throw 0; return (await r.json()).productos||[]; }
// Lo más vendido de Gymshark viene dentro de su página (pesa 2 MB: se guarda 12 horas)
async function topGymshark(){
  const g=leer('historias_sugGym',null); if(g&&g.top&&hace(g.t,.5)) return g.top;
  try{
    const r=await fetch('https://www.gymshark.com/collections/all-products/mens',{credentials:'omit',signal:AbortSignal.timeout(20000)});
    if(!r.ok||/queue\./.test(r.url)) throw 0;
    const m=/<script[^>]*id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/.exec(await r.text());
    const pp=JSON.parse(m[1]).props.pageProps;
    const top=(pp.top10Products||[]).concat((pp.ssrQuery||{}).hits||[]).filter(x=>x.inStock!==false)
      .map((x,i)=>({marca:'Gymshark',nombre:x.title||'',color:x.colour||'',rango:i}));
    if(!top.length) throw 0;
    guardar('historias_sugGym',{t:Date.now(),top}); return top;
  }catch(e){ return null; }
}
// Cuántas piezas de cada prenda llevas en tus facturas (sin pedidos del robot suplente)
function vendidas(){
  const m=new Map();
  Object.values(leer('facturas_offline_v1',{})).forEach(f=>{
    if(!f||f.origen==='suplente'||!hace(Date.parse(f.fecha)||f.updatedAt,DIAS_VENTA)) return;
    (f.items||[]).forEach(i=>{ const n=norm(i.nombre); if(n) m.set(n,(m.get(n)||0)+1); });
  });
  return m;
}
function marcarVista(k){ const v=leer('historias_sugVistas',{}); Object.keys(v).forEach(x=>{ if(!hace(v[x],DIAS_VISTA)) delete v[x]; }); v[k]=Date.now(); guardar('historias_sugVistas',v); }

/* ---------- escoger ---------- */
function elegir(ps,gym,ext){
  const vistas=leer('historias_sugVistas',{}), ven=vendidas(), porClave=new Map();
  const ok=ps.filter(p=>['disponible','preventa','camino'].includes(p.estado)&&(p.colores||[]).some(c=>!c.agotado&&(c.fotos||[]).length)&&!hace(vistas[clave(p.marca,p.nombre)],DIAS_VISTA));
  ok.forEach(p=>{ const k=clave(p.marca,p.nombre); if(!porClave.has(k)) porClave.set(k,p); });
  const utiles=p=>p.colores.filter(c=>!c.agotado&&(c.fotos||[]).length);
  const col=(p,nombre)=>{ const cs=utiles(p); return (nombre&&cs.find(c=>norm(c.nombre)===norm(nombre)))||cs.find(c=>num(c.precioAntes)>num(c.precio))||cs[0]; };
  // 1) entrega inmediata, primero la que más piezas tiene
  const inm=ok.filter(p=>p.estado==='disponible').map(p=>{ const c=utiles(p).sort((a,b)=>piezas(b)-piezas(a))[0], n=p.colores.reduce((s,x)=>s+piezas(x),0);
    return {p,c,n,por:'⚡ Entrega inmediata · '+(n===1?'te queda 1 pieza':'tienes '+n+' piezas')}; }).filter(x=>x.n>0).sort((a,b)=>b.n-a.n);
  // 2) lo más vendido de la marca que sí está en tu tienda (se alternan las marcas)
  const tops=[...(gym||[]),...((ext&&ext.top)||[])].slice().sort((a,b)=>num(a.rango)-num(b.rango));
  const ya=new Set(), best=[];
  tops.forEach(t=>{ const k=clave(t.marca,t.nombre), p=porClave.get(k); if(!p||p.estado==='disponible'||ya.has(k)) return; ya.add(k); best.push({p,c:col(p,t.color),por:'🔥 De lo más vendido de '+p.marca}); });
  // 3) lo que ya vendiste
  const vend=ok.filter(p=>p.estado!=='disponible'&&ven.get(norm(p.nombre))).map(p=>({p,c:col(p),n:ven.get(norm(p.nombre)),por:'💰 Ya la vendiste: '+ven.get(norm(p.nombre))+(ven.get(norm(p.nombre))===1?' pieza':' piezas')+' en 2 meses'})).sort((a,b)=>b.n-a.n);
  // 4) drops de la extensión y lo recién llegado; una por marca en cada vuelta para que no salga todo de la misma
  const dr=((ext&&ext.drops)||[]).map(d=>porClave.get(clave(d.marca,d.nombre))).filter(p=>p&&p.estado!=='disponible').map(p=>({p,c:col(p),por:'🗓️ Drop reciente de '+p.marca}));
  // (sin calcetines ni accesorios baratos)
  const vuelta={}, rec=ok.filter(p=>p.estado!=='disponible'&&num(p.precio)>=500&&hace(p.creado,DIAS_NUEVO)).sort((a,b)=>b.creado-a.creado)
    .map(p=>{ vuelta[p.marca]=(vuelta[p.marca]||0)+1; return {p,c:col(p),v:vuelta[p.marca],por:'🆕 Nueva en tu tienda'}; }).sort((a,b)=>a.v-b.v);
  const sale=[], usado=new Set();
  const tomar=(l,tope)=>{ for(const x of l){ if(tope<=0||sale.length>=MAX) break; const k=clave(x.p.marca,x.p.nombre); if(!x.c||usado.has(k)) continue; usado.add(k); sale.push(x); tope--; } };
  const grupos=[[inm,3],[best,2],[vend,2],[dr.concat(rec),1]];
  grupos.forEach(([l,t])=>tomar(l,t));
  grupos.forEach(([l])=>tomar(l,MAX)); // si un grupo vino vacío, se completa con los demás
  return sale;
}

/* ---------- pantalla ---------- */
let lista=[], datos=null, actual=null, trabajando=false, parar=false;
const marcadas=new Set(), claveDe=x=>clave(x.p.marca,x.p.nombre);
const btn=document.createElement('button'); btn.type='button'; btn.id='btnSug'; btn.className='btn full'; btn.style.marginTop='10px'; btn.textContent='🔥 Qué subir hoy';
$('#btnDelCat').before(btn);
const dr=document.createElement('div'); dr.className='drawer'; dr.id='sugDr'; dr.hidden=true;
dr.innerHTML='<div class="panel" role="dialog" aria-modal="true" aria-labelledby="sugT"><h2 id="sugT">🔥 Qué subir hoy</h2><p id="sugTxt">Marca las que quieras y agrégalas juntas a tu lista. Si le picas a la prenda, se arma solo esa.</p><button type="button" class="btn ghost sm" id="sugTodas" hidden>Marcar todas</button><div id="sugLista"></div><p class="note" id="sugNota"></p><div style="position:sticky;bottom:calc(-20px - env(safe-area-inset-bottom,0px));margin-bottom:calc(-20px - env(safe-area-inset-bottom,0px));padding:8px 0 calc(20px + env(safe-area-inset-bottom,0px));background:var(--surface)"><button type="button" class="btn full" id="sugVarias" hidden></button><button type="button" class="btn ghost full" id="sugCerrar" style="margin-top:8px">Cerrar</button></div></div>';
document.body.appendChild(dr);
const url=f=>/^https?:/.test(f)?f:TIENDA+f;
function pintar(){
  $('#sugLista').innerHTML=lista.length?lista.map((x,i)=>{ const pr=num(x.c.precio)||num(x.p.precio), an=num(x.c.precioAntes);
    return '<div style="display:flex;align-items:center;gap:4px"><label style="display:flex;align-items:center;justify-content:center;width:40px;min-height:44px;margin:0;flex:none;cursor:pointer"><input type="checkbox" data-sugsi="'+i+'"'+(marcadas.has(claveDe(x))?' checked':'')+' aria-label="Marcar '+esc(x.p.nombre)+'" style="width:24px;height:24px;min-height:0;margin:0;flex:none"></label><button type="button" class="cr" data-sug="'+i+'" style="flex:1;min-width:0"><img src="'+esc(url(x.c.fotos[0]))+'" alt=""><div style="min-width:0"><b>'+esc(x.p.nombre)+'</b><small>'+esc([x.p.marca,x.c.nombre].filter(Boolean).join(' · '))+'</small><small style="display:block">'+esc(x.por)+'</small></div><span class="pr">'+(pr?dinero(pr):'')+(an>pr?'<br><s style="font-weight:400;opacity:.6">'+dinero(an)+'</s>':'')+'</span></button><button type="button" class="btn ghost sm" data-sugno="'+i+'" aria-label="Ya la subí, quitar '+esc(x.p.nombre)+'" title="Ya la subí: no sugerir en '+DIAS_VISTA+' días">✕</button></div>'; }).join('')
    :'<p class="note">Hoy no hay nada nuevo que sugerir: ya viste todo en estos días.</p>';
  pintarVarias();
}
function pintarVarias(){
  const n=lista.filter(x=>marcadas.has(claveDe(x))).length, b=$('#sugVarias'), t=$('#sugTodas');
  t.hidden=!lista.length; t.textContent=n&&n===lista.length?'Quitar todas':'Marcar todas';
  b.hidden=!lista.length; b.disabled=!n; b.textContent=n>1?'Agregar las '+n+' a mi lista':n?'Agregar 1 a mi lista':'Marca las que quieras agregar';
}
function calcular(){ lista=elegir(datos.ps,datos.gym,datos.ext); pintar(); }
async function abrir(){
  dr.hidden=false; if(trabajando) return; // sigue agregando: solo se vuelve a ver el avance
  marcadas.clear(); lista=[]; pintarVarias(); $('#sugTxt').hidden=false; $('#sugNota').textContent=''; $('#sugLista').innerHTML='<p class="note">Revisando tu tienda y lo más vendido…</p>';
  try{
    const [ps,gym]=await Promise.all([bajarTienda(),topGymshark()]);
    let ext=leer('historias_sugExt',null); if(!ext||!hace(ext.t,3)) ext=null;
    datos={ps,gym,ext}; calcular();
    const n=['✕ = ya la subí, no me la sugieras en '+DIAS_VISTA+' días.'];
    if(!gym) n.push('Hoy no pude leer lo más vendido de Gymshark.');
    if(!ext) n.push('Lo más vendido de las otras marcas todavía no llega.');
    if(!vendidas().size) n.push('En este aparato no hay facturas recientes, así que no cuenta lo que ya vendiste.');
    $('#sugNota').textContent=n.join(' ');
  }catch(e){ $('#sugLista').innerHTML='<p class="note">No pude leer tu tienda. Revisa tu internet y vuelve a intentar.</p>'; }
}
async function armar(x,fotosListas){
  const c=x.c, p=x.p, pr=num(c.precio)||num(p.precio), an=num(c.precioAntes), disp=p.estado==='disponible';
  const ts=Object.entries(c.tallas||{}).filter(([,v])=>!disp||num(v)>0).map(([t])=>t);
  const orden=['XXS','XS','S','M','L','XL','2XL','XXL','3XL','4XL']; ts.sort((a,b)=>orden.indexOf(a)-orden.indexOf(b));
  $('#tLink').value='';
  await window.recibirProducto({marca:p.marca,nombre:p.nombre,precioMxn:pr,precioAntesMxn:an>pr?an:0,
    descripcion:[c.nombre,ts.length?'Tallas '+ts.join(' '):'',disp?'entrega inmediata':''].filter(Boolean).join(' · '),
    etiqueta:an>pr?'OFERTA':disp?'ENTREGA INMEDIATA':p.estado==='camino'?'EN CAMINO':'PREVENTA',fotos:fotosListas||c.fotos.slice(0,4).map(url)});
  // igual que "Elegir de mi tienda": lo de entrega inmediata no lleva "Ordena con"
  const o=$('#tOrdena'); o.checked=!disp; o.dispatchEvent(new Event('input',{bubbles:true})); o.dispatchEvent(new Event('change',{bubbles:true}));
  $('#btnACat').hidden=true; $('#catNota').textContent='✓ Esta prenda salió de tu tienda.';
  actual={k:clave(p.marca,p.nombre),t:$('#tTitulo').value};
}

/* ---------- varias a la vez ---------- */
const dormir=ms=>new Promise(r=>setTimeout(r,ms));
const cuantas=()=>parseInt($('#colaN').textContent.replace(/\D/g,''),10)||0;
const CAMPOS=['tLinea1','tTitulo','tUsd','tMxn','tAntes','tDesc','tEtiqueta','tLink'];
const fotosPuestas=()=>[...document.querySelectorAll('#slots img')].map(i=>i.src);
const firma=()=>JSON.stringify([CAMPOS.map(id=>$('#'+id).value),fotosPuestas()]);
let guardada=''; // firma de la última historia que ya entró a la lista; si la retocas, deja de contar
document.addEventListener('input',e=>{ if(e.isTrusted&&!dr.contains(e.target)) guardada=''; });
// las fotos se bajan antes de armar, con límite de tiempo, para que una lenta no trabe a las demás
async function bajarFotos(x){
  const l=await Promise.all(x.c.fotos.slice(0,4).map(f=>fetch(url(f),{signal:AbortSignal.timeout(30000)}).then(r=>{ if(!r.ok) throw 0; return r.blob(); }).then(b=>URL.createObjectURL(b)).catch(()=>null)));
  return {fotos:l.filter(Boolean),faltan:l.filter(f=>!f).length};
}
// pica "Agregar a la lista" y espera a que de verdad entre
async function meter(){
  const antes=cuantas(); $('#btnAgregar').click();
  for(let i=0;i<100&&cuantas()<=antes;i++) await dormir(100);
  return cuantas()>antes;
}
async function agregarVarias(xs){
  if(trabajando||!xs.length) return;
  trabajando=true; parar=false;
  const bien=[], mal=[], avisos=[]; let texto=null;
  const avance=t=>{ $('#sugLista').innerHTML='<p class="note" role="status">'+esc(t)+'</p>'; };
  $('#sugTodas').hidden=$('#sugVarias').hidden=true; $('#sugTxt').hidden=true; $('#sugNota').textContent=''; $('#sugCerrar').textContent='Parar';
  try{
    // lo que estabas armando no se pierde: con fotos entra a tu lista; si era puro texto, se regresa al final
    if(fotosPuestas().length){
      if(firma()!==guardada){ avance('Guardando la historia que estabas armando…');
        if(!await meter()) throw new Error('No pude guardar la historia que estabas armando. Agrégala tú a la lista y vuelve a intentar.');
        avisos.push('La historia que estabas armando también quedó en tu lista.'); }
    } else if(['tTitulo','tUsd','tMxn','tLink'].some(id=>$('#'+id).value.trim())) texto=CAMPOS.map(id=>[id,$('#'+id).value]).concat([['tOrdena',$('#tOrdena').checked]]);
    let sig=bajarFotos(xs[0]);
    for(let i=0;i<xs.length;i++){
      const x=xs[i], nombre=x.p.nombre; avance('Armando '+(i+1)+' de '+xs.length+': '+nombre);
      const f=await sig; sig=!parar&&xs[i+1]?bajarFotos(xs[i+1]):Promise.resolve({fotos:[],faltan:0});
      try{
        if(parar) throw new Error('paraste');
        if(!f.fotos.length) throw new Error('no bajaron sus fotos');
        $('#btnNueva').click(); await armar(x,f.fotos);
        if(!fotosPuestas().length) throw new Error('no abrieron sus fotos');
        if(!await meter()) throw new Error('no entró a la lista');
        marcarVista(claveDe(x)); marcadas.delete(claveDe(x)); bien.push(nombre);
        if(f.faltan) avisos.push(nombre+': '+(f.faltan===1?'le faltó 1 foto.':'le faltaron '+f.faltan+' fotos.'));
      }catch(e){ mal.push(nombre+' ('+(e&&e.message||'falló')+')'); }
      finally{ f.fotos.forEach(u=>URL.revokeObjectURL(u)); }
    }
    actual=null;
    if(texto){ $('#btnNueva').click(); const ahora={}; texto.forEach(([id,v])=>{ const el=$('#'+id); if(id==='tOrdena') el.checked=v; else if(el.value!==v){ el.value=v; } else return; ahora[id]=1; });
      if(ahora.tUsd&&!ahora.tMxn) $('#tUsd').dispatchEvent(new Event('input',{bubbles:true})); if(ahora.tMxn) $('#tMxn').dispatchEvent(new Event('input',{bubbles:true})); $('#tTitulo').dispatchEvent(new Event('input',{bubbles:true})); }
  }catch(e){ avisos.push(e&&e.message||'Algo falló.'); }
  trabajando=false; $('#sugCerrar').textContent='Cerrar';
  $('#sugLista').innerHTML='<div role="status"><p><b>'+(bien.length?'✓ '+bien.length+(bien.length===1?' historia agregada':' historias agregadas')+' a tu lista':'No se agregó ninguna')+'</b></p>'+
    (mal.length?'<p>Faltó: '+esc(mal.join(' · '))+'</p>':'')+avisos.map(a=>'<p>'+esc(a)+'</p>').join('')+(bien.length?'<p>Revísalas y dale Guardar. Nada se publica solo.</p>':'')+'</div>'+
    (cuantas()?'<button type="button" class="btn full" data-sugir="lista">Ver mi lista</button>':'')+'<button type="button" class="btn ghost full" data-sugir="mas" style="margin-top:8px">'+(mal.length?'Intentar otra vez':'Sugerirme más')+'</button>';
}
btn.addEventListener('click',abrir);
dr.addEventListener('click',e=>{
  if(trabajando){ if(e.target.closest('#sugCerrar')){ parar=true; $('#sugCerrar').textContent='Parando…'; } return; }
  if(e.target===dr||e.target.closest('#sugCerrar')){ dr.hidden=true; return; }
  const ir=e.target.closest('[data-sugir]'); if(ir){ if(ir.dataset.sugir==='mas'){ $('#sugTxt').hidden=false; calcular(); } else { dr.hidden=true; $('#colaBox').scrollIntoView({behavior:'smooth',block:'start'}); } return; }
  if(e.target.closest('#sugTodas')){ const todas=lista.every(x=>marcadas.has(claveDe(x))); lista.forEach(x=>todas?marcadas.delete(claveDe(x)):marcadas.add(claveDe(x))); pintar(); return; }
  if(e.target.closest('#sugVarias')){ agregarVarias(lista.filter(x=>marcadas.has(claveDe(x)))); return; }
  const no=e.target.closest('[data-sugno]'); if(no){ const x=lista[+no.dataset.sugno]; marcadas.delete(claveDe(x)); marcarVista(claveDe(x)); calcular(); return; }
  const s=e.target.closest('[data-sug]'); if(s){ dr.hidden=true; armar(lista[+s.dataset.sug]); }
});
dr.addEventListener('change',e=>{ const c=e.target.closest('[data-sugsi]'); if(!c) return; const k=claveDe(lista[+c.dataset.sugsi]); if(c.checked) marcadas.add(k); else marcadas.delete(k); pintarVarias(); });
// al agregarla a la lista ya cuenta como subida (si sigue siendo la misma prenda)
$('#btnAgregar').addEventListener('click',()=>{ if(fotosPuestas().length) guardada=firma(); if(!trabajando&&actual&&$('#tTitulo').value===actual.t){ marcarVista(actual.k); actual=null; } });
})();
