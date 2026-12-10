/* Production receipt: opens the paper view of one order and prints it.

   The sheet follows the printed production receipt the factory already uses:
   EMS band, brand and date with a QR, PRODUCTION RECEIPT bar, Own Production,
   Sorting Date / batch / Sent To, Customer / Model / Color / PO NO, SIZE BREAKDOWN, then
   three tables - Order Qty +5%, Cutting Qty, and one row per laying. Every
   figure is printed exactly as it was entered; nothing is recomputed. */
(function () {
  'use strict';

  var API = 'https://production-register-api.mahmoudelsayed517.workers.dev';
  var TOKEN_KEY = 'pr-token';
  var NAME = 'PRODUCTION REGISTER';

  /* sheet order of the size columns */
  var ORDER = ['XXS 1-2', 'XS 2-3', 'S 3-4', 'M 4-5', 'L 5-6', 'XL 6-7', '2XL 7-8',
    '3XL 8-9', '4XL 9-10', '5XL 10-11', '6XL 11-12',
    '1/2', '2/3', '3/4', '4/5', '5/6', '6/7', '7/8', '8/9', '9/10',
    '10/11', '11/12', '12/13', '13/14', '14/15'];

  /* the paper prints the size plainly, without the age line the form shows */
  function plain(size) { return String(size || '').replace(/\s+\d+\s*-\s*\d+$/, ''); }

  /* the sheet's own address, so a scanned QR lands on this site wherever it is
     served from */
  function publicLink(token) {
    if (!token) return '';
    try { return location.protocol + '//' + location.host + location.pathname.replace(/[^/]*$/, '') + 'order.html?t=' + token; }
    catch (e) { return ''; }
  }

  var FIRST_PAGE_LAYINGS = 12;
  var NEXT_PAGE_LAYINGS = 26;

  function token() {
    try { return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY) || null; }
    catch (e) { return null; }
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* plain figures, exactly as recorded: no separators, no rounding */
  function num(n) { var v = Number(n) || 0; return v ? String(v) : ''; }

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

  /* the card carries the id as a string, the API sends a number: compare as
     text so a real record is always found */
  function sameId(a, b) { return String(a) === String(b); }

  function findEntry(id) {
    return get('/api/entries?scope=mine').then(function (d) {
      var hit = (d.entries || []).filter(function (r) { return sameId(r.id, id); })[0];
      if (hit) return hit;
      return get('/api/entries?scope=all').then(function (d2) {
        return (d2.entries || []).filter(function (r) { return sameId(r.id, id); })[0] || null;
      });
    });
  }

  function dmy(v) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(v || ''));
    if (!m) return v || '';
    return m[3] + '/' + m[2] + '/' + m[1];
  }

  function qr(text) {
    try {
      var q = window.qrcode(0, 'M');
      q.addData(text);
      q.make();
      return q.createSvgTag({ cellSize: 2, margin: 0, scalable: true });
    } catch (e) { return ''; }
  }

  function sizeMap(list) {
    var map = {};
    (list || []).forEach(function (s) { if (s && s.size) map[plain(s.size)] = Number(s.qty) || 0; });
    return map;
  }

  function columnsFor(layings, orderSizes, cutSizes) {
    var used = {};
    function mark(list) { (list || []).forEach(function (s) { if (s && s.size) used[plain(s.size)] = true; }); }
    layings.forEach(function (l) { mark(l.sizes); });
    mark(orderSizes); mark(cutSizes);
    var canon = ORDER.map(plain);
    var cols = canon.filter(function (s) { return used[s]; });
    Object.keys(used).forEach(function (s) { if (cols.indexOf(s) < 0) cols.push(s); });
    return cols;
  }

  function headRow(cols) {
    return '<tr><th>Size</th>' + cols.map(function (c) { return '<th>' + esc(c) + '</th>'; }).join('') +
      '<th></th><th>Total</th></tr>';
  }

  /* column widths copied from the paper: label, one column per size, the
     unused spare column, then Total */
  function colgroup(cols) {
    var each = (100 - 18 - 8.1 - 9.6) / Math.max(1, cols.length);
    return '<colgroup><col style="width:18%">' +
      cols.map(function () { return '<col style="width:' + each.toFixed(2) + '%">'; }).join('') +
      '<col style="width:8.1%"><col style="width:9.6%"></colgroup>';
  }

  /* per-size figures exactly as recorded; when an older record carries only
     its total, that total still prints instead of an empty row */
  function figureRow(label, map, cols, fallbackTotal) {
    var total = 0;
    var any = false;
    var cells = cols.map(function (c) {
      var v = map[c] || 0;
      if (v) any = true;
      total += v;
      return '<td>' + num(v) + '</td>';
    }).join('');
    var shown = any ? total : (Number(fallbackTotal) || 0);
    return '<tr><td>' + esc(label) + '</td>' + cells + '<td></td><td>' + num(shown) + '</td></tr>';
  }

  function totalRow(map, cols) {
    var total = 0;
    var cells = cols.map(function (c) { total += map[c] || 0; return '<td></td>'; }).join('');
    return '<tr class="tot"><td>Total</td>' + cells + '<td></td><td>' + num(total) + '</td></tr>';
  }

  /* the rows are numbered 1, 2, 3 in the order they were recorded; the number
     held in the record stays behind the scenes */
  function layingRows(list, cols) {
    return list.map(function (l, i) {
      var map = sizeMap(l.sizes);
      var total = 0;
      var cells = cols.map(function (c) { total += map[c] || 0; return '<td>' + num(map[c]) + '</td>'; }).join('');
      return '<tr class="lay"><td>LayIngNo ' + (i + 1) + '</td>' + cells + '<td></td><td>' + num(total) + '</td></tr>';
    }).join('');
  }

  /* The EROĞLU mark: three red bars, the middle one shorter, then the wordmark.
     Drawn as vector so it stays sharp at print size and prints in colour.
     To use a real logo file instead, this one line is the only change:
     return '<img class="pr-brand" src="logo.svg" alt="EROĞLU">'; */
  function brandMark() {
    return '<svg class="pr-brand" viewBox="0 0 41.8 6.7" role="img" aria-label="EROĞLU">' +
      '<rect x="0" y="0" width="8.25" height="1.55"/>' +
      '<rect x="0" y="2.58" width="6.4" height="1.55"/>' +
      '<rect x="0" y="5.15" width="8.25" height="1.55"/>' +
      '<text x="12.1" y="5.67" textLength="29.6" lengthAdjust="spacing">EROĞLU</text>' +
      '</svg>';
  }

  /* records saved before the laying rows existed carry one flat size list with
     the laying number on each size; group it back into laying rows */
  function layingsFromFlat(flat) {
    var byNo = {};
    var order = [];
    (flat || []).forEach(function (s) {
      var no = String(s.laying == null ? '1' : s.laying);
      if (!byNo[no]) { byNo[no] = { no: no, sizes: [], qty: 0 }; order.push(no); }
      byNo[no].sizes.push({ size: s.size, qty: Number(s.qty) || 0 });
      byNo[no].qty += Number(s.qty) || 0;
    });
    return order.map(function (no) { return byNo[no]; });
  }

  function receiptPages(r) {
    var f = r.fields || {};
    var layings = (f.layings && f.layings.length) ? f.layings
      : ((f.sizes && f.sizes.length) ? layingsFromFlat(f.sizes) : [{ no: 1, sizes: [] }]);
    var orderSizes = f.orderSizes || [];
    var cutSizes = f.cutSizes || [];
    var cols = columnsFor(layings, orderSizes, cutSizes);

    /* the sheet's size header ends with an unused column before Total */
    var head = '<tr><th>Size</th>' + cols.map(function (c) { return '<th>' + esc(c) + '</th>'; }).join('') +
      '<th></th><th>Total</th></tr>';

    var body =
      '<div class="pr-ems"><b>EMS</b></div>' +
      '<div class="pr-head">' +
        '<div class="pr-logo">' + brandMark() + '</div>' +
        '<div class="pr-when">' +
          '<div class="pr-datebar">Date</div>' +
          '<div class="pr-datebody">' +
            '<span class="dv">' + esc(dmy(f.inDate || r.date)) + '</span>' +
            '<div class="pr-qr">' + qr(publicLink(r.public_token) || ('PO:' + (f.po || ''))) +
              '<u>1/1</u></div>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="pr-bar">Production Receipt</div>' +
      '<div class="pr-bar plain">Own Production</div>' +
      '<div class="pr-grid">' +
        '<div class="lb">Sorting Date</div><div class="lb bn">' + esc(f.batch || '') + '</div><div class="lb">Sent To</div>' +
        '<div class="vl">' + esc(f.outDate ? dmy(f.outDate) : '') + '</div><div class="vl"></div><div class="vl">Sewing</div>' +
      '</div>' +
      '<div class="pr-four">' +
        '<div class="lbl"><div>Customer</div><div>Model</div><div>Color</div><div>PO NO</div></div>' +
        '<div class="val"><div>' + esc(f.customer || '') + '</div><div>' + esc(f.model || '') + '</div>' +
          '<div>' + esc(f.colour || '') + '</div><div>' + esc(f.po || '') + '</div></div>' +
      '</div>' +
      '<div class="pr-szbar">Size Breakdown</div>' +
      '<table class="pr-tb">' + colgroup(cols) + '<thead>' + head + '</thead><tbody>' +
        figureRow('Order Qty +5%', sizeMap(orderSizes), cols, f.orderQty) +
      '</tbody></table>' +
      '<table class="pr-tb">' + colgroup(cols) + '<thead>' + head + '</thead><tbody>' +
        figureRow('Cutting Qty', sizeMap(cutSizes), cols, f.cutQty) +
      '</tbody></table>' +
      '<table class="pr-tb">' + colgroup(cols) + '<thead>' + head + '</thead><tbody>' +
        layingRows(layings, cols) + '</tbody></table>';

    return '<div class="paper">' + body + '</div>';
  }

  /* the sheet flows onto a second page when the layings need one; the size
     header repeats there on its own. The serial under the QR counts them. */
  function stampPages() {
    var paper = document.querySelector('#rsPages .paper');
    var serial = document.querySelector('#rsPages .pr-qr u');
    if (!paper || !serial) return;
    var pad = 2 * 34;                        /* the 9mm paper padding, in px */
    var pagePx = (279 / 25.4) * 96;          /* A4 minus the 9mm print margin */
    var content = Math.max(0, paper.scrollHeight - pad);
    var pages = Math.max(1, Math.ceil((content - 4) / pagePx));
    serial.textContent = '1/' + pages;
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
      '<div id="rsPages"><div class="paper"><div style="padding:20px">Loading…</div></div></div>';
    sheet.classList.add('on');
    document.body.style.overflow = 'hidden';
    document.getElementById('rsClose').addEventListener('click', close);
    document.getElementById('rsPrint').addEventListener('click', function () { window.print(); });

    findEntry(id).then(function (r) {
      var box = document.getElementById('rsPages');
      if (!box) return;
      if (!r) { box.innerHTML = '<div class="paper"><div style="padding:20px">This order is not available.</div></div>'; return; }
      box.innerHTML = receiptPages(r);
      stampPages();
    }).catch(function (err) {
      var box = document.getElementById('rsPages');
      if (box) box.innerHTML = '<div class="paper"><div style="padding:20px">' + esc(err.message || 'Could not load the order.') + '</div></div>';
    });
  }

  /* print the receipt straight away, without showing the paper view first: the
     sheet is built off screen and the print styles print that sheet alone */
  function printNow(id) {
    var sheet = document.getElementById('receiptSheet');
    if (!sheet) return;
    sheet.innerHTML = '<div id="rsPages"><div class="paper"><div style="padding:20px">Loading…</div></div></div>';
    findEntry(id).then(function (r) {
      var box = document.getElementById('rsPages');
      if (!box) return;
      if (!r) { box.innerHTML = '<div class="paper"><div style="padding:20px">This order is not available.</div></div>'; return; }
      box.innerHTML = receiptPages(r);
      stampPages();
      setTimeout(function () { window.print(); }, 160);
    }).catch(function (err) {
      var box = document.getElementById('rsPages');
      if (box) box.innerHTML = '<div class="paper"><div style="padding:20px">' + esc(err.message || 'Could not load the order.') + '</div></div>';
    });
  }

  document.addEventListener('click', function (ev) {
    var print = ev.target.closest && ev.target.closest('[data-print]');
    if (print) { printNow(print.getAttribute('data-print')); return; }
    var card = ev.target.closest && ev.target.closest('.ocard[data-id]');
    if (!card) return;
    if (ev.target.closest('button[data-del]')) return;
    open(card.getAttribute('data-id'));
  });

  document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') close(); });

  /* exposed for the print test harness */
  window.__receiptPages = receiptPages;
  window.__receiptPrint = printNow;
})();
