/* RICO ENGLISH engine - offline, tanpa API. Data tersimpan di settings.eng (ikut Backup). */
(()=>{
'use strict';
const LV=ENG_LV,LVN={A1:'Pemula',A2:'Dasar',B1:'Menengah',B2:'Menengah Atas',C1:'Mahir'};
const LVD={A1:'Bisa memahami dan memakai ungkapan sehari-hari yang sangat dasar.',A2:'Bisa membahas hal rutin dan kebutuhan langsung dengan kalimat sederhana.',B1:'Bisa menangani situasi umum saat bepergian serta menjelaskan pengalaman dan rencana.',B2:'Bisa berinteraksi cukup lancar dan menulis teks yang jelas tentang banyak topik.',C1:'Bisa memakai bahasa secara fleksibel dan tepat untuk keperluan akademik maupun profesional.'};
const RANKS=[[0,'Pemula','🌱'],[100,'Penjelajah','🧭'],[300,'Pelajar','📘'],[700,'Pembicara','💬'],[1500,'Ahli','⭐'],[3000,'Master','🏆']];
const GOAL=50,INT=[0,1,2,4,8,16];
const Q=(q,o,a,e)=>({q,o:o.split('|'),a,e});
const VOC={};LV.forEach(l=>VOC[l]=ENG_VOCAB[l].trim().split('\n').map(s=>{const p=s.split('|');return{w:p[0].trim(),m:p[1].trim(),x:(p[2]||'').trim(),l}}));
const TESTQ={};LV.forEach(l=>TESTQ[l]=ENG_TEST[l].map(a=>Q(...a)));
const GR=ENG_GRAM.map(g=>({...g,q:g.q.map(a=>Q(...a))}));
const TOP=ENG_TOPICS.map(([t,l,k,p])=>({t,l,k:k.split(';').map(s=>s.split('|')),p}));
const E=()=>{const s=settings;if(!s.eng)s.eng={xp:0,streak:0,last:'',level:null,vocab:{},lessons:{},tests:[],daily:{},day:{}};return s.eng};
const addDays=(ds,n)=>{const d=new Date(ds+'T00:00:00');d.setDate(d.getDate()+n);return fmtDate(d)};
const D=()=>{const e=E(),t=today();return e.day[t]||(e.day[t]={xp:0,words:0,quiz:0,checks:0})};
const streak=()=>{const e=E(),t=today();return e.last===t||e.last===addDays(t,-1)?e.streak:0};
function toast(t){let el=document.getElementById('toast');if(!el){el=document.createElement('div');el.id='toast';document.body.appendChild(el)}el.textContent=t;el.classList.add('show');clearTimeout(toast.t);toast.t=setTimeout(()=>el.classList.remove('show'),1400)}
function gain(n){const e=E(),t=today();if(e.last!==t){e.streak=e.last===addDays(t,-1)?e.streak+1:1;e.last=t}e.xp+=n;D().xp+=n;persist();toast('+'+n+' XP')}
const rankOf=xp=>{let r=RANKS[0],nx=null;RANKS.forEach((x,i)=>{if(xp>=x[0]){r=x;nx=RANKS[i+1]||null}});return{r,nx}};
function shuf(a,r=Math.random){a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function xmur(s){let h=1779033703^s.length;for(let i=0;i<s.length;i++){h=Math.imul(h^s.charCodeAt(i),3432918353);h=h<<13|h>>>19}return()=>{h=Math.imul(h^(h>>>16),2246822507);h=Math.imul(h^(h>>>13),3266489909);h^=h>>>16;return(h>>>0)/4294967296}}
const prep=(it,r)=>{const s=shuf(it.o.map((t,i)=>({t,c:i===it.a})),r);return{q:it.q,o:s.map(x=>x.t),a:s.findIndex(x=>x.c),e:it.e,w:it.w,l:it.l}};
function vq(w,r){const pick=shuf(VOC[w.l].filter(x=>x!==w),r).slice(0,3);if(r()<.4)return prep({q:`Kata Inggris yang berarti “${w.m}”?`,o:[w.w,...pick.map(x=>x.w)],a:0,e:`${w.m} = ${w.w}. Contoh: ${w.x}`,w:w.w},r);return prep({q:`Apa arti dari “${w.w}”?`,o:[w.m,...pick.map(x=>x.m)],a:0,e:`${w.w} = ${w.m}. Contoh: ${w.x}`,w:w.w},r)}
function srs(w,ok){const v=E().vocab,o=v[w]||(v[w]={b:0,d:today(),s:0});o.s++;if(ok){o.b=Math.min(5,o.b+1);o.d=addDays(today(),INT[o.b])}else{o.b=0;o.d=today()}}
const mast=l=>VOC[l].filter(w=>(E().vocab[w.w]||{b:0}).b>=3).length;
const lessonsOf=l=>GR.filter(g=>g.lv===l);
const lessonDone=g=>((E().lessons[g.id]||{}).best||0)>=75;
const need=l=>Math.min(60,Math.ceil(VOC[l].length*.8));
const ready=i=>mast(LV[i])>=need(LV[i])&&lessonsOf(LV[i]).every(lessonDone);
const lvProg=i=>{const l=LV[i];return Math.round((Math.min(1,mast(l)/need(l))+lessonsOf(l).filter(lessonDone).length/lessonsOf(l).length)/2*100)};

/* ---------- Pengecek kalimat (berbasis aturan) ---------- */
const IRR_PP={went:'gone',ate:'eaten',saw:'seen',did:'done',came:'come',took:'taken',gave:'given',wrote:'written',began:'begun',drank:'drunk',ran:'run',broke:'broken',spoke:'spoken',forgot:'forgotten',chose:'chosen',drove:'driven',flew:'flown',wore:'worn',rode:'ridden',woke:'woken',stole:'stolen',fell:'fallen',knew:'known',grew:'grown',threw:'thrown'};
const IRR_BASE={went:'go',ate:'eat',saw:'see',came:'come',took:'take',gave:'give',wrote:'write',bought:'buy',made:'make',had:'have',got:'get',did:'do',knew:'know',thought:'think',said:'say',told:'tell',found:'find',left:'leave',met:'meet',ran:'run',spoke:'speak',forgot:'forget',drank:'drink',began:'begin',sold:'sell',paid:'pay',brought:'bring',felt:'feel',lost:'lose',taught:'teach',sat:'sit',slept:'sleep',drove:'drive',wore:'wear',sang:'sing',swam:'swim',read:'read'};
const PAST={};Object.entries(IRR_BASE).forEach(([p,b])=>{if(!PAST[b]||p!=='had'&&p!=='did')PAST[b]=p});PAST.have='had';PAST.do='did';PAST.read='read';
const WRONG_PAST={teached:'taught',buyed:'bought',goed:'went',eated:'ate',thinked:'thought',maked:'made',taked:'took',gived:'gave',comed:'came',writed:'wrote',knowed:'knew',getted:'got',runned:'ran',speaked:'spoke',bringed:'brought',catched:'caught',falled:'fell',feeled:'felt',payed:'paid',losed:'lost',sleeped:'slept',drived:'drove',builded:'built',finded:'found',telled:'told',leaved:'left',meeted:'met',sended:'sent',spended:'spent',standed:'stood',drinked:'drank',swimmed:'swam',singed:'sang',flied:'flew'};
const EDV=/^(liked|loved|used|lived|moved|changed|decided|arrived|danced|closed|invited|received|hoped|named|shared|smiled|saved|raced)$/;
const REGP='played|watched|worked|studied|visited|talked|walked|cooked|cleaned|called|asked|helped|looked|liked|loved|wanted|needed|started|finished|opened|closed|listened|stayed|lived|used|learned|moved|changed|decided|enjoyed|answered|invited|arrived|returned|waited|washed|painted|danced|climbed|jumped|carried|tried';
const regBase=w=>/ied$/.test(w)?w.slice(0,-3)+'y':EDV.test(w)?w.slice(0,-1):w.slice(0,-2);
const pastOf=v=>PAST[v]||(/e$/.test(v)?v+'d':/[^aeiou]y$/.test(v)?v.slice(0,-1)+'ied':v+'ed');
const third=v=>v==='have'?'has':v==='go'?'goes':v==='do'?'does':/(s|sh|ch|x|z|o)$/.test(v)?v+'es':/[^aeiou]y$/.test(v)?v.slice(0,-1)+'ies':v+'s';
const base3=v=>v==='has'?'have':v==='goes'?'go':v==='does'?'do':/ies$/.test(v)?v.slice(0,-3)+'y':/(ches|shes|sses|xes|zes|oes)$/.test(v)?v.slice(0,-2):v.slice(0,-1);
const DBL=/^(run|sit|stop|get|swim|cut|put|plan|shop|chat|begin|win)$/;
const ing=v=>v==='be'?'being':/ie$/.test(v)?v.slice(0,-2)+'ying':/[^e]e$/.test(v)?v.slice(0,-1)+'ing':DBL.test(v)?v+v.slice(-1)+'ing':v+'ing';
const cs=(o,n)=>o&&o[0]!==o[0].toLowerCase()?n[0].toUpperCase()+n.slice(1):n;
const AUX="do|does|did|will|would|can|could|should|must|may|might|shall|won't|can't|don't|doesn't|didn't|wouldn't|couldn't|shouldn't";
const VB='go|eat|play|work|like|want|need|live|study|watch|speak|know|have|do|make|take|come|get|see|read|write|love|hate|drink|run|walk|buy|sell|teach|learn|think|help|use|start|finish|open|close|cook|clean|call|ask|say|tell|visit|sleep|drive|wear|pay|bring|give|find|feel|stay|leave|meet|sing|swim|travel|ride|enjoy|talk|look|try';
const SG='goes|has|eats|plays|works|likes|wants|needs|lives|studies|watches|speaks|knows|does|makes|takes|comes|gets|sees|reads|writes|loves|hates|drinks|runs|walks|buys|sells|teaches|learns|thinks|helps|uses|starts|finishes|opens|closes|cooks|cleans|calls';
const IK=Object.keys(IRR_BASE).filter(k=>k!=='read').join('|'),PPK=Object.keys(IRR_PP).join('|');
const R=(re,f,w,tip,sub)=>({r:re,f,w,tip,sub});
const MARK=/\b(yesterday|last\s+(?:night|week|month|year|weekend|summer)|(?:\d+|a|an|one|two|three|four|five|six|seven|eight|nine|ten|few|several)\s+(?:days?|weeks?|months?|years?|hours?)\s+ago)\b/i,BLOCK=/\b(will|going to|would|should|can|could|did|was|were|had|used to|every|usually|always|often|never|sometimes)\b/i;
let PUSH=()=>{};
const NP='person|friend|student|book|car|child|man|woman|thing|day|year|house|sister|brother|cousin|teacher|apple|dog|cat|room|week|month|hour|minute|city|country|language|problem|question|idea|boy|girl|kid|bag|phone|class|bus|box|dish|story|baby|party';
const plural=n=>PL[n]||(/[^aeiou]y$/.test(n)?n.slice(0,-1)+'ies':/(s|sh|ch|x)$/.test(n)?n+'es':n+'s');
const PL={person:'people',child:'children',man:'men',woman:'women'};
const RULES=[
R(/\b(dont|doesnt|didnt|cant|wont|isnt|arent|wasnt|werent|havent|hasnt|couldnt|shouldnt|wouldnt|im|ive|youre|theyre|thats|whats)\b/gi,m=>cs(m,({dont:"don't",doesnt:"doesn't",didnt:"didn't",cant:"can't",wont:"won't",isnt:"isn't",arent:"aren't",wasnt:"wasn't",werent:"weren't",havent:"haven't",hasnt:"hasn't",couldnt:"couldn't",shouldnt:"shouldn't",wouldnt:"wouldn't",im:"I'm",ive:"I've",youre:"you're",theyre:"they're",thats:"that's",whats:"what's"})[m.toLowerCase()]),'Singkatan membutuhkan apostrof.'),
R(/[^.!?\n]+/g,sen=>{if(!MARK.test(sen)||BLOCK.test(sen))return sen;return sen.replace(new RegExp(`\\b(I|we|they|he|she|it|you|and|then|but)\\s+(${VB})\\b`,'gi'),(m,a,v)=>{const r=`${a} ${pastOf(v.toLowerCase())}`;PUSH(m,r,'Ada keterangan waktu lampau, jadi gunakan Past Simple (V2).');return r})},'',false,true),
R(new RegExp(`\\b(have|has|had|haven['’]t|hasn['’]t|hadn['’]t)\\s+(${PPK})\\b`,'gi'),(m,a,v)=>`${a} ${IRR_PP[v.toLowerCase()]}`,'Setelah have/has/had dipakai past participle (V3), bukan bentuk V2.'),
R(new RegExp(`\\b(did(?:n['’]t| not)?)\\s+((?:i|you|he|she|it|we|they)\\s+)?(${IK}|${REGP})\\b`,'gi'),(m,d,s,v)=>{const w=v.toLowerCase();return`${d} ${s||''}${IRR_BASE[w]||regBase(w)}`},'Setelah did/didn’t dipakai kata kerja dasar (V1).'),
R(new RegExp(`\\b(does(?:n['’]t| not)?)\\s+((?:he|she|it)\\s+)?(${SG})\\b`,'gi'),(m,d,s,v)=>`${d} ${s||''}${base3(v.toLowerCase())}`,'Setelah does/doesn’t dipakai kata kerja dasar tanpa -s.'),
R(new RegExp(`\\b(can|could|will|would|should|must|may|might)\\s+(${SG}|${IK})\\b`,'gi'),(m,a,v)=>{const w=v.toLowerCase();return`${a} ${IRR_BASE[w]||base3(w)}`},'Setelah modal (can, will, should...) dipakai kata kerja dasar.'),
R(/\b(can|could|will|would|should|must|may|might|shall|cannot|can['’]t)\s+to\b/gi,(m,a)=>a,'Setelah modal tidak memakai “to”.'),
R(new RegExp(`\\b(?:(${AUX})\\s+)?(my|your|his|her|our|the)\\s+(brother|sister|friend|mother|father|mom|dad|teacher|boss|cat|dog|wife|husband|son|daughter)\\s+(${VB})\\b`,'gi'),(m,a,d,n,v)=>a?m:`${d} ${n} ${third(v.toLowerCase())}`,'Subjek tunggal (he/she/it) memakai kata kerja + s/es pada present simple.'),
R(new RegExp(`\\b(?:(${AUX})\\s+)?(he|she|it)\\s+(${VB})\\b`,'gi'),(m,a,s,v)=>a?m:`${s} ${third(v.toLowerCase())}`,'He/she/it memakai kata kerja + s/es pada present simple.'),
R(new RegExp(`\\b(?:(${AUX})\\s+)?(I|we|you|they)\\s+(${SG})\\b`,'gi'),(m,a,s,v)=>a?m:`${s} ${base3(v.toLowerCase())}`,'I/we/you/they memakai kata kerja dasar tanpa -s.'),
R(/\b(he|she|it)\s+(don['’]t|do not)\b/gi,(m,s,n)=>`${s} ${/not/i.test(n)?'does not':"doesn't"}`,'He/she/it memakai doesn’t, bukan don’t.'),
R(/\b(I|we|you|they)\s+doesn['’]t\b/gi,(m,s)=>`${s} don't`,'I/we/you/they memakai don’t, bukan doesn’t.'),
R(/\bI\s+(is|are)\b/g,()=>'I am','Subjek I memakai am.'),
R(/\b(he|she|it)\s+(am|are)\b/gi,(m,s)=>`${s} is`,'He/she/it memakai is.'),
R(/\b(we|you|they)\s+(is|am)\b/gi,(m,s)=>`${s} are`,'We/you/they memakai are.'),
R(new RegExp(`\\bif\\s+(I|we|they|he|she|it)\\s+will\\s+(${VB})\\b`,'gi'),(m,sj,v)=>`if ${sj} ${/^(he|she|it)$/i.test(sj)?third(v.toLowerCase()):v.toLowerCase()}`,'Setelah if pada pengandaian nyata gunakan present simple, bukan will.'),
R(/\b(we|you|they)\s+was\b/gi,(m,s)=>`${s} were`,'We/you/they memakai were di masa lampau.'),
R(/\b(people|children|men|women)\s+(is|was)\b/gi,(m,s,b)=>`${s} ${b.toLowerCase()==='is'?'are':'were'}`,'People, children, men, women adalah jamak.'),
R(/\bthere\s+is\s+(two|three|four|five|six|seven|eight|nine|ten|many|several|few|[2-9]\d*)\b/gi,(m,n)=>`there are ${n}`,'Untuk jamak gunakan there are.'),
R(/\bthere\s+are\s+(a|an|one|much)\b/gi,(m,n)=>`there is ${n}`,'Untuk tunggal atau tak terhitung gunakan there is.'),
R(/\b(I|we|you|they)\s+(am|are)\s+agree\b/gi,(m,s)=>`${s} agree`,'Agree adalah kata kerja, bukan kata sifat: I agree, bukan I am agree.'),
R(/\b(he|she|it)\s+is\s+agree\b/gi,(m,s)=>`${s} agrees`,'Agree adalah kata kerja: she agrees.'),
R(/\bI['’]m\s+agree\b/gi,()=>'I agree','Agree adalah kata kerja: I agree.'),
R(/\b(I|we|they|he|she|you)\s+(have|has)\s+(\d{1,3})\s+years?\s+old\b/gi,(m,s,h,n)=>`${s} ${/^i$/i.test(s)?'am':/^(he|she)$/i.test(s)?'is':'are'} ${n} years old`,'Usia dinyatakan dengan be (am/is/are), bukan have.'),
R(new RegExp(`\\b(am|is|are)\\s+(go|play|study|work|read|write|live|stay|watch|eat|drink|sleep|cook|drive|walk|run|buy|learn|wait|come|talk)\\b`,'gi'),(m,b,v)=>`${b} ${ing(v.toLowerCase())}`,'Be + kata kerja dasar tidak benar. Untuk aksi yang sedang berlangsung pakai V-ing (is going).'),
R(new RegExp(`\\b(${Object.keys(WRONG_PAST).join('|')})\\b`,'gi'),(m)=>cs(m,WRONG_PAST[m.toLowerCase()]),'Kata kerja tak beraturan: bentuk lampaunya berbeda.'),
R(/\bmore\s+(better|cheaper|bigger|smaller|faster|slower|easier|harder|taller|older|younger|happier|worse|nicer|cleaner)\b/gi,(m,a)=>a,'Kata sifat sudah berbentuk comparative, tidak perlu “more”.'),
R(/\bmost\s+(best|biggest|smallest|fastest|cheapest|easiest|hardest|tallest|oldest|youngest|happiest|worst|nicest|cleanest)\b/gi,(m,a)=>a,'Kata sifat sudah berbentuk superlative, tidak perlu “most”.'),
R(/\b(informations|advices|furnitures|equipments|knowledges|homeworks)\b/gi,m=>cs(m,m.toLowerCase().slice(0,-1)),'Kata benda ini tidak terhitung, tidak dijamakkan.'),
R(/\b(a|an)\s+(information|advice|furniture|equipment|homework|knowledge|money|water|rice)\b/gi,(m,a,n)=>cs(a,n),'Kata benda tak terhitung tidak memakai a/an.'),
R(/\bmany\s+(money|water|rice|time|information|advice|homework|traffic|food)\b/gi,(m,n)=>`much ${n}`,'Untuk benda tak terhitung gunakan much, bukan many.'),
R(/\bmuch\s+(people|friends|books|students|things|cars|children|mistakes)\b/gi,(m,n)=>`many ${n}`,'Untuk benda terhitung jamak gunakan many.'),
R(/\bless\s+(people|friends|books|students|cars|mistakes|children)\b/gi,(m,n)=>`fewer ${n}`,'Untuk benda terhitung gunakan fewer, bukan less.'),
R(new RegExp(`\\b(many|several|few|two|three|four|five|these|those)\\s+(${NP})\\b`,'gi'),(m,q,n)=>`${q} ${plural(n.toLowerCase())}`,'Setelah many/several/angka/these/those, kata benda dijamakkan.'),
R(/\b(this|that)\s+(books|friends|people|things|students|cars|children)\b/gi,(m,d,n)=>`${/^this$/i.test(d)?'these':'those'} ${n}`,'This/that untuk tunggal; jamak memakai these/those.'),
R(/\b(childs|mans|womans|foots)\b/gi,m=>({childs:'children',mans:'men',womans:'women',foots:'feet'})[m.toLowerCase()],'Bentuk jamak tak beraturan.'),
R(/\b(one of|each of|some of|many of|most of|all of)\s+(my|the|these|those|our|your)\s+(friend|student|teacher|book|car|brother|sister|colleague|house)\b/gi,(m,a,d,n)=>`${a} ${d} ${n}s`,'Setelah “one of the...” kata benda dijamakkan.'),
R(/\b(everyone|everybody|someone|somebody|nobody|everything|nothing)\s+(have|are|do|were|don['’]t)\b/gi,(m,s,v)=>`${s} ${({have:'has',are:'is',do:'does',were:'was'})[v.toLowerCase()]||"doesn't"}`,'Kata ganti tak tentu (everyone, nobody...) dianggap tunggal.'),
R(/\bdiscuss(es|ed|ing)?\s+about\b/gi,(m,s)=>`discuss${s||''}`,'Discuss tidak memakai about: discuss the plan.'),
R(/\bmention(s|ed|ing)?\s+about\b/gi,(m,s)=>`mention${s||''}`,'Mention tidak memakai about.'),
R(/\bmarr(y|ies)\s+with\b/gi,(m,s)=>`marr${s}`,'Marry tidak memakai with: marry her.'),
R(/\bmarried\s+with\b/gi,()=>'married to','Married to, bukan married with.'),
R(/\b(depend|depends|depended|depending)\s+of\b/gi,(m,v)=>`${v} on`,'Depend on, bukan depend of.'),
R(/\bgood\s+in\b/gi,()=>'good at','Good at, bukan good in.'),
R(/\binterested\s+(on|at|with)\b/gi,()=>'interested in','Interested in, bukan on/at/with.'),
R(/\b(afraid|scared|proud|full|fond)\s+from\b/gi,(m,a)=>`${a} of`,'Gunakan of: afraid of, proud of.'),
R(/\bdifferent\s+with\b/gi,()=>'different from','Different from, bukan different with.'),
R(/\blisten\s+(music|songs?|radio|podcasts?)\b/gi,(m,n)=>`listen to ${n}`,'Listen selalu diikuti to: listen to music.'),
R(/\b(arrive|arrives|arrived|arriving)\s+to\b/gi,(m,v)=>`${v} at`,'Arrive at (tempat) atau arrive in (kota), bukan arrive to.'),
R(/\b(said|say|says)\s+(me|him|her|us|them)\b/gi,(m,v,o)=>`${({said:'told',say:'tell',says:'tells'})[v.toLowerCase()]} ${o}`,'Tell + orang: told me. Say tidak langsung diikuti orang tanpa to.'),
R(/\b(explain|explained|explains|describe|described|describes)\s+(me|him|her|us|them)\b/gi,(m,v,o)=>`${v} to ${o}`,'Explain/describe memakai to + orang: explain to me.'),
R(/\b(return|revert|repeat|combine|merge)\s+(back|again|together)\b/gi,(m,v)=>v,'Kata ini sudah mengandung makna itu, jadi berlebihan.'),
R(/\bvery\s+(like|love|hate|enjoy)\b/gi,(m,v)=>`really ${v}`,'Sebelum kata kerja gunakan really, bukan very.'),
R(/\b(enjoy|enjoys|enjoyed|finish|finished|avoid|avoided|mind|keep|keeps|practice|practiced|suggest|suggests|suggested|consider|considered)\s+to\s+([a-z]+)\b/gi,(m,v,w)=>`${v} ${ing(w.toLowerCase())}`,'Setelah kata kerja ini dipakai V-ing, bukan to + V.'),
R(/\blet['’]?s\s+to\b/gi,()=>"let's",'Let’s langsung diikuti kata kerja dasar.'),
R(/\bsince\s+(\d+\s+(?:years?|months?|weeks?|days?|hours?)|(?:a|an)\s+(?:year|month|week|day|hour))\b(?!\s+ago)/gi,(m,d)=>`for ${d}`,'Since untuk titik waktu (since 2020), for untuk durasi (for 3 years).'),
R(/\bfor\s+((?:19|20)\d\d)\b/gi,(m,y)=>`since ${y}`,'Tahun adalah titik waktu, jadi pakai since.'),
R(/\b(don['’]t|doesn['’]t|didn['’]t|can['’]t|won['’]t|couldn['’]t|wouldn['’]t|haven['’]t|hasn['’]t)(\s+(?:\w+\s+){0,2}?)(nothing|nobody|nowhere|no one)\b/gi,(m,n,mid,w)=>`${n}${mid}${({nothing:'anything',nobody:'anybody',nowhere:'anywhere','no one':'anyone'})[w.toLowerCase()]}`,'Hindari negasi ganda: pakai anything/anybody setelah kata negatif.'),
R(/\bcould\s+of|should\s+of|would\s+of\b/gi,m=>m.split(/\s+/)[0]+' have','Yang benar “could have”, bukan “could of”.'),
R(/\balot\b/gi,m=>cs(m,'a lot'),'A lot ditulis terpisah.'),
R(/\byour\s+welcome\b/gi,m=>cs(m,"you're welcome"),'You’re welcome = kamu dipersilakan (your = milikmu).'),
R(/\byour\s+(a|an|the|going|not|being|right|wrong|so|very)\b/gi,(m,w)=>cs(m,`you're ${w}`),'You’re = you are. Your adalah kata kepunyaan.'),
R(/\bits\s+(a|an|the|not|very|going|been|raining|time|too|so)\b/gi,(m,w)=>cs(m,`it's ${w}`),'It’s = it is. Its adalah kata kepunyaan.'),
R(/\btheir\s+(is|are|was|were)\b/gi,(m,w)=>cs(m,`there ${w}`),'There is/are untuk menyatakan keberadaan.'),
R(/\bthere\s+(car|house|home|friends?|family|names?|parents)\b/gi,(m,w)=>cs(m,`their ${w}`),'Their = milik mereka.'),
R(/(^|[\s(“"])i(?=[\s,!?;:'’)]|\.(?:\s|$)|$)/g,(m,p)=>p+'I','Kata ganti “I” selalu ditulis kapital.'),
R(/\b(a|an)\s+([A-Za-z]+)/g,(m,a,w)=>{if(/^[A-Z]{2,}$/.test(w))return m;const l=w.toLowerCase(),vowel=/^[aeiou]/.test(l)&&!/^(uni|use|usu|uti|eu|one|once|ura|uk\b)/.test(l)||/^(hour|honest|honor|honour|heir)/.test(l),want=vowel?'an':'a';return a.toLowerCase()===want?m:`${cs(a,want)} ${w}`},'Gunakan an sebelum bunyi vokal, a sebelum bunyi konsonan.'),
R(/\b(\w+)\s+\1\b/gi,(m,w)=>/^(had|that)$/i.test(w)?m:w,'Ada kata yang terulang.'),
R(/[ \t]+([,.!?;:])/g,(m,p)=>p,'Tidak ada spasi sebelum tanda baca.'),
R(/([,;:])(?=[A-Za-z])/g,(m,p)=>p+' ','Beri spasi setelah tanda baca.'),
R(/([.!?])(?=[A-Z][a-z])/g,(m,p)=>p+' ','Beri spasi setelah tanda baca.'),
R(/[ \t]{2,}/g,()=>' ','Spasi ganda.'),
R(/(^|[.!?]\s+|\n)([a-z])/g,(m,p,c)=>p+c.toUpperCase(),'Awali kalimat dengan huruf kapital.'),
R(/\b(although|though)\b[^.!?\n]*?,?\s*\bbut\b/gi,()=>true,'Jangan memakai although dan but sekaligus; pilih salah satu.',true),
R(/\b(I\s+am|I['’]m|am)\s+(boring|exciting|interesting|confusing|tiring|annoying|surprising)\b/gi,()=>true,'Untuk perasaan kamu pakai bentuk -ed (I am bored/excited/confused/tired). Bentuk -ing menggambarkan penyebabnya.',true)];
function check(raw){
 let text=raw.replace(/\r/g,''),issues=[],tips=[];
 PUSH=(a,b,w)=>issues.push({a:a.trim(),b:b.trim(),w});
 RULES.forEach(R=>{if(R.tip){text.replace(R.r,(...a)=>{const m=a[0];if(R.f(...a)&&m.length<80&&!tips.some(t=>t.w===R.w))tips.push({a:m.trim(),w:R.w});return m});return}
  text=text.replace(R.r,(...a)=>{const m=a[0],res=R.f(...a);if(res==null||res===m)return m;if(!R.sub&&m.trim()!==String(res).trim())issues.push({a:m.trim(),b:String(res).trim(),w:R.w});return res})});
 const t2=text.trim();if(t2&&!/[.!?”"')]$/.test(t2)){text=text.replace(/\s*$/,'')+'.';issues.push({a:'(akhir teks)',b:'tanda titik/akhir',w:'Akhiri kalimat dengan tanda baca (. ? !).'})}
 const seen=new Set();issues=issues.filter(i=>{const k=i.a+'>'+i.b;if(seen.has(k))return false;seen.add(k);return true});
 const words=(raw.trim().match(/\S+/g)||[]).length;
 return{out:text.trim(),issues,tips,words,score:Math.max(0,100-issues.length*12)}}
window.engCheck=check;

/* ---------- UI ---------- */
const V={view:'home',quiz:null,fc:null,vl:null,gl:null,lesson:null,fix:{text:'',res:null},tfix:{text:'',res:null},toff:0,res:null};
const $e=()=>document.getElementById('engBody');
const nav2=v=>v==='home'||v==='quit'?`data-ea="${v}"`:`data-ea="v" data-v="${v}"`;
const hd=(t,a='home')=>`<div class="subhead"><button class="back" type="button" ${nav2(a)} aria-label="Kembali">${svg('back')}</button><h1>${esc(t)}</h1></div>`;
const sp=(t,l='')=>`<button class="speak" type="button" data-ea="speak" data-t="${esc(t)}" aria-label="Dengarkan">🔊</button>`;
function speak(t){if(!('speechSynthesis' in window)){toast('Suara tidak didukung di perangkat ini');return}speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(t);u.lang='en-US';u.rate=.9;speechSynthesis.speak(u)}
function go2(v){V.view=v;draw();scrollTo({top:0})}
const bar=p=>`<div class="qbar"><i style="width:${p}%"></i></div>`;
function startQuiz(kind,title,qs,meta={}){V.quiz={kind,title,qs,i:0,sel:null,score:0,log:[],meta};go2('quiz')}
const VIEWS={
home(){const e=E(),{r,nx}=rankOf(e.xp),li=e.level,dx=D().xp,pct=nx?Math.round((e.xp-r[0])/(nx[0]-r[0])*100):100,d=D();
 const mis=[['Pelajari 10 kata',d.words>=10,`${Math.min(d.words,10)}/10`],['Selesaikan 1 kuis atau pelajaran',d.quiz>=1,`${Math.min(d.quiz,1)}/1`],['Periksa 1 kalimat',d.checks>=1,`${Math.min(d.checks,1)}/1`]];
 const nxl=li!=null&&li<4?`<div class="panel"><div class="panel-head"><h2>Menuju ${LV[li+1]}</h2><b>${lvProg(li)}%</b></div>${bar(lvProg(li))}${ready(li)?`<button class="btn primary full" data-ea="promote">Naik ke ${LV[li+1]} 🎉</button>`:''}</div>`:'';
 return`<div class="pg-head"><h1>English</h1><span class="badge" style="background:var(--g)">${r[2]} ${r[1]}</span></div>
<div class="eh"><small>Level kamu</small><div class="big">${li==null?'Belum dites':LV[li]+' · '+LVN[LV[li]]}</div><small>${li==null?'Ikuti tes level (±25 soal) agar materi sesuai kemampuanmu.':LVD[LV[li]]}</small>
<div class="row3"><div class="chipw"><b>🔥 ${streak()}</b>hari beruntun</div><div class="chipw"><b>⭐ ${e.xp}</b>total XP</div><div class="chipw"><b>🎯 ${Math.min(dx,GOAL)}/${GOAL}</b>XP hari ini</div></div>
<div class="xpbar"><i style="width:${pct}%"></i></div><small>${nx?`${nx[0]-e.xp} XP lagi menuju ${nx[1]} ${nx[2]}`:'Peringkat tertinggi tercapai'}</small></div>
<button class="btn primary full" style="margin:0 0 12px" data-ea="v" data-v="test">${li==null?'Mulai Tes Level':'Tes Level Ulang'}</button>
<div class="panel"><h2>Misi hari ini</h2>${mis.map(m=>`<div class="mis ${m[1]?'done':''}"><i>${m[1]?'✓':''}</i><span style="flex:1">${m[0]}</span><small class="muted">${m[2]}</small></div>`).join('')}</div>
${wotdHTML()}<div class="tgrid"><button data-ea="v" data-v="vocab"><em>📚</em><b>Vocabulary</b><small>Flashcard &amp; kuis, ${ALLW()} kata</small></button><button data-ea="v" data-v="gram"><em>🧩</em><b>Grammar</b><small>${GR.length} pelajaran + latihan</small></button><button data-ea="v" data-v="fix"><em>✍️</em><b>Perbaiki Kalimat</b><small>Cek &amp; koreksi tulisanmu</small></button><button data-ea="v" data-v="topic"><em>💡</em><b>Topik &amp; Soal Harian</b><small>Baru setiap hari</small></button><button data-ea="mix"><em>🎲</em><b>Latihan Campuran</b><small>10 soal sesuai levelmu</small></button><button data-ea="v" data-v="prog"><em>📈</em><b>Progres</b><small>Level, kata, riwayat tes</small></button></div>${nxl}`},
test(){const e=E();return`${hd('Tes Level')}<div class="panel"><h2>Ukur level bahasa Inggrismu</h2><p style="margin:0 0 10px">25 soal dari A1 sampai C1. Level kamu adalah blok tertinggi yang lulus.</p><p class="note" style="margin:0">${e.tests.length?`<br>Tes terakhir: ${e.tests[e.tests.length-1].lv} (${e.tests[e.tests.length-1].d}).`:''}</p><button class="btn primary full" data-ea="tstart">Mulai Tes</button></div>`},
quiz(){const q=V.quiz,it=q.qs[q.i],a=q.sel!=null;return`${hd(q.title,'quit')}${bar(q.i/q.qs.length*100)}<small class="muted">Soal ${q.i+1} dari ${q.qs.length}${it.l&&q.kind==='test'?' · Blok '+it.l:''}</small><div class="qtext">${esc(it.q)}</div>${it.o.map((t,i)=>`<button type="button" class="opt ${a?(i===it.a?'ok':i===q.sel?'bad':''):''}" data-ea="ans" data-i="${i}" ${a?'disabled':''}>${esc(t)}</button>`).join('')}${a?`<div class="fb ${q.sel===it.a?'ok':'bad'}"><b>${q.sel===it.a?'Benar! ✅':'Kurang tepat ❌'}</b><br>${esc(it.e||'')}</div><button class="btn primary full" data-ea="next">${q.i+1>=q.qs.length?'Lihat hasil':'Lanjut'}</button>`:''}`},
tresult(){const x=V.res,l=LV[x.lvl];return`${hd('Hasil Tes Level','home')}<div class="eh" style="text-align:center"><small>Level kamu sekarang</small><div class="big" style="font-size:44px">${l}</div><b>${LVN[l]}</b><p style="margin:8px 0 0;font-size:13px">${LVD[l]}</p></div><div class="panel"><h2>Rincian per blok</h2>${x.per.map(p=>`<div class="prog"><b>${p.l}</b>${bar(p.n?p.c/p.n*100:0)}<span>${p.n?p.c+'/'+p.n:'—'}</span></div>`).join('')}</div><button class="btn primary full" data-ea="learn">Mulai belajar di ${l}</button><button class="btn full" data-ea="home">Ke beranda English</button>`},
qresult(){const q=V.quiz,t=q.log.length,wr=q.log.filter(x=>!x.ok);return`${hd('Hasil','home')}<div class="eh" style="text-align:center"><div class="big" style="font-size:44px">${q.score}/${t}</div><b>${q.score/t>=.8?'Mantap! 🎉':q.score/t>=.5?'Lumayan, terus latihan 💪':'Jangan menyerah, ulangi lagi 🌱'}</b></div>${wr.length?`<div class="panel"><h2>Perlu diperbaiki</h2>${wr.map(x=>`<div class="iss"><b>${esc(x.q)}</b><div>Jawabanmu: <s>${esc(x.pick)}</s> → <b class="g">${esc(x.right)}</b></div><p>${esc(x.e||'')}</p></div>`).join('')}</div>`:'<div class="panel"><b>Semua jawaban benar!</b></div>'}<button class="btn primary full" data-ea="redo">Ulangi</button><button class="btn full" ${nav2(q.back||'home')}>Selesai</button>`},
vocab(){const l=LV[V.vl],e=E(),w=VOC[l],m=mast(l);return`${hd('Vocabulary')}<div class="lvtabs">${LV.map((x,i)=>`<button type="button" class="${i===V.vl?'on':''}" data-ea="vl" data-i="${i}">${x}</button>`).join('')}</div><div class="panel"><div class="panel-head"><h2>Level ${l} · ${LVN[l]}</h2><b>${m}/${w.length}</b></div>${bar(m/w.length*100)}<div class="actions" style="margin-top:12px"><button class="btn primary" data-ea="fcstart">Flashcard</button><button class="btn" data-ea="vquiz">Kuis 10 soal</button></div></div><input id="vSearch" aria-label="Cari kata" placeholder="Cari kata atau arti" value="${esc(V.vs||'')}"><div class="chipset" style="margin:10px 0">${[['all','Semua'],['new','Baru'],['learn','Belajar'],['done','Dikuasai']].map(([k,l])=>`<button type="button" class="chip${(V.vf||'all')===k?' on':''}" data-ea="vf" data-f="${k}">${l}</button>`).join('')}</div><div class="panel" id="vList" style="padding:4px 14px">${vListHTML()}</div>`},
fc(){const f=V.fc,w=VOC[f.l].find(x=>x.w===f.q[f.i]);return`${hd('Flashcard '+f.l,'vocab')}${bar(f.i/f.q.length*100)}<small class="muted">Kartu ${f.i+1} dari ${f.q.length}</small><button class="flash" type="button" data-ea="flip">${f.flip?`<small class="muted">Arti</small><b style="font-size:26px">${esc(w.m)}</b><span style="color:var(--muted)">${esc(w.w)}</span><i style="font-style:normal">“${esc(w.x)}”</i>`:`<small class="muted">Ketuk untuk melihat arti</small><b>${esc(w.w)}</b>`}</button><div class="actions" style="justify-content:center;margin-bottom:12px">${sp(w.w)}${f.flip?sp(w.x):''}</div>${f.flip?`<div class="row2"><button class="btn danger" data-ea="fcagain">Lupa</button><button class="btn primary" data-ea="fcknow">Ingat</button></div>`:''}`},
fcdone(){const f=V.fc;return`${hd('Sesi selesai','vocab')}<div class="eh" style="text-align:center"><div class="big">${f.known} kata diingat</div><small>${f.again} kali lupa, nanti diulang lagi sesuai jadwal.</small></div><button class="btn primary full" data-ea="fcstart">Sesi berikutnya</button><button class="btn full" data-ea="vquiz">Kuis kosakata</button><button class="btn full" data-ea="v" data-v="vocab">Kembali ke daftar</button>`},
gram(){const l=LV[V.gl];return`${hd('Grammar')}<div class="lvtabs">${LV.map((x,i)=>`<button type="button" class="${i===V.gl?'on':''}" data-ea="gl" data-i="${i}">${x}</button>`).join('')}</div><div class="panel">${lessonsOf(l).map(g=>{const o=E().lessons[g.id];return`<button class="row" type="button" data-ea="lesson" data-id="${g.id}"><span><b>${esc(g.t)}</b><small>${o?'Skor terbaik '+o.best+'%':'Belum dicoba'}</small></span>${o&&o.best>=75?'<em class="badge" style="background:var(--g)">Selesai</em>':''}<i class="chev">${svg('chev')}</i></button>`}).join('')}</div>`},
lesson(){const g=GR.find(x=>x.id===V.lesson);return`${hd(g.t,'gram')}<div class="panel"><span class="badge" style="background:var(--g)">${g.lv}</span><ul style="padding-left:18px">${g.n.map(n=>`<li style="margin:7px 0">${esc(n)}</li>`).join('')}</ul><h2 style="margin-top:14px">Contoh</h2>${g.ex.map(x=>`<div class="wl"><span style="color:var(--text)">${esc(x)}</span>${sp(x)}</div>`).join('')}</div><button class="btn primary full" data-ea="lq">Mulai latihan (${g.q.length} soal)</button>`},
fix(){const r=V.fix.res;return`${hd('Perbaiki Kalimat')}<div class="panel"><label for="fixText" style="margin-top:0">Tulis kalimat atau paragraf bahasa Inggris</label><textarea id="fixText">${esc(V.fix.text)}</textarea><div class="actions" style="margin-top:10px"><button class="btn primary" data-ea="fixrun">Periksa</button><button class="btn" data-ea="fixclr">Hapus</button><button class="btn" data-ea="fixex">Contoh salah</button></div></div>${r?fixHTML(r):''}`},
topic(){const t=topicOfDay(),e=E(),done=e.daily[today()];return`${hd('Topik & Soal Harian')}<div class="panel"><div class="panel-head"><h2>${esc(t.t)}</h2><span class="badge" style="background:var(--g)">${t.l}</span></div><p class="note" style="margin-top:0">Kosakata kunci</p>${t.k.map(k=>`<div class="wl"><div><b>${esc(k[0])}</b> <span>${esc(k[1])}</span></div>${sp(k[0])}</div>`).join('')}<p class="note">Pertanyaan menulis</p>${t.p.map(p=>`<p style="margin:6px 0">• ${esc(p)}</p>`).join('')}<textarea id="topicText" placeholder="Jawab dalam bahasa Inggris...">${esc(V.tfix.text)}</textarea><button class="btn primary full" data-ea="topicrun">Periksa jawabanku</button><button class="btn full" data-ea="topicnext">Topik lain</button></div>${V.tfix.res?fixHTML(V.tfix.res):''}<div class="panel"><h2>Soal harian</h2><p class="note" style="margin-top:0">${done!=null?`Hari ini skor ${done}%.`:'Skor ≥ 80% dapat bonus 20 XP.'}</p><button class="btn primary full" style="margin-top:0" data-ea="dq">${done!=null?'Kerjakan lagi':'Mulai soal harian'}</button></div>`},
prog(){const e=E();return`${hd('Progres')}<div class="panel"><h2>Per level</h2>${LV.map((l,i)=>`<div class="prog"><b>${l}</b>${bar(lvProg(i))}<span>${lvProg(i)}%</span></div><p class="note" style="margin:-6px 0 6px 44px">${mast(l)}/${VOC[l].length} kata · ${lessonsOf(l).filter(lessonDone).length}/${lessonsOf(l).length} pelajaran</p>`).join('')}</div><div class="panel"><h2>Riwayat tes level</h2>${e.tests.length?e.tests.slice().reverse().slice(0,8).map(t=>`<div class="wl"><span style="color:var(--text)">${t.d}</span><b>${t.lv}</b></div>`).join(''):'<div class="empty">Belum ada tes.</div>'}</div><button class="btn danger full" data-ea="reset">Reset semua progres English</button>`}};
function vListHTML(){const l=LV[V.vl],ev=E().vocab,q=(V.vs||'').toLowerCase().trim(),f=V.vf||'all';
 const rows=VOC[l].filter(x=>{const o=ev[x.w],st=!o?'new':o.b>=3?'done':'learn';return(f==='all'||f===st)&&(!q||x.w.toLowerCase().includes(q)||x.m.toLowerCase().includes(q))});
 return rows.length?rows.map(x=>{const o=ev[x.w];return`<div class="wl"><div><span class="st ${o?(o.b>=3?'m':'l'):''}"></span><b>${esc(x.w)}</b> <span>${esc(x.m)}</span></div>${sp(x.w)}</div>`}).join(''):'<div class="empty">Tidak ada kata.</div>'}
function wotdHTML(){const li=E().level==null?1:E().level,list=VOC[LV[li]],w=list[Math.floor(Date.now()/864e5)%list.length];return`<div class="panel"><small class="muted">Kata hari ini · ${w.l}</small><div class="panel-head" style="margin-top:4px"><div><b style="font-size:22px">${esc(w.w)}</b><div class="muted">${esc(w.m)}</div></div>${sp(w.w)}</div><p style="margin:8px 0 0">“${esc(w.x)}”</p></div>`}
const ALLW=()=>LV.reduce((s,l)=>s+VOC[l].length,0);
function fixHTML(r){return`<div class="panel"><div class="panel-head"><h2>Hasil</h2><b>${r.issues.length?r.issues.length+' perbaikan':'Tidak ada kesalahan umum'}</b></div><p class="note" style="margin-top:0">${r.words} kata · skor sederhana ${r.score}/100</p><p style="margin:0 0 8px"><b>Versi diperbaiki</b></p><div class="fb ok" style="margin:0 0 10px;white-space:pre-wrap">${esc(r.out)}</div><div class="actions"><button class="speak" data-ea="speak" data-t="${esc(r.out)}">🔊</button><button class="btn small" data-ea="copy" data-t="${esc(r.out)}">Salin</button></div>${r.issues.map(i=>`<div class="iss"><s>${esc(i.a)}</s> → <b class="g">${esc(i.b)}</b><p>${esc(i.w)}</p></div>`).join('')}${r.tips.map(t=>`<div class="iss"><b>💡 Catatan</b> <span class="muted">“${esc(t.a)}”</span><p>${esc(t.w)}</p></div>`).join('')}</div>`}
function topicOfDay(){const li=E().level==null?1:E().level,el=TOP.filter(t=>Math.abs(LV.indexOf(t.l)-li)<=1),a=el.length?el:TOP;return a[(Math.floor(Date.now()/864e5)+V.toff)%a.length]}
function dailyQs(){const r=xmur('daily'+today()),li=E().level==null?1:E().level,L=LV[li],L0=LV[Math.max(0,li-1)];const v=shuf(VOC[L],r).slice(0,2).map(w=>vq(w,r)),g=shuf([...lessonsOf(L),...lessonsOf(L0)].flatMap(x=>x.q),r).slice(0,2).map(x=>prep(x,r)),t=prep(shuf(TESTQ[L],r)[0],r);return[...v,...g,t]}
function mixQs(){const li=E().level==null?1:E().level,L=LV[li],r=Math.random,v=shuf(VOC[L]).slice(0,5).map(w=>vq(w,r)),g=shuf(lessonsOf(L).flatMap(x=>x.q)).slice(0,5).map(x=>prep(x));return shuf([...v,...g])}
function draw(){const b=$e();if(!b)return;b.innerHTML=(VIEWS[V.view]||VIEWS.home)();}
function finish(){const q=V.quiz,t=q.log.length||1,pct=q.score/t;D().quiz++;
 if(q.kind==='test'){const per=LV.map(l=>{const li=LV.indexOf(l),L=q.log.slice(li*5,li*5+5);return{l,n:L.length,c:L.filter(x=>x.ok).length}});let lvl=-1;for(let i=0;i<per.length;i++){if(per[i].n&&per[i].c>=3)lvl=i;else break}const e=E(),first=!e.tests.length;e.level=Math.max(0,lvl);e.tests.push({d:today(),lv:LV[e.level],per:per.map(p=>p.c+'/'+p.n)});if(first)gain(30);persist();V.res={per,lvl:e.level};go2('tresult');return}
 if(q.kind==='lesson'){const o=E().lessons[q.meta.id]||(E().lessons[q.meta.id]={best:0}),b=Math.round(pct*100);o.best=Math.max(o.best,b);if(b>=75&&!o.paid){o.paid=1;gain(25)}persist()}
 if(q.kind==='daily'){const e=E();if(e.daily[today()]==null){e.daily[today()]=Math.round(pct*100);if(pct>=.8)gain(20);persist()}}
 persist();go2('qresult')}
function runCheck(box){const text=V[box].text.trim();if(!text){toast('Tulis dulu kalimatnya');return}V[box].res=check(text);const d=D();if(d.checks<5){d.checks++;gain(15)}else persist();draw()}
const ACT={
 home:()=>go2('home'),
 v:d=>{if(d.v==='vocab'&&V.vl==null)V.vl=E().level==null?0:E().level;if(d.v==='gram'&&V.gl==null)V.gl=E().level==null?0:E().level;go2(d.v)},
 quit:()=>{if(confirm('Keluar dari sesi ini? Jawaban sesi ini tidak disimpan.'))go2(V.quiz.back||'home')},
 tstart:()=>{const qs=[];LV.forEach(l=>shuf(TESTQ[l]).forEach(it=>qs.push(Object.assign(prep(it),{l}))));startQuiz('test','Tes Level',qs,{})},
 ans:d=>{const q=V.quiz,it=q.qs[q.i];if(q.sel!=null)return;q.sel=+d.i;const ok=q.sel===it.a;if(ok){q.score++;gain(q.kind==='test'?5:10)}if(it.w){srs(it.w,ok);persist()}q.log.push({q:it.q,ok,e:it.e,pick:it.o[q.sel],right:it.o[it.a]});draw()},
 next:()=>{const q=V.quiz;q.i++;q.sel=null;let stop=q.i>=q.qs.length;if(!stop&&q.kind==='test'&&q.i%5===0){const b=i=>q.log.slice(i*5,i*5+5).filter(x=>x.ok).length,k=q.i/5-1;if(k>=1&&b(k)<3&&b(k-1)<3)stop=true}if(stop)finish();else draw()},
 redo:()=>{const q=V.quiz;if(q.redo)q.redo();else go2('home')},
 learn:()=>{V.vl=V.gl=E().level;go2('vocab')},
 promote:()=>{const e=E();if(e.level<4&&ready(e.level)){e.level++;persist();toast('Naik ke '+LV[e.level]+' 🎉')}draw()},
 vl:d=>{V.vl=+d.i;draw()},vf:d=>{V.vf=d.f;draw()},gl:d=>{V.gl=+d.i;draw()},
 fcstart:()=>{const l=LV[V.vl],v=E().vocab,t=today(),w=VOC[l],due=w.filter(x=>v[x.w]&&v[x.w].d<=t),nw=w.filter(x=>!v[x.w]);let q=[...shuf(due).slice(0,5),...shuf(nw)].slice(0,10);if(!q.length)q=shuf(w).slice(0,10);V.fc={l,q:q.map(x=>x.w),i:0,flip:false,known:0,again:0,rq:{}};go2('fc')},
 flip:()=>{V.fc.flip=!V.fc.flip;draw()},
 fcknow:()=>{const f=V.fc;srs(f.q[f.i],true);D().words++;f.known++;gain(5);fcNext()},
 fcagain:()=>{const f=V.fc,w=f.q[f.i];srs(w,false);f.again++;if(!f.rq[w]){f.rq[w]=1;f.q.push(w)}persist();fcNext()},
 vquiz:()=>{const l=LV[V.vl],v=E().vocab,r=Math.random,ws=[...VOC[l]].sort((a,b)=>((v[a.w]||{b:0}).b-(v[b.w]||{b:0}).b)||r()-.5).slice(0,10);const mk=()=>{const qs=shuf(ws).map(w=>vq(w,r));startQuiz('vocab','Kuis Vocabulary '+l,qs,{});V.quiz.back='vocab';V.quiz.redo=mk};mk()},
 lesson:d=>{V.lesson=d.id;go2('lesson')},
 lq:()=>{const g=GR.find(x=>x.id===V.lesson),mk=()=>{startQuiz('lesson',g.t,shuf(g.q).map(x=>prep(x)),{id:g.id});V.quiz.back='lesson';V.quiz.redo=mk};mk()},
 fixrun:()=>runCheck('fix'),fixclr:()=>{V.fix={text:'',res:null};draw()},
 fixex:()=>{V.fix.text=['yesterday i go to school and eat a apple.','she dont like coffee but he have two sister','i am agree with you, we was discussing about the informations','if i will see him tomorrow i tell him that he can to come'][Math.floor(Math.random()*4)];V.fix.res=null;draw()},
 topicrun:()=>runCheck('tfix'),
 topicnext:()=>{V.toff++;V.tfix={text:'',res:null};draw()},
 dq:()=>{const mk=()=>{startQuiz('daily','Soal Harian',dailyQs(),{});V.quiz.back='topic';V.quiz.redo=mk};mk()},
 mix:()=>{const mk=()=>{startQuiz('mix','Latihan Campuran',mixQs(),{});V.quiz.back='home';V.quiz.redo=mk};mk()},
 speak:d=>speak(d.t),
 copy:d=>{(navigator.clipboard?navigator.clipboard.writeText(d.t):Promise.reject()).then(()=>toast('Tersalin'),()=>toast('Salin manual dari kotak hasil'))},
 reset:()=>{if(confirm('Hapus semua progres English (XP, level, kata, riwayat)? Tidak bisa dibatalkan.')){delete settings.eng;persist();V.vl=V.gl=null;go2('home')}}};
function fcNext(){const f=V.fc;f.i++;f.flip=false;if(f.i>=f.q.length)go2('fcdone');else draw()}
const eb=$e();if(eb){eb.addEventListener('click',e=>{const a=e.target.closest('[data-ea]');if(a&&ACT[a.dataset.ea])ACT[a.dataset.ea](a.dataset,a)});eb.addEventListener('input',e=>{if(e.target.id==='vSearch'){V.vs=e.target.value;const el=document.getElementById('vList');if(el)el.innerHTML=vListHTML()}if(e.target.id==='fixText')V.fix.text=e.target.value;if(e.target.id==='topicText')V.tfix.text=e.target.value})}
window.renderEnglish=draw;draw();
})();
