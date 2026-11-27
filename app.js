'use strict';
/* Mon placard — V1. Tout est stocké sur le téléphone (IndexedDB). */

// ---------------- Référentiels ----------------
const PALETTE = [
  {id:'noir',name:'Noir',hex:'#1e1e1e',neutral:true},
  {id:'blanc',name:'Blanc',hex:'#f7f5f0',neutral:true},
  {id:'gris',name:'Gris',hex:'#8f8f8f',neutral:true},
  {id:'beige',name:'Beige',hex:'#d9c6a5',neutral:true,fam:'brun'},
  {id:'camel',name:'Camel',hex:'#b07d4f',neutral:true,fam:'brun'},
  {id:'marron',name:'Marron',hex:'#6b4429',hue:25,fam:'brun'},
  {id:'marine',name:'Marine',hex:'#1f2c4d',neutral:true,fam:'bleu'},
  {id:'bleu',name:'Bleu',hex:'#2f5fb5',hue:220,fam:'bleu'},
  {id:'bleuciel',name:'Bleu ciel',hex:'#8cbfe3',hue:205,fam:'bleu'},
  {id:'turquoise',name:'Turquoise',hex:'#2aa3a3',hue:180,fam:'bleu'},
  {id:'vert',name:'Vert',hex:'#2f8a4f',hue:140,fam:'vert'},
  {id:'kaki',name:'Kaki',hex:'#76704a',hue:60,fam:'vert'},
  {id:'jaune',name:'Jaune',hex:'#e8c33a',hue:48},
  {id:'orange',name:'Orange',hex:'#e07a2a',hue:28},
  {id:'rouge',name:'Rouge',hex:'#c42b2b',hue:0,fam:'rouge'},
  {id:'bordeaux',name:'Bordeaux',hex:'#6e1f2e',hue:345,fam:'rouge'},
  {id:'rose',name:'Rose',hex:'#eaa0b4',hue:340,fam:'rouge'},
  {id:'fuchsia',name:'Fuchsia',hex:'#c2257a',hue:325,fam:'rouge'},
  {id:'violet',name:'Violet',hex:'#6c3d99',hue:275,fam:'violet'},
  {id:'mauve',name:'Mauve',hex:'#b79ac9',hue:280,fam:'violet'},
  {id:'dore',name:'Doré',hex:'#c9a43a',neutral:true,noAuto:true},
  {id:'argent',name:'Argenté',hex:'#c4c7cc',neutral:true,noAuto:true},
];
const PAL = Object.fromEntries(PALETTE.map((p,i)=>[p.id,{...p,i}]));

const ROLES = {complet:'Robe / djellaba',haut:'Haut',bas:'Bas',couche:'Pull / gilet',veste:'Veste / manteau',
  foulard:'Foulard',chaussures:'Chaussures',sac:'Sac',accessoire:'Accessoire'};
const ROLE_ORDER = ['complet','haut','bas','couche','veste','foulard','chaussures','sac','accessoire'];

const DEFAULT_CATS = [
  {id:'hauts',name:'Hauts',role:'haut'},
  {id:'pulls',name:'Pulls & gilets',role:'couche'},
  {id:'pantalons',name:'Pantalons',role:'bas'},
  {id:'jupes',name:'Jupes',role:'bas'},
  {id:'robes',name:'Robes',role:'complet'},
  {id:'djellabas',name:'Djellabas & caftans',role:'complet'},
  {id:'vestes',name:'Vestes & manteaux',role:'veste'},
  {id:'foulards',name:'Foulards',role:'foulard'},
  {id:'chaussures',name:'Chaussures',role:'chaussures'},
  {id:'sacs',name:'Sacs',role:'sac'},
  {id:'accessoires',name:'Accessoires',role:'accessoire'},
];
const OCCASIONS = [{id:'travail',name:'Travail'},{id:'sortie',name:'Sortie'},{id:'fete',name:'Fête'},{id:'maison',name:'Maison'},{id:'autre',name:'Autre'}];
const STATUS = {dispo:'Disponible',linge:'Au linge',pretee:'Prêtée'};
const MOTIFS = {uni:'Uni',imprime:'Imprimé'};
const SAISONS = {toutes:'Toutes',ete:'Été',hiver:'Hiver'};

// ---------------- Stockage ----------------
let dbp;
function db(){
  if(!dbp) dbp = new Promise((res,rej)=>{
    const r = indexedDB.open('placard',1);
    r.onupgradeneeded = ()=>{const d=r.result;
      d.createObjectStore('items',{keyPath:'id'});
      d.createObjectStore('outfits',{keyPath:'id'});
      d.createObjectStore('meta',{keyPath:'key'});};
    r.onsuccess = ()=>res(r.result); r.onerror = ()=>rej(r.error);
  });
  return dbp;
}
async function tx(store,mode,fn){
  const d = await db();
  return new Promise((res,rej)=>{
    const t = d.transaction(store,mode); let out;
    const r = fn(t.objectStore(store)); if(r) r.onsuccess=()=>{out=r.result};
    t.oncomplete=()=>res(out); t.onerror=()=>rej(t.error); t.onabort=()=>rej(t.error);
  });
}
const dbAll = s=>tx(s,'readonly',st=>st.getAll());
const dbPut = (s,v)=>tx(s,'readwrite',st=>st.put(v));
const dbDel = (s,k)=>tx(s,'readwrite',st=>st.delete(k));
const dbClear = s=>tx(s,'readwrite',st=>st.clear());

// ---------------- État ----------------
const S = {items:[],outfits:[],categories:[],prefs:{view:'photos'},
  ui:{cat:'all',color:null,avail:false,q:''},
  tenuesUi:{occ:'all',ready:false}};
let D = null;                                   // brouillon de pièce
let C = {chosen:{},showAll:false,editing:null,startCat:'all'}; // composition en cours

// ---------------- Utilitaires ----------------
const $ = s=>document.querySelector(s);
const uid = ()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const esc = s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm = s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
const cat = id=>S.categories.find(c=>c.id===id) || {id, name:'Sans catégorie', role:'accessoire'};
const pal = id=>PAL[id] || PAL.gris;
const item = id=>S.items.find(i=>i.id===id);
const roleOf = it=>cat(it.cat).role;
function hexRgb(h){const n=parseInt(h.slice(1),16);return [n>>16&255,n>>8&255,n&255];}
function textOn(hex){const [r,g,b]=hexRgb(hex);return (0.299*r+0.587*g+0.114*b)>150?'#2b2420':'#fff';}
const cols = it=>(it.colors&&it.colors.length)?it.colors:(it.color?[it.color]:['gris']);
const MAXC = 3;
function bg(it){ const c=cols(it).map(id=>pal(id).hex); if(c.length===1) return c[0];
  const st=100/c.length; return 'linear-gradient(135deg,'+c.map((h,i)=>`${h} ${(i*st).toFixed(1)}% ${((i+1)*st).toFixed(1)}%`).join(',')+')'; }
function colNames(it){ return cols(it).map(id=>pal(id).name).join(', '); }
function dots(it){ return `<span class="dots">${cols(it).map(id=>`<i style="background:${pal(id).hex}"></i>`).join('')}</span>`; }
function migrate(it){ if(!it.colors||!it.colors.length) it.colors=[it.color||'gris']; it.color=it.colors[0]; return it; }
function label(it){ return it.desc ? it.desc : `${cat(it.cat).name} · ${colNames(it).toLowerCase()}`; }
function shortLabel(it){ return it.desc ? it.desc : `${singular(cat(it.cat).name)} ${pal(it.color).name.toLowerCase()}`; }
function singular(n){ return n.split(' ')[0].replace(/s$/,''); }
function thumb(it){ return it.thumb ? `<img src="${it.thumb}" alt="" loading="lazy">` : `<span class="noimg" style="background:${bg(it)}"></span>`; }
function sortItems(a,b){ return pal(cols(a)[0]).i-pal(cols(b)[0]).i || a.createdAt-b.createdAt; }
const today = ()=>new Date().toISOString().slice(0,10);
function relDay(iso){
  const d = Math.round((new Date(today())-new Date(iso))/864e5);
  if(d<=0) return "aujourd'hui"; if(d===1) return 'hier'; if(d<31) return `il y a ${d} jours`;
  return 'le '+new Date(iso).toLocaleDateString('fr-FR',{day:'numeric',month:'short'});
}
let toastT;
function toast(msg){ const t=$('#toast'); t.textContent=msg; t.classList.add('show'); clearTimeout(toastT); toastT=setTimeout(()=>t.classList.remove('show'),2300); }

function sheet(html,onMount){
  const el=$('#sheet');
  el.innerHTML=`<div class="sheet-bg" data-act="closeSheet"></div><div class="sheet-card">${html}</div>`;
  el.hidden=false; onMount && onMount(el);
}
function closeSheet(){ const el=$('#sheet'); el.hidden=true; el.innerHTML=''; }
function confirmSheet(msg,ok='Supprimer',danger=true){
  return new Promise(res=>{
    sheet(`<p class="sheet-msg">${msg}</p><div class="sheet-actions"><button class="btn ghost" id="sk-no">Annuler</button><button class="btn ${danger?'danger':'primary'}" id="sk-ok">${ok}</button></div>`,el=>{
      el.querySelector('#sk-no').onclick=()=>{closeSheet();res(false)};
      el.querySelector('#sk-ok').onclick=()=>{closeSheet();res(true)};
      el.querySelector('.sheet-bg').onclick=()=>{closeSheet();res(false)};
    });
  });
}

// ---------------- Couleurs : détection & assortiment ----------------
function lab([r,g,b]){
  [r,g,b]=[r,g,b].map(v=>{v/=255;return v>0.04045?((v+0.055)/1.055)**2.4:v/12.92});
  let x=(r*0.4124+g*0.3576+b*0.1805)/0.95047, y=r*0.2126+g*0.7152+b*0.0722, z=(r*0.0193+g*0.1192+b*0.9505)/1.08883;
  const f=t=>t>0.008856?Math.cbrt(t):7.787*t+16/116; x=f(x);y=f(y);z=f(z);
  return [116*y-16,500*(x-y),200*(y-z)];
}
const dE=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]);
PALETTE.forEach(p=>{PAL[p.id].lab=lab(hexRgb(p.hex));});

/** Renvoie jusqu'à 3 couleurs probables, la plus probable d'abord. */
function detectColors(img){
  const N=56, c=document.createElement('canvas'); c.width=N; c.height=N;
  const x=c.getContext('2d',{willReadFrequently:true}); x.drawImage(img,0,0,N,N);
  const d=x.getImageData(0,0,N,N).data, border=[], inner=[];
  for(let y=0;y<N;y++) for(let i=0;i<N;i++){
    const k=(y*N+i)*4; if(d[k+3]<128) continue;
    const L=lab([d[k],d[k+1],d[k+2]]);
    if(i<3||y<3||i>=N-3||y>=N-3) border.push(L);
    else if(i>N*.18&&i<N*.82&&y>N*.12&&y<N*.88) inner.push(L);
  }
  const bg=[0,1,2].map(j=>border.reduce((s,l)=>s+l[j],0)/(border.length||1));
  let fg=inner.filter(l=>dE(l,bg)>14); if(fg.length<inner.length*.12) fg=inner;
  const cand=PALETTE.filter(p=>!p.noAuto), count={};
  for(const l of fg){ let best=null,bd=1e9; for(const p of cand){const e=dE(l,PAL[p.id].lab); if(e<bd){bd=e;best=p.id;}} count[best]=(count[best]||0)+1; }
  const tot=fg.length||1;
  return Object.entries(count).sort((a,b)=>b[1]-a[1]).filter(([,n],i)=>i===0||n/tot>.07).slice(0,3).map(([id])=>id);
}

function colorScore(x,y){
  const A=pal(x),B=pal(y); let s,why;
  if(A.id===B.id && !A.neutral){s=1.8;why='Ton sur ton';}
  else if(A.neutral||B.neutral){s=2;why='Couleur neutre';}
  else if(A.fam && A.fam===B.fam){s=1.8;why='Ton sur ton';}
  else{ let h=Math.abs(A.hue-B.hue); h=Math.min(h,360-h);
    if(h<=40){s=1.5;why='Couleurs voisines';}
    else if(h>=150){s=1.5;why='Complémentaires';}
    else if(h>=100){s=1.1;why='Contraste';}
    else {s=.5;why='Peu assorti';} }
  return {s,why};
}
/** Couleur principale = base ; couleurs secondaires = bonus limité ; couleur partagée = rappel de couleur. */
function pairScore(a,b){
  const ca=cols(a), cb=cols(b);
  let r=colorScore(ca[0],cb[0]);
  for(const x of ca) for(const y of cb){
    if(x===ca[0]&&y===cb[0]) continue;
    const t=colorScore(x,y); if(t.why==='Couleur neutre') continue;
    if(Math.min(t.s,1.5)>r.s) r={s:Math.min(t.s,1.5),why:t.why};
  }
  const shared=ca.filter(x=>cb.includes(x)&&!pal(x).neutral);
  if((ca.length>1||cb.length>1)&&shared.length) r={s:2,why:'Rappel de couleur'};
  if(a.motif==='imprime'&&b.motif==='imprime'){r={s:Math.min(r.s,.6),why:'Deux imprimés'};}
  return r;
}
function scoreVs(it,others){
  if(!others.length) return {s:2,why:''};
  let w={s:9,why:''}; for(const o of others){const r=pairScore(it,o); if(r.s<w.s||(r.s===w.s&&r.why==='Rappel de couleur')) w=r;} return w;
}

// ---------------- Images ----------------
/** Lit une photo de manière robuste (grandes photos, orientation). Renvoie un ImageBitmap ou une Image. */
async function loadImage(file){
  if(window.createImageBitmap){
    try{ return await createImageBitmap(file,{resizeWidth:1400,resizeQuality:'high',imageOrientation:'from-image'}); }catch(e){ console.warn('bitmap redim.',e); }
    try{ return await createImageBitmap(file,{imageOrientation:'from-image'}); }catch(e){ console.warn('bitmap',e); }
  }
  const url=URL.createObjectURL(file);
  return new Promise((res,rej)=>{
    const img=new Image();
    img.onload=()=>{res(img);setTimeout(()=>URL.revokeObjectURL(url),2000);};
    img.onerror=()=>{URL.revokeObjectURL(url);rej(new Error('decode'));};
    img.src=url;
  });
}
function resized(img,max,q){
  const w=img.naturalWidth||img.width,h=img.naturalHeight||img.height,s=Math.min(1,max/Math.max(w,h));
  const c=document.createElement('canvas'); c.width=Math.round(w*s); c.height=Math.round(h*s);
  const x=c.getContext('2d'); x.fillStyle='#fff'; x.fillRect(0,0,c.width,c.height); x.drawImage(img,0,0,c.width,c.height);
  return c.toDataURL('image/jpeg',q);
}

// ---------------- Routage ----------------
function route(){ const [name,...r]=(location.hash.slice(2)||'placard').split('/'); return {name,arg:r.join('/')}; }
function onRoute(){
  const {name,arg}=route();
  if(name==='ajouter') D=newDraft();
  if(name==='modifier'){ const it=item(arg); D=it?{...it,colors:[...cols(it)],detected:[],motifTouched:true}:newDraft(); }
  render(); window.scrollTo(0,0);
}
function newDraft(keepCat){
  return {id:null,photo:null,thumb:null,colors:[],motifTouched:false,detected:[],cat:keepCat||(S.ui.cat!=='all'?S.ui.cat:null),desc:'',motif:'uni',saison:'toutes',status:'dispo'};
}
function back(){ if(history.length>1) history.back(); else location.hash='#/placard'; }

function render(){
  const {name,arg}=route(); const v=$('#view');
  const tab={placard:'placard',piece:'placard',tenues:'tenues',ajouter:'ajouter',modifier:'placard',composer:'composer',reglages:'reglages'}[name]||'placard';
  document.querySelectorAll('#nav a').forEach(a=>a.classList.toggle('on',a.dataset.tab===tab));
  if(name==='piece') v.innerHTML=viewPiece(arg);
  else if(name==='ajouter'||name==='modifier') v.innerHTML=viewEdit();
  else if(name==='composer') v.innerHTML=viewComposer();
  else if(name==='tenues') v.innerHTML=viewTenues();
  else if(name==='reglages') { v.innerHTML=viewReglages(); fillStorage(); }
  else { v.innerHTML=viewPlacard(); renderList(); }
}

// ---------------- Écran : Mon placard ----------------
function viewPlacard(){
  const u=S.ui, total=S.items.length;
  if(!total) return `<header class="top"><h1>Mon placard</h1></header>
    <div class="empty"><div class="big">👗</div><h3>Ton placard est encore vide</h3>
    <p>Prends en photo tes vêtements un par un : la couleur est détectée toute seule.</p>
    <a class="btn primary" href="#/ajouter" style="text-decoration:none">Ajouter ma première pièce</a></div>`;
  const counts={}; S.items.forEach(i=>counts[i.cat]=(counts[i.cat]||0)+1);
  const colors=[...new Set(S.items.flatMap(cols))].sort((a,b)=>pal(a).i-pal(b).i);
  return `<header class="top"><h1>Mon placard</h1>
    <div class="seg"><button data-act="setView" data-v="photos" class="${S.prefs.view==='photos'?'on':''}">Photos</button><button data-act="setView" data-v="couleurs" class="${S.prefs.view==='couleurs'?'on':''}">Couleurs</button></div></header>
  <div class="search"><input id="q" type="search" placeholder="Rechercher : soie, mariage, Zara…" value="${esc(u.q)}" autocomplete="off"></div>
  <div class="chips"><button class="chip ${u.cat==='all'?'on':''}" data-act="fCat" data-id="all">Tout<b>${total}</b></button>
    ${S.categories.map(c=>`<button class="chip ${u.cat===c.id?'on':''} ${counts[c.id]?'':'zero'}" data-act="fCat" data-id="${c.id}">${esc(c.name)}<b>${counts[c.id]||0}</b></button>`).join('')}</div>
  <div class="chips">${colors.map(id=>`<button class="cdot ${u.color===id?'on':''}" style="background:${pal(id).hex}" data-act="fColor" data-id="${id}" aria-label="${pal(id).name}" title="${pal(id).name}"></button>`).join('')}</div>
  <label class="toggle"><input type="checkbox" id="avail" ${u.avail?'checked':''}> Disponibles seulement</label>
  <div id="list"></div>`;
}
function filteredItems(){
  const u=S.ui, q=norm(u.q);
  return S.items.filter(i=>(u.cat==='all'||i.cat===u.cat)&&(!u.color||cols(i).includes(u.color))&&(!u.avail||i.status==='dispo')
    &&(!q||norm(`${i.desc} ${colNames(i)} ${cat(i.cat).name} ${MOTIFS[i.motif]}`).includes(q)));
}
function renderList(){
  const el=$('#list'); if(!el) return;
  const list=filteredItems(), byColor=S.prefs.view==='couleurs';
  if(!list.length){ el.innerHTML=`<div class="empty"><p>Aucune pièce ne correspond.</p></div>`; return; }
  let html='';
  for(const c of S.categories){
    const its=list.filter(i=>i.cat===c.id).sort(sortItems); if(!its.length) continue;
    html+=`<h2>${esc(c.name)} <small>${its.length}</small></h2><div class="grid ${byColor?'c':''}">${its.map(byColor?colorTile:photoTile).join('')}</div>`;
  }
  const orphans=list.filter(i=>!S.categories.some(c=>c.id===i.cat));
  if(orphans.length) html+=`<h2>Sans catégorie</h2><div class="grid">${orphans.map(photoTile).join('')}</div>`;
  el.innerHTML=html;
}
function statusBadge(it){ return it.status!=='dispo'?`<span class="badge">${STATUS[it.status]}</span>`:''; }
function photoTile(it){
  return `<button class="tile ${it.status!=='dispo'?'off':''}" data-act="openItem" data-id="${it.id}" aria-label="${esc(label(it))}">${thumb(it)}${dots(it)}${statusBadge(it)}</button>`;
}
function colorTile(it){
  const p=pal(cols(it)[0]), multi=cols(it).length>1;
  return `<button class="ctile ${it.motif==='imprime'&&!multi?'print':''} ${multi?'multi':''} ${it.status!=='dispo'?'off':''}" style="--c:${bg(it)};--t:${multi?'#fff':textOn(p.hex)}" data-act="openItem" data-id="${it.id}"><span class="lbl">${esc(it.desc||colNames(it))}</span>${statusBadge(it)}</button>`;
}

// ---------------- Écran : Ajouter / modifier ----------------
function viewEdit(){
  const d=D, editing=!!d.id;
  return `<header class="top back"><button class="icon-btn" data-act="back" aria-label="Retour">‹</button><h1>${editing?'Modifier la pièce':'Nouvelle pièce'}</h1><span style="width:40px"></span></header>
  ${d.photo?`<div class="photo-prev"><img src="${d.photo}" alt=""><span class="chg"><label>📸 Reprendre<input type="file" accept="image/*" capture="environment" class="photo-in" hidden></label><label>🖼 Galerie<input type="file" accept="image/*" class="photo-in" hidden></label></span></div>`
    :`<div class="photo-pick"><span class="ico">📷</span>Ajoute une photo de la pièce<small class="muted" style="font-weight:400">Pose-la à plat sur un fond uni, bien éclairée</small>
      <div class="pick-btns"><label class="btn primary">📸 Prendre une photo<input type="file" accept="image/*" capture="environment" class="photo-in" hidden></label>
      <label class="btn ghost">🖼 Galerie<input type="file" accept="image/*" class="photo-in" hidden></label></div></div>`}

  <div class="field"><div class="lab">Catégorie <small>obligatoire</small></div>
    <div class="chips wrap">${S.categories.map(c=>`<button class="chip ${d.cat===c.id?'on':''}" data-act="dCat" data-id="${c.id}">${esc(c.name)}</button>`).join('')}</div></div>

  <div class="field"><div class="lab">Couleurs <small>${d.colors.length}/${MAXC} · ${d.photo?'détectée(s) depuis la photo':'obligatoire sans photo'}</small></div>
    ${d.colors.length?`<div class="chosen">${d.colors.map((id,i)=>`<button class="dchip on" data-act="${i?'dMain':'noop'}" data-id="${id}"><i style="background:${pal(id).hex}"></i>${pal(id).name}${i?'':' <em>principale</em>'}</button>`).join('')}</div>
      ${d.colors.length>1?'<p class="help" style="margin:0 0 10px">Touche une couleur secondaire pour en faire la principale.</p>':''}`:`<p class="help" style="margin:0 0 10px">${d.photo?'Aucune couleur reconnue : choisis-la ci-dessous.':'Pas de photo ? Choisis simplement la ou les couleurs de la pièce.'}</p>`}
    ${d.detected.filter(id=>!d.colors.includes(id)).length?`<div class="detected">Aussi sur la photo :${d.detected.filter(id=>!d.colors.includes(id)).map(id=>`<button class="dchip" data-act="dColor" data-id="${id}"><i style="background:${pal(id).hex}"></i>+ ${pal(id).name}</button>`).join('')}</div>`:''}
    <div class="palette">${PALETTE.map(p=>{const k=d.colors.indexOf(p.id);return `<button class="pcol ${k>=0?'on':''}" data-act="dColor" data-id="${p.id}"><i style="background:${p.hex};color:${textOn(p.hex)}">${k>=0?k+1:''}</i>${p.name}</button>`;}).join('')}</div></div>

  <div class="field"><div class="lab">Motif</div><div class="seg full">${Object.entries(MOTIFS).map(([k,v])=>`<button class="${d.motif===k?'on':''}" data-act="dMotif" data-v="${k}">${v}</button>`).join('')}</div></div>
  <div class="field"><div class="lab">Saison</div><div class="seg full">${Object.entries(SAISONS).map(([k,v])=>`<button class="${d.saison===k?'on':''}" data-act="dSaison" data-v="${k}">${v}</button>`).join('')}</div></div>
  <div class="field"><div class="lab">Description <small>facultatif</small></div>
    <textarea id="desc" rows="2" maxlength="140" placeholder="ex. chemise satinée col lavallière, offerte par Sara">${esc(d.desc)}</textarea></div>

  <div class="sticky-cta"><button class="btn primary block" data-act="saveItem" ${d.cat&&d.colors.length?'':'disabled'}>${editing?'Enregistrer les modifications':'Ajouter au placard'}</button></div>`;
}
async function onPhoto(file){
  if(!file) return;
  try{
    const img=await loadImage(file);
    D.photo=resized(img,1000,.82); D.thumb=resized(img,360,.75);
    D.detected=detectColors(img); if(D.detected.length) D.colors=[D.detected[0]];
    render(); toast(D.detected.length?`Couleur détectée : ${pal(D.colors[0]).name}`:'Choisis la couleur');
  }catch(e){
    console.error(e);
    const heic=/hei[cf]/i.test(file.type+' '+file.name);
    toast(heic?"Format HEIC non lu : choisis une photo JPEG, ou désactive « photos haute efficacité » dans l'appareil photo":"Impossible de lire cette photo ("+(e&&e.name||'erreur')+")");
  }
}
async function saveItem(){
  if(!D.cat||!D.colors.length){ toast(D.cat?'Ajoute une photo ou choisis une couleur':'Choisis une catégorie'); return; }
  const isNew=!D.id;
  const it={...D,colors:[...D.colors],color:D.colors[0],desc:(D.desc||'').trim(),id:D.id||uid(),createdAt:D.createdAt||Date.now()};
  delete it.detected; delete it.motifTouched;
  await dbPut('items',it);
  const i=S.items.findIndex(x=>x.id===it.id); if(i>=0) S.items[i]=it; else S.items.push(it);
  if(isNew){ D=newDraft(it.cat); render(); window.scrollTo(0,0); toast(`✓ Ajoutée (${S.items.length} pièces) — ajoute la suivante`); }
  else { toast('✓ Modifications enregistrées'); history.back(); }
}

// ---------------- Écran : fiche pièce ----------------
function viewPiece(id){
  const it=item(id); if(!it) return `<div class="empty"><p>Cette pièce n'existe plus.</p><a href="#/placard">Retour au placard</a></div>`;
  const outs=S.outfits.filter(o=>o.itemIds.includes(id));
  return `<header class="top back"><button class="icon-btn" data-act="back" aria-label="Retour">‹</button><h1>${esc(cat(it.cat).name)}</h1><button class="link" data-act="editItem" data-id="${id}">Modifier</button></header>
  <div class="hero">${it.photo?`<img src="${it.photo}" alt="">`:`<span class="noimg" style="background:${bg(it)}"></span>`}</div>
  <div class="card">
    <div class="meta">${cols(it).map((c,i)=>`<span class="sw" style="background:${pal(c).hex}"></span>${i?pal(c).name:`<b>${pal(c).name}</b>`}`).join('')}<span class="pill">${MOTIFS[it.motif]}</span><span class="pill">${it.saison==='toutes'?'Toutes saisons':SAISONS[it.saison]}</span></div>
    ${it.desc?`<p class="desc">${esc(it.desc)}</p>`:''}
    <h3>Statut</h3>
    <div class="seg full">${Object.entries(STATUS).map(([k,v])=>`<button class="${it.status===k?'on':''}" data-act="setStatus" data-id="${id}" data-v="${k}">${v}</button>`).join('')}</div>
    <button class="btn primary block" style="margin-top:16px" data-act="matchFrom" data-id="${id}">✨ Qu'est-ce qui va avec ?</button>
  </div>
  <div class="card"><h3 style="margin-top:0">Dans mes tenues <small class="muted">${outs.length}</small></h3>
    ${outs.length?outs.map(miniOutfit).join(''):'<p class="muted" style="margin:0">Pas encore utilisée dans une tenue enregistrée.</p>'}</div>
  <button class="btn text-danger block" style="margin-top:14px" data-act="deleteItem" data-id="${id}">Supprimer cette pièce</button>`;
}
function miniOutfit(o){
  const its=o.itemIds.map(item).filter(Boolean);
  return `<button class="mini" data-act="goTenues"><span class="imgs">${its.slice(0,5).map(thumb).join('')}</span><span><b>${esc(o.name||'Tenue')}</b><br><small class="muted">${occName(o.occasion)}</small></span></button>`;
}

// ---------------- Écran : composer ----------------
function visibleRoles(){
  const ch=C.chosen, present=new Set(S.items.map(roleOf));
  return ROLE_ORDER.filter(r=>{
    if(!present.has(r)) return false;
    if(ch.complet && (r==='haut'||r==='bas')) return false;
    if((ch.haut||ch.bas) && r==='complet') return false;
    return true;
  });
}
function cleanChosen(){ for(const r in C.chosen){ const it=item(C.chosen[r]); if(!it||it.status!=='dispo') delete C.chosen[r]; } }
function viewComposer(){
  cleanChosen();
  const chosenIds=Object.values(C.chosen);
  const head=`<header class="top"><h1>${C.editing?'Modifier la tenue':'Composer'}</h1>${chosenIds.length?`<button class="link" data-act="resetCompo">Recommencer</button>`:''}</header>`;
  const avail=S.items.filter(i=>i.status==='dispo');
  if(!avail.length) return head+`<div class="empty"><p>Aucune pièce disponible pour l'instant.</p><a class="btn primary" href="#/ajouter" style="text-decoration:none">Ajouter des pièces</a></div>`;
  if(!chosenIds.length){
    const cats=S.categories.filter(c=>avail.some(i=>i.cat===c.id));
    const list=avail.filter(i=>C.startCat==='all'||i.cat===C.startCat).sort((a,b)=>S.categories.findIndex(c=>c.id===a.cat)-S.categories.findIndex(c=>c.id===b.cat)||sortItems(a,b));
    return head+`<p class="muted" style="margin-top:0">Choisis une pièce de départ, l'appli te propose ce qui va avec parmi tes pièces disponibles.</p>
      <div class="chips"><button class="chip ${C.startCat==='all'?'on':''}" data-act="startCat" data-id="all">Tout</button>${cats.map(c=>`<button class="chip ${C.startCat===c.id?'on':''}" data-act="startCat" data-id="${c.id}">${esc(c.name)}</button>`).join('')}</div>
      <div class="grid" style="margin-top:14px">${list.map(it=>`<button class="tile" data-act="pickStart" data-id="${it.id}">${thumb(it)}${dots(it)}</button>`).join('')}</div>`;
  }
  const roles=visibleRoles();
  const preview=ROLE_ORDER.filter(r=>C.chosen[r]).map(r=>{const it=item(C.chosen[r]);
    return `<div class="pv"><button class="tile" data-act="openItem" data-id="${it.id}">${thumb(it)}</button><button class="x" data-act="unpick" data-role="${r}" aria-label="Retirer">×</button><small>${ROLES[r]}</small></div>`;}).join('');
  const slots=roles.map(r=>{
    const others=Object.entries(C.chosen).filter(([k])=>k!==r).map(([,id])=>item(id));
    let cands=avail.filter(i=>roleOf(i)===r).map(i=>({it:i,...scoreVs(i,others)}));
    if(!C.showAll) cands=cands.filter(c=>c.s>=1||C.chosen[r]===c.it.id);
    cands.sort((a,b)=>(C.chosen[r]===b.it.id)-(C.chosen[r]===a.it.id)||b.s-a.s||sortItems(a.it,b.it));
    const sel=C.chosen[r];
    return `<section class="slot"><h3>${ROLES[r]} ${sel?'<small>✓ choisi</small>':''}</h3>
      ${cands.length?`<div class="hs">${cands.map(c=>`<button class="cand ${sel===c.it.id?'on':''}" data-act="pick" data-role="${r}" data-id="${c.it.id}">
        <span class="tile">${thumb(c.it)}${others.length?`<span class="stars">${c.s>=1.8?'★★':c.s>=1?'★':'·'}</span>`:''}</span>
        <span class="why" title="${esc(c.why)}">${esc(colNames(c.it))}${others.length&&c.why!=='Couleur neutre'?' · '+c.why.toLowerCase():''}</span></button>`).join('')}</div>`
      :`<p class="muted" style="margin:0">Aucune pièce disponible qui s'accorde.</p>`}</section>`;
  }).join('');
  return head+`<div class="preview">${preview}</div>
    <div class="legend">★★ très bien assorti · ★ ça peut marcher</div>
    <label class="toggle"><input type="checkbox" id="showAll" ${C.showAll?'checked':''}> Afficher aussi les pièces moins assorties</label>
    ${slots}
    <div class="sticky-cta"><button class="btn primary block" data-act="saveOutfit" ${chosenIds.length>=2?'':'disabled'}>${C.editing?'Mettre à jour la tenue':'Enregistrer cette tenue'} (${chosenIds.length} pièce${chosenIds.length>1?'s':''})</button></div>`;
}
function startFrom(id){ const it=item(id); if(!it) return; C={chosen:{[roleOf(it)]:id},showAll:false,editing:null,startCat:'all'}; }
function saveOutfitSheet(){
  const ex=C.editing?S.outfits.find(o=>o.id===C.editing):null;
  let occ=ex?ex.occasion:'sortie';
  const draw=()=>`<h3>${ex?'Mettre à jour la tenue':'Enregistrer la tenue'}</h3>
    <input class="input" id="oname" placeholder="Nom (facultatif) : ex. tenue bureau beige" maxlength="60" value="${esc(ex?ex.name:'')}">
    <div class="field" style="margin-top:14px"><div class="lab">Occasion</div><div class="chips wrap" id="occs">${OCCASIONS.map(o=>`<button class="chip ${occ===o.id?'on':''}" data-occ="${o.id}">${o.name}</button>`).join('')}</div></div>
    <div class="sheet-actions"><button class="btn ghost" id="o-no">Annuler</button><button class="btn primary" id="o-ok">Enregistrer</button></div>`;
  sheet(draw(),el=>{
    el.querySelector('#occs').onclick=e=>{const b=e.target.closest('[data-occ]'); if(!b) return; occ=b.dataset.occ; el.querySelectorAll('#occs .chip').forEach(c=>c.classList.toggle('on',c.dataset.occ===occ));};
    el.querySelector('#o-no').onclick=closeSheet;
    el.querySelector('#o-ok').onclick=async()=>{
      const ids=ROLE_ORDER.filter(r=>C.chosen[r]).map(r=>C.chosen[r]);
      const o={...(ex||{id:uid(),createdAt:Date.now(),worn:[]}),name:el.querySelector('#oname').value.trim(),occasion:occ,itemIds:ids};
      await dbPut('outfits',o);
      const i=S.outfits.findIndex(x=>x.id===o.id); if(i>=0) S.outfits[i]=o; else S.outfits.push(o);
      closeSheet(); C={chosen:{},showAll:false,editing:null,startCat:'all'};
      toast(ex?'✓ Tenue mise à jour':'✓ Tenue enregistrée dans « Mes tenues »'); location.hash='#/tenues';
    };
  });
}

// ---------------- Écran : mes tenues ----------------
const occName=id=>(OCCASIONS.find(o=>o.id===id)||{name:''}).name;
function outfitState(o){
  const its=o.itemIds.map(item).filter(Boolean);
  const missing=its.filter(i=>i.status!=='dispo');
  const last=(o.worn||[]).slice().sort().pop();
  return {its,missing,ready:its.length>0&&!missing.length,last};
}
function viewTenues(){
  const u=S.tenuesUi;
  const head=`<header class="top"><h1>Mes tenues</h1></header>`;
  if(!S.outfits.length) return head+`<div class="empty"><div class="big">✨</div><h3>Aucune tenue enregistrée</h3>
    <p>Compose une tenue et enregistre-la : tu la retrouveras ici les jours où tu es pressée.</p>
    <a class="btn primary" href="#/composer" style="text-decoration:none">Composer une tenue</a></div>`;
  const all=S.outfits.map(o=>({o,...outfitState(o)}));
  const cnt={}; all.forEach(x=>cnt[x.o.occasion]=(cnt[x.o.occasion]||0)+1);
  let list=all.filter(x=>(u.occ==='all'||x.o.occasion===u.occ)&&(!u.ready||x.ready));
  list.sort((a,b)=>(b.ready-a.ready)||((a.last||'')<(b.last||'')?-1:(a.last||'')>(b.last||'')?1:0)||b.o.createdAt-a.o.createdAt);
  const nReady=all.filter(x=>x.ready).length;
  return head+`<p class="muted" style="margin-top:0">${nReady} tenue${nReady>1?'s':''} prête${nReady>1?'s':''} à porter sur ${all.length}. Les moins portées récemment sont en haut.</p>
    <div class="chips"><button class="chip ${u.occ==='all'?'on':''}" data-act="fOcc" data-id="all">Toutes<b>${all.length}</b></button>
    ${OCCASIONS.filter(o=>cnt[o.id]).map(o=>`<button class="chip ${u.occ===o.id?'on':''}" data-act="fOcc" data-id="${o.id}">${o.name}<b>${cnt[o.id]}</b></button>`).join('')}</div>
    <label class="toggle"><input type="checkbox" id="readyOnly" ${u.ready?'checked':''}> Prêtes à porter seulement</label>
    ${list.length?list.map(outfitCard).join(''):'<div class="empty"><p>Aucune tenue ne correspond.</p></div>'}`;
}
function outfitCard({o,its,missing,ready,last}){
  const n=Math.min(Math.max(its.length,1),5);
  return `<article class="ocard ${ready?'':'off'}">
    <div class="collage" style="grid-template-columns:repeat(${n},1fr)">${its.map(i=>`<button data-act="openItem" data-id="${i.id}">${thumb(i)}</button>`).join('')}</div>
    <div class="obody">
      <div class="otitle">${esc(o.name||'Tenue')} ${o.occasion?`<span class="tag">${occName(o.occasion)}</span>`:''}</div>
      <div class="ostatus ${ready?'ok':'ko'}">${ready?'✓ Prête à porter':'Indisponible : '+missing.map(i=>esc(shortLabel(i))+' ('+STATUS[i.status].toLowerCase()+')').join(', ')}</div>
      <div class="muted">${last?'Portée '+relDay(last):'Jamais portée'}</div>
      <div class="oactions">${ready?`<button class="btn primary small" data-act="wear" data-id="${o.id}">Je la porte aujourd'hui</button>`:''}
        <button class="btn ghost small" data-act="editOutfit" data-id="${o.id}">Modifier</button>
        <button class="btn ghost small" data-act="delOutfit" data-id="${o.id}" aria-label="Supprimer">🗑</button></div>
    </div></article>`;
}

// ---------------- Écran : réglages ----------------
function viewReglages(){
  const counts={}; S.items.forEach(i=>counts[i.cat]=(counts[i.cat]||0)+1);
  return `<header class="top"><h1>Réglages</h1></header>
  <div class="card"><h3 style="margin-top:0">Catégories</h3>
    ${S.categories.map((c,i)=>`<div class="row"><div class="grow"><b>${esc(c.name)}</b><small>${ROLES[c.role]} · ${counts[c.id]||0} pièce${(counts[c.id]||0)>1?'s':''}</small></div>
      <button class="btn ghost small" data-act="catUp" data-i="${i}" ${i?'':'disabled'} aria-label="Monter">↑</button>
      <button class="btn ghost small" data-act="catRename" data-id="${c.id}" aria-label="Renommer">✎</button>
      <button class="btn ghost small" data-act="catDel" data-id="${c.id}" aria-label="Supprimer">🗑</button></div>`).join('')}
    <button class="btn block" style="margin-top:12px" data-act="catAdd">+ Ajouter une catégorie</button></div>
  <div class="card"><h3 style="margin-top:0">Sauvegarde</h3>
    <p class="help">Tes données restent uniquement sur ce téléphone. Exporte une sauvegarde de temps en temps (dans Fichiers ou iCloud), surtout avant de changer de téléphone.</p>
    <div class="stack" style="margin-top:12px"><button class="btn primary block" data-act="export">Exporter mon placard</button>
    <label class="btn ghost block" style="text-align:center">Importer une sauvegarde<input type="file" accept=".json,application/json" id="importFile" hidden></label></div>
    <p class="help" id="storageInfo">${S.items.length} pièces · ${S.outfits.length} tenues</p></div>
  <div class="card"><h3 style="margin-top:0">Installer l'appli sur le téléphone</h3>
    <div class="help"><b>iPhone</b> (Safari) :<ol><li>Touche le bouton Partager</li><li>« Sur l'écran d'accueil »</li></ol>
    <b>Android</b> (Chrome) : menu ⋮ puis « Installer l'application ».</div></div>
  <p class="muted" style="text-align:center;margin-top:18px">Mon placard · version 1.2</p>`;
}
async function fillStorage(){
  try{ const e=await navigator.storage.estimate(); const el=$('#storageInfo'); if(el&&e.usage!=null) el.textContent+=` · ${(e.usage/1048576).toFixed(1)} Mo utilisés`; }catch(e){}
}
async function saveCats(){ await dbPut('meta',{key:'categories',value:S.categories}); }
function catSheet(c){
  let role=c?c.role:'haut';
  sheet(`<h3>${c?'Renommer la catégorie':'Nouvelle catégorie'}</h3>
    <input class="input" id="cname" maxlength="30" placeholder="ex. Kimonos" value="${esc(c?c.name:'')}">
    <div class="field"><div class="lab">Type de pièce <small>sert aux assortiments</small></div>
    <div class="chips wrap" id="croles">${ROLE_ORDER.map(r=>`<button class="chip ${role===r?'on':''}" data-r="${r}">${ROLES[r]}</button>`).join('')}</div></div>
    <div class="sheet-actions"><button class="btn ghost" id="c-no">Annuler</button><button class="btn primary" id="c-ok">Enregistrer</button></div>`,el=>{
    el.querySelector('#croles').onclick=e=>{const b=e.target.closest('[data-r]'); if(!b) return; role=b.dataset.r; el.querySelectorAll('#croles .chip').forEach(x=>x.classList.toggle('on',x.dataset.r===role));};
    el.querySelector('#c-no').onclick=closeSheet;
    el.querySelector('#c-ok').onclick=async()=>{
      const name=el.querySelector('#cname').value.trim(); if(!name){toast('Donne un nom à la catégorie');return;}
      if(c){c.name=name;c.role=role;} else S.categories.push({id:'c'+uid(),name,role});
      await saveCats(); closeSheet(); render();
    };
    setTimeout(()=>el.querySelector('#cname').focus(),50);
  });
}
async function exportData(){
  const data={app:'mon-placard',version:1,exportedAt:new Date().toISOString(),categories:S.categories,items:S.items,outfits:S.outfits};
  const name=`placard-${today()}.json`;
  const file=new File([JSON.stringify(data)],name,{type:'application/json'});
  if(navigator.canShare&&navigator.canShare({files:[file]})){
    try{ await navigator.share({files:[file],title:'Sauvegarde Mon placard'}); return; }catch(e){ if(e.name==='AbortError') return; }
  }
  const a=document.createElement('a'); a.href=URL.createObjectURL(file); a.download=name; document.body.appendChild(a); a.click();
  setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove();},1000); toast('Sauvegarde téléchargée');
}
async function importData(file){
  if(!file) return;
  let data; try{ data=JSON.parse(await file.text()); }catch(e){ toast("Ce fichier n'est pas une sauvegarde valide"); return; }
  if(data.app!=='mon-placard'||!Array.isArray(data.items)){ toast("Ce fichier n'est pas une sauvegarde Mon placard"); return; }
  if(!await confirmSheet(`Remplacer le placard actuel par cette sauvegarde (${data.items.length} pièces, ${(data.outfits||[]).length} tenues) ?`,'Remplacer')) return;
  await dbClear('items'); await dbClear('outfits');
  for(const it of data.items) await dbPut('items',migrate(it));
  for(const o of data.outfits||[]) await dbPut('outfits',o);
  data.items.forEach(migrate); S.items=data.items; S.outfits=data.outfits||[];
  if(Array.isArray(data.categories)&&data.categories.length){ S.categories=data.categories; await saveCats(); }
  toast('✓ Sauvegarde importée'); render();
}

// ---------------- Actions ----------------
const A = {
  back, closeSheet,
  setView:async el=>{ S.prefs.view=el.dataset.v; await dbPut('meta',{key:'prefs',value:S.prefs}); render(); },
  fCat:el=>{ S.ui.cat=S.ui.cat===el.dataset.id&&el.dataset.id!=='all'?'all':el.dataset.id; render(); },
  fColor:el=>{ S.ui.color=S.ui.color===el.dataset.id?null:el.dataset.id; render(); },
  openItem:el=>{ location.hash='#/piece/'+el.dataset.id; },
  editItem:el=>{ location.hash='#/modifier/'+el.dataset.id; },
  dCat:el=>{ D.cat=el.dataset.id; render(); },
  dColor:el=>{ const id=el.dataset.id, k=D.colors.indexOf(id);
    if(k>=0) D.colors.splice(k,1);
    else { if(D.colors.length>=MAXC){ toast(`${MAXC} couleurs maximum : retire-en une d'abord`); return; } D.colors.push(id); }
    if(!D.motifTouched) D.motif=D.colors.length>1?'imprime':'uni';
    render(); },
  dMain:el=>{ const id=el.dataset.id; D.colors=[id,...D.colors.filter(x=>x!==id)]; render(); },
  noop:()=>{},
  dMotif:el=>{ D.motif=el.dataset.v; D.motifTouched=true; render(); },
  dSaison:el=>{ D.saison=el.dataset.v; render(); },
  saveItem,
  setStatus:async el=>{ const it=item(el.dataset.id); it.status=el.dataset.v; await dbPut('items',it); render(); toast(STATUS[it.status]); },
  matchFrom:el=>{ startFrom(el.dataset.id); location.hash='#/composer'; },
  deleteItem:async el=>{
    const id=el.dataset.id, n=S.outfits.filter(o=>o.itemIds.includes(id)).length;
    if(!await confirmSheet(`Supprimer cette pièce ?${n?` Elle sera retirée de ${n} tenue${n>1?'s':''}.`:''}`)) return;
    await dbDel('items',id); S.items=S.items.filter(i=>i.id!==id);
    for(const o of S.outfits.filter(o=>o.itemIds.includes(id))){ o.itemIds=o.itemIds.filter(x=>x!==id);
      if(o.itemIds.length) await dbPut('outfits',o); else { await dbDel('outfits',o.id); S.outfits=S.outfits.filter(x=>x!==o); } }
    toast('Pièce supprimée'); location.hash='#/placard';
  },
  goTenues:()=>{ location.hash='#/tenues'; },
  startCat:el=>{ C.startCat=el.dataset.id; render(); },
  pickStart:el=>{ startFrom(el.dataset.id); render(); window.scrollTo(0,0); },
  pick:el=>{ const r=el.dataset.role,id=el.dataset.id; if(C.chosen[r]===id) delete C.chosen[r]; else C.chosen[r]=id; render(); },
  unpick:el=>{ delete C.chosen[el.dataset.role]; render(); },
  resetCompo:()=>{ C={chosen:{},showAll:false,editing:null,startCat:'all'}; render(); },
  saveOutfit:saveOutfitSheet,
  fOcc:el=>{ S.tenuesUi.occ=el.dataset.id; render(); },
  wear:async el=>{ const o=S.outfits.find(x=>x.id===el.dataset.id); o.worn=o.worn||[]; if(!o.worn.includes(today())) o.worn.push(today()); await dbPut('outfits',o); render(); toast('Bonne journée ! Tenue notée pour aujourd\'hui'); },
  editOutfit:el=>{ const o=S.outfits.find(x=>x.id===el.dataset.id); const ch={}; o.itemIds.map(item).filter(Boolean).forEach(i=>ch[roleOf(i)]=i.id);
    C={chosen:ch,showAll:false,editing:o.id,startCat:'all'}; location.hash='#/composer'; },
  delOutfit:async el=>{ if(!await confirmSheet('Supprimer cette tenue ? Les pièces restent dans le placard.')) return;
    await dbDel('outfits',el.dataset.id); S.outfits=S.outfits.filter(o=>o.id!==el.dataset.id); render(); },
  catAdd:()=>catSheet(null),
  catRename:el=>catSheet(S.categories.find(c=>c.id===el.dataset.id)),
  catUp:async el=>{ const i=+el.dataset.i; if(i<1) return; [S.categories[i-1],S.categories[i]]=[S.categories[i],S.categories[i-1]]; await saveCats(); render(); },
  catDel:async el=>{ const c=S.categories.find(x=>x.id===el.dataset.id), n=S.items.filter(i=>i.cat===c.id).length;
    if(n){ toast(`Impossible : ${n} pièce${n>1?'s sont':' est'} dans « ${c.name} »`); return; }
    if(!await confirmSheet(`Supprimer la catégorie « ${esc(c.name)} » ?`)) return;
    S.categories=S.categories.filter(x=>x!==c); await saveCats(); render(); },
  export:exportData,
};
document.addEventListener('click',e=>{
  const el=e.target.closest('[data-act]'); if(!el||el.disabled) return;
  const f=A[el.dataset.act]; if(f){ e.preventDefault(); f(el); }
});
document.addEventListener('input',e=>{
  const t=e.target;
  if(t.id==='q'){ S.ui.q=t.value; renderList(); }
  else if(t.id==='desc'){ D.desc=t.value; }
});
document.addEventListener('change',e=>{
  const t=e.target;
  if(t.id==='avail'){ S.ui.avail=t.checked; renderList(); }
  else if(t.classList.contains('photo-in')){ onPhoto(t.files[0]); t.value=''; }
  else if(t.id==='showAll'){ C.showAll=t.checked; render(); }
  else if(t.id==='readyOnly'){ S.tenuesUi.ready=t.checked; render(); }
  else if(t.id==='importFile'){ importData(t.files[0]); t.value=''; }
});
window.addEventListener('hashchange',onRoute);

// ---------------- Démarrage ----------------
async function init(){
  const meta=Object.fromEntries((await dbAll('meta')).map(m=>[m.key,m.value]));
  S.categories=meta.categories||DEFAULT_CATS.map(c=>({...c}));
  if(!meta.categories) await saveCats();
  S.prefs=Object.assign({view:'photos'},meta.prefs||{});
  S.items=(await dbAll('items')).map(migrate); S.outfits=await dbAll('outfits');
  if(navigator.storage&&navigator.storage.persist) navigator.storage.persist().catch(()=>{});
  onRoute();
  if('serviceWorker' in navigator && location.protocol==='https:') navigator.serviceWorker.register('sw.js').catch(()=>{});
}
window.Placard={S,dbPut,detectColors,resized,render:()=>render(),reload:async()=>{S.items=(await dbAll('items')).map(migrate);S.outfits=await dbAll('outfits');render();}};
init();
