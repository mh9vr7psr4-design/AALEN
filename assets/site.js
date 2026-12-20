(function mountGallery() {
  'use strict';
  if (window.LEN_HOLD?.(mountGallery)) return;
  const $ = s => document.querySelector(s);
  const root = document.documentElement, mast = $('#mast'), wall = $('#plates');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const vertical = matchMedia('(orientation: portrait)');
  const moving = () => !reduced.matches && !!Element.prototype.animate;
  const pad = n => String(n).padStart(2, '0');
  const ease = 'cubic-bezier(.19,.74,.18,1)';
  const el = (tag, cls = '', text = '') => {
    const node = document.createElement(tag);
    node.className = cls;
    node.textContent = text;
    return node;
  };
  // Curation references the existing photos by stable source, even after reordering.
  const originals = window.LEN_DATA.works;
  const original = (id, n) => originals.find(g => g.id === 'work-' + id)?.photos[n - 1]?.src;
  const rebirth = 'work-12-13.jpg';
  const featured = [
    [10, 'work-10-02.jpg', 'work-10-06.jpg', '65% 41%', '58% 42%'],
    [13, 'work-13-03.jpg', 'work-13-08.jpg', '64% 46%', '50% 45%'],
    [12, 'work-12-02.jpg', 'work-12-01.webp', '45% 57%', '48% 35%'],
    [18, rebirth, rebirth, '50% 43%', '29% 50%'],
    [17, 'work-17-08.webp', 'work-17-07.webp', '65% 48%', '53% 45%'],
    [11, 'work-11-04.jpg', 'work-11-02.jpg', '72% 40%', '62% 50%']
  ];
  const sequence = [13,10,12,18,17,11,1,4,2,3,14,15,5,16,6,9];
  const choices = {13:8,10:7,12:2,17:4,5:1,11:2,1:3,4:1,2:3,3:7,14:2,15:1,6:3,16:4,9:1};
  const preferred = Object.fromEntries(sequence.map(id => [id, id===18 ? 'assets/'+rebirth : original(id, choices[id])]));
  const indexOf = (g, source) => g.customCover ? 0 : Math.max(0, g.photos.findIndex(ph => ph.src === source));
  const resting = $('.preface .again'), seed = $('#edition .seed');
  const traveler = $('.traveler'), rail = $('.rail');
  const cover = $('#cover'), edition = $('#edition'), proofs = $('#proofs');
  let groups = [], slides = [], index = 0, request = 0, visibleFrame, lazy;

  // Only the chosen opening changes. The proof strip stays in its curated order.
  const deckKey = 'len:84:entrances';
  let deck;
  function draw() {
    const ids = slides.map(s=>s.g.id), lineup = ids.join('|');
    if (!deck) {
      try {deck = JSON.parse(sessionStorage.getItem(deckKey));} catch {}
    }
    if (deck?.lineup !== lineup || !Array.isArray(deck.rest) ||
        deck.rest.some(id=>!ids.includes(id)) || new Set(deck.rest).size !== deck.rest.length) {
      deck = {lineup, rest:[], last:null};
    }
    if (!deck.rest.length) deck.rest = ids.slice();
    let pool = deck.rest;
    if (pool.length > 1) pool = pool.filter(id=>id!==deck.last);
    if (pool.length > 1) pool = pool.filter(id=>id!==visibleFrame?.g.id);
    const next = pool[Math.floor(Math.random()*pool.length)];
    deck.rest.splice(deck.rest.indexOf(next),1);
    deck.last = next;
    try {sessionStorage.setItem(deckKey,JSON.stringify(deck));} catch {}
    return ids.indexOf(next);
  }
  window.LEN_PICK = () => {if (slides.length) change(draw(),0,true);};

  function build() {
    const all = window.LEN_DATA.works.filter(g => g.photos.length);
    const byId = id => all.find(g => g.id === 'work-' + id);
    groups = window.LEN_DATA.customOrder ? [...all] : sequence.map(byId).filter(Boolean);
    groups.push(...all.filter(g => !groups.includes(g)));
    slides = [];
    const picks = window.LEN_DATA.customOrder ? groups.slice(0,featured.length) : featured.map(([id]) => byId(id)).filter(Boolean);
    for (const g of [...picks, ...groups.filter(g => !picks.includes(g))].slice(0,featured.length)) {
      const [,wide,high,x,y] = featured.find(([id]) => byId(id) === g) || [];
      slides.push({g, d:indexOf(g,'assets/'+wide), m:indexOf(g,'assets/'+high), x, y});
    }
    proofs.replaceChildren();
    slides.forEach(({g,d,m},n) => {
      const b = el('button'), ph = g.photos[vertical.matches ? m : d], img = new Image();
      img.alt = ''; img.src = ph.thumb || ph.src;
      b.setAttribute('aria-label', g.title);
      b.onclick = () => change(n, n < index ? -1 : 1);
      b.append(img); proofs.append(b);
    });
    $('#length').textContent = pad(slides.length);
    $('.rail').hidden = slides.length < 2;
    $('.inscription').hidden = cover.hidden = !slides.length;
    index = 0;
    const params = new URLSearchParams(location.search);
    const entry = !visibleFrame && params.get('edit')!=='1' && !params.has('work') && (!location.hash || location.hash==='#top');
    if (slides.length) change(entry ? draw() : 0, 0, true);
    const page = byId(11)?.photos.find(ph => ph.src.endsWith('/work-11-03.jpg')) || groups.at(-1)?.photos[0];
    $('#line img')?.remove();
    if (page) {
      const spread = new Image();
      spread.alt = '';spread.loading = 'lazy';spread.decoding = 'async';
      spread.src = page.view || page.src;
      $('#line').prepend(spread);
    }
    drawArchive();
    schedule();
  }

  // Typeset the existing English category, preserving owner edits.
  const lineBreaks = new Map([['THE YOUNG KNIGHT',2],['REBEL BRIDE',1],['NETWORK VIRUS',1],['REBIRTH AFTER THE END',1],['GINKGO OVERTURE',1],['DAYDREAM',1]]);
  function typeset(category) {
    const split = lineBreaks.get(category);
    if (!split) return null;
    const words = category.split(' ').map((word,i) => i && word === 'THE' ? word.toLowerCase() : word[0]+word.slice(1).toLowerCase());
    return [words.slice(0,split).join(' '),words.slice(split).join(' ')];
  }
  function imprint(g, delay=0) {
    const words = typeset(g.category);
    edition.className = !words ? 'generic' : !words[1] ? 'single' : words[1].length > 9 ? 'long' : '';
    const heading = el('h2','display'), label = el('div','caption',words ? g.title : g.category);
    heading.append(el('span','',words ? words[0] : g.title));
    if (words?.[1]) heading.append(el('em','',words[1]));
    edition.replaceChildren(label, heading);
    seed.onclick = window.LEN_REPLAY;
    heading.lastElementChild.append(seed);
    if (moving() && !root.classList.contains('opening')) {
      seed.getAnimations().forEach(a => a.cancel());
      [label,...heading.children].forEach((node,n) => node.animate([
        {transform:'translateY(25px)',opacity:0}, {transform:'none',opacity:1}
      ],{duration:675, delay:delay+58*n, easing:ease,fill:'backwards'}));
      seed.animate([{opacity:0,transform:'scale(.12)'},{opacity:1,transform:'scale(1)'}],
        {duration:590,delay:delay+410,easing:ease,fill:'backwards'});
    }
    schedule();
  }
  async function change(n, direction = 1, reset = false) {
    if (!slides.length) return;
    n = (n + slides.length) % slides.length;
    if (index === n && !reset) return;
    const ticket = ++request;
    index = n;
    const verticalNow = vertical.matches, slide = slides[n], g = slide.g;
    const photo = verticalNow ? slide.m : slide.d, ph = g.photos[photo];
    const compact = verticalNow || navigator.connection?.saveData || innerWidth<950;
    const url = compact ? ph.view || ph.src : ph.src;
    const picture = el('picture'), img = new Image();
    const sapling = ph.src === 'assets/'+rebirth;
    if (sapling) picture.className = 'sapling';
    picture.style.setProperty('--aim', (verticalNow ? slide.y : slide.x) || '50% 50%');
    picture.style.setProperty('--square',g.id==='work-18' || g.id==='work-12' ? '38% 46%' : g.id==='work-17' ? '37% 47%' : '59% 46%');
    picture.ratio = ph.w / ph.h;
    // Keep the same portrait visible if a large image is still travelling over
    // the network when the film reaches the wall.
    if (ph.thumb && ph.thumb !== url && (!img.complete || !img.naturalWidth)) {
      const preview = sapling ? img : picture;
      preview.style.backgroundImage = 'url("' + ph.thumb + '")';
      img.onload = () => preview.style.removeProperty('background-image');
    }
    const backup = [ph.view,ph.src,ph.thumb].filter(path => path && path !== url);
    function recover() {
      if (ticket !== request) return;
      if (backup.length) {img.src = backup.shift(); return;}
      img.hidden = true;
      const retry = el('span','retry','重新加载');
      picture.append(retry);
    }
    img.onerror = recover;
    img.alt = ''; img.draggable = false; img.fetchPriority = 'high';
    picture.append(img);
    img.src = url;
    for(const [i,b] of [...proofs.children].entries()) b.setAttribute('aria-pressed',i === n);
    if (visibleFrame && !root.classList.contains('opening')) {
      try { await img.decode(); } catch { /* onerror switches to another existing size */ }
      if (request !== ticket) return;
    }
    const retiring = cover.lastElementChild;
    const animate = !reset && moving() && retiring;
    cover.toggleAttribute('data-light', ['work-11','work-17'].includes(g.id));
    cover.toggleAttribute('data-sapling', sapling);
    if (animate) {
      cover.replaceChildren(retiring,picture);
      retiring.getAnimations().forEach(a => a.cancel());
      const mask = direction > 0 ? 'inset(0 0 0 100%)' : 'inset(0 100% 0 0)';
      const slideIn = picture.animate([{clipPath:mask},{clipPath:'inset(0 0 0 0)'}],
        {duration:850,easing:'cubic-bezier(.72,0,.15,1)'});
      retiring.animate([{transform:'none'},{transform:'translateX('+(-6*direction)+'%) scale(1.13)'}],{duration:870,easing:ease});
      slideIn.onfinish = () => retiring.remove();
    } else cover.replaceChildren(picture);
    if (moving() && !root.classList.contains('opening') && (!reset || !visibleFrame)) {
      img.animate([{transform:'scale(1.095)'},{transform:'scale(1)'}],{duration:1950,easing:ease});
    }
    const titleChange = !visibleFrame || visibleFrame.g !== g;
    visibleFrame = {g,photo};
    if (root.classList.contains('opening')) cover.dispatchEvent(new Event('projectionchange'));
    if (titleChange) imprint(g, animate ? 285 : 0);
    cover.setAttribute('aria-label','浏览《' + g.title + '》');
    $('.folio b').textContent = pad(n + 1);
  }
  function enter(e) {
    if (cover.querySelector('.retry')) {change(index,0,true);return;}
    if (visibleFrame) window.LEN_VIEW.open(visibleFrame.g,visibleFrame.photo,e.currentTarget,cover.lastElementChild.querySelector('img'));
  }
  cover.onclick = enter;
  $('.back').onclick = () => change(index-1,-1);
  $('.forward').onclick = () => change(index+1);
  vertical.addEventListener('change',() => {
    if (root.classList.contains('opening') && (cover.style.getPropertyValue('--lens') || root.classList.contains('arrived'))) return;
    slides.forEach(({g,d,m},n)=>{
      const ph = g.photos[vertical.matches ? m : d];
      proofs.children[n].firstElementChild.src = ph.thumb || ph.src;
    });
    change(index,0,true);
  });
  let start = null;
  $('#top').addEventListener('touchstart',e => {
    start = e.touches.length === 1 ? e.touches[0] : null;
  },{passive:true});
  $('#top').addEventListener('touchend',e => {
    if (!start || e.touches.length) return;
    const dx = e.changedTouches[0].clientX - start.clientX, dy = e.changedTouches[0].clientY - start.clientY;
    if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy)*1.4) {
      if(e.cancelable) e.preventDefault();
      const dir = Math.sign(-dx); change(index + dir,dir);
    }
    start = null;
  },{passive:false});
  document.addEventListener('keydown',e => {
    if (scrollY > innerHeight/2 || !$('#viewer').hidden || !$('#screen').hidden || $('dialog[open]') || e.altKey || e.metaKey) return;
    if (e.key === 'ArrowRight') change(index+1);
    if (e.key === 'ArrowLeft') change(index-1,-1);
  });

  // Keep the real button, its cover and the viewer's return target in the grid.
  function guideArchive() {
    if (!window.LEN_VIEW || new URLSearchParams(location.search).get('edit') === '1') return;
    const key = 'len.archiveHint.seen';
    const stores = ['localStorage','sessionStorage'];
    function seen() {
      return stores.some(name => {
        try { return !!window[name].getItem(key); } catch { return false; }
      });
    }
    if (seen()) return;
    let timer, card;
    const inactive = [];
    function keepFocus(event) {
      if (!card.contains(event.target)) event.preventDefault();
    }
    function fit(event) {
      // Centre the print in the actual catalogue so Back restores the same row.
      const scale = Math.min(moving() ? 1.025 : 1,Math.max(100,innerHeight - 144) / card.offsetHeight);
      card.style.setProperty('--fit',scale);
      const y = (innerHeight - card.offsetHeight * scale + 48) / 2;
      window.scrollBy({top:card.getBoundingClientRect().top - y,behavior:!event && moving() ? 'smooth' : 'instant'});
    }
    function holdPosition() {
      // Stop a glide before the viewer records the return position and pushes history.
      window.scrollTo({top:scrollY,behavior:'instant'});
      // On Back the browser can otherwise override the viewer's saved Y with #works.
      if (history.scrollRestoration === 'auto') {
        history.scrollRestoration = 'manual';
        window.addEventListener('popstate',() => requestAnimationFrame(() => {
          history.scrollRestoration = 'auto';
        }),{once:true});
      }
    }
    function finish() {
      if (!$('#viewer').hidden) {
        if (moving()) for (const bar of document.querySelectorAll('.viewTop,.viewFoot')) {
          bar.animate([{opacity:0},{opacity:1}],{duration:360,delay:80,easing:ease,fill:'backwards'});
        }
      }
      root.classList.remove('guiding');
      card.classList.remove('spotlight');
      card.style.removeProperty('--fit');
      card.removeAttribute('aria-describedby');
      card.querySelector('#plate-hint').remove();
      inactive.forEach(node => {
        if ($('#viewer').hidden || (node !== mast && node.id !== 'len-editor-launch')) node.inert = false;
      });
      window.removeEventListener('resize',fit);
      document.removeEventListener('mousedown',keepFocus);
      window.removeEventListener('popstate',finish);
      window.removeEventListener('pagehide',finish);
      card.removeEventListener('click',holdPosition,true);
      card.removeEventListener('click',finish);
    }
    function check() {
      if (document.hidden || !$('#viewer').hidden || root.classList.contains('opening') ||
          $('dialog[open]') || !getComputedStyle(wall).getPropertyValue('--hint-ready')) return;
      card = [...wall.querySelectorAll('.plate.ready:not(.error)')].find(btn => {
        const r = btn.getBoundingClientRect();
        return Math.min(r.bottom,innerHeight) - Math.max(r.top,0) >= Math.min(120,r.height * .6);
      });
      if (!card) return;
      stop();
      if (seen()) return;
      const hint = el('span','','点击');
      hint.id = 'plate-hint';
      card.append(hint);
      card.setAttribute('aria-describedby',hint.id);
      card.classList.add('spotlight');
      root.classList.add('guiding');
      card.focus({preventScroll:true});
      fit();
      for (let child = card; child !== document.body; child = child.parentElement) {
        for (const sibling of child.parentElement.children) {
          // In list mode .spread uses display:contents and has no box of its own.
          if (sibling !== child && !sibling.inert && !sibling.hidden && sibling instanceof HTMLElement) {
            sibling.inert = true;
            inactive.push(sibling);
          }
        }
      }
      for (const name of stores) {
        try { window[name].setItem(key,'1'); break; } catch {}
      }
      // Let the original onclick measure the highlighted photo for its transition.
      card.addEventListener('click',holdPosition,true);
      card.addEventListener('click',finish);
      document.addEventListener('mousedown',keepFocus);
      window.addEventListener('resize',fit);
      window.addEventListener('popstate',finish);
      window.addEventListener('pagehide',finish);
    }
    function queue() {
      clearTimeout(timer);
      timer = setTimeout(check,200);
    }
    function stop() {
      clearTimeout(timer);
      window.removeEventListener('scroll',queue);
      window.removeEventListener('resize',queue);
      document.removeEventListener('visibilitychange',queue);
      wall.removeEventListener('load',queue,true);
      wall.removeEventListener('click',stop);
    }
    window.addEventListener('scroll',queue,{passive:true});
    window.addEventListener('resize',queue);
    document.addEventListener('visibilitychange',queue);
    wall.addEventListener('load',queue,true);
    wall.addEventListener('click',stop);
    queue();
  }

  function load(button) {
    const ph = button.photo, img = button.querySelector('img');
    if (img.hasAttribute('src')) return;
    img.onload = () => button.classList.add('ready');
    img.onerror = () => {
      if (img.getAttribute('src') !== ph.src) {img.src = ph.src;return;}
      img.alt = '重新加载';img.removeAttribute('src');button.classList.add('error');
    };
    img.src = (img.offsetWidth * devicePixelRatio <= 500 ? ph.thumb : ph.view) || ph.src;
  }
  function drawArchive() {
    lazy?.disconnect();wall.replaceChildren();
    if (window.IntersectionObserver) lazy = new IntersectionObserver(rows => {
      for (const row of rows) if(row.isIntersecting) {
        load(row.target);lazy.unobserve(row.target);
      }
    },{rootMargin:'230px 0px'});
    let row, interlude;
    groups.forEach((g,i) => {
      if (!(i%2)) { row = el('div','spread');wall.append(row); }
      const j = indexOf(g,preferred[g.id.slice(5)]), ph = g.photos[j];
      const btn = el('button','plate'), frame = el('span','print'), meta = el('span','meta');
      const img = new Image(); img.alt = '';img.decoding = 'async';img.draggable = false;
      frame.style.setProperty('--ratio',ph.w + '/' + ph.h);
      if (ph.tiny) frame.style.backgroundImage = 'url("'+ ph.tiny +'")';
      frame.append(img); btn.photo = ph;
      const arrow = $('#ask svg').cloneNode(true);
      const name = el('strong','',g.title);
      if (g.id === window.LEN_DATA.splitSeries) interlude = row;
      meta.append(name,el('small','',g.category),arrow);
      btn.append(frame,meta);btn.setAttribute('aria-label','浏览《'+g.title+'》');
      btn.onclick = () => {
        if(btn.classList.contains('error')){btn.classList.remove('error');load(btn);return;}
        window.LEN_VIEW.open(g,j,btn,img);
      };
      row.append(btn);
      if(lazy) lazy.observe(btn); else load(btn);
    });
    window.LEN_PAPER?.(interlude);
  }
  function layout(list) {
    if (wall.classList.contains('list') === list) return;
    wall.classList.toggle('list',list);
    $('#list').setAttribute('aria-pressed',list);
    $('#grid').setAttribute('aria-pressed',!list);
    if (!list) wall.querySelectorAll('.ready').forEach(b=>{
      const img=b.querySelector('img');
      if (b.photo.view && img.getAttribute('src') === b.photo.thumb && img.width*devicePixelRatio>500){
        img.removeAttribute('src');lazy ? lazy.observe(b) : load(b);
      }
    });
    if (moving()) [...wall.querySelectorAll('.plate')].slice(0,8).forEach((b,i) =>
      b.animate([{opacity:0,transform:'translateY(20px)'},{opacity:1,transform:'none'}],
        {duration:475,delay:i*32,easing:ease,fill:'backwards'}));
  }
  $('#grid').onclick = () => layout(false);
  $('#list').onclick = () => layout(true);

  resting.onclick = window.LEN_REPLAY;
  window.LEN_REVEAL = () => {
    if (visibleFrame && moving()) imprint(visibleFrame.g);
  };

  let queued = false, lastY = 0, active;
  const nav = [...mast.querySelectorAll('nav a')];
  const top = $('#top'), contact = $('#contact'), line = $('#line');
  // A single reversible gesture. The punctuation leaves the title as a bead,
  // lengthens, splits along its seam and opens into the wings on the epigraph.
  const imago = $('.traveler .imago'), cocoon = $('.traveler .cocoon');
  const left = $('.traveler .left'), right = $('.traveler .right');
  const shellL = $('.shell-left'), shellR = $('.shell-right'), intact = $('.intact');
  const smooth = v => (v = Math.max(0,Math.min(1,v)), v*v*(3-2*v));
  const mix = (a,b,t) => a+(b-a)*t;
  const beat = (p,center,width) => Math.exp(-(((p-center)/width)**2));
  let railLight = 1;
  function flight(t) {
    // Leave the photograph clear as the wings cross the proof strip.
    const light = moving() ? 1-smooth((t-.10)/.235) : 1;
    if (light !== railLight) {
      railLight = light;
      rail.style.opacity = light === 1 ? '' : light;
      rail.style.visibility = light === 0 ? 'hidden' : '';
    }
    if (!moving() || !seed.isConnected || t <= .025 || t >= .94) {
      if (traveler.style.display==='block') {
        traveler.style.display = 'none';
        seed.style.visibility = resting.style.visibility = '';
        resting.classList.remove('in-flight');
      }
      return;
    }
    const a = seed.getBoundingClientRect(), b = resting.querySelector('svg').getBoundingClientRect();
    const p = (t-.025)/.915, s = smooth(p);
    const x = a.left + a.width*.5, y = a.top + a.height*.5;
    const endX = b.left+b.width*.5, endY = b.top+b.height*.5;
    const side = x>innerWidth*.65 ? -1 : index%2 ? -1 : 1;
    const arc = Math.sin(Math.PI*p), wave = Math.sin(2*Math.PI*p);
    const sway = side * arc * (1+.42*wave) * Math.min(placementRoom(x,endX,side),innerWidth*.135,160);
    const rise = Math.min(innerHeight*.087,82);
    const px = mix(x,endX,s) + sway, py = mix(y,endY,s) - rise*(wave*.69+arc*.27);
    const hatch = smooth((p-.215)/.252), open = smooth((p-.285)/.25);
    const bank = side*(-19*arc+28*wave-10*Math.sin(4*Math.PI*p)*open);
    const span = b.width/88;
    const shellScale = mix(a.width/(24*span),1.49,smooth(p/.29));
    const curl = 1 - .64*beat(p,.585,.043) - .47*beat(p,.727,.049) - .22*beat(p,.85,.041);
    const wingScale = (.032+.968*open)*curl;
    if (traveler.style.display!=='block') {
      seed.style.visibility = resting.style.visibility = 'hidden';
      resting.classList.add('in-flight');traveler.style.display = 'block';
    }
    traveler.style.transform = 'translate3d('+(px-44)+'px,'+(py-33)+'px,0) rotate('+bank+'deg) scale('+span+')';
    if (p < .54) {
      cocoon.style.opacity = 1 - smooth((p-.324)/.167);
      shellL.style.opacity = shellR.style.opacity = smooth((p-.076)/.082);
      intact.style.opacity = 1 - smooth((p-.12)/.113);
      cocoon.style.transform = 'scale('+shellScale+','+shellScale*(1+.45*smooth(p/.24))+')';
      shellL.style.transform = 'translate('+(-hatch*14)+'px,'+(hatch*8)+'px) rotate('+(-hatch*58)+'deg)';
      shellR.style.transform = 'translate('+(hatch*14)+'px,'+(hatch*6)+'px) rotate('+(hatch*49)+'deg)';
    } else cocoon.style.opacity = 0;
    imago.style.opacity=smooth((p-.23)/.136);
    imago.style.transform='scale('+mix(.43,1,open)+')';
    left.style.transform='scaleX('+wingScale+')';
    right.style.transform='scaleX('+(-wingScale)+')';
  }
  function placementRoom(x,end,side) {
    const margin = side<0 ? Math.min(x,end) : innerWidth-Math.max(x,end);
    return Math.max(0,margin-46)*.66;
  }
  function update() {
    queued = false;
    const y = scrollY, h = innerHeight, edge = top.getBoundingClientRect().bottom;
    const contactTop = contact.getBoundingClientRect().top;
    const at = contactTop < h*.45 ? 2 : edge < h*.5 ? 1 : 0;
    const studio = contactTop <= mast.offsetHeight*.7;
    flight(y/top.offsetHeight);
    mast.classList.toggle('inStudio', studio);
    mast.classList.toggle('onPaper',edge < mast.offsetHeight*.7 && !studio);
    if(y < 24 || y < lastY-2 || studio && contactTop > -5) mast.classList.remove('away');
    else if(y > lastY + 3 && y > 95) mast.classList.add('away');
    if(at !== active) {
      nav.forEach((a,i) => i===at ? a.setAttribute('aria-current','location') : a.removeAttribute('aria-current'));
      active = at;
    }
    if (moving()) {
      const rect = line.getBoundingClientRect();
      if (rect.top < h && rect.bottom > 0) line.style.setProperty('--drift', ((rect.top+rect.height/2-h/2)*-.085)+'px');
    }
    lastY = y;
  }
  function schedule(){if(!queued){queued = true;requestAnimationFrame(update);}}
  window.addEventListener('scroll',schedule,{passive:true});
  window.addEventListener('resize',schedule);
  reduced.addEventListener('change',schedule);
  document.querySelectorAll('#mast a,.down,.contact-foot a').forEach(a => a.addEventListener('click',e => {
    const hash = a.getAttribute('href');
    if (!hash?.startsWith('#') || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    if(hash === '#contact') window.LEN_CONTACT('');
    if(location.hash !== hash) try{history.pushState({},'',hash);}catch{}
    $(hash).scrollIntoView({behavior: moving() ? 'smooth' : 'auto'});
    schedule();
  }));
  window.LEN_REFRESH = build;
  // Unnumbered album links use the new cover. Keep existing numbered links intact.
  if (window.LEN_VIEW) window.LEN_VIEW.defaultIndex = g => g.id === window.LEN_DATA.splitSeries ? indexOf(g, 'assets/'+rebirth) : 0;
  build();
  window.LEN_VIEW?.route();
  guideArchive();
  window.LEN_START?.();
  if (location.hash && $('#viewer').hidden) requestAnimationFrame(() => {
    document.getElementById(location.hash.slice(1))?.scrollIntoView(); schedule();
  });
})();
