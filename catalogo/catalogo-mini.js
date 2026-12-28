/* FITWEARMX · fotos ligeras para la tienda (28-dic, pedido del dueño).
   De la primera foto de cada color (fotos/<id>-l.jpg) salen dos copias que pesan poco:
   mini/s = cuadrito de color (112 px de ancho) · mini/c = foto de la lista (600 px de ancho).
   Si una falta, la tienda enseña la foto normal; por eso nunca detienen una publicación. */
(function(){
'use strict';
const TIPOS={s:112,c:600}, MAX=160; // máximo por publicación, para no tardar; las que falten van en la siguiente
const DE=/^fotos\/([^\/]+-l\.jpg)$/, MINI=/^mini\/[sc]\/(.+)\.webp$/;
// las que todavía no están en la tienda, de las fotos que sí se publicaron
function faltan(fotos,publicadas,remoto){
  const l=[], vistas=new Set();
  for(const f of fotos){ const m=DE.exec(f.path); if(!m||!publicadas.has(f.path)||vistas.has(f.path)) continue; vistas.add(f.path);
    for(const t in TIPOS){ const path='mini/'+t+'/'+m[1]+'.webp'; if(!remoto.has(path)) l.push({path,blob:f.blob,ancho:TIPOS[t]}); } }
  return l.slice(0,MAX);
}
// las de prendas que ya no están en la tienda
function sobran(rutas,publicadas){ return rutas.filter(p=>{ const m=MINI.exec(p); return m&&!publicadas.has('fotos/'+m[1]); }); }
async function hacer(blob,ancho){
  const u=URL.createObjectURL(blob);
  try{
    const im=await new Promise((s,n)=>{ const i=new Image(); i.onload=()=>s(i); i.onerror=n; i.src=u; });
    const w=Math.min(ancho,im.naturalWidth), h=Math.round(im.naturalHeight*w/im.naturalWidth);
    const c=document.createElement('canvas'); c.width=w; c.height=h;
    const x=c.getContext('2d'); x.imageSmoothingQuality='high'; x.drawImage(im,0,0,w,h);
    const b=await new Promise(r=>c.toBlob(r,'image/webp',.8));
    return b&&b.type==='image/webp'&&b.size?new Uint8Array(await b.arrayBuffer()):null; // algunos iPhone no hacen WebP: se brinca
  } finally { URL.revokeObjectURL(u); }
}
window.FWMini={faltan,sobran,hacer};
})();
