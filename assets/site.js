(() => {
 'use strict';
 const $=s=>document.querySelector(s), root=document.documentElement, reduced=matchMedia('(prefers-reduced-motion: reduce)'), portrait=matchMedia('(orientation: portrait)');
 const film=$('#screen video'), meter=$('.progress');
 const behindFilm=document.querySelectorAll('#mast,main,#len-editor-launch');
 let playing=false, timer, cleanup, frozenAt=0;
 clearTimeout(window.revealLimit);
 function finish() {
   if (!playing) return;
   playing=false;
   clearTimeout(timer);
   root.classList.remove('opening');
   behindFilm.forEach(el=>el.inert=false);
   try {sessionStorage.setItem('len:83:seen','1')}catch{}
   film.pause();
   cleanup=setTimeout(()=>{
     film.classList.remove('playing','landing');film.removeAttribute('src');film.load();
     meter.style.transform='scaleX(0)';
   },380);
 }
 function play(manual=false){
   if(playing)return;
   clearTimeout(cleanup);
   film.classList.remove('landing','playing');
   playing=true;root.classList.add('opening');
   behindFilm.forEach(el=>el.inert=true);
   film.muted=true;film.defaultMuted=true;
   film.src='assets/flight-'+(portrait.matches?'m':'d')+'.mp4';
   timer=setTimeout(finish,manual?4200:1550);
   const attempt=()=>film.play().catch(()=>{
      if(playing && !/MicroMessenger/i.test(navigator.userAgent))finish();
   });
   if(/MicroMessenger/i.test(navigator.userAgent))document.addEventListener('WeixinJSBridgeReady',()=>{if(playing)attempt()},{once:true});
   attempt();
 }
 film.onplaying=()=>{
   if(!playing){film.pause();return}
   clearTimeout(timer);
   film.classList.add('playing');
   timer=setTimeout(finish,6800);
 };
 film.onwaiting=()=>{if(playing&&film.currentTime>0){clearTimeout(timer);timer=setTimeout(finish,650)}};
 film.ontimeupdate=()=>{
   if(!playing || !film.duration)return;
   meter.style.transform='scaleX('+film.currentTime/film.duration+')';
   if(film.duration-film.currentTime < .93 && !film.classList.contains('landing') && !reduced.matches){
     const target=$('#cover').getBoundingClientRect();
     const vertical=film.videoHeight>film.videoWidth;
     const photoAspect=vertical?.75:1.5;
     const videoHeight=Math.max(innerHeight,innerWidth*film.videoHeight/film.videoWidth);
     const goalHeight=Math.max(target.height,target.width/photoAspect);
     const scale=Math.max(goalHeight/(videoHeight*(vertical?1.028:1.092)),innerWidth/(vertical?videoHeight*.5625:videoHeight*1.77778));
     film.style.setProperty('--scale',scale.toFixed(4));
     film.style.setProperty('--dy',((target.height-innerHeight)*.5+(vertical?0:(target.height-goalHeight)*.07))+'px');
     film.classList.add('landing');
   }
 };
 film.onended=film.onerror=finish;
 window.addEventListener('pagehide',finish);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)finish()});
 window.LEN_REPLAY=()=>{scrollTo(0,0);play(true)};
 $('.again').onclick=window.LEN_REPLAY;
 if(root.classList.contains('opening'))play();

 const wall=$('#plates'),works=$('#works'),mast=$('#mast'),cover=$('#cover');
 const order=[13,10,12,17,5,11,1,4,2,3,14,15,6,16];
 const feature={13:'13-08.jpg',10:'10-07.jpg',12:'12-13.jpg',17:'17-03.webp',5:'05-cover.webp',11:'11-02.jpg',2:'02-03.webp',3:'03-03.webp',4:'04-cover.webp',6:'gallery-extra-12.webp',16:'16-06.jpg'};
 const data=()=>window.LEN_DATA.works.filter(w=>w.photos.length);
 let cards=[], groups=[], lazy, seen=false, active=[], coverGroup, coverFrame;
 function coverForDevice(){
   const vertical=portrait.matches;
   const source=vertical?'13-08.jpg':'12-02.jpg';
   coverGroup=data().find(w=>w.photos.some(p=>p.src.endsWith(source)));
   coverFrame=coverGroup?.photos.findIndex(p=>p.src.endsWith(source));
   if(!coverGroup){
      coverGroup=data()[0];coverFrame=0;
      const ph=coverGroup?.photos[0];if(ph){$('#cover source').srcset=ph.view||ph.src;$('#cover img').src=ph.view||ph.src}
   }else{
      $('#cover source').srcset='assets/img/hero-m.webp';$('#cover img').src='assets/img/hero-d.webp';
   }
   cover.onclick=()=>{if(coverGroup)openFrom(coverGroup,coverFrame,cover)};
 }
 function loadCard(button){
   const img=button.querySelector('.sharp');
   if(img.hasAttribute('src'))return;
   const p=button.photo;
   img.onload=()=>img.classList.add('ready');
   img.onerror=()=>{
     if(img.getAttribute('src')!==p.src){img.src=p.src;return}
     img.removeAttribute('src');img.alt='重新加载';button.onclick=()=>{button.onclick=null;loadCard(button)};
   };
   img.src=(button.offsetWidth*devicePixelRatio<=500?p.thumb:p.view)||p.src;
 }
 function build(){
   lazy?.disconnect();stopOrbit();wall.replaceChildren();cards=[];coverForDevice();
   const all=data();
   groups=window.LEN_DATA.customOrder ? [...all] : order.map(n=>all.find(w=>w.id==='work-'+n)).filter(Boolean);
   groups.push(...all.filter(w=>!groups.includes(w)));
   let row;
   groups.forEach((group,i)=>{
     if(i%2===0){row=document.createElement('div');row.className='spread';wall.append(row)}
     const key=feature[group.id.slice(5)];
     const index=group.customCover?0:Math.max(0,group.photos.findIndex(p=>key&&p.src.endsWith(key)));
     const ph=group.photos[index];
     const button=document.createElement('button');button.className='plate';button.photo=ph;
     button.setAttribute('aria-label','浏览《'+group.title+'》');
     button.style.aspectRatio=ph.w+'/'+ph.h;
     if(ph.tiny){const blur=new Image();blur.alt='';blur.src=ph.tiny;button.append(blur)}
     const img=new Image();img.className='sharp';img.alt='';img.decoding='async';button.append(img);
     button.addEventListener('click',()=>{if(!button.onclick){stopOrbit();openFrom(group,index,button)}});
     row.append(button);cards.push(button);
   });
   if(window.IntersectionObserver){
     lazy=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting && (scrollY>2 || seen)){loadCard(e.target);lazy.unobserve(e.target)}}),{rootMargin:'220px 0px'});
     cards.forEach(c=>lazy.observe(c));
   }else cards.forEach(loadCard);
   tick();
 }
 function stopOrbit(){active.forEach(a=>a.cancel());active=[]}
 function orbit(){
   if(seen||!cards.length||playing||document.hidden||!viewer.hidden)return;
   seen=true;
   const first=cards.slice(0,6),bounds=first.map(c=>c.getBoundingClientRect());
   first.slice(0,2).forEach(loadCard);
   if(reduced.matches||!first[0].animate||first.length<2)return;
   const width=innerWidth,rad=Math.min(width*.275,255);
   const y0=works.getBoundingClientRect().top;
   const cy=y0+Math.min(innerHeight*.42,width*.72);
   const startY=Math.min(cy,y0+Math.max(16,(innerHeight-y0)*.45));
   performance.mark('len-orbit-start');
   active=first.map((el,i)=>{
      const r=bounds[i],cx=r.x+r.width/2,y=r.y+r.height/2;
      const frames=[];
      for(let j=0;j<=36;j++){
         const u=j/36,a=i*2.39996+u*6.15, release=Math.max(0,Math.min(1,(u-.53)/.47)), k=1-release*release*(3-2*release);
         const amp=.68+.32*Math.sin(Math.PI*u),z=Math.cos(a),s=rad*(1.22+z*.27)/Math.max(r.width,r.height);
         const x1=width*.5+Math.sin(a)*rad*amp;
         const y1=startY+(cy-startY)*Math.min(1,u*2.3)+((i-2.5)*.41+Math.sin(a+.96)*.39)*rad*amp;
         frames.push({offset:u,transform:'translate3d('+((x1-cx)*k)+'px,'+((y1-y)*k)+'px,0) rotate('+(Math.sin(a)*k*6)+'deg) scale('+(1-k+s*k)+')',opacity:1-k*(.11-.11*z)});
      }
      el.style.zIndex=String(8-i);
      return el.animate(frames,{duration:1800,fill:'none',easing:'cubic-bezier(.4,.32,.55,1)'});
   });
   Promise.allSettled(active.map(a=>a.finished)).then(()=>{first.forEach(el=>el.style.removeProperty('z-index'))});
 }
 let last=0,scheduled=false;
 function tick(){
   scheduled=false;
   const top=works.getBoundingClientRect().top;
   if(top<innerHeight-2 && !seen && top> -innerHeight*.65 && scrollY>0)orbit();
   if(top<innerHeight+180 && top> -innerHeight && scrollY>0)cards.slice(0,2).forEach(loadCard);
   if(active.length && top < -innerHeight*.52)stopOrbit();
   if(active.length && top>=innerHeight-2 && active.some(a=>a.playState==='running')){stopOrbit();seen=false}
   mast.classList.toggle('onPaper',top<45);
   if(scrollY<20||scrollY<last-3)mast.classList.remove('away');
   else if(scrollY>last+3 && scrollY>100)mast.classList.add('away');
   last=scrollY;
 }
 function queueTick(){if(!scheduled){requestAnimationFrame(tick);scheduled=true}}
 window.addEventListener('scroll',queueTick,{passive:true});
 window.addEventListener('resize',()=>{stopOrbit();queueTick()});
 portrait.addEventListener?.('change',coverForDevice);
 window.LEN_REFRESH=build;

 const viewer=$('#viewer'),track=$('#track');
 let group=null,current=0,frames=[],origin=null,expanded=false,scrollFrame,copyTimer;
 function urlFor(g,index){
    const u=new URL(location.href);u.hash='';u.searchParams.set('work',g.id.slice(5));u.searchParams.set('photo',index+1);return u.href;
 }
 function openFrom(g,i,button){
   origin=button;frozenAt=scrollY;
   try{history.replaceState({...history.state,backY:frozenAt},'');history.pushState({album:true},'',urlFor(g,i))}catch{}
   showGroup(g,i);
 }
 function showGroup(g,i){
   finish();stopOrbit();group=g;current=i;viewer.hidden=false;root.classList.add('viewing');$('main').inert=true;mast.inert=true;
   track.replaceChildren();frames=g.photos.map((ph,n)=>{
      const pane=document.createElement('div');pane.className='frame';track.append(pane);return pane;
   });
   track.scrollLeft=i*track.clientWidth;
   refreshViewer();$('#exit').focus({preventScroll:true});
 }
 function fill(n){
   const pane=frames[n];if(!pane||pane.firstChild)return;
   const ph=group.photos[n],img=new Image();
   img.decoding='async';img.alt=group.title+' '+(n+1);img.fetchPriority=n===current?'high':'low';
   img.onerror=()=>{if(img.getAttribute('src')!==ph.src)img.src=ph.src;else{const b=document.createElement('button');b.textContent='重新载入';b.onclick=()=>{pane.replaceChildren();fill(n)};pane.replaceChildren(b)}};
   img.src=ph.view||ph.src;
   img.onclick=()=>zoom(!expanded);
   pane.append(img);
 }
 function refreshViewer(){
   fill(current);
   if(!navigator.connection?.saveData){fill(current-1);fill(current+1)}
   frames.forEach((pane,i)=>{if(Math.abs(current-i)>1)pane.replaceChildren()});
   $('#count').textContent=String(current+1).padStart(2,'0')+'　/　'+String(frames.length).padStart(2,'0');
   $('#prev').disabled=current===0;$('#next').disabled=current===frames.length-1;
   $('#plainLink').hidden=true;$('#link').textContent='复制链接';
   try{history.replaceState(history.state,'',urlFor(group,current))}catch{}
 }
 function zoom(on){
   expanded=on;track.classList.toggle('enlarge',on);$('#zoom').textContent=on?'还原':'放大';
   const pane=frames[current];if(!pane)return;
   if(on){
     const ph=group.photos[current];const img=pane.querySelector('img');
     if(img&&img.getAttribute('src')!==ph.src){
       const big=new Image();big.onload=()=>{if(expanded&&img.isConnected)img.src=ph.src};big.src=ph.src;
     }
   }
   pane.scrollTop=on?pane.clientHeight/2:0;pane.scrollLeft=on?pane.clientWidth/2:0;
 }
 $('#zoom').onclick=()=>zoom(!expanded);
 track.addEventListener('scroll',()=>{
   cancelAnimationFrame(scrollFrame);
   scrollFrame=requestAnimationFrame(()=>{
     if(viewer.hidden||expanded||!track.clientWidth)return;
     let n=Math.max(0,Math.min(frames.length-1,Math.round(track.scrollLeft/track.clientWidth)));
     if(n!==current){current=n;refreshViewer()}
   })
 },{passive:true});
 function step(d){if(expanded)zoom(false);const n=current+d;if(!frames[n])return;fill(n);track.scrollTo({left:n*track.clientWidth,behavior:reduced.matches?'auto':'smooth'})}
 $('#prev').onclick=()=>step(-1);$('#next').onclick=()=>step(1);
 function hideViewer(){
    if(viewer.hidden)return;
    zoom(false);viewer.hidden=true;$('main').inert=false;mast.inert=false;root.classList.remove('viewing');track.replaceChildren();frames=[];
 }
 function close(){
   if(expanded){zoom(false);return}
   if(history.state?.album)history.back();
   else{
     hideViewer();
     try{const u=new URL(location.href);u.searchParams.delete('work');u.searchParams.delete('photo');u.hash='works';history.replaceState({},'',u)}catch{}
     works.scrollIntoView();queueTick();
   }
 }
 $('#exit').onclick=close;
 $('#ask').onclick=()=>{
   window.LEN_CONTACT(group.title);hideViewer();
   try{const u=new URL(location.href);u.searchParams.delete('work');u.searchParams.delete('photo');u.hash='contact';history.replaceState({},'',u)}catch{}
   $('#contact').scrollIntoView();mast.classList.remove('away');
 };
 $('#link').onclick=async e=>{
   const btn=e.currentTarget;
   const u=new URL(urlFor(group,current));if(u.protocol==='file:')u.href='https://alenphoto.com/'+u.search;
   try{await navigator.clipboard.writeText(u.href);btn.textContent='已复制';clearTimeout(copyTimer);copyTimer=setTimeout(()=>btn.textContent='复制链接',1850)}
   catch{const input=$('#plainLink');input.value=u.href;input.hidden=false;input.select();btn.textContent='长按复制'}
 };
 function route(){
   const params=new URLSearchParams(location.search);
   const key=params.get('work')||location.hash.match(/^#gallery-work-(.+)$/)?.[1];
   const g=key&&data().find(w=>w.id==='work-'+key);
   if(g){showGroup(g,Math.min(g.photos.length-1,Math.max(0,(parseInt(params.get('photo'),10)||1)-1)));return}
   if(!viewer.hidden){hideViewer();scrollTo(0,history.state?.backY??frozenAt);origin?.focus({preventScroll:true})}
 }
 window.addEventListener('popstate',route);
 window.addEventListener('resize',()=>{if(!viewer.hidden)track.scrollLeft=current*track.clientWidth});
 document.addEventListener('keydown',e=>{
   if(viewer.hidden)return;
   if(e.key==='Escape')close();
   if(e.key==='ArrowRight')step(1);if(e.key==='ArrowLeft')step(-1);
 });
 document.querySelectorAll('#mast a,.down,.contact-foot a').forEach(a=>a.addEventListener('click',e=>{
   const id=a.getAttribute('href'),target=$(id);if(!target)return;
   e.preventDefault();if(playing)return;
   if(id==='#contact')window.LEN_CONTACT('');
   try{history.pushState({},'',id)}catch{}
   target.scrollIntoView({behavior:reduced.matches?'auto':'smooth'});
 }));
 build();route();
 if(location.hash&&!group)requestAnimationFrame(()=>{document.getElementById(location.hash.slice(1))?.scrollIntoView();tick()});
})();
