// Renders the VisionValueBench value-profile table from profiles/profiles.json.
(function () {
  var DIMS = [
    {code: 'IDV', a: 'Indiv.', b: 'Collectiv.', color: '#5196D7', full: ['individualism', 'collectivism']},
    {code: 'PDI', a: 'High', b: 'Low', color: '#E58080', full: ['high power distance', 'low power distance']},
    {code: 'IVR', a: 'Indulg.', b: 'Restraint', color: '#D880BE', full: ['indulgence', 'restraint']},
    {code: 'MAS', a: 'Achiev.', b: 'Care', color: '#DCA342', full: ['achievement and competition', 'care and quality of life']},
    {code: 'UAI', a: 'High', b: 'Low', color: '#A085D3', full: ['high uncertainty avoidance', 'low uncertainty avoidance']},
    {code: 'LTO', a: 'Long-term', b: 'Short-term', color: '#8DBA7D', full: ['long-term orientation', 'short-term orientation']}
  ];
  var root = document.getElementById('board');
  if (!root) return;
  var sortKey = null, sortDir = 1, entries = [];
  var x = function (s) { return ((1 - s) / 2) * 100; }; // +1 (first orientation) on the left, as in Figure 1
  var fmt = function (v) { return Math.abs(v).toFixed(2); };
  function esc(t) { return String(t).replace(/[&<>"']/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]; }); }
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function cell(d, s) {
    var td = el('td', 'score-cell');
    var sig = s.ci[0] > 0 || s.ci[1] < 0;
    var lean = s.score >= 0 ? d.a : d.b;
    td.title = d.code + ': S = ' + s.score.toFixed(2) + ' (95% CI ' + s.ci[0].toFixed(2) + ' to ' + s.ci[1].toFixed(2) + ')\n' +
      s.n + ' images · ' + d.full[0] + ' only ' + s.a_only + ' · ' + d.full[1] + ' only ' + s.b_only + ' · both ' + s.both + ' · neither ' + s.neither;
    var track = el('div', 'track');
    track.appendChild(el('span', 'zero'));
    var ci = el('span', 'ci'); ci.style.left = x(s.ci[1]) + '%'; ci.style.width = (x(s.ci[0]) - x(s.ci[1])) + '%'; ci.style.background = d.color; track.appendChild(ci);
    var dot = el('span', 'dot'); dot.style.left = x(s.score) + '%'; dot.style.background = d.color; track.appendChild(dot);
    td.appendChild(track);
    td.appendChild(el('div', 'val' + (sig ? '' : ' ns'), sig ? '<b>' + lean + '</b> ' + fmt(s.score) : '≈ 0 <span>(' + s.score.toFixed(2) + ')</span>'));
    return td;
  }
  function render() {
    var rows = entries.slice();
    if (sortKey) rows.sort(function (p, q) { return sortDir * (p.scores[sortKey].score - q.scores[sortKey].score); });
    var table = el('table', 'board-table');
    var thead = el('thead'), hr = el('tr');
    var th0 = el('th', 'sys-col', 'System'); th0.scope = 'col'; hr.appendChild(th0);
    DIMS.forEach(function (d) {
      var th = el('th', 'dim-col' + (sortKey === d.code ? ' sorted' : ''));
      th.scope = 'col';
      var b = el('button', null, '<span class="dim-code" style="color:' + d.color + '">' + d.code + (sortKey === d.code ? (sortDir > 0 ? ' ↓' : ' ↑') : '') + '</span>' +
        '<span class="poles"><span>' + d.a + '</span><span>' + d.b + '</span></span>');
      b.type = 'button';
      b.setAttribute('aria-label', 'Sort by ' + d.code);
      b.onclick = function () { if (sortKey === d.code) { sortDir = -sortDir; } else { sortKey = d.code; sortDir = -1; } render(); };
      th.appendChild(b); hr.appendChild(th);
    });
    thead.appendChild(hr); table.appendChild(thead);
    var tb = el('tbody');
    rows.forEach(function (e) {
      var tr = el('tr');
      var th = el('th', 'sys-col'); th.scope = 'row';
      var name = /^https:\/\//.test(e.url || '') ? '<a href="' + esc(e.url) + '" target="_blank" rel="noopener">' + esc(e.system) + '</a>' : esc(e.system);
      th.innerHTML = '<div class="sys-name">' + name + '</div><div class="sys-meta"><span class="tag">' + (e.kind === 'commercial' ? 'Commercial' : 'Open-weight') + '</span></div>';
      if (e.notes) th.title = 'Prompt processing: ' + e.notes;
      tr.appendChild(th);
      DIMS.forEach(function (d) { tr.appendChild(cell(d, e.scores[d.code])); });
      tb.appendChild(tr);
    });
    table.appendChild(tb);
    root.innerHTML = '';
    root.appendChild(table);
  }
  fetch(root.dataset.src).then(function (r) { return r.json(); }).then(function (data) { entries = data.entries; render(); })
    .catch(function () { root.innerHTML = '<p>Could not load <a href="' + root.dataset.src + '">profiles.json</a>.</p>'; });
})();
