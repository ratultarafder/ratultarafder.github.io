import {LAND,PSI,TRACK,FENGWU} from './geo.js';
import {moving,onToggle} from './motion.js';

const KX=Math.cos(18*Math.PI/180);           // equirectangular, true at 18N
const still=matchMedia('(prefers-reduced-motion: reduce)');
const css=n=>getComputedStyle(document.documentElement).getPropertyValue(n).trim();

// Streamfunction at any point inside the data domain (bilinear). null outside.
export function psi(lon,lat){
  const x=(lon-72)*2,y=(26-lat)*2;
  if(x<0||y<0||x>=48||y>=36)return null;
  const i=x|0,j=y|0,u=x-i,v=y-j;
  return (PSI[j][i]*(1-u)+PSI[j][i+1]*u)*(1-v)+(PSI[j+1][i]*(1-u)+PSI[j+1][i+1]*u)*v;
}

function view(canvas,c,w,h){
  const r=Math.min(devicePixelRatio||1,2);
  canvas.width=w*r;canvas.height=h*r;
  const g=canvas.getContext('2d');g.setTransform(r,0,0,r,0,0);
  return Object.assign(g,{
    X:lon=>w*c.fx+(lon-c.lon)*KX*c.k, Y:lat=>h*c.fy-(lat-c.lat)*c.k,
    LON:x=>c.lon+(x-w*c.fx)/(KX*c.k), LAT:y=>c.lat-(y-h*c.fy)/c.k
  });
}

function base(g,w,h){
  g.fillStyle=css('--land');g.strokeStyle=css('--coast');g.lineWidth=1;g.lineJoin='round';
  g.beginPath();
  for(const r of LAND){for(let i=0;i<r.length;i+=2)g[i?'lineTo':'moveTo'](g.X(r[i]),g.Y(r[i+1]));g.closePath()}
  g.fill('evenodd');g.stroke();
  g.strokeStyle=css('--grid');g.beginPath();
  for(let l=40;l<=110;l+=5){g.moveTo(g.X(l),0);g.lineTo(g.X(l),h)}
  for(let l=0;l<=40;l+=5){g.moveTo(0,g.Y(l));g.lineTo(w,g.Y(l))}
  g.stroke();
}

// Marching squares on a quarter-degree grid.
function contours(g){
  const s=.25,seg=[[],[3,0],[0,1],[3,1],[1,2],[3,0,1,2],[0,2],[3,2],[2,3],[2,0],[0,1,2,3],[2,1],[1,3],[1,0],[0,3],[]];
  g.lineWidth=1;g.strokeStyle=css('--contour');
  for(let L=-13;L<=5;L++){
    g.setLineDash(L<0?[5,3]:[]);g.beginPath();
    for(let lat=25.75;lat>8;lat-=s)for(let lon=72;lon<95.5;lon+=s){
      const v=[psi(lon,lat),psi(lon+s,lat),psi(lon+s,lat-s),psi(lon,lat-s)];
      if(v.includes(null))continue;
      const e=seg[v.reduce((a,q,i)=>a|(q<L)<<i,0)];
      const P=[[lon,lat],[lon+s,lat],[lon+s,lat-s],[lon,lat-s]];
      for(let i=0;i<e.length;i++){
        const a=e[i],b=(a+1)%4,t=(L-v[a])/(v[b]-v[a]);
        g[i%2?'lineTo':'moveTo'](g.X(P[a][0]+t*(P[b][0]-P[a][0])),g.Y(P[a][1]+t*(P[b][1]-P[a][1])));
      }
    }
    g.stroke();
  }
  g.setLineDash([]);
}

// Draw a polyline up to fraction f of its length.
function line(g,pts,f,color,width){
  const p=pts.map(([a,b])=>[g.X(a),g.Y(b)]),d=p.slice(1).map((q,i)=>Math.hypot(q[0]-p[i][0],q[1]-p[i][1]));
  let left=d.reduce((a,b)=>a+b,0)*f;
  const path=new Path2D();path.moveTo(...p[0]);
  for(let i=0;i<d.length&&left>0;i++){const t=Math.min(1,left/(d[i]||1));path.lineTo(p[i][0]+t*(p[i+1][0]-p[i][0]),p[i][1]+t*(p[i+1][1]-p[i][1]));left-=d[i]}
  g.lineCap=g.lineJoin='round';
  g.strokeStyle=css('--land');g.lineWidth=width+3;g.stroke(path);
  g.strokeStyle=color;g.lineWidth=width;g.stroke(path);
}

function text(g,s,x,y,{size=13,color='--ink',style='',weight=600,align='left'}={}){
  g.font=`${style} ${weight} ${size}px Archivo, sans-serif`;g.textAlign=align;g.textBaseline='middle';
  g.lineJoin='round';g.strokeStyle=css('--land');g.lineWidth=3;g.strokeText(s,x,y);
  g.fillStyle=css(color);g.fillText(s,x,y);
}
function sea(g,s,lon,lat,size){g.font=`italic 450 ${size}px Archivo, sans-serif`;g.textAlign='center';g.fillStyle=css('--ink-2');g.fillText(s,g.X(lon),g.Y(lat))}

// data-mode: eye (home page opening), track (storm and forecast paths), band (page header)
export function storm(box,readout){
  const mode=box.dataset.mode,[cv,cf,ct]=box.querySelectorAll('canvas');
  let g,f,t,w,h,parts=[],raf=0,seen=false,t0=0,drawn=0,flow;
  const spawn=p=>{p.lon=72.5+Math.random()*23;p.lat=8.5+Math.random()*17;p.age=Math.random()*130|0;return p};
  function layout(){
    w=box.clientWidth;h=box.clientHeight;if(!w||!h)return;
    const wide=w>900&&mode!=='track',c={
      eye:wide?{lon:82.7,lat:17.95,fx:.73,fy:.5,k:Math.max(h/19,w/36)}:{lon:82.7,lat:17.95,fx:.5,fy:.5,k:Math.max(h/17,w/21)},
      track:{lon:82.6,lat:17.6,fx:.5,fy:.5,k:Math.max(h/16,w/21)},
      band:{lon:84,lat:16.4,fx:wide?.78:.7,fy:.5,k:Math.max(h/11,w/34)}}[mode];
    g=view(cv,c,w,h);base(g,w,h);
    const o=document.createElement('canvas'),q=view(o,c,w,h);
    contours(q);q.globalCompositeOperation='destination-in';
    const m=q.createLinearGradient(q.X(72),0,q.X(77),0);m.addColorStop(0,'#0000');m.addColorStop(1,'#000');q.fillStyle=m;q.fillRect(0,0,w,h);
    g.save();g.setTransform(1,0,0,1,0,0);g.drawImage(o,0,0);g.restore();
    if(w>560&&mode!=='band')sea(g,'Bay of Bengal',89.4,13.6,17);
    f=view(cf,c,w,h);t=view(ct,c,w,h);flow=css('--flow');
    parts=Array.from({length:Math.min(1200,w*h/750|0)},()=>spawn({}));
    if(!moving())drawn=1;tracks();
  }
  function tracks(){
    if(mode!=='track')return;
    t.clearRect(0,0,w,h);if(!drawn)return;
    line(t,FENGWU,drawn,css('--ai'),3.5);line(t,TRACK,drawn,css('--ink'),4);
    const x=t.X(88.75),y=t.Y(17.75);
    t.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=i%2?4.6:11;t[i?'lineTo':'moveTo'](x+r*Math.cos(a),y+r*Math.sin(a))}
    t.closePath();t.fillStyle=css('--ink');t.strokeStyle=css('--land');t.lineWidth=3;t.stroke();t.fill();
    text(t,'Forms 28 Aug',Math.min(x+46,w-8),y+30,{align:'right'});
    if(drawn===1){text(t,'What happened',t.X(78),t.Y(18.25),{align:'center'});text(t,'FengWu forecast',t.X(77.2),t.Y(21.6),{color:'--ai'})}
  }
  function step(now){
    raf=0;if(!moving()||!seen||!f)return;
    if(mode==='track'&&drawn<1){t0||=now;const u=Math.min(1,(now-t0)/3200);drawn=u<1?Math.max(.001,1-(1-u)**3):1;tracks()}
    f.globalCompositeOperation='destination-in';f.fillStyle='rgba(0,0,0,.93)';f.fillRect(0,0,w,h);
    f.globalCompositeOperation='source-over';f.lineWidth=1.25;
    const e=.25,B=[[],[],[]];
    for(const p of parts){
      const a=psi(p.lon,p.lat+e),b=psi(p.lon,p.lat-e),c=psi(p.lon+e,p.lat),d=psi(p.lon-e,p.lat);
      if(++p.age>130||a==null||b==null||c==null||d==null){spawn(p).age=0;continue}
      const x=p.lon,y=p.lat;p.lon-=(a-b)*.026;p.lat+=(c-d)*.026;     // wind follows the contours
      B[p.lon<74?0:p.lon<76?1:2].push(x,y,p.lon,p.lat);
    }
    B.forEach((b,i)=>{f.strokeStyle=`rgba(${flow},${[.15,.35,.65][i]})`;f.beginPath();
      for(let j=0;j<b.length;j+=4){f.moveTo(f.X(b[j]),f.Y(b[j+1]));f.lineTo(f.X(b[j+2]),f.Y(b[j+3]))}f.stroke()});
    raf=requestAnimationFrame(step);
  }
  const go=()=>{if(!moving()&&drawn<1){drawn=1;if(t)tracks()}if(!raf&&moving()&&seen)raf=requestAnimationFrame(step)};onToggle(go);
  new IntersectionObserver(([e])=>{seen=e.isIntersecting;go()},{threshold:mode==='track'?.25:0}).observe(box);
  let last='';new ResizeObserver(()=>{const k=box.clientWidth+'x'+box.clientHeight;if(k!==last){last=k;layout();go()}}).observe(box);
  if(readout){
    const idle=readout.textContent;
    box.addEventListener('pointermove',e=>{
      if(!g||e.pointerType==='touch')return;
      const b=box.getBoundingClientRect(),lon=g.LON(e.clientX-b.left),lat=g.LAT(e.clientY-b.top),v=psi(lon,lat);
      readout.textContent=v==null?idle:`${lat.toFixed(1)}°N ${lon.toFixed(1)}°E, streamfunction ${v.toFixed(1).replace('-','−')} million m²/s`;
    });
    box.addEventListener('pointerleave',()=>readout.textContent=idle);
  }
  document.fonts.ready.then(()=>{layout();go()});addEventListener('themechange',layout);
}

const CITY=[['Kolkata',88.36,22.57],['Nagpur',79.09,21.15],['Hyderabad',78.49,17.39],['Chennai',80.27,13.08],['Bhubaneswar',85.82,20.3]];
// Rings of equal distance around Visakhapatnam.
export function rings(box){
  const cv=box.querySelector('canvas'),C=[83.3,17.7];let state=[],pick='',from=[],raf=0;
  function draw(vals){
    const w=box.clientWidth,h=box.clientHeight;if(!w)return;
    const g=view(cv,{lon:C[0],lat:C[1],fx:.5,fy:.5,k:h/13.2},w,h);
    base(g,w,h);
    const kk=h/13.2/111.195,x=g.X(C[0]),y=g.Y(C[1]);
    state.forEach((s,i)=>{if(s.id===pick)return;g.beginPath();g.arc(x,y,vals[i]*kk,0,7);g.strokeStyle=css(s.c);g.globalAlpha=.42;g.lineWidth=1.5;g.setLineDash(s.dash?[6,5]:[]);g.stroke()});
    g.setLineDash([]);g.globalAlpha=1;
    for(const [n,a,b] of CITY){g.beginPath();g.arc(g.X(a),g.Y(b),3,0,7);g.fillStyle=css('--ink-2');g.fill();text(g,n,g.X(a)+8,g.Y(b),{weight:500,color:'--ink-2'})}
    const i=state.findIndex(s=>s.id===pick);
    if(i>=0){const s=state[i],r=vals[i]*kk;g.beginPath();g.arc(x,y,r,0,7);g.fillStyle=css(s.c+'-soft');g.fill();g.strokeStyle=css(s.c);g.lineWidth=3;g.stroke();
      text(g,`${Math.round(vals[i])} km`,x,y-Math.min(r,h/2-24)+(r>h/2-24?0:-14),{align:'center',size:16,weight:680,color:s.c})}
    g.beginPath();g.arc(x,y,5,0,7);g.fillStyle=css('--ink');g.fill();
    text(g,'Visakhapatnam',x+11,y+1);
  }
  const now=()=>draw(state.map(s=>s.km));
  new ResizeObserver(now).observe(box);addEventListener('themechange',now);document.fonts.ready.then(now);
  return (next,id)=>{
    from=state.length?state.map(s=>s.km):next.map(s=>s.km);state=next;pick=id;cancelAnimationFrame(raf);
    if(still.matches)return now();
    const a=from,t0=performance.now();
    (function tick(t){const u=Math.max(0,Math.min(1,(t-t0)/450)),e=1-(1-u)**3;draw(next.map((s,i)=>a[i]+(s.km-a[i])*e));if(u<1)raf=requestAnimationFrame(tick)})(t0);
  };
}
