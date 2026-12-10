
{
const root=document.documentElement;root.classList.add('js');
const deck=document.querySelector('.deck'),sps=[...document.querySelectorAll('.sp')],N=sps.length;
const ct=document.getElementById('ct'),prog=document.getElementById('prog'),dock=document.querySelector('.dock');
const prev=document.getElementById('prev'),next=document.getElementById('next');
const ovEl=document.getElementById('ov');let cur=-1;
function fit(){root.style.setProperty('--s',Math.min(innerWidth/1280,innerHeight/720))}
function go(i,smooth){i=Math.max(0,Math.min(N-1,i));deck.scrollTo({left:i*deck.clientWidth,behavior:smooth===false?'auto':'smooth'})}
const sel='.eyebrow,h1,.lead,.card,.tip,.pills,.chain,.badge,ul,img:not(.sl-logo)';
sps.forEach(sp=>{[...sp.querySelectorAll(sel)].forEach((el,k)=>el.style.setProperty('--d',Math.min(k*55,700)+'ms'))});
function count(sp){sp.querySelectorAll('.stat').forEach(el=>{
  if(!el.dataset.t)el.dataset.t=el.textContent;const t=el.dataset.t,m=t.match(/^([^\d]*)([\d.,]+)(.*)$/);if(!m)return;
  const raw=m[2],dec=raw.includes(',')?raw.split(',')[1].length:0,val=parseFloat(raw.replace(/\./g,'').replace(',','.'));
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){el.textContent=t;return}
  const t0=performance.now(),dur=1100;const fmt=v=>v.toLocaleString('es-PY',{minimumFractionDigits:dec,maximumFractionDigits:dec});
  const step=n=>{const p=Math.min(1,(n-t0)/dur),e=1-Math.pow(1-p,3);el.textContent=m[1]+fmt(val*e)+m[3];if(p<1)requestAnimationFrame(step)};requestAnimationFrame(step)})}
function set(i){if(i===cur)return;cur=i;sps.forEach((sp,k)=>sp.classList.toggle('on',k===i));count(sps[i]);
  ct.textContent=String(i+1).padStart(2,'0')+' / '+N;prog.style.width=((i+1)/N*100)+'%';
  prev.disabled=i===0;next.disabled=i===N-1;dock.classList.toggle('dk',sps[i].classList.contains('dark'));
  document.querySelectorAll('.ov-i').forEach((b,k)=>b.classList.toggle('cur',k===i));
  try{history.replaceState(null,'','#slide-'+(i+1))}catch(e){}}
let raf;deck.addEventListener('scroll',()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>set(Math.round(deck.scrollLeft/deck.clientWidth)))},{passive:true});
prev.onclick=()=>go(cur-1);next.onclick=()=>go(cur+1);
function openOv(o){ovEl.classList.toggle('open',o);if(o)ovEl.querySelector('.ov-i.cur')?.focus()}
document.getElementById('grid').onclick=()=>openOv(true);document.getElementById('ovx').onclick=()=>openOv(false);
document.querySelectorAll('.ov-i').forEach(b=>b.onclick=()=>{openOv(false);go(+b.dataset.i,false)});
document.getElementById('fs').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await root.requestFullscreen()}catch(e){}};
addEventListener('keydown',e=>{if(e.target.closest&&e.target.closest('input,textarea'))return;
  if(ovEl.classList.contains('open')){if(e.key==='Escape')openOv(false);return}
  const k=e.key;if(['ArrowRight','PageDown',' '].includes(k)){e.preventDefault();go(cur+1)}
  else if(['ArrowLeft','PageUp'].includes(k)){e.preventDefault();go(cur-1)}
  else if(k==='Home'){e.preventDefault();go(0)}else if(k==='End'){e.preventDefault();go(N-1)}
  else if(k==='g'||k==='G')openOv(true);else if(k==='f'||k==='F')document.getElementById('fs').click()});
function fromHash(){const m=location.hash.match(/^#slide-(\d+)$/);return m?+m[1]-1:0}
addEventListener('hashchange',()=>{const i=fromHash();if(i!==cur)go(i,false)});
addEventListener('resize',()=>{fit();go(cur<0?0:cur,false)});
fit();const start=fromHash();requestAnimationFrame(()=>{go(start,false);set(start)});
}
