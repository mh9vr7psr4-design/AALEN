(()=>{'use strict';const root = document.documentElement;
const overlay = document.getElementById("intro");
const skip = document.getElementById("intro-skip");
const stageHost = document.getElementById("intro-b01-stage");
const compact = matchMedia("(max-width:900px)").matches;
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const visitKey = "len-b01-played";
let returning = false;
try { returning = sessionStorage.getItem(visitKey) === "yes"; } catch {}

if (reduceMotion || (compact && returning) || !stageHost.attachShadow) {
  root.classList.add("intro-reveal");
  return;
}

const listeners = new AbortController();
let fallback;
function finish() {
  clearTimeout(fallback);
  cancelAnimationFrame(raf);
  listeners.abort();
  overlay.hidden = true;
  stageHost.style.removeProperty("mask-image");
  stageHost.style.removeProperty("-webkit-mask-image");
  shadow.replaceChildren();
  root.classList.add("intro-reveal");
  root.classList.remove("intro-lock");
  if (compact) {
    try { sessionStorage.setItem(visitKey, "yes"); } catch {}
  }
}

const shadow = stageHost.attachShadow({ mode: "open" });
shadow.append(document.getElementById("len-b01-template").content.cloneNode(true));
const $=s=>shadow.querySelector(s),stage=$('#stage'),back=$('#back'),art=$('#art'),b=back.getContext('2d'),c=art.getContext('2d'),fly=$('#fly'),left=$('.left'),right=$('.right'),paper=$('#paper'),intro=$('#introtype'),manifest=$('#manifest');const D=7.6,clamp=(x,a=0,z=1)=>Math.min(z,Math.max(a,x)),lerp=(a,b,t)=>a+(b-a)*t,E=x=>{x=clamp(x);return x*x*x*(x*(x*6-15)+10)},seg=(t,a,z)=>E((t-a)/(z-a)),easeOut=x=>1-Math.pow(1-clamp(x),3);let W,H,dpr,mobile,start=0,raf=0,done=false,px=0,py=0,mx=0,my=0;function size(){W=innerWidth;H=innerHeight;mobile=W<651;dpr=Math.min(devicePixelRatio||1,compact?1.2:1.75);for(const cv of [back,art]){cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr)}for(const ctx of [b,c])ctx.setTransform(dpr,0,0,dpr,0,0);}let chars=[];for(const el of [$('#zh'),$('#en')]){const text=el.textContent;el.textContent='';[...text].forEach((g,i)=>{const s=document.createElement('span');s.className='g';s.textContent=g===' '?'\u00a0':g;el.append(s);chars.push([s,i,text.length])})}const noise=document.createElement('canvas');noise.width=noise.height=160;const n=noise.getContext('2d'),nd=n.createImageData(160,160);let seed=81;function rand(){seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}for(let i=0;i<nd.data.length;i+=4){let v=rand()*255;nd.data[i]=nd.data[i+1]=nd.data[i+2]=v;nd.data[i+3]=24}n.putImageData(nd,0,0);const dust=Array.from({length:compact?42:85},()=>[rand(),rand(),rand(),rand()]);const grain=compact?null:c?.createPattern(noise,'repeat');const S=()=>Math.min(W,H);function line(ctx,pts,color,w=1){ctx.beginPath();pts.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke()}
function orbit(cx,cy,rx,ry,tilt,phase,alpha,ink,t){if(alpha<.005)return;const step=74;for(let k=0;k<2;k++){c.beginPath();for(let j=0;j<=step;j++){const a=phase+(j/step)*(Math.PI*(k?1.6:.72)),x=rx*Math.cos(a),y=ry*Math.sin(a);const X=cx+x*Math.cos(tilt)-y*Math.sin(tilt),Y=cy+x*Math.sin(tilt)+y*Math.cos(tilt);j?c.lineTo(X,Y):c.moveTo(X,Y)}c.lineWidth=k?.65:1.65;c.strokeStyle=ink?`rgba(66,50,115,${alpha*(k?.35:.8)})`:`rgba(201,188,255,${alpha*(k?.42:.95)})`;c.stroke()}}
function camera(x,y,s,a,rot){if(a<=0)return;c.save();c.translate(x,y);c.rotate(rot);c.scale(s,s);c.globalAlpha=a;c.strokeStyle='#b9a7ef';c.lineWidth=1.2/s;c.fillStyle='#171322';c.beginPath();c.roundRect(-51,-32,102,64,7);c.fill();c.stroke();c.beginPath();c.moveTo(-28,-32);c.lineTo(-18,-45);c.lineTo(13,-45);c.lineTo(23,-32);c.stroke();for(const r of [24,17,8]){c.beginPath();c.arc(4,1,r,0,Math.PI*2);c.stroke()}c.fillStyle='#e5d9ff';c.fillRect(34,-24,9,6);c.restore()}
function moon(x,y,r,a,t){if(a<=0)return;c.save();c.translate(x,y);c.rotate(-.35+t*.12);c.globalAlpha=a;let g=c.createRadialGradient(-r*.35,-r*.4,r*.1,0,0,r);g.addColorStop(0,'#f5eaff');g.addColorStop(.55,'#baa8e9');g.addColorStop(1,'#58468f');c.fillStyle=g;c.beginPath();c.arc(0,0,r,0,Math.PI*2);c.fill();c.globalCompositeOperation='destination-out';c.beginPath();c.arc(r*.52,-r*.15,r*.86,0,Math.PI*2);c.fill();c.globalCompositeOperation='source-over';c.restore()}
function letter(g,x,y,s,r,alpha,ink){c.save();c.translate(x,y);c.rotate(r);c.globalAlpha=alpha;c.font=`900 ${s}px Arial`;c.textAlign='center';c.textBaseline='middle';c.fillStyle=ink?'#1b1722':'#f0eaff';c.fillText(g,0,0);c.restore()}
function draw(t){const s=S(),cx=W*.5,cy=H*.5;px+=(mx-px)*.08;py+=(my-py)*.08;b.clearRect(0,0,W,H);c.clearRect(0,0,W,H);b.fillStyle='#0b0a10';b.fillRect(0,0,W,H);let g=b.createRadialGradient(W*.64+px*18,H*.42+py*14,0,W*.64,H*.42,Math.max(W,H)*.7);g.addColorStop(0,'#3b2b61');g.addColorStop(.32,'#1c172f');g.addColorStop(1,'#0b0a10');b.globalAlpha=.76*(1-seg(t,2.6,3.5));b.fillStyle=g;b.fillRect(0,0,W,H);b.globalAlpha=1;
let wipe=seg(t,2.65,3.35);paper.style.clipPath=`circle(${wipe*150}% at ${50+8*Math.sin(t)}% 50%)`;let ink=t>3.01;const darkA=1-seg(t,2.65,3.18);let open=seg(t,0,.62),dive=seg(t,1.7,2.75),flyA=open*(1-seg(t,2.12,2.78));let fx=mobile?cx:W*.65,fy=mobile?H*.52:cy;const ff=seg(t,.5,1.8);fx+=s*(.06*Math.sin(t*2.1)-.18*dive)+px*12;fy+=s*(.035*Math.sin(t*2.7)-.03*dive)+py*9;let scale=lerp(.38,1.02,open)+.1*ff+.8*dive;fly.style.opacity=flyA;fly.style.transform=`translate3d(${fx}px,${fy}px,0) translate(-50%,-50%) perspective(850px) rotateZ(${lerp(-23,7,open)+dive*90}deg) rotateY(${Math.sin(t*2.5)*23+dive*63+px*8}deg) rotateX(${Math.sin(t*3.1)*10+py*5}deg) scale(${scale})`;let flap=16+42*Math.pow(Math.sin(t*5.8),2);left.style.transform=`rotateY(${flap}deg)`;right.style.transform=`rotateY(${-flap*.93}deg)`;intro.style.opacity=seg(t,.12,.6)*(1-seg(t,1.55,2.2));intro.style.transform=`translate3d(${lerp(-26,0,open)-dive*65}px,${-dive*20}px,0) skewX(${-dive*9}deg)`;
let arcA=seg(t,.1,.8)*(1-seg(t,2.35,3.3));for(let i=0;i<4;i++){orbit(fx,fy,s*(.27+i*.052)*(1+dive*.9),s*(.065+i*.026),-.6+i*.49+t*.35,t*2.5+i*1.2,arcA*(1-i*.13),false,t)}
for(const [u,v,z,q] of dust){let a=arcA*(.14+.52*z);let ang=u*6.28+t*(.35+q*.8),rr=s*(.12+v*.34)*(1+dive*1.1),x=fx+Math.cos(ang)*rr,y=fy+Math.sin(ang)*rr*.7;c.fillStyle=`rgba(190,173,245,${a})`;c.fillRect(x,y,1+z*2,.6+z*1.5)}
let symbol=seg(t,1.8,2.17)*(1-seg(t,2.73,3.18));camera(cx-s*.19,cy,s/660,symbol,-.3+.55*seg(t,2,2.75));moon(cx+s*.19,cy,s*.064,symbol,t);orbit(cx,cy,s*.26,s*.08,.17,t*2,symbol,false,t);const reveal=seg(t,2.2,2.62),scatter=seg(t,2.68,3.45),assemble=seg(t,4.05,4.95),fade=1-seg(t,4.62,5.03);for(let i=0;i<3;i++){let a=(i-1),ang=-Math.PI/2+i*2.094+t*.6,xx=cx+a*s*.16,yy=cy;let r=s*(mobile?.28:.43);let sx=cx+Math.cos(ang)*r,sy=cy+Math.sin(ang)*r*.82;xx=lerp(xx,sx,scatter);yy=lerp(yy,sy,scatter);xx=lerp(xx,cx+a*s*.085,assemble);yy=lerp(yy,cy,assemble);let sz=lerp(s*.12,s*.045,scatter)*(1-assemble*.35)+s*.105*assemble;let rot=scatter*(1-assemble)*(i%2?-1:1)*(t-2.4)*2.7;letter('LEN'[i],xx,yy,sz,rot,reveal*fade,ink);if(scatter>.01){orbit(xx,yy,s*(.1+scatter*.12)*(1-assemble),s*.026,rot+.4,t*2+i,scatter*(1-assemble)*fade,ink,t);for(let j=0;j<3;j++){let dx=(j-1)*s*.025,dy=Math.sin(t*3+i+j)*s*.045;letter('LEN'[i],xx+dx,yy+dy,sz*.22,rot+j*.4,scatter*(1-assemble)*fade*.18,ink)}}}
// Graphic iris / segmented speed lines. No strobe: one continuous dark-to-paper reveal.
let shock=seg(t,2.42,2.72)*(1-seg(t,3.45,3.9));for(let i=0;i<32;i++){let a=i*Math.PI/16+t*.25,rad=s*(.13+wipe*.65),len=s*(.035+(i%5)*.017);line(c,[[cx+Math.cos(a)*rad,cy+Math.sin(a)*rad],[cx+Math.cos(a)*(rad+len),cy+Math.sin(a)*(rad+len)]],ink?`rgba(75,54,115,${shock*.35})`:`rgba(214,201,255,${shock*.55})`,i%4?0.7:1.5)}
let title=seg(t,4.72,5.24),exit=seg(t,6.45,7.6);manifest.style.opacity=title*(1-seg(t,6.65,7.27));for(const [el,i,total] of chars){let p=seg(t,4.72+i/total*.36,5.17+i/total*.36);el.style.opacity=p;el.style.transform=`translateY(${(1-p)*(i%2?24:-24)}px) rotate(${(1-p)*(i%2?9:-9)}deg)`}manifest.style.transform=`scale(${1+exit*.16})`;let ring=seg(t,6.0,6.48)*(1-exit);orbit(cx,cy,s*(.26+exit*.65),s*(.26+exit*.5),0,0,ring*.7,true,t);if (exit > 0) {
  root.classList.add("intro-reveal");
  const mask = 'radial-gradient(circle farthest-corner at center, transparent ' + exit * 100 + '%, black calc(' + exit * 100 + '% + 1px))';
  stageHost.style.maskImage = mask;
  stageHost.style.webkitMaskImage = mask;
}
if (grain) {
  c.globalAlpha = .25;
  c.fillStyle = grain;
  c.fillRect(0,0,W,H);
  c.globalAlpha = 1;
}
}

let lastFrame = -Infinity;
function frame(now) {
  const t = (now - start) / 1000;
  if (t >= D) { finish(); return; }
  try {
    if (!compact || now - lastFrame >= 24) {
      draw(t);
      lastFrame = now;
    }
    raf = requestAnimationFrame(frame);
  } catch { finish(); }
}

try {
  size();
  draw(0);
  root.classList.add("intro-lock");
  overlay.hidden = false;
  skip.addEventListener("click", finish, { signal: listeners.signal });
  window.addEventListener("resize", size, { signal: listeners.signal });
  window.addEventListener("keydown", (event) => {
    if (event.key === "Escape") { event.preventDefault(); finish(); }
  }, { signal: listeners.signal });
  if (!compact) window.addEventListener("pointermove", (event) => {
    mx = (event.clientX / W - .5) * 2;
    my = (event.clientY / H - .5) * 2;
  }, { signal: listeners.signal, passive: true });
  start = performance.now();
  fallback = setTimeout(finish, (D + .5) * 1000);
  raf = requestAnimationFrame(frame);
} catch { finish(); }
})();
