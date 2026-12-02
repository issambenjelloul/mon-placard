'use strict';
/* Mon placard — V1. Tout est stocké sur le téléphone (IndexedDB). */

// ---------------- Référentiels ----------------
// Familles de couleurs (lignes du tableau, filtre du placard)
const GROUPS = [
  {id:'neutre',name:'Neutres',hex:'#8f8f8f'},{id:'brun',name:'Beiges & marrons',hex:'#b07d4f'},
  {id:'rouge',name:'Rouges',hex:'#c42b2b'},{id:'rose',name:'Roses',hex:'#eaa0b4'},
  {id:'orange',name:'Oranges',hex:'#e07a2a'},{id:'jaune',name:'Jaunes',hex:'#e8c33a'},
  {id:'vert',name:'Verts',hex:'#2f8a4f'},{id:'bleu',name:'Bleus',hex:'#2f5fb5'},
  {id:'violet',name:'Violets',hex:'#6c3d99'},{id:'metal',name:'Métallisés',hex:'#c9a43a'},
];
// [id, nom, hex, famille, teinte (null = neutre), dans la palette courte]
const PALETTE = [
  ['noir','Noir','#1e1e1e','neutre',null,1],['anthracite','Anthracite','#3b3b3d','neutre',null],['gris','Gris','#8f8f8f','neutre',null,1],
  ['grisclair','Gris clair','#c9c9c9','neutre',null],['blanc','Blanc','#f7f5f0','neutre',null,1],['ivoire','Ivoire','#f8f4e6','neutre',null],
  ['ecru','Écru','#efe8d8','neutre',null],['creme','Crème','#f3ead2','neutre',null],
  ['beige','Beige','#d9c6a5','brun',null,1],['nude','Nude','#e3bfa6','brun',null],['taupe','Taupe','#8b7d70','brun',null],
  ['camel','Camel','#b07d4f','brun',null,1],['caramel','Caramel','#c08040','brun',30],['cognac','Cognac','#9a5a2b','brun',25],
  ['marron','Marron','#6b4429','brun',25,1],['chocolat','Chocolat','#4a2c1d','brun',22],
  ['rouge','Rouge','#c42b2b','rouge',0,1],['cerise','Cerise','#b5122f','rouge',350],['framboise','Framboise','#c72c5b','rouge',340],
  ['bordeaux','Bordeaux','#6e1f2e','rouge',345,1],
  ['rosepoudre','Rose poudré','#efc7c9','rose',350],['rose','Rose','#eaa0b4','rose',340,1],['vieuxrose','Vieux rose','#c48a92','rose',350],
  ['saumon','Saumon','#f4a08a','rose',10],['fuchsia','Fuchsia','#c2257a','rose',325,1],
  ['peche','Pêche','#f6c3a2','orange',25],['abricot','Abricot','#f2a65a','orange',32],['orange','Orange','#e07a2a','orange',28,1],
  ['corail','Corail','#f2725e','orange',8],['terracotta','Terracotta','#b9563b','orange',14],['rouille','Rouille','#a4471e','orange',18],
  ['vanille','Vanille','#f3e5ab','jaune',50],['citron','Citron','#f1e05a','jaune',55],['jaune','Jaune','#e8c33a','jaune',48,1],
  ['moutarde','Moutarde','#c9a227','jaune',45],
  ['anis','Anis','#c5d84a','vert',75],['menthe','Menthe','#a8dcc0','vert',150],['sauge','Sauge','#9cae8e','vert',100],
  ['vert','Vert','#2f8a4f','vert',140,1],['emeraude','Émeraude','#12805c','vert',155],['vertbouteille','Vert bouteille','#0f5132','vert',150],
  ['sapin','Vert sapin','#1e4d3a','vert',150],['kaki','Kaki','#76704a','vert',60,1],['olive','Olive','#6b6b2a','vert',62],
  ['bleuglacier','Bleu glacier','#c9dff0','bleu',205],['bleuciel','Bleu ciel','#8cbfe3','bleu',205,1],['turquoise','Turquoise','#2aa3a3','bleu',180,1],
  ['canard','Bleu canard','#00707a','bleu',185],['petrole','Bleu pétrole','#1d5c6a','bleu',190],['bleujean','Bleu jean','#5b7fa6','bleu',212],
  ['bleu','Bleu','#2f5fb5','bleu',220,1],['bleuroi','Bleu roi','#2348a8','bleu',225],['marine','Marine','#1f2c4d','bleu',null,1],
  ['bleunuit','Bleu nuit','#16203a','bleu',null],
  ['lavande','Lavande','#c3b5e0','violet',260],['mauve','Mauve','#b79ac9','violet',280,1],['lilas','Lilas','#c8a2c8','violet',300],
  ['violet','Violet','#6c3d99','violet',275,1],['prune','Prune','#5e2750','violet',315],['aubergine','Aubergine','#3f1f3a','violet',320],
  ['dore','Doré','#c9a43a','metal',null,1],['argent','Argenté','#c4c7cc','metal',null,1],['rosegold','Or rose','#d4a39a','metal',null],
  ['cuivre','Cuivré','#b06a3b','metal',null],['bronze','Bronze','#8c6a3a','metal',null],
].map(([id,name,hex,grp,hue,core])=>({id,name,hex,grp,hue,core:!!core,neutral:hue===null,
  fam:grp==='rose'?'rouge':grp, noAuto:grp==='metal'}));
const PAL = Object.fromEntries(PALETTE.map((p,i)=>[p.id,{...p,i}]));
const GRP = Object.fromEntries(GROUPS.map(g=>[g.id,g]));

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
  tenuesUi:{occ:'all',ready:false}, wishes:[]};
let D = null;
let W = null;                                   // brouillon d'article à acheter                                   // brouillon de pièce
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
const MAXC = 3, MAXC_FOULARD = 6;
const maxFor = catId=>catId&&cat(catId).role==='foulard'?MAXC_FOULARD:MAXC;
const hexOf = (it,id)=>(it&&it.hex&&it.hex[id])||pal(id).hex;
function bg(it){ const c=cols(it).map(id=>hexOf(it,id)); if(c.length===1) return c[0];
  const st=100/c.length; return 'linear-gradient(135deg,'+c.map((h,i)=>`${h} ${(i*st).toFixed(1)}% ${((i+1)*st).toFixed(1)}%`).join(',')+')'; }
function colNames(it){ return cols(it).map(id=>pal(id).name).join(', '); }
function dots(it){ return `<span class="dots">${cols(it).slice(0,4).map(id=>`<i style="background:${hexOf(it,id)}"></i>`).join('')}</span>`; }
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
const daysSince=iso=>Math.round((new Date(today())-new Date(iso))/864e5);
/** Dates où la pièce a été portée (seule ou dans une tenue). */
function wornDates(it){ const st=new Set(it.worn||[]); S.outfits.forEach(o=>{ if(o.itemIds.includes(it.id)) (o.worn||[]).forEach(d=>st.add(d)); }); return [...st].sort(); }
function lastWorn(it){ const w=wornDates(it); return w[w.length-1]||null; }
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
  let fg=inner;
  if(border.length>N*2){ // fond opaque : on l'écarte ; fond transparent : déjà ignoré
    const bgc=[0,1,2].map(j=>border.reduce((s,l)=>s+l[j],0)/border.length);
    const f=inner.filter(l=>dE(l,bgc)>14); if(f.length>=inner.length*.12) fg=f;
  }
  const cand=PALETTE.filter(p=>!p.noAuto), count={};
  for(const l of fg){ let best=null,bd=1e9; for(const p of cand){const e=dE(l,PAL[p.id].lab); if(e<bd){bd=e;best=p.id;}} count[best]=(count[best]||0)+1; }
  // regroupe les nuances proches (même famille) pour ne pas proposer « marine » et « bleu nuit » ensemble
  const tot=fg.length||1, groups={};
  for(const [id,n] of Object.entries(count)){ const k=PAL[id].neutral&&PAL[id].grp==='neutre'?id:PAL[id].grp; (groups[k]=groups[k]||{n:0,best:id,bn:0}); groups[k].n+=n; if(n>groups[k].bn){groups[k].bn=n;groups[k].best=id;} }
  return Object.values(groups).sort((a,b)=>b.n-a.n).filter((g,i)=>i===0||g.n/tot>.07).slice(0,3).map(g=>g.best);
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
  const x=c.getContext('2d'); x.fillStyle='#f4efe8'; x.fillRect(0,0,c.width,c.height); x.drawImage(img,0,0,c.width,c.height);
  return c.toDataURL('image/jpeg',q);
}

// ---------------- Routage ----------------
function route(){ const [name,...r]=(location.hash.slice(2)||'placard').split('/'); return {name,arg:r.join('/')}; }
function onRoute(){
  const {name,arg}=route();
  if(name==='ajouter'){
    D=newDraft();
    const w=arg.startsWith('w:')&&S.wishes.find(x=>x.id===arg.slice(2));
    if(w){ D=newDraft(w.cat); D.colors=[...w.colors]; D.desc=w.note||''; D.fromWish=w.id; D.keepColors=w.colors.length>0; D.motif=w.colors.length>1?'imprime':'uni'; }
  }
  if(name==='souhait'){ if(!W||!W.keep) W=newWish(); W.keep=false; }
  if(name==='modifier'){ const it=item(arg); D=it?{...it,colors:[...cols(it)],hex:{...(it.hex||{})},detected:[],motifTouched:true}:newDraft(); }
  render(); window.scrollTo(0,0);
}
function newDraft(keepCat){
  return {id:null,photo:null,thumb:null,colors:[],hex:{},motifTouched:false,detected:[],cat:keepCat||(S.ui.cat!=='all'?S.ui.cat:null),desc:'',motif:'uni',saison:'toutes',status:'dispo'};
}
function back(){ if(history.length>1) history.back(); else location.hash='#/placard'; }

function render(){
  const {name,arg}=route(); const v=$('#view');
  const tab={placard:'placard',piece:'placard',tenues:'tenues',ajouter:'ajouter',modifier:'placard',composer:'composer',reglages:'placard',stats:'placard',achats:'achats',souhait:'achats'}[name]||'placard';
  document.querySelectorAll('#nav a').forEach(a=>a.classList.toggle('on',a.dataset.tab===tab));
  const wb=$('#wishBadge'); if(wb){ wb.textContent=S.wishes.length||''; wb.hidden=!S.wishes.length; }
  if(name==='piece') v.innerHTML=viewPiece(arg);
  else if(name==='ajouter'||name==='modifier') v.innerHTML=viewEdit();
  else if(name==='composer') v.innerHTML=viewComposer();
  else if(name==='tenues') v.innerHTML=viewTenues();
  else if(name==='reglages') { v.innerHTML=viewReglages(); fillStorage(); }
  else if(name==='stats') v.innerHTML=viewStats();
  else if(name==='achats') v.innerHTML=viewAchats();
  else if(name==='souhait') v.innerHTML=viewSouhait();
  else { v.innerHTML=viewPlacard(); renderList(); }
}

// ---------------- Écran : Mon placard ----------------
function viewPlacard(){
  const u=S.ui, total=S.items.length;
  if(!total) return `<header class="top"><h1>Mon placard</h1><div class="hdr-icons"><a class="icon-btn" href="#/stats" aria-label="Statistiques">📊</a><a class="icon-btn" href="#/reglages" aria-label="Réglages">⚙️</a></div></header>
    <div class="empty"><div class="big">👗</div><h3>Ton placard est encore vide</h3>
    <p>Prends en photo tes vêtements un par un : la couleur est détectée toute seule.</p>
    <a class="btn primary" href="#/ajouter" style="text-decoration:none">Ajouter ma première pièce</a></div>`;
  const counts={}; S.items.forEach(i=>counts[i.cat]=(counts[i.cat]||0)+1);
  const groups=GROUPS.filter(g=>S.items.some(i=>cols(i).some(c=>pal(c).grp===g.id)));
  const nL=S.items.filter(i=>i.status==='linge').length;
  return `<header class="top"><h1>Mon placard</h1><div class="hdr-icons"><a class="icon-btn" href="#/stats" aria-label="Statistiques">📊</a><a class="icon-btn" href="#/reglages" aria-label="Réglages">⚙️</a></div></header>
  <div class="search"><input id="q" type="search" placeholder="Rechercher : soie, mariage, Zara…" value="${esc(u.q)}" autocomplete="off"></div>
  <div class="chips"><button class="chip ${u.cat==='all'?'on':''}" data-act="fCat" data-id="all">Tout<b>${total}</b></button>
    ${S.categories.map(c=>`<button class="chip ${u.cat===c.id?'on':''} ${counts[c.id]?'':'zero'}" data-act="fCat" data-id="${c.id}">${esc(c.name)}<b>${counts[c.id]||0}</b></button>`).join('')}</div>
  <div class="chips">${groups.map(g=>`<button class="chip gchip ${u.color===g.id?'on':''}" data-act="fColor" data-id="${g.id}"><i style="background:${g.hex}"></i>${g.name}</button>`).join('')}</div>
  <div class="row2"><label class="toggle"><input type="checkbox" id="avail" ${u.avail?'checked':''}> Disponibles</label>
    <div class="seg"><button data-act="setView" data-v="photos" class="${S.prefs.view==='photos'?'on':''}">Photos</button><button data-act="setView" data-v="couleurs" class="${S.prefs.view==='couleurs'?'on':''}">Couleurs</button></div></div>
  ${nL?`<div class="banner">🧺 <span><b>${nL}</b> pièce${nL>1?'s':''} au linge</span><button class="btn small primary" data-act="laundryDone">C'est propre</button></div>`:''}
  <div id="list"></div>`;
}
function filteredItems(){
  const u=S.ui, q=norm(u.q);
  return S.items.filter(i=>(u.cat==='all'||i.cat===u.cat)&&(!u.color||cols(i).some(c=>pal(c).grp===u.color))&&(!u.avail||i.status==='dispo')
    &&(!q||norm(`${i.desc} ${colNames(i)} ${cols(i).map(c=>GRP[pal(c).grp].name).join(' ')} ${cat(i.cat).name} ${MOTIFS[i.motif]}`).includes(q)));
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

// ---------------- Palette (courte ou tableau complet) ----------------
function paletteHTML(sel,act){
  const sw=p=>{const k=sel.indexOf(p.id);return `<button class="pcol ${k>=0?'on':''}" data-act="${act}" data-id="${p.id}"><i style="background:${p.hex};color:${textOn(p.hex)}">${k>=0?k+1:''}</i>${p.name}</button>`;};
  if(!S.fullPal) return `<div class="palette">${PALETTE.filter(p=>p.core||sel.includes(p.id)).map(sw).join('')}</div>
    <button class="btn ghost small block more" data-act="morePal">🎨 Plus de couleurs (${PALETTE.length})</button>`;
  return GROUPS.map(g=>`<div class="pgroup"><div class="pgl">${g.name}</div><div class="palette">${PALETTE.filter(p=>p.grp===g.id).map(sw).join('')}</div></div>`).join('')
    +`<button class="btn ghost small block more" data-act="morePal">Afficher moins de couleurs</button>`;
}

// ---------------- Écran : Ajouter / modifier ----------------
function viewEdit(){
  const d=D, editing=!!d.id;
  const wish=d.fromWish&&S.wishes.find(x=>x.id===d.fromWish);
  return `<header class="top back"><button class="icon-btn" data-act="back" aria-label="Retour">‹</button><h1>${editing?'Modifier la pièce':'Nouvelle pièce'}</h1><span style="width:40px"></span></header>
  ${wish?`<div class="banner">🛍️ <span>Depuis ta liste : <b>${esc(wishTitle(wish))}</b>. Prends-le en photo et valide.</span></div>`:''}
  ${d.photo?`<div class="photo-prev"><img class="pick-img" src="${d.photo}" alt="Touche pour prendre une couleur"><span class="chg"><label>📸 Reprendre<input type="file" accept="image/*" capture="environment" class="photo-in" hidden></label><label>🖼 Galerie<input type="file" accept="image/*" class="photo-in" hidden></label><label data-act="paste">📋 Coller</label></span></div><p class="help pip">🎯 Pipette : touche la photo pour prendre une couleur précise.</p>`
    :`<div class="photo-pick"><span class="ico">📷</span>Ajoute une photo de la pièce<small class="muted" style="font-weight:400">Pose-la à plat sur un fond uni, bien éclairée</small>
      <div class="pick-btns"><label class="btn primary">📸 Prendre une photo<input type="file" accept="image/*" capture="environment" class="photo-in" hidden></label>
      <label class="btn ghost">🖼 Galerie<input type="file" accept="image/*" class="photo-in" hidden></label>
      <button class="btn ghost" data-act="paste">📋 Coller</button></div>
      <small class="muted tip">Astuce iPhone : dans Photos, appui long sur le vêtement → Copier, puis « Coller » ici. Le fond est retiré.</small></div>`}

  <div class="field"><div class="lab">Catégorie <small>obligatoire</small></div>
    <div class="chips wrap">${S.categories.map(c=>`<button class="chip ${d.cat===c.id?'on':''}" data-act="dCat" data-id="${c.id}">${esc(c.name)}</button>`).join('')}</div></div>

  <div class="field"><div class="lab">Couleurs <small>${d.colors.length}/${maxFor(d.cat)} · ${d.photo?'détectée(s) depuis la photo':'obligatoire sans photo'}</small></div>
    ${d.colors.length?`<div class="chosen">${d.colors.map((id,i)=>`<button class="dchip on" data-act="${i?'dMain':'noop'}" data-id="${id}"><i style="background:${hexOf(d,id)}"></i>${pal(id).name}${i?'':' <em>principale</em>'}</button>`).join('')}</div>
      ${d.colors.length>1?'<p class="help" style="margin:0 0 10px">Touche une couleur secondaire pour en faire la principale.</p>':''}`:`<p class="help" style="margin:0 0 10px">${d.photo?'Aucune couleur reconnue : choisis-la ci-dessous.':'Pas de photo ? Choisis simplement la ou les couleurs de la pièce.'}</p>`}
    ${d.detected.filter(id=>!d.colors.includes(id)).length?`<div class="detected">Aussi sur la photo :${d.detected.filter(id=>!d.colors.includes(id)).map(id=>`<button class="dchip" data-act="dColor" data-id="${id}"><i style="background:${pal(id).hex}"></i>+ ${pal(id).name}</button>`).join('')}</div>`:''}
    ${paletteHTML(d.colors,'dColor')}</div>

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
    D.detected=detectColors(img);
    if(D.keepColors&&D.colors.length){ render(); toast('Photo ajoutée'); }
    else { if(D.detected.length) D.colors=[D.detected[0]]; render(); toast(D.detected.length?`Couleur détectée : ${pal(D.colors[0]).name}`:'Choisis la couleur'); }
  }catch(e){
    console.error(e);
    const heic=/hei[cf]/i.test((file.type||'')+' '+(file.name||''));
    toast(heic?"Format HEIC non lu : choisis une photo JPEG, ou désactive « photos haute efficacité » dans l'appareil photo":"Impossible de lire cette photo ("+(e&&e.name||'erreur')+")");
  }
}
async function pastePhoto(){
  try{
    if(!navigator.clipboard||!navigator.clipboard.read) throw new Error('nosupport');
    const list=await navigator.clipboard.read();
    for(const ci of list){ const t=ci.types.find(t=>t.startsWith('image/')); if(t){ const blob=await ci.getType(t); return onPhoto(new File([blob],'colle.png',{type:t})); } }
    toast("Rien à coller : copie d'abord une image");
  }catch(e){ toast(e.message==='nosupport'?"Ce navigateur ne permet pas de coller une image ici":"Rien à coller : dans Photos, appui long sur le vêtement → Copier"); }
}
async function saveItem(){
  if(!D.cat||!D.colors.length){ toast(D.cat?'Ajoute une photo ou choisis une couleur':'Choisis une catégorie'); return; }
  const isNew=!D.id;
  const hex={}; for(const c of D.colors) if(D.hex&&D.hex[c]) hex[c]=D.hex[c];
  const it={...D,colors:[...D.colors],hex,color:D.colors[0],desc:(D.desc||'').trim(),id:D.id||uid(),createdAt:D.createdAt||Date.now()};
  const fromWish=it.fromWish;
  delete it.detected; delete it.motifTouched; delete it.fromWish; delete it.keepColors;
  await dbPut('items',it);
  const i=S.items.findIndex(x=>x.id===it.id); if(i>=0) S.items[i]=it; else S.items.push(it);
  if(isNew&&fromWish){ S.wishes=S.wishes.filter(w=>w.id!==fromWish); await saveWishes(); toast('✓ Ajoutée au placard et retirée de ta liste'); location.hash='#/piece/'+it.id; return; }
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
    <div class="meta">${cols(it).map((c,i)=>`<span class="sw" style="background:${hexOf(it,c)}"></span>${i?pal(c).name:`<b>${pal(c).name}</b>`}`).join('')}<span class="pill">${MOTIFS[it.motif]}</span><span class="pill">${it.saison==='toutes'?'Toutes saisons':SAISONS[it.saison]}</span></div>
    ${it.desc?`<p class="desc">${esc(it.desc)}</p>`:''}
    <p class="muted" style="margin:10px 0 0">${(()=>{const w=wornDates(it);return w.length?`Portée ${w.length} fois · dernière fois ${relDay(w[w.length-1])}`:'Pas encore portée';})()}</p>
    <h3>Statut</h3>
    <div class="seg full">${Object.entries(STATUS).map(([k,v])=>`<button class="${it.status===k?'on':''}" data-act="setStatus" data-id="${id}" data-v="${k}">${v}</button>`).join('')}</div>
    <button class="btn primary block" style="margin-top:16px" data-act="matchFrom" data-id="${id}">✨ Qu'est-ce qui va avec ?</button>
    ${it.status==='dispo'?`<button class="btn block" style="margin-top:10px" data-act="wearItem" data-id="${id}">👗 Je la porte aujourd'hui</button>`:''}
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
  const head=`<header class="top"><h1>${C.editing?'Modifier la tenue':C.random?'Tenue du jour':'Composer'}</h1>${chosenIds.length?`<button class="link" data-act="resetCompo">Recommencer</button>`:''}</header>`;
  const avail=S.items.filter(i=>i.status==='dispo');
  if(!avail.length) return head+`<div class="empty"><p>Aucune pièce disponible pour l'instant.</p><a class="btn primary" href="#/ajouter" style="text-decoration:none">Ajouter des pièces</a></div>`;
  if(!chosenIds.length){
    const cats=S.categories.filter(c=>avail.some(i=>i.cat===c.id));
    const list=avail.filter(i=>C.startCat==='all'||i.cat===C.startCat).sort((a,b)=>S.categories.findIndex(c=>c.id===a.cat)-S.categories.findIndex(c=>c.id===b.cat)||sortItems(a,b));
    return head+`<button class="dice" data-act="genOutfit"><span class="d">🎲</span><span><b>Tenue du jour</b><small>Je suis pressée : propose-moi une tenue complète</small></span></button>
      <p class="muted">Ou choisis une pièce de départ, l'appli te propose ce qui va avec parmi tes pièces disponibles.</p>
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
      :`<p class="muted" style="margin:0 0 8px">Aucune pièce disponible qui s'accorde.</p><button class="btn ghost small" data-act="wishFromSlot" data-role="${r}">🛍️ Ajouter à ma liste d'achats</button>`}</section>`;
  }).join('');
  return head+`<div class="mqwrap"><div class="mq">${mannequin(chosenIds.map(item))}</div><div class="pvlist">${preview}</div></div>
    ${C.random?`<button class="btn block" style="margin:4px 0 6px" data-act="genOutfit">🔀 Une autre tenue</button>`:''}
    <div class="legend">★★ très bien assorti · ★ ça peut marcher</div>
    <label class="toggle"><input type="checkbox" id="showAll" ${C.showAll?'checked':''}> Afficher aussi les pièces moins assorties</label>
    ${slots}
    <div class="sticky-cta"><div class="cta2"><button class="btn" data-act="wearCompo">👗 Je la porte</button><button class="btn primary" data-act="saveOutfit" ${chosenIds.length>=2?'':'disabled'}>${C.editing?'Mettre à jour':'Enregistrer'} (${chosenIds.length})</button></div></div>`;
}
function pickWeighted(arr){ const tot=arr.reduce((s,a)=>s+a.w,0); let r=Math.random()*tot; for(const a of arr){ r-=a.w; if(r<=0) return a; } return arr[arr.length-1]; }
function itemWeight(it){ const l=lastWorn(it); return l&&daysSince(l)<4?0.25:1; }
/** Tenue complète au hasard parmi les pièces disponibles, en respectant les règles de couleurs. */
function generateOutfit(){
  const avail=S.items.filter(i=>i.status==='dispo'), by=r=>avail.filter(i=>roleOf(i)===r);
  const nH=Math.min(by('haut').length,by('bas').length), nC=by('complet').length;
  if(!nH&&!nC) return null;
  const order=(nC&&(!nH||Math.random()<nC/(nC+nH)))?['complet']:['haut','bas'];
  const ch={}; ch[order[0]]=pickWeighted(by(order[0]).map(i=>({i,w:itemWeight(i)}))).i.id;
  for(const r of [...order.slice(1),'couche','veste','foulard','chaussures','sac']){
    if((r==='couche'||r==='veste')&&Math.random()<0.6) continue;
    const others=Object.values(ch).map(item);
    const c=by(r).map(i=>({i,...scoreVs(i,others)})).filter(x=>x.s>=1);
    if(c.length) ch[r]=pickWeighted(c.map(x=>({...x,w:(x.s>=1.8?3:1)*itemWeight(x.i)}))).i.id;
  }
  return ch;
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
  const head=`<header class="top"><h1>Mes tenues</h1><button class="btn small" data-act="genOutfit">🎲 Tenue du jour</button></header>`;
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
    <div class="otop"><div class="mq sm">${mannequin(its)}</div>
    <div class="collage" style="grid-template-columns:repeat(${Math.min(n,3)},1fr)">${its.map(i=>`<button data-act="openItem" data-id="${i.id}">${thumb(i)}</button>`).join('')}</div></div>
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
  return `<header class="top back"><button class="icon-btn" data-act="back" aria-label="Retour">‹</button><h1>Réglages</h1><span style="width:40px"></span></header>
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
    <p class="help" id="storageInfo">${S.items.length} pièces · ${S.outfits.length} tenues · ${S.wishes.length} achats prévus</p></div>
  <div class="card"><h3 style="margin-top:0">Installer l'appli sur le téléphone</h3>
    <div class="help"><b>iPhone</b> (Safari) :<ol><li>Touche le bouton Partager</li><li>« Sur l'écran d'accueil »</li></ol>
    <b>Android</b> (Chrome) : menu ⋮ puis « Installer l'application ».</div></div>
  <p class="muted" style="text-align:center;margin-top:18px">Mon placard · version 1.4</p>`;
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
  const data={app:'mon-placard',version:2,exportedAt:new Date().toISOString(),categories:S.categories,items:S.items,outfits:S.outfits,wishes:S.wishes};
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
  S.wishes=Array.isArray(data.wishes)?data.wishes:[]; await saveWishes();
  toast('✓ Sauvegarde importée'); render();
}

// ---------------- Porter / linge ----------------
const LAUNDRY_ROLES=['haut','bas','complet','couche','foulard'];
async function wearItems(ids,outfitId){
  const d=today();
  for(const id of ids){ const it=item(id); if(!it) continue; it.worn=it.worn||[]; if(!it.worn.includes(d)) it.worn.push(d); await dbPut('items',it); }
  if(outfitId){ const o=S.outfits.find(x=>x.id===outfitId); if(o){ o.worn=o.worn||[]; if(!o.worn.includes(d)) o.worn.push(d); await dbPut('outfits',o); } }
  render();
  const its=ids.map(item).filter(i=>i&&i.status==='dispo');
  if(its.length) laundrySheet(its,true); else toast('Bonne journée !');
}
function laundrySheet(its,afterWear){
  const pre=new Set(afterWear?its.filter(i=>LAUNDRY_ROLES.includes(roleOf(i))).map(i=>i.id):its.map(i=>i.id));
  sheet(`<h3>${afterWear?'Bonne journée ! 👋':'Linge propre 🧺'}</h3>
    <p class="help" style="margin:0 0 10px">${afterWear?"C'est noté pour aujourd'hui. Quelles pièces passent au linge ce soir ?":'Coche les pièces lavées et rangées : elles redeviennent disponibles.'}</p>
    <div class="checklist">${its.map(i=>`<label class="ck"><input type="checkbox" value="${i.id}" ${pre.has(i.id)?'checked':''}><span class="ckimg">${thumb(i)}</span><span class="grow">${esc(label(i))}</span></label>`).join('')}</div>
    <div class="sheet-actions"><button class="btn ghost" id="l-no">${afterWear?'Non merci':'Annuler'}</button><button class="btn primary" id="l-ok">${afterWear?'Mettre au linge':'Remettre disponible'}</button></div>`,el=>{
    el.querySelector('#l-no').onclick=closeSheet;
    el.querySelector('#l-ok').onclick=async()=>{
      const ids=[...el.querySelectorAll('.checklist input:checked')].map(x=>x.value);
      for(const id of ids){ const it=item(id); it.status=afterWear?'linge':'dispo'; await dbPut('items',it); }
      closeSheet(); render(); if(ids.length) toast(afterWear?`🧺 ${ids.length} pièce${ids.length>1?'s':''} au linge`:`✓ ${ids.length} pièce${ids.length>1?'s':''} de nouveau disponible${ids.length>1?'s':''}`);
    };
  });
}

// ---------------- Écran : statistiques ----------------
function viewStats(){
  const head=`<header class="top back"><button class="icon-btn" data-act="back" aria-label="Retour">‹</button><h1>En chiffres</h1><span style="width:40px"></span></header>`;
  if(!S.items.length) return head+'<div class="empty"><p>Ajoute des pièces pour voir tes statistiques.</p></div>';
  const st={dispo:0,linge:0,pretee:0}; S.items.forEach(i=>st[i.status]=(st[i.status]||0)+1);
  const info=S.items.map(i=>{const w=wornDates(i), last=w[w.length-1]; return {i,count:w.length,last,since:daysSince(last||new Date(i.createdAt).toISOString().slice(0,10))};});
  const forgotten=info.filter(x=>x.since>=30).sort((a,b)=>b.since-a.since);
  const top=info.filter(x=>x.count>0).sort((a,b)=>b.count-a.count).slice(0,10);
  const byColor={}; S.items.forEach(i=>{const c=pal(cols(i)[0]).grp; byColor[c]=(byColor[c]||0)+1;});
  const colorRows=Object.entries(byColor).sort((a,b)=>b[1]-a[1]), maxC=colorRows[0][1];
  const catRows=S.categories.map(c=>[c,S.items.filter(i=>i.cat===c.id).length]).filter(([,n])=>n), maxK=Math.max(...catRows.map(([,n])=>n));
  const mini=(x,txt)=>`<button class="cand" data-act="openItem" data-id="${x.i.id}"><span class="tile">${thumb(x.i)}</span><span class="why">${txt}</span></button>`;
  return head+`<div class="kpis"><div><b>${S.items.length}</b><small>pièces</small></div><div><b>${st.dispo}</b><small>disponibles</small></div><div><b>${st.linge}</b><small>au linge</small></div><div><b>${st.pretee}</b><small>prêtées</small></div></div>
  <div class="card"><h3 style="margin-top:0">À redécouvrir <small class="muted">${forgotten.length}</small></h3>
    ${forgotten.length?`<p class="help" style="margin:0 0 10px">Pas portées depuis au moins un mois. Et si tu en ressortais une aujourd'hui ?</p><div class="hs">${forgotten.slice(0,30).map(x=>mini(x,x.last?`il y a ${x.since} j`:'jamais portée')).join('')}</div>`
    :`<p class="help" style="margin:0">Rien d'oublié pour l'instant. Les pièces que tu ne portes pas pendant 30 jours apparaîtront ici.</p>`}</div>
  <div class="card"><h3 style="margin-top:0">Les plus portées</h3>
    ${top.length?`<div class="hs">${top.map(x=>mini(x,`${x.count} fois`)).join('')}</div>`:`<p class="help" style="margin:0">Touche « Je la porte aujourd'hui » sur une tenue ou une pièce : l'appli commence à compter.</p>`}</div>
  <div class="card"><h3 style="margin-top:0">Par famille de couleur</h3>${colorRows.map(([c,n])=>`<button class="bar" data-act="statColor" data-id="${c}"><i class="sw" style="background:${GRP[c].hex}"></i><span class="bl">${GRP[c].name}</span><span class="bt"><span style="width:${Math.max(4,n/maxC*100)}%"></span></span><b>${n}</b></button>`).join('')}</div>
  <div class="card"><h3 style="margin-top:0">Par catégorie</h3>${catRows.map(([c,n])=>`<button class="bar" data-act="statCat" data-id="${c.id}"><span class="bl">${esc(c.name)}</span><span class="bt"><span style="width:${Math.max(4,n/maxK*100)}%"></span></span><b>${n}</b></button>`).join('')}</div>`;
}

// ---------------- Écrans : liste d'achats ----------------
async function saveWishes(){ await dbPut('meta',{key:'wishes',value:S.wishes}); }
function newWish(){ return {id:null,cat:null,colors:[],note:'',suggest:null}; }
function wishTitle(w){ return `${singular(cat(w.cat).name)}${w.colors.length?' · '+w.colors.map(c=>pal(c).name.toLowerCase()).join(', '):''}`; }
function similar(c,colors){ const gs=colors.map(x=>pal(x).neutral&&pal(x).grp==='neutre'?x:pal(x).grp);
  return S.items.filter(i=>i.cat===c&&(!colors.length||cols(i).some(x=>colors.includes(x)||gs.includes(pal(x).grp)))); }
function viewAchats(){
  const head=`<header class="top"><h1>Mes achats</h1>${S.wishes.length?'<button class="btn primary small" data-act="newWish">+ Ajouter</button>':''}</header>`;
  if(!S.wishes.length) return head+`<div class="empty"><div class="big">🛍️</div><h3>Ta liste est vide</h3>
    <p>Note ici ce qu'il te manque : un pantalon vert, un foulard noir… Une fois acheté, tu l'ajoutes au placard en un geste.</p>
    <button class="btn primary" data-act="newWish">Ajouter un article</button></div>`;
  const list=[...S.wishes].sort((a,b)=>S.categories.findIndex(c=>c.id===a.cat)-S.categories.findIndex(c=>c.id===b.cat)||a.createdAt-b.createdAt);
  return head+`<p class="muted" style="margin-top:0">${S.wishes.length} article${S.wishes.length>1?'s':''} à acheter</p>`+list.map(w=>{
    const sim=similar(w.cat,w.colors);
    return `<article class="wcard"><span class="wsw" style="background:${w.colors.length?bg(w):'repeating-linear-gradient(45deg,#e8ded3 0 6px,#f6f1ea 6px 12px)'}"></span>
      <div class="grow"><b>${esc(wishTitle(w))}</b>${w.note?`<small>${esc(w.note)}</small>`:''}
      ${sim.length?`<button class="link dup" data-act="seeSimilar" data-id="${w.id}">⚠ Tu en as déjà ${sim.length} : voir</button>`:''}
      <div class="oactions"><button class="btn primary small" data-act="bought" data-id="${w.id}">✓ Je l'ai acheté</button><button class="btn ghost small" data-act="editWish" data-id="${w.id}" aria-label="Modifier">✎</button><button class="btn ghost small" data-act="delWish" data-id="${w.id}" aria-label="Supprimer">🗑</button></div></div></article>`;}).join('');
}
function viewSouhait(){
  const w=W, sim=w.cat?similar(w.cat,w.colors):[];
  return `<header class="top back"><button class="icon-btn" data-act="back" aria-label="Retour">‹</button><h1>${w.id?"Modifier l'article":'À acheter'}</h1><span style="width:40px"></span></header>
  <div class="field" style="margin-top:6px"><div class="lab">Catégorie <small>obligatoire</small></div><div class="chips wrap">${S.categories.map(c=>`<button class="chip ${w.cat===c.id?'on':''}" data-act="wCat" data-id="${c.id}">${esc(c.name)}</button>`).join('')}</div></div>
  ${w.suggest&&w.suggest.length?`<div class="field"><div class="lab">Couleurs qui iraient avec la tenue</div><div class="detected">${w.suggest.map(id=>`<button class="dchip ${w.colors.includes(id)?'on':''}" data-act="wColor" data-id="${id}"><i style="background:${pal(id).hex}"></i>${pal(id).name}</button>`).join('')}</div></div>`:''}
  <div class="field"><div class="lab">Couleur(s) <small>facultatif · ${w.colors.length}/${maxFor(w.cat)}</small></div>
    ${paletteHTML(w.colors,'wColor')}</div>
  ${sim.length?`<div class="card dupcard"><b>⚠ Tu as déjà ${sim.length} pièce${sim.length>1?'s':''} de ce type</b><div class="hs" style="margin-top:8px">${sim.map(i=>`<button class="cand" data-act="openItem" data-id="${i.id}"><span class="tile">${thumb(i)}${statusBadge(i)}</span><span class="why">${esc(colNames(i))}</span></button>`).join('')}</div></div>`:''}
  <div class="field"><div class="lab">Note <small>facultatif</small></div><textarea id="wnote" rows="2" maxlength="140" placeholder="ex. taille 38, coupe large, pour le mariage de juin">${esc(w.note)}</textarea></div>
  <div class="sticky-cta"><button class="btn primary block" data-act="saveWish" ${w.cat?'':'disabled'}>${w.id?'Enregistrer':'Ajouter à ma liste'}</button></div>`;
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
    else { const m=maxFor(D.cat); if(D.colors.length>=m){ toast(`${m} couleurs maximum : retire-en une d'abord`); return; } D.colors.push(id); }
    if(k>=0&&D.hex) delete D.hex[id];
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
  wear:el=>{ const o=S.outfits.find(x=>x.id===el.dataset.id); wearItems(o.itemIds,o.id); },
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
  paste:pastePhoto,
  morePal:()=>{ S.fullPal=!S.fullPal; render(); },
  laundryDone:()=>laundrySheet(S.items.filter(i=>i.status==='linge'),false),
  wearItem:el=>wearItems([el.dataset.id]),
  wearCompo:()=>{ const ids=ROLE_ORDER.filter(r=>C.chosen[r]).map(r=>C.chosen[r]); if(!ids.length) return; C={chosen:{},showAll:false,editing:null,startCat:'all'}; wearItems(ids); },
  genOutfit:()=>{ const ch=generateOutfit();
    if(!ch){ toast("Il faut au moins un haut et un bas disponibles, ou une robe"); return; }
    C={chosen:ch,showAll:false,editing:null,startCat:'all',random:true};
    if(route().name==='composer') render(); else location.hash='#/composer'; window.scrollTo(0,0); },
  statColor:el=>{ S.ui={cat:'all',color:el.dataset.id,avail:false,q:''}; location.hash='#/placard'; },
  statCat:el=>{ S.ui={cat:el.dataset.id,color:null,avail:false,q:''}; location.hash='#/placard'; },
  newWish:()=>{ W={...newWish(),keep:true}; location.hash='#/souhait'; },
  editWish:el=>{ const w=S.wishes.find(x=>x.id===el.dataset.id); W={...w,colors:[...w.colors],keep:true}; location.hash='#/souhait'; },
  wCat:el=>{ W.cat=el.dataset.id; render(); },
  wColor:el=>{ const id=el.dataset.id,k=W.colors.indexOf(id);
    if(k>=0) W.colors.splice(k,1); else { const m=maxFor(W.cat); if(W.colors.length>=m){ toast(`${m} couleurs maximum`); return; } W.colors.push(id); }
    render(); },
  saveWish:async()=>{ if(!W.cat) return;
    const w={id:W.id||uid(),cat:W.cat,colors:[...W.colors],note:(W.note||'').trim(),createdAt:W.createdAt||Date.now()};
    const i=S.wishes.findIndex(x=>x.id===w.id); if(i>=0) S.wishes[i]=w; else S.wishes.push(w);
    await saveWishes(); toast(i>=0?'✓ Article modifié':"✓ Ajouté à ta liste d'achats"); back(); },
  delWish:async el=>{ if(!await confirmSheet('Retirer cet article de ta liste ?','Retirer')) return;
    S.wishes=S.wishes.filter(w=>w.id!==el.dataset.id); await saveWishes(); render(); },
  bought:el=>{ location.hash='#/ajouter/w:'+el.dataset.id; },
  seeSimilar:el=>{ const w=S.wishes.find(x=>x.id===el.dataset.id); S.ui={cat:w.cat,color:w.colors[0]?pal(w.colors[0]).grp:null,avail:false,q:''}; location.hash='#/placard'; },
  wishFromSlot:el=>{ const r=el.dataset.role, c=S.categories.find(x=>x.role===r);
    const others=ROLE_ORDER.filter(k=>C.chosen[k]).map(k=>item(C.chosen[k]));
    const sug=PALETTE.filter(p=>!p.noAuto&&scoreVs({colors:[p.id],motif:'uni'},others).s>=1.8).sort((a,b)=>(a.neutral?1:0)-(b.neutral?1:0)).slice(0,8).map(p=>p.id);
    W={...newWish(),cat:c?c.id:null,suggest:sug,note:'Pour aller avec : '+others.map(shortLabel).join(' + '),keep:true}; location.hash='#/souhait'; },
};
async function pipette(e,img){
  const r=img.getBoundingClientRect(), iw=img.naturalWidth, ih=img.naturalHeight;
  const sc=Math.min(r.width/iw,r.height/ih), ox=(r.width-iw*sc)/2, oy=(r.height-ih*sc)/2;
  const x=(e.clientX-r.left-ox)/sc, y=(e.clientY-r.top-oy)/sc; if(x<0||y<0||x>iw||y>ih) return;
  const c=document.createElement('canvas'); c.width=c.height=9; const g=c.getContext('2d',{willReadFrequently:true});
  g.drawImage(img,Math.max(0,x-4),Math.max(0,y-4),9,9,0,0,9,9);
  const d=g.getImageData(0,0,9,9).data; let rr=0,gg=0,bb=0,n=0;
  for(let k=0;k<d.length;k+=4){ if(d[k+3]<128) continue; rr+=d[k];gg+=d[k+1];bb+=d[k+2];n++; } if(!n) return;
  const rgb=[rr/n,gg/n,bb/n].map(Math.round), L=lab(rgb), hx='#'+rgb.map(v=>v.toString(16).padStart(2,'0')).join('');
  let best=null,bd=1e9; for(const p of PALETTE){ if(p.noAuto) continue; const e2=dE(L,PAL[p.id].lab); if(e2<bd){bd=e2;best=p.id;} }
  D.hex=D.hex||{};
  if(!D.colors.includes(best)){ const m=maxFor(D.cat); if(D.colors.length>=m){ toast(`${m} couleurs maximum : retire-en une d'abord`); return; } D.colors.push(best); if(!D.motifTouched) D.motif=D.colors.length>1?'imprime':'uni'; }
  D.hex[best]=hx; render(); toast(`🎯 ${pal(best).name} (teinte exacte retenue)`);
}
document.addEventListener('click',e=>{
  if(e.target.classList&&e.target.classList.contains('pick-img')){ pipette(e,e.target); return; }
  const el=e.target.closest('[data-act]'); if(!el||el.disabled) return;
  const f=A[el.dataset.act]; if(f){ e.preventDefault(); f(el); }
});
document.addEventListener('input',e=>{
  const t=e.target;
  if(t.id==='q'){ S.ui.q=t.value; renderList(); }
  else if(t.id==='desc'){ D.desc=t.value; }
  else if(t.id==='wnote'){ W.note=t.value; }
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
  S.wishes=meta.wishes||[];
  S.items=(await dbAll('items')).map(migrate); S.outfits=await dbAll('outfits');
  if(navigator.storage&&navigator.storage.persist) navigator.storage.persist().catch(()=>{});
  onRoute();
  if('serviceWorker' in navigator && location.protocol==='https:') navigator.serviceWorker.register('sw.js').catch(()=>{});
}
window.Placard={S,dbPut,detectColors,resized,render:()=>render(),reload:async()=>{const m=Object.fromEntries((await dbAll('meta')).map(x=>[x.key,x.value]));S.wishes=m.wishes||[];S.items=(await dbAll('items')).map(migrate);S.outfits=await dbAll('outfits');render();}};
init();
