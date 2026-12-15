(() => {
 const payload = document.getElementById('len-owner-data').textContent.trim();
 if(payload) window.LEN_DATA = JSON.parse(payload);
})();
