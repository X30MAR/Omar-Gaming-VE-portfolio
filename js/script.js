/* Blur-up image loading. Preview files live in assets/images/previews/ (same name as the thumbnail, .webp). */
const previewOf=t=>/(^|\/)thumbnails\/[^\/]+$/.test(t||'')?t.replace(/(^|\/)thumbnails\//,'$1previews/').replace(/\.[^.\/]+$/,'.webp'):'';
function revealFull(box){const full=box.querySelector('.bu-full');if(!full||full.dataset.bu)return;full.dataset.bu=1;
 const done=()=>requestAnimationFrame(()=>requestAnimationFrame(()=>{full.classList.add('is-loaded');setTimeout(()=>box.querySelectorAll('.bu-prev').forEach(e=>e.remove()),750)}));
 const go=()=>{(full.decode?full.decode().catch(()=>{}):Promise.resolve()).then(done)};
 if(full.complete&&full.naturalWidth)go();else full.addEventListener('load',go,{once:true})}
function thumbBox(p){
 if(!p.thumb)return h('div',{className:'thumb'},h('div',{className:'ph'},(p.title||'?')[0]));
 const pv=previewOf(p.thumb);
 if(!pv)return h('div',{className:'thumb'},h('img',{src:p.thumb,alt:'',loading:'lazy'}));
 const box=h('div',{className:'thumb bu'}),prev=h('img',{className:'bu-prev',src:pv,alt:''}),full=h('img',{className:'bu-full',alt:'',loading:'lazy'}),go=()=>{if(!full.getAttribute('src'))full.src=p.thumb};
 prev.setAttribute('aria-hidden','true');prev.setAttribute('fetchpriority','high');prev.onload=go;prev.onerror=()=>{prev.remove();go()};setTimeout(go,2500);   /* preview first, then the full image */
 box.append(prev,full);revealFull(box);if(prev.complete&&prev.naturalWidth)go();return box}
document.querySelectorAll('.himg').forEach(revealFull);
const $=s=>document.querySelector(s),BASE=document.documentElement.outerHTML;
const h=(t,p={},...k)=>{const e=document.createElement(t);for(const a in p)e[a]=p[a];e.append(...k);return e};
let D=JSON.parse($('#data').textContent),art,usr,ast,draft,cur=null;
const io=new IntersectionObserver(es=>es.forEach(e=>e.isIntersecting&&(e.target.classList.add('in'),io.unobserve(e.target))),{threshold:.12});
const obs=()=>document.querySelectorAll('.rv:not(.in)').forEach(e=>io.observe(e));
const ok=u=>/^https?:\/\//i.test(u||'');
{const card=p=>h('a',{className:'card rv'+(p.short?' short':''),href:p.url,target:'_blank',rel:'noopener'},
 thumbBox(p),
 h('div',{className:'meta'},h('h3',{},p.title),h('span',{},p.type||'')));
const blocks=[];let last=null;
D.projects.filter(p=>!p.hidden&&ok(p.url)).forEach(p=>{const k=p.short?'sg':'lg';if(!last||last.k!==k){last={k,el:h('div',{className:k})};blocks.push(last.el)}last.el.append(card(p))});
$('#grid').replaceChildren(...blocks)}
D.contacts=D.contacts||[{id:'c1',label:'Email',url:'mailto:hello@example.com'},{id:'c2',label:'YouTube',url:'https://youtube.com'},{id:'c3',label:'Instagram',url:'https://instagram.com'}];
const okc=u=>['http://','https://','mailto:','tel:'].some(x=>(u||'').toLowerCase().startsWith(x));
$('#lk').replaceChildren(...D.contacts.filter(c=>!c.hidden&&okc(c.url)).map(c=>h('a',Object.assign({href:c.url},c.url.toLowerCase().startsWith('http')?{target:'_blank',rel:'noopener'}:{}),c.label||c.url)));
obs();
const shut=()=>{$('#adm').style.display='none';try{sessionStorage.removeItem('adm')}catch(e){}};
async function openAdm(){const r=$('#adm');r.style.display='block';draft=structuredClone(D);if(rest){draft.projects=rest.projects;draft.contacts=rest.contacts;rest=null}
 try{if(!usr){usr=await claude.use('user');art=await claude.use('artifact');ast=await claude.use('assets')}}catch(e){}
 if(usr&&usr.canEdit()&&art)list();else r.replaceChildren(h('div',{className:'form'},h('h3',{},'Private area'),h('p',{},'Sign in to Claude as the site owner to manage projects.'),h('button',{className:'btn',onclick:shut},'Close')))}
const toData=file=>new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=rej;r.readAsDataURL(file)});
function form(){const t=h('input',{placeholder:'Video title',value:cur?.title||''}),u=h('input',{placeholder:'YouTube link',value:cur?.url||''}),ty=h('input',{placeholder:'Type (optional)',value:cur?.type||''}),f=h('input',{type:'file',accept:'image/*'}),fm=(s=>{s.append(new Option('Long-form video','long'),new Option('Short-form video (Shorts, vertical)','short'));s.value=cur?.short?'short':'long';return s})(h('select',{})),m=h('small',{});
 const save=async()=>{if(!t.value.trim()||!/^https?:\/\/(www\.|m\.)?(youtube\.com|youtu\.be)\//i.test(u.value.trim()))return m.textContent='Enter a title and a valid YouTube link.';
  let th=cur?.thumb||'';if(f.files[0]){m.textContent='Processing…';try{th=await toData(f.files[0])}catch(e){return m.textContent='Could not read that image.'}}
  const o={title:t.value.trim(),url:u.value.trim(),type:ty.value.trim(),thumb:th,short:fm.value==='short'};
  if(cur)Object.assign(cur,o);else draft.projects.push({id:Date.now().toString(36),hidden:false,...o});cur=null;list()};
 u.oninput=()=>{if(u.value.includes('/shorts/'))fm.value='short'};
 return h('div',{className:'form'},h('h3',{},cur?'Edit project':'Add project'),t,u,ty,h('label',{},'Format ',fm),h('label',{},'Thumbnail ',f),m,h('div',{},h('button',{className:'btn',onclick:save},cur?'Save':'Add'),cur?h('button',{className:'btn o',onclick:()=>{cur=null;list()}},'Cancel'):''))}
function list(){if(tab==='c')return clist();const a=draft.projects,mv=(i,d)=>{const j=i+d;if(j<0||j>=a.length)return;[a[i],a[j]]=[a[j],a[i]];list()},B=(l,fn)=>h('button',{className:'btn o',onclick:fn},l);
 $('#adm').replaceChildren(h('div',{className:'bar'},h('h2',{},'Dashboard'),h('div',{},h('button',{className:'btn',onclick:pub},'Publish changes'),h('button',{className:'btn o',onclick:shut},'Close'))),tabs(),banner(),form(),
 ...a.map((p,i)=>h('div',{className:'row'+(p.hidden?' off':'')},p.thumb?h('img',{src:p.thumb,alt:''}):h('div',{className:'sq'}),h('div',{className:'t'},h('b',{},p.title),h('small',{},(p.type||'No type')+(p.short?' · short':'')+(p.hidden?' · hidden':''))),
  B('↑',()=>mv(i,-1)),B('↓',()=>mv(i,1)),B(p.hidden?'Show':'Hide',()=>{p.hidden=!p.hidden;list()}),B('Edit',()=>{cur=p;list();scrollTo(0,0)}),B('Delete',e=>{const b=e.currentTarget;if(b.dataset.s){a.splice(i,1);list()}else{b.dataset.s=1;b.textContent='Confirm delete?';setTimeout(()=>{if(b.isConnected){delete b.dataset.s;b.textContent='Delete'}},3000)}}))))}
const norm=u=>{u=(u||'').trim();const l=u.toLowerCase();if(['http://','https://','mailto:','tel:'].some(x=>l.startsWith(x)))return u;if(u.includes('@')&&!u.includes('/'))return 'mailto:'+u;return u?'https://'+u:''};
let tab='p',ccur=null;
const tabs=()=>h('div',{className:'tabs'},h('button',{className:'btn'+(tab==='p'?'':' o'),onclick:()=>{tab='p';list()}},'Projects'),h('button',{className:'btn'+(tab==='c'?'':' o'),onclick:()=>{tab='c';list()}},'Contact methods'));
function clist(){const a=draft.contacts,mv=(i,d)=>{const j=i+d;if(j<0||j>=a.length)return;[a[i],a[j]]=[a[j],a[i]];list()},B=(l,fn)=>h('button',{className:'btn o',onclick:fn},l);
 const l=h('input',{placeholder:'Label (e.g. Email, Instagram)',value:ccur?.label||''}),u=h('input',{placeholder:'Link or email address',value:ccur?.url||''}),m=h('small',{});
 const save=()=>{const url=norm(u.value);if(!l.value.trim()||!url)return m.textContent='Enter a label and a link or email.';const o={label:l.value.trim(),url};if(ccur)Object.assign(ccur,o);else a.push({id:Date.now().toString(36),hidden:false,...o});ccur=null;list()};
 $('#adm').replaceChildren(h('div',{className:'bar'},h('h2',{},'Dashboard'),h('div',{},h('button',{className:'btn',onclick:pub},'Publish changes'),h('button',{className:'btn o',onclick:shut},'Close'))),tabs(),banner(),
  h('div',{className:'form'},h('h3',{},ccur?'Edit contact method':'Add contact method'),l,u,m,h('div',{},h('button',{className:'btn',onclick:save},ccur?'Save':'Add'),ccur?h('button',{className:'btn o',onclick:()=>{ccur=null;list()}},'Cancel'):'')),
  ...a.map((c,i)=>h('div',{className:'row'+(c.hidden?' off':'')},h('div',{className:'t'},h('b',{},c.label),h('small',{},c.url+(c.hidden?' · hidden':''))),
   B('↑',()=>mv(i,-1)),B('↓',()=>mv(i,1)),B(c.hidden?'Show':'Hide',()=>{c.hidden=!c.hidden;list()}),B('Edit',()=>{ccur=c;list();scrollTo(0,0)}),B('Delete',e=>{const b=e.currentTarget;if(b.dataset.s){a.splice(i,1);list()}else{b.dataset.s=1;b.textContent='Confirm delete?';setTimeout(()=>{if(b.isConnected){delete b.dataset.s;b.textContent='Delete'}},3000)}}))))}
const SNAP=()=>JSON.stringify({projects:draft.projects,contacts:draft.contacts}),LV=()=>JSON.stringify({projects:D.projects,contacts:D.contacts}),DL=$('#data').textContent.length;
const hm=()=>new Date().toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
let note=null,rest=null;
{let sn=null;try{sn=sessionStorage.getItem('adm_snap');sessionStorage.removeItem('adm_snap')}catch(e){}
 if(sn){if(sn===LV())note={ok:1,t:'\u2713 Published at '+hm()+'. The live page now shows your changes.'};
  else{note={bad:1,t:'Your last changes were NOT applied: the page was updated elsewhere, so your edit was dropped. Your changes have been restored below. Press Publish changes to try again.'};try{rest=JSON.parse(sn)}catch(e){}}}}
const banner=()=>{const dirty=SNAP()!==LV(),n=note&&!(note.ok&&dirty)?note:null,kb=Math.round((BASE.length-DL+SNAP().length)/1024);
 return h('div',{className:'note '+(n?(n.bad?'bad':n.ok?'ok':'warn'):dirty?'warn':'ok')},n?n.t:dirty?'You have unpublished changes. Press Publish changes to apply them.':'All changes are published \u2713 The live page matches this list.',h('small',{},' \u00b7 Page size \u2248 '+kb+' KB'))};
async function pub(){
 if(!art){note={bad:1,t:'Publishing isn\u2019t available in this view. Open the page while signed in to Claude as the site owner.'};return list()}
 const snap=SNAP(),doc='<!doctype html>\n'+BASE.replace(/^<html[^>]*>/,'<html lang="en">').replace(/(<script id="data" type="application\/json">)[\s\S]*?(<\/script>)/,(m,x,y)=>x+snap.replace(/</g,'\\u003c')+y);
 try{sessionStorage.setItem('adm','1');sessionStorage.setItem('adm_snap',snap)}catch(e){}
 note={t:'Publishing\u2026'};list();
 try{await art.publish(doc);setTimeout(()=>{note={t:'The publish was sent but the page has not reloaded yet. Reload this page to confirm the live version updated.'};list()},5000)}
 catch(e){const c=e&&e.code;if(c!=='conflict'){try{sessionStorage.removeItem('adm_snap')}catch(x){}}
  const M={conflict:'A newer version of the page was published elsewhere, so your changes were not applied. The page will reload with your changes kept. Press Publish changes again.',too_large:'The page is too large to publish ('+Math.round(doc.length/1024)+' KB). Remove a project or use smaller thumbnails.',not_writer:'This account can\u2019t publish changes. Sign in to Claude as the site owner.',not_granted:'Publishing isn\u2019t allowed in this view. Sign in to Claude as the site owner.',rate_limited:'Too many publishes in a row. Wait a minute and try again.'};
  note={bad:1,t:M[c]||('Could not publish ('+(c||'error')+'). '+((e&&e.message)||''))};list()}
}
{const nv=$('nav');let ly=scrollY,tk=false;addEventListener('scroll',()=>{if(tk)return;tk=true;requestAnimationFrame(()=>{const y=scrollY,d=y-ly;if(y<80){nv.classList.remove('hide');ly=y}else if(Math.abs(d)>=6){nv.classList.toggle('hide',d>0);ly=y}tk=false})},{passive:true})}
$('#adl').onclick=e=>{e.preventDefault();openAdm()};
try{if(sessionStorage.getItem('adm')||location.hash==='#admin')openAdm()}catch(e){}
