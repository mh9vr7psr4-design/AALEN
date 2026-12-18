(function mountMusic() {
  'use strict';
  if (window.LEN_HOLD?.(mountMusic)) return;
  const audio = document.getElementById('soundtrack');
  if (!audio) return;
  const controls = [...document.querySelectorAll('.sound, .contact-audio, #viewer-audio')];
  const sources = ['assets/possible-dreams-fade.m4a', 'assets/possible-dreams-web.mp3'];
  let source = audio.canPlayType('audio/mp4') ? 0 : 1;
  let wanted = true, playing = false, away = false, failed = false;
  let pending = false, manualRequest = false, generation = 0, bridge;
  let clockCheck, recovered = false;

  // Only a music button may change the visitor's choice. A pause caused by
  // backgrounding, the operating system, or a rejected play() isn't a choice.
  const allowed = () => wanted && !away && !document.hidden;
  function reflect(on) {
    playing = on;
    const label = on ? '暂停音乐' : '播放音乐';
    for (const button of controls) {
      button.setAttribute('aria-pressed', String(on));
      button.setAttribute('aria-label', label);
      if (button.classList.contains('contact-audio')) button.textContent = label;
      else button.title = label;
    }
  }
  function suspend() {
    generation++;
    clearTimeout(clockCheck);
    pending = manualRequest = false;
    audio.pause();
    reflect(false);
  }
  function unavailable() {
    generation++;
    const manual = manualRequest;
    pending = manualRequest = false;
    reflect(false);
    if (source === sources.length - 1) {failed = true;return;}
    source++;
    audio.src = sources[source];
    start(manual);
  }
  function start(manual = false, gesture = false) {
    if (!allowed() || playing || (!manual && (failed || pending && !gesture))) return;
    if (failed || !audio.getAttribute('src')) {
      failed = false;
      audio.src = sources[source];
    }
    const id = ++generation;
    recovered = false;
    pending = true;
    manualRequest = manual;
    const rejected = error => {
      if (id !== generation) return;
      // A policy rejection needs a real gesture, not another file download.
      if (error?.name === 'NotSupportedError' || audio.error) return unavailable();
      pending = manualRequest = false;
      if (audio.paused || !playing) reflect(false);
    };
    try {
      // Invoke synchronously within the gesture / WeChat bridge callback.
      audio.play()?.catch(rejected);
    } catch (error) {rejected(error);}
  }
  audio.addEventListener('playing', () => {
    if (!allowed()) return suspend();
    if (audio.paused) return;
    pending = manualRequest = false;
    reflect(true);
    // Some suspended decoders acknowledge resume without advancing the audio
    // clock. Seek once to the same buffered position, never past a user pause.
    clearTimeout(clockCheck);
    if (recovered) return;
    const id = generation, at = audio.currentTime;
    clockCheck = setTimeout(() => {
      if (id !== generation || !allowed() || audio.paused || audio.seeking ||
          audio.readyState < 3 || Math.abs(audio.currentTime-at) > .015) return;
      recovered = true;
      try {audio.currentTime = at;} catch {}
    },1200);
  });
  audio.addEventListener('pause', () => {
    if (audio.paused) {clearTimeout(clockCheck);reflect(false);}
  });
  audio.addEventListener('error', () => {
    if (audio.error && !failed) unavailable();
  });
  for (const control of controls) control.addEventListener('click', () => {
    wanted = !(playing || manualRequest);
    if (wanted) start(true);
    else suspend();
  });

  function unlock(event) {
    if (!event.isTrusted || playing || !wanted || manualRequest || event.repeat) return;
    if (event.target?.closest?.('.sound, .contact-audio, #viewer-audio')) return;
    start(false, true);
  }
  for (const type of ['touchend', 'click', 'keydown']) {
    window.addEventListener(type, unlock, {capture:true, passive:true});
  }
  function wechatReady(event) {
    const api = window.WeixinJSBridge;
    if (!allowed() || playing || manualRequest) return;
    if (api?.invoke && (api !== bridge || event?.type === 'WeixinJSBridgeReady')) {
      bridge = api;
      try {
        // Only the native callback is used. No network information is retained.
        api.invoke('getNetworkType', {}, () => {
          if (!manualRequest) start(false, true);
        });
      } catch {bridge = undefined;}
    }
    start(false, true);
  }
  window.addEventListener('WeixinJSBridgeReady', wechatReady, true);
  function resume() {
    if (window.WeixinJSBridge) wechatReady();
    else start();
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) suspend();
    else resume();
  });
  window.addEventListener('pagehide', () => {away = true;suspend();});
  window.addEventListener('pageshow', event => {
    if (!away && !event.persisted) return;
    away = false;resume();
  });
  reflect(false);
  resume();
})();
