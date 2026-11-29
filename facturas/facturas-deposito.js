/* Botón del dueño "Ya me depositó": anota el anticipo y guarda/actualiza al cliente. Solo facturas del suplente.
   El clic debe ser real (isTrusted): un programa de la página o de la extensión no lo puede tocar con .click(). */
(function(){
const A=()=>window.FWFacturas, $=s=>document.querySelector(s);
let trabajando=false, para='';
const pagado=f=>(f.anticipos||[]).some(a=>A().num(a.monto)>0);
const estado=f=>f&&f.origen==='suplente'?(pagado(f)?'Pagado':'Esperando pago'):'';
// se llama cada vez que cambia la factura abierta
function pintar(f){
  const c=$('#depBox'); if(!c) return;
  const e=estado(f); c.hidden=!e; if(!e){ c.innerHTML=''; c.dataset.s=''; return; }
  const s=f.id+e; if(c.dataset.s===s) return; c.dataset.s=s;
  c.innerHTML='<p class="empty-ant"><b>'+(e==='Pagado'?'✅ Pagado':'⏳ Esperando pago')+'</b></p>'+(e==='Pagado'?'':'<button type="button" class="btn" id="depSi" style="width:100%">Ya me depositó</button>');
}
function cerrar(){ $('#ped').hidden=true; para=''; }
async function abrir(){
  const f=A().actual(); if(!f||f.origen!=='suplente'||pagado(f)) return;
  const {esc,money,num}=A();
  let b; try{ b=await FWClientes.buscar({nombre:f.cliente,tel:f.telefono,pedidoId:f.id}); }catch(e){ A().toast('No pude abrir Clientes'); return; }
  if(A().actual().id!==f.id) return;
  para=f.id;
  const ops=b.seguro?'<div class="ped-ord">Cliente: <b>#'+esc(b.seguro.num)+' '+esc(b.seguro.nombre)+'</b></div>'
    :b.dudas.length?'<div class="ped-ord">¿Es alguno de estos clientes?'+b.dudas.map(c=>'<label style="display:block;margin-top:8px"><input type="radio" name="depCli" style="width:auto" value="'+esc(c.id)+'"> #'+esc(c.num)+' '+esc(c.nombre)+' '+esc(c.telefono||'')+'</label>').join('')+
      '<label style="display:block;margin-top:8px"><input type="radio" name="depCli" style="width:auto" value="nuevo"> Es un cliente nuevo</label></div>'
    :'<div class="ped-ord">Se guardará como <b>cliente nuevo</b>'+(String(f.telefono||'').replace(/\D/g,'').length<10?' (sin teléfono)':'')+'.</div>';
  $('#pedC').innerHTML='<h2 id="pedTit">💵 Ya me depositó</h2><p>'+esc(f.pedido)+' · '+esc(f.cliente)+'</p><label>¿Cuánto te depositó?<input id="depMonto" inputmode="decimal" value="'+esc(f.ordenaCon||'')+'"></label>'+ops+
    '<button type="button" class="btn" id="depOk">Confirmar depósito</button><button type="button" class="btn ghost" id="depNo">Cancelar</button>';
  $('#ped').hidden=false;
}
async function confirmar(){
  const f=A().actual(), {num}=A(); if(trabajando||!f||f.id!==para||pagado(f)) return;
  const monto=num($('#depMonto').value), tot=A().total(f);
  if(!(monto>0)){ A().toast('Escribe cuánto te depositó'); return; }
  if(monto>tot){ A().toast('Es más que el total ('+A().money(tot)+')'); return; }
  const r=$('#pedC').querySelector('[name=depCli]'), el=$('#pedC').querySelector('[name=depCli]:checked');
  if(r&&!el){ A().toast('Escoge quién es el cliente'); return; }
  const guardada=A().guardadas().find(x=>x.id===f.id);
  if(guardada&&pagado(guardada)){ cerrar(); A().abrir(f.id); A().toast('Ese depósito ya estaba anotado'); return; }
  trabajando=true; $('#depOk').disabled=true;
  try{
    const c=await FWClientes.guardar({nombre:f.cliente,tel:f.telefono,pedidoId:f.id,elegido:el?el.value:''});
    if(!c||c.duda){ cerrar(); A().toast('Hay duda con el cliente, vuelve a tocar el botón'); return; }
    const ok=await A().anotar(f.id,{monto,fecha:A().hoy()},c);
    cerrar(); A().toast(ok?'✓ Anticipo anotado · cliente #'+c.num+(c.nuevo?' (nuevo)':''):'No se pudo guardar el anticipo');
  }catch(e){ $('#depOk')&&($('#depOk').disabled=false); A().toast('No se pudo guardar el cliente'); }
  finally{ trabajando=false; }
}
document.addEventListener('click',e=>{
  const id=e.target.id; if(!/^dep(Si|Ok|No)$/.test(id)&&!(id==='ped'&&para)) return;
  if(id==='depNo'||id==='ped'){ cerrar(); return; }
  if(!e.isTrusted) return;
  if(id==='depSi') abrir(); else confirmar();
});
window.FWDeposito={pintar,estado};
})();
