// One switch pauses every animation on the site.
let run=!matchMedia('(prefers-reduced-motion: reduce)').matches;
try{if(localStorage.motion==='off')run=false}catch{}
const wake=new Set();
export const moving=()=>run;
export const onToggle=f=>wake.add(f);
export function setupToggles(){
  const all=document.querySelectorAll('.wind'),label=()=>all.forEach(b=>b.textContent=(run?'Pause':'Play')+(b.dataset.what||' animation'));
  label();all.forEach(b=>b.onclick=()=>{run=!run;try{localStorage.motion=run?'on':'off'}catch{}label();wake.forEach(f=>f())});
}
