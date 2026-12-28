// An illustrative electron shower: energy halves at each branching. The measured energies are in the caption.
import {moving} from './motion.js';
let host=document.documentElement;const css=n=>getComputedStyle(host).getPropertyValue(n).trim();
const LAY=[[0,4,'GAGG','#c9a400'],[4,16,'PWO','--ink'],[16,22,'BGO','#1398ad'],[22,46,'PWO','--ink'],[46,50,'LYSO','#3a66d6']];
function make(){
  const out=[];
  (function go(x,y,a,E,t){
    if(E<.035||out.length>900)return;
    const L=(x<4?1.5:.85)*-Math.log(1-Math.random()*.95)+.25,x2=x+Math.cos(a)*L,y2=y+Math.sin(a)*L;
    out.push([x,y,x2,y2,t,t+L,E]);
    if(Math.abs(y2)>3.4||x2>50)return;
    const k=.3+Math.random()*.4,s=.1+.16/Math.sqrt(E+.1);
    go(x2,y2,a+(Math.random()-.5)*s,E*k,t+L);go(x2,y2,a+(Math.random()-.5)*s,E*(1-k),t+L);
  })(0,0,0,10,0);
  return out;
}
export function shower(box){
  host=box;
  const cv=box.querySelector('canvas'),still=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let S=make(),t0=0,raf=0,seen=false,g,w,h;
  function paint(T){
    const r=Math.min(devicePixelRatio||1,2);w=box.clientWidth;h=box.clientHeight;if(!w)return;
    if(cv.width!==(w*r|0)||cv.height!==(h*r|0)){cv.width=w*r;cv.height=h*r}
    g=cv.getContext('2d');g.setTransform(r,0,0,r,0,0);g.clearRect(0,0,w,h);
    const k=(w-24)/56,X=x=>12+(x+5)*k,cy=h*.46,Hh=Math.min(h*.3,k*7),Y=y=>cy+y*Hh/3.6;
    for(const [a,b,n,c] of LAY){
      const col=c[0]==='#'?c:css(c);
      g.globalAlpha=.13;g.fillStyle=col;g.fillRect(X(a),cy-Hh,X(b)-X(a)-2,2*Hh);
      g.globalAlpha=.75;g.strokeStyle=col;g.lineWidth=1;g.strokeRect(X(a)+.5,cy-Hh+.5,X(b)-X(a)-3,2*Hh-1);
      g.globalAlpha=1;g.fillStyle=css('--ink-2');g.font='560 13px Archivo, sans-serif';g.textAlign='center';g.fillText(n,(X(a)+X(b))/2-1,cy+Hh+20);
    }
    g.lineCap='round';g.strokeStyle=css('--p');
    const lead=Math.min(1,T/5);g.lineWidth=2.5;g.beginPath();g.moveTo(X(-5),cy);g.lineTo(X(-5+5*lead),cy);g.stroke();
    const t=T-5;
    for(const [a,b,c,d,s,e,E] of S){if(t<s)continue;const u=Math.min(1,(t-s)/(e-s));
      g.globalAlpha=Math.min(1,.35+E*.2);g.lineWidth=Math.min(2.6,.8+E*.25);g.beginPath();g.moveTo(X(a),Y(b));g.lineTo(X(a+(c-a)*u),Y(b+(d-b)*u));g.stroke()}
    g.globalAlpha=1;
  }
  function step(now){
    raf=0;if(!seen)return;
    if(!moving()){paint(99);setTimeout(()=>{if(seen&&!raf)raf=requestAnimationFrame(step)},500);return}
    t0||=now;const T=(now-t0)/110;if(T>50){S=make();t0=now}
    paint(Math.min(T,40));raf=requestAnimationFrame(step);
  }
  if(still){new ResizeObserver(()=>paint(99)).observe(box);addEventListener('themechange',()=>paint(99));return}
  new IntersectionObserver(([e])=>{seen=e.isIntersecting;if(seen&&!raf)raf=requestAnimationFrame(step)}).observe(box);
}
