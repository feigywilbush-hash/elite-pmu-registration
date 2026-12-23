/* Registrations, works, judges and scores, shared by the managers', judges' and public results pages.
   Everything shown is what was entered in this browser; when the server is connected these functions read from it instead.
   ep_judges: [{id,name,email,cats:[]}]   ep_scores: {workKey:{judgeId:{v:[10 numbers],cm:note,done:true}}}
   ep_pub: {at:date,groups:{"lips|master":[[workKey,average],...]}} */
var CATS=['lips','liner','powder','micro','hyper'],LVS=['junior','master'];
var COUNTRY=['ישראל','ארצות הברית','רוסיה','אוקראינה',''];
function jget(k,d){try{return JSON.parse(localStorage.getItem(k))||d}catch(e){return d}}
function jset(k,v){localStorage.setItem(k,JSON.stringify(v))}
function esc(t){return String(t==null?'':t).replace(/[&<>"']/g,function(c){return '&#'+c.charCodeAt(0)+';'})}
/* the works sent with a registration: the current one keeps them in ep_works until the next registration */
function worksOf(m){return ME&&ME.ser===m.ser?jget('ep_works',{}):m.works||{}}
function shownName(m){return m.disp==='anon'||(m.disp==='nick'&&!m.nick)?'':m.disp==='nick'?m.nick:(m.fn+' '+(m.ln||'')).trim()}
/* the managers choose which categories each judge scores */
function judges(){return jget('ep_judges',[])}
function judgesOf(c){return judges().filter(function(j){return j.cats.indexOf(c)>-1})}
function jcode(j){return ('0'+j.id).slice(-2)}
/* works approved by the managers, with no identifying details besides the number */
var ALL=(function(){var out=[];regs().forEach(function(m){var w=worksOf(m);(m.cats||[]).forEach(function(c){if(!w[c]||(m.wst||{})[c]!=='approved')return;
  out.push({k:m.ser+'-'+c,id:'#'+m.ser.slice(-4),c:c,l:m.lv,n:shownName(m),cn:m.cn,p:okImg(w[c]),ps:w['_'+c]})})});return out})();
function workBy(k){return ALL.filter(function(w){return w.k===k})[0]}
function okImg(x){return typeof x==='string'&&/^data:image\/(jpeg|png|webp);/.test(x)?x:''}
function pic(src,alt){return src?'<img src="'+src+'" alt="'+(alt||'')+'">':'<span class="muted small" style="display:grid;place-items:center;height:100%">אין תמונה</span>'}
function sum(v){return v.reduce(function(a,b){return a+b},0)}
function entry(w,j){return (jget('ep_scores',{})[w.k]||{})[j]||null}
/* the judge's total out of 100, or null while the work is not scored */
function scoreOf(w,j){var s=entry(w,j);return s&&s.done?sum(s.v):null}
function putScore(w,j,s){var a=jget('ep_scores',{});(a[w.k]=a[w.k]||{})[j]=s;jset('ep_scores',a)}
/* works of one category and level: average of the judges assigned to it, best first. all: each of them has scored every work */
function group(c,l){var J=judgesOf(c),r=ALL.filter(function(w){return w.c===c&&w.l===l}).map(function(w){var s=J.map(function(j){return scoreOf(w,j.id)}),d=s.filter(function(x){return x!==null});return {w:w,s:s,all:J.length>0&&d.length===J.length,a:d.length?sum(d)/d.length:null}});
 r.sort(function(a,b){return (b.a===null?-1:b.a)-(a.a===null?-1:a.a)});return {judges:J,rows:r,all:r.length>0&&r.every(function(x){return x.all})}}
/* equal averages share a place */
function places(list){return list.map(function(a){return 1+list.filter(function(b){return b>a}).length})}
function published(){return jget('ep_pub',null)}
function publish(){var g={};CATS.forEach(function(c){LVS.forEach(function(l){var x=group(c,l);if(x.all)g[c+'|'+l]=x.rows.map(function(r){return [r.w.k,r.a]})})});jset('ep_pub',{at:new Date().toISOString(),groups:g});jset('ep_lock',1);return g}
function tabs(el,list,cur){el.innerHTML=list.map(function(x){return '<button role="tab" aria-selected="'+(x[0]===cur)+'" data-c="'+x[0]+'">'+x[1]+(x[2]===undefined?'':' <span class="n">'+x[2]+'</span>')+'</button>'}).join('')}
function picked(el){return el.querySelector('[aria-selected=true]').dataset.c}
function onTab(el,fn){el.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;el.querySelectorAll('button').forEach(function(x){x.setAttribute('aria-selected',x===b)});fn()})}
var CATTABS=CATS.map(function(c){return [c,CAT[c]]}),LVTABS=LVS.map(function(l){return [l,LVL[l]]});
