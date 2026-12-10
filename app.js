/* Production Register: the page.

   One document, two states: the gate (sign in / create an account) and the app
   behind it. The gate and the app share the dashboard's stylesheet, so the
   palette, cards, sidebar and motion are the same family.

   Everything the server can refuse is refused in words the gate can show, and
   the server's error codes are mapped to those sentences in one place.
*/
(function () {
  'use strict';

  var API = 'https://production-register-api.mahmoudelsayed517.workers.dev';
  var TOKEN_KEY = 'pr-token';

  var state = {
    token: null,
    user: null,
    mode: 'login',      /* login | register */
    view: 'mine',
    entries: null,
    busy: false
  };

  function $(id) { return document.getElementById(id); }
  function t(s) { return window.I18N ? window.I18N.t(s) : s; }
  function applyI18n(el) { if (window.I18N) window.I18N.apply(el || document.body); }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ------------------------------------------------------------- tokens */

  function readToken() {
    try { return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY) || null; }
    catch (e) { return null; }
  }

  function saveToken(token, remember) {
    state.token = token || null;
    try {
      if (!token) {
        localStorage.removeItem(TOKEN_KEY);
        sessionStorage.removeItem(TOKEN_KEY);
      } else if (remember === false) {
        sessionStorage.setItem(TOKEN_KEY, token);
        localStorage.removeItem(TOKEN_KEY);
      } else {
        localStorage.setItem(TOKEN_KEY, token);
        sessionStorage.removeItem(TOKEN_KEY);
      }
    } catch (e) {}
  }

  /* -------------------------------------------------------------- errors */

  var ERROR_WORDS = {
    code_shape: 'Codes are 3 to 7 digits.',
    code_taken: 'That code is already taken.',
    password_short: 'Password must be at least 6 characters.',
    name_required: 'Enter your name.',
    name_long: 'Something went wrong. Try again.',
    bad_login: 'Wrong code or password.',
    no_session: 'Your session ended. Sign in again.',
    bad_json: 'Something went wrong. Try again.',
    too_big: 'Something went wrong. Try again.'
  };

  function words(code, fallback) {
    var key = ERROR_WORDS[code];
    return t(key || fallback || 'Something went wrong. Try again.');
  }

  /* ----------------------------------------------------------- the server */

  function api(path, opts) {
    opts = opts || {};
    var headers = { 'content-type': 'application/json' };
    if (state.token) headers.authorization = 'Bearer ' + state.token;
    return fetch(API + path, {
      method: opts.method || 'GET',
      headers: headers,
      body: opts.body ? JSON.stringify(opts.body) : undefined,
      cache: 'no-store'
    }).then(function (res) {
      return res.text().then(function (text) {
        var data = null;
        try { data = text ? JSON.parse(text) : null; } catch (e) {}
        if (!res.ok) {
          var err = new Error(words(data && data.error, data && data.message));
          err.code = (data && data.error) || 'http_' + res.status;
          err.status = res.status;
          throw err;
        }
        return data;
      });
    }, function () {
      var err = new Error(t('Could not reach the server. Try again.'));
      err.code = 'offline';
      throw err;
    });
  }

  /* ---------------------------------------------------------------- gate */

  function gateError(msg) {
    var box = $('gateErr');
    if (!msg) { box.hidden = true; box.textContent = ''; return; }
    box.textContent = msg;
    box.hidden = false;
  }

  function setMode(mode) {
    state.mode = mode === 'register' ? 'register' : 'login';
    var reg = state.mode === 'register';
    $('gateTitle').textContent = reg ? 'Create an account' : 'Sign in';
    $('gateSub').textContent = reg
      ? 'Pick a code and a password. No email needed.'
      : 'Enter your code and password to open your entries.';
    $('gateBtn').textContent = reg ? 'Create an account' : 'Sign in';
    $('gateAlt').textContent = reg ? 'Already have an account? Sign in' : 'New here? Create an account';
    $('nameWrap').hidden = !reg;
    $('pass2Wrap').hidden = !reg;
    $('rememberWrap').hidden = reg;
    $('fPass').setAttribute('autocomplete', reg ? 'new-password' : 'current-password');
    gateError('');
    applyI18n($('gateForm'));
  }

  function codeValue() {
    var raw = $('fCode').value || '';
    /* fold Arabic-Indic digits and drop the spaces people paste in */
    raw = raw.replace(/[\u0660-\u0669]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); });
    raw = raw.replace(/[\u06f0-\u06f9]/g, function (d) { return String(d.charCodeAt(0) - 0x06f0); });
    return raw.replace(/[\s\u00a0\u200b\u200e\u200f]/g, '');
  }

  function gateSubmit(ev) {
    if (ev) ev.preventDefault();
    if (state.busy) return;
    var reg = state.mode === 'register';
    var code = codeValue();
    var pass = $('fPass').value || '';
    var name = ($('fName').value || '').trim();
    var pass2 = $('fPass2').value || '';

    if (!/^\d{3,7}$/.test(code)) return gateError(t('Codes are 3 to 7 digits.'));
    if (reg && !name) return gateError(t('Enter your name.'));
    if (!pass) return gateError(t('Enter your password.'));
    if (reg && pass.length < 6) return gateError(t('Password must be at least 6 characters.'));
    if (reg && pass !== pass2) return gateError(t('Passwords do not match.'));

    var remember = !$('fRemember').checked ? false : true;
    gateError('');
    setBusy(true);

    var call = reg
      ? api('/api/auth/register', { method: 'POST', body: { code: code, name: name, password: pass } })
      : api('/api/auth/login', { method: 'POST', body: { code: code, password: pass } });

    call.then(function (data) {
      saveToken(data.token, remember);
      granted(data.user);
    }).catch(function (err) {
      setBusy(false);
      gateError(err.message || t('Something went wrong. Try again.'));
      if (err.code === 'code_taken') setMode('login');
    });
  }

  function setBusy(on) {
    state.busy = !!on;
    var btn = $('gateBtn');
    btn.disabled = !!on;
    btn.style.opacity = on ? '.7' : '';
  }

  function granted(user) {
    var who = $('hudGrantedWho');
    who.textContent = user ? user.name : '';
    who.setAttribute('data-i18n-skip', '');
    $('hudGranted').classList.add('on');
    setTimeout(function () { enterApp(user); }, 720);
  }

  /* ---------------------------------------------------------------- shell */

  function enterApp(user) {
    state.user = user;
    state.entries = null;
    $('hudGranted').classList.remove('on');
    $('fPass').value = '';
    $('fPass2').value = '';
    document.body.classList.add('authed');
    document.body.classList.remove('drawer');
    $('whoName').textContent = user.name || '';
    $('whoName').setAttribute('data-i18n-skip', '');
    $('whoRole').textContent = user.admin ? 'Admin' : 'Data entry';
    $('whoRole').setAttribute('data-i18n-skip', '');
    $('navAll').hidden = !user.admin;
    $('navPeople').hidden = !user.admin;
    $('adminGl').hidden = !user.admin;
    if (location.hash !== '#mine') location.hash = '#mine';
    setView('mine');
    applyI18n(document.body);
  }

  function leaveApp(message) {
    state.user = null;
    state.entries = null;
    saveToken(null);
    document.body.classList.remove('authed');
    document.body.classList.remove('drawer');
    setMode('login');
    if (message) gateError(message);
  }

  function signOut() {
    api('/api/auth/logout', { method: 'POST' }).catch(function () {}).then(function () {
      leaveApp('');
      toast(t('Sign out'));
    });
  }

  /* ---------------------------------------------------------------- views */

  function setView(view) {
    state.view = view;
    var links = document.querySelectorAll('#nav a[data-view]');
    for (var i = 0; i < links.length; i++) {
      links[i].classList.toggle('on', links[i].getAttribute('data-view') === view);
    }
    $('pageTitle').textContent = view === 'people' ? 'People' : view === 'all' ? 'All entries' : 'My entries';
    document.body.classList.remove('drawer');
    if (view === 'mine') renderMine();
    else if (view === 'all') renderAll();
    else if (view === 'people') renderPeople();
  }

  function emptyCard(title, sub) {
    return '' +
      '<div class="empty rise">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' +
          '<path d="M4 7.5 12 3l8 4.5v9L12 21l-8-4.5z"/><path d="M4 7.5 12 12l8-4.5M12 12v9"/>' +
        '</svg>' +
        '<b>' + esc(title) + '</b>' +
        '<span>' + esc(sub) + '</span>' +
      '</div>';
  }

  function renderMine() {
    var page = $('page');
    page.innerHTML =
      '<section class="card pad rise">' +
        '<div class="phead"><h2>My entries</h2><span class="sub" id="mineSub"></span></div>' +
        '<div id="mineBody"><div class="note" style="padding:18px 0">' + esc(t('Loading')) + '</div></div>' +
      '</section>';
    applyI18n(page);
    api('/api/entries').then(function (data) {
      state.entries = data.entries || [];
      var body = $('mineBody');
      if (!body) return;
      if (!state.entries.length) {
        body.innerHTML = emptyCard(t('Nothing here yet'), t('Your entries will appear here as you add them.'));
        return;
      }
      body.innerHTML = entriesTable(state.entries, false);
      applyI18n(body);
    }).catch(function (err) {
      var body = $('mineBody');
      if (body) body.innerHTML = '<div class="gate-err">' + esc(err.message) + '</div>';
      if (err.status === 401) leaveApp(err.message);
    });
  }

  function entriesTable(rows, showWho) {
    var head = '<tr>' +
      (showWho ? '<th>' + esc(t('Person')) + '</th>' : '') +
      '<th>' + esc(t('Date')) + '</th>' +
      '<th>' + esc(t('PO')) + '</th>' +
      '<th>' + esc(t('Model')) + '</th>' +
      '<th>' + esc(t('Colour')) + '</th>' +
      '<th>' + esc(t('Destination')) + '</th>' +
      '<th class="num">' + esc(t('Qty')) + '</th>' +
      '</tr>';
    var body = rows.map(function (r) {
      var f = r.fields || {};
      return '<tr>' +
        (showWho ? '<td class="who">' + esc(r.user_name || '') + '</td>' : '') +
        '<td>' + esc(formatDate(r.date)) + '</td>' +
        '<td>' + esc(f.po || '') + '</td>' +
        '<td>' + esc(f.model || '') + '</td>' +
        '<td>' + esc(f.colour || '') + '</td>' +
        '<td>' + esc(f.destination || '') + '</td>' +
        '<td class="num">' + esc(String(r.qty || 0)) + '</td>' +
        '</tr>';
    }).join('');
    return '<div class="tbwrap"><table class="tb"><thead>' + head + '</thead><tbody>' + body + '</tbody></table></div>';
  }

  function renderAll() {
    if (!state.user || !state.user.admin) return setView('mine');
    var page = $('page');
    page.innerHTML =
      '<section class="card pad rise">' +
        '<div class="phead"><h2>All entries</h2></div>' +
        '<div id="allBody"><div class="note" style="padding:18px 0">' + esc(t('Loading')) + '</div></div>' +
      '</section>';
    applyI18n(page);
    api('/api/entries?scope=all').then(function (data) {
      var body = $('allBody');
      var rows = data.entries || [];
      if (!body) return;
      body.innerHTML = rows.length
        ? entriesTable(rows, true)
        : emptyCard(t('Nothing here yet'), t('Your entries will appear here as you add them.'));
      applyI18n(body);
    }).catch(function (err) {
      var body = $('allBody');
      if (body) body.innerHTML = '<div class="gate-err">' + esc(err.message) + '</div>';
    });
  }

  function renderPeople() {
    if (!state.user || !state.user.admin) return setView('mine');
    var page = $('page');
    page.innerHTML =
      '<section class="card pad rise">' +
        '<div class="phead"><h2>People</h2></div>' +
        '<div id="peopleBody"><div class="note" style="padding:18px 0">' + esc(t('Loading')) + '</div></div>' +
      '</section>';
    applyI18n(page);
    api('/api/people').then(function (data) {
      var body = $('peopleBody');
      var rows = data.people || [];
      if (!body) return;
      var head = '<tr><th>' + esc(t('Code')) + '</th><th>' + esc(t('Name')) + '</th><th>' + esc(t('Role')) +
        '</th><th class="num">' + esc(t('Entries')) + '</th><th class="num">' + esc(t('Qty')) +
        '</th><th>' + esc(t('Last entry')) + '</th></tr>';
      var html = rows.map(function (p) {
        return '<tr>' +
          '<td class="who">' + esc(p.code) + '</td>' +
          '<td>' + esc(p.name) + '</td>' +
          '<td>' + esc(p.admin ? t('Admin') : t('Data entry')) + '</td>' +
          '<td class="num">' + esc(String(p.entries)) + '</td>' +
          '<td class="num">' + esc(String(p.qty)) + '</td>' +
          '<td class="muted">' + esc(p.last_entry ? formatDate(p.last_entry) : '—') + '</td>' +
          '</tr>';
      }).join('');
      body.innerHTML = '<div class="tbwrap"><table class="tb"><thead>' + head + '</thead><tbody>' + html + '</tbody></table></div>';
      applyI18n(body);
    }).catch(function (err) {
      var body = $('peopleBody');
      if (body) body.innerHTML = '<div class="gate-err">' + esc(err.message) + '</div>';
    });
  }

  /* ---------------------------------------------------------------- dates */

  function todayISO() {
    var d = new Date();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '-' + m + '-' + day;
  }

  function formatDate(iso) {
    if (!iso) return '';
    var parts = String(iso).slice(0, 10).split('-');
    if (parts.length !== 3) return String(iso);
    var d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
    try {
      return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    } catch (e) {
      return String(iso);
    }
  }

  /* -------------------------------------------------------------- language */

  function syncLangButtons() {
    var lang = window.I18N ? window.I18N.lang : 'en';
    var groups = document.querySelectorAll('.langseg');
    for (var i = 0; i < groups.length; i++) {
      var btns = groups[i].querySelectorAll('button[data-lang]');
      for (var j = 0; j < btns.length; j++) {
        btns[j].classList.toggle('on', btns[j].getAttribute('data-lang') === lang);
      }
    }
  }

  function wireLang() {
    var groups = document.querySelectorAll('.langseg');
    for (var i = 0; i < groups.length; i++) {
      groups[i].addEventListener('click', function (ev) {
        var b = ev.target.closest('button[data-lang]');
        if (!b) return;
        window.I18N.setLang(b.getAttribute('data-lang'));
      });
    }
    document.addEventListener('langchange', function () {
      syncLangButtons();
      if (state.user) setView(state.view);
      else { setMode(state.mode); syncToday(); }
    });
  }

  function syncToday() {
    var chip = $('todayChip');
    if (chip) chip.textContent = formatDate(todayISO());
  }

  /* ---------------------------------------------------------------- toast */

  var toastTimer = 0;
  function toast(msg, isErr) {
    var el = $('toast');
    if (!el || !msg) return;
    el.textContent = msg;
    el.classList.toggle('err', !!isErr);
    el.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove('on'); }, 2200);
  }

  /* ------------------------------------------------------------ starfield */

  function starfield() {
    var cv = $('gateSpace');
    if (!cv || !cv.getContext) return;
    var ctx = cv.getContext('2d');
    var reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    var W = 0, H = 0, stars = [], on = false, raf = 0, t0 = 0, last = 0;

    function size() {
      var r = cv.getBoundingClientRect();
      var dpr = Math.min(2, window.devicePixelRatio || 1);
      W = Math.max(1, Math.round(r.width)); H = Math.max(1, Math.round(r.height));
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = Math.min(520, Math.round(W * H / 3000));
      stars = [];
      for (var i = 0; i < n; i++) {
        var depth = 0.35 + Math.random() * 0.65;
        stars.push({
          x: Math.random(), y: Math.random(),
          r: (0.5 + Math.random() * 1.5) * (0.6 + depth * 0.8),
          a: 0.45 + Math.random() * 0.55,
          ph: Math.random() * 6.283,
          sp: 0.35 + Math.random() * 0.9,
          v: 2.2 * depth,
          warm: Math.random() < 0.16,
          big: Math.random() < 0.05
        });
      }
    }

    function draw(t) {
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      for (var j = 0; j < stars.length; j++) {
        var st = stars[j];
        var tw = st.a * (0.66 + 0.34 * Math.sin(t * st.sp + st.ph));
        var x2 = ((st.x * W + t * st.v) % (W + 40) + W + 40) % (W + 40) - 20;
        var y2 = st.y * H + Math.sin(t * 0.06 + st.ph) * 2;
        if (st.big) {
          var gl = ctx.createRadialGradient(x2, y2, 0, x2, y2, st.r * 7);
          gl.addColorStop(0, 'rgba(255,255,255,' + (tw * 0.85).toFixed(3) + ')');
          gl.addColorStop(0.4, 'rgba(180,240,255,' + (tw * 0.28).toFixed(3) + ')');
          gl.addColorStop(1, 'rgba(34,224,255,0)');
          ctx.fillStyle = gl;
          ctx.beginPath(); ctx.arc(x2, y2, st.r * 7, 0, 6.283); ctx.fill();
        }
        ctx.fillStyle = st.warm ? 'rgba(255,244,224,' + tw.toFixed(3) + ')' : 'rgba(255,255,255,' + tw.toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(x2, y2, st.r, 0, 6.283); ctx.fill();
      }
      ctx.globalCompositeOperation = 'source-over';
    }

    function frame(ts) {
      if (!t0) t0 = ts;
      if (ts - last >= 33) { last = ts; draw((ts - t0) / 1000); }
      if (on && !reduce.matches) raf = requestAnimationFrame(frame);
    }

    function start() {
      if (on) return;
      on = true; t0 = 0;
      size();
      if (reduce.matches) { draw(0.6); return; }
      raf = requestAnimationFrame(frame);
    }

    function stop() {
      on = false;
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    }

    window.__starfieldStop = stop;
    if (!document.body.classList.contains('authed')) start();
    var rt = 0;
    window.addEventListener('resize', function () {
      if (!on) return;
      clearTimeout(rt);
      rt = setTimeout(function () { size(); if (reduce.matches) draw(0.6); }, 140);
    });
  }

  /* ----------------------------------------------------------------- boot */

  function wire() {
    $('gateForm').addEventListener('submit', gateSubmit);
    $('gateAlt').addEventListener('click', function () {
      setMode(state.mode === 'register' ? 'login' : 'register');
      ($('fCode') || {}).focus && $('fCode').focus();
    });
    $('signOut').addEventListener('click', signOut);
    $('mtog').addEventListener('click', function () { document.body.classList.toggle('drawer'); });
    $('scrim').addEventListener('click', function () { document.body.classList.remove('drawer'); });
    $('nav').addEventListener('click', function (ev) {
      var a = ev.target.closest('a[data-view]');
      if (!a) return;
      ev.preventDefault();
      var view = a.getAttribute('data-view');
      if (location.hash !== '#' + view) location.hash = '#' + view;
      else setView(view);
    });
    window.addEventListener('hashchange', function () {
      var view = (location.hash || '#mine').slice(1);
      if (view !== state.view) setView(view);
    });
  }

  function boot() {
    wireLang();
    starfield();
    wire();
    syncToday();
    setMode('login');
    if (window.I18N) window.I18N.restore();
    syncLangButtons();

    state.token = readToken();
    if (!state.token) return;
    api('/api/me').then(function (data) {
      enterApp(data.user);
    }).catch(function (err) {
      if (err.status === 401) { saveToken(null); return; }
      /* the server is unreachable but the token may still be good: let them in
         and let the first request that fails put them back at the gate */
      if (err.code === 'offline') return;
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
