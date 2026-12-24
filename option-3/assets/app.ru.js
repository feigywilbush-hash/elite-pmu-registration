
(function(){var d=document.documentElement;d.classList.add('fl');var show=function(){d.classList.remove('fl')};
if(document.fonts&&document.fonts.load){Promise.race([Promise.all([document.fonts.load('400 1em Leon'),document.fonts.load('700 1em Leon')]),new Promise(function(r){setTimeout(r,1500)})]).then(function(){requestAnimationFrame(show)})}else{addEventListener('load',show)}})();

var IC={
 arrow:'<svg class="fw" viewBox="0 0 24 24"><path d="M19 12H5M11 6l-6 6 6 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>',
 user:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.2-4 4.3-6 8-6s6.8 2 8 6"/></svg>',
 menu:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
 close:'<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>'
};

var RESULTS=!!localStorage.getItem('ep_pub');
var NAV={
 public:[['index.html','Главная'],['results.html','Результаты'],['login.html','Войти']],
 contestant:[['account.html','Мой кабинет'],['upload.html','Отправить работу']].concat(RESULTS?[['certificate.html','Сертификат участника']]:[],[['account.html#details','Мои данные']]),
 judge:[['judge.html','Работы для оценки'],['judge-score.html','Экран оценки']],
 admin:[['admin.html','Участницы и работы'],['admin-results.html','Результаты и отчёт'],['results.html','Публичная страница']]
};

var JUDGE=null;try{var jl=JSON.parse(localStorage.getItem('ep_judges')||'[]'),ji=+localStorage.getItem('ep_judge');JUDGE=jl.filter(function(j){return j.id===ji})[0]||jl[0]||null}catch(e){}
var WHO={contestant:['Д','Дана Леви','Участница'],judge:['С',JUDGE?JUDGE.name.replace(/[&<>"]/g,''):'Судья','Судья'],admin:['Й','Йохи Эшель','Менеджер']};

var PH=null;try{PH=localStorage.getItem('ep_photo')}catch(e){}var ME=null;try{ME=JSON.parse(localStorage.getItem('ep_reg')||'null')}catch(e){}

var CAT={lips:'Губы',liner:'Стрелка с растушёвкой',powder:'Пудровые брови',micro:'Микроблейдинг',hyper:'Аппаратная волосковая техника'},LVL={junior:'Юниор',master:'Мастер'};

var LATIN=/^[A-Za-z\u00c0-\u024f][A-Za-z\u00c0-\u024f .'\u2019-]*$/;
(function(){if(!ME)return;var O={'\u05e9\u05e4\u05ea\u05d9\u05d9\u05dd':'lips','\u05d0\u05d9\u05d9\u05dc\u05d9\u05d9\u05e0\u05e8':'liner','\u05d2\u05d1\u05d5\u05ea \u05e4\u05d5\u05d3\u05e8\u05d4':'powder','\u05de\u05d9\u05e7\u05e8\u05d5\u05d1\u05dc\u05d9\u05d9\u05d3\u05d9\u05e0\u05d2':'micro','\u05d4\u05d9\u05e4\u05e8\u05d0\u05dc\u05d9\u05d6\u05dd':'hyper','\u05d2\'\u05d5\u05e0\u05d9\u05d5\u05e8':'junior','\u05de\u05d0\u05e1\u05d8\u05e8':'master'};ME.cats=(ME.cats||[]).map(function(c){return O[c]||c}).filter(function(c){return CAT[c]});ME.lv=O[ME.lv]||ME.lv;try{localStorage.setItem('ep_reg',JSON.stringify(ME))}catch(e){}})();

function newSer(){var u=[];try{u=JSON.parse(localStorage.getItem('ep_sers')||'[]')}catch(e){}var s;do{s='EP-27-'+(1000+Math.floor(Math.random()*9000))}while(u.indexOf(s)>-1);u.push(s);try{localStorage.setItem('ep_sers',JSON.stringify(u))}catch(e){}return s}
function fillSer(s){document.querySelectorAll('[data-ser]').forEach(function(el){el.textContent=el.dataset.ser==='short'?s.slice(-4):s})}
if(ME&&ME.fn&&!ME.ser){ME.ser=newSer();try{localStorage.setItem('ep_reg',JSON.stringify(ME))}catch(e){}}

function regs(){try{return JSON.parse(localStorage.getItem('ep_regs')||'[]')}catch(e){return []}}
function putReg(o){var l=regs(),i=l.map(function(r){return r.ser}).indexOf(o.ser);if(i<0)l.unshift(o);else l[i]=Object.assign(l[i],o);localStorage.setItem('ep_regs',JSON.stringify(l))}

function openReg(r){if(ME&&ME.ser)putReg({ser:ME.ser,works:JSON.parse(localStorage.getItem('ep_works')||'{}')});r=regs().filter(function(x){return x.ser===r.ser})[0];
 var set=function(k,v){if(v)localStorage.setItem(k,v);else localStorage.removeItem(k)},o=Object.assign({},r);delete o.works;delete o.photo;delete o.wst;delete o.wnote;
 set('ep_photo',r.photo);set('ep_works',r.works&&JSON.stringify(r.works));localStorage.setItem('ep_reg',JSON.stringify(o))}
if(ME&&ME.fn&&ME.em&&ME.cats.length&&!regs().some(function(r){return r.ser===ME.ser}))try{putReg(Object.assign({pay:{m:'card',s:'paid'},photo:PH},ME))}catch(e){}
if(ME&&ME.fn){WHO.contestant=[ME.fn.charAt(0),(ME.fn+' '+(ME.ln||'')).trim(),'Участница'];
 document.addEventListener('DOMContentLoaded',fillMe);if(document.readyState!=='loading')setTimeout(fillMe,0)}
function fillMe(){fillSer(ME.ser);var v={first:ME.fn,last:ME.ln,full:(ME.fn+' '+(ME.ln||'')).trim(),email:ME.em,phone:ME.tel,nick:ME.nick,cen:ME.cen,ad:ME.ad};
 document.querySelectorAll('[data-me]').forEach(function(el){var x=v[el.dataset.me];if(!x)return;if('value' in el&&el.tagName!=='SPAN'&&el.tagName!=='DIV')el.value=x;else el.textContent=x})}


var LANGS=(function(){var c=document.documentElement.lang,pg=(document.body.dataset.page||'index.html')+location.search,up=c==='he'?'':'../';
 return '<nav class="lang" aria-label="Выбор языка">'+[['he','HE',''],['en','EN','en/'],['ru','RU','ru/']].filter(function(l){return l[0]!==c}).map(function(l){return '<a href="'+up+l[2]+pg.replace(/"/g,'')+'" lang="'+l[0]+'" hreflang="'+l[0]+'">'+l[1]+'</a>'}).join('')+'</nav>'})();
(function header(){
 var b=document.body,role=b.dataset.role||'public',cur=b.dataset.page||'';
 var h=document.createElement('header');h.className='hdr';h.id='hdr';
 var links=(NAV[role]||[]).map(function(n){return '<a href="'+n[0]+'"'+(n[0]===cur?' aria-current="page"':'')+'>'+n[1]+'</a>'}).join('');
 var end='';
 var mini=b.hasAttribute('data-hdr-mini');if(mini)links='';
 if(role==='public'&&mini){end=''+LANGS+'<a class="login" href="login.html" aria-label="Вход в личный кабинет" title="Вход в личный кабинет"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.2-4 4.3-6 8-6s6.8 2 8 6"/></svg></a>'}
 else if(role==='public'){end=''+LANGS+'<a class="btn btn-gold btn-sm" href="register.html">Принять участие</a>'}
 else{var w=WHO[role];end='<span class="role-tag">'+w[2]+'</span><a class="who" href="login.html" title="Выйти"><span><small>Вы вошли как</small><b>'+w[1]+'</b></span><i class="av" style="font-style:normal;overflow:hidden">'+(role==='contestant'&&PH?'<img src="'+PH+'" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:50%">':w[0])+'</i></a>'}
 h.innerHTML='<div class="hdr-in"><a class="logo" href="index.html" aria-label="Elite PMU, на главную"><img src="../img/logo-mark-v4.webp?v=1" alt="" width="621" height="671"></a><nav class="main" aria-label="Основная навигация">'+links+'</nav><div class="hdr-end">'+end+(mini?'':'<button class="burger" aria-label="Меню" aria-expanded="false">'+IC.menu+'</button>')+'</div></div>';
 b.insertBefore(h,b.firstChild);
 var sk=document.createElement('a');sk.className='skip';sk.href='#main';sk.textContent='Перейти к содержанию';b.insertBefore(sk,b.firstChild);
 var bg=h.querySelector('.burger');if(bg)bg.addEventListener('click',function(){var o=h.classList.toggle('open');bg.setAttribute('aria-expanded',o)});
 if(!document.querySelector('.foot')&&!b.hasAttribute('data-nofoot')){var f=document.createElement('footer');f.className='foot';f.innerHTML='<div class="wrap in"><span>© Elite PMU · Международный чемпионат по перманентному макияжу</span><span class="tels">Контакты: <a class="tel" dir="ltr" href="tel:+972504173604">+972-50-417-3604</a> <a class="tel" dir="ltr" href="tel:+972548867109">+972-54-886-7109</a> <a class="tel" dir="ltr" href="tel:+972547879961">+972-54-787-9961</a></span><nav aria-label="Правовая информация"><a href="terms.html">Правила участия</a><a href="accessibility.html">Доступность сайта</a><a href="privacy.html">Конфиденциальность</a></nav></div>';b.appendChild(f)}
 var c=document.createElement('canvas');c.id='silk';c.setAttribute('aria-hidden','true');b.insertBefore(c,b.firstChild);
})();


(function(){var els=document.querySelectorAll('.rv');if(!('IntersectionObserver' in window)){els.forEach(function(e){e.classList.add('in')});return}
var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{rootMargin:'0px 0px -6% 0px'});els.forEach(function(e){io.observe(e)})})();


function toast(msg){var t=document.querySelector('.toast');if(!t){t=document.createElement('div');t.className='toast';t.setAttribute('role','status');document.body.appendChild(t)}t.textContent=msg;t.classList.add('on');clearTimeout(t._t);t._t=setTimeout(function(){t.classList.remove('on')},2600)}


document.addEventListener('click',function(e){var b=e.target.closest('.pw-eye');if(!b)return;var i=b.parentNode.querySelector('input'),on=i.type==='password';i.type=on?'text':'password';b.setAttribute('aria-pressed',on)});

(function(){var scrim=document.createElement('div');scrim.className='scrim';document.body.appendChild(scrim);
function closeAll(){document.querySelectorAll('.drawer.on,.modal.on').forEach(function(x){x.classList.remove('on')});scrim.classList.remove('on')}
document.addEventListener('click',function(e){var o=e.target.closest('[data-open]');if(o){e.preventDefault();var t=document.querySelector(o.dataset.open);if(t){t.classList.add('on');scrim.classList.add('on');t.dispatchEvent(new CustomEvent('opened',{detail:o}));var f=t.querySelector('button,a,input');if(f)setTimeout(function(){f.focus()},60)}return}
 if(e.target.closest('[data-close]')||e.target===scrim||e.target.classList.contains('modal'))closeAll();
 var tt=e.target.closest('[data-toast]');if(tt)toast(tt.dataset.toast)});
document.addEventListener('keydown',function(e){if(e.key==='Escape')closeAll()});window.closeAll=closeAll})();


var SHOTS=['Лицо до','Лицо после','Крупно до','Крупно после','Справа до','Слева до','Справа после','Слева после','Лёжа'];

document.querySelectorAll('.drop').forEach(function(z){var inp=z.querySelector('input[type=file]');if(!inp)return;
 var x=document.createElement('button');x.type='button';x.className='x';x.setAttribute('aria-label','Удалить файл');x.textContent='×';z.appendChild(x);
 x.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();inp.value='';var p=z.querySelector('img.prev');if(p)p.remove();z.classList.remove('has');z.dispatchEvent(new Event('change',{bubbles:true}))});
 ['dragenter','dragover'].forEach(function(ev){z.addEventListener(ev,function(){z.classList.add('over')})});['dragleave','drop'].forEach(function(ev){z.addEventListener(ev,function(){z.classList.remove('over')})});
 inp.addEventListener('change',function(){var f=inp.files&&inp.files[0];if(!f)return;
  
  if(z.classList.contains('vid')){var v=document.createElement('video'),u=URL.createObjectURL(f),done=function(){URL.revokeObjectURL(u);if(v.duration>31){inp.value='';toast('Видео длиннее 30 секунд');return}z.querySelector('bdi').textContent=f.name;z.classList.add('has');z.dispatchEvent(new Event('change',{bubbles:true}))};v.preload='metadata';v.onloadedmetadata=v.onerror=done;v.src=u;return}
  var p=z.querySelector('img.prev')||document.createElement('img');p.className='prev';p.alt='';p.src=URL.createObjectURL(f);z.appendChild(p);z.classList.add('has')})});


document.querySelectorAll('.tabs[data-tabs]').forEach(function(t){var bs=t.querySelectorAll('button');bs.forEach(function(b){b.addEventListener('click',function(){bs.forEach(function(o){o.setAttribute('aria-selected','false');var p=document.getElementById(o.getAttribute('aria-controls'));if(p)p.hidden=true});b.setAttribute('aria-selected','true');var p=document.getElementById(b.getAttribute('aria-controls'));if(p)p.hidden=false;t.dispatchEvent(new CustomEvent('tab',{detail:b}))})})});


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
