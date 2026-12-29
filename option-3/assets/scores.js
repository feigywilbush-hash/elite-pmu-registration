/* Registrations, works, judges and scores, shared by the managers', judges' and public results pages.
   The data itself comes from the database through assets/db.js */
var CATS=['lips','liner','powder','micro','hyper'],LVS=['junior','master'];
var COUNTRY={il:'ישראל',us:'ארצות הברית',ru:'רוסיה',ua:'אוקראינה'};
function esc(t){return String(t==null?'':t).replace(/[&<>"']/g,function(c){return '&#'+c.charCodeAt(0)+';'})}
function worksOf(m){return m.works||{}}
function shownName(m){return m.disp==='anon'||(m.disp==='nick'&&!m.nick)?'':m.disp==='nick'?m.nick:(m.fn+' '+(m.ln||'')).trim()}
/* the managers choose which categories each judge scores */
function judges(){return DB.judges}
function judgesOf(c){return judges().filter(function(j){return j.cats.indexOf(c)>-1})}
function jcode(j){return ('0'+j.id).slice(-2)}
/* works approved by the managers, with no identifying details besides the number */
var ALL=[];
function gather(){ALL=DB.all||[];if(DB.all)return;regs().forEach(function(m){m.cats.forEach(function(c){if(m.wst[c]==='approved')ALL.push({k:m.works['id_'+c],id:'#'+m.ser.slice(-4),c:c,l:m.lvs[c],n:shownName(m),p:okImg(m.works[c])})})})}
gather();
function okImg(x){if(DB.view&&/^(\.\.\/)?img\/[\w.-]+$/.test(x))return x;return typeof x==='string'&&/^https?:\/\/[^"<>]+\/storage\/v1\/object\/sign\//.test(x)?x:''}
function pic(src,alt){return src?'<img src="'+src+'" alt="'+(alt||'')+'">':'<span class="muted small" style="display:grid;place-items:center;height:100%">אין תמונה</span>'}
function sum(v){return v.reduce(function(a,b){return a+b},0)}
function entry(w,j){return (DB.scores[w.k]||{})[j]||null}
/* the judge's total out of 100, or null while the work is not scored */
function scoreOf(w,j){var s=entry(w,j);return s&&s.done?sum(s.v):null}
function putScore(w,j,s){return DB.rpc('put_score',{work:w.k,vals:s.v,note:s.cm,is_done:s.done}).then(function(){(DB.scores[w.k]=DB.scores[w.k]||{})[j]=s})}
/* works of one category and level: average of the judges assigned to it, best first. all: each of them has scored every work */
function group(c,l){var J=judgesOf(c),r=ALL.filter(function(w){return w.c===c&&w.l===l}).map(function(w){var s=J.map(function(j){return scoreOf(w,j.id)}),d=s.filter(function(x){return x!==null});return {w:w,s:s,all:J.length>0&&d.length===J.length,a:d.length?sum(d)/d.length:null}});
 r.sort(function(a,b){return (b.a===null?-1:b.a)-(a.a===null?-1:a.a)});return {judges:J,rows:r,all:r.length>0&&r.every(function(x){return x.all})}}
/* equal averages share a place */
function places(list){return list.map(function(a){return 1+list.filter(function(b){return b>a}).length})}
function published(){return DB.pub}
function noNet(){toast('השמירה לא הצליחה. כדאי לבדוק את החיבור ולנסות שוב')}
function tabs(el,list,cur){el.setAttribute('role','group');el.innerHTML=list.map(function(x){return '<button type="button" aria-pressed="'+(x[0]===cur)+'" data-c="'+x[0]+'">'+x[1]+(x[2]===undefined?'':' <span class="n">'+x[2]+'</span>')+'</button>'}).join('')}
function picked(el){return el.querySelector('[aria-pressed=true]').dataset.c}
function onTab(el,fn){el.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;el.querySelectorAll('button').forEach(function(x){x.setAttribute('aria-pressed',x===b)});fn()})}
var CATTABS=CATS.map(function(c){return [c,CAT[c]]}),LVTABS=LVS.map(function(l){return [l,LVL[l]]});
