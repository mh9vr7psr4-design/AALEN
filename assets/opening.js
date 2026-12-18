(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const root = document.documentElement, stage = $('#top'), cover = $('#cover');
  const screen = $('#screen'), film = $('#screen video');
  const behind = document.querySelectorAll('main,#mast a,#len-editor-launch');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let playing = false, tall, timer, frameId, rafId, started = false, width, height;
  let iw, ih, focusX, focusY, blocked = false, take = 0;
  const wechat = /MicroMessenger/i.test(navigator.userAgent);
  function size() {
    width = stage.clientWidth;
    height = stage.clientHeight;
    const picture = cover.lastElementChild;
    if (!picture) return;
    const img = picture.querySelector('img');
    const ratio = picture.ratio || img.naturalWidth/img.naturalHeight || width/height;
    ih = Math.max(height, width/ratio);
    iw = ih * ratio;
    [focusX,focusY] = getComputedStyle(img).objectPosition.split(' ').map(v=>parseFloat(v)/100);
    cover.style.setProperty('--iw',iw+'px');
    cover.style.setProperty('--ih',ih+'px');
  }
  // Project the live homepage photograph onto the film's end wall. The #cover
  // element, its image, its focal position and its shadows survive the handoff.
  function project(time) {
    if (!playing || time < window.LEN_CAMERA.duration * .6) return;
    const lens = window.LEN_CAMERA(time,tall);
    if (lens.fraction === 1 && !root.classList.contains('arrived')) {
      // Some inline players stop their clock as soon as their last, now
      // completely covered frames are hidden. Keep the controls on schedule.
      timeout(480);
    }
    root.classList.toggle('arrived',lens.fraction === 1);
    if (lens.fraction === 1) return;
    const wallH = Math.max(height,width/lens.aspect) * lens.fraction;
    const wallW = wallH*lens.aspect;
    const x = Math.max(0,(width-wallW)/2);
    const y = Math.max(0,(height-wallH)/2);
    // The panel expands by clipping and moving one texture. No layout reads,
    // width changes or new image allocations in a video frame callback.
    const w = width-2*x, h = height-2*y;
    const scale = Math.max(w/iw,h/ih);
    const tx = x+(w-iw*scale)*focusX, ty = y+(h-ih*scale)*focusY;
    cover.style.setProperty('--lens','translate3d('+tx+'px,'+ty+'px,0) scale('+scale+')');
    cover.style.setProperty('--matte',y.toFixed(3)+'px '+x.toFixed(3)+'px');
    cover.style.setProperty('--exposure',lens.exposure);
    cover.style.setProperty('--illumination',lens.light);
    cover.style.setProperty('--ink-level',lens.ink);
  }
  function tick(now,metadata) {
    if (!playing) return;
    if (!screen.hasAttribute('data-live') && (metadata || film.currentTime > 0)) screen.setAttribute('data-live','');
    project(metadata?.mediaTime ?? film.currentTime);
    if (film.requestVideoFrameCallback) frameId = film.requestVideoFrameCallback(tick);
    else rafId = requestAnimationFrame(tick);
  }
  function finish() {
    if(!playing) return;
    playing = blocked = false;clearTimeout(timer);
    window.removeEventListener('wheel',lockScroll);
    if (frameId != null) film.cancelVideoFrameCallback?.(frameId);
    if (rafId != null) cancelAnimationFrame(rafId);
    screen.hidden = true;film.pause();
    screen.removeAttribute('data-live');
    root.classList.remove('opening','arrived');
    for (const key of ['--iw','--ih','--lens','--matte','--exposure','--illumination','--ink-level']) cover.style.removeProperty(key);
    behind.forEach(el=>el.inert=false);
    if(started && !reduced.matches && !document.hidden) {
      window.LEN_REVEAL?.();
      for (const el of [...document.querySelectorAll('#mast nav a'),$('.rail')]) {
        el.animate?.([{opacity:0},{opacity:1}],{duration:600,delay:120,fill:'backwards',easing:'ease-out'});
      }
    }
    film.removeAttribute('src');film.load();
  }
  function timeout(ms) {clearTimeout(timer);timer=setTimeout(finish,ms);}
  function attempt(bridge = false) {
    if (!playing || started) return;
    const id = take;
    blocked = false;
    const rejected = error => {
      if (!playing || id !== take || started) return;
      if (!wechat || error?.name === 'NotSupportedError') {finish();return;}
      blocked = true;
      // Some views attach the native bridge before this document is ready.
      // Reuse that callback only for a refused muted start. No polling.
      if (bridge && window.WeixinJSBridge?.invoke) {
        try {
          window.WeixinJSBridge.invoke('getNetworkType',{},()=>{
            if (id === take && blocked) attempt();
          });
        } catch {}
      }
    };
    try {film.play()?.catch(rejected);} catch (error) {rejected(error);}
  }
  if (wechat) {
    document.addEventListener('WeixinJSBridgeReady',()=>{if (playing && !started) attempt(true);});
    for (const type of ['touchend','click','keydown']) {
      window.addEventListener(type,e=>{if (e.isTrusted && blocked) attempt();},{capture:true,passive:true});
    }
  }
  function play(manual) {
    if(playing || !$('#viewer').hidden) return;
    take++;playing = true;started = blocked = false;
    window.addEventListener('wheel',lockScroll,{passive:false});
    root.classList.add('opening');
    behind.forEach(el=>el.inert=true);
    screen.hidden=false;
    scrollTo(0,0);
    if(location.hash)try{history.replaceState({},'','#top');}catch{}
    cover.getAnimations?.({subtree:true}).forEach(a=>a.finish());
    if (manual) window.LEN_PICK?.();
    size();tall = height >= width;
    const mode = tall ? 'm' : 'd';
    film.poster = 'assets/atrium-'+mode+'.jpg';
    film.src = 'assets/atrium-'+mode+'.mp4';
    film.muted = film.defaultMuted = true;
    timeout(manual ? 4200 : 2500);
    attempt(true);
    tick();
  }
  film.onplaying = () => {
    if(!playing) return;
    started = true;blocked = false;
    timeout((film.duration || window.LEN_CAMERA.duration)*1000 + 2400);
  };
  film.onwaiting = () => {if(playing && started)timeout(1750);};
  film.onseeked = () => project(film.currentTime);
  film.onended = film.onerror = finish;
  // Keep the normal scrollbar in place during projection. In particular, a
  // desktop scrollbar must not shift the crop when the movie ends.
  const lockScroll = e => {if(playing && !e.ctrlKey && e.cancelable)e.preventDefault();};
  window.addEventListener('keydown',e=>{
    if(playing && [' ','PageDown','PageUp','End','Home','ArrowDown','ArrowUp'].includes(e.key))e.preventDefault();
  });
  window.addEventListener('scroll',()=>{if(playing && scrollY)scrollTo(0,0);},{passive:true});
  function refit() {if(playing){size();project(film.currentTime);}}
  window.addEventListener('resize',refit);
  cover.addEventListener('projectionchange',refit);
  window.addEventListener('pagehide',finish);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)finish();});
  window.LEN_REPLAY = () => play(true);
  window.LEN_START = () => {
    clearTimeout(window.revealLimit);
    if(root.classList.contains('opening')) play(false);
  };
})();
