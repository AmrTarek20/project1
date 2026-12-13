const $=id=>document.getElementById(id),K='ftms_v1';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const iso=d=>d.toLocaleDateString('sv-SE'),today=()=>iso(new Date()),fdt=s=>s?s.split('-').reverse().join('/'):'—';
const def=()=>({students:[],supervisors:[],places:[],periods:[],assignments:[],attendance:[],evaluations:[],users:[],log:[],depts:['تكنولوجيا التعليم','الإعلام التربوي','التربية الفنية','الاقتصاد المنزلي'],levels:['الأولى','الثانية','الثالثة','الرابعة'],criteria:[{id:1,name:'الالتزام',max:20},{id:2,name:'الأداء العملي',max:30},{id:3,name:'التواصل',max:20}],seq:10});
let D=def(),TK=null,SNAP={},SQ=Promise.resolve(),BUSY=0,me=null;
const nid=(()=>{let c=0;return()=>Date.now()*1000+(c++%1000)})();
const COLS=['students','supervisors','places','periods','assignments','attendance','evaluations','users','log'];
const cfgOf=()=>({depts:D.depts,levels:D.levels,criteria:D.criteria});
const snap=()=>{SNAP={};COLS.forEach(c=>D[c].forEach(x=>SNAP[c+':'+x.id]=JSON.stringify(x)));SNAP.cfg=JSON.stringify(cfgOf())};
async function api(b){const r=await fetch(window.API_URL,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({...b,t:TK})});const j=await r.json();if(j.err==='auth'&&me){toast('انتهت الجلسة، سجّل الدخول مرة أخرى');logout()}return j}
async function loadAll(){const j=await api({a:'load'});if(!j.ok)throw new Error(j.err||'load');COLS.forEach(c=>D[c]=j.data[c]||[]);if(j.data.cfg)Object.assign(D,j.data.cfg);snap()}
function save(){const ops=[],keep=new Set();
COLS.forEach(c=>D[c].forEach(x=>{const k=c+':'+x.id,s=JSON.stringify(x);keep.add(k);if(SNAP[k]!==s)ops.push({c,op:'put',r:JSON.parse(s)})}));
Object.keys(SNAP).forEach(k=>{if(k!=='cfg'&&!keep.has(k)){const[c,id]=k.split(':');ops.push({c,op:'del',id:+id})}});
const body={a:'sync',ops};if(me.role==='admin'&&JSON.stringify(cfgOf())!==SNAP.cfg)body.cfg=cfgOf();
if(!ops.length&&!body.cfg)return;D.users.forEach(u=>delete u.pass);snap();BUSY++;
SQ=SQ.then(()=>api(body)).then(j=>{if(!j.ok&&j.err!=='auth'){toast(j.err||'تعذر الحفظ على الخادم');return loadAll().then(()=>go(PG))}}).catch(()=>toast('تعذر الاتصال بالخادم. تحقق من الإنترنت')).finally(()=>BUSY--)}
async function refresh(){if(BUSY)return toast('جارٍ الحفظ...');try{await loadAll();go(PG);toast('تم تحديث البيانات')}catch(e){toast('تعذر التحديث')}}
setInterval(async()=>{if(!me||BUSY||document.hidden||$('md').style.display==='flex'||PG==='att'||/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName))return;const sg=()=>JSON.stringify(COLS.map(c=>D[c])),b=sg();try{await loadAll();if(sg()!==b)go(PG)}catch(e){}},45000);
const log=(m,c='ac')=>{D.log.push({id:nid(),m,c,t:Date.now()})};
const f=(a,id)=>D[a].find(x=>x.id==id)||{};
const toast=m=>{$('ts').innerHTML=`<span>${esc(m)}</span>`;setTimeout(()=>$('ts').innerHTML='',2600)};
const RL={admin:'مسؤول النظام',student:'طالب',staff:'موظف التدريب',coord:'منسق التدريب',sup:'مشرف'};
const NAV=[['dash','لوحة التحكم','📊'],['students','إدارة الطلاب','🎓'],['places','جهات التدريب','🏫'],['periods','فترات التدريب','🗓️'],['assign','توزيع الطلاب','🔀'],['att','الحضور والغياب','✅'],['eval','التقييمات','📝'],['rep','التقارير','📈'],['set','إعدادات النظام','⚙️']];
const ACC={staff:['dash','students','places','rep','set'],coord:['dash','periods','assign','att','eval','rep'],sup:['dash','att','eval','rep'],student:['dash']};
const TT={dash:'لوحة التحكم',students:'إدارة الطلاب',places:'جهات التدريب',periods:'فترات التدريب',assign:'توزيع الطلاب',att:'الحضور والغياب',eval:'التقييمات وتقارير المشرفين',rep:'التقارير والمؤشرات',set:'إعدادات النظام'};
let PG='dash',cur=null,ST='sup',RP=null;
const grade=p=>p>=90?'ممتاز':p>=80?'جيد جداً':p>=65?'جيد':p>=50?'مقبول':'راسب';
const CL={ok:['نشط','نشطة','حاضر','جارٍ','موزع','ممتاز','جيد جداً','مفعّل'],wn:['مراجعة','متأخر','مكتملة','جيد','مقبول'],er:['غائب','غير موزع','موقوفة','راسب','موقوف'],bl:['مجدول']};
const pl=s=>`<span class="p ${Object.keys(CL).find(k=>CL[k].includes(s))||'mu'}">${esc(s)}</span>`;
const asgSt=a=>{const t=today();return a.start>t?'مجدول':a.end<t?'منتهٍ':'جارٍ'};
const sst=s=>s.status==='نشط'?(D.assignments.some(a=>a.studentId==s.id)?'نشط':'غير موزع'):s.status;
const tb=(h,r)=>`<div class="ow"><table><tr>${h.map(x=>`<th>${x}</th>`).join('')}</tr>${r.length?r.map(x=>`<tr>${x.map(c=>`<td>${c}</td>`).join('')}</tr>`).join(''):`<tr><td colspan="${h.length}" class="mu" style="text-align:center;padding:24px">لا توجد بيانات بعد. ابدأ بإضافة أول سجل.</td></tr>`}</table></div>`;
const myA=()=>D.assignments.filter(a=>me.role!=='sup'||!me.sup||a.supervisorId==me.sup);
async function H(s){try{const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));return[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}catch(e){let h=5381;for(const c of s)h=(h*33^c.charCodeAt(0))>>>0;return'x'+h}}
const okEmail=e=>/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e),okPh=p=>/^[0-9+\- ]{7,15}$/.test(p);
/* ---------- modal ---------- */
function modal(t,body,fn,lbl='حفظ'){$('md').innerHTML=`<div class="mb"><h3>${t}</h3>${body}<div id="err" class="er"></div><div class="bt"><button class="pr" onclick="okc()">${lbl}</button><button onclick="closeM()">إلغاء</button></div></div>`;$('md').style.display='flex';cur=fn}
const closeM=()=>{$('md').style.display='none'};
async function okc(){const r=await cur();if(r)$('err').textContent=r}
function fld(x,v=''){const id='f_'+x.k;let h;
if(x.t==='s')h=`<select id="${id}"><option value="">— اختر —</option>${x.o().map(o=>{const[a,b]=Array.isArray(o)?o:[o,o];return`<option value="${esc(a)}" ${a==v?'selected':''}>${esc(b)}</option>`}).join('')}</select>`;
else if(x.t==='ta')h=`<textarea id="${id}" rows="3">${esc(v)}</textarea>`;
else h=`<input id="${id}" type="${x.t||'text'}" value="${x.t==='file'?'':esc(v)}">`;
return`<label>${x.l}${x.r?' *':''}${h}</label>`}
/* ---------- entities ---------- */
const E={
students:{n:'طالب',f:[{k:'code',l:'الكود (الرقم الجامعي)',r:1,u:1},{k:'name',l:'اسم الطالب',r:1},{k:'dept',l:'القسم',t:'s',o:()=>D.depts,r:1},{k:'level',l:'الفرقة (المستوى)',t:'s',o:()=>D.levels,r:1},{k:'email',l:'البريد الإلكتروني',t:'email'},{k:'phone',l:'رقم الهاتف',t:'tel'},{k:'status',l:'الحالة',t:'s',o:()=>['نشط','مراجعة','مؤرشف'],r:1}],v:v=>v.email&&!okEmail(v.email)?'صيغة البريد الإلكتروني غير صحيحة':v.phone&&!okPh(v.phone)?'رقم الهاتف غير صحيح':''},
supervisors:{n:'مشرف',f:[{k:'code',l:'كود المشرف',r:1,u:1},{k:'name',l:'الاسم',r:1},{k:'email',l:'البريد الإلكتروني',t:'email'},{k:'phone',l:'الهاتف',t:'tel'},{k:'work',l:'جهة العمل / القسم'}],v:v=>v.email&&!okEmail(v.email)?'صيغة البريد الإلكتروني غير صحيحة':v.phone&&!okPh(v.phone)?'رقم الهاتف غير صحيح':''},
places:{n:'جهة تدريب',f:[{k:'name',l:'اسم الجهة',r:1},{k:'type',l:'النوع',t:'s',o:()=>['مدرسة','مؤسسة'],r:1},{k:'address',l:'العنوان'},{k:'contact',l:'المسؤول'},{k:'phone',l:'الهاتف',t:'tel'},{k:'capacity',l:'السعة (عدد الطلاب)',t:'number',r:1},{k:'status',l:'الحالة',t:'s',o:()=>['نشطة','مكتملة','موقوفة'],r:1}],v:v=>!(Number.isInteger(+v.capacity)&&+v.capacity>0)?'السعة يجب أن تكون عددًا صحيحًا موجبًا':v.phone&&!okPh(v.phone)?'رقم الهاتف غير صحيح':'',pre:v=>{v.capacity=+v.capacity}},
periods:{n:'فترة تدريب',f:[{k:'name',l:'اسم الفترة',r:1},{k:'year',l:'العام الدراسي',r:1},{k:'start',l:'تاريخ البداية',t:'date',r:1},{k:'end',l:'تاريخ النهاية',t:'date',r:1},{k:'status',l:'الحالة',t:'s',o:()=>['جارٍ','مجدول','منتهٍ'],r:1}],v:v=>v.end<v.start?'تاريخ النهاية لا يسبق تاريخ البداية':''},
users:{n:'مستخدم',f:[{k:'name',l:'الاسم',r:1},{k:'email',l:'البريد الإلكتروني (اسم المستخدم)',t:'email',r:1,u:1},{k:'password',l:'كلمة المرور (6 أحرف على الأقل)',t:'password'},{k:'role',l:'الدور',t:'s',o:()=>Object.entries(RL).filter(x=>x[0]!=='admin'),r:1},{k:'sup',l:'ربط بمشرف (اختياري)',t:'s',o:()=>D.supervisors.map(s=>[s.id,s.name])},{k:'active',l:'حالة الحساب',t:'s',o:()=>[['1','مفعّل'],['0','موقوف']],r:1}],
v:(v,id)=>{const o=f('users',id);if(!okEmail(v.email))return'صيغة البريد الإلكتروني غير صحيحة';if(!id&&!v.password)return'أدخل كلمة مرور للمستخدم الجديد';if(v.password&&v.password.length<6)return'كلمة المرور أقل من 6 أحرف';if(id&&o.email!==v.email.toLowerCase()&&!v.password)return'أدخل كلمة مرور جديدة عند تغيير البريد';
const ad=D.users.filter(u=>u.role==='admin'&&u.active&&u.id!=id);if(id&&o.role==='admin'&&!ad.length&&(v.role!=='admin'||v.active==='0'))return'لا يمكن إيقاف آخر مسؤول للنظام';return''},
pre:async(v,o)=>{v.email=v.email.toLowerCase();if(v.password)v.pass=v.password;delete v.password;v.active=v.active==='1';if(v.sup)v.sup=+v.sup}}};
function edit(ent,id){const c=E[ent],o={...(id?f(ent,id):{})};if(ent==='users')o.active=id?(o.active?'1':'0'):'1';
modal((id?'تعديل ':'إضافة ')+c.n,c.f.map(x=>fld(x,o[x.k]??'')).join(''),async()=>{const v={};c.f.forEach(x=>v[x.k]=$('f_'+x.k).value.trim());
for(const x of c.f)if(x.r&&!v[x.k])return`الحقل "${x.l}" إلزامي`;
for(const x of c.f)if(x.u&&v[x.k]&&D[ent].some(y=>y.id!=id&&String(y[x.k]).toLowerCase()===v[x.k].toLowerCase()))return`"${x.l}" مسجّل مسبقًا`;
const e=c.v&&c.v(v,id);if(e)return e;const t=id?f(ent,id):{};if(c.pre)await c.pre(v,t);
if(id)Object.assign(t,v);else D[ent].push({id:nid(),...v});
log(`${id?'تم تعديل':'تمت إضافة'} ${c.n}: ${v.name}`);save();closeM();toast('تم الحفظ بنجاح');go(PG)})}
function arch(id){f('students',id).status='مؤرشف';log('تمت أرشفة طالب: '+f('students',id).name,'wn');save();go(PG)}
function del(ent,id){const dep={places:'placeId',periods:'periodId',supervisors:'supervisorId'}[ent];
if(dep&&D.assignments.some(a=>a[dep]==id))return toast('لا يمكن الحذف: السجل مرتبط بتكليفات');
modal('تأكيد الحذف','<p>هل تريد حذف هذا السجل نهائيًا؟</p>',()=>{D[ent]=D[ent].filter(x=>x.id!=id);save();closeM();go(PG)},'حذف')}
const act=(e,id)=>`<button class="sm" onclick="edit('${e}',${id})">تعديل</button>${e==='students'?`<button class="sm" onclick="arch(${id})">أرشفة</button>`:`<button class="sm dn" onclick="del('${e}',${id})">حذف</button>`}`;
/* ---------- auth ---------- */
const LF='<div class="lgl"><div class="logo">ت</div><h2 style="margin:0">منظومة التدريب الميداني</h2><div class="m">إدارة ذكية. متابعة دقيقة. نتائج أوضح</div></div>',LB='<div class="ft">نظام إدارة التدريب الميداني لطلاب كلية التربية النوعية</div>';
function loginUI(msg='',em=''){$('app').innerHTML=`<div class="lg">${LF}<div class="lgr"><h1>مرحباً بعودتك</h1><p class="m">سجّل الدخول للمتابعة وإدارة التدريب الميداني</p><label>البريد الإلكتروني<input id="le" type="email" value="${esc(em)}"></label><label>كلمة المرور<input id="lp" type="password" onkeydown="event.key==='Enter'&&doLogin()"></label><div id="lerr" class="${msg?'ok':'er'}">${esc(msg)}</div><button class="pr" style="width:100%" onclick="doLogin()">تسجيل الدخول</button><p class="m" style="text-align:center">طالب جديد؟ <a href="#" onclick="signUI();return false" style="color:var(--ac);font-weight:700">إنشاء حساب</a></p></div>${LB}</div>`}
async function signUI(){try{const j=await api({a:'cfg'});if(j.cfg)Object.assign(D,j.cfg)}catch(e){}const sl=(id,l,o)=>`<label>${l}<select id="${id}"><option value="">— اختر —</option>${o.map(x=>`<option>${esc(x)}</option>`).join('')}</select></label>`;
$('app').innerHTML=`<div class="lg">${LF}<div class="lgr"><h1>إنشاء حساب طالب</h1><p class="m">أنشئ كلمة مرور خاصة بك، ثم سجّل الدخول</p><label>الاسم<input id="sn"></label><label>الكود (الرقم الجامعي)<input id="sc"></label>${sl('sd','القسم',D.depts)}${sl('sv','الفرقة',D.levels)}<label>البريد الإلكتروني<input id="se" type="email"></label><label>كلمة المرور (6 أحرف على الأقل)<input id="sp" type="password"></label><label>تأكيد كلمة المرور<input id="sq" type="password"></label><div id="lerr" class="er"></div><button class="pr" style="width:100%" onclick="doSignup()">إنشاء الحساب</button><p class="m" style="text-align:center">لديك حساب؟ <a href="#" onclick="loginUI();return false" style="color:var(--ac);font-weight:700">تسجيل الدخول</a></p></div>${LB}</div>`}
async function doSignup(){const g=i=>$(i).value.trim(),x=$('lerr'),e=g('se').toLowerCase(),p=$('sp').value;
if(!g('sn')||!g('sc')||!g('sd')||!g('sv')||!e||!p)return x.textContent='كل الحقول إلزامية';if(!okEmail(e))return x.textContent='صيغة البريد الإلكتروني غير صحيحة';
if(p.length<6)return x.textContent='كلمة المرور أقل من 6 أحرف';if(p!==$('sq').value)return x.textContent='كلمتا المرور غير متطابقتين';
x.textContent='جارٍ إنشاء الحساب...';
try{const j=await api({a:'signup',name:g('sn'),code:g('sc'),dept:g('sd'),level:g('sv'),email:e,pass:p});if(!j.ok)return x.textContent=j.err;loginUI('تم إنشاء الحساب بنجاح. سجّل الدخول الآن.',e)}catch(err){x.textContent='تعذر الاتصال بالخادم. تحقق من الإنترنت'}}
async function doLogin(){const e=$('le').value.trim().toLowerCase(),p=$('lp').value,x=$('lerr');x.className='er';
if(!e||!p)return x.textContent='أدخل البريد الإلكتروني وكلمة المرور';if(!okEmail(e))return x.textContent='صيغة البريد الإلكتروني غير صحيحة';
x.textContent='جارٍ تسجيل الدخول...';
try{const j=await api({a:'login',email:e,pass:p});if(!j.ok)return x.textContent=j.err||'بيانات الدخول غير صحيحة';TK=j.token;me=j.user;await loadAll();
try{sessionStorage.setItem('ftk',TK);sessionStorage.setItem('ftu',JSON.stringify(me))}catch(z){}PG='dash';shell()}catch(err){x.textContent='تعذر الاتصال بالخادم. تحقق من الإنترنت ومن رابط الخادم'}}
function logout(){me=null;TK=null;D=def();try{sessionStorage.clear()}catch(e){}loginUI()}
/* ---------- shell ---------- */
const can=p=>me.role==='admin'||ACC[me.role].includes(p);
function shell(){$('app').innerHTML=`<div class="sh"><nav class="nv"><div class="br"><div class="logo">ت</div><div>نظام التدريب<br><span class="m">الميداني</span></div></div>${NAV.filter(n=>can(n[0])).map(n=>`<a id="n_${n[0]}" onclick="go('${n[0]}')">${n[2]} ${n[1]}</a>`).join('')}<a onclick="logout()">🚪 تسجيل الخروج</a><div class="m" style="margin:14px 8px;color:#8fa3c4">الإصدار التجريبي 1.0</div></nav><main class="mn"><div class="top"><div><h1 id="ttl"></h1><div class="m">إدارة ومتابعة منظومة التدريب الميداني</div></div><div class="usr"><div><b>${esc(me.name)}</b><div class="m">${RL[me.role]} — ${esc(me.email)}</div></div><button onclick="refresh()" title="تحديث البيانات">🔄</button><div class="av">${esc(me.name[0])}</div></div></div><div id="mn"></div></main></div>`;go(PG)}
function go(p){if(!can(p))p='dash';PG=p;document.querySelectorAll('.nv a').forEach(a=>a.classList.toggle('on',a.id==='n_'+p));$('ttl').textContent=TT[p];$('mn').innerHTML=S[p]();if(AF[p])AF[p]();cu()}
const S={},AF={};
/* dashboard */
S.dash=()=>{if(me.role==='student')return stuView();const A=D.attendance,pr=A.length?Math.round(A.filter(a=>a.status==='حاضر').length/A.length*100)+'%':'—';
const days=[...Array(7)].map((_,i)=>{const d=new Date();d.setDate(d.getDate()-6+i);const k=iso(d),r=A.filter(a=>a.date===k);return{n:['الأحد','الإثنين','الثلاثاء','الأربعاء','الخميس','الجمعة','السبت'][d.getDay()],p:r.length?Math.round(r.filter(a=>a.status==='حاضر').length/r.length*100):null}});
const L=D.log.slice(-6).reverse(),cl={ac:'--ac',wn:'--wn',bl:'--bl',ok:'--ok'};
return`<div class="gr"><div class="st"><span class="m">إجمالي الطلاب</span><b>${D.students.length}</b></div><div class="st" style="border-color:var(--bl)"><span class="m">جهات التدريب</span><b>${D.places.length}</b></div><div class="st" style="border-color:var(--wn)"><span class="m">المشرفون</span><b>${D.supervisors.length}</b></div><div class="st" style="border-color:var(--ok)"><span class="m">نسبة الحضور</span><b>${pr}</b></div></div>
<div class="gr" style="grid-template-columns:repeat(auto-fit,minmax(300px,1fr))"><div class="card"><h3>ملخص الحضور خلال الأسبوع</h3><div class="bars">${days.map(d=>`<div><span>${d.p===null?'—':d.p+'%'}</span><i style="height:${d.p||0}%"></i><span class="m">${d.n}</span></div>`).join('')}</div></div>
<div class="card"><h3>آخر التحديثات</h3>${L.length?L.map(l=>`<div style="padding:7px 0;border-bottom:1px solid var(--bd)"><span class="dot" style="background:var(${cl[l.c]||'--ac'})"></span>${esc(l.m)}<div class="m">${new Date(l.t).toLocaleString('ar-EG')}</div></div>`).join(''):'<p class="mu">لا توجد عمليات بعد.</p>'}</div></div>`};
function stuView(){const s=f('students',me.studentId),A=D.assignments.filter(a=>a.studentId==s.id),ids=new Set(A.map(a=>a.id)),at=D.attendance.filter(x=>ids.has(x.asgId)),ev=D.evaluations.filter(e=>ids.has(e.asgId));
return`<div class="card"><h3>بياناتي</h3>${tb(['الاسم','الكود','القسم','الفرقة','البريد','الحالة'],[[esc(s.name||me.name),esc(s.code||'—'),esc(s.dept||'—'),esc(s.level||'—'),esc(s.email||me.email),pl(s.id?sst(s):'مراجعة')]])}</div>
<div class="card"><h3>جهة التدريب والتكليف</h3>${tb(['الفترة','الجهة','المشرف','البداية','النهاية','الحالة'],A.map(a=>[esc(f('periods',a.periodId).name),esc(f('places',a.placeId).name),esc(f('supervisors',a.supervisorId).name),fdt(a.start),fdt(a.end),pl(asgSt(a))]))}</div>
<div class="card"><h3>سجل حضوري</h3>${tb(['التاريخ','الحالة','ملاحظات'],at.map(x=>[fdt(x.date),pl(x.status),esc(x.notes||'—')]))}</div>
<div class="card"><h3>تقييماتي</h3>${tb(['المشرف',...crit().map(c=>esc(c.name)+' (من '+c.max+')'),'الدرجة النهائية','التقدير','ملاحظات'],ev.map(e=>[esc(f('supervisors',e.supId).name),...crit().map(c=>e.scores[c.id]??'—'),e.pct,pl(e.grade),esc(e.notes||'—')]))}</div>`}
/* students */
S.students=()=>`<div class="tb"><button class="pr" onclick="edit('students')">＋ إضافة طالب</button><input id="q" placeholder="ابحث بالاسم أو الكود..." oninput="fS()"><select id="fd" onchange="fS()"><option value="">كل الأقسام</option>${D.depts.map(d=>`<option>${esc(d)}</option>`).join('')}</select></div><div class="card" id="tbl"></div>`;
AF.students=fS;function fS(){const q=$('q').value.trim(),d=$('fd').value,L=D.students.filter(s=>(!q||s.name.includes(q)||s.code.includes(q))&&(!d||s.dept===d));
$('tbl').innerHTML=tb(['الاسم','الكود','القسم','الفرقة','رقم الهاتف','الحالة',''],L.map(s=>[esc(s.name),esc(s.code),esc(s.dept),esc(s.level),esc(s.phone||'—'),pl(sst(s)),act('students',s.id)]))+`<div class="m" style="margin-top:8px">عرض ${L.length} من ${D.students.length} طالب</div>`}
/* places / periods */
S.places=()=>`<div class="tb"><button class="pr" onclick="edit('places')">＋ إضافة جهة تدريب</button></div><div class="card"><h3>قائمة المدارس والمؤسسات التدريبية</h3>${tb(['اسم الجهة','النوع','العنوان','المسؤول','السعة المتاحة','الحالة',''],D.places.map(p=>[esc(p.name),esc(p.type),esc(p.address||'—'),esc(p.contact||'—'),p.capacity-D.assignments.filter(a=>a.placeId==p.id).length+' من '+p.capacity,pl(p.status),act('places',p.id)]))}</div>`;
S.periods=()=>`<div class="tb"><button class="pr" onclick="edit('periods')">＋ إنشاء فترة</button></div><div class="card"><h3>فترات التدريب</h3>${tb(['الفترة','العام الدراسي','البداية','النهاية','الحالة',''],D.periods.map(p=>[esc(p.name),esc(p.year),fdt(p.start),fdt(p.end),pl(p.status),act('periods',p.id)]))}</div>`;
/* assignments */
S.assign=()=>{const act_=D.students.filter(s=>s.status!=='مؤرشف'),ds=new Set(D.assignments.map(a=>a.studentId));
const G={};D.assignments.forEach(a=>{const k=[a.periodId,a.placeId,a.supervisorId,a.start,a.end].join('|');(G[k]=G[k]||{a,n:0,ids:[]}).n++;G[k].ids.push(a.id)});
return`<div class="gr"><div class="st"><span class="m">طلاب تم توزيعهم</span><b>${act_.filter(s=>ds.has(s.id)).length} <small class="m">من ${act_.length}</small></b></div><div class="st" style="border-color:var(--wn)"><span class="m">طلاب بدون توزيع</span><b>${act_.filter(s=>!ds.has(s.id)).length}</b></div><div class="st" style="border-color:var(--bl)"><span class="m">جهات مستخدمة</span><b>${new Set(D.assignments.map(a=>a.placeId)).size} <small class="m">من ${D.places.length}</small></b></div></div>
<div class="tb"><button class="pr" onclick="newAsg()">＋ إنشاء توزيع جديد</button></div><div class="card"><h3>توزيع الطلاب على جهات التدريب</h3>${tb(['الفترة','الجهة التدريبية','المشرف','عدد الطلاب','تاريخ البداية','تاريخ النهاية','الحالة',''],Object.values(G).map(g=>[esc(f('periods',g.a.periodId).name),esc(f('places',g.a.placeId).name),esc(f('supervisors',g.a.supervisorId).name),g.n,fdt(g.a.start),fdt(g.a.end),pl(asgSt(g.a)),`<button class="sm dn" onclick="delG('${g.ids}')">حذف</button>`]))}</div>`};
function delG(ids){ids=ids.split(',').map(Number);if(D.attendance.some(x=>ids.includes(x.asgId))||D.evaluations.some(x=>ids.includes(x.asgId)))return toast('لا يمكن الحذف: توجد سجلات حضور أو تقييم مرتبطة');
modal('تأكيد الحذف','<p>سيتم حذف هذا التوزيع وإعادة الطلاب إلى غير موزعين.</p>',()=>{D.assignments=D.assignments.filter(a=>!ids.includes(a.id));save();closeM();go(PG)},'حذف')}
function newAsg(){const pr=D.periods.filter(p=>p.status!=='منتهٍ'),pc=D.places.filter(p=>p.status==='نشطة');
if(!pr.length||!pc.length||!D.supervisors.length)return toast('أضف فترة تدريب وجهة نشطة ومشرفًا أولًا');
const F=[{k:'period',l:'فترة التدريب',t:'s',r:1,o:()=>pr.map(p=>[p.id,p.name])},{k:'place',l:'جهة التدريب',t:'s',r:1,o:()=>pc.map(p=>[p.id,`${p.name} (متاح ${p.capacity-D.assignments.filter(a=>a.placeId==p.id).length})`])},{k:'sup',l:'المشرف',t:'s',r:1,o:()=>D.supervisors.map(s=>[s.id,s.name])},{k:'start',l:'تاريخ البداية',t:'date',r:1},{k:'end',l:'تاريخ النهاية',t:'date',r:1}];
modal('إنشاء توزيع جديد',F.map(x=>fld(x)).join('')+'<b>الطلاب (غير الموزعين فقط) *</b><div id="stl" class="cb"></div>',()=>{
const v={};F.forEach(x=>v[x.k]=$('f_'+x.k).value);for(const x of F)if(!v[x.k])return`الحقل "${x.l}" إلزامي`;
if(v.end<v.start)return'تاريخ النهاية لا يسبق تاريخ البداية';const ids=[...document.querySelectorAll('#stl input:checked')].map(i=>+i.value);if(!ids.length)return'اختر طالبًا واحدًا على الأقل';
const pl_=f('places',v.place),used=D.assignments.filter(a=>a.placeId==v.place&&a.periodId==v.period).length;
if(used+ids.length>pl_.capacity)return`عدد الطلاب يتجاوز السعة المتاحة (${pl_.capacity-used})`;
if(ids.some(i=>D.assignments.some(a=>a.studentId==i&&a.periodId==v.period)))return'يوجد طالب موزع بالفعل في هذه الفترة';
ids.forEach(i=>D.assignments.push({id:nid(),studentId:i,placeId:+v.place,periodId:+v.period,supervisorId:+v.sup,start:v.start,end:v.end,date:today()}));
log(`تم توزيع ${ids.length} طالبًا على ${pl_.name}`);save();closeM();toast('تم حفظ التوزيع');go(PG)});
const ch=()=>{const p=f('periods',$('f_period').value);if(p.start){$('f_start').value=p.start;$('f_end').value=p.end}
const tk=new Set(D.assignments.filter(a=>a.periodId==p.id).map(a=>a.studentId)),L=D.students.filter(s=>s.status!=='مؤرشف'&&!tk.has(s.id));
$('stl').innerHTML=L.length?L.map(s=>`<label class="ck"><input type="checkbox" value="${s.id}">${esc(s.name)} (${esc(s.code)})</label>`).join(''):'<div class="m">لا يوجد طلاب غير موزعين</div>'};
$('f_period').onchange=ch;ch()}
/* attendance */
S.att=()=>{const ids=[...new Set(myA().map(a=>a.placeId))];return`<div class="tb"><button class="pr" onclick="saveAtt()">حفظ سجل الحضور</button><input id="ad" type="date" value="${today()}" max="${today()}" onchange="fA()"><select id="ap" onchange="fA()"><option value="">اختر جهة التدريب</option>${ids.map(i=>`<option value="${i}">${esc(f('places',i).name)}</option>`).join('')}</select></div><div class="card"><h3>تسجيل ومتابعة حضور الطلاب</h3><div id="al"><p class="mu">اختر جهة التدريب والتاريخ لعرض الطلاب.</p></div></div>`};
let AL=[];AF.att=()=>{};
function fA(){const d=$('ad').value,p=$('ap').value;if(!p){$('al').innerHTML='<p class="mu">اختر جهة التدريب.</p>';return}
AL=myA().filter(a=>a.placeId==p&&a.start<=d&&a.end>=d&&f('students',a.studentId).status!=='مؤرشف');
$('al').innerHTML=tb(['اسم الطالب','الكود','جهة التدريب','التاريخ','الحالة','ملاحظات'],AL.map(a=>{const s=f('students',a.studentId),r=D.attendance.find(x=>x.asgId==a.id&&x.date===d)||{};
return[esc(s.name),esc(s.code),esc(f('places',p).name),fdt(d),`<select id="st_${a.id}" onchange="sumA()">${['حاضر','متأخر','غائب'].map(o=>`<option ${r.status===o?'selected':''}>${o}</option>`).join('')}</select>`,`<input id="nt_${a.id}" value="${esc(r.notes||'')}">`]}))+'<div id="sm" class="m" style="margin-top:8px"></div>';sumA()}
function sumA(){const v=AL.map(a=>$('st_'+a.id).value),c=x=>v.filter(y=>y===x).length;if($('sm'))$('sm').innerHTML=`<b>ملخص اليوم:</b> ${c('حاضر')} حضور — ${c('غائب')} غياب — ${c('متأخر')} تأخير`}
function saveAtt(){const d=$('ad').value;if(!$('ap').value)return toast('اختر جهة التدريب');if(!d||d>today())return toast('لا يمكن تسجيل تاريخ مستقبلي');if(!AL.length)return toast('لا يوجد طلاب مكلفون في هذا التاريخ');
AL.forEach(a=>{const o={asgId:a.id,date:d,status:$('st_'+a.id).value,notes:$('nt_'+a.id).value.trim(),by:me.id},i=D.attendance.findIndex(x=>x.asgId==a.id&&x.date===d);if(i>=0)D.attendance[i]={...D.attendance[i],...o};else D.attendance.push({id:nid(),...o})});
log(`تم تسجيل حضور ${AL.length} طالبًا بتاريخ ${fdt(d)}`);save();toast('تم حفظ سجل الحضور')}
/* evaluations */
const crit=()=>D.criteria,asgIds=()=>new Set(myA().map(a=>a.id));
S.eval=()=>{const L=D.evaluations.filter(e=>asgIds().has(e.asgId));return`<div class="tb"><button class="pr" onclick="newEv()">＋ إضافة تقييم</button></div><div class="card"><h3>تقييم أداء الطلاب أثناء التدريب</h3>${tb(['اسم الطالب','المشرف',...crit().map(c=>`${esc(c.name)} (من ${c.max})`),'الدرجة النهائية (من 100)','التقدير','المرفق'],L.map(e=>{const a=f('assignments',e.asgId);return[esc(f('students',a.studentId).name),esc(f('supervisors',e.supId).name),...crit().map(c=>e.scores[c.id]??'—'),e.pct,pl(e.grade),esc(e.file||'—')]}))}<div class="m" style="margin-top:8px">يمكن إرفاق اسم ملف تقرير المشرف وملاحظاته مع كل تقييم. الدرجة النهائية والتقدير يُحسبان تلقائيًا.</div></div>`};
function newEv(){const A=myA();if(!A.length)return toast('لا توجد تكليفات للتقييم. وزّع الطلاب أولًا');
const F=[{k:'asg',l:'الطالب / التكليف',t:'s',r:1,o:()=>A.map(a=>[a.id,`${f('students',a.studentId).name} — ${f('places',a.placeId).name}`])}];
modal('إضافة تقييم',F.map(x=>fld(x)).join('')+crit().map(c=>fld({k:'c'+c.id,l:`${c.name} (من ${c.max})`,t:'number'})).join('')+fld({k:'nt',l:'ملاحظات المشرف',t:'ta'})+fld({k:'fl',l:'مرفق تقرير المشرف (اختياري)',t:'file'}),()=>{
const aid=$('f_asg').value;if(!aid)return'اختر الطالب';const sc={};let tot=0,mx=0;
for(const c of crit()){const v=$('f_c'+c.id).value;if(v==='')return`أدخل درجة "${c.name}"`;if(+v<0||+v>c.max)return`درجة "${c.name}" يجب أن تكون بين 0 و${c.max}`;sc[c.id]=+v;tot+=+v;mx+=c.max}
const pct=mx?Math.round(tot/mx*1000)/10:0,a=f('assignments',aid),fl=$('f_fl').files[0];
D.evaluations.push({id:nid(),asgId:a.id,supId:me.role==='sup'&&me.sup?me.sup:a.supervisorId,date:today(),scores:sc,total:tot,pct,grade:grade(pct),notes:$('f_nt').value.trim(),file:fl?fl.name:''});
log('تم تسجيل تقييم للطالب '+f('students',a.studentId).name,'bl');save();closeM();toast('تم حفظ التقييم');go(PG)})}
/* reports */
const RN=['كشف بيانات الطلاب','تقرير توزيع الطلاب','تقرير الحضور والغياب','تقرير تقييمات الطلاب','تقرير أداء المشرفين'];
S.rep=()=>{const A=D.attendance,ev=D.evaluations,dp={};D.students.forEach(s=>dp[s.dept]=(dp[s.dept]||0)+1);const mx=Math.max(1,...Object.values(dp));
return`<div class="gr"><div class="st"><span class="m">متوسط التقييم</span><b>${ev.length?Math.round(ev.reduce((a,e)=>a+e.pct,0)/ev.length)+'%':'—'}</b></div><div class="st" style="border-color:var(--ok)"><span class="m">معدل الحضور</span><b>${A.length?Math.round(A.filter(a=>a.status==='حاضر').length/A.length*100)+'%':'—'}</b></div><div class="st" style="border-color:var(--bl)"><span class="m">جهات التدريب</span><b>${D.places.length}</b></div></div>
<div class="gr" style="grid-template-columns:repeat(auto-fit,minmax(300px,1fr))"><div class="card"><h3>التقارير المتاحة</h3>${RN.map((n,i)=>`<div style="display:flex;justify-content:space-between;align-items:center;padding:7px 0;border-bottom:1px solid var(--bd)">${n}<button class="sm" onclick="showR(${i})">عرض</button></div>`).join('')}</div>
<div class="card"><h3>مؤشرات توزيع الطلاب حسب القسم</h3>${Object.keys(dp).length?Object.entries(dp).map(([k,v])=>`<div class="hb"><span>${esc(k)}</span><i style="width:${v/mx*60}%"></i>${v}</div>`).join(''):'<p class="mu">لا توجد بيانات بعد.</p>'}</div></div><div id="rv"></div>`};
function showR(i){RP=i;const fl=i>0&&i<4?`<div class="tb"><select id="rp" onchange="drawR()"><option value="">كل الفترات</option>${D.periods.map(p=>`<option value="${p.id}">${esc(p.name)}</option>`).join('')}</select><select id="rl" onchange="drawR()"><option value="">كل الجهات</option>${D.places.map(p=>`<option value="${p.id}">${esc(p.name)}</option>`).join('')}</select></div>`:'';
$('rv').innerHTML=`<div class="card">${fl}<div id="rb"></div></div>`;drawR();$('rv').scrollIntoView({behavior:'smooth'})}
function drawR(){const p=$('rp')?$('rp').value:'',l=$('rl')?$('rl').value:'',i=RP;
const A=myA().filter(a=>(!p||a.periodId==p)&&(!l||a.placeId==l)),ids=new Set(A.map(a=>a.id)),sn=a=>esc(f('students',a.studentId).name);let h,r,t;
if(i===0){h=['الكود','الاسم','القسم','الفرقة','الهاتف','البريد','الحالة'];r=D.students.map(s=>[esc(s.code),esc(s.name),esc(s.dept),esc(s.level),esc(s.phone||'—'),esc(s.email||'—'),pl(sst(s))]);t=`الإجمالي: ${r.length} طالب`}
else if(i===1){h=['الطالب','جهة التدريب','الفترة','المشرف','حالة التكليف'];r=A.map(a=>[sn(a),esc(f('places',a.placeId).name),esc(f('periods',a.periodId).name),esc(f('supervisors',a.supervisorId).name),pl(asgSt(a))]);t=`الإجمالي: ${r.length} تكليف`}
else if(i===2){const R=D.attendance.filter(x=>ids.has(x.asgId)),c=s=>R.filter(x=>x.status===s).length;h=['الطالب','التاريخ','الحالة'];r=R.map(x=>[sn(f('assignments',x.asgId)),fdt(x.date),pl(x.status)]);t=`حضور: ${c('حاضر')} — غياب: ${c('غائب')} — تأخير: ${c('متأخر')}`}
else if(i===3){const R=D.evaluations.filter(x=>ids.has(x.asgId));h=['الطالب','المشرف',...crit().map(c=>esc(c.name)),'الدرجة النهائية','التقدير'];r=R.map(e=>[sn(f('assignments',e.asgId)),esc(f('supervisors',e.supId).name),...crit().map(c=>e.scores[c.id]??'—'),e.pct,pl(e.grade)]);t=R.length?`المتوسط: ${Math.round(R.reduce((a,e)=>a+e.pct,0)/R.length)}%`:'لا توجد تقييمات'}
else{h=['المشرف','عدد الطلاب','عدد التقييمات','تقارير مرفقة'];r=D.supervisors.map(s=>{const E_=D.evaluations.filter(e=>e.supId==s.id&&ids.has(e.asgId));return[esc(s.name),new Set(A.filter(a=>a.supervisorId==s.id).map(a=>a.studentId)).size,E_.length,E_.filter(e=>e.file).length]});t=`عدد المشرفين: ${r.length}`}
const fx=[p&&'الفترة: '+f('periods',p).name,l&&'الجهة: '+f('places',l).name].filter(Boolean).join(' — ')||'بدون تصفية';
$('rb').innerHTML=`<div class="rh"><b>جامعة عين شمس — كلية التربية النوعية</b><h3 style="margin:6px 0">${RN[i]}</h3><div class="m">تاريخ الإصدار: ${fdt(today())} — ${esc(fx)}</div></div>${tb(h,r)}<p><b>${t}</b></p>`}
/* settings */
S.set=()=>{const T=me.role==='admin'?[['sup','المشرفون'],['usr','المستخدمون والصلاحيات'],['lst','الأقسام والفرق'],['cri','معايير التقييم']]:[['sup','المشرفون']];if(!T.some(x=>x[0]===ST))ST='sup';
let b='';
if(ST==='sup')b=`<div class="tb"><button class="pr" onclick="edit('supervisors')">＋ إضافة مشرف</button></div>`+tb(['الكود','الاسم','البريد','الهاتف','جهة العمل',''],D.supervisors.map(s=>[esc(s.code),esc(s.name),esc(s.email||'—'),esc(s.phone||'—'),esc(s.work||'—'),act('supervisors',s.id)]));
if(ST==='usr')b=`<div class="tb"><button class="pr" onclick="edit('users')">＋ إضافة مستخدم</button></div>`+tb(['الاسم','البريد','الدور','الحالة',''],D.users.map(u=>[esc(u.name),esc(u.email),RL[u.role],pl(u.active?'مفعّل':'موقوف'),`<button class="sm" onclick="edit('users',${u.id})">تعديل</button>`]));
if(ST==='lst')b=['depts','levels'].map(k=>`<h3>${k==='depts'?'الأقسام':'الفرق (المستويات)'}</h3><div class="tb">${D[k].map((x,i)=>`<span class="card" style="margin:0;padding:6px 12px">${esc(x)} <button class="sm dn" onclick="rmL('${k}',${i})">×</button></span>`).join('')}<input id="l_${k}" placeholder="إضافة قيمة"><button class="pr" onclick="addL('${k}')">إضافة</button></div>`).join('');
if(ST==='cri')b=`<div class="tb"><input id="cn" placeholder="اسم المعيار"><input id="cm" type="number" placeholder="الدرجة القصوى"><button class="pr" onclick="addC()">إضافة معيار</button></div>`+tb(['المعيار','الدرجة القصوى',''],D.criteria.map(c=>[esc(c.name),c.max,`<button class="sm dn" onclick="delC(${c.id})">حذف</button>`]))+'<p class="m">الدرجة النهائية تُحسب كنسبة من مجموع الدرجات القصوى (من 100). حدود التقديرات تُضبط وفق لائحة الكلية.</p>';
return`<div class="tabs">${T.map(x=>`<button class="${ST===x[0]?'on':''}" onclick="ST='${x[0]}';go('set')">${x[1]}</button>`).join('')}</div><div class="card">${b}</div>`};
function addL(k){const v=$('l_'+k).value.trim();if(!v)return;if(D[k].includes(v))return toast('القيمة موجودة بالفعل');D[k].push(v);save();go('set')}
function rmL(k,i){const v=D[k][i];if(D.students.some(s=>s[k==='depts'?'dept':'level']===v))return toast('لا يمكن الحذف: القيمة مستخدمة في بيانات طلاب');D[k].splice(i,1);save();go('set')}
function addC(){const n=$('cn').value.trim(),m=+$('cm').value;if(!n||!(m>0))return toast('أدخل اسم المعيار ودرجة قصوى موجبة');D.criteria.push({id:nid(),name:n,max:m});save();go('set')}
function delC(id){if(D.evaluations.length)return toast('لا يمكن حذف معيار بعد تسجيل تقييمات');D.criteria=D.criteria.filter(c=>c.id!=id);save();go('set')}
/* motion */
function cu(){document.querySelectorAll('.st b').forEach(b=>{const t=b.firstChild;if(!t||t.nodeType!==3)return;const m=t.textContent.match(/^(\d+)(.*)$/s);if(!m||+m[1]<1)return;const n=+m[1],t0=performance.now();const tick=now=>{const k=Math.min(1,(now-t0)/900),e=1-Math.pow(1-k,3);t.textContent=Math.round(n*e)+m[2];if(k<1)requestAnimationFrame(tick)};requestAnimationFrame(tick)})}
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const r=b.getBoundingClientRect(),z=Math.max(r.width,r.height),s=document.createElement('span');s.className='rp';s.style.cssText=`width:${z}px;height:${z}px;left:${e.clientX-r.left-z/2}px;top:${e.clientY-r.top-z/2}px`;b.appendChild(s);setTimeout(()=>s.remove(),600)});
/* init */
(async()=>{const u=window.API_URL;if(!u||u.includes('PASTE')){$('app').innerHTML='<div class="lg"><div class="lgr" style="grid-column:1/3"><h1>الإعداد غير مكتمل</h1><p class="m">ضع رابط Google Apps Script في ملف js/config.js</p></div></div>';return}
let t=null,s=null;try{t=sessionStorage.getItem('ftk');s=JSON.parse(sessionStorage.getItem('ftu')||'null')}catch(e){}
if(t&&s){TK=t;me=s;try{await loadAll();shell();return}catch(e){me=null;TK=null}}loginUI()})();
