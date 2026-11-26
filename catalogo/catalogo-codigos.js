/* Código fijo de cada prenda Y de cada color: "FW-" + número (FW-0001, FW-0123…). 26-nov.
   Es la ÚNICA fuente del código: va en productos.json y tienda/datos.json; el anuncio de Facebook (chat 7)
   y el robot suplente (chat 10) lo copian tal cual. Prendas y colores comparten la misma numeración, así que
   un número nunca se repite: FW-0644 puede ser una prenda y FW-0645 uno de sus colores.
   Nunca cambia aunque se edite la prenda, y un número nunca se reusa aunque se borre la prenda o el color.
   Se guarda en la prenda/color (campo codigo) y además en una libreta en este navegador
   (prenda: id → número; color: id|k → número), para que si algo guarda una copia vieja sin código
   se le regrese el MISMO número. */
(function(){
const LIB='fw_codigos_v1', SIG='fw_codigo_sig';
const fmt=n=>'FW-'+String(n).padStart(4,'0');
const numDe=c=>{ const m=/^FW-(\d+)$/.exec(String(c||'')); return m?+m[1]:0; };
const llaveColor=(p,c)=>p.id+'|'+c.k;
function leer(){ try{ return JSON.parse(localStorage.getItem(LIB)||'{}')||{}; }catch(e){ return {}; } }
function guardar(lib,sig){ try{ localStorage.setItem(LIB,JSON.stringify(lib)); localStorage.setItem(SIG,String(sig)); }catch(e){} }
// productos: lista (se cambia en su lugar). todos: todas las prendas conocidas (para no repetir números).
// Regresa las prendas a las que se les puso o corrigió algún código (hay que guardarlas).
function asignar(productos,todos){
  const lib=leer(); let sig=+(localStorage.getItem(SIG)||0)||0;
  const usados=new Map(); // número → llave
  Object.entries(lib).forEach(([k,n])=>{ usados.set(+n,k); sig=Math.max(sig,+n); });
  const conocer=(llave,cod)=>{ const n=numDe(cod); if(!n) return; if(!lib[llave]&&!usados.has(n)){ lib[llave]=n; usados.set(n,llave); } sig=Math.max(sig,n); };
  for(const p of (todos||productos||[])){ if(!p||!p.id) continue; conocer(p.id,p.codigo); (p.colores||[]).forEach(c=>{ if(c&&c.k) conocer(llaveColor(p,c),c.codigo); }); }
  const dar=(llave,propio)=>{ let n=+lib[llave]||0;
    if(!n){ const m=numDe(propio); if(m&&usados.get(m)===llave) n=m; }
    if(!n){ n=++sig; lib[llave]=n; usados.set(n,llave); }
    return fmt(n); };
  const cambiados=[];
  const lista=(productos||[]).filter(p=>p&&p.id).sort((a,b)=>(a.createdAt||0)-(b.createdAt||0)||String(a.id).localeCompare(b.id));
  for(const p of lista){
    let cambio=false;
    const c0=dar(p.id,p.codigo); if(p.codigo!==c0){ p.codigo=c0; cambio=true; }
    for(const c of (p.colores||[])){ if(!c||!c.k) continue; const cc=dar(llaveColor(p,c),c.codigo); if(c.codigo!==cc){ c.codigo=cc; cambio=true; } }
    if(cambio) cambiados.push(p);
  }
  guardar(lib,sig);
  return cambiados;
}
window.FWCodigos={asignar,fmt,numDe};
})();
