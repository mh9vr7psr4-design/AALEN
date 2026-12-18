// Used by both the offline lens and the website. Distances in metres.
(() => {
  const still = .2, duration = 7.2;
  const smooth = x => (x = Math.min(1,Math.max(0,x)), x*x*(3-2*x));
  function sample(seconds,portrait) {
    const q = Math.min(1,Math.max(0,(seconds-still)/duration));
    const fov = portrait ? 61 : 47;
    const aspect = portrait ? 9/16 : 16/9;
    const size = 4.56;
    const stop = size*.5/Math.tan(fov*Math.PI/360);
    const progress = smooth((q-.102)/.871);
    const depth = stop+(30.3-stop)*(1-progress);
    return {
      q,aspect,fov,size,fraction:stop/depth,z:depth-28,
      settle:smooth((q-.422)/.186), depart:smooth((q-.558)/.237),
      exposure:smooth((q-.61)/.127), ink:smooth((q-.77)/.192),
      light:.59+.41*smooth((q-.644)/.307)
    };
  }
  sample.still = still;
  sample.duration = still + duration;
  window.LEN_CAMERA = sample;
})();
