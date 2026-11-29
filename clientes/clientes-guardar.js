/* Busca y guarda clientes (IndexedDB clientes_db) sin repetirlos. Lo usa Facturas al tocar "Ya me depositó". */
(function(){
const dig=v=>{const d=String(v||'').replace(/\D/g,'').slice(-10);return d.length===10?d:'';};
const norm=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
function abrir(){return new Promise((res,rej)=>{const r=indexedDB.open('clientes_db',1);
  r.onupgradeneeded=()=>{const x=r.result;
    if(!x.objectStoreNames.contains('clientes')) x.createObjectStore('clientes',{keyPath:'id'});
    if(!x.objectStoreNames.contains('fotos')){const f=x.createObjectStore('fotos',{keyPath:'id'});f.createIndex('clienteId','clienteId');}};
  r.onsuccess=()=>res(r.result); r.onerror=()=>rej(r.error);});}
// Regresa {seguro:cliente|null, dudas:[clientes]}. Seguro = mismo pedido ya guardado o un solo cliente con ese teléfono.
function buscarEn(todos,{nombre,tel,pedidoId}){
  const mio=pedidoId&&todos.find(c=>c.pedidoId===pedidoId); if(mio) return {seguro:mio,dudas:[]};
  const t=dig(tel), n=norm(nombre);
  const porTel=t?todos.filter(c=>dig(c.telefono)===t):[];
  if(porTel.length===1) return {seguro:porTel[0],dudas:[]};
  if(porTel.length) return {seguro:null,dudas:porTel};
  // mismo nombre (o uno contiene al otro) pero sin teléfono que lo confirme: lo decide el dueño
  const pal=n.split(' ').filter(Boolean);
  const dudas=pal.length?todos.filter(c=>{ const a=norm(c.nombre).split(' ').filter(Boolean); if(!a.length) return false;
    return a[0]===pal[0]&&(a.every(w=>pal.includes(w))||pal.every(w=>a.includes(w))); }):[];
  return {seguro:null,dudas};
}
async function buscar(q){
  const d=await abrir();
  try{ return buscarEn(await new Promise((res,rej)=>{const r=d.transaction('clientes').objectStore('clientes').getAll();r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);}),q); }
  finally{ d.close(); }
}
// elegido: id de un cliente, 'nuevo', o '' (automático). Todo en una sola transacción para no repetir números.
async function guardar({nombre,tel,pedidoId,elegido}){
  const d=await abrir();
  try{ return await new Promise((res,rej)=>{
    const tx=d.transaction('clientes','readwrite'), st=tx.objectStore('clientes'); let out=null;
    const r=st.getAll();
    r.onsuccess=()=>{
      const todos=r.result, b=buscarEn(todos,{nombre,tel,pedidoId});
      let c=elegido&&elegido!=='nuevo'?todos.find(x=>x.id===elegido):b.seguro;
      if(elegido&&elegido!=='nuevo'&&!c){ tx.abort(); return; }
      if(!c&&!elegido&&b.dudas.length){ out={duda:b.dudas}; return; }
      if(c){ if(!dig(c.telefono)&&dig(tel)){ c.telefono=String(tel).trim(); c.updatedAt=Date.now(); st.put(c); } out={num:c.num,nombre:(c.nombre||'').trim()||nombre,nuevo:false}; return; }
      let max=0; todos.forEach(x=>{const n=String(x.num||'').replace(/^#/,''); if(/^\d+$/.test(n)) max=Math.max(max,+n);});
      const a=Date.now();
      c={id:'c'+a.toString(36)+Math.random().toString(36).slice(2,7),num:String(max+1).padStart(4,'0'),nombre:String(nombre||'').trim(),telefono:String(tel||'').trim(),correo:'',instagram:'',cumple:'',direccion:'',notas:'Llegó por el suplente',
        linea:'',tallaArriba:'',tallaAbajo:'',tallaTenis:'',marcas:[],etiquetas:[],portada:null,pedidoId:pedidoId||'',createdAt:a,updatedAt:a};
      st.put(c); out={num:c.num,nombre:c.nombre,nuevo:true};
    };
    tx.oncomplete=()=>res(out); tx.onerror=tx.onabort=()=>rej(tx.error||new Error('cliente'));
  }); } finally{ d.close(); }
}
window.FWClientes={buscar,guardar};
})();
