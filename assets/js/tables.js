/* sortable spec tables */
(function(){
  document.querySelectorAll('table[data-sortable]').forEach(function(t){
    var head = t.querySelectorAll('th');
    head.forEach(function(th, idx){
      th.style.cursor='pointer';
      th.addEventListener('click', function(){
        var body = t.tBodies[0];
        var rows = Array.prototype.slice.call(body.rows);
        var asc = th.getAttribute('data-dir') !== 'asc';
        head.forEach(function(o){ o.removeAttribute('data-dir'); });
        th.setAttribute('data-dir', asc ? 'asc' : 'desc');
        function val(r){
          var c = r.cells[idx]; if(!c) return '';
          var txt = c.textContent.trim().replace(/,/g,'');
          var n = parseFloat(txt);
          return isNaN(n) ? txt.toLowerCase() : n;
        }
        rows.sort(function(a,b){
          var x = val(a), y = val(b);
          if (typeof x === 'number' && typeof y === 'number') return asc ? x-y : y-x;
          return asc ? String(x).localeCompare(String(y)) : String(y).localeCompare(String(x));
        });
        rows.forEach(function(r){ body.appendChild(r); });
      });
    });
  });
})();
