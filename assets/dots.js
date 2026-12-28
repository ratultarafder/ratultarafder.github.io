// The same 900 dots draw every project. On the home page they rearrange as the story moves on.
import {LAND,TRACK,FENGWU} from './geo.js';
import {moving,onToggle} from './motion.js';
const N=900,STILL=3.6,TAU=Math.PI*2;
const clamp=x=>x<0?0:x>1?1:x,ease=u=>u<.5?4*u*u*u:1-(2-2*u)**3/2;
function rng(a){return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const settle=t=>ease(clamp((t%9)/3));                       // a model closing in on the data, every nine seconds
// n points spread evenly along a polyline
function along(P,n){
  const d=[0];for(let i=1;i<P.length;i++)d.push(d[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]));
  const L=d.at(-1),out=[];let j=1;
  for(let i=0;i<n;i++){const s=L*i/(n-1);while(j<P.length-1&&d[j]<s)j++;const u=(s-d[j-1])/((d[j]-d[j-1])||1);out.push([P[j-1][0]+u*(P[j][0]-P[j-1][0]),P[j-1][1]+u*(P[j][1]-P[j-1][1])])}
  return out;
}
const curve=(f,n=400)=>Array.from({length:n},(_,i)=>[i/(n-1),f(i/(n-1))]);

// Each scene returns at(i,t) -> [x, y, opacity, colour], in a unit box. Colour runs from ink (0) to the project's own (1).
const SCENES={
  collisions(r){
    const K=34,T=Array.from({length:K},(_,k)=>({a:k/K*TAU+r()*.25,k:(r()-.5)*5.5,l:.2+r()*.25,c:r()<.35?1:0}));
    const J=Array.from({length:N},()=>r());
    return{iso:1,at(i,t){
      if(i<170){const a=i/170*TAU;return[.5+.48*Math.cos(a),.5+.48*Math.sin(a),.35,0]}
      const q=T[i%K],u=(J[i]+t*.09)%1,s=u*q.l,a=q.a+q.k*s;
      return[.5+s*Math.cos(a),.5+s*Math.sin(a),Math.min(1,u*8)*Math.min(1,(1-u)*5),q.c]}};
  },
  crystal(r){
    const pk=[[.1,.28,.011],[.21,.95,.01],[.31,.42,.012],[.43,.68,.011],[.52,.2,.012],[.62,.5,.013],[.73,.26,.013],[.83,.36,.014],[.92,.17,.014]];
    const f=(x,sh=0,k=1)=>.88-.78*pk.reduce((a,[c,h,w])=>a+h*k/(1+((x-c-sh)/w)**2),.02);
    const O=along(curve(x=>f(x)),520).map(([x,y])=>[x,y+(r()-.5)*.035]),X=along(curve(x=>f(x)),N-520).map(p=>p[0]);
    return{at(i,t){
      if(i<520)return[...O[i],.55,0];
      const e=1-settle(t),x=X[i-520];return[x,f(x,.035*e,1-.45*e),1,1]}};
  },
  detector(r){
    const cut=[0,4,16,22,46,50],G=x=>.04+.92*(x+4)/54,B=[];
    for(let k=0;k<5;k++){const a=G(cut[k])+.004,b=G(cut[k+1])-.004;B.push(...along([[a,.2],[b,.2],[b,.8],[a,.8],[a,.2]],[50,72,56,96,46][k]))}
    const S=Array.from({length:N-B.length},()=>{const g=-Math.log((1-r())*(1-r())*(1-r()))*1.5,x=3+Math.min(g*1.25,26),s=(r()+r()+r()-1.5)*.32*Math.min(1,.35+x/14);return[x,s,r()]});
    return{at(i,t){
      if(i<B.length)return[...B[i],.4,0];
      const [x,s,o]=S[i-B.length],u=clamp(((t*.22+o*.45)%1.5)*1.25),X=-4+u*(x+4),v=clamp((X-1.5)/(x-1.5));
      return[G(X),.5+Math.max(-.275,Math.min(.275,s*v**1.4)),u<1?.9:.75,1]}};
  },
  tissue(r){
    const cells=[];for(let y=0;y<6;y++)for(let x=0;x<8;x++)cells.push([.1+x*.115+(y%2)*.05+(r()-.5)*.02,.1+y*.16+(r()-.5)*.02,.046+r()*.012]);
    const E=Array.from({length:18},()=>{let x=0,y=.08+r()*.84,a=(r()-.5)*.3;const P=[[x,y]];for(let k=0;k<22;k++){a+=(r()-.5)*(.25+k*.06);x+=Math.cos(a)*.032;y+=Math.sin(a)*.032;P.push([x,y])}return along(P,60)});
    const c=480,J=Array.from({length:N},()=>r());
    return{at(i,t){
      if(i<c){const q=cells[i%48],a=(i/48|0)/10*TAU;return[q[0]+q[2]*.8*Math.cos(a),q[1]+q[2]*1.25*Math.sin(a),.4,0]}
      const u=clamp(((t*.2+J[i])%1.4)),k=u**.75*J[(i*7)%N]**.6*59|0,p=E[i%18][k];return[p[0],p[1],.9,1]}};
  },
  learning(r){
    const f=x=>.52-.27*Math.sin(x*5.6+.5)-.1*Math.sin(x*11),P=Array.from({length:560},()=>{const x=.02+r()*.96;return[x,f(x)+(r()+r()+r()-1.5)*.2]}),X=along(curve(f),N-560).map(p=>p[0]);
    return{at(i,t){if(i<560)return[...P[i],.5,0];const x=X[i-560],e=settle(t);return[x,(.72-.4*x)*(1-e)+f(x)*e,1,1]}};
  },
  code(){
    const R=[[0,4,9,6],[1,5,3,8],[1,7,4],[2,3,10,5],[2,6,2,7],[0],[1,4,6],[2,9,3,4],[2,5,8],[1,3],[0,2,7],[1,8,5,3],[1,6,4]],C=[];
    R.forEach((s,y)=>{let x=s[0]*2.4;s.slice(1).forEach(n=>{for(let k=0;k<n*1.45;k++)for(const h of[0,1])C.push([x+k*.72,y+h*.34,y]);x+=n*1.05+1.1})});
    const box=along([[.62,.4],[.97,.4],[.97,.62],[.62,.62],[.62,.4]],120);
    for(let y=0;y<3;y++)for(let k=0;k<[24,20,12][y];k++)box.push([.655+k*.0125,.455+y*.055]);
    const M=N-box.length;
    return{at(i,t){
      const s=(t*1.9)%19;
      if(i>=M){const on=clamp((s-7.6)*1.5)*clamp((18.5-s)*2);return[...box[i-M],on*(i-M<120?.9:.75),1]}
      const [x,y,row]=C[i%C.length],hit=row===6||row===7,d=Math.abs(s-row);
      return[.03+x*.0262*(row>5&&row<9?.96:1),.06+y*.071,hit&&s>row?1:d<1?1:.45,hit&&s>row?1:0]}};
  },
  storm(r){
    const KX=.951,q=([a,b])=>[.5+(a-83.2)*KX/19,.5-(b-17.2)/19],L=[];
    for(const p of LAND)for(let i=2;i<p.length;i+=2){const[a,b,c,d]=[p[i-2],p[i-1],p[i],p[i+1]],n=Math.max(1,Math.hypot(c-a,d-b)/.09|0);
      for(let k=0;k<n;k++){const x=a+(c-a)*k/n,y=b+(d-b)*k/n;if(x>73.4&&x<92.8&&y>7.9&&y<26)L.push(q([x,y]))}}
    const c=460,A=along(TRACK.map(q),220),B=along(FENGWU.map(q),N-c-220);
    return{iso:1,at(i,t){
      if(i<c)return[...L[(i*L.length/c)|0],.42,0];
      const s=(t%9)/4;if(i<c+220){const k=i-c;return[...A[k],k/220<s?1:.12,0]}
      const k=i-c-220;return[...B[k],k/B.length<s?1:.12,1]}};
  },
  timeline(){
    const C=[],clips=[[.0,.2,0,0],[.21,.5,0,1],[.51,.72,0,0],[.73,1,0,1],[.08,.3,1,1],[.42,.66,1,0],[0,1,2,0],[.14,.34,3,0],[.37,.6,3,1],[.64,.9,3,0]],n=820;
    const area=clips.reduce((a,c)=>a+(c[1]-c[0]),0);
    for(const[a,b,y,c]of clips){const m=Math.round(n*(b-a)/area/5);for(let k=0;k<m;k++)for(let h=0;h<5;h++){
      const x=a+.008+(b-a-.016)*k/(m-1||1);C.push(y===2?[x,.6+(h-2)*.034*Math.abs(Math.sin(x*41)*Math.cos(x*13)),c]:[x,.13+y*.2+h*.031,c])}}
    return{at(i,t){
      const px=(t*.11)%1;if(i>=n)return[px,.06+(i-n)/(N-n)*.86,1,1];
      const[x,y,c]=C[i%C.length];return[x,y,Math.abs(x-px)<.05?1:x<px?.8:.4,c]}};
  },
  letter(){
    const L=.04,R=.96,T=.2,B=.84,out=along([[L,T],[L,B],[R,B],[R,T]],300),low=[...along([[L,B],[.4,.53]],90),...along([[R,B],[.6,.53]],90)],lines=[];
    for(const[y,n]of[[.0,30],[.07,34],[.14,24],[.21,31]])for(let k=0;k<n;k++)lines.push([.2+k*.0177,y]);
    const F=N-out.length-low.length-lines.length;
    return{at(i,t){
      const c=t%10,o=ease(clamp((c-.8)/1.3))*(1-ease(clamp((c-7.8)/1.3)));       // the flap opens, the letter rises, and back
      if(i<300)return[...out[i],.8,0];i-=300;
      if(i<180)return[...low[i],.55,0];i-=180;
      if(i<lines.length){const[x,y]=lines[i],Y=.5+y-.3*o;return[x,Y,.15+.85*o*(Y<.62?1:.4),1]}i-=lines.length;
      const u=i/(F-1),v=1-Math.abs(2*u-1);return[L+(R-L)*u,T+v*(.4-.58*o),1,o>.5?0:1]}};
  },
  aperture(){
    return{iso:1,at(i,t){
      if(i<240){const a=i/240*TAU;return[.5+.47*Math.cos(a),.5+.47*Math.sin(a),.8,0]}
      const k=i%7,u=((i/7|0)-34)/94,a=k/7*TAU+.25*Math.sin(t*.6),o=.2+.085*Math.sin(t*.6),b=a+TAU/7,
        x0=o*Math.cos(a),y0=o*Math.sin(a),dx=Math.cos(b)-Math.cos(a),dy=Math.sin(b)-Math.sin(a),l=Math.hypot(dx,dy),ux=dx/l,uy=dy/l,
        p=x0*ux+y0*uy,m=-p+Math.sqrt(Math.max(0,p*p-x0*x0-y0*y0+.2209)),s=Math.max(0,u)*m;
      return[.5+x0+ux*s,.5+y0+uy*s,.85,1]}};
  }
};
const made={},scene=n=>made[n]||=SCENES[n](rng(n.length*7919+n.charCodeAt(0)));

function rgb(s){s=s.trim();if(s[0]==='#'){if(s.length===4)s='#'+[...s.slice(1)].map(c=>c+c).join('');return[1,3,5].map(i=>parseInt(s.slice(i,i+2),16))}return s.match(/[\d.]+/g).slice(0,3).map(Number)}

function field(box){
  const cv=document.createElement('canvas');box.append(cv);
  const g=cv.getContext('2d'),cur=new Float32Array(N*4),from=new Float32Array(N*4);
  let mx=0,my=0,near=0,over=false,S,w=0,h=0,seen=false,raf=0,t0=0,sw0=-1e9,host=box,ink,acc,prev,first=true;
  const colours=()=>{const c=getComputedStyle(host);ink=rgb(c.getPropertyValue('--ink'));acc=rgb(c.getPropertyValue('--p'))};
  function paint(now){
    const r=Math.min(devicePixelRatio||1,2);
    if(cv.width!==Math.round(w*r)||cv.height!==Math.round(h*r)){cv.width=Math.round(w*r);cv.height=Math.round(h*r)}
    g.setTransform(r,0,0,r,0,0);g.clearRect(0,0,w,h);
    let bw=Math.min(w*.92,h*1.5),bh=Math.min(h*.88,w*.92);if(S.iso)bw=bh=Math.min(w,h)*.92;
    const t=moving()?Math.max(0,now-t0)/1000:STILL,x0=(w-bw)/2,y0=(h-bh)/2,R=Math.max(1.15,Math.min(w,h)/300),B=[[],[],[],[],[]];
    const k=moving()?clamp((now-sw0)/1500):1,Q=Math.min(95,w*.2);near+=((over?1:0)-near)*.1;
    for(let i=0;i<N;i++){
      const p=S.at(i,t),j=i*4;let x=x0+p[0]*bw,y=y0+p[1]*bh,a=p[2],c=p[3];
      if(k<1){const e=ease(clamp(k*1.3-.3*(i%97)/97));x=from[j]+(x-from[j])*e;y=from[j+1]+(y-from[j+1])*e;a=from[j+2]+(a-from[j+2])*e;c=from[j+3]+(c-from[j+3])*e}
      cur[j]=x;cur[j+1]=y;cur[j+2]=a;cur[j+3]=c;
      if(near>.01){const dx=x-mx,dy=y-my,q=Math.hypot(dx,dy);if(q<Q&&q>.1){const f=(1-q/Q)**2*30*near;x+=dx/q*f;y+=dy/q*f}}      // dots part around the cursor
      B[Math.round(c*4)].push(x,y,a);
    }
    const A=acc.map((v,i)=>prev?prev[i]+(v-prev[i])*k:v);
    B.forEach((b,q)=>{g.fillStyle=`rgb(${ink.map((v,i)=>v+(A[i]-v)*q/4|0)})`;for(let i=0;i<b.length;i+=3){if(b[i+2]<.02)continue;g.globalAlpha=b[i+2];g.beginPath();g.arc(b[i],b[i+1],R,0,TAU);g.fill()}});
    g.globalAlpha=1;
  }
  function step(now){raf=0;if(!w||!S)return;paint(now);if(seen&&moving())raf=requestAnimationFrame(step)}
  const go=()=>{if(!raf)raf=requestAnimationFrame(step)};
  new ResizeObserver(()=>{w=box.clientWidth;h=box.clientHeight;go()}).observe(box);
  let born=false;
  new IntersectionObserver(([e])=>{
    seen=e.isIntersecting;if(!seen)return;
    if(!born){born=true;const a=box.clientWidth,b=box.clientHeight;      // the dots gather the first time a figure is seen
      for(let i=0;i<N;i++){from[i*4]=Math.random()*a;from[i*4+1]=Math.random()*b;from[i*4+2]=0;from[i*4+3]=0}t0=sw0=performance.now()}
    go();
  },{threshold:.15}).observe(box);
  box.addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;const r=box.getBoundingClientRect();mx=e.clientX-r.left;my=e.clientY-r.top;over=true});
  box.addEventListener('pointerleave',()=>over=false);
  addEventListener('themechange',()=>{prev=null;colours();go()});onToggle(go);
  return(name,el=box)=>{
    const now=performance.now();prev=acc;host=el;colours();
    if(first){prev=null;first=false}else{from.set(cur);sw0=now}
    S=scene(name);t0=now;go();
  };
}

export function setup(){
  document.querySelectorAll('[data-dots]').forEach(b=>field(b)(b.dataset.dots));
  const talk=document.querySelector('.talk');
  if(talk){
    const draw=field(talk.querySelector('.stage')),form=talk.querySelector('#topics');
    const set=()=>{const q=form.querySelector(':checked'),l=q.parentElement;
      talk.style.setProperty('--p',getComputedStyle(l).getPropertyValue('--p'));
      talk.querySelectorAll('.answer').forEach(a=>a.hidden=a.id!=='topic-'+q.value);draw(q.dataset.scene,l)};
    form.onchange=set;addEventListener('themechange',()=>{talk.style.removeProperty('--p');set()});set();
  }
  const story=document.querySelector('.story');if(!story)return;
  const show=field(story.querySelector('.stage')),cap=story.querySelector('.stagecap'),rail=[...story.querySelectorAll('.rail a')],ch=[...story.querySelectorAll('.chapter')];let on;
  const pick=()=>{
    const small=innerWidth<900,line=innerHeight*(small?.66:.5);
    let best=ch[0];for(const c of ch)if(c.getBoundingClientRect().top<line)best=c;
    if(best===on)return;on=best;ch.forEach((c,i)=>{c.classList.toggle('on',c===on);c===on?rail[i].setAttribute('aria-current','step'):rail[i].removeAttribute('aria-current')});
    story.style.setProperty('--p',getComputedStyle(on).getPropertyValue('--p'));cap.textContent=on.dataset.cap;show(on.dataset.scene,on);
  };
  addEventListener('scroll',pick,{passive:true});addEventListener('resize',pick);
  addEventListener('themechange',()=>{on=null;pick()});pick();
}
