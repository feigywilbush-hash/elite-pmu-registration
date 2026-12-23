/* Elite PMU — accessibility button and panel (all pages). Load in <head>, before any other script. */
(function(){
var KEY='ep_a11y',root=document.documentElement,S={};
try{S=JSON.parse(localStorage.getItem(KEY)||'{}')||{}}catch(e){}
function save(){try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}}

/* ---------- pausing script-driven animation: endless rAF loops are parked, short one-off animations still finish ---------- */
var raf=window.requestAnimationFrame.bind(window),first=new WeakMap(),parked=[];
window.requestAnimationFrame=function(fn){
  var now=performance.now();if(!first.has(fn))first.set(fn,now);
  if(S.still&&now-first.get(fn)>2200){if(parked.indexOf(fn)<0)parked.push(fn);return 0}
  return raf(fn)};
function resume(){parked.splice(0).forEach(function(fn){raf(fn)})}

/* ---------- page styles, switched by classes on <html> ---------- */
var CUR="url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='48' height='48' viewBox='0 0 24 24'%3E%3Cpath d='M4 2v17l4.6-4.3L11.7 22l3-1.3-3-7H18z' fill='%23000' stroke='%23fff' stroke-width='1.3'/%3E%3C/svg%3E\") 8 4,auto";
function contrast(c,bg,fg,link){var h='html.ax-'+c+' body';return h+'{background:'+bg+'!important;color:'+fg+'!important}'
 +h+'::before,'+h+'::after,'+h+' #silk,'+h+' .rays{display:none!important}'
 +h+' *:not(svg):not(svg *):not(img){background-color:transparent!important;background-image:none!important;color:'+fg+'!important;-webkit-text-fill-color:currentColor!important;text-shadow:none!important;box-shadow:none!important;filter:none!important;border-color:'+fg+'!important}'
 +h+' *::before,'+h+' *::after{background-image:none!important;box-shadow:none!important}'
 +h+' :is(.hdr,.hdr nav.main,.drawer,.modal>*,.dock,.toast,input,select,textarea,option,.h3-title,.h3-feat){background-color:'+bg+'!important}'
 +h+' :is(input,select,textarea){border:1px solid '+fg+'!important}'
 +h+' a:not(.btn),'+h+' a:not(.btn) *:not(svg):not(svg *){color:'+link+'!important}'
 +h+' :is(.btn,.toast),'+h+' :is(.btn,.toast) *:not(svg):not(svg *){color:'+bg+'!important}'
 +h+' :is(.btn,.toast){background-color:'+fg+'!important}'
 +h+' :is(label:has(input:checked),[aria-selected=true],[aria-pressed=true],[aria-current]){outline:3px solid '+link+'!important;outline-offset:2px}'}
var css='html.ax-font body *:not(svg *){font-family:Arial,"Noto Sans Hebrew",sans-serif!important}'
+'html.ax-big body .btn{white-space:normal!important;height:auto!important;min-height:46px;padding-block:8px!important;max-width:100%!important;line-height:1.25!important}@media (max-width:760px){html.ax-big body .m-cta{max-width:calc(100vw - 144px)!important}}'
+'html.ax-big body .team-cap h3{white-space:normal!important}'
+'html.ax-lines body :is(p,li,dd,td,label,summary),html.ax-lines body p *{line-height:2!important}'
+'html.ax-align body :is(h1,h2,h3,h4,h5,h6,p,li,dd,td,th,summary){text-align:right!important}'
+'html.ax-links body a:not(.skip){text-decoration:underline!important;text-decoration-thickness:2px!important;text-underline-offset:4px!important;outline:2px solid #FFE94D;outline-offset:0}'
+'html.ax-noimg body :is(img,picture,video,canvas:not(#silk)){visibility:hidden!important}'
+'html.ax-cursor,html.ax-cursor *{cursor:'+CUR+'!important}'
+'html.ax-focus body :focus{outline:4px solid #FFE94D!important;outline-offset:3px!important;box-shadow:0 0 0 9px #000!important}'
+'html.ax-still{scroll-behavior:auto!important}'
+'html.ax-still body *,html.ax-still body *::before,html.ax-still body *::after{animation-duration:.001s!important;animation-delay:0s!important;animation-iteration-count:1!important;transition-duration:.001s!important;transition-delay:0s!important}'
+'html.ax-still body .rv{opacity:1!important;transform:none!important}'
+'html.ax-still body .h3-feat svg :is(path,circle,.st){stroke-dashoffset:0!important}'
+contrast('dark','#000','#fff','#FFE94D')+contrast('light','#fff','#000','#0B2FB0');
var st=document.createElement('style');st.textContent=css;document.head.appendChild(st);

/* ---------- text size: every element that holds text is scaled from its own computed size ---------- */
var STEPS=[1,1.15,1.3,1.5,1.75],scaled=[];
function scale(){
  scaled.forEach(function(el){if(el._axfs)el.style.setProperty('font-size',el._axfs[0],el._axfs[1]);else el.style.removeProperty('font-size')});scaled=[];
  var k=STEPS[S.size||0];if(k===1||!document.body)return;
  var jobs=[];document.body.querySelectorAll('*').forEach(function(el){
    if(el===host||el instanceof SVGElement||/^(SCRIPT|STYLE|NOSCRIPT)$/.test(el.tagName))return;
    var has=/^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName);
    for(var n=el.firstChild;n&&!has;n=n.nextSibling)if(n.nodeType===3&&n.nodeValue.trim())has=true;
    if(has)jobs.push([el,parseFloat(getComputedStyle(el).fontSize)])});
  jobs.forEach(function(j){var el=j[0],f=j[1],m=f>=30?1+(k-1)*.4:k,v=el.style.getPropertyValue('font-size');
    el._axfs=v?[v,el.style.getPropertyPriority('font-size')]:null;
    el.style.setProperty('font-size',(f*m).toFixed(1)+'px','important');scaled.push(el)})}
var tm;function later(){if(!S.size)return;clearTimeout(tm);tm=setTimeout(scale,120)}

/* ---------- widget ---------- */
function svg(d){return '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+d+'</svg>'}
var I={
 font:'<path d="M4 19 10 5l6 14M6.2 14h7.6M18 11v8M18 15a2.5 2.5 0 1 0 0 .1"/>',
 lines:'<path d="M11 6h10M11 12h10M11 18h10M5 4v16M2.5 6.5 5 4l2.5 2.5M2.5 17.5 5 20l2.5-2.5"/>',
 align:'<path d="M4 5h16M10 10h10M4 15h16M10 20h10"/>',
 links:'<path d="M10 14a4 4 0 0 0 6 .4l3-3a4 4 0 0 0-5.700-5.700l-1.500 1.500M14 10a4 4 0 0 0-6-.4l-3 3a4 4 0 0 0 5.700 5.700l1.500-1.500"/>',
 dark:'<path d="M20 14.500A8.500 8.500 0 0 1 9.500 4 8.500 8.500 0 1 0 20 14.500Z"/>',
 light:'<circle cx="12" cy="12" r="4"/><path d="M12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M5.300 18.700l1.400-1.400M17.300 6.700l1.400-1.400"/>',
 invert:'<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18Z" fill="currentColor"/>',
 gray:'<path d="M12 3s6.500 7 6.500 11.500a6.500 6.500 0 0 1-13 0C5.500 10 12 3 12 3ZM5 20 19 6"/>',
 still:'<circle cx="12" cy="12" r="9"/><path d="M10 9v6M14 9v6"/>',
 noimg:'<path d="M4 4l16 16M8 5h11a1 1 0 0 1 1 1v10M4 8v10a1 1 0 0 0 1 1h12M4 16l4-4 6 6"/>',
 guide:'<path d="M3 12h18M7 6h10M7 18h10"/>',
 cursor:'<path d="M5 3v15l4-3.800L11.700 21l2.800-1.200L11.700 13H17Z"/>',
 focus:'<path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M9 12h6"/>',
 map:'<path d="M5 6h14M9 12h10M9 18h10M5 6v12"/>',
 chev:'<path d="M14 6l-6 6 6 6"/>',
 reset:'<path d="M4 12a8 8 0 1 0 2.500-5.800M4 4v4.500h4.500"/>',
 doc:'<path d="M7 3h7l4 4v14H7ZM14 3v4h4M10 12h5M10 16h5"/>',
 close:'<path d="M6 6l12 12M18 6 6 18"/>'};
var MAN='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="4.300" r="2.100" fill="currentColor"/><path d="M4.500 8.300c2.400.8 4.800 1.200 7.500 1.200s5.100-.4 7.500-1.200M9.700 9.500v4.700L8 21M14.300 9.500v4.700L16 21M9.700 14.200h4.600" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
var GROUPS=[['תוכן',[['font','פונט קריא'],['lines','מרווח שורות'],['align','יישור לימין'],['links','הדגשת קישורים']]],
 ['צבעים',[['dark','ניגודיות כהה'],['light','ניגודיות בהירה'],['invert','היפוך צבעים'],['gray','גווני אפור']]],
 ['ניווט ותצוגה',[['still','עצירת אנימציות'],['noimg','הסתרת תמונות'],['guide','קו קריאה'],['cursor','סמן גדול'],['focus','הדגשת פוקוס'],['map','מבנה העמוד']]]];
var COLORS=['dark','light','invert','gray'];
var host=document.createElement('div');host.id='a11y';
var sh=host.attachShadow({mode:'open'});
sh.innerHTML='<style>'
+':host{all:initial}*{box-sizing:border-box}[hidden]{display:none!important}'
+'button,a{font:inherit;color:inherit;border:0;background:none;padding:0;margin:0;cursor:pointer;text-decoration:none}svg{width:22px;height:22px;flex:none;display:block}'
+':focus-visible{outline:3px solid #13244F;outline-offset:2px}'
+'.fab{position:fixed;left:20px;bottom:calc(20px + env(safe-area-inset-bottom));z-index:75;width:54px;height:54px;border-radius:50%;background:#13244F;color:#fff;display:grid;place-items:center;box-shadow:0 0 0 2px #fff,0 12px 28px -8px rgba(0,0,0,.7);transition:background .2s}'
+'.fab svg{width:34px;height:34px}.fab:hover{background:#22397A}.fab:focus-visible{outline:3px solid #FFE08A;outline-offset:5px}'
+'.veil{position:fixed;inset:0;z-index:125;pointer-events:none}.veil.invert{-webkit-backdrop-filter:invert(1) hue-rotate(180deg);backdrop-filter:invert(1) hue-rotate(180deg)}.veil.gray{-webkit-backdrop-filter:grayscale(1);backdrop-filter:grayscale(1)}'
+'.line{position:fixed;inset-inline:0;top:0;height:12px;z-index:126;pointer-events:none;background:#FFE94D;box-shadow:0 0 0 3px #000}'
+'.panel{position:fixed;left:20px;bottom:calc(20px + env(safe-area-inset-bottom));z-index:130;width:372px;max-width:calc(100vw - 24px);max-height:min(720px,calc(100vh - 40px));max-height:min(720px,calc(100dvh - 40px));display:flex;flex-direction:column;direction:rtl;background:#fff;color:#0B1530;border-radius:18px;overflow:hidden;box-shadow:0 0 0 1px rgba(11,21,48,.14),0 30px 70px -16px rgba(0,0,0,.65);font:400 16px/1.3 "Leon",Arial,sans-serif;text-align:right}'
+'.top{display:flex;align-items:center;gap:10px;padding:14px 18px;background:#13244F;color:#fff}.top h2{margin:0;font-size:21px;font-weight:700;flex:1;outline:0}.top>svg{width:28px;height:28px}.x{width:40px;height:40px;display:grid;place-items:center;border-radius:10px}.x:hover{background:rgba(255,255,255,.18)}.top :focus-visible{outline-color:#fff}'
+'.body{overflow-y:auto;overscroll-behavior:contain;padding:4px 16px 16px;flex:1;min-height:0}'
+'h3{margin:16px 2px 8px;font-size:16px;font-weight:700}'
+'.grid{display:grid;grid-template-columns:1fr 1fr;gap:8px}'
+'.t{display:flex;align-items:center;gap:10px;min-height:50px;padding:8px 12px;border-radius:12px;background:#EEF3FF;text-align:right;transition:background .2s}.t:hover{background:#DCE7FF}.t[aria-pressed=true]{background:#13244F;color:#fff}.t[aria-pressed=true]:focus-visible{outline-color:#0B1530}'
+'.size{display:flex;align-items:center;gap:8px;background:#EEF3FF;border-radius:12px;padding:6px;padding-inline-start:14px;margin-bottom:8px}.size>span{flex:1}.size b{min-width:52px;text-align:center;direction:ltr}.size button{width:40px;height:40px;border-radius:10px;background:#fff;font-size:24px;line-height:1}.size button:hover{background:#DCE7FF}.size button[aria-disabled=true]{opacity:.4;cursor:default}'
+'.bot{display:flex;border-top:1px solid rgba(11,21,48,.14)}.bot>*{flex:1;display:flex;align-items:center;justify-content:center;gap:8px;min-height:52px;padding:6px 10px}.bot>*+*{border-inline-start:1px solid rgba(11,21,48,.14)}.bot>*:hover{background:#EEF3FF}.bot :focus-visible{outline-offset:-3px}.bot svg{width:20px;height:20px}'
+'.back{display:flex;align-items:center;gap:6px;min-height:44px;margin-top:8px;font-weight:700}.back svg{transform:scaleX(-1)}.map button.h{display:block;width:100%;text-align:right;padding:10px 12px;border-radius:10px}.map button.h:hover{background:#EEF3FF}.map .l1{font-weight:700}.map .l3{padding-inline-start:30px}.map .l4{padding-inline-start:46px}'
+'.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}'
+'@media (max-width:760px){.fab{left:12px;bottom:calc(16px + env(safe-area-inset-bottom));width:48px;height:48px}.fab svg{width:30px;height:30px}.panel{left:12px;right:12px;width:auto;bottom:calc(12px + env(safe-area-inset-bottom));max-height:calc(100vh - 80px);max-height:calc(100dvh - 80px)}}'
+'@media print{:host{display:none!important}}'
+'</style>'
+'<div class="veil" hidden></div><div class="line" hidden></div>'
+'<button type="button" class="fab" aria-label="פתיחת תפריט נגישות" aria-haspopup="dialog" aria-expanded="false" title="נגישות">'+MAN+'</button>'
+'<div class="panel" role="dialog" aria-labelledby="ax-t" lang="he" hidden><div class="top">'+MAN+'<h2 id="ax-t" tabindex="-1">נגישות</h2><button type="button" class="x" aria-label="סגירת תפריט הנגישות">'+svg(I.close)+'</button></div>'
+'<div class="body main"><h3>'+GROUPS[0][0]+'</h3><div class="size" role="group" aria-label="גודל טקסט"><span>גודל טקסט</span><button type="button" data-s="1" aria-label="הגדלת טקסט">+</button><b aria-live="polite"></b><button type="button" data-s="-1" aria-label="הקטנת טקסט">−</button></div>'
+GROUPS.map(function(g,i){return (i?'<h3>'+g[0]+'</h3>':'')+'<div class="grid" role="group" aria-label="'+g[0]+'">'+g[1].map(function(t){return '<button type="button" class="t" data-k="'+t[0]+'"'+(t[0]==='map'?'':' aria-pressed="false"')+'>'+svg(I[t[0]])+'<span>'+t[1]+'</span></button>'}).join('')+'</div>'}).join('')
+'</div><div class="body map" hidden><button type="button" class="back">'+svg(I.chev)+'חזרה להתאמות</button><nav aria-label="מבנה העמוד"></nav></div>'
+'<div class="bot"><a href="accessibility.html">'+svg(I.doc)+'הצהרת נגישות</a><button type="button" class="reset">'+svg(I.reset)+'איפוס הגדרות</button></div></div>'
+'<div class="sr" role="status"></div>';
function $(q){return sh.querySelector(q)}
var fab=$('.fab'),panel=$('.panel'),veil=$('.veil'),line=$('.line'),main=$('.main'),map=$('.map'),say=$('.sr');

function classes(){['font','lines','align','links','noimg','cursor','focus','still','dark','light'].forEach(function(k){root.classList.toggle('ax-'+k,!!S[k])});root.classList.toggle('ax-big',!!S.size)}
function render(){classes();
  veil.className='veil'+(S.invert?' invert':S.gray?' gray':'');veil.hidden=!(S.invert||S.gray);line.hidden=!S.guide;
  sh.querySelectorAll('.t[aria-pressed]').forEach(function(b){b.setAttribute('aria-pressed',!!S[b.dataset.k])});
  $('.size b').textContent=Math.round(STEPS[S.size||0]*100)+'%';
  $('[data-s="1"]').setAttribute('aria-disabled',(S.size||0)>=STEPS.length-1);$('[data-s="-1"]').setAttribute('aria-disabled',!S.size)}
function open(){panel.hidden=false;fab.hidden=true;fab.setAttribute('aria-expanded','true');showMap(false);$('#ax-t').focus()}
function close(focus){if(panel.hidden)return;panel.hidden=true;fab.hidden=false;fab.setAttribute('aria-expanded','false');if(focus)fab.focus()}
function showMap(on){map.hidden=!on;main.hidden=on;if(!on)return;
  var nav=map.querySelector('nav');nav.textContent='';
  document.querySelectorAll('main h1,main h2,main h3,main h4,footer h2').forEach(function(h){if(!h.getClientRects().length)return;
    var c=h.cloneNode(true);c.querySelectorAll('br').forEach(function(x){x.replaceWith(' ')});var tx=c.textContent.replace(/\s+/g,' ').trim();if(!tx)return;
    var b=document.createElement('button');b.type='button';b.className='h l'+h.tagName[1];b.textContent=tx;
    b.addEventListener('click',function(){close();h.setAttribute('tabindex','-1');root.style.scrollBehavior='auto';h.scrollIntoView({block:'center'});root.style.scrollBehavior='';h.focus({preventScroll:true})});nav.appendChild(b)});
  $('.back').focus()}
fab.addEventListener('click',open);$('.x').addEventListener('click',function(){close(true)});
$('.back').addEventListener('click',function(){showMap(false);$('[data-k=map]').focus()});
sh.querySelectorAll('.t').forEach(function(b){b.addEventListener('click',function(){var k=b.dataset.k;if(k==='map')return showMap(true);
  var on=!S[k];if(COLORS.indexOf(k)>=0)COLORS.forEach(function(c){delete S[c]});if(on)S[k]=1;else delete S[k];
  save();render();if(k==='still'&&!on)resume();if(k==='font')later()})});
sh.querySelectorAll('[data-s]').forEach(function(b){b.addEventListener('click',function(){S.size=Math.max(0,Math.min(STEPS.length-1,(S.size||0)+ +b.dataset.s));save();render();scale()})});
$('.reset').addEventListener('click',function(){S={};save();render();scale();resume();say.textContent='';setTimeout(function(){say.textContent='הגדרות הנגישות אופסו'},60)});
panel.addEventListener('keydown',function(e){if(e.key==='Escape'){e.stopPropagation();close(true)}});
document.addEventListener('pointerdown',function(e){if(!panel.hidden&&e.composedPath().indexOf(host)<0)close()});
addEventListener('pointermove',function(e){if(S.guide)line.style.top=(e.clientY+14)+'px'},{passive:true});
/* keep native scrolling inside the panel, and everywhere while motion is stopped (the home page animates the wheel and anchors) */
addEventListener('wheel',function(e){if(S.still||e.composedPath().indexOf(panel)>=0)e.stopImmediatePropagation()},{capture:true,passive:true});
addEventListener('click',function(e){if(!S.still||!e.target.closest)return;var a=e.target.closest('a[href^="#"]');if(a&&a.getAttribute('href').length>1&&!a.closest('[data-open]'))e.stopImmediatePropagation()},true);

classes();
function mount(){document.body.appendChild(host);render();
  if(document.fonts&&document.fonts.ready)document.fonts.ready.then(scale);else scale();
  new MutationObserver(later).observe(document.body,{childList:true,subtree:true});addEventListener('resize',later)}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',mount);else mount();
})();
