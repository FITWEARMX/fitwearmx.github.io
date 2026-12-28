/* Robot revisor (17-nov-2026, pedido del dueño): antes de "Publicar tienda" revisa que no haya
   la misma prenda dos veces (ej. "Batman Compression Tees 2.0" y "… New Colors"), el mismo color en dos
   publicaciones, precios distintos para la misma prenda o Black Friday en una copia y en otra no.
   Si encuentra algo, NO publica y enseña la lista; el dueño decide "Publicar así" o arreglarlo.
   Publicar solo (catalogo-autopub.js) no publica mientras haya pendientes.
   No cambia datos: solo avisa.
   28-dic (pedido del dueño): el mismo color de la misma prenda ya no sube dos veces. Breathe Divinity saca la prenda en
   dos páginas ("… Leggings" con todos sus colores y "… Leggings [pink]"): `repetidos()` dice cuáles colores sobran y
   armarTienda() (index.html) no los manda. En el Catálogo se quedan; nunca se borra nada. Si el precio es distinto, avisa. */
(function(){
  const H=window.FWAutoPubH; if(!H||H.cfg.demo) return;
  const btn=document.querySelector('#btnPublicar'); if(!btn) return;
  const $=s=>document.querySelector(s);
  const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const money=v=>'$'+Math.round(+v||0).toLocaleString('en-US');

  // mismo modelo: sin "New Colors", "2.0", "Restock", espacios dobles ni plurales (la colección "X - " sí cuenta)
  const modelo=n=>String(n||'').toLowerCase().replace(/\b(new colou?rs?|nuevos? colores|restock|2\.0|v2)\b/g,' ')
    .replace(/[^a-z0-9 ]/g,' ').split(/\s+/).filter(Boolean).map(w=>w.length>3?w.replace(/s$/,''):w).join(' ');
  const publicables=()=>H.productos().filter(p=>p.enTienda!==false&&H.base(p)!=='agotado'&&(p.nombre||'').trim());

  // 21-dic (pedido del dueño): la misma prenda en "Entrega inmediata" (estado disponible = en stock) y sobre pedido
  // va separada a propósito; solo se compara entrega inmediata con entrega inmediata y sobre pedido con sobre pedido.
  const grupo=p=>H.base(p)==='disponible'?'stock':'pedido';
  const junto=t=>String(t||'').toLowerCase().replace(/[^a-z0-9]/g,'');
  const corchete=n=>(/\[([^\]]+)\]\s*$/.exec(String(n||''))||[])[1]||'';
  const sinCorchete=n=>junto(String(n||'').replace(/\[[^\]]*\]\s*$/,'')); // "Doom Tech™ X [pink]" = "DoomTech X"; aquí "2.0" sí cuenta como otra prenda
  const colorDe=(p,c)=>junto(c.nombre)||junto(corchete(p.nombre));
  const vivos=p=>(p.colores||[]).filter(c=>!c.agotado);
  const porGrupo=(ps,llave)=>{ const g=new Map(); for(const p of ps){ const k=llave(p); if(!g.has(k)) g.set(k,[]); g.get(k).push(p); } return [...g.values()].filter(x=>x.length>1); };
  const ordenar=ps=>ps.slice().sort((a,b)=>vivos(b).length-vivos(a).length||!!corchete(a.nombre)-!!corchete(b.nombre)||(a.createdAt||0)-(b.createdAt||0));

  // Colores que sobran ("id|k"): misma marca, línea, estado, prenda y color, al mismo precio y con las mismas tallas (o menos).
  // Entrega inmediata nunca se toca: es tu inventario.
  function repetidos(ps){
    const sobra=new Set();
    for(const g of porGrupo(ps.filter(p=>grupo(p)==='pedido'),p=>[H.marca(p),p.linea||'',p.estado,sinCorchete(p.nombre)].join('|'))){
      const buenos=new Map();
      for(const p of ordenar(g)) for(const c of vivos(p)){
        const n=colorDe(p,c); if(!n) continue;
        const l=buenos.get(n)||[]; buenos.set(n,l);
        const ts=Object.keys(c.tallas||{}), x=l.find(y=>y.p!==p&&H.precio(y.p,y.c)===H.precio(p,c));
        if(!x){ l.push({p,c}); continue; }
        const tx=Object.keys(x.c.tallas||{});
        if(ts.every(t=>tx.includes(t))) sobra.add(p.id+'|'+c.k);           // la buena ya trae todas esas tallas
        else if(tx.every(t=>ts.includes(t))){ sobra.add(x.p.id+'|'+x.c.k); x.p=p; x.c=c; } // esta trae más tallas: se queda esta
        else l.push({p,c});                                                 // cada una tiene tallas que la otra no: se avisa
      }
    }
    return sobra;
  }
  // lo que de verdad va a salir en la tienda (catalogo-autopub.js lo usa para contar)
  const quedan=(ps,sobra)=>ps.filter(p=>vivos(p).some(c=>!sobra.has(p.id+'|'+c.k)));

  function revisar(){
    const todos=publicables(), sobra=repetidos(todos), ps0=quedan(todos,sobra);
    const libres=p=>vivos(p).filter(c=>!sobra.has(p.id+'|'+c.k));
    // hombre y mujer son prendas distintas aunque se llamen igual (28-dic)
    const base=p=>H.marca(p)+'|'+(p.linea||'')+'|'+grupo(p)+'|';
    const grupos=porGrupo(ps0,p=>base(p)+modelo(p.nombre)), ya=new Set(grupos.flat());
    // con [color] en el nombre solo se avisa si se repite un color (precio o tallas distintos)
    for(const g of porGrupo(ps0.filter(p=>!ya.has(p)),p=>base(p)+sinCorchete(p.nombre))){
      const cs=g.flatMap(p=>[...new Set(libres(p).map(c=>colorDe(p,c)))].filter(Boolean)); if(new Set(cs).size<cs.length) grupos.push(g); }
    const out=[];
    for(const ps of grupos){
      const info=ps.map(p=>{ const cs=libres(p);
        const pr=cs.map(c=>H.precio(p,c)).filter(Boolean), bf=cs.some(c=>H.antes(p,c)>0);
        return {p,min:Math.min(...pr),max:Math.max(...pr),bf,cols:cs.map(c=>(c.nombre||'').trim().toLowerCase())}; });
      const vistos={}, rep=new Set(); info.forEach(x=>x.cols.forEach(c=>{ if(c&&vistos[c]&&vistos[c]!==x.p.id) rep.add(c); vistos[c]=x.p.id; }));
      const precios=new Set(info.map(x=>x.min+'-'+x.max)).size>1, bfMix=info.some(x=>x.bf)&&info.some(x=>!x.bf);
      out.push({marca:H.marca(ps[0]),info,rep:[...rep],precios,bfMix});
    }
    return out;
  }

  function lista(r){
    return r.map(x=>'<div style="border:1px solid #e3e3e6;border-radius:10px;padding:10px 12px;margin:0 0 10px">'+
      '<b>'+esc(x.marca)+'</b> · '+x.info.length+' publicaciones de la misma prenda'+
      x.info.map(i=>'<div style="margin-top:6px">• '+esc(i.p.nombre)+(i.p.coleccion?' <small>('+esc(i.p.coleccion)+')</small>':'')+' — '+
        money(i.min)+(i.max!==i.min?'–'+money(i.max):'')+(i.bf?' 🖤 con tachado':' sin tachado')+'</div>').join('')+
      '<div style="margin-top:6px;color:#C4402F">'+[x.precios?'Precios distintos':'',x.bfMix?'Black Friday en una sí y en otra no':'',x.rep.length?'Mismo color en las dos: '+esc(x.rep.slice(0,4).join(', '))+(x.rep.length>4?'…':''):''].filter(Boolean).join(' · ')+'</div>'+
      '<div style="margin-top:4px;color:#76767b;font-size:13px">Sugerencia: deja una sola (junta los colores en la buena) y a la otra quítale "Mostrar en la tienda".</div></div>').join('');
  }

  // ventana con la lista
  const ov=document.createElement('div');
  ov.style.cssText='position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.45);display:none;align-items:center;justify-content:center;padding:16px';
  ov.innerHTML='<div style="background:#fff;border-radius:16px;max-width:560px;width:100%;max-height:85vh;display:flex;flex-direction:column">'+
    '<div style="padding:16px 18px;border-bottom:1px solid #eee"><b style="font-size:17px">🔎 Robot revisor</b><p id="rvTit" style="margin:4px 0 0;color:#76767b"></p></div>'+
    '<div id="rvLista" style="overflow:auto;padding:14px 18px"></div>'+
    '<div style="display:flex;gap:10px;padding:14px 18px;border-top:1px solid #eee">'+
    '<button id="rvCerrar" style="flex:1;padding:12px;border-radius:10px;border:1px solid #ddd;background:#fff;font-weight:700">Lo arreglo primero</button>'+
    '<button id="rvSi" style="flex:1;padding:12px;border-radius:10px;border:0;background:#0b0b0c;color:#fff;font-weight:700">Publicar así</button></div></div>';
  document.body.appendChild(ov);
  let pasar=false;
  const cerrar=()=>{ ov.style.display='none'; };
  $('#rvCerrar').addEventListener('click',cerrar);
  $('#rvSi').addEventListener('click',()=>{ cerrar(); pasar=true; btn.click(); });
  function abrir(r,conPublicar){
    $('#rvTit').textContent=r.length?'Encontré '+r.length+(r.length===1?' prenda repetida':' prendas repetidas')+' en lo que va a tu tienda:':'✅ Todo en orden: sin prendas repetidas ni precios distintos.';
    const n=repetidos(publicables()).size;
    $('#rvLista').innerHTML=(n?'<p style="margin:0 0 12px;color:#1c7a3f">🧹 '+n+(n===1?' color repetido no se va a subir':' colores repetidos no se van a subir')+' (se quedan en tu Catálogo).</p>':'')+(r.length?lista(r):'');
    $('#rvSi').style.display=conPublicar&&r.length?'':'none';
    $('#rvCerrar').textContent=r.length?'Lo arreglo primero':'Listo';
    ov.style.display='flex';
  }

  // antes de publicar (se adelanta al botón)
  btn.addEventListener('click',e=>{
    if(pasar){ pasar=false; return; }
    if(window.FWRevisor.auto) return;
    const r=revisar(); if(!r.length) return;
    e.stopImmediatePropagation(); e.preventDefault(); abrir(r,true);
  },true);

  // botón para revisar cuando quieras (en Ajustes, arriba de Publicar tienda)
  const b2=document.createElement('button'); b2.type='button'; b2.className=btn.className; b2.textContent='🔎 Revisar repetidos y precios';
  b2.style.cssText='margin-bottom:10px;background:#fff;color:#0b0b0c;border:1px solid #ddd';
  b2.addEventListener('click',()=>abrir(revisar(),false));
  btn.parentNode.insertBefore(b2,btn);

  window.FWRevisor={revisar,repetidos,quedan,abrir:()=>abrir(revisar(),false),auto:false};
})();
