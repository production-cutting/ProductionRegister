/* Production receipt: opens a paper view of one order and prints it.
   Every per-size figure is the number the person typed into the laying rows -
   nothing is recomputed, padded or rounded here. */
(function () {
  'use strict';

  var API = 'https://production-register-api.mahmoudelsayed517.workers.dev';
  var TOKEN_KEY = 'pr-token';
  var NAME = 'Production Register';

  /* column order for the size table, letter sizes first then the ratio sizes */
  var ORDER = ['XXS 1-2', 'XS 2-3', 'S 3-4', 'M 4-5', 'L 5-6', 'XL 6-7', '2XL 7-8',
    '3XL 8-9', '4XL 9-10', '5XL 10-11', '6XL 11-12',
    '1/2', '2/3', '3/4', '4/5', '5/6', '6/7', '7/8', '8/9', '9/10',
    '10/11', '11/12', '12/13', '13/14', '14/15'];

  function token() {
    try { return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY) || null; }
    catch (e) { return null; }
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function num(n) { return n ? Number(n).toLocaleString('en-US') : ''; }

  function get(path) {
    var tk = token();
    if (!tk) return Promise.reject(new Error('no session'));
    return fetch(API + path, { headers: { authorization: 'Bearer ' + tk }, cache: 'no-store' })
      .then(function (r) { return r.text().then(function (txt) {
        var d = null; try { d = txt ? JSON.parse(txt) : null; } catch (e) {}
        if (!r.ok) { var e = new Error((d && d.error) || ('http_' + r.status)); e.status = r.status; throw e; }
        return d;
      }); });
  }

  function findEntry(id) {
    return get('/api/entries?scope=mine').then(function (d) {
      var hit = (d.entries || []).filter(function (r) { return r.id === id; })[0];
      if (hit) return hit;
      return get('/api/entries?scope=all').then(function (d2) {
        return (d2.entries || []).filter(function (r) { return r.id === id; })[0] || null;
      });
    });
  }

  function columnsFor(layings) {
    var used = {};
    layings.forEach(function (l) {
      (l.sizes || []).forEach(function (s) { if (s && s.size) used[s.size] = true; });
    });
    var cols = ORDER.filter(function (s) { return used[s]; });
    Object.keys(used).forEach(function (s) { if (cols.indexOf(s) < 0) cols.push(s); });
    return cols;
  }

  function qr(text) {
    try {
      var q = window.qrcode(0, 'M');
      q.addData(text);
      q.make();
      return q.createSvgTag({ cellSize: 2, margin: 0, scalable: true });
    } catch (e) { return ''; }
  }

  function fmtDate(v) {
    if (!v) return '';
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(v));
    if (!m) return String(v);
    var d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    var mo = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return mo[d.getMonth()] + ' ' + d.getDate() + ' ' + d.getFullYear();
  }

  function receiptHTML(r) {
    var f = r.fields || {};
    var layings = (f.layings && f.layings.length) ? f.layings
      : [{ no: 1, sizes: (f.sizes || []), qty: Number(r.qty) || 0 }];
    var cols = columnsFor(layings);

    function cell(l, size) {
      var hit = (l.sizes || []).filter(function (s) { return s.size === size; })[0];
      return hit ? num(hit.qty) : '';
    }

    var head = '<tr><th>Size</th>' +
      cols.map(function (c) { return '<th>' + esc(c) + '</th>'; }).join('') +
      '<th>Total</th></tr>';

    var perSize = {};
    layings.forEach(function (l) {
      (l.sizes || []).forEach(function (s) { perSize[s.size] = (perSize[s.size] || 0) + (Number(s.qty) || 0); });
    });
    var grand = layings.reduce(function (n, l) { return n + (Number(l.qty) || 0); }, 0);

    var rows =
      '<tr><td>Order Qty +5%</td>' +
        cols.map(function () { return '<td></td>'; }).join('') +
        '<td>' + num(f.orderQty) + '</td></tr>' +
      '<tr><td>Cutting Qty</td>' +
        cols.map(function () { return '<td></td>'; }).join('') +
        '<td>' + num(f.cutQty) + '</td></tr>' +
      layings.map(function (l, i) {
        return '<tr><td>LayIngNo ' + esc(l.no == null ? (i + 1) : l.no) + '</td>' +
          cols.map(function (c) { return '<td>' + cell(l, c) + '</td>'; }).join('') +
          '<td>' + num(l.qty || 0) + '</td></tr>';
      }).join('') +
      '<tr class="sum"><td>Total</td>' +
        cols.map(function (c) { return '<td>' + num(perSize[c]) + '</td>'; }).join('') +
        '<td>' + num(grand) + '</td></tr>';

    return '' +
      '<div class="pr-top">' +
        '<div class="pr-brand"><i>M</i><span>' + esc(NAME) + '</span><em>سجل الإنتاج</em></div>' +
        '<div class="pr-ems"><b>EMS</b></div>' +
        '<div class="pr-date">' +
          '<div><em>Printing Date</em><strong>' + esc(fmtDate(new Date().toISOString().slice(0, 10))) + '</strong>' +
            '<em style="margin-top:4px">Sorting In</em><strong>' + esc(fmtDate(f.inDate || r.date)) + '</strong></div>' +
          '<div class="pr-qr">' + qr('PO:' + (f.po || '') + '|MODEL:' + (f.model || '') + '|COLOR:' + (f.colour || '')) + '</div>' +
        '</div>' +
      '</div>' +
      '<div class="pr-title">Production Receipt</div>' +
      '<div class="pr-strip">' +
        '<div><em>Open Production</em><b>' + esc(f.type || '') + '</b></div>' +
        '<div><em>Sorting Date</em><b>' + esc(fmtDate(f.outDate || f.inDate || r.date)) + '</b></div>' +
        '<div><em>Sent To</em><b>Sewing</b></div>' +
      '</div>' +
      '<div class="pr-band">' +
        '<div><em>Customer</em><b>' + esc(f.customer || '') + '</b></div>' +
        '<div><em>Model</em><b>' + esc(f.model || '') + '</b></div>' +
        '<div><em>Color</em><b>' + esc(f.colour || '') + '</b></div>' +
        '<div><em>PO NO</em><b>' + esc(f.po || '') + '</b></div>' +
      '</div>' +
      '<div class="pr-cap">Size Breakdown</div>' +
      '<table class="pr-tb"><thead>' + head + '</thead><tbody>' + rows + '</tbody></table>' +
      '<div class="pr-foot">' +
        '<span>Layings: ' + layings.length + '</span>' +
        '<span>BATCH ' + esc(f.batch || '-') + ' &nbsp; Ribana ' + esc(f.ribana || '-') + ' &nbsp; Suprem ' + esc(f.suprem || '-') + '</span>' +
        '<span>' + esc(r.user_name || '') + '</span>' +
      '</div>';
  }

  function close() {
    var sheet = document.getElementById('receiptSheet');
    if (sheet) sheet.classList.remove('on');
    document.body.style.overflow = '';
  }

  function open(id) {
    var sheet = document.getElementById('receiptSheet');
    if (!sheet) return;
    sheet.innerHTML = '<div class="rs-bar"><b>Production receipt</b><span class="spacer"></span>' +
      '<button class="btn" id="rsClose" type="button">Close</button>' +
      '<button class="btn pri" id="rsPrint" type="button">Print</button></div>' +
      '<div class="paper" id="rsPaper" dir="ltr"><div style="padding:20px;color:#000">Loading…</div></div>';
    sheet.classList.add('on');
    document.body.style.overflow = 'hidden';
    document.getElementById('rsClose').addEventListener('click', close);
    document.getElementById('rsPrint').addEventListener('click', function () { window.print(); });

    findEntry(id).then(function (r) {
      var paper = document.getElementById('rsPaper');
      if (!paper) return;
      if (!r) { paper.innerHTML = '<div style="padding:20px">This order is not available.</div>'; return; }
      paper.innerHTML = receiptHTML(r);
    }).catch(function (err) {
      var paper = document.getElementById('rsPaper');
      if (paper) paper.innerHTML = '<div style="padding:20px">' + esc(err.message || 'Could not load the order.') + '</div>';
    });
  }

  document.addEventListener('click', function (ev) {
    var card = ev.target.closest && ev.target.closest('.ocard[data-id]');
    if (!card) return;
    if (ev.target.closest('button[data-del]')) return;
    open(card.getAttribute('data-id'));
  });

  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape') close();
  });
})();
