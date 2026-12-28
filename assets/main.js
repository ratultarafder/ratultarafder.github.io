import {SYS,PAIRS} from './data.js';
import {setupToggles} from './motion.js';
const $=(s,r=document)=>r.querySelector(s);
const root=document.documentElement;

$('#theme').onclick=()=>{
  const n=root.dataset.theme==='dark'?'light':'dark';root.dataset.theme=n;
  try{localStorage.theme=n}catch{}
  dispatchEvent(new Event('themechange'));
};

root.classList.add('js');
const seen=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting){e.target.classList.add('in');seen.unobserve(e.target)}}),{threshold:.3});
document.querySelectorAll('[data-in]').forEach(e=>seen.observe(e));

/* numbers count up once, when they come into view */
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
if(!calm){const up=new IntersectionObserver(es=>es.forEach(e=>{
  if(!e.isIntersecting)return;up.unobserve(e.target);
  const n=+e.target.dataset.n,t0=performance.now();
  (function f(t){const u=Math.min(1,Math.max(0,t-t0)/1100);e.target.textContent=Math.round(n*(1-(1-u)**3));if(u<1)requestAnimationFrame(f)})(t0);
}),{threshold:.6});document.querySelectorAll('[data-n]').forEach(e=>up.observe(e))}

const maps=document.querySelectorAll('[data-mode]');
if(maps.length)import('./map.js').then(m=>maps.forEach(b=>m.storm(b,$('#readout'))));
setupToggles();
if($('[data-dots],.story,.talk'))import('./dots.js').then(m=>m.setup());
if($('#shower'))import('./shower.js').then(m=>m.shower($('#shower')));

/* quick search */
const find=$('#find'),q=$('#q'),hits=$('#hits');
if(find){
  const all=[...hits.querySelectorAll('a')];
  const open=()=>{q.value='';filter();find.showModal();q.focus()};
  function filter(){const w=q.value.toLowerCase().split(/\s+/).filter(Boolean);let n=0;
    all.forEach(a=>{const ok=w.every(x=>(a.textContent+' '+a.dataset.k).toLowerCase().includes(x));a.parentElement.hidden=!ok;n+=ok});$('#none').hidden=n>0}
  $('#search').onclick=open;q.oninput=filter;
  addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='k'){e.preventDefault();find.open?find.close():open()}});
  find.addEventListener('keydown',e=>{
    const v=all.filter(a=>!a.parentElement.hidden),i=v.indexOf(document.activeElement);
    if(e.key==='ArrowDown'){e.preventDefault();v[Math.min(i+1,v.length-1)]?.focus()}
    if(e.key==='ArrowUp'){e.preventDefault();i>0?v[i-1].focus():q.focus()}
    if(e.key==='Enter'&&e.target===q&&v[0]){e.preventDefault();v[0].click()}
  });
  find.onclick=e=>{if(e.target===find||e.target.closest('a'))find.close()};
  if(!/Mac|iPhone|iPad/.test(navigator.platform))$('#search kbd').textContent='Ctrl K';
}

if($('#rings'))import('./map.js').then(({rings})=>{
  const draw=rings($('#rings')),list=$('#systems');let day=0,pick='aurora';
  const max=730;
  list.innerHTML=SYS.map(s=>`<li><button type="button" data-id="${s.id}" style="--c:var(${s.c})"><span>${s.name}</span><span class="bar" aria-hidden="true"><b></b><u></u></span><span class="num"></span></button></li>`).join('');
  function show(){
    for(const s of SYS){
      const b=$(`[data-id=${s.id}]`,list),[m,lo,hi]=s.err[day];
      b.setAttribute('aria-pressed',s.id===pick);
      $('b',b).style.width=m/max*100+'%';Object.assign($('u',b).style,{left:lo/max*100+'%',width:(hi-lo)/max*100+'%'});
      $('.num',b).textContent=m+' km';b.title=`95% interval ${lo} to ${hi} km`;
    }
    draw(SYS.map(s=>({id:s.id,c:s.c,dash:s.dash,km:s.err[day][0]})),pick);
    const s=SYS.find(s=>s.id===pick),[m,lo,hi]=s.err[day],ref=SYS[s.id==='aurora'||s.id==='fcn'?3:4],d=m-ref.err[day][0];
    $('#say').textContent=`On day ${day+1}, ${s.name} misses the storm centre by ${m} km on average (95% interval ${lo} to ${hi} km)`+
      (s.c==='--ec'?'.':`, ${Math.abs(d)} km ${d<0?'less':'more'} than the ${ref.name}.`);
  }
  list.onclick=e=>{const b=e.target.closest('button');if(b){pick=b.dataset.id;show()}};
  $('#days').onchange=e=>{day=+e.target.value;show()};
  show();
});

const copy=$('#copy');
if(copy)copy.onclick=async()=>{
  try{await navigator.clipboard.writeText(copy.dataset.mail);copy.textContent='Copied'}
  catch{copy.textContent='Copy failed, select the address'}
  setTimeout(()=>copy.textContent='Copy address',2500);
};

/* charts on the case study page */
let W=820;const el=(h)=>{const t=document.createElement('template');t.innerHTML=h;return t.content};
function spread(ys,gap){const o=ys.map((y,i)=>({y,i})).sort((a,b)=>a.y-b.y);for(let k=0;k<40;k++)for(let i=1;i<o.length;i++){const d=gap-(o[i].y-o[i-1].y);if(d>0){o[i].y+=d/2;o[i-1].y-=d/2}}const r=[];o.forEach(q=>r[q.i]=q.y);return r}

function fit(box,draw){let last=0;new ResizeObserver(()=>{const w=Math.round(box.clientWidth);if(w&&w!==last){last=w;W=w;box.replaceChildren();draw()}}).observe(box)}
function lines(box,{series,x,xs=x,ticks,H,top,fmt,yl,band}){
  const w0=W,small=W<560,right=small?122:150,l=small?38:48,b=44,t=30,pw=W-l-right,X=i=>l+pw*i/(x.length-1),Y=v=>t+(H-t-b)*(1-v/top);
  const lab=spread(series.map(s=>Y(s.v.at(-1)[0])),17);
  let h=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${box.dataset.alt}"><text x="0" y="12">${yl}</text>`;
  for(const v of ticks)h+=`<line x1="${l}" x2="${l+pw}" y1="${Y(v)}" y2="${Y(v)}" stroke="var(--rule)"/><text x="${l-10}" y="${Y(v)+4}" text-anchor="end">${fmt(v)}</text>`;
  (small?xs:x).forEach((s,i)=>h+=`<text x="${X(i)}" y="${H-b+24}" text-anchor="${i?i==x.length-1?'end':'middle':'start'}">${s}</text>`);
  if(band)for(const s of series.filter(s=>band.includes(s.name)))h+=`<path fill="var(${s.c}-soft)" d="M${s.v.map((p,i)=>X(i)+','+Y(p[1])).join('L')}L${s.v.map((p,i)=>X(i)+','+Y(p[2])).reverse().join('L')}Z"/>`;
  series.forEach((s,k)=>{h+=`<path fill="none" stroke="var(${s.c})" stroke-width="2.5" stroke-linejoin="round" ${s.dash?'stroke-dasharray="7 5"':''} d="M${s.v.map((p,i)=>X(i)+','+Y(p[0])).join('L')}"/>`+
    s.v.map((p,i)=>`<circle cx="${X(i)}" cy="${Y(p[0])}" r="4" fill="var(${s.c})" stroke="var(--page)" stroke-width="2"/>`).join('')+
    `<text class="on" x="${X(x.length-1)+12}" y="${lab[k]+4}">${s.name}</text>`});
  h+=`<line class="hair" y1="${t}" y2="${H-b}" stroke="var(--ink-2)" opacity="0"/></svg><div class="tip"></div>`;
  box.append(el(h));
  const svg=$('svg',box),tip=$('.tip',box),hair=$('.hair',box);
  box.onpointermove=e=>{
    const r=svg.getBoundingClientRect(),i=Math.max(0,Math.min(x.length-1,Math.round(((e.clientX-r.left)/r.width*w0-l)/pw*(x.length-1))));
    hair.setAttribute('x1',X(i));hair.setAttribute('x2',X(i));hair.setAttribute('opacity',.5);
    tip.innerHTML=`<strong>${x[i]}</strong><br>`+series.map(s=>[s.v[i][0],s.name]).sort((a,b)=>b[0]-a[0]).map(q=>`${fmt(q[0])} ${q[1]}`).join('<br>');
    const px=X(i)/w0*r.width;tip.style.opacity=1;tip.style.top='20px';tip.style.left=(px>r.width/2?px-tip.offsetWidth-14:px+14)+'px';
  };
  box.onpointerleave=()=>{tip.style.opacity=0;hair.setAttribute('opacity',0)};
}

const E=$('#c-error'),L=$('#c-lead'),P=$('#c-pairs');
if(E)fit(E,()=>lines(E,{series:SYS.map(s=>({...s,v:s.err})),x:[1,2,3,4,5].map(d=>'Day '+d),xs:['Day 1','2','3','4','5'],ticks:[0,200,400,600],top:740,H:430,fmt:v=>v+'',yl:'Mean track position error, km',band:['Aurora 1.5','ECMWF ensemble']}));
if(L)fit(L,()=>lines(L,{series:SYS.map(s=>({...s,v:s.det.map(v=>[v])})),x:['Started 24 h before genesis','Started 120 h before genesis'],xs:['24 h before','120 h before'],ticks:[0,.25,.5,.75,1],top:1,H:400,fmt:v=>(v*100).toFixed(0)+'%',yl:'Share of storm’s life the forecast holds it'}));

if(P)fit(P,()=>{
  const box=P,small=W<560,l=small?20:190,X=v=>l+(v+200)/450*(W-l-(small?6:20)),rh=small?92:68,up=small?30:0,t=46,H=t+rh*4+38;
  let h=`<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${box.dataset.alt}">`;
  for(const v of [-200,-100,0,100,200])h+=`<line x1="${X(v)}" x2="${X(v)}" y1="${t-10}" y2="${H-32}" stroke="var(${v?'--rule':'--ink'})"/><text x="${X(v)}" y="${H-10}" text-anchor="middle">${v>0?'+':v<0?'−':''}${Math.abs(v)}${v?'':' km'}</text>`;
  h+=`<text class="on" x="${X(0)-14}" y="18" text-anchor="end">AI model closer</text><text class="on" x="${X(0)+14}" y="18">ECMWF closer</text>`;
  PAIRS.forEach((p,i)=>{const y=t+rh*i+18+up;h+=small?`<rect y="${y-34}" width="${W}" height="20" fill="var(--page)"/><text x="0" y="${y-19}"><tspan font-weight="650" fill="var(--ink)">${p.a}</tspan> against the ${p.b}</text>`:`<text class="on" x="0" y="${y+6}">${p.a}</text><text x="0" y="${y+23}">against the ${p.b}</text>`;
    [['L','Lows'],['D','Depressions']].forEach(([k,n],j)=>{const [m,a,b]=p[k],yy=y+j*20;
      h+=`<g><title>${p.a}, ${n.toLowerCase()}: ${m} km, 95% interval ${a} to ${b}</title><rect x="${X(a)}" y="${yy-10}" width="${X(b)-X(a)}" height="20" fill="transparent"/><line x1="${X(a)}" x2="${X(b)}" y1="${yy}" y2="${yy}" stroke="var(--ai)" stroke-width="2"/><circle cx="${X(m)}" cy="${yy}" r="5.5" fill="var(${j?'--ai':'--page'})" stroke="var(--ai)" stroke-width="2"/></g>`})});
  box.append(el(h+'</svg>'));
});
