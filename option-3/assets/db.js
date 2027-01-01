/* Elite PMU — the connection to the database (Supabase). Loaded before app.js.
   Page scripts are written as <script type="ep">: they run here, one after the other, once the data of the signed-in person has arrived.
   The key below is the public one; what each person may read or change is decided by the database (db/*.sql). */
var DB=(function(){
var API=window.EP_API||'https://aostovlhqtgkhonwwtbz.supabase.co',KEY='sb_publishable_zqypUEzP_zSmsuxkJMPqxg_EGEuYoyq',AUTH='ep_auth';
document.documentElement.classList.add('fl');
var HOME={admin:'admin.html',judge:'judge.html',contestant:'account.html'},CN=['il','us','ru','ua','other'],YR=['lt1','1-3','3-5','gt5'];
var D={CN:CN,YR:YR,me:null,photo:'',regs:[],judges:[],scores:{},pub:null,locked:false,judge:null,all:null,name:'',recovery:false};
/* session */
var S=null,fresh=null;try{S=JSON.parse(localStorage.getItem(AUTH)||'null')}catch(e){}
function keep(s){S=s&&s.access_token?{access_token:s.access_token,refresh_token:s.refresh_token,until:Date.now()+(+s.expires_in||3600)*1000,uid:s.user?s.user.id:JSON.parse(atob(s.access_token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'))).sub}:null;
 if(S)localStorage.setItem(AUTH,JSON.stringify(S));else localStorage.removeItem(AUTH);return S}
function send(path,o,token){var h=Object.assign({apikey:KEY},o.headers);if(token)h.Authorization='Bearer '+token;var b=o.body;
 if(b!==undefined&&!(b instanceof Blob)){h['Content-Type']='application/json';b=JSON.stringify(b)}
 return fetch(API+path,{method:o.method||(b===undefined?'GET':'POST'),headers:h,body:b}).then(function(r){return r.text().then(function(t){var j=null;try{j=t?JSON.parse(t):null}catch(e){}
  if(!r.ok){var e=new Error(j&&(j.msg||j.message||j.error_description)||'HTTP '+r.status);e.status=r.status;e.code=j&&(j.error_code||j.code);throw e}return j})})}
function token(){if(!S)return Promise.resolve(null);if(S.until-Date.now()>6e4)return Promise.resolve(S.access_token);
 /* another tab may have renewed it already */
 try{var o=JSON.parse(localStorage.getItem(AUTH)||'null');if(o&&o.until-Date.now()>6e4){S=o;return Promise.resolve(S.access_token)}}catch(e){}
 if(!fresh)fresh=send('/auth/v1/token?grant_type=refresh_token',{body:{refresh_token:S.refresh_token}}).then(function(s){fresh=null;return keep(s).access_token},function(e){fresh=null;if(e.status>=400&&e.status<500&&e.status!==429){keep(null);return null}throw e});
 return fresh}
/* a page of a signed-in person whose session has ended goes to the sign-in page */
function call(path,o){return token().then(function(t){if(!t&&document.body.dataset.role!=='public'){location.replace('login.html');return new Promise(function(){})}return send(path,o||{},t)})}
function rpc(fn,args){return call('/rest/v1/rpc/'+fn,{body:args||{}})}
/* all rows of a table; the server hands them out a thousand at a time */
function rows(q,from){from=from||0;return call('/rest/v1/'+q+'&limit=1000&offset='+from).then(function(l){return l.length<1000?l:rows(q,from+1000).then(function(m){return l.concat(m)})})}
/* temporary links to private files: {path: link} */
function sign(bucket,paths){paths=paths.filter(function(p,i){return p&&paths.indexOf(p)===i});var out={},jobs=[];
 for(var i=0;i<paths.length;i+=400)jobs.push(call('/storage/v1/object/sign/'+bucket,{body:{expiresIn:21600,paths:paths.slice(i,i+400)}}));
 return Promise.all(jobs).then(function(r){[].concat.apply([],r).forEach(function(x){if(x.signedURL)out[x.path]=(API+'/storage/v1'+x.signedURL).replace(/["'<>]/g,encodeURIComponent)});return out})}
function upload(bucket,name,blob){var p=S.uid+'/'+name;return call('/storage/v1/object/'+bucket+'/'+p,{body:blob,headers:{'Content-Type':blob.type}}).then(function(){return p})}
/* a photo made smaller, as JPEG: longest side up to max. It also drops the location and device details that phones add */
function shrink(img,max){return new Promise(function(ok,no){var w=img.naturalWidth,h=img.naturalHeight,k=Math.min(1,max/Math.max(w,h)),c=document.createElement('canvas');if(!w){no(new Error('unreadable photo'));return}
 c.width=Math.round(w*k);c.height=Math.round(h*k);c.getContext('2d').drawImage(img,0,0,c.width,c.height);c.toBlob(function(b){b?ok(b):no(new Error('unreadable photo'))},'image/jpeg',.88)})}
/* clears the location, device and title that a phone writes into an MP4 or MOV file */
function scrub(f){if(f.type==='video/webm')return Promise.resolve(f);return f.arrayBuffer().then(function(x){var b=new Uint8Array(x),d=new DataView(x);
 (function walk(a,z){while(a+8<=z){var n=d.getUint32(a),h=8,t=String.fromCharCode(b[a+4],b[a+5],b[a+6],b[a+7]);if(n===1){n=Number(d.getBigUint64(a+8));h=16}else if(n===0)n=z-a;if(n<h||a+n>z)return;
  if(t==='udta'||t==='meta'){b.set([102,114,101,101],a+4);b.fill(0,a+h,a+n)}else if(t==='moov'||t==='trak')walk(a+h,a+n);a+=n}})(0,b.length);return new Blob([b],{type:f.type})})}
/* rows of the database in the form the pages use */
function small(p){return p+'.s.jpg'}
function toReg(r,W,P,T,F){var m={rid:r.id,uid:r.user_id,ser:r.ser,fn:r.first_name,ln:r.last_name,em:r.email,tel:r.phone,cen:r.cert_name,ad:r.address,nick:r.nickname||'',cats:r.categories,lvs:{},disp:r.display,cn:CN.indexOf(r.country),yrs:YR.indexOf(r.years),ig:r.instagram||'',at:r.created_at,sum:r.amount,pay:{m:r.pay_method,s:r.pay_status},photo:P[r.photo_path]||'',receipt:P[r.receipt_path]||'',works:{},wst:{},wnote:{}};
 r.categories.forEach(function(c){m.lvs[c]=(r.levels||{})[c]||r.level});
 W.forEach(function(w){if(w.registration_id!==r.id)return;var c=w.category,t=w.photos.map(function(p){return T[small(p)]||''});m.works[c]=t[3]||1;m.works['_'+c]=t;m.works['v_'+c]=w.video.split('/').pop();m.works['id_'+c]=w.id;m.works['row_'+c]=w;
  m.works['full_'+c]=w.photos.map(function(p){return F[p]||''});m.works['vu_'+c]=F[w.video]||'';m.works['joint_'+c]=P[w.joint]||'';m.wst[c]=w.status;m.wnote[c]=w.fix_note||''});return m}
function loadRegs(){return Promise.all([rows('registrations?select=*&order=created_at.desc,id'),rows('works?select=*&order=submitted_at,id')]).then(function(x){var R=x[0],W=x[1],flat=function(l){return [].concat.apply([],l)};
 return Promise.all([sign('photos',flat(R.map(function(r){return [r.photo_path,r.receipt_path]})).concat(W.map(function(w){return w.joint}))),sign('works',flat(W.map(function(w){return w.photos.map(small)}))),sign('works',flat(W.filter(function(w){return w.status==='review'}).map(function(w){return w.photos.concat(w.video)})))]).then(function(l){D.regs=R.map(function(r){return toReg(r,W,l[0],l[1],l[2])})})})}
function loadPub(){return rpc('public_results').then(function(p){D.locked=!!p.locked;D.pub=p.at&&p.groups?p:null})}
var LOAD={
 contestant:function(){return Promise.all([loadRegs(),loadPub()]).then(function(){D.me=D.regs[0]||null;D.photo=D.me?D.me.photo:''})},
 admin:function(){return Promise.all([loadRegs(),loadPub(),rows('staff?select=*&role=eq.judge&order=id'),rows('scores?select=*&order=work_id,judge_id')]).then(function(x){D.judges=x[2].map(function(j){return {id:j.id,name:j.name,email:j.email,cats:j.categories,code:j.code,photo:j.photo||''}});D.scores={};
  x[3].forEach(function(s){(D.scores[s.work_id]=D.scores[s.work_id]||{})[s.judge_id]={v:s.v,cm:s.comment||'',done:s.done}})})},
 judge:function(){return Promise.all([rpc('judge_works'),rpc('my_judge_photo').catch(function(){return ''})]).then(function(x){var j=x[0];D.photo=x[1]||'';D.locked=j.locked;D.judge={id:j.id,name:j.name,cats:j.categories};D.judges=[D.judge];D.scores={};
  return sign('works',[].concat.apply([],j.works.map(function(w){return w.photos.map(small)}))).then(function(T){D.all=j.works.map(function(w){if(w.score){D.scores[w.id]={};D.scores[w.id][j.id]=w.score}
   return {k:w.id,id:'#'+w.ser,c:w.category,l:w.level,n:'',p:T[small(w.photos[3])]||'',ps:w.photos.map(function(p){return T[small(p)]||''}),paths:w.photos,video:w.video,locked:!!w.locked,tech:w.technique,pig:w.pigment}})})})}};
/* view=1 in the address, opened from the managers' site map: the page is shown with sample data, and nothing is saved or sent.
   The contestants' and judges' pages open this way only for a manager; the database is not asked for anyone's details. */
function sample(role,page){var IM=[1,2,3,4,5,6,7,8,9].map(function(n){return 'img/shot-'+n+'.webp'}),day='2027-01-10T10:00:00Z';
 function wk(c,p){return {k:'sample-'+c,c:c,n:'',p:p,ps:IM,paths:IM,video:'',locked:false,tech:'',pig:''}}
 if(role==='contestant'){var r={id:'sample',ser:'EP-27-0000',first_name:'דנה',last_name:'לוי',email:'dana@example.com',phone:'050-000-0000',cert_name:'Dana Levi',address:'רחוב הדוגמה 1',categories:['powder','lips'],levels:{powder:'master',lips:'junior'},level:'master',display:'full',country:'il',years:'3-5',created_at:day,amount:800,pay_method:'bit',pay_status:'paid'},T={};
  IM.forEach(function(p){T[small(p)]=p});D.me=toReg(r,[{id:'sample-w',registration_id:'sample',category:'powder',status:'approved',photos:IM,video:'',submitted_at:day}],{},T,{});D.regs=[D.me];
  if(page==='certificate.html')D.pub={at:day,groups:{}}}
 else{D.judge={id:1,name:'שופטת לדוגמה',cats:['powder','lips','liner']};D.judges=[D.judge];D.name=D.judge.name;
  D.all=[['powder','master',IM[3],'#0001'],['lips','junior','img/real-lips.webp','#0002'],['liner','master','img/real-liner.webp','#0003'],['micro','junior','img/real-micro.webp','#0004']].map(function(x){var w=wk(x[0],x[2]);w.l=x[1];w.id=x[3];if(x[0]!=='powder'){w.ps=[];w.paths=[]}return w});
  D.scores={'sample-lips':{1:{v:[9,8,9,8,9,9,8,9,8,9],cm:'',done:true}}}}}
function viewing(){D.view=true;
 var stop=function(){toast('זו תצוגה בלבד, שום דבר לא נשמר');return new Promise(function(){})};
 ['rpc','card','upload','saveMe','enter','signIn','signUp','forgot','newPassword'].forEach(function(k){D[k]=stop});
 D.sign=function(b,l){var o={};l.forEach(function(p){if(p)o[p]=p});return Promise.resolve(o)};D.signOut=function(){return Promise.resolve()};
 /* links between these pages keep the view */
 document.addEventListener('click',function(e){var a=e.target.closest&&e.target.closest('a[href]');if(!a||a.origin!==location.origin||!/\/(account|pay|upload|certificate|judge|judge-score|register|login)\.html$/.test(a.pathname))return;var u=new URL(a.href);u.searchParams.set('view','1');a.href=u.href},true)}
/* card payment: 'pay' opens a PayPlus page, 'check' asks whether it was paid (supabase/functions/payplus) */
function card(what){return call('/functions/v1/payplus',{body:{do:what,lang:document.documentElement.lang}})}
/* the email about a work that was returned for correction (supabase/functions/fix-mail) */
function fixMail(id){return call('/functions/v1/fix-mail',{body:{work:id}})}
/* deletes a contestant for good: first her files, then her registration, works, scores and account (db/14-delete-contestant.sql).
   When something fails on the way she stays in the list, and deleting her again finishes the job */
function wipe(bucket,uid,n){return call('/storage/v1/object/list/'+bucket,{body:{prefix:uid,limit:1000}}).then(function(l){if(!l.length||n>5)return;
 return call('/storage/v1/object/'+bucket,{method:'DELETE',body:{prefixes:l.map(function(f){return uid+'/'+f.name})}}).then(function(){return wipe(bucket,uid,(n||0)+1)})})}
function removeReg(m){return Promise.all([wipe('photos',m.uid),wipe('works',m.uid)]).then(function(){return rpc('delete_contestant',{reg:m.rid})})}
function who(){return rpc('whoami')}
function home(w){return w.role==='contestant'&&!w.registered?'register.html':HOME[w.role]}
/* resolves to true when the page is about to be replaced */
function load(){var role=document.body.dataset.role,page=document.body.dataset.page,q=new URLSearchParams(location.search);
 if(role==='public'){
  if(q.has('view')){viewing();if(q.has('reset'))D.recovery=true;return Promise.resolve()}
  if(page==='results.html')return loadPub();
  if(page!=='login.html')return Promise.resolve();
  /* the emailed link for a new password brings a session in the address */
  var h=new URLSearchParams(location.hash.slice(1));if(h.get('access_token')&&/^(recovery|invite)$/.test(h.get('type')))try{keep({access_token:h.get('access_token'),refresh_token:h.get('refresh_token'),expires_in:h.get('expires_in')});D.recovery=true}catch(e){D.badLink=true}
  if(h.get('error'))D.badLink=true;if(location.hash)history.replaceState(null,'',location.pathname+location.search);
  if(D.recovery||q.has('join')||!S)return Promise.resolve();
  return token().then(function(t){return t&&who().then(function(w){location.replace(home(w));return true})},function(){})}
 return token().then(function(t){if(!t){location.replace('login.html');return true}
  return who().then(function(w){D.certs=!!w.certificates;
   if(w.role==='admin'&&role!=='admin'&&q.has('view')&&!(page==='certificate.html'&&D.certs)){D.certs=false;viewing();sample(role,page);return}
   if(w.role==='admin'&&page==='pages.html'){D.name=w.name||'';return}
   /* a manager with this permission opens everyone's certificate: certificate.html?ser=number */
   if(page==='certificate.html'&&D.certs){role=document.body.dataset.role='admin';D.name=w.name||'';return LOAD.admin().then(function(){D.me=D.regs.filter(function(m){return m.ser===q.get('ser')})[0]||D.regs[0]||null})}
   if(w.role!==role||home(w)==='register.html'){location.replace(home(w));return true}D.name=w.name||'';
   return LOAD[role]().then(function(){if(role!=='contestant')return;
    /* a card payment that was not completed: only the payment page is open, the personal area opens once it is paid */
    var owes=!!D.me&&D.me.pay.m==='card'&&D.me.pay.s==='pending',here=page==='pay.html';
    if(owes!==here){var c=q.get('card');location.replace((owes?'pay.html':'account.html')+(c?'?card='+encodeURIComponent(c):''));return true}})})})}
function run(){var l=[].slice.call(document.querySelectorAll('script[type="ep"]'));(function next(){var o=l.shift();if(!o)return;var s=document.createElement('script');if(o.getAttribute('src')){s.src=o.getAttribute('src');s.onload=s.onerror=next;o.replaceWith(s)}else{s.textContent=o.textContent;o.replaceWith(s);next()}})()}
Object.assign(D,{rpc:rpc,card:card,fixMail:fixMail,removeReg:removeReg,sign:sign,upload:upload,shrink:shrink,scrub:scrub,signedIn:function(){return !!S},home:function(){return who().then(home)},
 reload:function(){return LOAD[document.body.dataset.role]()},
 signUp:function(em,pw){return send('/auth/v1/signup',{body:{email:em,password:pw}}).then(function(s){if(!keep(s))throw new Error('no session')})},
 signIn:function(em,pw){return send('/auth/v1/token?grant_type=password',{body:{email:em,password:pw}}).then(keep)},
 /* a new account, or the existing one when the password fits */
 enter:function(em,pw){return D.signUp(em,pw).catch(function(e){if(e.code!=='user_already_exists'&&e.code!=='email_exists')throw e;return D.signIn(em,pw)})},
 signOut:function(){var t=S&&S.access_token;keep(null);return t?send('/auth/v1/logout',{method:'POST'},t).catch(function(){}):Promise.resolve()},
 /* a judge the managers added has no account before her first time: the server opens it, and then the link can be sent */
 forgot:function(em){return send('/functions/v1/judge-account',{body:{email:em}}).catch(function(){}).then(function(){return send('/auth/v1/recover?redirect_to='+encodeURIComponent(location.origin+location.pathname),{body:{email:em}})})},
 newPassword:function(pw){return call('/auth/v1/user',{method:'PUT',body:{password:pw}})},
 saveMe:function(o){return call('/rest/v1/registrations?id=eq.'+D.me.rid,{method:'PATCH',body:o})}});
function boot(){load().then(function(gone){if(!gone)run()},function(){
 var m=document.getElementById('main');if(m)m.innerHTML='<section class="ph-sec center wrap"><h1>אין חיבור למערכת.</h1><p class="lead">כדאי לבדוק את החיבור לאינטרנט ולרענן את הדף.</p><p style="margin-top:22px"><a class="btn btn-gold" href="">רענון הדף</a></p></section>';run0()})}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',boot);else boot();
/* without the data only the header is shown */
function run0(){var o=document.querySelector('script[type="ep"][src]');document.querySelectorAll('script[type="ep"]').forEach(function(s){if(s!==o)s.remove()});run()}
return D})();
