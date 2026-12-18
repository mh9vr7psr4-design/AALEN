(function mountPaper() {
  'use strict';
  if (window.LEN_HOLD?.(mountPaper)) return;

  // The cut paper does not share the colour, views or contours of the film rig.
  // The tip is at (86.4, 70) in the drawing. The perch uses precisely this origin.
  const sprig = `
    <svg class="branch" viewBox="0 0 360 160" aria-hidden="true" fill-rule="evenodd">
      <path d="M365 144C336 131 320 119 296 116L289 117Q276 114 270 109L251 105
        C234 102 223 91 205 91Q183 92 168 86C142 78 133 70 114 70
        Q99 69 86.4 70Q46 75 24 62Q47 73 86 68.9C122 65 134 70 156 79
        Q175 88 205 87Q221 87 240 95Q255 102 274 104L285 110
        C306 111 341 121 366 134Z"/>
      <path d="M263 104Q254 96 250 83L241 66Q237 49 211 39L189 28
        Q180 23 177 17Q187 27 213 38Q239 48 244 65L258 91L269 105Z"/>
      <path d="M241 62Q233 51 228 37Q223 26 210 21Q225 25 229 36Q235 50 245 63Z
        M235 50C227 48 209 57 194 48Q208 56 234 48Z"/>
      <path d="M286 111Q274 100 275 80Q274 60 267 48Q278 58 278 80
        Q278 94 292 113Z M279 87Q285 76 304 65L319 50Q302 74 290 79L280 96Z"/>
      <path d="M243 98C226 95 215 101 198 109Q181 120 151 117L129 122
        Q142 116 151 116Q182 118 194 108Q217 94 235 95Z
        M148 77Q136 76 124 85L99 94Q109 90 123 83Q138 73 148 75Z"/>
      <path d="M127 82Q115 92 112 104Q114 92 124 82Z M50 69Q35 71 28 82Q36 71 46 68Z"/>
      <!-- Deliberate knife slits, each leaf cut once. -->
      <path d="M31 65Q14 63 2 44Q22 48 31 65Z M25 60L9 50L20 55Z
        M37 73Q19 77 10 97Q29 93 37 73Z M33 76L17 90L25 81Z"/>
      <path d="M105 91C91 88 75 94 69 103Q85 103 105 91Z M98 93L77 100L87 95Z
        M115 97C98 106 103 120 89 130Q112 126 115 97Z M110 104L97 124L106 114Z
        M126 84Q123 104 130 109Q135 96 126 84Z"/>
      <path d="M184 23Q160 19 148 3Q159 9 167 6Q178 9 184 23Z M179 19L161 10L168 11Z
        M193 30C173 23 163 45 138 35Q162 51 193 30Z M183 30L151 39L166 37Z
        M225 30Q218 10 229 3Q230 14 225 30Z"/>
      <path d="M210 52Q189 40 165 53Q193 57 210 52Z M200 50L178 52L191 49Z
        M238 52C221 53 211 64 209 76Q233 68 238 52Z M233 55L215 70L225 59Z"/>
      <path d="M275 66C276 44 263 26 245 17Q246 42 275 66Z M269 55L252 28L263 42Z
        M274 78C274 60 301 52 297 26Q315 52 274 78Z M282 65Q296 55 298 39Q297 55 282 65Z
        M305 67Q306 45 338 36Q333 57 305 67Z M312 61L331 42L320 57Z
        M295 74C315 61 334 69 348 65Q331 84 295 74Z M305 72L336 69L324 73Z"/>
      <path d="M149 117C133 118 125 125 120 138Q145 133 149 117Z M145 120L126 134L135 125Z
        M195 108C191 127 168 134 158 152Q160 126 195 108Z M188 114L164 141L173 126Z
        M216 98Q200 118 205 140Q219 125 216 98Z M213 108L207 132L209 118Z"/>
      <path d="M275 106C258 101 237 118 225 119Q253 126 275 106Z M266 109L239 119L251 112Z
        M305 115Q286 118 269 143Q302 137 305 115Z M299 120L279 137L293 122Z"/>
      <path d="M317 118Q311 96 296 88Q317 89 317 118Z
        M316 119C307 100 347 98 350 78Q357 106 316 119Z M324 111L345 93L337 105Z
        M334 125Q349 105 364 107L364 114Q355 121 334 125Z"/>
    </svg>`;

  // An asymmetric swallowtail in side elevation. Coordinates are relative
  // to the thorax, 9 drawing units above the tips of the feet.
  const wing = `<path fill-rule="evenodd" d="M1 0C23 -12 14 -29 25 -48
    Q26 -50 22 -50C7 -49 -9 -40 -15 -33Q-14 -31 -18 -29
    Q-16 -26 -20 -24Q-19 -19 -6 -12C-20 -19 -27 -21 -33 -16
    Q-31 -11 -35 -10Q-32 -7 -36 -6Q-32 -2 -37 0
    C-43 3 -49 2 -49 7Q-47 10 -40 6Q-34 2 -30 5
    Q-30 9 -24 7Q-19 12 -15 8C-10 10 -3 4 1 0Z
    M-14 -27C-6 -28 -3 -20 2 -15Q-6 -23 -14 -27Z
    M-26 -14Q-18 -16 -10 -9Q-20 -12 -26 -14Z
    M-31 -8Q-28 -10 -22 -9Z M-9 -34Q-5 -40 2 -41Z"/>`;
  const butterfly = `<span class="perch" aria-hidden="true">
    <span class="paper-butterfly">
      <svg viewBox="0 0 112 112" aria-hidden="true">
        <g transform="translate(56 75)">
          <g class="far">${wing}</g>
          <g class="body">
            <path d="M-22 4Q-21 2 -7 -.4Q-1 -6 4 -2L6 0Q1 4 -6 2Q-20 6 -22 4"/>
            <circle cx="5.7" cy="-1.95" r="2.65"/>
            <path d="M6 -3Q10 -14 22 -18M6 -3Q13 -11 24 -10
              M2 1L6 3L7.6 8.7M0 1L-2 5L1 9M-3 1L-7 3L-7.6 9.2"
              stroke="currentColor" stroke-linecap="round" stroke-width="1.12" fill="none"/>
            <circle cx="22" cy="-18" r="1.07"/><circle cx="24" cy="-10" r="1.04"/>
          </g>
          <g class="near">${wing}</g>
        </g>
      </svg>
    </span>
  </span>`;

  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const moves = () => !reduce.matches && !!Element.prototype.animate && !!window.IntersectionObserver;
  const smooth = n => (n = Math.min(1,Math.max(0,n)), n*n*(3-2*n));
  const mix = (a,b,t) => a+(b-a)*t;
  // Keep the same rotation and signed scale axes on both sides of an
  // edge-on wing. Browser decomposition of raw matrices can flip by 180°.
  function project(a,b,c,d) {
    const length=Math.hypot(a,b);
    const angle=Math.atan2(b,a), shear=Math.atan((a*c+b*d)/(length*length));
    return 'rotate('+angle.toFixed(4)+'rad) scale('+length.toFixed(4)+','+
      ((a*d-b*c)/length).toFixed(4)+') skewX('+shear.toFixed(4)+'rad)';
  }

  // Orthographic projection of two wing planes, hinged along the body.
  // The tilt subsides before the wings fold and the feet touch the twig.
  function pose(lift,fold) {
    const yaw=.53+.72*lift, height=.12+1.08*lift;
    const ax=Math.cos(yaw), ay=Math.sin(yaw)*Math.sin(height);
    function plane(side) {
      const f=fold+side*.06;
      return project(ax,ay,side*Math.sin(yaw)*Math.sin(f),
        Math.cos(height)*Math.cos(f)-side*ax*Math.sin(height)*Math.sin(f));
    }
    return [plane(-1),project(ax,ay,0,1),plane(1)];
  }

  // Piecewise cubic Béziers with a short hover before the final descent.
  // Horizontal coordinates follow the gap to the perch, verticals are
  // fractions of the clear paper. The last tangent is vertical.
  const gallery = [
    [0,   0,.12, .080,-.25, .185,-.21, .31,-.035],
    [.26, .31,-.035,.42,.135, .49,.22, .615,.024],
    [.52, .615,.024, .730,-.16,.8,-.22, .88,-.115],
    [.74, .88,-.115, .97,-.006,.918,-.185,.964,-.171],
    [.885,.964,-.171,1.00,-.163,1,-.046,1,0]
  ];
  const curtain = [
    [0,0,-.105, .13,-.39, .22,-.30, .37,-.21],
    [.30,.37,-.21, .53,-.12,.61,-.025,.727,-.148],
    [.56,.727,-.148,.84,-.255,.95,-.267,.974,-.127],
    [.80,.974,-.127, 1,-.067,1,-.022,1,0]
  ];
  function curve(path,p) {
    let i=path.length-1;
    while (i && path[i][0]>p) --i;
    const k=path[i], t=(p-k[0])/((path[i+1]?.[0]||1)-k[0]),s=1-t;
    const at=j=>s*s*s*k[j]+3*s*s*t*k[j+2]+3*s*t*t*k[j+4]+t*t*t*k[j+6];
    return [at(1),at(2)];
  }

  function mount(stage, anchor, foot) {
    const flyer=stage.querySelector('.paper-butterfly');
    const rig=['.far','.body','.near'].map(selector=>flyer.querySelector(selector));
    const branch=stage.querySelector('.branch');
    const hit=foot ? anchor : stage.querySelector('.sprig');
    const rest=pose(0,.255);
    let active=[],landings=0,inside=false;
    rig.forEach((node,i)=>node.style.transform=rest[i]);
    function reset(state) {
      for(const a of active) {a.onfinish=null;a.cancel();}
      active=[];
      stage.dataset.flight=state;
    }
    function animate(node,frames,duration,options={}) {
      const a=node.animate(frames,{duration,...options});
      active.push(a);
      return a;
    }
    function wings(frames,duration) {
      rig.forEach((node,i)=>animate(node,frames.map(m=>({transform:m[i]})),duration));
    }
    function flutter() {
      if (!moves() || stage.dataset.flight!=='landed') return;
      reset('stir');
      const frames=Array.from({length:33},(_,j)=>{
        const t=j/32;
        const pulse=Math.pow(Math.sin(Math.PI*t),2)*(.73+.27*Math.sin(3*Math.PI*t-.2));
        return pose(.45*pulse,.255+1.18*pulse);
      });
      wings(frames,820);
      active[0].onfinish=()=>reset('landed');
    }
    function enter() {
      if (!moves()) {reset('landed');return;}
      reset('flying');
      // Alternate the mobile approach after the entire scene has left view.
      const reflect=!foot && innerWidth<=700 && landings%2===1;
      stage.classList.toggle('reflected',reflect);
      const r=stage.getBoundingClientRect(), at=flyer.getBoundingClientRect();
      const distance=reflect ? r.right-at.left : at.left-r.left;
      const run=foot ? Math.min(distance*.89,440) : Math.min(distance-26,distance*(landings%2 ? .86 : .965));
      const path=foot?curtain:gallery;
      const duration=foot?2460:Math.round(3280+Math.min(925,run*.8));
      const n=Math.round(duration*.04), poses=[], keys=[];
      const beats=foot?7:10;
      for(let j=0;j<=n;j++) {
        const t=j/n, p=Math.min(1,t/.895);
        const [u,v]=curve(path,p);
        const lift=1-smooth((p-.75)/.25);
        const cycle=beats*(p+.026*Math.sin(p*8.4))+.082*Math.sin(p*21);
        const stroke=.5-.5*Math.cos(cycle*2*Math.PI);
        const last=Math.sin(Math.PI*smooth((t-.845)/.155));
        const fold=.255+lift*(.09+1.19*stroke)+.52*last;
        const pitch=lift*(14*Math.sin(p*13.3-1.6)-97+5*stroke)-2.5*last;
        const x=run*(u-1);
        const y=r.height*v-lift*stroke*(foot?2.6:3.4)-(foot?3:9)*lift;
        const scale=mix(.55,1,smooth(p*1.52))+.04*lift*Math.sin(10*p);
        keys.push({opacity:smooth(p/.13),
          transform:'translate3d('+x.toFixed(2)+'px,'+y.toFixed(2)+'px,0) rotate('+pitch.toFixed(2)+'deg) scale('+scale.toFixed(3)+')'});
        poses.push(pose(lift,fold));
      }
      const motion=animate(flyer,keys,duration);
      wings(poses,duration);
      if (branch) {
        animate(branch,[
          {opacity:0, transform:'translateX(11%) rotate(-3deg)'},
          {opacity:1, transform:'none'}
        ],Math.min(1550,duration*.48),{easing:'cubic-bezier(.2,.64,.23,1)'});
        // The branch and its passenger flex together by about two pixels.
        animate(hit,[
          {transform:'translateY(-43.75%) rotate(0deg)'},
          {transform:'translateY(-43.75%) rotate(-.64deg)',offset:.28},
          {transform:'translateY(-43.75%) rotate(.08deg)',offset:.73},
          {transform:'translateY(-43.75%) rotate(0deg)'}
        ],520,{delay:duration*.89,easing:'ease-out'});
      }
      motion.onfinish=()=>{landings++;reset('landed');};
    }
    const observer=window.IntersectionObserver && new IntersectionObserver(([entry])=>{
      if (!entry.isIntersecting) {
        inside=false;
        reset(moves()?'waiting':'landed');
      } else if (entry.intersectionRatio>=.58 && !inside) {
        inside=true;enter();
      }
    },{threshold:[0,.58]});
    const onPreference=()=>reset(moves()&&!inside?'waiting':'landed');
    hit.addEventListener('pointerenter',flutter,{passive:true});
    hit.addEventListener('pointerdown',flutter,{passive:true});
    if (foot) hit.addEventListener('focus',flutter);
    reduce.addEventListener('change',onPreference);
    onPreference();
    observer?.observe(stage);
    return ()=>{
      observer?.disconnect();
      reduce.removeEventListener('change',onPreference);
      reset('landed');
    };
  }

  const footer=document.querySelector('.contact-foot'),replay=footer?.querySelector('.contact-replay');
  if (!replay) return;
  replay.insertAdjacentHTML('afterbegin',butterfly);
  mount(footer,replay,true);
  let release;
  window.LEN_PAPER = row => {
    release?.();release=null;
    if (!row) return;
    const stage=document.createElement('aside');
    stage.className='paper-flight';
    stage.setAttribute('aria-hidden','true');
    stage.innerHTML='<div class="sprig">'+sprig+butterfly+'</div>';
    row.classList.add('before-branch');
    row.after(stage);
    release=mount(stage,stage,false);
  };
})();
