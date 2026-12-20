(() => {
  'use strict';
  const $ = s => document.querySelector(s), root = document.documentElement;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const viewer = $('#viewer'), track = $('#track'), strip = $('#frames'), note = $('#note');
  const controls = document.querySelectorAll('main,#mast,#len-editor-launch');
  const pad = n => String(n).padStart(2, '0');
  const motion = () => !reduced.matches && !!viewer.animate;
  let group, current = 0, origin, frozenY, frames = [], expanded = false, copyTimer, frameRequest, transfer;
  let print, chosenPhoto, noteAnimation;
  function urlFor(g,i) {
    const u = new URL(location.href);
    u.hash = ''; u.searchParams.set('work',g.id.slice(5)); u.searchParams.set('photo',i+1);
    return u;
  }
  function open(g,i,button,img) {
    origin = button; print = img;chosenPhoto = g.photos[i]; frozenY = scrollY;
    try {
      history.replaceState({...history.state,backY:frozenY},'');
      history.pushState({album:true},'',urlFor(g,i));
    } catch {}
    show(g,i,img);
  }
  // Match the selected print to the fitted image. Scale the photograph uniformly and
  // animate only its clipping rectangle, so cropped covers regain their original frame.
  function unfold(img,ph,returning = false) {
    if (!motion() || !img?.naturalWidth || !img.isConnected) return;
    const a = img.getBoundingClientRect(), b = track.getBoundingClientRect();
    if (!a.width || !b.height || a.bottom < 0 || a.top > innerHeight) return;
    const cover = Math.max(a.width/ph.w,a.height/ph.h), fit = Math.min(b.width/ph.w,b.height/ph.h);
    const [x,y] = getComputedStyle(img).objectPosition.split(' ').map(s => parseFloat(s)/100);
    const fromW = ph.w*cover, fromH = ph.h*cover, toW = ph.w*fit, toH = ph.h*fit;
    const left = (fromW-a.width)*x, up = (fromH-a.height)*y;
    const targetX = b.left+(b.width-toW)/2, targetY = b.top+(b.height-toH)/2;
    const clone = img.cloneNode(false);
    clone.src = (returning && frames[current]?.querySelector('img')?.currentSrc) || img.currentSrc;
    clone.alt = '';
    Object.assign(clone.style,{position:'fixed',top:targetY+'px',left:targetX+'px',width:toW+'px',height:toH+'px',
      transformOrigin:'0 0',pointerEvents:'none',zIndex:returning ? 38 : 4});
    (returning ? document.body : viewer).append(clone);
    const inset = [up,fromW-left-a.width,fromH-up-a.height,left].map(n => n * fit / cover +'px').join(' ');
    const opts = {duration:returning ? 470 : 620,easing:'cubic-bezier(.2,.74,.16,1)'};
    const keys = [
      {transform:'translate('+(a.x-left-targetX)+'px,'+(a.y-up-targetY)+'px) scale('+cover/fit+')',clipPath:'inset('+inset+')'},
      {transform:'none',clipPath:'inset(0px 0px 0px 0px)'}
    ];
    if(returning) {
      const back = clone.animate([keys[1],{opacity:1,offset:.76},{...keys[0],opacity:0}],opts);
      back.onfinish = back.oncancel = () => clone.remove();
      return;
    }
    transfer = clone.animate(keys,opts);
    const fade = track.animate([{opacity:0},{opacity:0,offset:.62},{opacity:1}],opts);
    const pending = transfer;
    transfer.oncancel = transfer.onfinish = () => {clone.remove();fade.cancel();if (transfer === pending) transfer = null;};
  }
  function setNote(show,instant = false) {
    const oldHeight = note.getBoundingClientRect().height;
    noteAnimation?.cancel();noteAnimation=null;
    $('#about-work').setAttribute('aria-expanded',show);
    if(instant || !motion() || (!show && note.hidden)) {note.hidden = !show;return;}
    note.hidden = false;
    const full = note.getBoundingClientRect().height;
    const tween = note.animate([
      {height:oldHeight+'px',opacity:oldHeight/(full||1),overflow:'hidden'},
      {height:(show ? full : 0)+'px',opacity:show?1:0,overflow:'hidden'}
    ],{duration:show ? 345 : 240,easing:'cubic-bezier(.22,.72,.18,1)'});
    noteAnimation = tween;
    tween.onfinish=()=>{if(noteAnimation===tween){note.hidden=!show;noteAnimation=null;}};
  }
  $('#about-work').onclick = () => {
    transfer?.cancel();
    if (expanded) zoom(false);
    setNote($('#about-work').getAttribute('aria-expanded')!=='true');
  };
  function show(g,i,img) {
    group = g;current = i; viewer.hidden = false;root.classList.add('viewing');
    controls.forEach(el => el.inert = true);
    setNote(false,true);
    $('#about-work span').textContent = g.title;
    $('#note small').textContent = g.category;
    $('#note p').textContent = g.note;
    track.replaceChildren();strip.replaceChildren();
    frames = g.photos.map((ph,n) => {
      const pane = document.createElement('div');
      pane.className = 'frame';track.append(pane);
      const btn = document.createElement('button'), thumb = new Image();
      thumb.alt = ''; thumb.fetchPriority = 'low';thumb.src = ph.thumb || ph.src;
      btn.setAttribute('aria-label',g.title + ' ' + (n+1));btn.append(thumb);
      btn.onclick = () => go(n); strip.append(btn);
      return pane;
    });
    track.scrollLeft = i * track.clientWidth;
    refresh();
    $('#exit').focus({preventScroll:true});
    unfold(img,g.photos[i]);
  }
  function fill(n) {
    const pane = frames[n];
    if(!pane || pane.firstChild) return;
    const ph = group.photos[n], img = new Image();
    img.alt = group.title+' '+(n+1);img.decoding = 'async';img.fetchPriority = n === current ? 'high' : 'low';
    const url = n===current && needsOriginal(ph) ? ph.src : ph.view || ph.src;
    const backup = [ph.view,ph.src].find(path => path && path !== url);
    let retried = false;
    img.onerror = () => {
      if(backup && !retried) {retried = true;img.src = backup;return;}
      const btn = document.createElement('button');
      btn.textContent = '重新载入';btn.onclick = () => {pane.replaceChildren();fill(n);};pane.replaceChildren(btn);
    };
    img.src = url;
    img.draggable = false;
    img.onclick = () => {
      if (dragged) {dragged = false;return;}
      if (!note.hidden) setNote(false); else zoom(!expanded);
    };
    pane.append(img);
  }
  function needsOriginal(ph) {
    if(navigator.connection?.saveData || !ph.view) return false;
    const scale = Math.min(track.clientWidth/ph.w,track.clientHeight/ph.h) * devicePixelRatio;
    return ph.w*scale > 1080 || ph.h*scale > 1400;
  }
  function refresh() {
    fill(current);
    const activePhoto = group.photos[current], visible = frames[current].querySelector('img');
    if (visible && needsOriginal(activePhoto) && visible.getAttribute('src') !== activePhoto.src) {
      const large = new Image();
      large.onload = () => {if(visible.isConnected) visible.src = activePhoto.src;};
      large.src = activePhoto.src;
    }
    if(!navigator.connection?.saveData) {fill(current-1);fill(current+1);}
    frames.forEach((pane,i)=>{
      if(Math.abs(current-i)>1) pane.replaceChildren();
      strip.children[i].setAttribute('aria-pressed',i===current);
    });
    const thumb = strip.children[current];
    strip.scrollTo({left:strip.scrollLeft+thumb.getBoundingClientRect().left-strip.getBoundingClientRect().left+(thumb.clientWidth-strip.clientWidth)/2,behavior:motion()?'smooth':'auto'});
    $('#count').textContent = pad(current+1)+' / '+pad(frames.length);
    $('#prev').disabled = current === 0;$('#next').disabled = current === frames.length-1;
    $('#plainLink').hidden = true;$('#link').textContent = '复制链接';
    try{history.replaceState(history.state,'',urlFor(group,current));}catch{}
  }
  function fitZoom() {
    const pane = frames[current], img = pane?.querySelector('img');
    if (!img) return;
    const ph = group.photos[current], w = pane.clientWidth, h = pane.clientHeight;
    const scale = 2 * Math.min(w/ph.w,h/ph.h);
    // The browser can pan only along axes where the photograph overflows.
    img.style.width = Math.max(w,ph.w*scale)+'px';
    img.style.height = Math.max(h,ph.h*scale)+'px';
    pane.scrollTo((pane.scrollWidth-w)/2,(pane.scrollHeight-h)/2);
  }
  function zoom(on) {
    transfer?.cancel();
    expanded = on;
    track.classList.toggle('enlarge',on);
    $('#zoom').textContent = on ? '还原' : '放大';
    const pane = frames[current], img = pane?.querySelector('img');
    if(!pane || !img) return;
    if(on) {
      setNote(false);fitZoom();
      const ph = group.photos[current], big = new Image();
      big.onload = () => {if(expanded && img.isConnected && frames[current] === pane) img.src = ph.src;};
      big.src = ph.src;
    }else{
      img.style.removeProperty('width');img.style.removeProperty('height');pane.scrollTo(0,0);
    }
  }
  $('#zoom').onclick = () => zoom(!expanded);
  let drag = null, dragged = false;
  track.addEventListener('pointerdown', e => {
    dragged = false;
    if (!expanded || e.button || e.pointerType !== 'mouse' || e.target.tagName !== 'IMG') return;
    const pane = frames[current];
    drag = {x:e.clientX,y:e.clientY,left:pane.scrollLeft,top:pane.scrollTop,pane};
    e.target.setPointerCapture(e.pointerId);
  });
  track.addEventListener('pointermove', e => {
    if (!drag) return;
    const dx = e.clientX-drag.x, dy = e.clientY-drag.y;
    if (Math.abs(dx)+Math.abs(dy)>4) {
      dragged = true;drag.pane.classList.add('panning');
      drag.pane.scrollTo(drag.left-dx,drag.top-dy);
    }
  });
  function endDrag() {drag?.pane.classList.remove('panning');drag = null;}
  track.addEventListener('lostpointercapture',endDrag);
  track.addEventListener('pointercancel',endDrag);
  track.addEventListener('scroll',() => {
    cancelAnimationFrame(frameRequest);
    frameRequest = requestAnimationFrame(()=>{
      if(viewer.hidden || expanded || !track.clientWidth) return;
      const n = Math.max(0,Math.min(frames.length-1, Math.round(track.scrollLeft/track.clientWidth)));
      if(n !== current) {transfer?.cancel();current=n;refresh();}
    });
  },{passive:true});
  function go(n) {
    if (!frames[n]) return;
    if(expanded) zoom(false);
    setNote(false);
    fill(n);
    track.scrollTo({left:n*track.clientWidth,behavior:motion() && Math.abs(current-n)===1 ? 'smooth':'auto'});
  }
  $('#prev').onclick = () => go(current-1);
  $('#next').onclick = () => go(current+1);
  function hide(returning = false) {
    if (viewer.hidden) return;
    if(returning && motion() && !expanded && !transfer && chosenPhoto === group.photos[current]) {
      unfold(print,chosenPhoto,true);
    }
    transfer?.cancel();zoom(false);viewer.hidden = true;
    setNote(false,true);
    root.classList.remove('viewing');controls.forEach(el=>el.inert=false);
    track.replaceChildren();strip.replaceChildren();frames = [];
  }
  function clean(hash) {
    const u = new URL(location.href);
    u.searchParams.delete('work');u.searchParams.delete('photo');u.hash = hash;
    try{history.replaceState({},'',u);}catch{}
  }
  function close() {
    if ($('#about-work').getAttribute('aria-expanded')==='true') {setNote(false);return;}
    if (expanded) {zoom(false);return;}
    if (history.state?.album) history.back();
    else {hide();clean('works');$('#works').scrollIntoView();}
  }
  $('#exit').onclick = close;
  $('#ask').onclick = () => {
    window.LEN_CONTACT(group.title);hide();clean('contact');
    $('#contact').scrollIntoView();
    $('#mast').classList.remove('away');
  };
  $('#link').onclick = async e => {
    const btn = e.currentTarget;
    const u = urlFor(group,current); if(u.protocol === 'file:') u.href = 'https://alenphoto.com/'+u.search;
    try {
      await navigator.clipboard.writeText(u.href);btn.textContent = '已复制';clearTimeout(copyTimer);
      copyTimer = setTimeout(()=>btn.textContent='复制链接',1850);
    } catch {
      const input = $('#plainLink');input.value = u.href;input.hidden = false;input.select();btn.textContent = '长按复制';
    }
  };
  function route() {
    const params = new URLSearchParams(location.search);
    let key = params.get('work') || location.hash.match(/^#gallery-work-(.+)$/)?.[1];
    let number = parseInt(params.get('photo'),10) || 1;
    // A saved V83 URL 12/11 … 12/16 must still show the identical photograph.
    if(key === '12' && number >= 11 && number <= 16 && window.LEN_DATA.splitSeries) {
      key = window.LEN_DATA.splitSeries.slice(5);
      number -= 10;
    }
    const g = key && window.LEN_DATA.works.find(w => w.photos.length && w.id === 'work-'+key);
    if (g && !params.has('photo')) number = (window.LEN_VIEW.defaultIndex?.(g) ?? 0) + 1;
    if(g) {show(g,Math.max(0,Math.min(g.photos.length-1,number-1)));return;}
    if(!viewer.hidden) {
      hide(true);scrollTo(0,history.state?.backY ?? frozenY ?? 0);origin?.focus({preventScroll:true});
    }
  }
  window.addEventListener('popstate',route);
  window.addEventListener('resize',()=>{
    if(viewer.hidden) return;
    transfer?.cancel();track.scrollLeft = current*track.clientWidth;
    if (expanded) fitZoom();
  });
  document.addEventListener('keydown',e => {
    if (viewer.hidden || e.altKey || e.metaKey) return;
    if(e.key==='Escape') close();
    if(e.key==='ArrowRight' || e.key==='ArrowLeft') {e.preventDefault();go(current+(e.key==='ArrowRight'?1:-1));}
  });
  window.LEN_VIEW = {open,route};
})();
