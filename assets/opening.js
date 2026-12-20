(function mountPlayer() {
  'use strict';
  if (window.LEN_HOLD?.(mountPlayer) || !window.LEN_CAMERA) return;
  const $ = s => document.querySelector(s);
  const root = document.documentElement, stage = $('#top'), cover = $('#cover');
  const screen = $('#screen'), placeholder = $('#screen video');
  // Move the already buffering element into the player. Reassigning its src
  // would discard the initial range request in WebKit.
  const film = window.LEN_PRIMED || placeholder;
  if (film !== placeholder) {
    for (const attr of placeholder.attributes) {
      if (attr.name !== 'preload') film.setAttribute(attr.name, attr.value);
    }
    placeholder.replaceWith(film);
    window.LEN_PRIMED = null;
  }
  const behind = document.querySelectorAll('main,#mast a,#len-editor-launch');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const wechat = /MicroMessenger/i.test(navigator.userAgent);
  const duration = window.LEN_CAMERA.duration;
  const projectionStart = duration*.6;
  const stillTime = 3.43;
  const retryDelays = [260,1450];
  let playing = false, suspended, alternate, tall, timer, watch, frameId, rafId;
  let width, height, iw, ih, focusX, focusY;
  let lastProgress, checked, buffering, lastPaint, lastClock, shown, retries, blocked, previous, take = 0;
  const active = () => playing && !suspended && !root.classList.contains('arrived');
  function size() {
    width = stage.clientWidth;
    height = stage.clientHeight;
    const picture = cover.lastElementChild;
    if (!picture) return;
    const img = picture.querySelector('img');
    // The square print and its side margin form one landscape projection.
    const ratio = picture.classList.contains('sapling') && width > height
      ? width/height : picture.ratio || img.naturalWidth/img.naturalHeight || width/height;
    ih = Math.max(height, width/ratio);
    iw = ih * ratio;
    [focusX,focusY] = getComputedStyle(img).objectPosition.split(' ').map(v=>parseFloat(v)/100);
    cover.style.setProperty('--iw',iw+'px');
    cover.style.setProperty('--ih',ih+'px');
  }
  // Project the live homepage photograph onto the film's end wall. The #cover
  // element, its image, its focal position and its shadows survive the handoff.
  function project(time) {
    if (!playing || time < projectionStart) return;
    const lens = window.LEN_CAMERA(time,tall);
    if (lens.fraction === 1 && !root.classList.contains('arrived')) {
      // Some inline players stop their clock as soon as their last, now
      // completely covered frames are hidden. Keep the controls on schedule.
      timer = setTimeout(finish,alternate ? 170 : 480);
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
  function cancelFrames() {
    if (frameId != null) film.cancelVideoFrameCallback?.(frameId);
    if (rafId != null) cancelAnimationFrame(rafId);
    frameId = rafId = null;
  }
  function finish() {
    if (!playing || suspended) return;
    playing = blocked = false;
    clearTimeout(timer);
    clearInterval(watch);
    cancelFrames();
    window.removeEventListener('wheel',lockScroll);
    screen.hidden = true;
    film.pause();
    screen.removeAttribute('data-live');
    screen.classList.remove('waiting','suspended');
    screen.querySelector('.passage')?.remove();
    root.classList.remove('opening','arrived');
    for (const key of ['--iw','--ih','--lens','--matte','--exposure','--illumination','--ink-level']) cover.style.removeProperty(key);
    behind.forEach(el=>el.inert=false);
    if (!reduced.matches && !document.hidden) {
      window.LEN_REVEAL?.();
      for (const el of [...document.querySelectorAll('#mast nav a'),$('.rail')]) {
        el.animate?.([{opacity:0},{opacity:1}],{duration:600,delay:120,fill:'backwards',easing:'ease-out'});
      }
    }
    film.removeAttribute('src');film.load();
  }

  // Prefer the decoder's presentation timestamps. Some inline players expose
  // this API but stop delivering callbacks, even as currentTime advances.
  function present(time) {
    if (time <= shown || film.readyState < 2) return;
    // A large leap in an inline clock must not erase the projection itself.
    if (time - Math.max(shown,projectionStart) > .48) {
      continueWithoutVideo();
      return;
    }
    if (!shown) screen.setAttribute('data-live','');
    shown = time;
    project(shown);
  }
  function onFrame(now,metadata) {
    if (!active() || alternate) return;
    lastPaint = now;
    present(metadata.mediaTime);
    if (active() && !alternate) frameId = film.requestVideoFrameCallback(onFrame);
  }
  function followClock(now) {
    rafId = null;
    if (!active() || alternate || now-lastPaint < 160) return;
    present(film.currentTime);
    if (!alternate) rafId = requestAnimationFrame(followClock);
  }

  // If playback really cannot continue, complete the movement into the very
  // same photograph. Advance in visible frames, excluding background time.
  function glide(now) {
    if (!active() || !alternate) return;
    if (previous != null) shown += Math.min(160,Math.max(0,now-previous))*.00118;
    previous = now;
    project(shown);
    if (active()) rafId = requestAnimationFrame(glide);
  }
  function continueWithoutVideo() {
    if (!active() || alternate) return;
    alternate = true;
    blocked = false;
    cancelFrames();
    clearInterval(watch);
    film.pause();
    screen.classList.remove('waiting');
    if (shown < stillTime) {
      const room = document.createElement('div');
      room.className = 'passage';
      room.setAttribute('aria-hidden','true');
      const wings = $('.preface .butterfly').cloneNode(true);
      wings.setAttribute('class','flight');
      room.append(wings);
      screen.append(room);
    }
    shown = Math.max(shown,stillTime);
    previous = null;
    rafId = requestAnimationFrame(glide);
  }

  function attempt(bridge = false) {
    if (!active() || alternate) return;
    const id = take;
    blocked = false;
    const rejected = error => {
      if (id !== take || !active() || alternate || !film.paused) return;
      if (error?.name === 'NotSupportedError' || film.error) return continueWithoutVideo();
      if (error?.name !== 'NotAllowedError') return;
      blocked = true;
      if (bridge && wechat && window.WeixinJSBridge?.invoke) {
        try {
          window.WeixinJSBridge.invoke('getNetworkType',{},()=>{
            if (id === take && blocked) attempt();
          });
        } catch {}
      }
    };
    try {film.play()?.catch(rejected);} catch (error) {rejected(error);}
  }
  if (wechat) document.addEventListener('WeixinJSBridgeReady',()=>{
    if (blocked || film.paused) attempt(true);
  });
  for (const type of ['touchend','click','keydown']) {
    window.addEventListener(type,e=>{if (e.isTrusted && blocked) attempt();},{capture:true,passive:true});
  }

  function monitor() {
    if (!active() || alternate) return;
    const now = performance.now(), clock = film.currentTime;
    const elapsed = now-checked;
    checked = now;
    if (clock-lastClock > .015 && film.readyState >= 2) {
      lastClock = clock;
      lastProgress = now;
      retries = 0;
      blocked = false;
      screen.classList.remove('waiting');
      if (now-lastPaint > 180 && rafId == null) rafId = requestAnimationFrame(followClock);
      return;
    }
    const idle = now-lastProgress;
    if (idle > 350) {
      screen.classList.add('waiting');
      buffering += elapsed;
    }
    // Give the native bridge and a real touch a chance after a policy refusal.
    // A waiting event alone says nothing about whether the stream will recover.
    // Once the photograph is on the wall it can move independently.
    // Limit accumulated buffering as well as a single continuous interruption.
    // A range may already be buffered while WebKit is decoding frame zero.
    // Allow that decoder to finish without prolonging a refused play request.
    let grace = film.readyState >= 1 || film.buffered.length ? 5150 : 4350;
    // Mobile WebKit can still be fetching the first range after 5s. Only
    // extend startup for an active request, never a refusal or a later stall.
    if (tall && !shown && !film.paused && film.networkState === HTMLMediaElement.NETWORK_LOADING) grace = 6200;
    if (shown) grace = shown >= projectionStart ? 440 : 3200;
    if (blocked) grace = wechat ? 800 : 550;
    if (film.error || (shown && buffering > 4700) || idle > grace) {
      continueWithoutVideo();
    } else if (!blocked && film.paused && !film.ended && retries < retryDelays.length && idle > retryDelays[retries]) {
      retries++;
      attempt();
    }
  }
  function run() {
    if (!active()) return;
    if (alternate) {
      previous = null;
      rafId = requestAnimationFrame(glide);
      return;
    }
    if (film.error || film.ended) return continueWithoutVideo();
    checked = lastProgress = lastPaint = performance.now();
    lastClock = film.currentTime;
    retries = 0;
    watch = setInterval(monitor,180);
    if (film.requestVideoFrameCallback) frameId = film.requestVideoFrameCallback(onFrame);
    attempt(true);
  }
  function play(manual) {
    if (playing || !$('#viewer').hidden) return;
    take++;
    playing = true;
    alternate = blocked = false;
    suspended = document.hidden;
    buffering = shown = 0;
    window.addEventListener('wheel',lockScroll,{passive:false});
    root.classList.add('opening');
    behind.forEach(el=>el.inert=true);
    screen.hidden=false;
    scrollTo(0,0);
    if(location.hash)try{history.replaceState({},'','#top');}catch{}
    cover.getAnimations?.({subtree:true}).forEach(a=>a.finish());
    if (manual) window.LEN_PICK?.();
    size();tall = height >= width;
    const src = window.LEN_FILM_URL(tall);
    film.muted = film.defaultMuted = true;
    if (film.getAttribute('src') !== src) {
      film.poster = 'assets/atrium-'+(tall ? 'm' : 'd')+'.jpg?v=845';
      film.src = src;
    }
    run();
  }
  film.onplaying = () => {
    if (!active() || alternate) return;
    blocked = false;
    screen.classList.remove('waiting');
  };
  film.onseeked = () => {
    if (!active() || alternate) return;
    shown = film.currentTime;
    if (shown > 0) screen.setAttribute('data-live','');
    project(shown);
  };
  film.onerror = continueWithoutVideo;
  film.onended = () => {
    if (!playing || suspended || alternate) return;
    if (root.classList.contains('arrived')) finish();
    else continueWithoutVideo();
  };
  function suspend() {
    if (!playing || suspended) return;
    suspended = true;
    clearInterval(watch);
    clearTimeout(timer);
    cancelFrames();
    screen.classList.add('suspended');
    film.pause();
  }
  function resume() {
    if (!playing || !suspended || document.hidden) return;
    suspended = false;
    screen.classList.remove('suspended');
    if (root.classList.contains('arrived')) timer = setTimeout(finish,480);
    else run();
  }
  // Keep the normal scrollbar in place during projection. In particular, a
  // desktop scrollbar must not shift the crop when the movie ends.
  const lockScroll = e => {if(playing && !e.ctrlKey && e.cancelable)e.preventDefault();};
  window.addEventListener('keydown',e=>{
    if(playing && [' ','PageDown','PageUp','End','Home','ArrowDown','ArrowUp'].includes(e.key))e.preventDefault();
  });
  window.addEventListener('scroll',()=>{if(playing && scrollY)scrollTo(0,0);},{passive:true});
  function refit() {if(playing){size();project(shown);}}
  window.addEventListener('resize',refit);
  cover.addEventListener('projectionchange',refit);
  window.addEventListener('pagehide',suspend);
  window.addEventListener('pageshow',resume);
  document.addEventListener('visibilitychange',()=>document.hidden ? suspend() : resume());
  window.LEN_REPLAY = () => play(true);
  window.LEN_START = () => {
    if(root.classList.contains('opening')) play(false);
  };
})();
