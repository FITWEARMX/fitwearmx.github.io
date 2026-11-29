/* Pedido del suplente (#suplente=…, mismo formato v:1 que la tienda) -> factura, sin IA y sin duplicar.
   El cliente NO se guarda aquí: se guarda al tocar "Ya me depositó" (facturas-deposito.js). */
(function(){
let pedido=null;
const A=()=>window.FWFacturas, $=s=>document.querySelector(s);
function leer(){
  const m=/[#&]suplente=([A-Za-z0-9_-]+)/.exec(location.hash||''); if(!m) return null;
  try{ const b=m[1].replace(/-/g,'+').replace(/_/g,'/'); const j=JSON.parse(decodeURIComponent(escape(atob(b+'==='.slice((b.length+3)%4)))));
    return j&&j.v===1&&Array.isArray(j.i)&&j.i.length&&j.i.every(Array.isArray)?j:null; }catch(e){ return null; }
}
const txt=v=>String(v==null?'':v).trim();
// Lo que falta para poder hacer la factura. Prenda: [nombre, marca, color, talla, precio, foto, tipo, código FW-#### (opcional)]
function falta(p){
  const f=[], n=A().num, sub=p.i.reduce((a,x)=>a+n(x[4]),0);
  if(!txt(p.c)) f.push('número de pedido');
  if(!txt(p.n)) f.push('nombre del cliente');
  p.i.forEach((x,k)=>{ const q=p.i.length>1?' (prenda '+(k+1)+')':'';
    if(!txt(x[0])) f.push('prenda'+q); if(!txt(x[2])) f.push('color'+q);
    if(!txt(x[3])||/confirmar|pendiente/i.test(x[3])) f.push('talla'+q); if(!(n(x[4])>0)) f.push('precio'+q); });
  if(p.env==null||p.env===''||!(n(p.env)>=0)) f.push('envío');
  if(!(n(p.ant)>0)) f.push('con cuánto ordena'); else if(n(p.ant)>sub+n(p.env)) f.push('un "ordena con" que no sea mayor al total');
  return f;
}
function huella(p){ return JSON.stringify([txt(p.n),txt(p.t),p.i.map(x=>[0,1,2,3,4].map(k=>txt(x[k]))),A().num(p.env),A().num(p.ant)]); }
function cerrar(){ $('#ped').hidden=true; A().quitarHash(); pedido=null; }
function revisar(){
  if(!/[#&]suplente=/.test(location.hash||'')) return;
  const p=leer(); if(!p){ A().quitarHash(); A().toast('Ese pedido del suplente no se pudo leer'); return; }
  const ya=txt(p.c)&&A().guardadas().find(f=>txt(f.pedido)===txt(p.c));
  if(ya){ A().quitarHash(); A().abrir(ya.id); A().toast(ya.huella&&ya.huella!==huella(p)?'Ese número ya existe con OTROS datos. No cambié nada: revísala':ya.huella?'Ese pedido ya tenía factura':'Ese número ya lo usa otra factura. No cambié nada'); return; }
  pedido=p;
  const {esc,money,num}=A(), f=falta(p), sub=p.i.reduce((a,x)=>a+num(x[4]),0), tot=sub+num(p.env);
  $('#pedC').innerHTML='<h2 id="pedTit">📦 Pedido del suplente</h2><p>'+esc(p.c)+'</p>'+
    '<div class="ped-cli"><b>'+esc(p.n||'Sin nombre')+'</b><small>'+esc(p.t||'Sin teléfono')+'</small></div>'+
    p.i.map(x=>'<div class="ped-it"><img alt=""'+(foto(x[5])?' src="'+esc(foto(x[5]))+'"':'')+'><div><b>'+esc(x[0])+'</b><small>'+esc([x[1],x[2],x[3]?'Talla '+x[3]:'',x[6]].filter(Boolean).join(' · '))+'</small></div><span>'+money(x[4])+'</span></div>').join('')+
    '<div class="ped-tot"><span>Envío</span><span>'+(p.env==null||p.env===''?'Falta':num(p.env)?money(p.env):'Gratis')+'</span></div><div class="ped-tot big"><span>Total</span><span>'+money(tot)+'</span></div>'+
    (f.length?'<div class="ped-ord"><b style="color:#C4402F">No se puede hacer la factura. Falta:</b> '+esc(f.join(', '))+'.</div>'
      :'<div class="ped-ord">Ordena con <b>'+money(p.ant)+'</b> · resto '+money(tot-num(p.ant))+'</div><button type="button" class="btn" id="supSi">Crear factura</button>')+
    '<button type="button" class="btn ghost" id="supNo">Ahora no</button>';
  $('#ped').hidden=false;
}
function foto(s){ s=txt(s); if(!s) return ''; try{ const u=new URL(s,new URL('../tienda/',location.href)); return u.protocol==='https:'||u.origin===location.origin?u.href:''; }catch(e){ return ''; } }
async function crear(){
  const p=pedido; if(!p||falta(p).length) return; pedido=null;
  const b=$('#supSi'), {num}=A(); if(b){ b.disabled=true; b.textContent='Creando…'; }
  const items=[];
  for(const x of p.i){
    const it={k:A().uid(),nombre:txt(x[0]),desc:[x[1],x[2],x[6]].map(txt).filter(Boolean).join(' · '),talla:txt(x[3]),precio:num(x[4]),foto:null,codigo:/^FW-\d+$/.test(txt(x[7]))?txt(x[7]):''}, u=foto(x[5]);
    if(u) try{ it.foto={data:await A().fotoDe(u),zoom:1,x:.5,y:.5}; }catch(e){}
    items.push(it);
  }
  const sinFoto=items.filter(i=>!i.foto).length;
  // otra pestaña pudo crearla mientras se copiaban las fotos
  const ya=A().guardadas().find(f=>txt(f.pedido)===txt(p.c));
  if(ya){ cerrar(); A().abrir(ya.id); A().toast('Ese pedido ya tenía factura'); return; }
  const ok=await A().crear({id:'fsup_'+encodeURIComponent(txt(p.c)),pedido:txt(p.c),origen:'suplente',huella:huella(p),ordenaCon:num(p.ant),
    fecha:/^\d{4}-\d{2}-\d{2}$/.test(p.f||'')?p.f:A().hoy(),cliente:txt(p.n),clienteNum:'',telefono:txt(p.t),envio:num(p.env),anticipos:[],items});
  cerrar();
  if(!ok){ A().toast('No se pudo guardar la factura'); return; }
  A().verImagen(); A().toast('✓ Factura e imagen listas'+(sinFoto?' (sin foto en '+sinFoto+')':''));
}
document.addEventListener('click',e=>{
  if(e.target.id==='supSi') crear();
  else if(e.target.id==='supNo'||(e.target.id==='ped'&&pedido)) cerrar();
});
window.addEventListener('hashchange',()=>{ if(A()&&A().listo()) revisar(); });
window.FWSuplente={revisar,falta};
})();
