(function organizeCollections() {
  'use strict';
  if (window.LEN_HOLD?.(organizeCollections)) return;
  // Preserve the V83 image records and permalinks while separating the two
  // sittings. Restoring a legacy backup should give the same result as a new visit.
  function organize(data) {
    const old = data.works.find(w => w.id === 'work-12');
    if (!old || old.title !== '末世新生' || data.splitSeries) return data;
    const forest = old.photos.filter(p => /\/work-12-(?:08|09|1[0-3])\.jpg$/.test(p.src));
    if (!forest.length || forest.length === old.photos.length) return data;
    const id = 'work-' + (1 + Math.max(17,...data.works.map(w => Number(w.id.slice(5)))));
    const second = {...old,id,photos:forest,customCover:false};
    data.splitSeries = id;
    old.title = '网络病毒';
    old.category = 'NETWORK VIRUS';
    old.note = '';
    old.photos = old.photos.filter(p => !forest.includes(p));
    data.works.splice(data.works.indexOf(old)+1,0,second);
    return data;
  }
  const payload = document.getElementById('len-owner-data').textContent.trim();
  window.LEN_ORGANIZE = organize;
  window.LEN_DATA = organize(payload ? JSON.parse(payload) : window.LEN_DATA);
})();
