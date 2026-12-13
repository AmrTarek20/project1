/* نظام إدارة التدريب الميداني - خادم Google Sheets (Apps Script) */
const ADMIN_EMAIL='admin@fieldtraining.edu',ADMIN_PASSWORD='Admin@2026'; // غيّرهم هنا
const S={students:['id','code','name','dept','level','email','phone','status'],supervisors:['id','code','name','email','phone','work'],places:['id','name','type','address','contact','phone','capacity','status'],periods:['id','name','year','start','end','status'],assignments:['id','studentId','placeId','periodId','supervisorId','start','end','date'],attendance:['id','asgId','date','status','notes','by'],evaluations:['id','asgId','supId','date','scores','total','pct','grade','notes','file'],users:['id','name','email','hash','role','active','studentId','sup'],log:['id','m','c','t']};
const NUM=['id','studentId','placeId','periodId','supervisorId','asgId','by','sup','supId','capacity','total','pct','t'];
const WR={staff:['students','supervisors','places','log'],coord:['periods','assignments','attendance','evaluations','log'],sup:['attendance','evaluations','log']};
const BAD={ok:false,err:'بيانات الدخول غير صحيحة'};
function secret(){const P=PropertiesService.getScriptProperties();let s=P.getProperty('S');if(!s){s=Utilities.getUuid()+Utilities.getUuid();P.setProperty('S',s)}return s}
const hex=b=>b.map(x=>(x<0?x+256:x).toString(16).padStart(2,'0')).join('');
const hash=(p,e)=>hex(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256,secret()+p+e.toLowerCase()));
const sign=s=>hex(Utilities.computeHmacSha256Signature(s,secret()));
const nid=()=>Date.now()*1000+Math.floor(Math.random()*1000);
function setup(){Object.keys(S).concat('config').forEach(tab)} // شغّلها مرة واحدة
function tab(n){const ss=SpreadsheetApp.getActiveSpreadsheet();let s=ss.getSheetByName(n);if(!s){s=ss.insertSheet(n);const h=n==='config'?['key','json']:S[n];s.getRange(1,1,1,h.length).setValues([h]).setFontWeight('bold').setBackground('#16305c').setFontColor('#ffffff');s.setFrozenRows(1);s.setRightToLeft(true)}return s}
function read(n){const v=tab(n).getDataRange().getValues(),h=v[0];return v.slice(1).filter(r=>r[0]!==''&&r[0]!==undefined).map(r=>{const o={};h.forEach((k,i)=>{let x=r[i];if(x===''||x===undefined)return;if(NUM.includes(k))x=Number(x);else if(k==='active')x=String(x).toLowerCase()==='true';else if(k==='scores')x=JSON.parse(x);else x=String(x);o[k]=x});return o})}
function write(n,rows){const s=tab(n),h=S[n];if(s.getMaxRows()<rows.length+2)s.insertRowsAfter(s.getMaxRows(),rows.length+2-s.getMaxRows());s.getRange(2,1,s.getMaxRows()-1,h.length).clearContent();if(!rows.length)return;const a=rows.map(o=>h.map(k=>{const x=o[k];return x==null?'':k==='scores'?JSON.stringify(x):String(x)})),g=s.getRange(2,1,a.length,h.length);g.setNumberFormat('@');g.setValues(a)}
function getCfg(){const v=tab('config').getDataRange().getValues();for(const r of v)if(r[0]==='cfg')return JSON.parse(r[1]);return null}
function setCfg(c){const s=tab('config'),v=s.getDataRange().getValues();for(let i=0;i<v.length;i++)if(v[i][0]==='cfg'){s.getRange(i+1,2).setValue(JSON.stringify(c));return}s.appendRow(['cfg',JSON.stringify(c)])}
const pub=u=>({id:u.id,name:u.name,email:u.email,role:u.role,sup:u.sup,studentId:u.studentId});
const mk=u=>{const b=u.id+'.'+(Date.now()+12*36e5);return b+'.'+sign(b)};
function auth(t){if(!t)return null;const p=String(t).split('.');if(p.length!==3||sign(p[0]+'.'+p[1])!==p[2]||+p[1]<Date.now())return null;if(p[0]==='0')return{id:0,name:'مسؤول النظام',email:ADMIN_EMAIL,role:'admin',active:true};const u=read('users').find(x=>x.id==p[0]);return u&&u.active?u:null}
function handle(b){
if(b.a==='cfg')return{ok:true,cfg:getCfg()};
if(b.a==='login'){const e=String(b.email||'').toLowerCase(),p=String(b.pass||'');
if(e===ADMIN_EMAIL.toLowerCase()){if(p!==ADMIN_PASSWORD)return BAD;const u={id:0,name:'مسؤول النظام',email:ADMIN_EMAIL,role:'admin'};return{ok:true,token:mk(u),user:pub(u)}}
const u=read('users').find(x=>x.email===e);if(!u||u.hash!==hash(p,e))return BAD;if(!u.active)return{ok:false,err:'الحساب موقوف. راجع مسؤول النظام'};return{ok:true,token:mk(u),user:pub(u)}}
if(b.a==='signup')return signup(b);
const u=auth(b.t);if(!u)return{ok:false,err:'auth'};
if(b.a==='load')return load(u);if(b.a==='sync')return sync(u,b);return{ok:false,err:'طلب غير معروف'}}
function signup(b){const g=k=>String(b[k]||'').trim(),n=g('name'),c=g('code'),d=g('dept'),v=g('level'),e=g('email').toLowerCase(),p=String(b.pass||'');
if(!n||!c||!d||!v||!e||!p)return{ok:false,err:'كل الحقول إلزامية'};if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e))return{ok:false,err:'صيغة البريد الإلكتروني غير صحيحة'};if(p.length<6)return{ok:false,err:'كلمة المرور أقل من 6 أحرف'};
const us=read('users');if(e===ADMIN_EMAIL.toLowerCase()||us.some(x=>x.email===e))return{ok:false,err:'هذا البريد مسجّل مسبقًا'};
const st=read('students');let s=st.find(x=>x.code===c);if(s&&us.some(x=>x.studentId==s.id))return{ok:false,err:'هذا الكود لديه حساب بالفعل'};
if(!s){s={id:nid(),code:c,name:n,dept:d,level:v,email:e,phone:'',status:'مراجعة'};st.push(s)}else if(!s.email)s.email=e;
write('students',st);us.push({id:nid(),name:n,email:e,hash:hash(p,e),role:'student',active:true,studentId:s.id});write('users',us);
const lg=read('log');lg.push({id:nid(),m:'طالب جديد أنشأ حسابًا: '+n,c:'ok',t:Date.now()});write('log',lg);return{ok:true}}
function load(u){const R=u.role,D={};Object.keys(S).forEach(c=>D[c]=read(c));
D.users=R==='admin'?D.users.map(x=>{const y=Object.assign({},x);delete y.hash;return y}):[];
if(R==='student'||R==='sup')D.log=[];
if(R==='student'||(R==='sup'&&u.sup)){const A=D.assignments.filter(a=>R==='student'?a.studentId==u.studentId:a.supervisorId==u.sup),ids=A.map(a=>a.id),st=A.map(a=>a.studentId);
D.assignments=A;D.attendance=D.attendance.filter(x=>ids.includes(x.asgId));D.evaluations=D.evaluations.filter(x=>ids.includes(x.asgId));D.students=D.students.filter(s=>st.includes(s.id)||(R==='student'&&s.id==u.studentId))}
D.cfg=getCfg();return{ok:true,data:D}}
function sync(u,b){const R=u.role,ok=c=>R==='admin'||(WR[R]||[]).includes(c),by={};
for(const o of b.ops||[]){if(!S[o.c]||!ok(o.c))return{ok:false,err:'لا تملك صلاحية تعديل هذه البيانات'};if(o.c==='users'&&o.r&&o.r.role==='admin')return{ok:false,err:'دور غير مسموح'};(by[o.c]=by[o.c]||[]).push(o)}
if(b.cfg&&R!=='admin')return{ok:false,err:'لا تملك صلاحية تعديل الإعدادات'};
for(const c in by){let rows=read(c);for(const o of by[c]){
if(o.op==='del'){rows=rows.filter(x=>x.id!=o.id);continue}
const r=o.r,i=rows.findIndex(x=>x.id==r.id);
if(c==='users'){const old=i>=0?rows[i]:null;if(r.pass)r.hash=hash(String(r.pass),r.email);else if(old)r.hash=old.hash;else return{ok:false,err:'كلمة المرور مطلوبة'};delete r.pass;if(rows.some(x=>x.email===r.email&&x.id!=r.id))return{ok:false,err:'البريد مسجّل مسبقًا'}}
if(i>=0)rows[i]=r;else rows.push(r)}
write(c,rows)}
if(b.cfg)setCfg(b.cfg);return{ok:true}}
const out=o=>ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
function doGet(){return out({ok:true,msg:'FTMS server running'})}
function doPost(e){const L=LockService.getScriptLock();L.waitLock(25000);try{return out(handle(JSON.parse(e.postData.contents)))}catch(err){return out({ok:false,err:'خطأ في الخادم: '+err.message})}finally{L.releaseLock()}}
