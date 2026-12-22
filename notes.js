/* RICO CATATAN - editor catatan gaya notebook HP (terpisah dari diary & kalender).
   Data: settings.notes (ikut Backup). Catatan terkunci dienkripsi AES-GCM dengan PIN. */
(()=>{
'use strict';
const N=()=>settings.notes||(settings.notes=[]),FD=()=>settings.nfold||(settings.nfold=[]);
let E=null,folder='all',q='',panel='',lastRange=null,saveT=0,pushed=false,tab='diary',limit=40,rec=null,pnRes=null,tkCb=null,tkOld=null,tblR=3,tblC=3;
const enc=new TextEncoder(),dec=new TextDecoder();
const b64=u=>{let s='';for(let i=0;i<u.length;i+=0x8000)s+=String.fromCharCode.apply(null,u.subarray(i,i+0x8000));return btoa(s)};
const unb64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
async function deriveKey(pin,salt){const km=await crypto.subtle.importKey('raw',enc.encode(pin),'PBKDF2',false,['deriveKey']);return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:150000,hash:'SHA-256'},km,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
async function seal(key,obj){const iv=crypto.getRandomValues(new Uint8Array(12)),ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,enc.encode(JSON.stringify(obj)));return{i:b64(iv),d:b64(new Uint8Array(ct))}}
async function unseal(key,l){const pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(l.i)},key,unb64(l.d));return JSON.parse(dec.decode(pt))}
function clean(html){const t=document.createElement('template');t.innerHTML=html;t.content.querySelectorAll('script,iframe,object,embed,style,link,meta,form,input,button,textarea,select').forEach(x=>x.remove());t.content.querySelectorAll('*').forEach(el=>{[...el.attributes].forEach(a=>{const n=a.name.toLowerCase(),v=a.value.trim().toLowerCase();if(n.startsWith('on')||(['src','href','srcset'].includes(n)&&!/^(data:image\/|https?:|#)/.test(v)))el.removeAttribute(a.name)})});return t.innerHTML}
const textOf=h=>{const t=document.createElement('template');t.innerHTML=h.replace(/<\/(div|p|li|h[1-6]|tr|td|th)>/gi,'$& ').replace(/<br\s*\/?>/gi,' ');return t.content.textContent.replace(/\u200b/g,'').replace(/\s+/g,' ').trim()};
const hasContent=h=>!!textOf(h)||/<img|<table|class="chk"/.test(h);
function thumbOf(src){return new Promise(res=>{const im=new Image();im.onerror=()=>res('');im.onload=()=>{const s=Math.min(1,140/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(im.width*s));c.height=Math.max(1,Math.round(im.height*s));c.getContext('2d').drawImage(im,0,0,c.width,c.height);res(c.toDataURL('image/jpeg',.6))};im.src=src})}
const when=ts=>ts?new Date(ts).toLocaleDateString('id-ID',{day:'numeric',month:'short'}):'';
const whenFull=ts=>new Date(ts).toLocaleString('id-ID',{dateStyle:'long',timeStyle:'short'});
const ED=()=>$('neBody');

/* ---------- Daftar catatan ---------- */
function card(n){return `<button type="button" class="ncd" data-nc="${n.color||'0'}" data-note="${n.id}">${n.pin?'<span class="ncd-p">📌</span>':''}<b>${n.lock?'🔒 Catatan terkunci':esc(n.title||'Tanpa judul')}</b>${n.lock?'':`${n.txt?`<p>${esc(n.txt)}</p>`:''}${n.thumb?`<img src="${n.thumb}" alt="">`:''}`}<small>${when(n.updated)}${n.folder?' · '+esc(n.folder):''}${n.rem&&!n.remSeen?' · ⏰':''}</small></button>`}
window.renderNotes=function(){const box=$('ntList');if(!box)return;
 if(folder!=='all'&&!FD().includes(folder))folder='all';
 $('ntFolders').innerHTML=`<button type="button" class="chip${folder==='all'?' on':''}" data-nf="all">Semua</button>`+FD().map(x=>`<button type="button" class="chip${folder===x?' on':''}" data-nf="${esc(x)}">${esc(x)}</button>`).join('')+'<button type="button" class="chip" data-nfadd>+ Folder</button>';
 const L=N().filter(n=>(folder==='all'||n.folder===folder)&&(!q||(!n.lock&&((n.title||'')+' '+(n.txt||'')).toLowerCase().includes(q)))).sort((a,b)=>(b.pin?1:0)-(a.pin?1:0)||(b.updated||0)-(a.updated||0));
 box.innerHTML=L.length?L.slice(0,limit).map(card).join('')+(L.length>limit?'<button class="btn full" type="button" id="ntMore" style="column-span:all">Muat lebih banyak</button>':''):'<div class="empty" style="column-span:all">Belum ada catatan.</div>'};
function setTab(t){tab=t;$('nbDiary').hidden=t!=='diary';$('nbNotes').hidden=t!=='notes';document.querySelectorAll('#nbTabs button').forEach(b=>b.classList.toggle('active',b.dataset.nbt===t));if(t==='notes')renderNotes()}
$('nbTabs').onclick=e=>{const b=e.target.closest('[data-nbt]');if(b)setTab(b.dataset.nbt)};
$('ntSearch').oninput=e=>{q=e.target.value.toLowerCase().trim();limit=40;renderNotes()};
$('ntAdd').onclick=()=>openEditor({id:String(Date.now()),title:'',html:'',txt:'',thumb:'',folder:folder==='all'?'':folder,pin:false,color:'0',created:Date.now(),updated:Date.now(),lock:null,rem:'',remSeen:false},true);
$('ntList').onclick=e=>{if(e.target.closest('#ntMore')){limit+=40;return renderNotes()}const b=e.target.closest('[data-note]');if(b){const n=N().find(x=>x.id===b.dataset.note);if(n)openEditor(n,false)}};
$('ntFolders').onclick=e=>{const b=e.target.closest('button');if(!b)return;
 if('nfadd' in b.dataset)return askText('Folder baru','',false,(v)=>{if(v&&!FD().includes(v)){FD().push(v);folder=v;persist();renderNotes()}});
 const f=b.dataset.nf;if(f===folder&&f!=='all'){return askText('Ubah folder',f,true,(v,del)=>{if(del){N().forEach(n=>{if(n.folder===f)n.folder=''});settings.nfold=FD().filter(x=>x!==f);folder='all'}else if(v&&v!==f&&!FD().includes(v)){settings.nfold=FD().map(x=>x===f?v:x);N().forEach(n=>{if(n.folder===f)n.folder=v});folder=v}persist();renderNotes()})}
 folder=f;renderNotes()};
function askText(title,val,canDel,cb){tkCb=cb;$('tkTitle').textContent=title;$('tkIn').value=val;$('tkDel').hidden=!canDel;$('tkDialog').showModal();focusSoon('tkIn')}
$('tkOk').onclick=()=>{const v=$('tkIn').value.trim().slice(0,30),cb=tkCb;tkCb=null;$('tkDialog').close();if(cb)cb(v,false)};
$('tkDel').onclick=()=>{const cb=tkCb;tkCb=null;$('tkDialog').close();if(cb)cb('',true)};

/* ---------- PIN ---------- */
function askPin(title,confirm2){return new Promise(res=>{pnRes=res;$('pnTitle').textContent=title;$('pnIn').value='';$('pnIn2').value='';$('pnIn2Wrap').hidden=!confirm2;$('pnErr').textContent='';$('pnDialog').showModal();focusSoon('pnIn')})}
$('pnOk').onclick=()=>{const a=$('pnIn').value;const err=m=>$('pnErr').textContent=m;if(!/^\d{4,8}$/.test(a))return err('PIN 4 sampai 8 angka');if(!$('pnIn2Wrap').hidden&&a!==$('pnIn2').value)return err('PIN tidak sama');const r=pnRes;pnRes=null;$('pnDialog').close();r(a)};
$('pnDialog').addEventListener('close',()=>{if(pnRes){pnRes(null);pnRes=null}});

/* ---------- Editor ---------- */
async function openEditor(n,fresh){
 const st={n,key:null,fresh};let title=n.title,html=n.html;
 if(n.lock){const pin=await askPin('Masukkan PIN catatan');if(pin==null)return;try{st.key=await deriveKey(pin,unb64(n.lock.s));const d=await unseal(st.key,n.lock);title=d.t;html=d.h}catch(e){flash('PIN salah');return}}
 E=st;$('neTitle').value=title||'';ED().innerHTML=clean(html||'');$('noteEd').dataset.nc=n.color||'0';$('noteEd').hidden=false;document.body.classList.add('ne-open');panel='';setPanel('');
 if(n.rem&&!n.remSeen){n.remSeen=true;persist()}
 history.pushState({ne:1},'');pushed=true;fixDock();if(fresh)setTimeout(()=>{const a=document.activeElement;if(!a||a===document.body||!a.closest('#noteEd'))$('neTitle').focus()},120)}
async function save(){if(!E)return;const n=E.n,title=$('neTitle').value.trim().slice(0,100),html=clean(ED().innerHTML),has=!!title||hasContent(html);
 if(!has&&!N().includes(n))return;n.updated=Date.now();
 if(n.lock){if(!E.key)return;const s=await seal(E.key,{t:title,h:html});n.lock.i=s.i;n.lock.d=s.d;n.title='';n.html='';n.txt='';n.thumb=''}
 else{n.title=title;n.html=html;n.txt=textOf(html).slice(0,160);const m=html.match(/<img[^>]+src="([^"]+)"/);n.thumb=m?await thumbOf(m[1]):''}
 if(!N().includes(n))N().push(n);if(!persist())flash('Penyimpanan penuh. Kurangi foto di catatan.')}
const touch=()=>{clearTimeout(saveT);saveT=setTimeout(save,800)};
async function closeEditor(fromPop){clearTimeout(saveT);await save();$('noteEd').hidden=true;document.body.classList.remove('ne-open');setPanel('');stopRec();E=null;const wasPushed=pushed;pushed=false;if(wasPushed&&!fromPop)history.back();render()}
window.addEventListener('popstate',()=>{if(!$('drawEd').hidden){$('drawEd').hidden=true;history.pushState({ne:1},'');return}if(E&&!$('noteEd').hidden)closeEditor(true)});
$('neBack').onclick=()=>closeEditor(false);
$('neTitle').addEventListener('input',touch);
ED().addEventListener('input',()=>{if(!ED().textContent.replace(/\u200b/g,'').trim()&&!ED().querySelector('img,table,.chk'))ED().innerHTML='';touch()});
$('neUndo').onclick=()=>{focusBody();document.execCommand('undo');touch()};$('neRedo').onclick=()=>{focusBody();document.execCommand('redo');touch()};
function saveRange(){const s=getSelection();if(s.rangeCount&&ED().contains(s.anchorNode))lastRange=s.getRangeAt(0).cloneRange()}
function focusBody(){ED().focus({preventScroll:true});if(lastRange){const s=getSelection();s.removeAllRanges();s.addRange(lastRange)}}
const cmd=(c,v)=>{focusBody();document.execCommand(c,false,v);saveRange();touch();fmtState()};
const ins=html=>{focusBody();document.execCommand('insertHTML',false,html);saveRange();touch()};
document.addEventListener('selectionchange',()=>{if(E){saveRange();fmtState()}});
function fmtState(){if(panel!=='fmt')return;['bold','italic','underline','strikeThrough','justifyLeft','justifyCenter','justifyRight'].forEach(c=>{const b=document.querySelector(`#nePanel [data-c="${c}"]`);if(b){let on=false;try{on=document.queryCommandState(c)}catch(e){}b.classList.toggle('on',on)}})}
function caretTo(el,end){const r=document.createRange();r.selectNodeContents(el);r.collapse(!end);const s=getSelection();s.removeAllRanges();s.addRange(r);lastRange=r.cloneRange()}
ED().addEventListener('keydown',e=>{if(e.key!=='Enter')return;const s=getSelection();let n=s.anchorNode;const c=n&&(n.nodeType===1?n:n.parentElement).closest('.chk');if(!c)return;e.preventDefault();
 if(!c.textContent.replace(/\u200b/g,'').trim()){const d=document.createElement('div');d.innerHTML='<br>';c.replaceWith(d);caretTo(d,false)}
 else{const nc=document.createElement('div');nc.className='chk';nc.innerHTML='<span class="cb" contenteditable="false"></span>\u200b';c.after(nc);caretTo(nc,true)}touch()});
ED().addEventListener('click',e=>{const cb=e.target.closest('.cb');if(cb){cb.parentElement.classList.toggle('done');touch()}});
ED().addEventListener('paste',e=>{e.preventDefault();const t=(e.clipboardData||window.clipboardData).getData('text/plain');document.execCommand('insertText',false,t);touch()});
/* dock mengikuti keyboard */
function fixDock(){const v=window.visualViewport;if(!v||$('noteEd').hidden)return;const off=Math.max(0,window.innerHeight-v.height-v.offsetTop);$('neDock').style.transform=`translateY(${-off}px)`}
if(window.visualViewport){visualViewport.addEventListener('resize',fixDock);visualViewport.addEventListener('scroll',fixDock)}

/* ---------- Toolbar & panel ---------- */
const ico=(n,l)=>`<span aria-hidden="true">${svg(n)}</span>`;
const COLS=['#111111','#e5445f','#f28b30','#f2b84b','#2fb386','#4f8ef7','#a56cf0','#8a8f98'],HLS=['#fff2a8','#c9f2d9','#cfe0ff','#ffd3de'];
const PANELS={
 fmt:()=>`<div class="seg4">${[['h1','H1'],['h2','H2'],['h3','H3'],['h4','H4'],['p','Isi']].map(([c,l])=>`<button type="button" data-c="${c}">${l}</button>`).join('')}</div>
<div class="fr"><div class="fgrp">${[['bold','<b>B</b>'],['italic','<i>I</i>'],['underline','<u>U</u>'],['strikeThrough','<s>S</s>']].map(([c,l])=>`<button type="button" data-c="${c}" aria-label="${c}">${l}</button>`).join('')}</div><div class="fgrp"><button type="button" data-c="indent" aria-label="Geser kanan">${svg('indent')}</button><button type="button" data-c="outdent" aria-label="Geser kiri">${svg('outdent')}</button></div></div>
<div class="fr"><div class="fgrp"><button type="button" data-c="insertOrderedList" aria-label="Daftar angka">${svg('ol')}</button><button type="button" data-c="insertUnorderedList" aria-label="Daftar poin">${svg('ul')}</button></div><div class="fgrp"><button type="button" data-c="justifyLeft" aria-label="Rata kiri">${svg('alignl')}</button><button type="button" data-c="justifyCenter" aria-label="Rata tengah">${svg('alignc')}</button><button type="button" data-c="justifyRight" aria-label="Rata kanan">${svg('alignr')}</button></div></div>
<div class="fr"><button type="button" class="wide" data-ne="color"><b style="border:1.5px solid var(--text);border-radius:6px;padding:0 6px;margin-right:8px">A</b>Warna teks &amp; sorot</button></div>`,
 color:()=>`<div class="lbl">Warna teks</div><div class="swr">${COLS.map(c=>`<button type="button" class="sw" style="background:${c}" data-col="${c}" aria-label="Warna ${c}"></button>`).join('')}</div><div class="lbl">Sorot</div><div class="swr">${HLS.map(c=>`<button type="button" class="sw" style="background:${c}" data-hl="${c}" aria-label="Sorot ${c}"></button>`).join('')}<button type="button" class="sw none" data-hl="transparent" aria-label="Tanpa sorot">✕</button></div>`,
 photo:()=>`<div class="fr two"><button type="button" class="wide" data-ph="cam">${svg('camera')}<span>Ambil foto</span></button><button type="button" class="wide" data-ph="sel">${svg('image')}<span>Pilih foto</span></button></div>`,
 table:()=>`<div class="lbl">Baris</div><div class="chipset">${[2,3,4,5,6].map(n=>`<button type="button" class="chip${n===tblR?' on':''}" data-tr="${n}">${n}</button>`).join('')}</div><div class="lbl">Kolom</div><div class="chipset">${[2,3,4,5].map(n=>`<button type="button" class="chip${n===tblC?' on':''}" data-tc="${n}">${n}</button>`).join('')}</div><button class="btn primary full" type="button" data-ne="tblgo">Sisipkan tabel</button>`};
function setPanel(p){panel=(panel===p)?'':p;const P=$('nePanel');P.hidden=!panel;ED().setAttribute('inputmode',panel?'none':'text');document.querySelectorAll('#neBar [data-ne]').forEach(b=>b.classList.toggle('on',b.dataset.ne===panel||(panel==='color'&&b.dataset.ne==='fmt')));if(panel)P.innerHTML=PANELS[panel]();fmtState()}
$('neBar').addEventListener('mousedown',e=>e.preventDefault());$('nePanel').addEventListener('mousedown',e=>{if(!e.target.closest('input'))e.preventDefault()});
$('neBar').onclick=e=>{const b=e.target.closest('[data-ne]');if(!b)return;const k=b.dataset.ne;
 if(k==='fmt'||k==='photo'||k==='table')return setPanel(k);
 if(k==='check'){setPanel('');return ins('<div class="chk"><span class="cb" contenteditable="false"></span>\u200b</div>')}
 if(k==='draw'){setPanel('');return openDraw()}
 if(k==='mic')return dictate()};
$('nePanel').onclick=e=>{const t=e.target;let b;
 if(b=t.closest('[data-c]')){const c=b.dataset.c;if(/^h[1-4]$/.test(c))return cmd('formatBlock','<'+c+'>');if(c==='p')return cmd('formatBlock','<div>');return cmd(c)}
 if(b=t.closest('[data-ne]')){if(b.dataset.ne==='color'){panel='fmt';return setPanel('color')}if(b.dataset.ne==='tblgo'){let h='<table><tbody>';for(let r=0;r<tblR;r++){h+='<tr>'+'<td><br></td>'.repeat(tblC)+'</tr>'}h+='</tbody></table><div><br></div>';setPanel('');return ins(h)}}
 if(b=t.closest('[data-col]'))return cmd('foreColor',b.dataset.col);
 if(b=t.closest('[data-hl]'))return cmd('hiliteColor',b.dataset.hl);
 if(b=t.closest('[data-ph]'))return $(b.dataset.ph==='cam'?'neFileCam':'neFile').click();
 if(b=t.closest('[data-tr]')){tblR=+b.dataset.tr;return setPanel('')||setPanel('table')}
 if(b=t.closest('[data-tc]')){tblC=+b.dataset.tc;return setPanel('')||setPanel('table')}};
async function addPhoto(f){if(!f)return;try{const d=await compressImg(f,900,.65);setPanel('');ins(`<img class="nimg" src="${d}" alt="Foto"><div><br></div>`)}catch(e){flash('Foto tidak bisa dibaca')}}
$('neFile').onchange=async()=>{const f=$('neFile').files[0];$('neFile').value='';await addPhoto(f)};$('neFileCam').onchange=async()=>{const f=$('neFileCam').files[0];$('neFileCam').value='';await addPhoto(f)};
async function shrinkImages(){const im=[...ED().querySelectorAll('img.nimg')];if(!im.length)return flash('Tidak ada foto di catatan ini');for(const el of im){await new Promise(res=>{const i=new Image();i.onload=()=>{const s=Math.min(1,480/Math.max(i.width,i.height)),c=document.createElement('canvas');c.width=Math.max(1,Math.round(i.width*s));c.height=Math.max(1,Math.round(i.height*s));c.getContext('2d').drawImage(i,0,0,c.width,c.height);el.src=c.toDataURL('image/jpeg',.5);res()};i.onerror=res;i.src=el.src})}touch();flash('Foto diperkecil')}
/* dikte suara */
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
function stopRec(){if(rec){try{rec.stop()}catch(e){}rec=null}const m=document.querySelector('#neBar [data-ne=mic]');if(m)m.classList.remove('on')}
function dictate(){if(!SR)return flash('Dikte suara tidak didukung di browser ini');if(rec)return stopRec();try{rec=new SR();rec.lang='id-ID';rec.continuous=true;rec.interimResults=false;
 rec.onresult=ev=>{for(let i=ev.resultIndex;i<ev.results.length;i++)if(ev.results[i].isFinal)ins(ev.results[i][0].transcript+' ')};
 rec.onerror=()=>{flash('Dikte gagal. Cek izin mikrofon dan internet.');stopRec()};rec.onend=()=>{const m=document.querySelector('#neBar [data-ne=mic]');if(m)m.classList.remove('on');rec=null};
 rec.start();document.querySelector('#neBar [data-ne=mic]').classList.add('on');flash('Mendengarkan… ketuk mic lagi untuk berhenti')}catch(e){rec=null;flash('Dikte suara tidak bisa dimulai')}}

/* ---------- Menu catatan ---------- */
const NCOL={0:'Putih',y:'Kuning',b:'Biru',g:'Hijau',p:'Merah muda',v:'Ungu'};
function menuHTML(bg){const n=E.n;return `<div class="nm-tiles"><button type="button" data-nm="pin" class="${n.pin?'on':''}">${svg('pin')}<span>${n.pin?'Lepas pin':'Pin'}</span></button><button type="button" data-nm="bg">${svg('shirt')}<span>Latar</span></button><button type="button" data-nm="lock" class="${n.lock?'on':''}">${svg('lock')}<span>${n.lock?'Hapus kunci':'Kunci'}</span></button><button type="button" data-nm="share">${svg('share')}<span>Bagikan</span></button></div>
${bg?`<div class="swr" style="padding:10px 4px">${Object.entries(NCOL).map(([k,l])=>`<button type="button" class="sw bgsw${(n.color||'0')===k?' sel':''}" data-nc="${k}" data-bg="${k}" aria-label="${l}" style="background:var(--nbg)"></button>`).join('')}</div>`:''}
<div class="nm-list"><button type="button" data-nm="rem">${svg('alarm')}<span>Pengingat${n.rem?' · '+whenFull(n.rem):''}</span></button><button type="button" data-nm="shrink">${svg('shrink')}<span>Perkecil foto</span></button><button type="button" data-nm="move">${svg('folder')}<span>Pindah folder${n.folder?' · '+esc(n.folder):''}</span></button><button type="button" data-nm="del" class="danger">${svg('trash')}<span>Hapus</span></button></div>
<small class="muted" style="display:block;padding:10px 6px 2px">Dibuat: ${whenFull(n.created)}</small>`}
function openMenu(bg){if(!E)return;$('nmBox').innerHTML=menuHTML(bg);if(!$('nmDialog').open)$('nmDialog').showModal()}
$('neMenu').onclick=()=>openMenu(false);
$('nmDialog').addEventListener('click',async e=>{const t=e.target;if(t.id==='nmDialog')return $('nmDialog').close();let b;const n=E&&E.n;if(!n)return;
 if(b=t.closest('[data-bg]')){n.color=b.dataset.bg;$('noteEd').dataset.nc=n.color;touch();return openMenu(true)}
 if(!(b=t.closest('[data-nm]')))return;const k=b.dataset.nm;
 if(k==='pin'){n.pin=!n.pin;touch();return openMenu(false)}
 if(k==='bg')return openMenu(true);
 if(k==='share'){$('nmDialog').close();if(n.lock&&!E.key)return;const text=($('neTitle').value?$('neTitle').value+'\n':'')+textOf(ED().innerHTML);if(navigator.share){try{await navigator.share({title:$('neTitle').value||'Catatan',text})}catch(e){}}else{try{await navigator.clipboard.writeText(text);flash('Disalin ke clipboard')}catch(e){flash('Tidak bisa membagikan')}}return}
 if(k==='lock'){$('nmDialog').close();if(n.lock){if(confirm('Hapus kunci PIN dari catatan ini?')){n.lock=null;E.key=null;clearTimeout(saveT);await save();flash('Kunci dihapus')}return}
  const pin=await askPin('Atur PIN catatan (4-8 angka)',true);if(pin==null)return;const salt=crypto.getRandomValues(new Uint8Array(16));E.key=await deriveKey(pin,salt);n.lock={s:b64(salt),i:'',d:''};clearTimeout(saveT);await save();flash('Catatan dikunci. Jangan lupa PIN-nya.');return}
 if(k==='rem'){$('nmDialog').close();$('rnIn').value=n.rem||'';$('rnDialog').showModal();return}
 if(k==='shrink'){$('nmDialog').close();return shrinkImages()}
 if(k==='move'){$('nmDialog').close();const items=['Tanpa folder',...FD()];return pickFrom('Pindah ke folder',items,i=>{n.folder=i?FD()[i-1]:'';touch();flash('Dipindahkan')})}
 if(k==='del'){$('nmDialog').close();if(confirm('Hapus catatan ini?')){settings.notes=N().filter(x=>x!==n);persist();clearTimeout(saveT);const wasP=pushed;E=null;$('noteEd').hidden=true;document.body.classList.remove('ne-open');setPanel('');pushed=false;if(wasP)history.back();render()}}});
$('rnOk').onclick=()=>{const v=$('rnIn').value;if(E){E.n.rem=v||'';E.n.remSeen=!v||new Date(v)<=new Date()?true:false;touch()}$('rnDialog').close();flash(v?'Pengingat disimpan':'Pengingat dihapus')};
$('rnDel').onclick=()=>{if(E){E.n.rem='';E.n.remSeen=false;touch()}$('rnDialog').close();flash('Pengingat dihapus')};
function pickFrom(title,items,cb){$('pkTitle').textContent=title;$('pkList').innerHTML=items.map((t,i)=>`<button type="button" class="pk-row" data-i="${i}"><span>${esc(t)}</span><i></i></button>`).join('');$('pkDialog')._cb=cb;$('pkDialog')._sel=null;$('pkDialog').showModal()}
const oldPk=$('pkList').onclick;
$('pkList').onclick=e=>{const d=$('pkDialog');if(d._cb){const b=e.target.closest('[data-i]');if(!b)return;const cb=d._cb;d._cb=null;d.close();cb(+b.dataset.i);return}if(oldPk)oldPk(e)};
$('pkDialog').addEventListener('close',()=>{$('pkDialog')._cb=null});

/* ---------- Gambar ---------- */
let dc,dx,tool='pen',dcol='#111111',snaps=[],redo=[],base=null,pts=[],drawing=false,dirtyDraw=false,DPR=1;
const TOOLS={pencil:{w:2,a:.9},pen:{w:4.5,a:1},hl:{w:20,a:.35},eraser:{w:26,a:1}};
const DCOLS=['#111111','#e5445f','#f28b30','#f2b84b','#2fb386','#4f8ef7','#a56cf0','#ffffff'];
function openDraw(){$('drawEd').hidden=false;history.pushState({ne:1},'');dc=$('drawCv');const box=$('drawBox'),w=box.clientWidth,h=box.clientHeight;DPR=Math.min(window.devicePixelRatio||1,2);dc.width=Math.round(w*DPR);dc.height=Math.round(h*DPR);dc.style.width=w+'px';dc.style.height=h+'px';dx=dc.getContext('2d');dx.lineCap='round';dx.lineJoin='round';snaps=[];redo=[];dirtyDraw=false;drawUi()}
function drawUi(){$('drawTools').innerHTML=[['pencil','✏️','Pensil'],['pen','🖊️','Pena'],['hl','🖍️','Stabilo'],['eraser','🧽','Penghapus']].map(([k,e,l])=>`<button type="button" class="dt${tool===k?' on':''}" data-t="${k}" aria-label="${l}">${e}<small>${l}</small></button>`).join('');$('drawCols').innerHTML=DCOLS.map(c=>`<button type="button" class="sw${dcol===c?' sel':''}" data-dc="${c}" style="background:${c}" aria-label="Warna ${c}"></button>`).join('');$('drawUndo').disabled=!snaps.length;$('drawRedo').disabled=!redo.length}
const snap=()=>dx.getImageData(0,0,dc.width,dc.height);
function strokePath(){const T=TOOLS[tool];dx.save();dx.globalCompositeOperation=tool==='eraser'?'destination-out':'source-over';dx.globalAlpha=T.a;dx.strokeStyle=dcol;dx.fillStyle=dcol;dx.lineWidth=T.w*DPR;dx.beginPath();if(pts.length===1){dx.arc(pts[0][0],pts[0][1],T.w*DPR/2,0,7);dx.fill()}else{dx.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length-1;i++){const mx=(pts[i][0]+pts[i+1][0])/2,my=(pts[i][1]+pts[i+1][1])/2;dx.quadraticCurveTo(pts[i][0],pts[i][1],mx,my)}const l=pts[pts.length-1];dx.lineTo(l[0],l[1]);dx.stroke()}dx.restore()}
const pos=e=>{const r=dc.getBoundingClientRect();return[(e.clientX-r.left)*DPR,(e.clientY-r.top)*DPR]};
function pdown(e){e.preventDefault();dc.setPointerCapture&&dc.setPointerCapture(e.pointerId);snaps.push(snap());if(snaps.length>8)snaps.shift();redo=[];base=snap();pts=[pos(e)];drawing=true;dirtyDraw=true;strokePath();drawUi()}
function pmove(e){if(!drawing)return;e.preventDefault();pts.push(pos(e));if(tool==='hl'||pts.length>2){dx.putImageData(base,0,0);strokePath()}else strokePath()}
function pup(){drawing=false}
$('drawCv').addEventListener('pointerdown',pdown);$('drawCv').addEventListener('pointermove',pmove);['pointerup','pointercancel','pointerleave'].forEach(t=>$('drawCv').addEventListener(t,pup));
$('drawTools').onclick=e=>{const b=e.target.closest('[data-t]');if(b){tool=b.dataset.t;drawUi()}};
$('drawCols').onclick=e=>{const b=e.target.closest('[data-dc]');if(b){dcol=b.dataset.dc;if(tool==='eraser')tool='pen';drawUi()}};
$('drawUndo').onclick=()=>{if(!snaps.length)return;redo.push(snap());dx.putImageData(snaps.pop(),0,0);drawUi()};
$('drawRedo').onclick=()=>{if(!redo.length)return;snaps.push(snap());dx.putImageData(redo.pop(),0,0);drawUi()};
function closeDraw(){$('drawEd').hidden=true}
$('drawBack').onclick=()=>{if(dirtyDraw&&!confirm('Buang gambar ini?'))return;closeDraw()};
$('drawDone').onclick=()=>{if(!dirtyDraw){closeDraw();return}const s=Math.min(1,900/dc.width),o=document.createElement('canvas');o.width=Math.round(dc.width*s);o.height=Math.round(dc.height*s);const c=o.getContext('2d');c.fillStyle='#ffffff';c.fillRect(0,0,o.width,o.height);c.drawImage(dc,0,0,o.width,o.height);const url=o.toDataURL('image/jpeg',.8);closeDraw();ins(`<img class="nimg" src="${url}" alt="Gambar"><div><br></div>`)};
window._notesTest={get E(){return E},openEditor,save,N};
setTab('diary');
})();
