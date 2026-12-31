/* Elite PMU — inner pages shared script */
(function(){var d=document.documentElement;d.classList.add('fl');var show=function(){d.classList.remove('fl')};
if(document.fonts&&document.fonts.load){Promise.race([Promise.all([document.fonts.load('400 1em Leon'),document.fonts.load('700 1em Leon')]),new Promise(function(r){setTimeout(r,1500)})]).then(function(){requestAnimationFrame(show)})}else{addEventListener('load',show)}})();

var IC={
 arrow:'<svg class="fw" viewBox="0 0 24 24"><path d="M19 12H5M11 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
 user:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.2-4 4.3-6 8-6s6.8 2 8 6"/></svg>',
 menu:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
 close:'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>'
};
/* the certificate appears in the personal area only after the results are published */
var DATA=window.DB||{},RESULTS=!!DATA.pub;
var NAV={
 public:[['index.html','דף הבית'],['results.html','תוצאות'],['login.html','כניסה']],
 contestant:[['account.html','האזור שלי'],['upload.html','הגשת עבודה']].concat(RESULTS?[['certificate.html','תעודת השתתפות']]:[],[['account.html#details','הפרטים שלי']]),
 judge:[['judge.html','עבודות לשיפוט'],['judge-score.html','מסך שיפוט']],
 admin:[['admin.html','מתמודדות ועבודות'],['admin-judges.html','ניהול שופטות'],['admin-results.html','תוצאות ודוח']].concat(DATA.certs?[['certificate.html','תעודות']]:[],[['pages.html','מפת אתר']])
};
/* who is signed in; the data comes from assets/db.js */
var JUDGE=DATA.judge||null,ME=DATA.me||null,PH=DATA.photo||'',NAME=(DATA.name||'').replace(/[&<>"]/g,'');
var WHO={contestant:['','','מתמודדת'],judge:['ש',NAME||'שופטת','שופטת'],admin:[NAME.charAt(0),NAME,'מנהלת']};
/* names by key: registration data is stored as keys, so it reads the same in every language */
var CAT={lips:'שפתיים',liner:'אייליינר מעושן',powder:'גבות פודרה',micro:'מיקרובליידינג',hyper:'שיטת השערה במכשיר'},LVL={junior:'ג\'וניור',master:'מאסטר'};
/* each category has its own level. lvText: the levels of some categories in short; catsText: the categories, with the level of each when they differ */
function lvText(m,cs){return ['junior','master'].filter(function(l){return cs.some(function(c){return m.lvs[c]===l})}).map(function(l){return LVL[l]}).join(' + ')}
function mixed(m,cs){return cs.some(function(c){return m.lvs[c]!==m.lvs[cs[0]]})}
function catsText(m,cs){var x=mixed(m,cs);return cs.map(function(c){return CAT[c]+(x?' ('+LVL[m.lvs[c]]+')':'')})}
/* a name in English letters, for the certificate */
var LATIN=/^[A-Za-z\u00c0-\u024f][A-Za-z\u00c0-\u024f .'\u2019-]*$/;
function fillSer(s){document.querySelectorAll('[data-ser]').forEach(function(el){el.textContent=el.dataset.ser==='short'?s.slice(-4):s})}
function regs(){return DATA.regs||[]}
if(ME&&ME.fn){WHO.contestant=[ME.fn.charAt(0),(ME.fn+' '+(ME.ln||'')).trim().replace(/[&<>"]/g,''),'מתמודדת'];
 document.addEventListener('DOMContentLoaded',fillMe);if(document.readyState!=='loading')setTimeout(fillMe,0)}
function fillMe(){fillSer(ME.ser);var v={first:ME.fn,last:ME.ln,full:(ME.fn+' '+(ME.ln||'')).trim(),email:ME.em,phone:ME.tel,nick:ME.nick,cen:ME.cen,ad:ME.ad};
 document.querySelectorAll('[data-me]').forEach(function(el){var x=v[el.dataset.me];if(!x)return;if('value' in el&&el.tagName!=='SPAN'&&el.tagName!=='DIV')el.value=x;else el.textContent=x})}

/* language switch: Hebrew pages live in the folder itself, the others in en/ and ru/ */
var LANGS=(function(){var c=document.documentElement.lang,pg=(document.body.dataset.page||'index.html')+location.search,up=c==='he'?'':'../';
 return '<nav class="lang" aria-label="בחירת שפה">'+[['he','HE',''],['en','EN','en/'],['ru','RU','ru/']].filter(function(l){return l[0]!==c}).map(function(l){return '<a href="'+up+l[2]+pg.replace(/"/g,'')+'" lang="'+l[0]+'" hreflang="'+l[0]+'">'+l[1]+'</a>'}).join('')+'</nav>'})();
(function header(){
 var b=document.body,role=b.dataset.role||'public',cur=b.dataset.page||'';
 var h=document.createElement('header');h.className='hdr';h.id='hdr';
 var links=(NAV[role]||[]).map(function(n){return '<a href="'+n[0]+'"'+(n[0]===cur?' aria-current="page"':'')+'>'+n[1]+'</a>'}).join('');
 var end='';
 var mini=b.hasAttribute('data-hdr-mini');if(mini)links='';
 if(role==='public'&&mini){end=''+LANGS+'<a class="login" href="login.html" aria-label="כניסה לאזור האישי" title="כניסה לאזור האישי"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.2-4 4.3-6 8-6s6.8 2 8 6"/></svg></a>'}
 else if(role==='public'){end=''+LANGS+'<a class="btn btn-gold btn-sm" href="register.html">השתתפות בתחרות</a>'}
 else{var w=WHO[role];end='<span class="role-tag">'+w[2]+'</span><button type="button" class="who" title="יציאה" aria-label="'+w[1]+' · יציאה"><span><small>מחוברת</small><b>'+w[1]+'</b></span><i class="av" style="font-style:normal;overflow:hidden">'+(PH?'<img src="'+PH+'" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:50%">':w[0])+'</i></button>'}
 h.innerHTML='<div class="hdr-in"><a class="logo" href="index.html" aria-label="Elite PMU, לדף הבית"><img src="img/logo-mark-v4.webp?v=1" alt="" width="621" height="671"></a><nav class="main" aria-label="ניווט ראשי">'+links+'</nav><div class="hdr-end">'+end+(mini?'':'<button class="burger" aria-label="תפריט" aria-expanded="false">'+IC.menu+'</button>')+'</div></div>';
 b.insertBefore(h,b.firstChild);
 var sk=document.createElement('a');sk.className='skip';sk.href='#main';sk.textContent='דילוג לתוכן';b.insertBefore(sk,b.firstChild);
 var out=h.querySelector('.who');if(out)out.addEventListener('click',function(e){e.preventDefault();DATA.signOut().then(function(){location.href='login.html'})});
 var bg=h.querySelector('.burger');if(bg){var nv=h.querySelector('nav.main');nv.id='mainNav';bg.setAttribute('aria-controls','mainNav');var menu=function(o){h.classList.toggle('open',o);bg.setAttribute('aria-expanded',o)};bg.addEventListener('click',function(){var o=!h.classList.contains('open');menu(o);if(o){var a=nv.querySelector('a');if(a)setTimeout(function(){a.focus()},60)}});
  h.addEventListener('keydown',function(e){if(e.key==='Escape'&&h.classList.contains('open')){menu(false);bg.focus()}});nv.addEventListener('focusout',function(e){if(h.classList.contains('open')&&e.relatedTarget&&!h.contains(e.relatedTarget))menu(false)})}
 if(!document.querySelector('.foot')&&!b.hasAttribute('data-nofoot')){var f=document.createElement('footer');f.className='foot';f.innerHTML='<div class="wrap in"><span>© Elite PMU · תחרות בינלאומית באיפור קבוע</span><span class="tels">צור קשר: <a class="tel" dir="ltr" href="tel:+972504173604">050-417-3604</a> <a class="tel" dir="ltr" href="tel:+972544443109">054-444-3109</a></span><nav aria-label="קישורים משפטיים"><a href="contact.html">אודות ויצירת קשר</a><a href="contact.html#cancel">ביטול עסקה</a><a href="terms.html">תקנון</a><a href="accessibility.html">הצהרת נגישות</a><a href="privacy.html">מדיניות פרטיות</a></nav></div>';b.appendChild(f)}
 var c=document.createElement('canvas');c.id='silk';c.setAttribute('aria-hidden','true');b.insertBefore(c,b.firstChild);
})();

/* a page opened from the managers' site map */
if(DATA.view)(function(){var v=document.createElement('div');v.className='viewbar';v.innerHTML='<span>תצוגה עם נתונים לדוגמה</span><a href="pages.html">חזרה למפת האתר</a>';document.body.appendChild(v)})();

/* reveal */
(function(){var els=document.querySelectorAll('.rv');if(!('IntersectionObserver' in window)){els.forEach(function(e){e.classList.add('in')});return}
var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{rootMargin:'0px 0px -6% 0px'});els.forEach(function(e){io.observe(e)})})();

/* toast */
(function(){var t=document.createElement('div');t.className='toast';t.setAttribute('role','status');document.body.appendChild(t)})();
function toast(msg){var t=document.querySelector('.toast');t.textContent=msg;t.classList.add('on');clearTimeout(t._t);t._t=setTimeout(function(){t.classList.remove('on')},Math.max(3000,msg.length*90))}
/* marks a field as wrong and writes why under it; an empty message clears it. Returns true when the field is wrong */
function fieldErr(el,msg){var id=el.id+'-err',m=document.getElementById(id),d=(el.getAttribute('aria-describedby')||'').split(' ').filter(function(x){return x&&x!==id});
 el.classList.toggle('err',!!msg);el.setAttribute('aria-invalid',!!msg);if(!msg){if(m)m.remove()}else{if(!m){m=document.createElement('small');m.className='ferr';m.id=id;(el.closest('.field')||el.closest('.check')||el.parentNode).appendChild(m)}m.textContent=msg;d.push(id)}
 if(d.length)el.setAttribute('aria-describedby',d.join(' '));else el.removeAttribute('aria-describedby');return !!msg}
document.addEventListener('input',function(e){if(e.target.classList.contains('err')&&(e.target.type==='checkbox'?e.target.checked:e.target.value.trim()))fieldErr(e.target,'')});

/* show or hide a password */
document.addEventListener('click',function(e){var b=e.target.closest('.pw-eye');if(!b)return;var i=b.parentNode.querySelector('input'),on=i.type==='password';i.type=on?'text':'password';b.setAttribute('aria-pressed',on)});
/* the PayPlus payment page in a window above ours. However it ends, the personal area checks the payment itself and shows the result */
function payBox(link){var d=document.createElement('dialog'),over=false,t;d.className='paybox';d.setAttribute('aria-label','תשלום מאובטח');
 d.innerHTML='<div class="pb-hd"><b>תשלום מאובטח</b><button type="button" class="pb-x" aria-label="סגירה">×</button></div><div class="pb-fr"><i aria-hidden="true"></i><iframe title="תשלום בכרטיס אשראי" allow="payment"></iframe></div><p class="pb-ft">העמוד לא נטען? <a target="_self">פתיחה בחלון מלא</a></p>';
 function end(how){if(over)return;over=true;clearTimeout(t);location.href='account.html'+(how?'?card='+how:'')}
 function ask(){t=setTimeout(function(){DB.card('check').then(function(x){if(x.paid)end('ok');else if(!over)ask()},function(){if(!over)ask()})},7000)}
 addEventListener('message',function(e){if(e.origin===location.origin&&e.data&&typeof e.data.epCard==='string')end(e.data.epCard)});
 d.addEventListener('close',function(){end('')});d.querySelector('.pb-x').addEventListener('click',function(){d.close()});
 d.querySelector('a').href=link;d.querySelector('iframe').addEventListener('load',function(){d.querySelector('i').hidden=true});d.querySelector('iframe').src=link;document.body.appendChild(d);d.showModal();ask()}
/* drawers & modals: [data-open="#id"], [data-close] */
(function(){var scrim=document.createElement('div');scrim.className='scrim';document.body.appendChild(scrim);
/* while a panel is open the page behind it is inert, and focus returns to the button that opened it */
var from=null;function behind(on,t){[].forEach.call(document.body.children,function(x){if(x!==t&&x!==scrim&&!x.classList.contains('toast')&&x.tagName!=='SCRIPT')x.inert=on})}
document.querySelectorAll('.drawer').forEach(function(x){x.setAttribute('role','dialog');x.setAttribute('aria-modal','true')});
function closeAll(){var o=document.querySelectorAll('.drawer.on,.modal.on');if(!o.length)return;o.forEach(function(x){x.classList.remove('on')});scrim.classList.remove('on');behind(false);if(from&&from.isConnected)from.focus();else{var h=document.querySelector('#main h1');if(h){h.tabIndex=-1;h.focus({preventScroll:true})}}from=null}
document.addEventListener('click',function(e){var o=e.target.closest('[data-open]');if(o){e.preventDefault();var t=document.querySelector(o.dataset.open);if(t){from=o;behind(true,t);t.classList.add('on');scrim.classList.add('on');t.dispatchEvent(new CustomEvent('opened',{detail:o}));var f=t.querySelector('button,a,input');if(f)setTimeout(function(){f.focus()},60)}return}
 if(e.target.closest('[data-close]')||e.target===scrim||e.target.classList.contains('modal'))closeAll();
 var tt=e.target.closest('[data-toast]');if(tt)toast(tt.dataset.toast)});
document.addEventListener('keydown',function(e){if(e.key==='Escape')closeAll()});window.closeAll=closeAll})();

/* the nine photos of a work, in upload order; the close-up after (3) represents the work */
var SHOTS=['פנים לפני','פנים אחרי','תקריב לפני','תקריב אחרי','ימין לפני','שמאל לפני','ימין אחרי','שמאל אחרי','בשכיבה'];
/* photos an iPhone saves as HEIC, which most browsers cannot open, become JPEG. The converter is loaded only when needed */
var HERE=document.currentScript.src;
function fromHeic(f){return f.arrayBuffer().then(function(b){return new Promise(function(ok,no){var w=new Worker(new URL('heic-worker.js?v=1',HERE));w.onmessage=function(e){w.terminate();e.data?ok(e.data):no(new Error('unreadable photo'))};w.onerror=function(){w.terminate();no(new Error('no converter'))};w.postMessage(b,[b])})})}
/* dropzones */
document.querySelectorAll('.drop').forEach(function(z){var inp=z.querySelector('input[type=file]');if(!inp)return;
 var x=document.createElement('button');x.type='button';x.className='x';x.setAttribute('aria-label','הסרת הקובץ');x.textContent='×';z.appendChild(x);
 x.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();drop();inp.focus()});
 /* empties the box */
 function drop(why){inp.value='';var p=z.querySelector('img.prev'),n=z.querySelector('bdi');if(p)p.remove();if(n)n.textContent='';z.classList.remove('has');if(why)toast(why);z.dispatchEvent(new Event('change',{bubbles:true}))}
 ['dragenter','dragover'].forEach(function(ev){z.addEventListener(ev,function(){z.classList.add('over')})});['dragleave','drop'].forEach(function(ev){z.addEventListener(ev,function(){z.classList.remove('over')})});
 inp.addEventListener('change',function(){var f=inp.files&&inp.files[0];if(!f)return;
  /* a video shows its file name; files the browser cannot read are left for the team to check */
  if(z.classList.contains('vid')){if(f.size>5e7){drop('הסרטון גדול מדי. אפשר להעלות עד 50MB');return}if(!/^video\/(mp4|quicktime|webm)$/.test(f.type)){drop('אפשר להעלות סרטון מסוג MP4 או MOV');return}var v=document.createElement('video'),u=URL.createObjectURL(f),done=function(){URL.revokeObjectURL(u);if(v.duration>31){drop('הסרטון ארוך מ-30 שניות');return}z.querySelector('bdi').textContent=f.name;z.classList.add('has');z.dispatchEvent(new Event('change',{bubbles:true}))};v.preload='metadata';v.onloadedmetadata=v.onerror=done;v.src=u;return}
  var p=z.querySelector('img.prev')||document.createElement('img');p.className='prev';p.alt='';
  /* the receipt may be a PDF, which has no preview: its name is shown instead */
  if(inp.id==='rcpt'){z.classList.add('has');if(f.type==='application/pdf'){p.remove();z.querySelector('b').textContent=f.name;return}}
  else if(f.size>6e7){drop('התמונה גדולה מדי. אפשר להעלות עד 60MB');return}
  else{var bad=function(){if(inp.files[0]===f)drop('לא הצלחנו לקרוא את התמונה. אפשר להעלות JPG או PNG')};
   p.onload=function(){if(Math.max(p.naturalWidth,p.naturalHeight)<800)drop('התמונה קטנה מדי. צריך לפחות 800 פיקסלים בצד הארוך')};
   /* the box counts as filled only after the conversion */
   p.onerror=function(){p.onerror=bad;p.remove();z.classList.remove('has');z.dispatchEvent(new Event('change',{bubbles:true}));toast('ממירים את התמונה, זה לוקח כמה שניות');
    fromHeic(f).then(function(b){if(inp.files[0]!==f)return;p.src=URL.createObjectURL(b);z.appendChild(p);z.classList.add('has');z.dispatchEvent(new Event('change',{bubbles:true}))}).catch(bad)}}
  p.src=URL.createObjectURL(f);z.appendChild(p);z.classList.add('has')})});

/* tabs: .tabs[data-tabs] buttons[aria-controls] */
document.querySelectorAll('.tabs[data-tabs]').forEach(function(t){var bs=t.querySelectorAll('button');bs.forEach(function(b){b.id=b.id||'tab-'+b.getAttribute('aria-controls');b.tabIndex=b.getAttribute('aria-selected')==='true'?0:-1;var p=document.getElementById(b.getAttribute('aria-controls'));if(p){p.setAttribute('role','tabpanel');p.setAttribute('aria-labelledby',b.id)}});
 t.addEventListener('click',function(){bs.forEach(function(b){b.tabIndex=b.getAttribute('aria-selected')==='true'?0:-1})});
 t.addEventListener('keydown',function(e){var i=[].indexOf.call(bs,document.activeElement),d={ArrowLeft:1,ArrowRight:-1}[e.key];if(i<0||!d)return;if(document.documentElement.dir==='ltr')d=-d;var n=bs[(i+d+bs.length)%bs.length];e.preventDefault();n.focus();n.click()});
 bs.forEach(function(b){b.addEventListener('click',function(){bs.forEach(function(o){o.setAttribute('aria-selected','false');var p=document.getElementById(o.getAttribute('aria-controls'));if(p)p.hidden=true});b.setAttribute('aria-selected','true');var p=document.getElementById(b.getAttribute('aria-controls'));if(p)p.hidden=false;t.dispatchEvent(new CustomEvent('tab',{detail:b}))})})});

/* silk background (same shader as the landing page, a touch dimmer) */
(function(){var c=document.getElementById('silk');var gl=c.getContext('webgl',{antialias:false,alpha:false,premultipliedAlpha:false});if(!gl){c.remove();return}
var vs='attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
var fs='#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\nuniform vec2 r;uniform float t;uniform float sy;uniform float k;uniform float b;'+
'mat2 R(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}'+
'void main(){vec2 uv=gl_FragCoord.xy/r;vec2 p=uv*2.-1.;p.x*=r.x/r.y;p*=.9;p.y+=sy*.00025;float T=t*.42;vec2 f=p;'+
'for(int j=1;j<4;j++){float i=float(j);f=R(T*.09)*f;f.x+=.52*sin(f.y*1.9*i+T);f.y+=.48*cos(f.x*1.45*i-T*.85);}'+
'float v=.5+.5*sin(f.x*2.1+f.y*2.9);'+
'vec3 dk=vec3(.01,.028,.11),md=vec3(.06,.2,.66),br=vec3(.16,.4,.85);'+
'vec3 col=mix(dk,md,smoothstep(.22,.62,v));col=mix(col,br,smoothstep(.72,1.,v));'+
'vec2 cu=fract(gl_FragCoord.xy/k)-.5;float rad=v*.47;float dm=smoothstep(rad,rad-.14,length(cu));'+
'vec3 o=dk*.55+col*dm*b+col*.03;'+
'o*=1.-.35*pow(length(uv-.5)*1.3,2.);gl_FragColor=vec4(o,1.);}';
function sh(t,src){var s=gl.createShader(t);gl.shaderSource(s,src);gl.compileShader(s);return s}
var pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,vs));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,fs));gl.linkProgram(pr);
if(!gl.getProgramParameter(pr,gl.LINK_STATUS)){c.remove();return}
gl.useProgram(pr);var b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
var lp=gl.getAttribLocation(pr,'p');gl.enableVertexAttribArray(lp);gl.vertexAttribPointer(lp,2,gl.FLOAT,false,0,0);
var ub=gl.getUniformLocation(pr,'b'),uk=gl.getUniformLocation(pr,'k'),ur=gl.getUniformLocation(pr,'r'),ut=gl.getUniformLocation(pr,'t'),us=gl.getUniformLocation(pr,'sy');
var K=Math.min(1,devicePixelRatio||1)*(innerWidth<760?.75:.6);
function size(){var w=Math.max(2,Math.round(innerWidth*K)),hh=Math.max(2,Math.round(innerHeight*K));if(c.width!==w||c.height!==hh){c.width=w;c.height=hh;gl.viewport(0,0,w,hh)}gl.uniform2f(ur,c.width,c.height);var m=innerWidth<760;gl.uniform1f(uk,Math.max(2.,(m?5.:7.)*K));gl.uniform1f(ub,m?.15:.12)}
var red=matchMedia('(prefers-reduced-motion: reduce)').matches,t0=performance.now(),last=0;
function draw(now){gl.uniform1f(ut,red?20.:((now-t0)/1000)%3600.+20.);gl.uniform1f(us,scrollY);gl.drawArrays(gl.TRIANGLES,0,3)}
function loop(now){requestAnimationFrame(loop);if(document.hidden||now-last<33)return;last=now;draw(now)}
size();addEventListener('resize',function(){size();draw(performance.now())});
if(red){draw(0);addEventListener('scroll',function(){draw(0)},{passive:true})}else requestAnimationFrame(loop);
})();
