/* LEN living exhibition: geometry is resolved before animation; canonical work data stays in original DOM. */
(() => {
 'use strict';
 const root=document.documentElement, section=document.getElementById('works'), grid=section?.querySelector('.works-grid'), stage=document.getElementById('len-living-stage');
 if(!grid||!stage)return;
 const reduced=matchMedia('(prefers-reduced-motion: reduce)'), mobile=matchMedia('(max-width:900px)');
 const random=(a,b)=>a+Math.random()*(b-a), pick=a=>a[Math.floor(Math.random()*a.length)];
 const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;};
 const groupPalettes={
  'work-1':{primary:'156,188,167',secondary:'225,230,216',shadow:'20,32,27'},
  'work-2':{primary:'197,168,146',secondary:'232,221,208',shadow:'41,35,31'},
  'work-3':{primary:'132,181,220',secondary:'236,243,250',shadow:'20,31,43'},
  'work-4':{primary:'126,177,198',secondary:'223,236,241',shadow:'18,28,40'},
  'work-5':{primary:'142,168,170',secondary:'231,236,236',shadow:'22,29,31'},
  'work-6':{primary:'191,201,214',secondary:'243,245,248',shadow:'24,29,35'},
  'work-10':{primary:'140,156,122',secondary:'215,214,198',shadow:'27,29,24'},
  'work-11':{primary:'225,190,183',secondary:'241,229,226',shadow:'38,31,31'},
  'work-12':{primary:'111,144,115',secondary:'219,226,213',shadow:'24,30,24'},
  'work-13':{primary:'169,76,81',secondary:'224,195,183',shadow:'30,14,16'},
  'work-14':{primary:'231,200,132',secondary:'247,239,210',shadow:'34,28,20'},
  'work-15':{primary:'196,204,163',secondary:'239,241,223',shadow:'26,30,22'},
  'work-16':{primary:'212,177,191',secondary:'245,230,236',shadow:'31,23,29'}
 };
 const applyMood=items=>{
  if(!items?.length)return;
  const freq=new Map();
  items.forEach(item=>freq.set(item.group,(freq.get(item.group)||0)+1));
  const group=[...freq.entries()].sort((a,b)=>b[1]-a[1])[0]?.[0]||items[0].group;
  const palette=groupPalettes[group]||groupPalettes['work-4'];
  section.style.setProperty('--len-curation-primary',palette.primary);
  section.style.setProperty('--len-curation-secondary',palette.secondary);
  section.style.setProperty('--len-curation-shadow',palette.shadow);
 };
 // V74: one serialized scene transaction for every trigger.
 const MIN_INTERVAL=1000, AUTO_INTERVAL=3000;
 let lastStarted=-Infinity, pendingRequest=null, resizeNeeded=false, sourceEpoch=0, refreshing=false;
 let timer=0,busy=false,visible=false,nextAt=0,current=[],animations=[],signature='',pool=[],bag=[],last=[],lastPattern='';
 const blocked=()=>document.hidden||root.classList.contains('editing')||root.classList.contains('gallery-page-open')||root.classList.contains('lightbox-open')||root.classList.contains('intro-lock');
 const readyToRun=()=>visible&&!blocked()&&!refreshing&&pool.length>0&&stage.clientWidth>0&&stage.clientHeight>0;
 const clock=()=>performance.now();
 const geometry=()=>[stage.clientWidth,stage.clientHeight];
 const sameGeometry=g=>g[0]===stage.clientWidth&&g[1]===stage.clientHeight;
 function clearTimer(){clearTimeout(timer);timer=0;}
 function schedule(){
  clearTimer();if(busy||!readyToRun())return;
  if(!pendingRequest&&!resizeNeeded&&current.length&&pool.length<2)return;
  const earliest=Math.max(lastStarted+MIN_INTERVAL, pendingRequest||resizeNeeded||!current.length?0:nextAt);
  timer=setTimeout(()=>{timer=0;void runScene();},Math.max(0,earliest-clock()));
 }
 function advance(manual=false,direction=1){
  if(manual)pendingRequest={direction};else if(!current.length&&!pendingRequest)pendingRequest={direction:1};
  schedule();
 }
 function report(phase,detail={}){stage.dispatchEvent(new CustomEvent('len:exhibition-state',{detail:{phase,time:clock(),...detail}}));}
 // Timeout never authorizes an undecoded picture to enter the stage.
 async function decodeNode(b,p){
  const im=b.firstChild;
  async function attempt(){let timerId;try{return await Promise.race([im.decode().then(()=>!!im.naturalWidth).catch(()=>false),new Promise(resolve=>{timerId=setTimeout(()=>resolve(false),8000);})]);}finally{clearTimeout(timerId);}}
  if(await attempt())return true;
  if(im.getAttribute('src')!==p.src){im.src=p.src;return attempt();}
  return false;
 }
 function validScene(p,items,g){return p.length===items.length&&p.every(o=>Number.isFinite(o.x)&&Number.isFinite(o.y)&&Number.isFinite(o.w)&&Number.isFinite(o.h)&&o.w>0&&o.h>0&&o.x>=-1&&o.y>=-1&&o.x+o.w<=g[0]+1&&o.y+o.h<=g[1]+1);}
 function safeLayout(items,g){for(let i=0;i<3;i++){const p=layout(items);if(validScene(p,items,g))return p;}return null;}
 // Precompute all images and final rectangles before any visible DOM mutation.
 async function runScene(){
  if(busy||!readyToRun())return;
  if(clock()<lastStarted+MIN_INTERVAL){schedule();return;}
  busy=true;const epoch=sourceEpoch,g=geometry();
  const reflow=resizeNeeded&&current.length>0;resizeNeeded=false;
  const request=reflow?{direction:1}:pendingRequest||{direction:1};if(!reflow)pendingRequest=null;
  const opening=!current.length;
  let entering=[],extras=[],out=[],committed=false,started=false;
  try{
   const items=reflow?current.map(b=>b.__lenItem).filter(Boolean):draw(getCount());
   if(!items.length)return;
   const p=safeLayout(items,g);if(!p)throw Error('Invalid target geometry');
   if(reflow){
    if(!sameGeometry(g)||epoch!==sourceEpoch||!readyToRun()){resizeNeeded=true;return;}
    const stageRect=stage.getBoundingClientRect();
    const old=current.map(b=>({b,r:b.getBoundingClientRect()}));
    lastStarted=clock();started=true;report('start',{kind:'resize'});
    const dur=reduced.matches?1:560;
    for(const o of p){const entry=old.find(e=>e.b.dataset.work===o.id);if(!entry)continue;const {b,r}=entry;
     Object.assign(b.style,{left:o.x+'px',top:o.y+'px',width:o.w+'px',height:o.h+'px',transform:'none',transformOrigin:'0 0'});
     const dx=r.left-stageRect.left-o.x,dy=r.top-stageRect.top-o.y;
     animations.push(b.animate([{transform:`translate3d(${dx}px,${dy}px,0) scale(${r.width/o.w},${r.height/o.h})`},{transform:'none'}],{duration:dur,easing:'cubic-bezier(.65,0,.35,1)',fill:'both'}));
    }
    await Promise.allSettled(animations.map(a=>a.finished));
    current.forEach(b=>{b.style.transformOrigin='';b.style.transform='none';});committed=true;return;
   }
   entering=p.map(o=>{const b=node(o);b.__lenItem=o;return b;});
   if(!(await Promise.all(entering.map((b,i)=>decodeNode(b,p[i])))).every(Boolean))throw Error('Incoming image decode failed');
   if(opening&&!reduced.matches){
    const D=Math.min(...g);const spare=shuffle(pool.filter(o=>!items.some(x=>x.id===o.id))).slice(0,Math.max(0,(mobile.matches?8:12)-p.length));
    const candidates=spare.map(o=>{const w=Math.min(D*.20,D*.25*o.ratio),h=w/o.ratio;const pp={...o,x:g[0]/2-w/2,y:g[1]*.48-h/2,w,h};const b=node(pp);b.tabIndex=-1;b.setAttribute('aria-hidden','true');return {p:pp,b};});
    const results=await Promise.all(candidates.map(o=>decodeNode(o.b,o.p)));extras=candidates.filter((o,i)=>results[i]);
   }
   if(epoch!==sourceEpoch||!sameGeometry(g)||!readyToRun()){if(!sameGeometry(g))resizeNeeded=true;if(!pendingRequest)pendingRequest=request;return;}
   out=current.slice();const n=entering.length+extras.length,indices=shuffle(Array.from({length:n},(_,i)=>i));
   const inFrames=p.map((o,i)=>opening&&!reduced.matches?orbitFrames(o,indices[i],n):keyframes(o,i,true,opening,request.direction));
   const extraFrames=extras.map((o,i)=>orbitFrames(o.p,indices[entering.length+i],n,true));
    const oldFrames=out.map((b,i)=>keyframes(null,i,false,false,request.direction));
    if(mobile.matches) for(const frames of [...inFrames,...extraFrames,...oldFrames]) {
     for(const frame of frames) delete frame.filter;
    }
   const frag=document.createDocumentFragment();
   entering.forEach((b,i)=>{b.style.opacity='0';b.style.transform=inFrames[i][0].transform||'none';b.style.filter=inFrames[i][0].filter||'none';b.style.zIndex=String(30+i);frag.append(b);});
   extras.forEach((o,i)=>{o.b.style.opacity='0';o.b.style.transform=extraFrames[i][0].transform||'none';o.b.style.filter=extraFrames[i][0].filter||'none';o.b.style.zIndex=String(extraFrames[i].baseZ||15+i);frag.append(o.b);});
   lastStarted=clock();started=true;nextAt=lastStarted+AUTO_INTERVAL;report('start',{kind:opening?'opening':'arrange'});
   stage.append(frag);applyMood(items);
   const dur=reduced.matches?180:opening?2120:880,stagger=reduced.matches||opening?0:20;
   out.forEach((b,i)=>{b.setAttribute('aria-hidden','true');b.tabIndex=-1;b.style.pointerEvents='none';animations.push(b.animate(oldFrames[i],{duration:dur,delay:i*stagger*.55,easing:'linear',fill:'both'}));});
   entering.forEach((b,i)=>animations.push(b.animate(inFrames[i],{duration:dur,delay:i*stagger,easing:'linear',fill:'both'})));
   extras.forEach((o,i)=>animations.push(o.b.animate(extraFrames[i],{duration:dur,easing:'linear',fill:'both'})));
   await Promise.allSettled(animations.map(a=>a.finished));
   // Atomic commit: base style matches the last animation frame exactly.
   entering.forEach((b,i)=>{b.style.opacity='1';b.style.transform='none';b.style.filter='none';b.style.zIndex='';});
   out.forEach(b=>b.remove());extras.forEach(o=>o.b.remove());current=entering;committed=true;
  }catch(error){
   report('deferred',{reason:String(error)});nextAt=clock()+AUTO_INTERVAL;
   // No retry loop while a missing image or invalid geometry persists.
   if(!current.length&&!pendingRequest)nextAt=clock()+AUTO_INTERVAL;
  }finally{
   if(!committed&&!reflow){entering.forEach(b=>b.remove());extras.forEach(o=>o.b.remove());out.forEach(b=>{b.removeAttribute('aria-hidden');b.removeAttribute('tabindex');b.style.pointerEvents='';b.style.opacity='1';b.style.transform='none';});}
   animations.forEach(a=>{try{a.cancel();}catch{}});animations=[];busy=false;
   if(started)report('end',{committed});
   if(!committed&&!pendingRequest&&!resizeNeeded&&readyToRun()&&!current.length){clearTimer();timer=setTimeout(()=>{timer=0;void runScene();},Math.max(1000,nextAt-clock()));}else schedule();
  }
 }
 async function refresh(){
  const src=sources(),sig=JSON.stringify(src.map(o=>[o.id,o.src,o.preview,o.label]));if(sig===signature)return;signature=sig;
  const epoch=++sourceEpoch;refreshing=true;clearTimer();
  const loaded=new Array(src.length);let cursor=0;
  await Promise.all(Array.from({length:Math.min(4,src.length)},async()=>{while(cursor<src.length){const i=cursor++;try{loaded[i]=await preload(src[i]);}catch{loaded[i]=null;}}}));
  if(epoch!==sourceEpoch)return;pool=loaded.filter(Boolean);bag=[];last=[];refreshing=false;
  if(pool.length){pendingRequest={direction:1};schedule();}
 }

 function sources(){return Array.from(grid.querySelectorAll('.work-card')).flatMap(card=>{
 const slot=card.querySelector('[data-image-slot]'),im=slot?.querySelector('img[data-photo]');
 if(!im||im.hidden||!im.getAttribute('src'))return [];
 let extra=[];try{extra=JSON.parse(im.getAttribute('data-gallery')||'[]');}catch{}
 const group=card.dataset.workId,label=im.alt||card.dataset.exhibitTitle||'摄影作品';
 return [...new Set([im.getAttribute('src'),...extra.filter(x=>typeof x==='string'&&x)])].map((src,i)=>({id:group+'::'+i,group,slot,src,label,ratio:window.LEN_EXHIBITION_MEDIA?.[src]?.ratio||0,preview:window.LEN_EXHIBITION_MEDIA?.[src]?.preview||src,cover:i===0}));
 });}
 async function preload(o){if(o.ratio>0)return o;const im=new Image();im.decoding='async';im.src=o.src;try{await im.decode();}catch{if(!im.complete)await new Promise(resolve=>{im.onload=im.onerror=resolve;});}if(!im.naturalWidth)return null;return {...o,ratio:im.naturalWidth/im.naturalHeight};}
 function getCount(){const max=Math.min(pool.length,mobile.matches?5:7);if(!max)return 0;
 const choices=(mobile.matches?[1,3,3,4,4,5,5]:[1,3,4,5,5,6,7]).filter(n=>n<=max&&(n!==1||!mobile.matches||pool.some(o=>o.ratio<1)));
 return choices.length?pick(choices):max;}
 // Equal eligibility for covers and all gallery photographs. Draw through a
 // shuffled bag before repeating, with group diversity as a secondary preference.
 function draw(n){const eligible=n===1&&mobile.matches&&pool.some(o=>o.ratio<1)?pool.filter(o=>o.ratio<1):pool;
 const chosen=[];
 while(chosen.length<n){
  const available=eligible.filter(o=>!chosen.some(c=>c.id===o.id));if(!available.length)break;
  if(!bag.length)bag=shuffle(pool.map(o=>o.id));
  let candidates=available.filter(o=>bag.includes(o.id));
  // A mobile single-image scene may require a portrait even when the remaining
  // bag contains only landscapes. Keep that bag intact for subsequent scenes.
  if(!candidates.length)candidates=available;
  const fresh=candidates.filter(o=>!last.includes(o.id));if(fresh.length)candidates=fresh;
  const diverse=candidates.filter(o=>!chosen.some(c=>c.group===o.group));if(diverse.length)candidates=diverse;
  const o=pick(candidates);chosen.push(o);bag=bag.filter(id=>id!==o.id);
 }
 last=chosen.map(o=>o.id);return chosen;}
 // V71: photo scale is anchored to viewport height, not the tightest pair.
 // A shuffled ten-scene deck gives 70% structured / 30% free compositions.
 let styleDeck=[];
 function layout(items){const W=stage.clientWidth,H=stage.clientHeight,isM=mobile.matches,n=items.length;
 if(!W||!H||!n)return [];
 const mx=W*(isM?.034:.054),my=H*.065,gap=Math.max(8,Math.min(W,H)*.0225);
 const ordered=shuffle(items);
 if(n===1){const o=ordered[0],r=o.ratio||1,h=Math.min(H*(isM?.72:.58),W*(isM?.88:.56)/r),w=h*r;lastPattern='single';return [{...o,w,h,x:(W-w)/2,y:(H-h)/2}];}
 if(!styleDeck.length)styleDeck=shuffle([0,0,0,0,0,0,0,1,1,1]);
 const free=styleDeck.pop()===1, flip=Math.random()<.5?-1:1;
 const target=H*(isM?.32:.282);
 const rect=(o,k=1)=>{const r=Math.max(.05,Math.min(20,o.ratio||1));const h=Math.min(target*k,W*(isM?.46:.25)/r);return {...o,w:h*r,h};};
 function valid(p){return p.every((a,i)=>a.x>=mx-0.01&&a.y>=my-0.01&&a.x+a.w<=W-mx+.01&&a.y+a.h<=H-my+.01&&p.slice(i+1).every(b=>a.x+a.w+gap<=b.x+.01||b.x+b.w+gap<=a.x+.01||a.y+a.h+gap<=b.y+.01||b.y+b.h+gap<=a.y+.01));}
 function center(p,cx,cy){return {...p,x:cx-p.w/2,y:cy-p.h/2};}
 // Pack each row using the real aspect ratios. Keep horizontal spacing independent
 // of image height; if a row is too wide, try a different arrangement first.
 function rows(groups,freeMode=false){let out=[],heights=[],lines=[];for(const g of groups){let line=g.map(o=>rect(o,freeMode?random(.88,1.17):1));let total=line.reduce((s,a)=>s+a.w,0),limit=W-2*mx-gap*(line.length-1);if(limit<=0)return [];let s=Math.min(1,limit/total);line=line.map(a=>({...a,w:a.w*s,h:a.h*s}));lines.push(line);heights.push(Math.max(...line.map(a=>a.h)));}
 let totalH=heights.reduce((s,h)=>s+h,0),available=H-2*my-gap*(groups.length-1),v=Math.min(1,available/totalH);if(v<=0)return [];heights=heights.map(h=>h*v);let y=(H-(heights.reduce((s,h)=>s+h,0)+gap*(lines.length-1)))/2;
 lines.forEach((line,i)=>{line=line.map(a=>({...a,w:a.w*v,h:a.h*v}));const total=line.reduce((s,a)=>s+a.w,0),sp=Math.min((W-2*mx-total)/Math.max(1,line.length-1),W*(isM?.065:.075));const width=total+sp*(line.length-1);let x=(W-width)/2;if(freeMode)x+=random(-1,1)*Math.min(W*.10,(W-width)/2-mx);line.forEach(a=>{let xx=x,yy=y+(heights[i]-a.h)/2;if(freeMode){yy+=random(-1,1)*Math.min(H*.035,(heights[i]-a.h)/2);xx+=random(-1,1)*Math.min(18, sp*.18);}else{yy+=random(-1,1)*Math.min(8, Math.max(3,(heights[i]-a.h)*.18));xx+=random(-1,1)*Math.min(12, sp*.08);}out.push({...a,x:xx,y:yy});x+=a.w+sp;});y+=heights[i]+gap;});return out;
 }
 function groupRows(a,cols){let g=[];for(let i=0;i<a.length;i+=cols)g.push(a.slice(i,i+cols));return g;}
 function candidate(mode){let p=ordered.map(o=>rect(o,free?random(.9,1.12):1));
 if(mode==='horizontal')return rows(groupRows(ordered,isM?2:n));
 if(mode==='grid')return rows(groupRows(ordered,isM?2:Math.ceil(n/2)));
 if(mode==='free')return rows(groupRows(ordered,isM?2:Math.ceil(n/2)),true);
 if(mode==='vertical'){
  if(isM||n>4)return rows(groupRows(ordered,2),false);
  return p.map((a,i)=>center(a,W*.5,H*(.16+.68*i/(n-1))));
 }
 if(mode==='ring')return p.map((a,i)=>{const t=-Math.PI/2+2*Math.PI*i/n;return center(a,W*(.5+flip*(isM?.23:.32)*Math.cos(t)),H*(.5+.29*Math.sin(t)));});
 if(mode==='diagonal')return p.map((a,i)=>{const t=i/(n-1)-.5;return center(a,W*(.5+flip*.69*t),H*(.5+.58*t));});
 if(mode==='editorial'||mode==='scatter'){
  // Free layouts use an asymmetric two-dimensional anchor grid, with bounded
  // displacement and scale contrast. Prints stay straight and never overlap.
  const slots=isM?[[.24,.21],[.76,.33],[.29,.50],[.71,.70],[.31,.82]]:[[.20,.25],[.50,.19],[.80,.33],[.29,.69],[.66,.74],[.82,.64],[.48,.47]];
  const pos=shuffle(slots).slice(0,n);return p.map((a,i)=>{const [x,y]=pos[i],j=mode==='scatter'?1:0;return center(a,W*(.5+flip*(x-.5)+random(-.035,.035)*j),H*(y+random(-.035,.035)*j));});
 }
 return [];
 }
 const modes=free?['scatter','free','editorial']:['ring','horizontal','vertical','grid','diagonal','editorial'];
 const alternatives=shuffle(modes.filter(m=>m!==lastPattern));if(!alternatives.length)alternatives.push(...modes);
 for(const mode of alternatives){for(let j=0;j<6;j++){const p=candidate(mode);if(p.length===n&&valid(p)&&p.every(a=>a.h>=Math.min(target,W*(isM?.46:.25)/(a.ratio||1))*.80)){lastPattern=mode;return p;}}}
 // Guaranteed non-overlap fallback. Never globally shrink because two anchors clash.
 const fallback=rows(groupRows(ordered,isM?2:Math.ceil(n/2)),free);lastPattern=free?'free':'grid';return fallback;
 }
 function node(p){const b=document.createElement('button');b.type='button';b.className='len-exhibit-photo';b.setAttribute('aria-label',p.label+'，查看组图');b.dataset.work=p.id;Object.assign(b.style,{left:p.x+'px',top:p.y+'px',width:p.w+'px',height:p.h+'px'});const im=document.createElement('img');im.src=p.preview||p.src;im.addEventListener('error',()=>{if(im.getAttribute('src')!==p.src)im.src=p.src;},{once:true});im.alt=p.label;im.decoding='async';im.draggable=false;b.append(im);b.addEventListener('click',()=>{if(!swiped){p.slot.click();}});return b;}
 // Original continuous motion grammar. Layout and work selection remain random;
 // choreography is deterministic, with one shared arc and a measured stagger.
 const ease=t=>{t=Math.max(0,Math.min(1,t));return t*t*t*(t*(t*6-15)+10);};
 // Reference: a compact spherical collage of front-facing photographs orbiting
 // a shared centre. Billboard planes retain their own proportions; depth order changes.
 function orbitFrames(p,i,n,temporary=false){
  const W=stage.clientWidth,H=stage.clientHeight,isM=mobile.matches,D=Math.min(W,H),r=D*(isM?.26:.24),depth=r*.78;
  const lat=Math.asin(1-2*(i+.5)/n),phi=i*2.39996323;
  const cx=p.x+p.w/2,cy=p.y+p.h/2,frames=[];
  const size=Math.min(D*(isM?.23:.19)/p.w,D*(isM?.25:.22)/p.h);
  const baseZ=52+Math.round((Math.sin(phi)*.5+.5)*18);
  for(let j=0;j<=90;j++){
   const t=j/90,appear=ease(t/.16),release=ease((t-.58)/.42),theta=phi+Math.PI*2*(.72*t+.14*ease(t/.54));
   const ox=Math.cos(lat)*Math.cos(theta)*r,oy=Math.sin(lat)*r*.91,oz=Math.cos(lat)*Math.sin(theta)*depth;
   const grow=.5+.5*appear,settle=1-release;
   const tx=(W*.5+ox*grow-cx)*settle,ty=(H*.48+oy*grow-cy)*settle;
   const tz=oz*grow*settle,sc=(size*grow*(.9+.18*(oz/depth+1)/2))*settle+release;
   const overlapSoft=ease(Math.max(0,Math.min(1,(t-.12)/.46)));
   const opacityBase=temporary?appear*(1-ease((t-.56)/.26)):appear;
   const opacity=opacityBase*(.74+.26*overlapSoft);
   const blur=mobile.matches?0:(1-overlapSoft)*(temporary?1.9:1.35);
   frames.push({offset:t,transform:`translate3d(${tx}px,${ty}px,${tz}px) scale(${sc})`,opacity,filter:`blur(${blur.toFixed(2)}px)`});
  }
  frames.baseZ=baseZ;
  return frames;
 }
 function keyframes(p,i,incoming,opening,direction){
  if(reduced.matches)return incoming?[{opacity:0},{opacity:1}]:[{opacity:1},{opacity:0}];
  const W=stage.clientWidth,H=stage.clientHeight,k=mobile.matches?.55:1,frames=[];
  for(let j=0;j<=48;j++){
   const t=j/48,q=ease(t),u=incoming?1-q:q,arc=Math.sin(Math.PI*u),sign=incoming?direction:-direction;
   const x=sign*W*.18*u,y=(H*.018*u-H*.032*arc)*(i%2?1:-1),z=(-64*u+28*arc)*k;
   const settle=incoming?ease(Math.max(0,Math.min(1,(t-.08)/.64))):1-ease(Math.max(0,Math.min(1,(t-.08)/.62)));
   const opacity=incoming?ease(t/.64):1-ease((t-.20)/.80);
   const blur=mobile.matches?0:incoming?(1-settle)*1.15:q*.95;
   frames.push({offset:t,transform:`translate3d(${x}px,${y}px,${z}px) rotateY(${sign*8*u*k}deg) scale(${1-.045*u+.012*arc})`,opacity,filter:`blur(${blur.toFixed(2)}px)`});
  }return frames;
 }

 // V67: hide public chrome only while the viewport is inside the exhibition.
 let chromeFrame=0;
 function syncExhibitionChrome(){
  chromeFrame=0;
  const r=stage.getBoundingClientRect(), mid=window.innerHeight*.5;
  const active=!root.classList.contains('editing')&&!root.classList.contains('intro-lock')&&r.height>0&&r.top<=mid&&r.bottom>mid;
  if(root.classList.contains('len-exhibit-immersive')!==active)root.classList.toggle('len-exhibit-immersive',active);
 }
 function requestChromeSync(){if(!chromeFrame)chromeFrame=requestAnimationFrame(syncExhibitionChrome);}
 window.addEventListener('scroll',requestChromeSync,{passive:true});
 window.addEventListener('resize',requestChromeSync,{passive:true});
 window.addEventListener('pageshow',requestChromeSync);
 // Escape exits the public exhibition without introducing any visible UI.
 document.addEventListener('keydown',e=>{
  if(e.key!=='Escape'||e.defaultPrevented||blocked()||!root.classList.contains('len-exhibit-immersive'))return;
  if(root.classList.contains('menu-open'))return;
  document.getElementById('top')?.scrollIntoView({behavior:reduced.matches?'instant':'smooth',block:'start'});
 },true);
 requestChromeSync();
 function state(){requestChromeSync();if(!readyToRun()){clearTimer();return;}if(!current.length&&!busy)advance();else schedule();}
 const obs=new IntersectionObserver(([e])=>{visible=e.isIntersecting&&e.intersectionRatio>=.25;state();},{threshold:[0,.25]});obs.observe(stage);
 new MutationObserver(state).observe(root,{attributes:true,attributeFilter:['class']});document.addEventListener('visibilitychange',state);
  let catalogReady = !mobile.matches;
  let catalogChanged = true;
  function refreshCatalog() {
   catalogChanged = true;
   if (catalogReady) { catalogChanged = false; void refresh(); }
  }
 window.addEventListener('len:works-changed',refreshCatalog);
 let observedGeometry=geometry(),resizeTimer=0;
 new ResizeObserver(()=>{const g=geometry();if(g[0]===observedGeometry[0]&&g[1]===observedGeometry[1])return;observedGeometry=g;resizeNeeded=true;clearTimeout(resizeTimer);resizeTimer=setTimeout(schedule,160);}).observe(stage);
 let start=null,swiped=false;stage.addEventListener('pointerdown',e=>{start={x:e.clientX,y:e.clientY};swiped=false;});stage.addEventListener('pointerup',e=>{if(start&&Math.abs(e.clientX-start.x)>55&&Math.abs(e.clientX-start.x)>Math.abs(e.clientY-start.y)*1.3){swiped=true;advance(true,e.clientX<start.x?1:-1);setTimeout(()=>swiped=false,250);}start=null;});stage.addEventListener('pointercancel',()=>start=null);
 stage.addEventListener('click',e=>{if(e.target===stage&&!swiped)advance(true);});document.addEventListener('keydown',e=>{if(!visible||blocked()||e.altKey||e.ctrlKey||e.metaKey||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||e.target.isContentEditable)return;if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();advance(true,e.key==='ArrowLeft'?-1:1);}});
 // V78: continuous two-axis tilt, with time-based damping and a stable hitbox.
 // Only inner images are transformed. No scene timing, geometry or z-order changes.
 const tiltMedia=matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');
 const tiltStates=new Map();let tiltFrame=0,tiltTime=0,tiltPointer=null,tiltActive=null,tiltTransition=false;
 const tiltClamp=n=>Math.max(-1,Math.min(1,n));
 function tiltWake(){if(!tiltFrame){tiltTime=0;tiltFrame=requestAnimationFrame(tiltTick);}}
 function tiltTick(now){
  tiltFrame=0;const dt=tiltTime?Math.min(50,now-tiltTime):16.7;tiltTime=now;
  const a=1-Math.exp(-dt/82);let moving=false;
  for(const [b,v] of tiltStates){
   const im=b.firstElementChild;if(!b.isConnected||!im){tiltStates.delete(b);continue;}
   if(b!==tiltActive||!tiltMedia.matches||blocked()||b.getAttribute('aria-hidden')==='true'){v.tx=0;v.ty=0;v.ts=0;}
   v.x+=(v.tx-v.x)*a;v.y+=(v.ty-v.y)*a;v.s+=(v.ts-v.s)*a;
   const done=Math.abs(v.tx-v.x)<.035&&Math.abs(v.ty-v.y)<.035&&Math.abs(v.ts-v.s)<.0001;
   if(done){v.x=v.tx;v.y=v.ty;v.s=v.ts;}
   if(done&&!v.x&&!v.y&&!v.s&&b!==tiltActive){im.style.removeProperty('transform');tiltStates.delete(b);continue;}
   im.style.transform=`perspective(850px) rotateX(${v.x.toFixed(3)}deg) rotateY(${v.y.toFixed(3)}deg) rotateZ(${(v.y*.055).toFixed(3)}deg) scale(${(1+v.s).toFixed(5)})`;
   if(!done)moving=true;
  }
  if(moving)tiltFrame=requestAnimationFrame(tiltTick);
 }
 function tiltClear(){tiltActive=null;for(const v of tiltStates.values()){v.tx=0;v.ty=0;v.ts=0;}if(tiltStates.size)tiltWake();}
 function tiltUpdate(){
  if(!tiltPointer||!tiltMedia.matches||blocked()||!visible||tiltTransition){tiltClear();return;}
  const {x,y}=tiltPointer,hit=document.elementFromPoint(x,y),b=hit?.closest('.len-exhibit-photo');
  if(!b||!stage.contains(b)||b.getAttribute('aria-hidden')==='true'){tiltClear();return;}
  if(b!==tiltActive)tiltClear();tiltActive=b;
  const r=b.getBoundingClientRect();if(!r.width||!r.height){tiltClear();return;}
  const nx=tiltClamp((x-r.left)/r.width*2-1),ny=tiltClamp((y-r.top)/r.height*2-1);
  let v=tiltStates.get(b);if(!v){v={x:0,y:0,s:0,tx:0,ty:0,ts:0};tiltStates.set(b,v);}
  v.tx=-ny*18;v.ty=nx*27;v.ts=.025;tiltWake();
 }
 stage.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;tiltPointer={x:e.clientX,y:e.clientY};tiltUpdate();},{passive:true});
 stage.addEventListener('pointerleave',()=>{tiltPointer=null;tiltClear();});
 stage.addEventListener('pointercancel',()=>{tiltPointer=null;tiltClear();});
 stage.addEventListener('len:exhibition-state',e=>{if(e.detail.phase==='start'){tiltTransition=true;tiltClear();}else if(e.detail.phase==='end'){tiltTransition=false;tiltUpdate();}});
 tiltMedia.addEventListener('change',()=>{if(!tiltMedia.matches){tiltClear();for(const b of tiltStates.keys())b.firstElementChild?.style.removeProperty('transform');tiltStates.clear();}else tiltUpdate();});
 document.addEventListener('visibilitychange',()=>{if(document.hidden){tiltPointer=null;tiltClear();}});
 window.addEventListener('blur',()=>{tiltPointer=null;tiltClear();});
 window.addEventListener('scroll',tiltUpdate,{passive:true});
 if (catalogReady) refreshCatalog();
  else {
   const nearby = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    nearby.disconnect();
    catalogReady = true;
    if (catalogChanged) refreshCatalog();
   }, { rootMargin: '360px 0px' });
   nearby.observe(stage);
  }
})();
