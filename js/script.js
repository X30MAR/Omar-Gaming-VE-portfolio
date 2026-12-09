/* Portfolio script: public site + Supabase-backed admin dashboard. */
const $=s=>document.querySelector(s);
const h=(t,p={},...k)=>{const e=document.createElement(t);for(const a in p)e[a]=p[a];e.append(...k);return e};
/* ---------- Blur-up image loading (preview first, then the full image fades in) ---------- */
const previewOf=t=>/(^|\/)thumbnails\/[^\/]+$/.test(t||'')?t.replace(/(^|\/)thumbnails\//,'$1previews/').replace(/\.[^.\/]+$/,'.webp'):'';
function revealFull(box){const full=box.querySelector('.bu-full');if(!full||full.dataset.bu)return;full.dataset.bu=1;
 const done=()=>requestAnimationFrame(()=>requestAnimationFrame(()=>{full.classList.add('is-loaded');setTimeout(()=>box.querySelectorAll('.bu-prev').forEach(e=>e.remove()),750)}));
 const go=()=>{(full.decode?full.decode().catch(()=>{}):Promise.resolve()).then(done)};
 if(full.complete&&full.naturalWidth)go();else full.addEventListener('load',go,{once:true})}
function thumbBox(p){
 if(!p.thumb)return h('div',{className:'thumb'},h('div',{className:'ph'},(p.title||'?')[0]));
 const pv=p.preview||previewOf(p.thumb);
 if(!pv)return h('div',{className:'thumb'},h('img',{src:p.thumb,alt:'',loading:'lazy'}));
 const box=h('div',{className:'thumb bu'}),prev=h('img',{className:'bu-prev',src:pv,alt:''}),full=h('img',{className:'bu-full',alt:'',loading:'lazy'}),go=()=>{if(!full.getAttribute('src'))full.src=p.thumb};
 prev.setAttribute('aria-hidden','true');prev.setAttribute('fetchpriority','high');prev.onload=go;prev.onerror=()=>{prev.remove();go()};setTimeout(go,2500);
 box.append(prev,full);revealFull(box);if(prev.complete&&prev.naturalWidth)go();return box}
document.querySelectorAll('.himg').forEach(revealFull);
const io=new IntersectionObserver(es=>es.forEach(e=>e.isIntersecting&&(e.target.classList.add('in'),io.unobserve(e.target))),{threshold:.12});
const obs=()=>document.querySelectorAll('.rv:not(.in)').forEach(e=>io.observe(e));
const ok=u=>/^https?:\/\//i.test(u||'');
const okc=u=>['http://','https://','mailto:','tel:'].some(x=>(u||'').toLowerCase().startsWith(x));
const norm=u=>{u=(u||'').trim();const l=u.toLowerCase();if(['http://','https://','mailto:','tel:'].some(x=>l.startsWith(x)))return u;if(u.includes('@')&&!u.includes('/'))return 'mailto:'+u;return u?'https://'+u:''};
const hm=()=>new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
/* ---------- Supabase client (public URL + public anon key only) ---------- */
const CFG=window.PORTFOLIO_CONFIG||{};
const sb=(window.supabase&&CFG.SUPABASE_URL&&CFG.SUPABASE_ANON_KEY)?window.supabase.createClient(CFG.SUPABASE_URL,CFG.SUPABASE_ANON_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}}):null;
const TB='thumbnails',OB='originals',MAXPX=CFG.DISPLAY_MAX_PX||1600,QUAL=CFG.DISPLAY_QUALITY||0.82;
const furl=path=>path&&sb?sb.storage.from(TB).getPublicUrl(path).data.publicUrl:'';
const SNAP=JSON.parse($('#data').textContent);   /* built-in snapshot: used only if Supabase is unreachable or not yet migrated */
const fromRow=r=>({id:r.id,title:r.title,url:r.url,type:r.type||'',short:!!r.is_short,hidden:!!r.hidden,thumb:furl(r.thumb_path),preview:furl(r.preview_path)});
async function loadPublic(){
 const snap={projects:SNAP.projects,contacts:SNAP.contacts||[]};if(!sb)return snap;
 try{const[p,c,s]=await Promise.all([sb.from('projects').select('*').order('position').retry(false),sb.from('contacts').select('*').order('position').retry(false),sb.from('site_settings').select('value').eq('key','migrated').maybeSingle().retry(false)]);
  if(p.error||c.error)throw p.error||c.error;
  if(!p.data.length&&!(s.data&&s.data.value==='1'))return snap;
  return{projects:p.data.map(fromRow),contacts:c.data.map(r=>({id:r.id,label:r.label,url:r.url,hidden:!!r.hidden}))}
 }catch(e){console.warn('Live data unavailable, showing the built-in snapshot',e);if(!loadPublic.retried){loadPublic.retried=true;setTimeout(refresh,8000)}return snap}}
function render(d){
 const card=p=>h('a',{className:'card rv'+(p.short?' short':''),href:p.url,target:'_blank',rel:'noopener'},thumbBox(p),h('div',{className:'meta'},h('h3',{},p.title),h('span',{},p.type||'')));
 const blocks=[];let last=null;
 d.projects.filter(p=>!p.hidden&&ok(p.url)).forEach(p=>{const k=p.short?'sg':'lg';if(!last||last.k!==k){last={k,el:h('div',{className:k})};blocks.push(last.el)}last.el.append(card(p))});
 $('#grid').replaceChildren(...blocks);
 $('#lk').replaceChildren(...d.contacts.filter(c=>!c.hidden&&okc(c.url)).map(c=>h('a',Object.assign({href:c.url},c.url.toLowerCase().startsWith('http')?{target:'_blank',rel:'noopener'}:{}),c.label||c.url)));
 obs()}
const refresh=()=>loadPublic().then(render);
refresh();
/* ---------- Admin dashboard ---------- */
let A={projects:[],contacts:[],migrated:true},tab='p',cur=null,ccur=null,note=null,busy=false,changed=false;
const adm=()=>$('#adm'),NOTE=(t,k)=>{note={t,k};draw()};
const closeBtn=()=>h('button',{className:'btn o',type:'button',onclick:shut},'Close');
function shut(){adm().style.display='none';if(location.hash==='#admin')history.replaceState(null,'',location.pathname+location.search);if(changed){changed=false;refresh()}}
async function openAdm(){adm().style.display='block';adm().replaceChildren(h('div',{className:'note warn'},'Loading…'));
 if(!sb)return adm().replaceChildren(h('div',{className:'form'},h('h3',{},'Dashboard not set up yet'),h('p',{},'Add your Supabase URL and public key to js/config.js (see README).'),closeBtn()));
 const{data}=await sb.auth.getSession();if(!data.session)return loginView();
 const r=await sb.rpc('is_admin');if(r.error||r.data!==true){await sb.auth.signOut();return loginView('This account is not allowed to manage the portfolio.')}
 try{await reload();note=null}catch(e){note={bad:1,k:'bad',t:'Could not load your data: '+(e.message||e)}}draw()}
function loginView(msg){
 const em=h('input',{type:'email',placeholder:'Email',autocomplete:'username',required:true}),pw=h('input',{type:'password',placeholder:'Password',autocomplete:'current-password',required:true}),m=h('small',{},msg||'');
 adm().replaceChildren(h('form',{className:'form',onsubmit:async e=>{e.preventDefault();m.textContent='Signing in…';const{error}=await sb.auth.signInWithPassword({email:em.value.trim(),password:pw.value});if(error){m.textContent='Wrong email or password.';return}openAdm()}},
  h('h3',{},'Admin login'),em,pw,m,h('div',{},h('button',{className:'btn',type:'submit'},'Sign in'),closeBtn())));em.focus()}
async function reload(){const[p,c,s]=await Promise.all([sb.from('projects').select('*').order('position'),sb.from('contacts').select('*').order('position'),sb.from('site_settings').select('value').eq('key','migrated').maybeSingle()]);
 if(p.error||c.error)throw p.error||c.error;A={projects:p.data,contacts:c.data,migrated:!!(s.data&&s.data.value==='1')}}
async function run(label,fn){if(busy)return;busy=true;NOTE(label+'…','warn');
 try{await fn();await reload();changed=true;busy=false;NOTE('\u2713 Saved at '+hm()+' \u2014 live on the site.','ok')}catch(e){busy=false;console.warn(e);NOTE('Something went wrong: '+(e&&e.message||e),'bad')}}
const upd=async(t,id,v)=>{const{error}=await sb.from(t).update(v).eq('id',id);if(error)throw error};
const maxPos=a=>Math.max(0,...a.map(x=>x.position||0));
async function move(t,a,i,j){if(j<0||j>=a.length)return;const arr=[...a];[arr[i],arr[j]]=[arr[j],arr[i]];await Promise.all(arr.map((r,k)=>r.position===k+1?null:upd(t,r.id,{position:k+1})).filter(Boolean))}
async function rmFiles(paths){const p=paths.filter(Boolean);if(p.length){const{error}=await sb.storage.from(TB).remove(p);if(error)console.warn(error)}}   /* only derivatives; originals are never deleted */
/* ----- image pipeline: original stored untouched; optimized WebP + tiny blur preview generated in the browser ----- */
const encode=async(bmp,w,hh,q)=>{const c=document.createElement('canvas');c.width=w;c.height=hh;const x=c.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(bmp,0,0,w,hh);
 let b=await new Promise(r=>c.toBlob(r,'image/webp',q));if(!b||b.type!=='image/webp')b=await new Promise(r=>c.toBlob(r,'image/jpeg',q));return b};
async function makeDerivatives(file){const bmp=await createImageBitmap(file),big=Math.max(bmp.width,bmp.height),s=Math.min(1,MAXPX/big),ps=Math.min(1,48/big);
 let display=await encode(bmp,Math.round(bmp.width*s),Math.round(bmp.height*s),QUAL);
 if(s===1&&display.size>=file.size*0.95&&/^image\/(webp|jpeg|png)$/.test(file.type))display=file;   /* already lighter than a re-encode: keep as is */
 const preview=await encode(bmp,Math.max(1,Math.round(bmp.width*ps)),Math.max(1,Math.round(bmp.height*ps)),0.7);return{display,preview}}
const ext=b=>({'image/webp':'webp','image/jpeg':'jpg','image/png':'png'}[b.type]||'bin');
async function uploadImage(file){const id=crypto.randomUUID(),d=await makeDerivatives(file),safe=(file.name||'image').replace(/[^A-Za-z0-9._-]+/g,'_');
 const up=async(bucket,path,blob,cc)=>{const r=await sb.storage.from(bucket).upload(path,blob,{contentType:blob.type||'application/octet-stream',upsert:false,cacheControl:cc});if(r.error)throw r.error};
 const original_path=`${id}/${safe}`,thumb_path=`${id}.${ext(d.display)}`,preview_path=`previews/${id}.${ext(d.preview)}`;
 await up(OB,original_path,file,'3600');await up(TB,thumb_path,d.display,'31536000');await up(TB,preview_path,d.preview,'31536000');return{original_path,thumb_path,preview_path}}
/* ----- views ----- */
const bar=()=>h('div',{className:'bar'},h('h2',{},'Dashboard'),h('div',{},h('button',{className:'btn o',type:'button',onclick:async()=>{await sb.auth.signOut();loginView()}},'Sign out'),closeBtn()));
const tabs=()=>h('div',{className:'tabs'},h('button',{className:'btn'+(tab==='p'?'':' o'),onclick:()=>{tab='p';draw()}},'Projects'),h('button',{className:'btn'+(tab==='c'?'':' o'),onclick:()=>{tab='c';draw()}},'Contact methods'));
const banner=()=>h('div',{className:'note '+(note?note.k:'ok')},note?note.t:'Everything you change here is saved to the live site instantly.');
const B=(l,fn)=>h('button',{className:'btn o',type:'button',onclick:fn},l);
const del2=fn=>e=>{const b=e.currentTarget;if(b.dataset.s)return fn();b.dataset.s=1;b.textContent='Confirm delete?';setTimeout(()=>{if(b.isConnected){delete b.dataset.s;b.textContent='Delete'}},3000)};
function draw(){if(!adm().firstChild||!A)return;tab==='c'?cdraw():pdraw()}
function importPanel(){if(A.projects.length||A.migrated||!SNAP.projects.length)return '';
 return h('div',{className:'form'},h('h3',{},'Import your existing portfolio'),h('small',{},`Copies your ${SNAP.projects.length} current projects (info, images, order, visibility) and ${(SNAP.contacts||[]).length} contact methods into Supabase. Run it once.`),h('div',{},h('button',{className:'btn',type:'button',onclick:importLegacy},'Import now')))}
async function importLegacy(){run('Importing your existing portfolio',async()=>{let i=0;
 for(const p of SNAP.projects){i++;NOTE(`Importing project ${i} of ${SNAP.projects.length}: ${p.title}…`,'warn');let paths={};
  if(p.thumb){const r=await fetch(p.thumb);if(!r.ok)throw new Error('Missing file '+p.thumb);const b=await r.blob(),n=p.thumb.split('/').pop(),mt=b.type&&b.type!=='application/octet-stream'?b.type:({png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',webp:'image/webp'}[n.split('.').pop().toLowerCase()]||'image/png');paths=await uploadImage(new File([b],n,{type:mt}))}
  const{error}=await sb.from('projects').insert({title:p.title,url:p.url,type:p.type||'',is_short:!!p.short,hidden:!!p.hidden,position:i,...paths});if(error)throw error}
 let k=0;for(const c of(SNAP.contacts||[])){k++;const{error}=await sb.from('contacts').insert({label:c.label,url:c.url,hidden:!!c.hidden,position:k});if(error)throw error}
 const{error}=await sb.from('site_settings').upsert({key:'migrated',value:'1'});if(error)throw error})}
function pform(){const t=h('input',{placeholder:'Video title',value:cur?.title||''}),u=h('input',{placeholder:'YouTube link',value:cur?.url||''}),ty=h('input',{placeholder:'Type (optional)',value:cur?.type||''}),f=h('input',{type:'file',accept:'image/*'}),
 fm=(s=>{s.append(new Option('Long-form video','long'),new Option('Short-form video (Shorts, vertical)','short'));s.value=cur?.is_short?'short':'long';return s})(h('select',{})),m=h('small',{});
 u.oninput=()=>{if(u.value.includes('/shorts/'))fm.value='short'};
 const save=()=>{if(!t.value.trim()||!/^https?:\/\/(www\.|m\.)?(youtube\.com|youtu\.be)\//i.test(u.value.trim()))return m.textContent='Enter a title and a valid YouTube link.';
  const file=f.files[0],c=cur;run(c?'Saving':'Adding',async()=>{let paths={};if(file)paths=await uploadImage(file);
   const v={title:t.value.trim(),url:u.value.trim(),type:ty.value.trim(),is_short:fm.value==='short',...paths};
   if(c){await upd('projects',c.id,v);if(paths.thumb_path)await rmFiles([c.thumb_path,c.preview_path])}else{const{error}=await sb.from('projects').insert({...v,hidden:false,position:maxPos(A.projects)+1});if(error)throw error}cur=null})};
 return h('div',{className:'form'},h('h3',{},cur?'Edit project':'Add project'),t,u,ty,h('label',{},'Format ',fm),h('label',{},cur?'Replace thumbnail (optional) ':'Thumbnail ',f),m,h('div',{},h('button',{className:'btn',type:'button',onclick:save},cur?'Save':'Add'),cur?h('button',{className:'btn o',type:'button',onclick:()=>{cur=null;draw()}},'Cancel'):''))}
function pdraw(){const a=A.projects;
 adm().replaceChildren(bar(),tabs(),banner(),importPanel(),pform(),...a.map((p,i)=>h('div',{className:'row'+(p.hidden?' off':'')},p.thumb_path?h('img',{src:furl(p.thumb_path),alt:'',loading:'lazy'}):h('div',{className:'sq'}),
  h('div',{className:'t'},h('b',{},p.title),h('small',{},(p.type||'No type')+(p.is_short?' \u00b7 short':'')+(p.hidden?' \u00b7 hidden':''))),
  B('\u2191',()=>run('Moving',()=>move('projects',a,i,i-1))),B('\u2193',()=>run('Moving',()=>move('projects',a,i,i+1))),B(p.hidden?'Show':'Hide',()=>run(p.hidden?'Showing':'Hiding',()=>upd('projects',p.id,{hidden:!p.hidden}))),
  B('Edit',()=>{cur=p;draw();scrollTo(0,0);adm().scrollTo(0,0)}),B('Delete',del2(()=>run('Deleting',async()=>{const{error}=await sb.from('projects').delete().eq('id',p.id);if(error)throw error;await rmFiles([p.thumb_path,p.preview_path])})))))) }
function cdraw(){const a=A.contacts,l=h('input',{placeholder:'Label (e.g. Email, Instagram)',value:ccur?.label||''}),u=h('input',{placeholder:'Link or email address',value:ccur?.url||''}),m=h('small',{});
 const save=()=>{const url=norm(u.value);if(!l.value.trim()||!url)return m.textContent='Enter a label and a link or email.';const c=ccur;
  run(c?'Saving':'Adding',async()=>{if(c)await upd('contacts',c.id,{label:l.value.trim(),url});else{const{error}=await sb.from('contacts').insert({label:l.value.trim(),url,hidden:false,position:maxPos(a)+1});if(error)throw error}ccur=null})};
 adm().replaceChildren(bar(),tabs(),banner(),h('div',{className:'form'},h('h3',{},ccur?'Edit contact method':'Add contact method'),l,u,m,h('div',{},h('button',{className:'btn',type:'button',onclick:save},ccur?'Save':'Add'),ccur?h('button',{className:'btn o',type:'button',onclick:()=>{ccur=null;draw()}},'Cancel'):'')),
  ...a.map((c,i)=>h('div',{className:'row'+(c.hidden?' off':'')},h('div',{className:'t'},h('b',{},c.label),h('small',{},c.url+(c.hidden?' \u00b7 hidden':''))),
   B('\u2191',()=>run('Moving',()=>move('contacts',a,i,i-1))),B('\u2193',()=>run('Moving',()=>move('contacts',a,i,i+1))),B(c.hidden?'Show':'Hide',()=>run(c.hidden?'Showing':'Hiding',()=>upd('contacts',c.id,{hidden:!c.hidden}))),
   B('Edit',()=>{ccur=c;draw();scrollTo(0,0);adm().scrollTo(0,0)}),B('Delete',del2(()=>run('Deleting',async()=>{const{error}=await sb.from('contacts').delete().eq('id',c.id);if(error)throw error}))))))}
/* ---------- navbar: hide on scroll down, show on scroll up ---------- */
{const nv=$('nav');let ly=scrollY,tk=false;addEventListener('scroll',()=>{if(tk)return;tk=true;requestAnimationFrame(()=>{const y=scrollY,d=y-ly;if(y<80){nv.classList.remove('hide');ly=y}else if(Math.abs(d)>=6){nv.classList.toggle('hide',d>0);ly=y}tk=false})},{passive:true})}
$('#adl').onclick=e=>{e.preventDefault();openAdm()};
if(location.hash==='#admin')openAdm();
