/* Production Register: the page.

   One document, two states: the gate (sign in / create an account) and the app
   behind it. The gate and the app share the dashboard's stylesheet, so the
   palette, cards, sidebar and motion are the same family.

   The entry form follows the Printing-Sorting Tracking sheet column for column:
   the header fields in the sheet's order, then a repeatable size-and-quantity
   block, with Quantity summed from the size lines the way the sheet does it.
*/
(function () {
  'use strict';

  var API = 'https://production-register-api.mahmoudelsayed517.workers.dev';
  var TOKEN_KEY = 'pr-token';

  /* The sheet's fourteen size columns, split the way the form shows them: the
     letter sizes carry an age under them, and the three ratio-only columns are
     the small sizes. A custom size covers anything the sheet has no column for. */
  /* the size on its own: the little range that used to sit under each adult
     chip is gone, and the kids' sizes are numbers already, so they stay */
  var SIZE_ADULTS = ['XXS', 'XS', 'S', 'M', 'L', 'XL', '2XL', '3XL', '4XL', '5XL', '6XL'];
  /* the two labels of a sheet column stay apart: the adult size on its own and
     the range on its own, and either of them picks the same column */
  var SIZE_KIDS = ['1-2', '2-3', '3-4', '4-5', '5-6', '6-7', '7-8', '8-9', '9-10',
    '10-11', '11-12', '12-13', '13-14', '14-15'];
  var SIZES = SIZE_ADULTS.concat(SIZE_KIDS);

  var state = {
    token: null,
    user: null,
    mode: 'login',
    view: 'mine',
    entries: null,
    photos: {},
    claimRequired: false,
    theme: 'dark',
    corners: 'soft',
    busy: false,
    orderId: null,
    modelNames: null,
    fuEdit: null,
    spreads: {},
    spEdit: null,
    scTab: 'spread',
    scList: null,
    scSpread: null,
    focusSearch: false
  };

  function $(id) { return document.getElementById(id); }
  function t(s) { return window.I18N ? window.I18N.t(s) : s; }
  function applyI18n(el) { if (window.I18N) window.I18N.apply(el || document.body); }

  /* ------------------------------------------------------------ appearance
     The cutting dashboard's whole appearance panel, carried over: theme, accent
     colour, design, colours of his own, corners, spacing, typeface, click sound
     and language. The pick lives on his account, so it follows him to his
     phone; the copy in localStorage is only there so the right palette paints
     before the app has asked the server anything. Every value and every style
     comes from the dashboard's own stylesheet, which this site already loads. */
  var AP_KEY = 'pr-appearance';
  var AP_DEF = { theme: 'dark', accent: '#ff5a1e', corners: 'soft', density: 'cozy', font: 'default',
    style: 'default', lang: 'en', bgc: '', panelc: '', chartc: '', numc: '', sound: 'on', click: 'tick' };
  var AP_THEMES = ['dark', 'light', 'grey'];
  var AP_CORNERS = ['soft', 'sharp', 'round'];
  var AP_DENSITY = ['cozy', 'compact'];
  var AP_FONTS = ['default', 'serif', 'mono'];
  var AP_STYLES = ['default', 'glass', '3d', 'flat', 'neon'];
  var AP_SOUNDS = ['on', 'off'];
  var AP_CLICKS = ['tick', 'wood', 'pop', 'switch', 'deep', 'glass'];
  var AP_LANGS = ['en', 'ar', 'tr'];
  var AP_SWATCHES = [
    ['#ff5a1e', 'Orange'], ['#f97316', 'Tangerine'], ['#fb923c', 'Peach'], ['#f59e0b', 'Gold'],
    ['#eab308', 'Amber'], ['#facc15', 'Lemon'], ['#a3e635', 'Lime'], ['#84cc16', 'Chartreuse'],
    ['#22c55e', 'Green'], ['#10b981', 'Emerald'], ['#34d399', 'Mint'], ['#14b8a6', 'Teal'],
    ['#06b6d4', 'Cyan'], ['#0ea5e9', 'Sky'], ['#3b82f6', 'Blue'], ['#2563eb', 'Royal'],
    ['#6366f1', 'Indigo'], ['#8b5cf6', 'Violet'], ['#a855f7', 'Purple'], ['#d946ef', 'Fuchsia'],
    ['#ec4899', 'Pink'], ['#f43f5e', 'Rose'], ['#ef4444', 'Red'], ['#dc2626', 'Crimson'],
    ['#b91c1c', 'Maroon'], ['#78716c', 'Stone'], ['#94a3b8', 'Slate'], ['#64748b', 'Steel'],
    ['#e2e8f0', 'Chalk'], ['#f5d0a9', 'Sand']
  ];
  var AP = Object.assign({}, AP_DEF);

  function apHexOK(v) { return /^#[0-9a-f]{6}$/i.test(String(v || '')); }
  function apMix(hex, amt) {
    var n = parseInt(hex.slice(1), 16), t = amt > 0 ? 255 : 0, k = Math.abs(amt);
    var c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(function (v) { return Math.round(v + (t - v) * k); });
    return '#' + ((1 << 24) + (c[0] << 16) + (c[1] << 8) + c[2]).toString(16).slice(1);
  }

  /* paint the pick: the same attributes and custom properties the dashboard sets */
  function apApply(save) {
    var d = document.documentElement;
    if (AP.theme === 'dark') d.removeAttribute('data-theme'); else d.setAttribute('data-theme', AP.theme);
    if (AP.accent !== AP_DEF.accent) {
      d.setAttribute('data-accent', AP.accent);
      d.style.setProperty('--ac', AP.accent);
      var n = parseInt(AP.accent.slice(1), 16), r = (n >> 16) & 255, g = (n >> 8) & 255, bl = n & 255;
      var lum = (0.299 * r + 0.587 * g + 0.114 * bl) / 255;
      d.style.setProperty('--ac-ink', lum > 0.62 ? '#140d06' : '#fff');
    } else {
      d.removeAttribute('data-accent');
      d.style.removeProperty('--ac');
      d.style.removeProperty('--ac-ink');
    }
    if (AP.corners === 'soft') d.removeAttribute('data-corners'); else d.setAttribute('data-corners', AP.corners);
    d.style.setProperty('--rk', AP.corners === 'sharp' ? '0' : AP.corners === 'round' ? '1.7' : '1');
    if (AP.density === 'cozy') d.removeAttribute('data-density'); else d.setAttribute('data-density', AP.density);
    if (AP.font === 'default') d.removeAttribute('data-font'); else d.setAttribute('data-font', AP.font);
    if (AP.style === 'default') d.removeAttribute('data-style'); else d.setAttribute('data-style', AP.style);
    /* a colour of his own for the page, the panels, the bars and the figures */
    if (AP.bgc) {
      d.style.setProperty('--bg', AP.bgc);
      d.style.setProperty('--bg-side', apMix(AP.bgc, 0.05));
      d.style.setProperty('--gutter', apMix(AP.bgc, 0.12));
    } else {
      ['--bg', '--bg-side', '--gutter'].forEach(function (k) { d.style.removeProperty(k); });
    }
    if (AP.panelc) {
      d.style.setProperty('--panel', AP.panelc);
      d.style.setProperty('--panel2', apMix(AP.panelc, 0.06));
      d.style.setProperty('--panel3', apMix(AP.panelc, 0.11));
    } else {
      ['--panel', '--panel2', '--panel3'].forEach(function (k) { d.style.removeProperty(k); });
    }
    if (AP.chartc) {
      d.style.setProperty('--bar', AP.chartc);
      d.style.setProperty('--barcap', apMix(AP.chartc, 0.22));
    } else {
      ['--bar', '--barcap'].forEach(function (k) { d.style.removeProperty(k); });
    }
    if (AP.numc) d.style.setProperty('--numc', AP.numc); else d.style.removeProperty('--numc');
    if (window.I18N && window.I18N.lang !== AP.lang) window.I18N.setLang(AP.lang);
    apMark();
    try { localStorage.setItem(AP_KEY, JSON.stringify(AP)); } catch (e) {}
    if (save) apSave();
  }

  var apSaveTimer = null, apSaveFailed = false;
  /* the account keeps it, so the same colours are waiting on the other device */
  function apSave() {
    if (!state.user) return;
    if (apSaveTimer) clearTimeout(apSaveTimer);
    apSaveTimer = setTimeout(function () {
      apSaveTimer = null;
      api('/api/me/theme', { method: 'POST', body: { theme: AP.theme, corners: AP.corners, prefs: AP } })
        .then(function () { apSaveFailed = false; })
        .catch(function () {
          /* the browser still remembers it; only the account copy is behind */
          if (!apSaveFailed) { apSaveFailed = true; toast(t('Saved on this browser.')); }
        });
    }, 400);
  }

  function apMark() {
    var d = document;
    function set(sel, v) {
      var bs = d.querySelectorAll(sel);
      for (var i = 0; i < bs.length; i++) {
        var on = bs[i].getAttribute('data-v') === v || bs[i].getAttribute('data-c') === v;
        bs[i].classList.toggle('on', on);
        bs[i].setAttribute('aria-pressed', on ? 'true' : 'false');
      }
    }
    var tb = d.querySelectorAll('.themebar button');
    for (var i = 0; i < tb.length; i++) {
      var on = tb[i].getAttribute('data-set') === AP.theme;
      tb[i].classList.toggle('on', on);
      tb[i].setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    set('#apTheme button', AP.theme);
    set('#apCorners button', AP.corners);
    set('#apDensity button', AP.density);
    set('#apFont button', AP.font);
    set('#apStyle button', AP.style);
    set('#apLang button', AP.lang);
    set('#apSound button', AP.sound);
    set('#apClickPick button', AP.click);
    set('#apSwatches button', AP.accent);
    var c = $('apColor'); if (c) c.value = AP.accent;
    var base = AP.theme === 'light' ? '#f7f4ee' : (AP.style === 'neon' ? '#03070c' : '#09090b');
    var panel = AP.theme === 'light' ? '#fffefb' : (AP.style === 'neon' ? '#061018' : '#101013');
    if ($('apBg')) $('apBg').value = AP.bgc || base;
    if ($('apPanel')) $('apPanel').value = AP.panelc || panel;
    if ($('apChart')) $('apChart').value = AP.chartc || (AP.style === 'neon' ? '#123846' : '#2b2b33');
    if ($('apNum')) $('apNum').value = AP.numc || AP.accent;
  }

  function apLoad() {
    var stored = null;
    try { stored = localStorage.getItem(AP_KEY); } catch (e) {}
    if (stored) {
      try {
        var o = JSON.parse(stored) || {};
        apMerge(o);
        return;
      } catch (e) {}
    }
    /* the older keys: a single theme id and a corner name */
    try {
      var t = localStorage.getItem('pr-theme') || 'dark';
      var c = localStorage.getItem('pr-corners') || 'soft';
      var map = { light: 'light', grey: 'grey', glass: 'glass', '3d': '3d', flat: 'flat', neon: 'neon' };
      if (map[t]) { if (t === 'light' || t === 'grey') AP.theme = t; else AP.style = map[t]; }
      if (c === 'square') AP.corners = 'sharp'; else if (c === 'round' || c === 'soft') AP.corners = c;
    } catch (e) {}
  }

  /* only values the panel can produce are taken from a stored object */
  function apMerge(o) {
    if (!o || typeof o !== 'object') return;
    if (AP_THEMES.indexOf(o.theme) >= 0) AP.theme = o.theme;
    if (apHexOK(o.accent)) AP.accent = String(o.accent).toLowerCase();
    if (AP_CORNERS.indexOf(o.corners) >= 0) AP.corners = o.corners;
    if (AP_DENSITY.indexOf(o.density) >= 0) AP.density = o.density;
    if (AP_FONTS.indexOf(o.font) >= 0) AP.font = o.font;
    if (AP_STYLES.indexOf(o.style) >= 0) AP.style = o.style;
    if (AP_SOUNDS.indexOf(o.sound) >= 0) AP.sound = o.sound;
    if (AP_CLICKS.indexOf(o.click) >= 0) AP.click = o.click;
    if (AP_LANGS.indexOf(o.lang) >= 0) AP.lang = o.lang;
    ['bgc', 'panelc', 'chartc', 'numc'].forEach(function (k) { if (apHexOK(o[k])) AP[k] = String(o[k]).toLowerCase(); });
  }

  /* who is signed in: the account's own copy wins over this browser's */
  function apFromUser(u) {
    if (u && u.prefs) apMerge(u.prefs);
    else if (u && u.theme) {
      var legacy = { light: ['theme', 'light'], grey: ['theme', 'grey'], glass: ['style', 'glass'],
        '3d': ['style', '3d'], flat: ['style', 'flat'], neon: ['style', 'neon'] }[u.theme];
      if (legacy) { if (legacy[0] === 'theme') AP.theme = legacy[1]; else { AP.theme = 'dark'; AP.style = legacy[1]; } }
      if (u.corners === 'square') AP.corners = 'sharp'; else if (u.corners === 'round') AP.corners = 'round';
    }
    apApply(false);
  }

  function apOpen(on) {
    var w = $('apWrap');
    if (!w) return;
    w.classList.toggle('on', !!on);
    document.body.classList.toggle('ap-open', !!on);
    if (on && $('apClose')) $('apClose').focus();
  }

  /* the panel's own controls: one handler per group, the same shape the
     dashboard uses (data-v on a button inside the group) */
  function apInit() {
    var box = $('apSwatches');
    if (box && !box.children.length) {
      box.innerHTML = AP_SWATCHES.map(function (s) {
        return '<button type="button" data-c="' + s[0] + '" style="background:' + s[0] + '" title="' + esc(s[1]) +
          '" aria-label="' + esc(s[1]) + '"></button>';
      }).join('');
    }
    var groups = { apTheme: 'theme', apCorners: 'corners', apDensity: 'density', apFont: 'font',
      apStyle: 'style', apLang: 'lang', apSound: 'sound', apClickPick: 'click' };
    Object.keys(groups).forEach(function (id) {
      var el = $(id);
      if (!el) return;
      el.addEventListener('click', function (ev) {
        var b = ev.target.closest('button[data-v]');
        if (!b) return;
        AP[groups[id]] = b.getAttribute('data-v');
        if (id === 'apClickPick') playClick(true);
        apApply(true);
      });
    });
    if (box) box.addEventListener('click', function (ev) {
      var b = ev.target.closest('button[data-c]');
      if (!b) return;
      AP.accent = b.getAttribute('data-c');
      apApply(true);
    });
    if ($('apColor')) $('apColor').addEventListener('input', function () {
      if (apHexOK(this.value)) { AP.accent = this.value.toLowerCase(); apApply(true); }
    });
    var own = { apBg: 'bgc', apPanel: 'panelc', apChart: 'chartc', apNum: 'numc' };
    Object.keys(own).forEach(function (id) {
      if (!$(id)) return;
      $(id).addEventListener('input', function () {
        if (!apHexOK(this.value)) return;
        AP[own[id]] = this.value.toLowerCase();
        apApply(true);
      });
    });
    if ($('apOpen')) $('apOpen').addEventListener('click', function () { apOpen(true); });
    if ($('apClose')) $('apClose').addEventListener('click', function () { apOpen(false); });
    if ($('apScrim')) $('apScrim').addEventListener('click', function () { apOpen(false); });
    if ($('apReset')) $('apReset').addEventListener('click', function () {
      AP = Object.assign({}, AP_DEF);
      apApply(true);
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && document.body.classList.contains('ap-open')) apOpen(false);
    });
    var tb = document.querySelectorAll('.themebar button');
    for (var i = 0; i < tb.length; i++) {
      tb[i].addEventListener('click', function () {
        AP.theme = this.getAttribute('data-set');
        apApply(true);
      });
    }
    /* the language he picks in the panel is the language the account keeps */
    document.addEventListener('langchange', function () {
      if (!window.I18N) return;
      if (AP.lang === window.I18N.lang) return;
      AP.lang = window.I18N.lang;
      try { localStorage.setItem(AP_KEY, JSON.stringify(AP)); } catch (e) {}
      apMark();
      apSave();
    });
    apMark();
  }

  /* ------------------------------------------------------- the click sound
     six short voices made in the browser, so there is no file to download.
     It only fires on a real press, and the panel can mute it. */
  var AC = null;
  function clickCtx() {
    try {
      var C = window.AudioContext || window.webkitAudioContext;
      if (!C) return null;
      if (!AC) AC = new C();
      if (AC.state === 'suspended') AC.resume();
      return AC;
    } catch (e) { return null; }
  }
  function clickTone(ac, t, type, f0, f1, peak, dur) {
    var o = ac.createOscillator(), g = ac.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(f1, t + dur * 0.8);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(peak, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(ac.destination);
    o.start(t); o.stop(t + dur + 0.02);
  }
  function clickNoise(ac, t, dur, peak, freq) {
    var len = Math.max(1, Math.floor(ac.sampleRate * dur));
    var buf = ac.createBuffer(1, len, ac.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    var src = ac.createBufferSource(); src.buffer = buf;
    var bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = freq; bp.Q.value = 1.6;
    var g = ac.createGain(); g.gain.value = peak;
    src.connect(bp); bp.connect(g); g.connect(ac.destination);
    src.start(t);
  }
  var CLICKS = {
    tick: function (ac, t) { clickTone(ac, t, 'triangle', 760, 430, 0.055, 0.085); },
    wood: function (ac, t) { clickNoise(ac, t, 0.035, 0.35, 1350); clickTone(ac, t, 'sine', 900, 620, 0.035, 0.05); },
    pop: function (ac, t) { clickTone(ac, t, 'sine', 420, 980, 0.075, 0.055); },
    switch: function (ac, t) { clickNoise(ac, t, 0.012, 0.3, 2600); clickNoise(ac, t + 0.05, 0.014, 0.22, 1700); },
    deep: function (ac, t) { clickTone(ac, t, 'sine', 210, 108, 0.1, 0.13); },
    glass: function (ac, t) { clickTone(ac, t, 'sine', 1900, 1550, 0.045, 0.1); clickTone(ac, t, 'sine', 2850, 2400, 0.018, 0.07); }
  };
  function playClick(preview) {
    if (AP.sound === 'off' && !preview) return;
    var ac = clickCtx();
    if (!ac) return;
    (CLICKS[AP.click] || CLICKS.tick)(ac, ac.currentTime + 0.001);
  }
  function wireClicks() {
    var CLICKABLE = 'button, a[href], summary, [role="button"], label.ap-custom, .nav a';
    document.addEventListener('pointerdown', function (ev) {
      var el = ev.target.closest && ev.target.closest(CLICKABLE);
      if (!el || el.disabled || el.getAttribute('aria-disabled') === 'true') return;
      if (ev.button && ev.button > 0) return;
      if (el.closest('#apClickPick')) return;   /* that one previews the sound it picked */
      playClick();
    }, { passive: true });
    document.addEventListener('click', function (ev) {
      /* keyboard activation reports detail 0; mouse presses are already covered */
      if (ev.detail !== 0) return;
      var el = ev.target.closest && ev.target.closest(CLICKABLE);
      if (el && !el.disabled) playClick();
    });
  }

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function stock() { return Array.isArray(window.STOCK) ? window.STOCK : []; }
  function unique(list) {
    var seen = {}, out = [];
    for (var i = 0; i < list.length; i++) {
      var v = list[i];
      if (v && !seen[v]) { seen[v] = 1; out.push(v); }
    }
    return out.sort(function (a, b) { return a.localeCompare(b); });
  }
  function models() { return unique(stock().map(function (s) { return s.model; })); }
  function coloursFor(model) {
    var rows = stock().filter(function (s) { return !model || s.model === model; });
    var list = rows.map(function (s) { return s.colour; });
    return unique(list.length ? list : stock().map(function (s) { return s.colour; }));
  }
  function types() {
    return unique(stock().map(function (s) { return s.type; })
      .concat(['T-shirt', 'Pants', 'Sweatshirt', 'Hoodie', 'SHORT']));
  }
  function typeFor(model) {
    var hit = stock().filter(function (s) { return s.model === model; })[0];
    return hit ? hit.type : '';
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
    bad_login: 'Wrong code or password.',
    no_session: 'Your session ended. Sign in again.',
    bad_date: 'Pick a date.',
    bad_qty: 'That quantity does not look right.',
    not_yours: 'That entry belongs to someone else.',
    not_image: 'That file is not a picture we can use.',
    photo_big: 'That picture is too big. Pick one under 8 MB.',
    bad_current: 'That is not your current password.',
    no_user: 'That account is gone.',
    not_admin: 'Only the admin can do that.',
    laying_taken: 'That laying number is already recorded for this model. Pick another.'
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
          err.layingNo = (data && data.laying_no) || '';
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
    if (!box) return;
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
    $('gateAlt').textContent = reg ? 'Already have an account? Sign in' : 'Create an account';
    $('nameWrap').hidden = !reg;
    $('pass2Wrap').hidden = !reg;
    var claim = $('claimWrap');
    if (claim) claim.hidden = !(reg && state.claimRequired);
    $('rememberWrap').hidden = reg;
    $('fPass').setAttribute('autocomplete', reg ? 'new-password' : 'current-password');
    gateError('');
    applyI18n($('gateForm'));
  }

  function codeValue() {
    var raw = $('fCode').value || '';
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

    var remember = $('fRemember').checked ? true : false;
    gateError('');
    setBusy(true);

    var adminCode = ($('fClaim') && !$('claimWrap').hidden) ? ($('fClaim').value || '').trim() : '';
    var call = reg
      ? api('/api/auth/register', { method: 'POST', body: { code: code, name: name, password: pass, adminCode: adminCode } })
      : api('/api/auth/login', { method: 'POST', body: { code: code, password: pass } });

    call.then(function (data) {
      if (data && data.pending) {
        setBusy(false);
        setMode('login');
        gateError(t('Your code is saved. The owner has to approve it before you can sign in.'));
        if ($('fCode')) $('fCode').value = '';
        if ($('fPass')) $('fPass').value = '';
        return;
      }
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
    if (!btn) return;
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
    apFromUser(user);
    state.entries = null;
    state.photos = {};
    $('hudGranted').classList.remove('on');
    $('fPass').value = '';
    $('fPass2').value = '';
    document.body.classList.add('authed');
    document.body.classList.remove('drawer');
    $('whoName').textContent = user.name || '';
    $('whoName').setAttribute('data-i18n-skip', '');
    $('whoRole').textContent = user.owner ? 'Owner' : user.admin ? 'Admin' : 'Data entry';
    $('whoRole').setAttribute('data-i18n-skip', '');
    setAdminNav(permsOf(user).admin);
    setPermNav();
    paintSideAvatar();
    /* someone whose password was reset by the admin lands on their profile with
       the notice in front of them */
    if (user.must_change) setView('profile');
    else setView((location.hash || '#home').slice(1));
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

  var TITLES = { home: 'Home', orders: 'Orders', models: 'Models', mine: 'My entries', entry: 'Add order', order: 'Order', spread: 'Spreading', all: 'All entries', people: 'People', profile: 'Profile' };

  /* ------------------------------------------------------------- avatars */

  /* A person's tile: their picture when they have set one, their initials in
     the same tile the site monogram uses when they have not. */
  function initialsOf(name) {
    var parts = String(name || '').trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return '?';
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
  }

  function avatarHTML(person, cls) {
    var who = person || {};
    var c = 'av' + (cls ? ' ' + cls : '');
    if (who.photo) return '<span class="' + c + '"><img alt="" src="' + esc(who.photo) + '"></span>';
    return '<span class="' + c + '" aria-hidden="true">' + esc(initialsOf(who.name)) + '</span>';
  }

  function personOf(userId, name) {
    if (state.user && Number(state.user.id) === Number(userId)) return state.user;
    var p = state.photos[String(userId)];
    if (p) return p;
    return name ? { name: name, photo: null } : null;
  }

  function avatarFor(userId, name, cls) {
    return avatarHTML(personOf(userId, name), cls);
  }

  /* The Admin section belongs to an admin only. The server refuses the data to
     everyone else; this keeps the links out of reach on the screen too, both by
     the hidden attribute and by display, so no stylesheet can bring them back. */
  /* The sign-in card's terminal, typed out a character at a time exactly as the
     cutting dashboard does it, and the one hint behind "Forgot your password?"
     (no account here has an email, so the admin resets passwords instead). */
  function gateTerm() {
    var el = $('gateTerm');
    if (!el || el.textContent) return;
    var full = ['$ production-register --signin', '  [SECURE] handshake ok', '  awaiting credentials'];
    var text = full.join('\n');
    var still = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (still) { el.textContent = text; return; }
    var i = 0;
    var step = function () {
      i += 2;
      el.textContent = text.slice(0, i);
      if (i < text.length) setTimeout(step, 12);
    };
    setTimeout(step, 260);
  }
  function wireGate() {
    var fg = $('gateForgot'), note = $('gateForgotNote');
    if (fg && note) fg.addEventListener('click', function () { note.hidden = !note.hidden; });
    setTimeout(gateTerm, 400);
  }

  /* What this account may do. The server refuses a switched-off action on its
     own; these helpers only keep the controls in step with the switches. */
  var PERM_KEYS = ['view', 'add', 'edit', 'delete', 'spreads', 'export', 'admin'];

  /* The Spreading screen is parked for now: the code, the server routes and the
     saved spreads all stay, only the way in is closed. Set this to false to put
     it back in the sidebar and in the routing. */
  var SPREAD_HIDDEN = true;
  var PERM_LABEL = {
    view: 'View orders', add: 'Add order', edit: 'Edit order', 'delete': 'Delete order',
    spreads: 'Work with spreads', export: 'Export to Excel', admin: 'See the admin section'
  };

  function permsOf(u) {
    var p = (u && u.perms) || {}, out = {};
    PERM_KEYS.forEach(function (k) {
      if (u && u.owner) out[k] = true;
      else out[k] = p[k] === undefined ? (k !== 'admin') : !!p[k];
    });
    return out;
  }
  function may(k) { return !!state.user && permsOf(state.user)[k]; }

  function setPermNav() {
    var p = permsOf(state.user);
    [['navEntry', p.add], ['navSpread', p.spreads && !SPREAD_HIDDEN]].forEach(function (pair) {
      var el = $(pair[0]);
      if (!el) return;
      el.hidden = !pair[1];
      el.style.display = pair[1] ? '' : 'none';
      if (pair[1]) el.removeAttribute('aria-hidden'); else el.setAttribute('aria-hidden', 'true');
    });
  }

  function setAdminNav(on) {
    ['navAll', 'navPeople', 'adminGl', 'uMenuUsers'].forEach(function (id) {
      var el = $(id);
      if (!el) return;
      el.hidden = !on;
      el.style.display = on ? '' : 'none';
      if (!on) el.setAttribute('aria-hidden', 'true');
      else el.removeAttribute('aria-hidden');
    });
  }

  function roleLabel(u) { return u.owner ? 'Owner' : u.admin ? 'Admin' : 'Data entry'; }

  /* the account block at the top right: his picture (or the monogram), his
     name and role, and the menu behind the chevron */
  function paintAccount() {
    var u = state.user;
    if (!u) return;
    [['whoAv', ''], ['uMenuAv', 's24']].forEach(function (pair) {
      var el = $(pair[0]);
      if (!el) return;
      el.innerHTML = u.photo ? '<img alt="" src="' + esc(u.photo) + '">' : '';
      if (!u.photo) el.textContent = initialsOf(u.name);
    });
    if ($('whoName')) { $('whoName').textContent = u.name || ''; $('whoName').setAttribute('data-i18n-skip', ''); }
    if ($('whoRole')) { $('whoRole').textContent = roleLabel(u); $('whoRole').setAttribute('data-i18n-skip', ''); }
    if ($('uMenuName')) { $('uMenuName').textContent = u.name || ''; $('uMenuName').setAttribute('data-i18n-skip', ''); }
    if ($('uMenuSub')) { $('uMenuSub').textContent = roleLabel(u); $('uMenuSub').setAttribute('data-i18n-skip', ''); }
  }

  /* the sidebar block is the signed-in person: their picture or initials, their
     own full name and their own role, never a fixed one */
  function paintSideAvatar() {
    paintAccount();
    var u = state.user;
    if (!u) return;
    var av = $('sideAv');
    if (av) {
      av.innerHTML = u.photo ? '<img alt="" src="' + esc(u.photo) + '">' : '';
      if (!u.photo) av.textContent = initialsOf(u.name);
    }
    if ($('sideName')) { $('sideName').textContent = u.name || ''; $('sideName').setAttribute('data-i18n-skip', ''); }
    if ($('sideRole')) { $('sideRole').textContent = roleLabel(u); $('sideRole').setAttribute('data-i18n-skip', ''); }
  }

  function setView(view) {
    /* #order-12 is one order's own screen: the cutting follow-up and the spreads */
    var om = /^order-(\d+)$/.exec(String(view || ''));
    state.orderId = om ? Number(om[1]) : null;
    if (om) view = 'order';
    if (!TITLES[view]) view = 'home';
    if (!viewAllowed(view)) {
      if (!(view === 'spread' && SPREAD_HIDDEN)) toast(t('You do not have permission for that'), true);
      view = may('view') ? 'home' : 'profile';
    }
    state.view = view;
    /* the list pages open with the cursor already in the search box */
    state.focusSearch = (view === 'orders');
    /* the Add order page is for recording: no second button to the page itself */
    var nb = $('newBtn');
    if (nb) { nb.hidden = (view === 'entry') || !may('add'); }
    var links = document.querySelectorAll('#nav a[data-view]');
    for (var i = 0; i < links.length; i++) {
      links[i].classList.toggle('on', links[i].getAttribute('data-view') === view);
    }
    $('pageTitle').textContent = t(TITLES[view]);
    document.body.classList.remove('drawer');
    if (view === 'home') renderHome();
    else if (view === 'orders') renderOrders();
    else if (view === 'models') renderModels();
    else if (view === 'entry') renderEntry();
    else if (view === 'order') renderOrder();
    else if (view === 'spread') renderSpreadScreen();
    else if (view === 'mine') renderMine();
    else if (view === 'all') renderAll();
    else if (view === 'people') renderPeople();
    else if (view === 'profile') renderProfile();
  }

  /* a view behind a switch that is off never opens, even from the address bar */
  function viewAllowed(view) {
    if (!state.user) return true;
    if (view === 'entry') return may('add');
    if (view === 'spread') return !SPREAD_HIDDEN && may('spreads');
    if (view === 'all' || view === 'people') return may('admin');
    if (view === 'orders' || view === 'order' || view === 'mine' || view === 'models') return may('view');
    return true;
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

  function sizesText(fields) {
    var list = (fields && fields.sizes) || [];
    if (!list.length) return '—';
    return list.map(function (s) { return s.size + ' ' + s.qty; }).join(' · ');
  }

  function entriesTable(rows, showWho) {
    var head = '<tr>' +
      (showWho ? '<th>' + esc(t('Person')) + '</th>' : '') +
      '<th>' + esc(t('Sorting In Date')) + '</th>' +
      '<th>' + esc(t('Model')) + '</th>' +
      '<th>' + esc(t('Colour')) + '</th>' +
      '<th>' + esc(t('PO Number')) + '</th>' +
      '<th>' + esc(t('Type')) + '</th>' +
      '<th>' + esc(t('Sizes')) + '</th>' +
      '<th class="num">' + esc(t('Quantity')) + '</th>' +
      '<th></th>' +
      '</tr>';
    var body = rows.map(function (r) {
      var f = r.fields || {};
      return '<tr>' +
        (showWho ? '<td class="cellname"><span class="whoin">' + avatarFor(r.user_id, r.user_name, 's20') +
          '<span>' + esc(r.user_name || '') + '</span></span></td>' : '') +
        '<td>' + esc(formatDate(f.inDate || r.date)) + '</td>' +
        '<td class="cellname">' + esc(f.model || '') + '</td>' +
        '<td>' + esc(f.colour || '') + '</td>' +
        '<td>' + esc(f.po || '') + '</td>' +
        '<td>' + esc(f.type || '') + '</td>' +
        '<td class="muted">' + esc(sizesText(f)) + '</td>' +
        '<td class="num">' + esc(String(r.qty || 0)) + '</td>' +
        '<td>' + (may('delete') ? '<button class="btn" data-del="' + esc(r.id) + '" title="' + esc(t('Delete')) + '">' + esc(t('Delete')) + '</button>' : '') + '</td>' +
        '</tr>';
    }).join('');
    return '<div class="tbwrap"><table class="tb"><thead>' + head + '</thead><tbody>' + body + '</tbody></table></div>';
  }

  function renderMine() {
    var page = $('page');
    page.innerHTML =
      '<section class="card pad rise">' +
        '<div class="phead"><h2>' + esc(t('My entries')) + '</h2><span class="sub" id="mineSub"></span></div>' +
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
      var total = state.entries.reduce(function (n, r) { return n + (Number(r.qty) || 0); }, 0);
      $('mineSub').textContent = state.entries.length + ' · ' + total.toLocaleString('en-US');
      body.innerHTML = entriesTable(state.entries, false);
      applyI18n(body);
    }).catch(function (err) {
      var body = $('mineBody');
      if (body) body.innerHTML = '<div class="gate-err">' + esc(err.message) + '</div>';
      if (err.status === 401) leaveApp(err.message);
    });
  }

  /* ------------------------------------------------------------ entry form */

  function fldSelect(id, label, options, placeholder, value, required) {
    var html = '<label class="fld"><span>' + esc(t(label)) + (required ? ' <i class="req">*</i>' : '') + '</span><select id="' + id + '">' +
      '<option value="">' + esc(t(placeholder)) + '</option>';
    options.forEach(function (o) {
      var v = typeof o === 'string' ? o : o.value;
      var text = typeof o === 'string' ? o : o.text;
      html += '<option value="' + esc(v) + '"' + (value && value === v ? ' selected' : '') + '>' + esc(text) + '</option>';
    });
    return html + '</select></label>';
  }

  function fldInput(id, label, type, value, extra) {
    return '<label class="fld"><span>' + esc(t(label)) + '</span>' +
      '<input id="' + id + '" type="' + type + '" value="' + esc(value || '') + '" ' + (extra || '') + '></label>';
  }

  function chip(size) {
    return '<button type="button" class="chipbtn" data-size="' + esc(size) + '">' +
      '<b>' + esc(size) + '</b></button>';
  }

  function typeIcon(kind) {
    var paths = {
      'Other': '<circle cx="12" cy="12" r="7.5"/><path d="M12 8.5v7M8.5 12h7"/>',
      'Short': '<path d="M7 4h10l-1 6.5H8z"/><path d="M8.5 10.5 7.5 20h9l-1-9.5"/>',
      'Sweatshirt': '<path d="M8 5h8l3 4-2.5 2-1-1.5V19H8.5V9.5L7.5 11 5 9z"/>',
      'Hoodie': '<path d="M9 5.5c0 2 1.4 3.5 3 3.5s3-1.5 3-3.5"/><path d="M8 6 5 10l2.5 2V19h9v-7L19 10l-3-4"/>',
      'T-shirt': '<path d="M8 5h8l3 3.5-2 1.8V19H7V10.3L5 8.5z"/>',
      'Pants': '<path d="M7.5 4h9l1 16h-4l-1.5-9-1.5 9h-4z"/>'
    };
    return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">' +
      (paths[kind] || paths['Other']) + '</svg>';
  }

  /* one laying: its own number, its own size chips, its own total */
  /* kind 'order' and 'cut' are the two per-size figures the receipt prints:
     the same chip-and-quantity entry as a laying, without a laying number. */
  function layingBlock(index, kind) {
    var isLaying = kind !== 'order' && kind !== 'cut';
    var title = kind === 'order' ? t('Order Qty + 5%') : kind === 'cut' ? t('Cutting Qty') : '';
    return '<section class="laying rise' + (isLaying ? '' : ' sblock') + '"' +
        (isLaying ? ' data-i="' + index + '"' : ' data-kind="' + kind + '"') + '>' +
      '<div class="laying-h">' +
        (isLaying
          ? '<label class="fld fld-inline"><span>' + esc(t('Laying No')) + '</span>' +
            '<input class="lno" type="text" inputmode="numeric" placeholder="' + esc(String(index + 1)) + '"></label>'
          : '<h4 class="sbtitle">' + esc(title) + '</h4>') +
        '<span class="sztotal"><em>' + esc(t('Quantity')) + '</em><b class="ltot">0</b></span>' +
        (isLaying
          ? '<button type="button" class="btn ldel" title="' + esc(t('Remove')) + '" aria-label="' + esc(t('Remove')) + '">' +
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button>'
          : '') +
      '</div>' +
      (isLaying ? '<p class="lnoerr" hidden></p>' : '') +
      '<div class="szpicked"></div>' +
    '</section>';
  }

  /* The one place the sizes are picked. He taps a size here once and every
     block below shows that size with an empty box to type the number in, so
     the same sizes are never picked three times over. */
  function sizeMaster() {
    return '<section class="szcard szmaster rise" id="szMaster">' +
      '<div class="szcard-h"><h3>' + esc(t('Sizes')) + '</h3></div>' +
      '<div class="szgroup"><span class="szgl">' + esc(t('Adults')) + '</span>' +
        '<div class="chips">' + SIZE_ADULTS.map(chip).join('') + '</div></div>' +
      '<div class="szgroup"><span class="szgl">' + esc(t('Kids')) + '</span>' +
        '<div class="chips">' + SIZE_KIDS.map(chip).join('') + '</div></div>' +
      '<p class="szhint">' + esc(t('Tap a size once: it appears in every block below, and you type the numbers there.')) + '</p>' +
      '<div class="szcustom" hidden>' +
        '<input class="csz" type="text" placeholder="' + esc(t('Size name')) + '" maxlength="24">' +
        '<button type="button" class="btn cszadd">' + esc(t('Add')) + '</button></div>' +
      '<button type="button" class="btn addcustom">' +
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>' +
        '<span>' + esc(t('Add a custom size')) + '</span></button>' +
    '</section>';
  }

  /* ------------------------------------------------------- the sheet's spreads
     He uploads his cutting sheet here and then finds a PO by the last digits of
     its number; the sheet's own laying numbers come up, and one tap puts them on
     the order instead of typing them. Uploading the same sheet again updates the
     rows it already has. */
  function sheetCard() {
    return '<section class="szcard sheetcard rise" id="sheetCard">' +
      '<div class="szcard-h"><h3>' + esc(t('Spreads from the sheet')) + '</h3></div>' +
      '<div class="sheetrow">' +
        '<label class="btn filebtn"><input type="file" id="sheetFile" accept=".xlsx,.xls,.csv" hidden>' +
          '<span>' + esc(t('Upload the sheet')) + '</span></label>' +
        '<span class="hint" id="sheetNote"></span>' +
      '</div>' +
      '<label class="fld"><span>' + esc(t('Last digits of the PO')) + '</span>' +
        '<input id="sheetPo" type="text" inputmode="numeric" autocomplete="off" placeholder="9090" maxlength="12">' +
        '<span class="hint">' + esc(t('Pick the sizes first, then find the PO here.')) + '</span></label>' +
      '<label class="fld"><span>' + esc(t('Laying No')) + '</span>' +
        '<input id="sheetLay" type="text" inputmode="numeric" autocomplete="off" placeholder="1" maxlength="6">' +
        '<span class="hint">' + esc(t('Add the laying number to bring one laying only.')) + '</span></label>' +
      '<div id="sheetResults"></div>' +
    '</section>';
  }

  function wireSheet() {
    var file = $('sheetFile');
    if (file) file.addEventListener('change', function () {
      var f = file.files && file.files[0];
      if (!f) return;
      readSheetFile(f);
      file.value = '';
    });
    var timer = null;
    var again = function () {
      if (timer) clearTimeout(timer);
      timer = setTimeout(searchSpreads, 220);
    };
    ['sheetPo', 'sheetLay'].forEach(function (id) {
      var el = $(id);
      if (!el) return;
      el.addEventListener('input', again);
      el.addEventListener('change', again);
      el.addEventListener('focus', again);
    });
  }

  /* the sheet's own columns are read by their names: the sizes are the columns
     between Laying No and Qty, so nothing depends on where they sit */
  function readSheetRows(ws) {
    var grid = XLSX.utils.sheet_to_json(ws, { header: 1, raw: true, blankrows: false, defval: '' });
    var headAt = -1;
    for (var i = 0; i < Math.min(grid.length, 25); i++) {
      var row = grid[i] || [];
      for (var j = 0; j < row.length; j++) {
        var cell = String(row[j] == null ? '' : row[j]).replace(/\s+/g, ' ').trim().toLowerCase();
        if (cell === 'po no' || cell === 'po number' || cell === 'po') { headAt = i; break; }
      }
      if (headAt >= 0) break;
    }
    if (headAt < 0) return [];
    var headRaw = (grid[headAt] || []).map(function (c) { return String(c == null ? '' : c).replace(/\r/g, '').trim(); });
    var head = headRaw.map(function (c) { return c.replace(/\s+/g, ' ').trim(); });
    function col(re) { for (var k = 0; k < head.length; k++) if (re.test(head[k])) return k; return -1; }
    var iPo = col(/^po\s*(no|number)?$/i);
    var iProj = col(/^project[\s-]*colou?r$/i);
    var iBatch = col(/^batch$/i);
    var iLay = col(/^laying\s*no$/i);
    var iQty = col(/^qty$/i);
    var iType = col(/^type$/i);
    var iDate = col(/^date$/i);
    var iRec = col(/^record\s*by$/i);
    var iSv = col(/^s\.?v\.?\s*name$/i);
    var iShift = col(/^shifts$/i);
    var iSent = col(/^sent\s*to$/i);
    var iStatus = col(/^status$/i);
    var sizeCols = [];
    if (iLay >= 0 && iQty > iLay) {
      for (var k = iLay + 1; k < iQty; k++) if (head[k]) sizeCols.push({ at: k, label: head[k], raw: headRaw[k] });
    }
    function day(v) {
      if (v instanceof Date) {
        return v.getFullYear() + '-' + pad2(v.getMonth() + 1) + '-' + pad2(v.getDate());
      }
      var t = String(v == null ? '' : v).trim();
      var iso = dateToISO(t);
      return iso || t;
    }
    /* A laying is an adult spread or a kid spread by where its numbers start:
       at XXS, XS or S it runs along the adult sizes, at 2XL or 7-8 it runs up
       the lower sizes to 13-14. The column carries both labels; the laying
       decides which one it is read with. */
    function labelsOf(raw) {
      var lines = String(raw == null ? '' : raw).split('\n')
        .map(function (l) { return l.replace(/\s+/g, ' ').trim(); })
        .filter(function (l) { return l !== ''; });
      var adult = lines.length ? lines[0] : '';
      var range = lines.length > 1 ? lines[lines.length - 1] : '';
      if (lines.length === 1) { range = /^\d+\s*-\s*\d+$/.test(adult) ? adult : ''; adult = range ? '' : adult; }
      return { adult: adult, range: range };
    }
    function kindOf(g, cols) {
      for (var i = 0; i < cols.length; i++) {
        var v = Number(g[cols[i].at]);
        if (g[cols[i].at] !== '' && g[cols[i].at] != null && isFinite(v) && v > 0) {
          var lab = labelsOf(cols[i].raw);
          if (/^(XXS|XS|S)$/i.test(lab.adult)) return 'adult';
          return 'kid';
        }
      }
      return 'adult';
    }
    /* The block above his entry table: the project-color it belongs to, then
       the 105% row and the Cutting row, per size, in the same columns. */
    var plan = null;
    (function () {
      var project = '';
      for (var r = 0; r < headAt; r++) {
        var row = grid[r] || [];
        for (var c = 0; c < row.length - 1; c++) {
          var cell = String(row[c] == null ? '' : row[c]).replace(/\s+/g, ' ').trim();
          if (/^percentage$/i.test(cell) && row[c + 1] != null && String(row[c + 1]).trim()) {
            project = String(row[c + 1]).trim();
          }
        }
      }
      if (!project) return;
      var sizes = {};
      function put(label, key, v) {
        var n = Number(v);
        if (v === '' || v == null || !isFinite(n)) return;
        sizes[label] = sizes[label] || {};
        /* his own figure as the sheet holds it, minus floating-point noise */
        sizes[label][key] = String(Math.round(n * 100) / 100);
      }
      for (var r2 = 0; r2 < headAt; r2++) {
        var row2 = grid[r2] || [];
        /* the row's name sits in the columns left of the sizes: the first
           cell there that carries words, not the stray 0s beside "Cutting",
           and not the dropdown lists stacked down the far right of the sheet */
        var leftEnd = sizeCols.length ? sizeCols[0].at : 4;
        var lab = '', first = '';
        for (var c2 = 0; c2 < leftEnd; c2++) {
          var t2 = String(row2[c2] == null ? '' : row2[c2]).replace(/\s+/g, ' ').trim();
          if (!t2) continue;
          if (!first) first = t2;
          if (!/^[-+]?[\d.,]+$/.test(t2)) { lab = t2; break; }
        }
        if (!lab) lab = first;
        var key = /^(1[.,]05|105\s*%?)$/.test(lab) ? 'p105' : (/^cutting/i.test(lab) ? 'cut' : '');
        if (!key) continue;
        sizeCols.forEach(function (sc) { put(sc.label, key, row2[sc.at]); });
      }
      if (Object.keys(sizes).length) plan = { project_color: project, sizes: sizes };
    })();

    var out = [];
    for (var r = headAt + 1; r < grid.length; r++) {
      var g = grid[r] || [];
      var po = iPo >= 0 ? String(g[iPo] == null ? '' : g[iPo]).trim() : '';
      var pc = iProj >= 0 ? String(g[iProj] == null ? '' : g[iProj]).trim() : '';
      if (!po && !pc) continue;
      var kind = kindOf(g, sizeCols);
      var sizes = {};
      sizeCols.forEach(function (c) {
        var v = g[c.at];
        var n = Number(v);
        if (v !== '' && v != null && isFinite(n) && n > 0) sizes[c.label] = String(Math.round(n));
      });
      out.push({
        po: po,
        project_color: pc,
        laying_no: iLay >= 0 ? String(g[iLay] == null ? '' : g[iLay]).trim() : '',
        batch: iBatch >= 0 ? String(g[iBatch] == null ? '' : g[iBatch]).trim() : '',
        day: iDate >= 0 ? day(g[iDate]) : '',
        sizes: sizes,
        qty: iQty >= 0 ? String(g[iQty] == null ? '' : g[iQty]).trim() : '',
        extra: {
          kind: kind,
          type: iType >= 0 ? String(g[iType] == null ? '' : g[iType]).trim() : '',
          record_by: iRec >= 0 ? String(g[iRec] == null ? '' : g[iRec]).trim() : '',
          sv_name: iSv >= 0 ? String(g[iSv] == null ? '' : g[iSv]).trim() : '',
          shifts: iShift >= 0 ? String(g[iShift] == null ? '' : g[iShift]).trim() : '',
          sent_to: iSent >= 0 ? String(g[iSent] == null ? '' : g[iSent]).trim() : '',
          status: iStatus >= 0 ? String(g[iStatus] == null ? '' : g[iStatus]).trim() : '',
        },
      });
    }
    return { rows: out, plan: plan };
  }

  function readSheetFile(file) {
    var note = $('sheetNote');
    if (note) note.textContent = t('Reading the sheet…');
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var wb = XLSX.read(new Uint8Array(reader.result), { type: 'array', cellDates: true, sheets: ['Daily'] });
        var name = (wb.SheetNames || [])[0];
        if (!name) { if (note) note.textContent = t('That sheet has no Daily tab on it.'); return; }
        var read = readSheetRows(wb.Sheets[name]);
        var rows = read.rows || [];
        if (!rows.length) { if (note) note.textContent = t('No spreads were found on that sheet.'); return; }
        if (note) note.textContent = t('Loading') + ' ' + rows.length + '…';
        uploadSheetRows(rows, file.name || 'sheet', note, read.plan);
      } catch (err) {
        if (note) note.textContent = err.message || String(err);
      }
    };
    reader.onerror = function () { if (note) note.textContent = t('That file could not be read.'); };
    reader.readAsArrayBuffer(file);
  }

  function uploadSheetRows(rows, source, note, plan) {
    var CHUNK = 400, at = 0, written = 0;
    function next() {
      var part = rows.slice(at, at + CHUNK);
      if (!part.length) {
        if (note) note.textContent = t('Sheet loaded') + ' · ' + written + ' ' + t('spreads');
        toast(t('Sheet loaded'));
        searchSpreads();
        return;
      }
      api('/api/sheets/import', { method: 'POST', body: { source: source, rows: part, plan: at === 0 ? plan : null } })
        .then(function (d) {
          written += (d && d.written) || part.length;
          at += CHUNK;
          if (note) note.textContent = t('Loading') + ' ' + Math.min(at, rows.length) + ' / ' + rows.length;
          next();
        })
        .catch(function (err) {
          if (note) note.textContent = err.message;
          if (err.status === 401) leaveApp(err.message);
        });
    }
    next();
  }

  function searchSpreads() {
    var box = $('sheetResults');
    var inp = $('sheetPo');
    if (!box || !inp) return;
    var digits = String(inp.value || '').replace(/\D/g, '');
    var lay = String(($('sheetLay') || {}).value || '').replace(/\D/g, '');
    if (!digits) { box.innerHTML = ''; return; }
    api('/api/sheets/spreads?po=' + encodeURIComponent(digits) + (lay ? '&laying=' + encodeURIComponent(lay) : '')).then(function (d) {
      var pos = (d && d.pos) || [];
      /* a search that comes back empty on a fresh page asks once more before
         saying there is nothing */
      if (!pos.length && !state.sheetRetry) {
        state.sheetRetry = true;
        setTimeout(function () { state.sheetRetry = false; searchSpreads(); }, 450);
        return;
      }
      state.sheetRetry = false;
      if (!pos.length) { box.innerHTML = '<div class="note">' + esc(t('No spreads found for that PO.')) + '</div>'; return; }
      box.innerHTML = pos.map(function (p, pi) {
        var spreads = p.spreads || [];
        var plan = p.plan || null;
        function planSizes(pl) { return pl ? (pl.sizes || pl) : null; }
        function planLine(label, key) {
          var sz = planSizes(plan);
          if (!sz) return '';
          var bits = Object.keys(sz).filter(function (k) { return sz[k] && sz[k][key]; })
            .map(function (k) { return esc(k) + ' ' + esc(String(sz[k][key])); });
          return bits.length ? '<div class="shplanrow"><em>' + esc(label) + '</em> ' + bits.join(' · ') + '</div>' : '';
        }
        return '<div class="shpos">' +
          '<div class="shph"><b>' + esc(t('Po No')) + ' ' + esc(p.po || '') + '</b>' +
            (p.project_color ? '<span>' + esc(p.project_color) + '</span>' : '') +
            '<span class="shcount">' + spreads.length + ' ' + esc(t('spreads')) + '</span>' +
            '<button class="btn" type="button" data-usepos="' + pi + '">' + esc(t('Use these spreads')) + '</button></div>' +
          planLine(t('105%'), 'p105') + planLine(t('Cutting'), 'cut') +
          '<div class="shlist">' + spreads.map(function (s) {
            var sz = Object.keys(s.sizes || {}).map(function (k) { return k + ' ' + s.sizes[k]; }).join(' · ');
            return '<div class="shspread"><b>' + esc(t('Laying No')) + ' ' + esc(String(s.laying_no || '')) + '</b>' +
              (sz ? '<span>' + esc(sz) + '</span>' : '') +
              (s.qty ? '<i>' + esc(t('Quantity')) + ' ' + esc(String(s.qty)) + '</i>' : '') + '</div>';
          }).join('') + '</div>' +
        '</div>';
      }).join('');
      window.__sheetPos = pos;
      Array.prototype.forEach.call(box.querySelectorAll('[data-usepos]'), function (b) {
        b.addEventListener('click', function () {
          var p = (window.__sheetPos || [])[Number(b.getAttribute('data-usepos'))];
          if (p) useSheetSpreads(p);
        });
      });
    }).catch(function (err) { box.innerHTML = '<div class="gate-err">' + esc(err.message) + '</div>'; });
  }

  /* The sizes are picked by hand first; then a PO is found and the sheet's
     numbers are laid onto the sizes he picked. Whatever size he chose takes the
     number of the sheet's column that carries it: pick L and the L 5-6 column
     lands on L, pick 5-6 and the same column lands on 5-6. Nothing is chosen
     for him and no size appears that he did not pick. */
  /* A picked size and a sheet column are the same size when their labels read
     the same once the separators are set aside: the site writes the kid sizes
     2/3 where the sheet writes 2-3, and a column carries two labels (M and 4-5)
     so either of them names it. */
  function normSize(v) {
    return String(v == null ? '' : v).replace(/\s+/g, '').replace(/\//g, '-').toLowerCase();
  }

  function sheetSizeMatch(picked, label) {
    var want = normSize(picked);
    if (!want) return false;
    var text = String(label == null ? '' : label).replace(/\s+/g, ' ').trim();
    if (!text) return false;
    if (normSize(text) === want) return true;
    var parts = text.split(' ');
    if (normSize(parts[0]) === want) return true;
    if (parts.length > 1 && normSize(parts[parts.length - 1]) === want) return true;
    return false;
  }

  function useSheetSpreads(p) {
    if ($('fPo') && p.po) $('fPo').value = p.po;
    var picked = chosenSizes();
    var spreads = p.spreads || [];
    var box = $('layings');
    if (!picked.length) {
      toast(t('Pick the sizes first, then the sheet fills the numbers in.'));
      return;
    }
    if (box) box.innerHTML = '';
    var filled = 0, missed = {}, rows = 0;
    spreads.forEach(function (s, i) {
      addLaying();
      var block = box.lastElementChild;
      if (!block) return;
      var lno = block.querySelector('.lno');
      if (lno) lno.value = s.laying_no || String(i + 1);
      var sizes = s.sizes || {};
      picked.forEach(function (size) {
        var label = null;
        Object.keys(sizes).forEach(function (k) { if (label == null && sheetSizeMatch(size, k)) label = k; });
        var inp = block.querySelector('.szpick[data-size="' + size.replace(/"/g, '') + '"] .szqty');
        if (label != null && inp) {
          inp.value = String(sizes[label]);
          inp.dispatchEvent(new Event('input', { bubbles: true }));
          filled++;
        } else {
          missed[size] = (missed[size] || 0) + 1;
        }
      });
    });
    syncSizeRows();
    syncTotals();
    /* the batches the spreads carry go into the Batch field above, in the
       sheet's own order and wording, repeats and all */
    if ($('fBatch')) {
      var batches = spreads.map(function (s) { return String(s.batch == null ? '' : s.batch).trim(); })
        .filter(function (b) { return b !== ''; });
      if (batches.length) $('fBatch').value = batches.join(', ');
    }
    /* the block's own two rows, onto the sizes he picked, by the same matching */
    var plan = p.plan || null;
    var planSz = plan ? (plan.sizes || plan) : null;
    if (planSz) {
      ['order', 'cut'].forEach(function (kind) {
        var block = document.querySelector('.laying[data-kind="' + kind + '"]');
        if (!block) return;
        var key = kind === 'order' ? 'p105' : 'cut';
        picked.forEach(function (size) {
          var label = null;
          Object.keys(planSz).forEach(function (k) {
            if (label == null && planSz[k] && planSz[k][key] && sheetSizeMatch(size, k)) label = k;
          });
          if (label == null) return;
          var inp = block.querySelector('.szpick[data-size="' + size.replace(/"/g, '') + '"] .szqty');
          if (inp) { inp.value = String(planSz[label][key]); inp.dispatchEvent(new Event('input', { bubbles: true })); }
        });
      });
      syncTotals();
    }
    rows = spreads.length;
    var goneAll = [], goneSome = [];
    Object.keys(missed).forEach(function (k) {
      if (missed[k] >= rows) goneAll.push(k);
      else goneSome.push(k + ' (' + missed[k] + '/' + rows + ')');
    });
    var note = $('sheetNote');
    if (note) {
      if (!filled) {
        note.textContent = t('None of the sizes you picked are on this PO in the sheet. Pick the sizes the sheet has, or type the numbers yourself.');
      } else {
        var parts = [t('numbers put in') + ' ' + filled + ' · ' + rows + ' ' + t('spreads')];
        if (goneAll.length) parts.push(t('no column on this PO for') + ' ' + goneAll.join(', '));
        if (goneSome.length) parts.push(t('not on every spread') + ': ' + goneSome.join(', '));
        note.textContent = parts.join(' · ');
      }
    }
    toast(filled ? t('Spreads put on the order') : t('No sheet numbers for the sizes you picked.'));
  }

  /* --------------------------------------------------------- editing an order
     A saved order reopened on the same form: its layings come back with their
     numbers, he can change them, take one out or add a fresh one, and the save
     writes over the same order instead of making a second one. */
  function startEditEntry(id) {
    state.editId = Number(id);
    if (location.hash !== '#entry') location.hash = '#entry';
    else setView('entry');
  }

  function fillSizeBlock(kind, list) {
    var block = document.querySelector('.laying[data-kind="' + kind + '"]');
    if (!block) return;
    (list || []).forEach(function (x) {
      var inp = block.querySelector('.szpick[data-size="' + String(x.size).replace(/"/g, '') + '"] .szqty');
      if (inp) { inp.value = String(x.qty); inp.dispatchEvent(new Event('input', { bubbles: true })); }
    });
  }

  function prefillEntry(id) {
    var r = orderById(id);
    if (!r) { state.editId = null; return; }
    var f = r.fields || {};
    function set(elId, v) { var el = $(elId); if (el && v != null && v !== '') el.value = v; }
    set('fCustomer', f.customer);
    set('fPo', f.po);
    set('fModel', f.model);
    set('fColour', f.colour);
    set('fBatch', f.batch);
    set('fIn', isoToTyped(f.inDate || r.date));
    set('fOut', isoToTyped(f.outDate || ''));
    set('fRibana', f.ribana);
    set('fSuprem', f.suprem);
    if (f.type) pickType(f.type);

    /* every size the order carries is picked again, so its rows come back */
    var wanted = [];
    function add(label) { var l = String(label == null ? '' : label); if (l && wanted.indexOf(l) < 0) wanted.push(l); }
    (f.layings || []).forEach(function (l) { (l.sizes || []).forEach(function (x) { add(x.size); }); });
    (f.orderSizes || []).forEach(function (x) { add(x.size); });
    (f.cutSizes || []).forEach(function (x) { add(x.size); });
    var master = $('szMaster');
    if (master) wanted.forEach(function (label) {
      var chip = master.querySelector('.chipbtn[data-size="' + label.replace(/"/g, '') + '"]');
      if (!chip) {
        var chips = master.querySelector('.chips');
        chip = document.createElement('button');
        chip.type = 'button';
        chip.className = 'chipbtn';
        chip.setAttribute('data-size', label);
        chip.innerHTML = '<b>' + esc(label) + '</b>';
        chips.appendChild(chip);
      }
      if (!chip.classList.contains('on')) chip.click();
    });

    var box = $('layings');
    if (box) box.innerHTML = '';
    (f.layings || []).forEach(function (l) {
      addLaying();
      var block = box.lastElementChild;
      if (!block) return;
      var lno = block.querySelector('.lno');
      if (lno && l.no) lno.value = l.no;
      (l.sizes || []).forEach(function (x) {
        var inp = block.querySelector('.szpick[data-size="' + String(x.size).replace(/"/g, '') + '"] .szqty');
        if (inp) { inp.value = String(x.qty); inp.dispatchEvent(new Event('input', { bubbles: true })); }
      });
    });
    if (!(f.layings || []).length) addLaying();
    syncSizeRows();
    fillSizeBlock('order', f.orderSizes);
    fillSizeBlock('cut', f.cutSizes);
    syncTotals();

    var head = document.querySelector('#entryForm .phead h2');
    if (head) head.textContent = t('Edit order');
    var btn = $('saveEntry');
    if (btn) btn.textContent = t('Save changes');
    var save = document.querySelector('.szsave');
    if (save && !$('cancelEdit')) {
      var back = document.createElement('button');
      back.type = 'button';
      back.className = 'btn';
      back.id = 'cancelEdit';
      back.textContent = t('Cancel');
      back.addEventListener('click', function () {
        var backId = state.editId;
        state.editId = null;
        if (backId) location.hash = '#order-' + backId;
        else location.hash = '#orders';
      });
      save.appendChild(back);
    }
  }

  function renderEntry() {
    var page = $('page');
    var today = todayISO();
    var typeList = ['Other', 'Short', 'Sweatshirt', 'Hoodie', 'T-shirt', 'Pants'];

    page.innerHTML =
      '<form class="card pad rise entryform" id="entryForm" novalidate autocomplete="off">' +
        '<div class="phead"><h2>' + esc(state.editId ? t('Edit order') : t('Add order')) + '</h2></div>' +

        '<label class="fld"><span>' + esc(t('Customer')) + '</span>' +
          '<input id="fCustomer" type="text" placeholder="' + esc(t('Customer')) + '"></label>' +

        '<label class="fld"><span>' + esc(t('PO Number')) + ' <i class="req">*</i></span>' +
          '<input id="fPo" type="text" placeholder="PO-2024-001" autocapitalize="characters" spellcheck="false"></label>' +

        '<label class="fld"><span>' + esc(t('Model')) + ' <i class="req">*</i></span>' +
          '<input id="fModel" type="text" placeholder="' + esc(t('Type the model')) + '" autocomplete="off" ' +
            'autocapitalize="words" spellcheck="false" maxlength="60">' +
          '<span class="hint" id="modelHint"></span></label>' +

        '<div class="fld"><span>' + esc(t('Type')) + '</span><div class="typeicons" id="typeIcons">' +
          typeList.map(function (k) {
            return '<button type="button" class="typebtn" data-type="' + esc(k) + '">' + typeIcon(k) +
              '<span>' + esc(t(k)) + '</span></button>';
          }).join('') +
        '</div>' +
          '<label class="fld" id="typeOtherWrap" hidden><span>' + esc(t('Type the garment')) + '</span>' +
            '<input id="fTypeOther" type="text" placeholder="' + esc(t('Jacket, dress, shirt...')) + '" maxlength="40"></label>' +
        '</div>' +

        '<label class="fld"><span>' + esc(t('Colour')) + ' <i class="req">*</i></span>' +
          '<input id="fColour" type="text" placeholder="' + esc(t('Type the colour')) + '" autocomplete="off" spellcheck="false" maxlength="40"></label>' +

        '<div class="phead" style="margin-top:6px"><h2>' + esc(t('More details')) + '</h2></div>' +
        '<div class="fgrid">' +
          fldInput('fBatch', 'BATCH', 'text', '') +
          fldInput('fIn', 'Sorting In Date', 'text', isoToTyped(today), 'inputmode="numeric" placeholder="12-12-2026" autocomplete="off" spellcheck="false" maxlength="10"') +
          fldInput('fOut', 'Sorting Out Date', 'text', '', 'inputmode="numeric" placeholder="12-12-2026" autocomplete="off" spellcheck="false" maxlength="10"') +
          fldInput('fRibana', 'Ribana', 'text', '') +
          fldInput('fSuprem', 'Suprem', 'text', '') +
        '</div>' +

        sheetCard() +

        sizeMaster() +

        '<div class="szcard">' +
          '<div class="szcard-h"><h3>' + esc(t('Order Qty + 5%')) + '</h3></div>' +
          '<div id="orderSizes">' + layingBlock(0, 'order') + '</div>' +
        '</div>' +

        '<div class="szcard">' +
          '<div class="szcard-h"><h3>' + esc(t('Cutting Qty')) + '</h3></div>' +
          '<div id="cutSizes">' + layingBlock(0, 'cut') + '</div>' +
        '</div>' +

        '<div class="szcard">' +
          '<div class="szcard-h"><h3>' + esc(t('Layings')) + '</h3>' +
            '<span class="sztotal"><em>' + esc(t('Quantity')) + '</em><b id="szTotal">0</b></span></div>' +
          '<div id="layings"></div>' +
          '<button type="button" class="btn addlaying" id="addLaying">' +
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>' +
            '<span>' + esc(t('Add laying')) + '</span></button>' +
        '</div>' +

        '<div class="szsave"><button class="btn pri" type="submit" id="saveEntry">' + esc(t('Save order')) + '</button>' +
          '<span class="note" id="entryNote"></span></div>' +
      '</form>';
    applyI18n(page);

    addLaying();
    syncTotals();
    loadModelNames();
    wireSheet();

    $('fModel').addEventListener('input', function () { modelHint(); });
    $('fModel').addEventListener('change', function () {
      modelHint();
      clearLayingErrors();
      var tp = typeFor(this.value.trim());
      if (tp) pickType(tp);
    });
    $('typeIcons').addEventListener('click', function (ev) {
      var b = ev.target.closest('.typebtn');
      if (b) pickType(b.getAttribute('data-type'));
    });
    $('addLaying').addEventListener('click', function () { addLaying(); });
    if ($('szMaster')) $('szMaster').addEventListener('click', onMasterClick);
    $('layings').addEventListener('click', onLayingClick);
    $('layings').addEventListener('input', function (ev) {
      syncTotals(ev);
      if (ev.target && ev.target.classList && ev.target.classList.contains('lno')) {
        clearLayingErrors(ev.target.closest('.laying'));
      }
    });
    ['orderSizes', 'cutSizes'].forEach(function (id) {
      var box = $(id);
      if (!box) return;
      box.addEventListener('click', onLayingClick);
      box.addEventListener('input', syncTotals);
    });
    $('entryForm').addEventListener('submit', saveEntry);
    /* the form is wired before an order is put back into it, so the size card
       answers the clicks that fill it */
    if (state.editId) prefillEntry(state.editId);
  }

  /* The server refuses a laying number that another model record already holds.
     The message lands on the block whose number it is, not in a toast, and it
     stays there until that number is changed. */
  function flagLayingNo(no, message) {
    var first = null;
    var blocks = document.querySelectorAll('.laying[data-i]');
    for (var i = 0; i < blocks.length; i++) {
      var block = blocks[i];
      var inp = block.querySelector('.lno');
      if (!inp) continue;
      var val = (inp.value || '').trim() || String(i + 1);
      if (String(val) !== String(no)) continue;
      inp.classList.add('bad');
      var err = block.querySelector('.lnoerr');
      if (err) { err.textContent = message; err.hidden = false; }
      if (!first) first = inp;
    }
    if (first) {
      first.focus();
      if (first.scrollIntoView) first.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
  }

  function clearLayingErrors(only) {
    var blocks = only ? [only] : Array.prototype.slice.call(document.querySelectorAll('.laying[data-i]'));
    blocks.forEach(function (block) {
      if (!block) return;
      var inp = block.querySelector('.lno');
      var err = block.querySelector('.lnoerr');
      if (inp) inp.classList.remove('bad');
      if (err) { err.hidden = true; err.textContent = ''; }
    });
  }

  function addLaying() {
    var box = $('layings');
    if (!box) return;
    var index = box.querySelectorAll('.laying').length;
    box.insertAdjacentHTML('beforeend', layingBlock(index));
    applyI18n(box.lastElementChild);
    syncSizeRows();
  }

  function onLayingClick(ev) {
    var block = ev.target.closest('.laying');
    if (!block) return;
    if (ev.target.closest('.ldel')) {
      var all = document.querySelectorAll('.laying');
      if (all.length === 1) {
        block.querySelectorAll('.szqty').forEach(function (i) { i.value = ''; });
        syncTotals();
      } else {
        block.remove();
        syncTotals();
      }
    }
  }

  /* tapping a size in the one card, or naming a size of his own */
  function onMasterClick(ev) {
    var chipBtn = ev.target.closest('.chipbtn');
    if (chipBtn) {
      chipBtn.classList.toggle('on');
      syncSizeRows();
      return;
    }
    var master = $('szMaster');
    if (!master) return;
    if (ev.target.closest('.addcustom')) {
      var w = master.querySelector('.szcustom');
      w.hidden = !w.hidden;
      if (!w.hidden) w.querySelector('.csz').focus();
      return;
    }
    if (ev.target.closest('.cszadd')) {
      var inp = master.querySelector('.csz');
      var v = (inp.value || '').trim();
      if (!v) return;
      var chips = master.querySelector('.chips');
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chipbtn on';
      btn.setAttribute('data-size', v);
      btn.innerHTML = '<b>' + esc(v) + '</b>';
      chips.appendChild(btn);
      inp.value = '';
      master.querySelector('.szcustom').hidden = true;
      syncSizeRows();
    }
  }

  function chosenSizes() {
    var out = [];
    document.querySelectorAll('#szMaster .chipbtn.on').forEach(function (c) { out.push(c.getAttribute('data-size')); });
    return out;
  }

  /* every block that takes a number per size shows the sizes he picked, in the
     order he picked them, with an empty box for each. A number already typed
     stays where it is; a size he un-picks leaves every block. */
  function syncSizeRows() {
    var sizes = chosenSizes();
    document.querySelectorAll('.laying .szpicked').forEach(function (picked) {
      picked.querySelectorAll('.szpick').forEach(function (row) {
        if (sizes.indexOf(row.getAttribute('data-size')) < 0) row.remove();
      });
      sizes.forEach(function (size) {
        if (picked.querySelector('.szpick[data-size="' + size.replace(/"/g, '') + '"]')) return;
        var row = document.createElement('div');
        row.className = 'szpick nox rise';
        row.setAttribute('data-size', size);
        row.innerHTML = '<b>' + esc(size) + '</b>' +
          '<input class="szqty" type="number" min="0" step="1" inputmode="numeric" placeholder="0">';
        picked.appendChild(row);
      });
      sizes.forEach(function (size) {
        var row = picked.querySelector('.szpick[data-size="' + size.replace(/"/g, '') + '"]');
        if (row) picked.appendChild(row);
      });
    });
    syncTotals();
  }

  function pickType(kind) {
    var btns = document.querySelectorAll('.typebtn');
    for (var i = 0; i < btns.length; i++) {
      btns[i].classList.toggle('on', btns[i].getAttribute('data-type') === kind);
    }
    /* Other opens a name of his own, so a garment the icons do not carry is
       still recorded by name */
    var wrap = $('typeOtherWrap');
    var inp = $('fTypeOther');
    if (wrap && inp) {
      wrap.hidden = kind !== 'Other';
      if (!wrap.hidden) inp.focus();
      if (wrap.hidden) inp.value = '';
    }
  }

  function pickedType() {
    var on = document.querySelector('.typebtn.on');
    var kind = on ? on.getAttribute('data-type') : '';
    if (kind === 'Other') {
      var own = $('fTypeOther');
      var typed = own ? own.value.trim() : '';
      return typed || 'Other';
    }
    return kind;
  }

  function readLaying(block) {
    var sizes = [];
    block.querySelectorAll('.szpick').forEach(function (row) {
      var qty = Number(row.querySelector('.szqty').value) || 0;
      if (qty > 0) sizes.push({ size: row.getAttribute('data-size'), qty: qty });
    });
    var no = (block.querySelector('.lno').value || '').trim();
    return { no: no, sizes: sizes, qty: sizes.reduce(function (n, s) { return n + s.qty; }, 0) };
  }

  function readLayings() {
    var out = [];
    document.querySelectorAll('.laying[data-i]').forEach(function (block, i) {
      var l = readLaying(block);
      if (!l.no) l.no = String(i + 1);
      out.push(l);
    });
    return out;
  }

  /* the per-size figures for Order Qty +5% and Cutting Qty, as typed */
  function readSizeBlock(kind) {
    var block = document.querySelector('.laying[data-kind="' + kind + '"]');
    if (!block) return [];
    var sizes = [];
    block.querySelectorAll('.szpick').forEach(function (row) {
      var qty = Number(row.querySelector('.szqty').value) || 0;
      if (qty > 0) sizes.push({ size: row.getAttribute('data-size'), qty: qty });
    });
    return sizes;
  }

  function blockTotal(kind) {
    return readSizeBlock(kind).reduce(function (n, s) { return n + s.qty; }, 0);
  }

  function syncTotals() {
    var order = 0;
    document.querySelectorAll('.laying[data-i]').forEach(function (block) {
      var l = readLaying(block);
      var el = block.querySelector('.ltot');
      if (el) el.textContent = l.qty.toLocaleString('en-US');
      order += l.qty;
    });
    var total = $('szTotal');
    if (total) total.textContent = order.toLocaleString('en-US');

    ['order', 'cut'].forEach(function (kind) {
      var block = document.querySelector('.laying[data-kind="' + kind + '"]');
      if (!block) return;
      var el = block.querySelector('.ltot');
      if (el) el.textContent = blockTotal(kind).toLocaleString('en-US');
    });
  }

  /* the models we already know: the stock list plus every model name already
     used on an order */
  function knownModels() {
    var names = models().slice();
    (state.modelNames || []).forEach(function (m) { if (m) names.push(String(m)); });
    return unique(names);
  }

  function loadModelNames() {
    if (state.modelNames) return;
    state.modelNames = [];
    api('/api/entries?scope=mine').then(function (d) {
      state.modelNames = unique((d.entries || []).map(function (e) {
        return e && e.fields ? String(e.fields.model || '') : '';
      }));
      modelHint();
    }).catch(function () { state.modelNames = []; });
  }

  /* A typed model name links to the model of that name when one exists, and is
     taken as a new model name when none does: nothing is refused here. */
  function modelHint() {
    var el = $('fModel'), hint = $('modelHint');
    if (!el || !hint) return;
    var v = String(el.value || '').trim();
    if (!v) { hint.textContent = ''; hint.className = 'hint'; return; }
    var known = knownModels().some(function (m) { return String(m).toLowerCase() === v.toLowerCase(); });
    hint.textContent = known ? t('Existing model') : t('New model');
    hint.className = 'hint' + (known ? ' known' : ' fresh');
  }

  function saveEntry(ev) {
    if (ev) ev.preventDefault();
    var note = $('entryNote');
    var layings = readLayings().filter(function (l) { return l.sizes.length; });
    var model = String($('fModel').value || '').trim();
    var colour = String($('fColour').value || '').trim();
    var po = $('fPo').value.trim();
    if (!po || !model || !colour) { note.textContent = t('Fill the required fields first.'); return; }
    if (String($('fIn').value || '').trim() && !dateToISO($('fIn').value)) { note.textContent = t('Write the date like 12-12-2026.'); return; }
    if (String($('fOut').value || '').trim() && !dateToISO($('fOut').value)) { note.textContent = t('Write the date like 12-12-2026.'); return; }
    if (!layings.length) { note.textContent = t('Tap a size to add it'); return; }
    /* the order's quantity is the Order Qty + 5% figures, size by size;
       when those are not filled yet it falls back to the laying rows */
    var orderSizes = readSizeBlock('order');
    var cutSizes = readSizeBlock('cut');
    var orderSum = orderSizes.reduce(function (n, s) { return n + s.qty; }, 0);
    var qty = orderSum || layings.reduce(function (n, l) { return n + l.qty; }, 0);
    var flat = [];
    layings.forEach(function (l) {
      l.sizes.forEach(function (s) { flat.push({ size: s.size, qty: s.qty, laying: l.no }); });
    });
    var fields = {
      model: model,
      colour: colour,
      po: po,
      customer: $('fCustomer').value.trim(),
      batch: $('fBatch').value.trim(),
      type: pickedType(),
      inDate: dateToISO($('fIn').value),
      outDate: dateToISO($('fOut').value),
      orderQty: orderSum,
      cutQty: cutSizes.reduce(function (n, s) { return n + s.qty; }, 0),
      orderSizes: orderSizes,
      cutSizes: cutSizes,
      ribana: $('fRibana').value.trim(),
      suprem: $('fSuprem').value.trim(),
      layings: layings,
      sizes: flat
    };
    var btn = $('saveEntry');
    btn.disabled = true;
    note.textContent = '';
    var editing = state.editId;
    var url = editing ? '/api/entries/' + editing + '/update' : '/api/entries';
    api(url, {
      method: 'POST',
      body: { date: fields.inDate || todayISO(), qty: qty, fields: fields }
    }).then(function (data) {
      toast(t('Saved'));
      var entry = data && data.entry;
      var list = state.entries || [];
      if (entry) {
        var found = false;
        for (var i = 0; i < list.length; i++) if (Number(list[i].id) === Number(entry.id)) { list[i] = entry; found = true; }
        if (!found) list.unshift(entry);
      }
      state.editId = null;
      var go = editing ? '#order-' + editing : '#orders';
      if (location.hash !== go) location.hash = go;
      else setView(editing ? 'order-' + editing : 'orders');
    }).catch(function (err) {
      btn.disabled = false;
      if (err.code === 'laying_taken') {
        note.textContent = '';
        flagLayingNo(err.layingNo || '', err.message);
        return;
      }
      note.textContent = err.message;
      if (err.status === 401) leaveApp(err.message);
    });
  }

  /* --------------------------------------------------------------- orders */

  var F = { q: '', status: 'all', model: '', colour: '', from: '', to: '' };

  function statusOf(r) {
    var f = r.fields || {};
    var qty = Number(r.qty) || 0;
    var cut = Number(f.cutQty) || 0;
    if (!cut) return 'new';
    if (cut >= qty) return 'full';
    return 'partial';
  }

  function filteredRows(rows) {
    var q = F.q.trim().toLowerCase();
    return rows.filter(function (r) {
      var f = r.fields || {};
      if (F.status !== 'all' && statusOf(r) !== F.status) return false;
      if (F.model && f.model !== F.model) return false;
      if (F.colour && f.colour !== F.colour) return false;
      if (F.from && (f.inDate || r.date || '') < F.from) return false;
      if (F.to && (f.inDate || r.date || '') > F.to) return false;
      if (q) {
        var hay = ((f.po || '') + ' ' + (f.model || '')).toLowerCase();
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    });
  }

  function orderCard(r) {
    var f = r.fields || {};
    var st = statusOf(r);
    var label = st === 'full' ? 'Fully cut' : st === 'partial' ? 'Partial' : 'New';
    var layings = (f.layings && f.layings.length) ? f.layings : [];
    return '<article class="ocard rise" data-id="' + esc(r.id) + '" data-open="' + esc(r.id) + '" role="link" tabindex="0">' +
      '<div class="ocard-h"><b>' + esc(f.po || '—') + '</b>' +
        '<span class="badge st-' + st + '">' + esc(t(label)) + '</span>' +
        '</div>' +
      '<div class="ocard-meta">' +
        (f.customer ? '<span class="ocus">' + esc(f.customer) + '</span>' : '') +
        '<span class="omodel">' + esc(f.model || '') + '</span>' +
        '<span class="odot"><i></i>' + esc(f.colour || '') + '</span>' +
        '<span class="oqty">' + esc((Number(r.qty) || 0).toLocaleString('en-US')) + '</span>' +
        '<span class="odate">' + esc(formatDate(f.inDate || r.date)) + '</span>' +
        (layings.length ? '<span class="olay">' + layings.length + ' × ' + esc(t('Layings')) + '</span>' : '') +
        (state.user && state.user.admin && r.user_name
          ? '<span class="owho">' + avatarFor(r.user_id, r.user_name, 's20') + '<span>' + esc(r.user_name) + '</span></span>'
          : '') +
      '</div>' +
      (layings.length
        ? '<div class="olaylist">' + layings.map(function (l) {
            return '<div class="olayrow"><em>' + esc(t('Laying No')) + ' ' + esc(l.no) + '</em>' +
              '<span>' + esc(l.sizes.map(function (x) { return x.size + ' ' + x.qty; }).join(' · ')) + '</span>' +
              '<b>' + esc((l.qty || 0).toLocaleString('en-US')) + '</b></div>';
          }).join('') + '</div>'
        : '<div class="ocard-sizes">' + esc(sizesText(f)) + '</div>') +
      '</article>';
  }

  function ordersToolbar(rows) {
    var modelsIn = unique(rows.map(function (r) { return (r.fields || {}).model; }));
    var coloursIn = unique(rows.map(function (r) { return (r.fields || {}).colour; }));
    var tabs = [['all', 'All'], ['new', 'New'], ['full', 'Fully cut'], ['partial', 'Partial']];
    return '<div class="toolbar card pad">' +
      '<div class="trow">' +
        '<div class="searchbox">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="11" cy="11" r="6.5"/><path d="m20 20-3.6-3.6"/></svg>' +
          '<input id="fSearch" type="search" placeholder="' + esc(t('Search by PO number or model name')) + '" value="' + esc(F.q) + '">' +
        '</div>' +
        '<div class="seg tabs" id="statusTabs">' +
          tabs.map(function (tb) {
            return '<button type="button" data-status="' + tb[0] + '"' + (F.status === tb[0] ? ' class="on"' : '') + '>' + esc(t(tb[1])) + '</button>';
          }).join('') +
        '</div>' +
        (may('export') ? '<button type="button" class="btn" id="exportBtn">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 4v10m0 0 4-4m-4 4-4-4"/><path d="M5 18h14"/></svg>' +
          '<span>' + esc(t('Export to Excel')) + '</span></button>' : '') +
      '</div>' +
      '<div class="trow filters">' +
        '<select id="fModelFilter"><option value="">' + esc(t('Model')) + '</option>' +
          modelsIn.map(function (m) { return '<option value="' + esc(m) + '"' + (F.model === m ? ' selected' : '') + '>' + esc(m) + '</option>'; }).join('') +
        '</select>' +
        '<select id="fColourFilter"><option value="">' + esc(t('Colour')) + '</option>' +
          coloursIn.map(function (c) { return '<option value="' + esc(c) + '"' + (F.colour === c ? ' selected' : '') + '>' + esc(c) + '</option>'; }).join('') +
        '</select>' +
        '<input id="fFrom" type="text" value="' + esc(isoToTyped(F.from)) + '" placeholder="12-12-2026" inputmode="numeric" autocomplete="off" maxlength="10" title="' + esc(t('From')) + '">' +
        '<input id="fTo" type="text" value="' + esc(isoToTyped(F.to)) + '" placeholder="12-12-2026" inputmode="numeric" autocomplete="off" maxlength="10" title="' + esc(t('To')) + '">' +
        '<span class="tsum" id="tsum"></span>' +
      '</div>' +
      '</div>';
  }

  function renderOrders() {
    var page = $('page');
    page.innerHTML = '<div id="ordersBody"><div class="note" style="padding:18px 0">' + esc(t('Loading')) + '</div></div>';
    var scope = state.user && state.user.admin ? 'all' : 'mine';
    var people = (state.user && state.user.admin && !Object.keys(state.photos).length)
      ? api('/api/people').then(function (d) {
          (d.people || []).forEach(function (p) { state.photos[String(p.id)] = p; });
        }).catch(function () {})
      : Promise.resolve();
    people.then(function () { return api('/api/entries?scope=' + scope); }).then(function (data) {
      state.entries = data.entries || [];
      drawOrders();
    }).catch(function (err) {
      var body = $('ordersBody');
      if (body) body.innerHTML = '<div class="gate-err">' + esc(err.message) + '</div>';
      if (err.status === 401) leaveApp(err.message);
    });
  }

  function drawOrders() {
    var body = $('ordersBody');
    if (!body) return;
    var all = state.entries || [];
    var rows = filteredRows(all);
    body.innerHTML = ordersToolbar(all) +
      '<div class="cards">' +
      (rows.length ? rows.map(orderCard).join('') : '<div class="card pad">' + emptyCard(t('No orders match.'), '') + '</div>') +
      '</div>';
    applyI18n(body);
    var sum = $('tsum');
    if (sum) sum.textContent = rows.length + ' ' + t('of') + ' ' + all.length;

    /* the list is redrawn on every letter, so the box is put back in the same
       place with the caret where it was: typing never has to be restarted */
    $('fSearch').addEventListener('input', function () {
      F.q = this.value;
      var caret = this.selectionStart;
      drawOrders();
      var again = $('fSearch');
      if (again) {
        again.focus();
        try { again.setSelectionRange(caret, caret); } catch (e) {}
      }
    });
    /* the search box takes the cursor as soon as the page opens */
    if (state.focusSearch) {
      state.focusSearch = false;
      var box = $('fSearch');
      if (box) { box.focus(); try { box.select(); } catch (e) {} }
    }
    $('statusTabs').addEventListener('click', function (ev) {
      var b = ev.target.closest('button[data-status]');
      if (!b) return;
      F.status = b.getAttribute('data-status');
      drawOrders();
    });
    $('fModelFilter').addEventListener('change', function () { F.model = this.value; drawOrders(); });
    $('fColourFilter').addEventListener('change', function () { F.colour = this.value; drawOrders(); });
    $('fFrom').addEventListener('change', function () {
      F.from = dateToISO(this.value);
      if (F.from) this.value = isoToTyped(F.from);
      drawOrders();
    });
    $('fTo').addEventListener('change', function () {
      F.to = dateToISO(this.value);
      if (F.to) this.value = isoToTyped(F.to);
      drawOrders();
    });
    if ($('exportBtn')) $('exportBtn').addEventListener('click', function () { exportRows(rows); });
  }

  function exportRows(rows) {
    var head = ['PO Number', 'Model Name', 'Color', 'Type', 'Laying No', 'Sizes', 'Quantity', 'Sorting In Date', 'Sorting Out Date', 'Person'];
    var data = rows.map(function (r) {
      var f = r.fields || {};
      return [f.po || '', f.model || '', f.colour || '', f.type || '',
        (f.layings || []).map(function (l) { return l.no; }).join(' + '),
        sizesText(f), Number(r.qty) || 0, f.inDate || r.date || '', f.outDate || '', r.user_name || ''];
    });
    if (window.XLSX) {
      var ws = XLSX.utils.aoa_to_sheet([head].concat(data));
      var wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, 'Orders');
      XLSX.writeFile(wb, 'orders-' + todayISO() + '.xlsx');
      return;
    }
    var csv = [head].concat(data).map(function (row) {
      return row.map(function (c) { return '"' + String(c).replace(/"/g, '""') + '"'; }).join(',');
    }).join('\n');
    var blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'orders-' + todayISO() + '.csv';
    a.click();
  }


  /* --------------------------------------------------------------- models */

  /* One row per model, from the orders themselves:
       entered  the earliest Sorting In Date among that model's orders
       left     the latest Sorting Out Date, or a dash while any order of that
                model has no out date yet
       gone out sum of the recorded order quantity on orders that have an out date
       remaining sum of the recorded order quantity on orders with an in date and
                no out date - never cut minus out, so a model that never entered
                sorting does not read as fully still in sorting */
  function orderQtyOf(r) {
    var f = r.fields || {};
    var padded = Number(f.orderQty) || 0;
    return padded || Number(r.qty) || 0;
  }

  function modelRows(rows) {
    var by = {};
    rows.forEach(function (r) {
      var f = r.fields || {};
      var key = f.model || '—';
      var g = by[key] || (by[key] = {
        model: key, type: f.type || '', orders: 0, entered: '', left: '', openOut: false,
        gone: 0, remaining: 0, cut: 0
      });
      g.orders += 1;
      if (!g.type && f.type) g.type = f.type;
      var inD = f.inDate || r.date || '';
      var outD = f.outDate || '';
      if (inD && (!g.entered || inD < g.entered)) g.entered = inD;
      if (outD) { if (!g.left || outD > g.left) g.left = outD; g.gone += orderQtyOf(r); }
      else if (inD) { g.openOut = true; g.remaining += orderQtyOf(r); }
      g.cut += Number(f.cutQty) || 0;
    });
    return Object.keys(by).map(function (k) { return by[k]; }).sort(function (a, b) {
      return a.model.localeCompare(b.model);
    });
  }

  /* on a phone each model becomes its own card, so nothing scrolls sideways */
  function modelCard(g) {
    function line(label, value, cls) {
      return '<div class="mrow"><em>' + esc(t(label)) + '</em><b' + (cls ? ' class="' + cls + '"' : '') + '>' + esc(value) + '</b></div>';
    }
    return '<article class="mcard">' +
      '<div class="mcard-h"><b>' + esc(g.model) + '</b>' +
        (g.type ? '<span class="mtype">' + esc(t(g.type)) + '</span>' : '') + '</div>' +
      line('Entered sorting', g.entered ? formatDate(g.entered) : '—') +
      line('Left sorting', g.openOut || !g.left ? '—' : formatDate(g.left)) +
      line('Gone out', g.gone.toLocaleString('en-US')) +
      line('Remaining in sorting', g.remaining.toLocaleString('en-US')) +
      line('Cut Qty', g.cut.toLocaleString('en-US')) +
      line('Orders', String(g.orders)) +
      '</article>';
  }

  /* ------------------------------------------------------------- one order
     The order's own screen. First the cutting follow-up table: what the order
     asks for, what plus five percent works out at, and the three rows he types
     as the work moves. Then the order's spreads and the history of what was
     spread and cut. */
  function orderById(id) {
    var list = state.entries || [];
    for (var i = 0; i < list.length; i++) if (Number(list[i].id) === Number(id)) return list[i];
    return null;
  }

  /* the sizes the order was recorded in, in the order they were entered, with
     the quantity each one carries: the layings are the source, and an order
     with no layings falls back to its own size block */
  function orderSizesOf(f) {
    var out = [], by = {};
    function add(size, qty) {
      var k = String(size == null ? '' : size).trim();
      if (!k) return;
      if (!by[k]) { by[k] = { size: k, qty: 0 }; out.push(by[k]); }
      by[k].qty += Number(qty) || 0;
    }
    (f.layings || []).forEach(function (l) { (l.sizes || []).forEach(function (s) { add(s.size, s.qty); }); });
    if (!out.length) (f.orderSizes || []).forEach(function (s) { if (Number(s.qty)) add(s.size, s.qty); });
    return out;
  }

  /* The plus five percent figures are worked out on his own sheet and typed in
     by hand, so they are read from the order and never recalculated here. */
  function typedPlus5(f) {
    var out = {};
    (f.orderSizes || []).forEach(function (s) {
      var k = String(s.size == null ? '' : s.size).trim();
      if (k) out[k] = Number(s.qty) || 0;
    });
    return out;
  }

  function fuNum(map, size) { var v = map && map[size]; return Number(v) || 0; }

  /* What came in, what went out and what is left in sorting, size by size.
     The came-in numbers are the order's own typed figures, the went-out numbers
     are typed here when the sorting out date is written, and the only figure
     the site works out is what is left. */
  function sortingBlock(r) {
    var f = r.fields || {};
    var sizes = orderSizesOf(f);
    var inMap = typedPlus5(f);
    var outMap = (f.sortOut && typeof f.sortOut === 'object') ? f.sortOut : {};
    var editing = state.srtEdit === r.id;
    var inV = sizes.map(function (s) { var v = inMap[String(s.size)]; return (v == null || v === '') ? null : Number(v); });
    var outV = sizes.map(function (s) { var v = outMap[String(s.size)]; return (v == null || v === '') ? null : Number(v); });
    var leftV = sizes.map(function (s, i) { return inV[i] == null ? null : inV[i] - (outV[i] || 0); });
    /* the spreads he recorded on the order, and how many of them left sorting */
    var spreadsIn = (Array.isArray(f.layings) ? f.layings.length : 0);
    var spreadsOut = (f.sortOutSpreads == null || f.sortOutSpreads === '') ? null : Number(f.sortOutSpreads);
    var spreadsLeft = spreadsOut == null ? spreadsIn : spreadsIn - spreadsOut;
    function sum(list) { return list.reduce(function (n, v) { return n + (v == null ? 0 : v); }, 0); }
    function line(label, vals, cls, inputs) {
      return '<tr' + (cls ? ' class="' + cls + '"' : '') + '><th class="fulab">' + esc(t(label)) + '</th>' +
        sizes.map(function (s, i) {
          if (inputs) {
            return '<td><input class="fuin srtin" inputmode="numeric" data-size="' + esc(s.size) +
              '" value="' + (outV[i] == null ? '' : outV[i]) + '" aria-label="' + esc(label + ' ' + s.size) + '"></td>';
          }
          if (vals[i] == null) return '<td><i class="fudash">—</i></td>';
          return '<td>' + esc(String(vals[i])) + '</td>';
        }).join('') +
        '<td class="futot">' + esc(String(sum(vals))) + '</td></tr>';
    }
    return '<section class="card pad rise srt">' +
      '<div class="phead"><h2>' + esc(t('Sorting')) + '</h2>' +
        '<span class="sub">' + esc(t('What came in, what went out, and what is left in sorting, size by size.')) +
          (f.outDate ? ' · ' + esc(t('Sorting Out Date')) + ' ' + esc(isoToTyped(f.outDate)) : '') + '</span>' +
        '<div class="spacer"></div>' +
        '<button class="btn srtprint" type="button" id="srtPrint">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' +
            '<path d="M7 9V4h10v5"/><path d="M7 18H5.5A1.5 1.5 0 0 1 4 16.5v-5A1.5 1.5 0 0 1 5.5 10h13a1.5 1.5 0 0 1 1.5 1.5v5A1.5 1.5 0 0 1 18.5 18H17"/>' +
            '<path d="M7 14h10v6H7z"/></svg>' +
          '<span>' + esc(t('Print')) + '</span></button>' +
        (editing
          ? '<button class="btn pri" type="button" id="srtSave">' + esc(t('Save')) + '</button>' +
            '<button class="btn" type="button" id="srtCancel">' + esc(t('Cancel')) + '</button>'
          : '<button class="btn" type="button" id="srtEdit">' + esc(t('Edit the numbers')) + '</button>') +
      '</div>' +
      (editing
        ? '<div class="fgrid srtform">' +
            fldInput('srtOut', 'Sorting Out Date', 'text', isoToTyped(f.outDate || ''),
              'inputmode="numeric" placeholder="12-12-2026" autocomplete="off" spellcheck="false" maxlength="10"') +
            fldInput('srtSpreads', 'Spreads that went out', 'number', f.sortOutSpreads == null ? '' : String(f.sortOutSpreads)) +
          '</div><span class="hint" id="srtNote"></span>'
        : '') +
      '<div class="srtgrid">' +
        '<div class="srtc"><em>' + esc(t('Spreads in')) + '</em><b>' + esc(String(spreadsIn)) + '</b></div>' +
        '<div class="srtc"><em>' + esc(t('Spreads out')) + '</em><b>' +
          (spreadsOut == null ? '<i class="fudash">—</i>' : esc(String(spreadsOut))) + '</b></div>' +
        '<div class="srtc srtleft"><em>' + esc(t('Spreads left')) + '</em><b>' + esc(String(spreadsLeft)) + '</b></div>' +
      '</div>' +
      (sizes.length
        ? '<div class="fuwrap"><table class="futab srtab"><thead><tr><th class="fulab">' + esc(t('Sorting')) + '</th>' +
            sizes.map(function (s) { return '<th>' + esc(s.size) + '</th>'; }).join('') +
            '<th class="futot">' + esc(t('Total')) + '</th></tr></thead><tbody>' +
            line('Came in', inV, 'req') +
            line('Went out', outV, 'srtout', editing) +
            line('Left in sorting', leftV, 'srtleft') +
          '</tbody></table></div>'
        : '<div class="note">' + esc(t('This order has no sizes recorded yet.')) + '</div>') +
    '</section>';
  }

  function wireSorting(r) {
    if ($('srtPrint')) $('srtPrint').addEventListener('click', function () { printSorting(r); });
    if ($('srtEdit')) $('srtEdit').addEventListener('click', function () { state.srtEdit = r.id; renderOrder(); });
    if ($('srtCancel')) $('srtCancel').addEventListener('click', function () { state.srtEdit = null; renderOrder(); });
    if ($('srtSave')) $('srtSave').addEventListener('click', function () { saveSorting(r); });
  }

  /* The sorting block printed on its own, in the site's own colours: the sheet
     is a copy of the block with the print styles keeping the dark background. */
  function printSorting(r) {
    var live = document.querySelector('#page .srt');
    var sheet = $('srtSheet');
    if (!live || !sheet) return;
    var copy = live.cloneNode(true);
    Array.prototype.forEach.call(copy.querySelectorAll('.phead .btn'), function (b) { b.remove(); });
    Array.prototype.forEach.call(copy.querySelectorAll('.hint'), function (b) { b.remove(); });
    sheet.innerHTML = '';
    sheet.appendChild(copy);
    document.body.classList.add('printing-srt');
    var done = function () {
      document.body.classList.remove('printing-srt');
      sheet.innerHTML = '';
      window.removeEventListener('afterprint', done);
    };
    window.addEventListener('afterprint', done);
    setTimeout(function () {
      window.print();
      setTimeout(done, 800);
    }, 60);
  }

  function saveSorting(r) {
    var btn = $('srtSave');
    var note = $('srtNote');
    var raw = String(($('srtOut') || {}).value || '').trim();
    var iso = raw ? dateToISO(raw) : '';
    if (raw && !iso) { if (note) note.textContent = t('Write the date like 12-12-2026.'); return; }
    var out = {};
    document.querySelectorAll('.srtin').forEach(function (el) {
      var v = String(el.value || '').trim();
      if (v !== '') out[el.getAttribute('data-size')] = v;
    });
    var spreads = String(($('srtSpreads') || {}).value || '').trim();
    if (btn) btn.disabled = true;
    if (note) note.textContent = '';
    api('/api/entries/' + r.id + '/sorting', { method: 'POST', body: { outDate: iso, out: out, outSpreads: spreads } })
      .then(function (data) {
        var entry = data && data.entry;
        var list = state.entries || [];
        for (var i = 0; i < list.length; i++) if (Number(list[i].id) === Number(r.id)) list[i] = entry;
        state.srtEdit = null;
        toast(t('Saved'));
        renderOrder();
      })
      .catch(function (err) {
        if (btn) btn.disabled = false;
        if (note) note.textContent = err.message;
        if (err.status === 401) leaveApp(err.message);
      });
  }

  function renderOrder() {
    var page = $('page');
    var r = orderById(state.orderId);
    if (!r) {
      /* a reload lands here with nothing loaded yet */
      if (!state.entries) {
        page.innerHTML = '<div class="note" style="padding:18px 0">' + esc(t('Loading')) + '</div>';
        api('/api/entries?scope=' + (state.user && state.user.admin ? 'all' : 'mine')).then(function (data) {
          state.entries = data.entries || [];
          renderOrder();
        }).catch(function (err) { page.innerHTML = '<div class="gate-err">' + esc(err.message) + '</div>'; });
        return;
      }
      page.innerHTML = '<div class="card pad">' + emptyCard(t('That order is not here.'), '') + '</div>';
      return;
    }
    var f = r.fields || {};
    var sizes = orderSizesOf(f);
    var fu = f.followup || {};
    var cut = fu.cut || {}, printing = fu.printing || {}, sewing = fu.sewing || {};
    var editing = Number(state.fuEdit) === Number(r.id);

    function total(list, fn) { return list.reduce(function (n, s) { return n + fn(s); }, 0); }
    var req = sizes.map(function (s) { return s.qty; });
    var p5map = typedPlus5(f);
    var p5 = sizes.map(function (s) { return p5map[String(s.size)] == null ? null : p5map[String(s.size)]; });

    function head() {
      return '<tr><th class="fulab">' + esc(t('Stage')) + '</th>' +
        sizes.map(function (s) { return '<th>' + esc(s.size) + '</th>'; }).join('') +
        '<th class="futot">' + esc(t('Total')) + '</th></tr>';
    }
    function row(label, vals, cls, typed, rowKey, zeroIsNumber) {
      return '<tr' + (cls ? ' class="' + cls + '"' : '') + '><th class="fulab">' + esc(t(label)) + '</th>' +
        sizes.map(function (s, i) {
          if (vals[i] == null) return '<td><i class="fudash">—</i></td>';
          if (typed && editing) {
            return '<td><input class="fuin" inputmode="numeric" data-row="' + rowKey + '" data-size="' + esc(s.size) +
              '" value="' + (vals[i] ? vals[i] : '') + '" aria-label="' + esc(label + ' ' + s.size) + '"></td>';
          }
          if (vals[i] === 0 && zeroIsNumber) return '<td>0</td>';
          return '<td>' + (vals[i] ? esc(String(vals[i])) : '<i class="fudash">—</i>') + '</td>';
        }).join('') +
        '<td class="futot">' + esc(String(vals.reduce(function (n, v) { return n + (v == null ? 0 : v); }, 0))) + '</td></tr>';
    }
    var cutV = sizes.map(function (s) { return fuNum(cut, s.size); });
    var printV = sizes.map(function (s) { return fuNum(printing, s.size); });
    var sewV = sizes.map(function (s) { return fuNum(sewing, s.size); });

    page.innerHTML =
      '<div class="ocard-head rise">' +
        '<button class="btn" type="button" id="ordBack">' + esc(t('Back')) + '</button>' +
        (may('edit') ? '<button class="btn" type="button" id="ordEdit">' + esc(t('Edit the order')) + '</button>' : '') +
        '<div class="ocard-title"><b>' + esc(f.po || '—') + '</b>' +
          '<span>' + esc(f.model || '') + (f.colour ? ' · ' + esc(f.colour) : '') + (f.type ? ' · ' + esc(t(f.type)) : '') + '</span></div>' +
      '</div>' +

      /* the print button sits at the top of the sheet he fills in by hand */
      '<div class="printrow rise">' +
        '<button class="btn pri printnow" type="button" data-print="' + esc(r.id) + '">' +
          '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' +
            '<path d="M7 9V4h10v5"/><path d="M7 18H5.5A1.5 1.5 0 0 1 4 16.5v-5A1.5 1.5 0 0 1 5.5 10h13a1.5 1.5 0 0 1 1.5 1.5v5A1.5 1.5 0 0 1 18.5 18H17"/>' +
            '<path d="M7 14h10v6H7z"/></svg>' +
          '<span>' + esc(t('Print the receipt')) + '</span></button>' +
        '<span class="hint">' + esc(t('Prints the receipt on its own, the same sheet as the paper.')) + '</span>' +
      '</div>' +

      sortingBlock(r) +

      '<section class="card pad rise fut">' +
        '<div class="phead"><h2>' + esc(t('Cutting follow-up')) + '</h2>' +
          '<span class="sub">' + esc(t('Required, plus five percent, and what was actually cut, printed and sewn.')) + '</span>' +
          '<div class="spacer"></div>' +
          (editing
            ? '<button class="btn pri" type="button" id="fuSave">' + esc(t('Save')) + '</button>' +
              '<button class="btn" type="button" id="fuCancel">' + esc(t('Cancel')) + '</button>'
            : '<button class="btn" type="button" id="fuEdit">' + esc(t('Edit the numbers')) + '</button>') +
        '</div>' +
        (sizes.length
          ? '<div class="fuwrap"><table class="futab"><thead>' + head() + '</thead><tbody>' +
              row('Required quantity', req, 'req') +
              row('Order Qty +5%', p5, 'p5') +
              row('Actually cut', cutV, '', true, 'cut') +
              row('Printing Qty', printV, '', true, 'printing') +
              row('Sewing Qty', sewV, '', true, 'sewing') +
            '</tbody></table></div>'
          : '<div class="note">' + esc(t('This order has no sizes recorded yet.')) + '</div>') +
        '<span class="hint" id="fuNote"></span>' +
      '</section>' +

      (SPREAD_HIDDEN
        ? ''
        : '<section class="card pad rise fut">' +
            '<div class="phead"><h2>' + esc(t('Spreads')) + '</h2>' +
              '<span class="sub">' + esc(t('Each spread, its ratio per size, and what is left of the order.')) + '</span></div>' +
            '<div id="spreadsBody"></div>' +
          '</section>');
    applyI18n(page);

    if ($('ordBack')) $('ordBack').addEventListener('click', function () { location.hash = '#orders'; });
    if ($('ordEdit')) $('ordEdit').addEventListener('click', function () { startEditEntry(r.id); });
    if ($('fuEdit')) $('fuEdit').addEventListener('click', function () { state.fuEdit = r.id; renderOrder(); });
    if ($('fuCancel')) $('fuCancel').addEventListener('click', function () { state.fuEdit = null; renderOrder(); });
    if ($('fuSave')) $('fuSave').addEventListener('click', function () { saveFollowup(r); });
    wireSorting(r);
    drawSpreads(r);
  }

  /* every size of the three typed rows is written in one go */
  function saveFollowup(r) {
    var btn = $('fuSave');
    var note = $('fuNote');
    var maps = { cut: {}, printing: {}, sewing: {} };
    var inputs = document.querySelectorAll('.fuin');
    for (var i = 0; i < inputs.length; i++) {
      var el = inputs[i];
      var row = el.getAttribute('data-row');
      var size = el.getAttribute('data-size');
      var v = String(el.value || '').trim();
      if (v === '') continue;
      var n = Number(v);
      if (!isFinite(n) || n < 0) {
        if (note) note.textContent = t('Every quantity has to be a number, and none of them can be below zero.');
        el.focus();
        return;
      }
      maps[row][size] = Math.round(n);
    }
    if (btn) btn.disabled = true;
    if (note) note.textContent = '';
    api('/api/entries/' + r.id + '/followup', { method: 'POST', body: maps }).then(function (data) {
      var entry = data && data.entry;
      var list = state.entries || [];
      for (var j = 0; j < list.length; j++) if (Number(list[j].id) === Number(r.id)) list[j] = entry;
      state.fuEdit = null;
      toast(t('Saved'));
      renderOrder();
    }).catch(function (err) {
      if (btn) btn.disabled = false;
      if (note) note.textContent = err.message;
      if (err.status === 401) leaveApp(err.message);
    });
  }

  /* --------------------------------------------------------------- spreads
     Each spread of the order: its cut-number range, marker, cloth type, layers,
     length, width and overlap, its ratio per size, and what is left of the
     order once every spread's cutting is taken off the plus five percent. */
  function spreadsOf(entryId) {
    var all = state.spreads || {};
    return all[String(entryId)] || null;
  }

  function loadSpreads(entryId, then) {
    api('/api/entries/' + entryId + '/spreads').then(function (d) {
      state.spreads = state.spreads || {};
      state.spreads[String(entryId)] = d.spreads || [];
      if (then) then();
    }).catch(function (err) {
      state.spreads = state.spreads || {};
      state.spreads[String(entryId)] = [];
      state.spreadErr = err.message;
      if (then) then();
    });
  }

  function cutRange(s) {
    if (s.cut_from == null && s.cut_to == null) return '';
    return (s.cut_from == null ? '' : s.cut_from) + '-' + (s.cut_to == null ? '' : s.cut_to);
  }

  function spreadCard(s, sizes, p5) {
    var ratio = s.ratio || {};
    var cutSum = sizes.reduce(function (n, x) { return n + (Number(ratio[x.size]) || 0) * s.layers; }, 0);
    var meta = [];
    if (cutRange(s)) meta.push(t('Cut') + ' ' + cutRange(s));
    if (s.marker) meta.push(s.marker);
    if (s.len_m) meta.push(s.len_m + ' m');
    if (s.width) meta.push(s.width + ' m ' + t('wide'));
    if (s.overlap) meta.push(t('overlap') + ' ' + s.overlap);
    return '<article class="spcard" data-sp="' + esc(s.id) + '">' +
      '<div class="spcard-h"><b>' + esc(t('Spread')) + ' ' + esc(s.number) + '</b>' +
        (s.kind ? '<span class="spkind">' + esc(s.kind) + '</span>' : '') +
        '<span class="spmeta">' + esc(meta.join(' · ')) + '</span>' +
        '<button class="btn" type="button" data-spedit="' + esc(s.id) + '">' + esc(t('Edit')) + '</button>' +
        '<button class="btn" type="button" data-spdel="' + esc(s.id) + '">' + esc(t('Delete')) + '</button>' +
      '</div>' +
      '<div class="spprog"><span>' + esc(t('Spread')) + ' <b>' + s.spread_done + ' / ' + s.layers + '</b> ' + esc(t('layers')) + '</span>' +
        '<span>' + esc(t('Cut')) + ' <b>' + s.cut_done + ' / ' + s.layers + '</b></span>' +
        '<span>' + esc(t('Ratio total')) + ' <b>' + cutSum.toLocaleString('en-US') + '</b></span></div>' +
      (sizes.length
        ? '<div class="sptwrap"><table class="sptab"><thead><tr><th class="fulab">' + esc(t('Size')) + '</th>' +
            sizes.map(function (x) { return '<th>' + esc(x.size) + '</th>'; }).join('') + '</tr></thead><tbody>' +
            '<tr><th class="fulab">' + esc(t('Ratio')) + '</th>' +
              sizes.map(function (x) {
                return '<td><input class="fuin sratio" inputmode="numeric" data-sp="' + esc(s.id) + '" data-size="' + esc(x.size) +
                  '" value="' + (ratio[x.size] ? ratio[x.size] : '') + '" aria-label="' + esc(t('Ratio') + ' ' + x.size) + '"></td>';
              }).join('') + '</tr>' +
            '<tr><th class="fulab">' + esc(t('Cutting')) + '</th>' +
              sizes.map(function (x) { return '<td>' + ((Number(ratio[x.size]) || 0) * s.layers || '—') + '</td>'; }).join('') + '</tr>' +
            '<tr><th class="fulab">' + esc(t('Remaining')) + '</th>' +
              sizes.map(function (x, i) {
                if (p5[i] == null) return '<td><i class="fudash">—</i></td>';
                return '<td>' + (p5[i] - (Number(ratio[x.size]) || 0) * s.layers) + '</td>';
              }).join('') + '</tr>' +
            '</tbody></table></div>' +
            '<div class="spsave"><button class="btn" type="button" data-spratio="' + esc(s.id) + '">' + esc(t('Save ratio')) + '</button></div>'
        : '') +
      '</article>';
  }

  function spreadForm(s) {
    var v = s || {};
    return '<div class="spform" id="spForm" data-id="' + esc(v.id || '') + '">' +
      '<div class="fgrid">' +
        fldInput('spNumber', 'Spread number', 'number', v.number == null ? '' : v.number) +
        fldInput('spFrom', 'Cut from', 'number', v.cut_from == null ? '' : v.cut_from) +
        fldInput('spTo', 'Cut to', 'number', v.cut_to == null ? '' : v.cut_to) +
        fldInput('spMarker', 'Marker', 'text', v.marker || '') +
        fldSelect('spKind', 'Type', ['BODY', 'RIB', 'SUP', 'KOM', 'TELA', 'OTHER'], '', v.kind || '') +
        fldInput('spLayers', 'Layers', 'number', v.layers ? v.layers : '') +
        fldInput('spLen', 'Length (m)', 'text', v.len_m == null ? '' : v.len_m) +
        fldInput('spWidth', 'Width (m)', 'text', v.width == null ? '' : v.width) +
        fldInput('spOverlap', 'Overlap', 'text', v.overlap == null ? '' : v.overlap) +
      '</div>' +
      '<div class="spsave">' +
        '<button class="btn pri" type="button" id="spSave">' + esc(t(v.id ? 'Save spread' : 'Add spread')) + '</button>' +
        (v.id ? '<button class="btn" type="button" id="spCancel">' + esc(t('Cancel')) + '</button>' : '') +
        '<span class="note" id="spNote"></span></div>' +
      '</div>';
  }

  function drawSpreads(r) {
    var box = $('spreadsBody');
    if (!box) return;
    var f = r.fields || {};
    var sizes = orderSizesOf(f);
    var p5map = typedPlus5(f);
    var p5 = sizes.map(function (s) { return p5map[String(s.size)] == null ? null : p5map[String(s.size)]; });
    var list = spreadsOf(r.id);
    if (list === null) {
      box.innerHTML = '<div class="note">' + esc(t('Loading')) + '</div>';
      loadSpreads(r.id, function () { drawSpreads(r); });
      return;
    }
    box.innerHTML = (list.length
        ? '<div class="splist">' + list.map(function (s) { return spreadCard(s, sizes, p5); }).join('') + '</div>'
        : '<div class="note">' + esc(t('No spreads recorded on this order yet.')) + '</div>') +
      spreadForm(state.spEdit && Number(state.spEdit.entry) === Number(r.id) ? state.spEdit : null);
    applyI18n(box);

    if ($('spSave')) $('spSave').addEventListener('click', function () { saveSpread(r); });
    if ($('spCancel')) $('spCancel').addEventListener('click', function () { state.spEdit = null; drawSpreads(r); });
    box.addEventListener('click', function (ev) {
      var ed = ev.target.closest('[data-spedit]');
      if (ed) {
        var id = Number(ed.getAttribute('data-spedit'));
        var s = (list || []).filter(function (x) { return Number(x.id) === id; })[0];
        state.spEdit = s ? Object.assign({ entry: r.id }, s) : null;
        drawSpreads(r);
        return;
      }
      var del = ev.target.closest('[data-spdel]');
      if (del) {
        var sid = del.getAttribute('data-spdel');
        if (!confirm(t('Delete this spread?'))) return;
        api('/api/spreads/' + sid, { method: 'DELETE' }).then(function () {
          delete state.spreads[String(r.id)];
          drawSpreads(r);
        }).catch(function (err) { toast(err.message); });
        return;
      }
      var sr = ev.target.closest('[data-spratio]');
      if (sr) {
        var spid = sr.getAttribute('data-spratio');
        var ratio = {};
        var ins = box.querySelectorAll('.sratio[data-sp="' + spid + '"]');
        for (var i = 0; i < ins.length; i++) {
          var val = String(ins[i].value || '').trim();
          if (val === '') continue;
          ratio[ins[i].getAttribute('data-size')] = Number(val) || 0;
        }
        api('/api/spreads/' + spid, { method: 'PATCH', body: { ratio: ratio } }).then(function () {
          toast(t('Saved'));
          delete state.spreads[String(r.id)];
          drawSpreads(r);
        }).catch(function (err) { toast(err.message); });
      }
    });
  }

  function saveSpread(r) {
    var note = $('spNote');
    var id = $('spForm') ? $('spForm').getAttribute('data-id') : '';
    var body = {
      number: $('spNumber').value, cut_from: $('spFrom').value, cut_to: $('spTo').value,
      marker: $('spMarker').value, kind: $('spKind').value, layers: $('spLayers').value,
      len_m: $('spLen').value, width: $('spWidth').value, overlap: $('spOverlap').value
    };
    if (String(body.number).trim() === '') { if (note) note.textContent = t('A spread needs a number.'); return; }
    var btn = $('spSave');
    if (btn) btn.disabled = true;
    if (note) note.textContent = '';
    var req = id
      ? api('/api/spreads/' + id, { method: 'PATCH', body: body })
      : api('/api/entries/' + r.id + '/spreads', { method: 'POST', body: body });
    req.then(function () {
      state.spEdit = null;
      delete state.spreads[String(r.id)];
      toast(t('Saved'));
      drawSpreads(r);
    }).catch(function (err) {
      if (btn) btn.disabled = false;
      if (note) note.textContent = err.message;
      if (err.status === 401) leaveApp(err.message);
    });
  }

  /* ------------------------------------------- spreading and cutting screen
     One page, two tabs, the same form on both: type the spread code (the
     spread number, or the spread number with a cut suffix), pick it from the
     list under the box, then say how many layers, on which table and by whom. */
  var SCREEN_TABS = [
    { id: 'spread', label: 'Record spreading' },
    { id: 'cut', label: 'Record cutting' }
  ];

  function spreadTab() { return state.scTab === 'cut' ? 'cut' : 'spread'; }

  function renderSpreadScreen() {
    var page = $('page');
    var tab = spreadTab();
    page.innerHTML =
      '<section class="card pad rise scsec">' +
        '<div class="phead"><h2>' + esc(t('Spreading and cutting')) + '</h2>' +
          '<span class="sub">' + esc(t('Type the spread code, then say how many layers were done.')) + '</span></div>' +
        '<div class="seg sctabs" id="scTabs">' +
          SCREEN_TABS.map(function (x) {
            return '<button type="button" data-tab="' + x.id + '"' + (x.id === tab ? ' class="on"' : '') + '>' + esc(t(x.label)) + '</button>';
          }).join('') +
        '</div>' +
        '<label class="fld sccode"><span>' + esc(t('Spread code')) + '</span>' +
          '<input id="scCode" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="' +
            esc(t('12 or 12-cut')) + '"></label>' +
        '<div class="scmsg" id="scMsg" hidden></div>' +
        '<div id="scPick"></div>' +
        '<div id="scCard"></div>' +
      '</section>';
    applyI18n(page);

    $('scTabs').addEventListener('click', function (ev) {
      var b = ev.target.closest('button[data-tab]');
      if (!b) return;
      state.scTab = b.getAttribute('data-tab');
      state.scSpread = null;
      renderSpreadScreen();
    });
    var box = $('scCode');
    if (box) {
      box.addEventListener('input', function () { resolveSpread(this.value); });
      box.focus();
    }
    drawSpreadPick();
    if (state.scSpread) drawSpreadCard(state.scSpread);
  }

  function scMsg(text, cls) {
    var m = $('scMsg');
    if (!m) return;
    if (!text) { m.hidden = true; m.textContent = ''; m.className = 'scmsg'; return; }
    m.hidden = false;
    m.textContent = text;
    m.className = 'scmsg' + (cls ? ' ' + cls : '');
  }

  /* the spreads to pick from, under the code box */
  function drawSpreadPick() {
    var box = $('scPick');
    if (!box) return;
    var list = state.scList;
    if (!list) {
      box.innerHTML = '';
      api('/api/spreads').then(function (d) {
        state.scList = d.spreads || [];
        drawSpreadPick();
      }).catch(function () { state.scList = []; });
      return;
    }
    if (!list.length) { box.innerHTML = ''; return; }
    box.innerHTML = '<div class="scpicks">' + list.map(function (s) {
      return '<button type="button" class="scpick" data-code="' + esc(s.number) + '">' +
        '<b>' + esc(t('Spread')) + ' ' + esc(s.number) + '</b>' +
        '<span>' + esc(s.po || '') + (s.model ? ' · ' + esc(s.model) : '') + (s.kind ? ' · ' + esc(s.kind) : '') + '</span>' +
        '<em>' + s.spread_done + ' / ' + s.layers + '</em></button>';
    }).join('') + '</div>';
    box.querySelectorAll('.scpick').forEach(function (b) {
      b.addEventListener('click', function () {
        var c = $('scCode');
        if (c) c.value = b.getAttribute('data-code') + (spreadTab() === 'cut' ? '-cut' : '');
        resolveSpread(c ? c.value : '');
      });
    });
  }

  var scTimer = null, scSeq = 0;
  function resolveSpread(raw) {
    var code = String(raw || '').trim();
    state.scSpread = null;
    var card = $('scCard');
    if (card) card.innerHTML = '';
    if (!code) { scMsg(''); return; }
    var seq = ++scSeq;
    if (scTimer) clearTimeout(scTimer);
    scTimer = setTimeout(function () {
      api('/api/spread-lookup?code=' + encodeURIComponent(code)).then(function (d) {
        if (seq !== scSeq) return;
        scMsg('');
        state.scSpread = d;
        drawSpreadCard(d);
      }).catch(function (err) {
        if (seq !== scSeq) return;
        scMsg(err.message, 'bad');
      });
    }, 220);
  }

  function drawSpreadCard(d) {
    var card = $('scCard');
    if (!card) return;
    var s = d.spread, o = d.order || {};
    var tab = spreadTab();
    var done = tab === 'cut' ? s.cut_done : s.spread_done;
    var left = Math.max(0, (s.layers || 0) - done);
    var blocked = tab === 'cut' && !s.spread_done;
    card.innerHTML =
      '<div class="sccard">' +
        '<div class="sccard-h"><b>' + esc(t('Spread')) + ' ' + esc(s.number) + '</b>' +
          (s.kind ? '<span class="spkind">' + esc(s.kind) + '</span>' : '') +
          '<span class="scmeta">' + esc(o.po || '') + (o.model ? ' · ' + esc(o.model) : '') + (o.colour ? ' · ' + esc(o.colour) : '') + '</span></div>' +
        '<div class="spprog"><span>' + esc(t('Spread')) + ' <b>' + s.spread_done + ' / ' + s.layers + '</b></span>' +
          '<span>' + esc(t('Cut')) + ' <b>' + s.cut_done + ' / ' + s.layers + '</b></span></div>' +
        (blocked
          ? '<div class="scmsg bad">' + esc(t('Spread') + ' ' + s.number + ' ' + t('has not been spread yet, so it cannot be cut.')) + '</div>'
          : '') +
        '<div class="fgrid">' +
          fldInput('scLayers', 'Layers done', 'number', left ? String(left) : '') +
          fldInput('scTable', 'Table number', 'text', '') +
          fldInput('scWorker', 'Worker name', 'text', '') +
        '</div>' +
        '<div class="spsave">' +
          '<button class="btn pri" type="button" id="scSave"' + (blocked ? ' disabled' : '') + '>' + esc(t('Save')) + '</button>' +
          '<span class="note" id="scNote"></span></div>' +
      '</div>';
    applyI18n(card);
    if ($('scSave')) $('scSave').addEventListener('click', function () { saveSpreadRecord(d); });
    var w = $('scWorker');
    if (w && state.user) w.value = state.user.name || '';
  }

  function saveSpreadRecord(d) {
    var note = $('scNote'), btn = $('scSave');
    var layers = $('scLayers') ? $('scLayers').value : '';
    var worker = $('scWorker') ? $('scWorker').value : '';
    var tableNo = $('scTable') ? $('scTable').value : '';
    if (String(worker).trim() === '') { if (note) note.textContent = t('Write the name of the person who did it.'); return; }
    if (String(layers).trim() === '' || Number(layers) <= 0) { if (note) note.textContent = t('Write how many layers.'); return; }
    if (btn) btn.disabled = true;
    if (note) note.textContent = '';
    api('/api/spreads/' + d.spread.id + '/records', {
      method: 'POST',
      body: { kind: spreadTab(), layers: layers, worker: worker, table_no: tableNo }
    }).then(function () {
      toast(t('Saved'));
      state.scList = null;
      var code = $('scCode') ? $('scCode').value : '';
      resolveSpread(code);
    }).catch(function (err) {
      if (btn) btn.disabled = false;
      if (note) note.textContent = err.message;
      if (err.status === 401) leaveApp(err.message);
    });
  }
  function renderModels() {
    var page = $('page');
    page.innerHTML = '<div id="modelsBody"><div class="note" style="padding:18px 0">' + esc(t('Loading')) + '</div></div>';
    var scope = state.user && state.user.admin ? 'all' : 'mine';
    api('/api/entries?scope=' + scope).then(function (data) {
      var rows = data.entries || [];
      state.entries = rows;
      var list = modelRows(rows);
      var body = $('modelsBody');
      if (!body) return;
      if (!list.length) {
        body.innerHTML = '<div class="card pad">' + emptyCard(t('Nothing here yet'), t('Your entries will appear here as you add them.')) + '</div>';
        return;
      }
      var head = '<tr><th>' + esc(t('Model')) + '</th><th>' + esc(t('Type')) + '</th>' +
        '<th>' + esc(t('Entered sorting')) + '</th><th>' + esc(t('Left sorting')) + '</th>' +
        '<th class="num">' + esc(t('Gone out')) + '</th>' +
        '<th class="num">' + esc(t('Remaining in sorting')) + '</th>' +
        '<th class="num">' + esc(t('Cut Qty')) + '</th>' +
        '<th class="num">' + esc(t('Orders')) + '</th></tr>';
      var tb = list.map(function (g) {
        return '<tr>' +
          '<td class="cellname">' + esc(g.model) + '</td>' +
          '<td>' + esc(g.type) + '</td>' +
          '<td>' + esc(g.entered ? formatDate(g.entered) : '—') + '</td>' +
          '<td>' + esc(g.openOut || !g.left ? '—' : formatDate(g.left)) + '</td>' +
          '<td class="num">' + esc(g.gone.toLocaleString('en-US')) + '</td>' +
          '<td class="num">' + esc(g.remaining.toLocaleString('en-US')) + '</td>' +
          '<td class="num muted">' + esc(g.cut.toLocaleString('en-US')) + '</td>' +
          '<td class="num muted">' + esc(String(g.orders)) + '</td>' +
          '</tr>';
      }).join('');
      body.innerHTML = '<section class="card pad rise">' +
        '<div class="phead"><h2>' + esc(t('Models')) + '</h2><span class="sub">' + list.length + '</span></div>' +
        '<div class="tbwrap mtbwrap"><table class="tb"><thead>' + head + '</thead><tbody>' + tb + '</tbody></table></div>' +
        '<div class="mcards">' + list.map(modelCard).join('') + '</div>' +
        '</section>';
      applyI18n(body);
    }).catch(function (err) {
      var body = $('modelsBody');
      if (body) body.innerHTML = '<div class="gate-err">' + esc(err.message) + '</div>';
      if (err.status === 401) leaveApp(err.message);
    });
  }

  /* ----------------------------------------------------------------- home */


  function renderHome() {
    var page = $('page');
    page.innerHTML = '<div id="homeBody"><div class="note" style="padding:18px 0">' + esc(t('Loading')) + '</div></div>';
    var scope = state.user && state.user.admin ? 'all' : 'mine';
    api('/api/entries?scope=' + scope).then(function (data) {
      var rows = data.entries || [];
      state.entries = rows;
      var qty = rows.reduce(function (n, r) { return n + (Number(r.qty) || 0); }, 0);
      var full = rows.filter(function (r) { return statusOf(r) === 'full'; }).length;
      var part = rows.filter(function (r) { return statusOf(r) === 'partial'; }).length;
      var body = $('homeBody');
      if (!body) return;
      body.innerHTML =
        '<div class="kpirow">' +
          kpi('Orders', rows.length.toLocaleString('en-US')) +
          kpi('Quantity', qty.toLocaleString('en-US')) +
          kpi('Fully cut', full.toLocaleString('en-US')) +
          kpi('Partial', part.toLocaleString('en-US')) +
        '</div>' +
        '<div class="phead" style="margin-top:6px"><h2>' + esc(t('Latest orders')) + '</h2>' +
          '<span class="sub">' + rows.length + '</span></div>' +
        '<div class="cards">' + (rows.slice(0, 6).map(orderCard).join('') || '<div class="card pad">' + emptyCard(t('Nothing here yet'), t('Your entries will appear here as you add them.')) + '</div>') + '</div>';
      applyI18n(body);
    }).catch(function (err) {
      var body = $('homeBody');
      if (body) body.innerHTML = '<div class="gate-err">' + esc(err.message) + '</div>';
      if (err.status === 401) leaveApp(err.message);
    });
  }

  function kpi(label, value) {
    return '<div class="card pad kpic"><em>' + esc(t(label)) + '</em><b>' + esc(value) + '</b></div>';
  }

  /* --------------------------------------------------------------- admin */

  function renderAll() {
    if (!state.user || !state.user.admin) return setView('mine');
    var page = $('page');
    page.innerHTML =
      '<section class="card pad rise">' +
        '<div class="phead"><h2>' + esc(t('All entries')) + '</h2></div>' +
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
        '<div class="phead"><h2>' + esc(t('People')) + '</h2></div>' +
        '<div id="peopleBody"><div class="note" style="padding:18px 0">' + esc(t('Loading')) + '</div></div>' +
      '</section>';
    applyI18n(page);
    api('/api/people').then(function (data) {
      var body = $('peopleBody');
      var rows = data.people || [];
      if (!body) return;
      rows.forEach(function (p) { state.photos[String(p.id)] = p; });
      var head = '<tr><th>' + esc(t('Name')) + '</th><th>' + esc(t('Code')) + '</th>' +
        '<th class="num">' + esc(t('Entries')) + '</th><th class="num">' + esc(t('Quantity')) + '</th>' +
        '<th>' + esc(t('Last entry')) + '</th><th></th></tr>';
      var html = rows.map(function (p) {
        var self = state.user && Number(state.user.id) === Number(p.id);
        var pending = p.approved === false;
        var badge = pending ? t('Pending') : p.owner ? t('Owner') : p.admin ? t('Admin') : t('Data entry');
        var canRole = state.user && state.user.owner && !p.owner && !self;
        return '<tr>' +
          '<td class="cellname"><span class="whoin">' + avatarHTML(p, 's24') + '<span>' + esc(p.name) + '</span>' +
            '<em class="rolebadge' + (p.owner ? ' own' : p.admin ? ' adm' : '') + (pending ? ' pend' : '') + '">' + esc(badge) + '</em></span></td>' +
          '<td class="cellname">' + esc(p.code) + '</td>' +
          '<td class="num">' + esc(String(p.entries)) + '</td>' +
          '<td class="num">' + esc(String(p.qty)) + '</td>' +
          '<td class="muted">' + esc(p.last_entry ? formatDate(p.last_entry) : '—') + '</td>' +
          '<td class="rowact">' +
            (pending
              ? '<button class="btn okbtn" type="button" data-approve="' + esc(p.id) + '">' + esc(t('Approve')) + '</button>' +
                '<button class="btn" type="button" data-reject="' + esc(p.id) + '">' + esc(t('Reject')) + '</button>'
              : '') +
            (!p.owner && !pending
              ? '<button class="btn permbtn" type="button" data-perm-for="' + esc(p.id) + '" aria-expanded="false">' + esc(t('Permissions')) + '</button>'
              : '') +
            (canRole
              ? '<select class="rolesel" data-role-for="' + esc(p.id) + '" aria-label="' + esc(t('Role')) + '">' +
                  '<option value="user"' + (p.admin ? '' : ' selected') + '>' + esc(t('Data entry')) + '</option>' +
                  '<option value="admin"' + (p.admin ? ' selected' : '') + '>' + esc(t('Admin')) + '</option>' +
                '</select>'
              : '') +
            (self
              ? '<span class="muted">' + esc(t('You')) + '</span>'
              : (!p.owner && (state.user.owner || !p.admin))
                ? '<button class="btn" type="button" data-reset="' + esc(p.id) + '">' + esc(t('Reset password')) + '</button>'
                : '<span class="muted">' + esc(p.owner ? t('Owner') : t('Admin')) + '</span>') +
          '</td>' +
          '</tr>';
      }).join('');
      body.innerHTML = '<div class="tbwrap"><table class="tb"><thead>' + head + '</thead><tbody>' + html + '</tbody></table></div>';
      applyI18n(body);
      /* one switch per permission, saved the moment it is flipped */
      function permRow(p) {
        var on = p.perms || {};
        return '<tr class="permrow" data-permrow="' + esc(p.id) + '"><td colspan="6">' +
          '<div class="permwrap">' +
            '<div class="permhead">' + esc(t('What this person may do')) + '</div>' +
            '<div class="permgrid">' +
              PERM_KEYS.map(function (k) {
                var id = 'pm-' + p.id + '-' + k;
                return '<label class="ptog" for="' + id + '">' +
                  '<input type="checkbox" id="' + id + '" data-perm="' + k + '"' + (on[k] ? ' checked' : '') + '>' +
                  '<span class="ptog-track"><span class="ptog-dot"></span></span>' +
                  '<span class="ptog-tx">' + esc(t(PERM_LABEL[k])) + '</span></label>';
              }).join('') +
            '</div>' +
          '</div></td></tr>';
      }

      body.addEventListener('click', function (ev) {
        var ab = ev.target.closest('[data-approve]');
        if (ab) {
          var aid = ab.getAttribute('data-approve');
          ab.disabled = true;
          api('/api/people/' + aid + '/approve', { method: 'POST', body: { approve: true } })
            .then(function () { toast(t('Approved')); renderPeople(); })
            .catch(function (err) { toast(err.message, true); ab.disabled = false; });
          return;
        }
        var rb = ev.target.closest('[data-reject]');
        if (rb) {
          var rid = rb.getAttribute('data-reject');
          if (!confirm(t('Reject this signup? The code is freed and nothing they entered is kept.'))) return;
          rb.disabled = true;
          api('/api/people/' + rid + '/approve', { method: 'POST', body: { approve: false } })
            .then(function () { toast(t('Signup rejected')); renderPeople(); })
            .catch(function (err) { toast(err.message, true); rb.disabled = false; });
          return;
        }
        var pb = ev.target.closest('[data-perm-for]');
        if (!pb) return;
        var id = pb.getAttribute('data-perm-for');
        var open = body.querySelector('[data-permrow="' + id + '"]');
        if (open) { open.parentNode.removeChild(open); pb.setAttribute('aria-expanded', 'false'); return; }
        var p = rows.filter(function (x) { return String(x.id) === String(id); })[0];
        if (!p) return;
        pb.setAttribute('aria-expanded', 'true');
        var tr = pb.closest('tr');
        tr.insertAdjacentHTML('afterend', permRow(p));
        applyI18n(body);
      });

      body.addEventListener('change', function (ev) {
        var box = ev.target.closest('[data-perm]');
        if (box) {
          var wrap = box.closest('[data-permrow]');
          var pid = wrap.getAttribute('data-permrow');
          var perms = {};
          wrap.querySelectorAll('[data-perm]').forEach(function (b) { perms[b.getAttribute('data-perm')] = b.checked; });
          wrap.classList.add('saving');
          api('/api/people/' + pid + '/perms', { method: 'POST', body: { perms: perms } })
            .then(function (data) {
              wrap.classList.remove('saving');
              var who = rows.filter(function (x) { return String(x.id) === String(pid); })[0];
              if (who && data && data.user) who.perms = data.user.perms;
              toast(t('Permissions saved'));
            })
            .catch(function (err) {
              wrap.classList.remove('saving');
              toast(err.message, true);
              renderPeople();
            });
          return;
        }
        var sel = ev.target.closest('[data-role-for]');
        if (!sel) return;
        var id = sel.getAttribute('data-role-for');
        sel.disabled = true;
        api('/api/people/' + id + '/role', { method: 'POST', body: { role: sel.value } })
          .then(function () { toast(t('Role saved')); renderPeople(); })
          .catch(function (err) { toast(err.message, true); sel.disabled = false; renderPeople(); });
      });
      body.addEventListener('click', function (ev) {
        var b = ev.target.closest('[data-reset]');
        if (!b) return;
        var id = b.getAttribute('data-reset');
        var who = rows.filter(function (p) { return String(p.id) === String(id); })[0];
        if (who) openReset(who);
      });
    }).catch(function (err) {
      var body = $('peopleBody');
      if (body) body.innerHTML = '<div class="gate-err">' + esc(err.message) + '</div>';
    });
  }

  /* ------------------------------------------------------------- profile */

  var MAX_UPLOAD = 8 * 1024 * 1024;
  var PHOTO_PX = 320;

  /* The browser does the work before anything leaves the phone: it reads the
     file, refuses anything that is not an image, takes the biggest square out
     of the middle so faces are not stretched, shrinks it to 320px and sends
     that. The server checks the bytes again. */
  function cropSquare(file) {
    return new Promise(function (resolve, reject) {
      if (!file) return reject(new Error(t('Pick a picture first.')));
      if (!/^image\//.test(file.type || '')) return reject(new Error(t('That file is not a picture we can use.')));
      if (file.size > MAX_UPLOAD) return reject(new Error(t('That picture is too big. Pick one under 8 MB.')));
      var url = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        try {
          var side = Math.min(img.naturalWidth, img.naturalHeight);
          var sx = (img.naturalWidth - side) / 2;
          var sy = (img.naturalHeight - side) / 2;
          var cv = document.createElement('canvas');
          cv.width = PHOTO_PX;
          cv.height = PHOTO_PX;
          cv.getContext('2d').drawImage(img, sx, sy, side, side, 0, 0, PHOTO_PX, PHOTO_PX);
          URL.revokeObjectURL(url);
          resolve(cv.toDataURL('image/jpeg', 0.82));
        } catch (e) {
          URL.revokeObjectURL(url);
          reject(new Error(t('That file is not a picture we can use.')));
        }
      };
      img.onerror = function () {
        URL.revokeObjectURL(url);
        reject(new Error(t('That file is not a picture we can use.')));
      };
      img.src = url;
    });
  }

  function savePhoto(photo) {
    return api('/api/me/photo', { method: 'POST', body: { photo: photo } }).then(function (data) {
      state.user = data.user;
      paintSideAvatar();
      if (state.view === 'profile') renderProfile();
      toast(photo ? t('Photo saved') : t('Photo removed'));
    }).catch(function (err) {
      toast(err.message, true);
    });
  }

  function renderProfile() {
    var u = state.user || {};
    var page = $('page');
    page.innerHTML =
      '<section class="card pad rise prof-top">' +
        '<div class="phead"><h2>' + esc(t('Your profile')) + '</h2></div>' +
        (u.must_change
          ? '<div class="pnote" id="mustChange">' + esc(t('The admin set a new password for you. Set your own below.')) + '</div>'
          : '') +
        '<div class="prof-head">' +
          '<div id="profAv">' + avatarHTML(u, 'xl') + '</div>' +
          '<div class="prof-who">' +
            '<b>' + esc(u.name || '') + '</b>' +
            '<span>' + esc(t('Code')) + ' ' + esc(u.code || '') + ' · ' +
              esc(u.owner ? t('Owner') : u.admin ? t('Admin') : t('Data entry')) + '</span>' +
            '<div class="prof-actions">' +
              '<button class="btn pri" id="phPick" type="button">' + esc(t(u.photo ? 'Change photo' : 'Add a photo')) + '</button>' +
              (u.photo ? '<button class="btn" id="phClear" type="button">' + esc(t('Remove photo')) + '</button>' : '') +
              '<input type="file" id="phFile" accept="image/*" hidden>' +
            '</div>' +
            '<span class="hint">' + esc(t('Square crop, taken from the middle of the picture.')) + '</span>' +
          '</div>' +
        '</div>' +
      '</section>' +
      '<details class="card acc" id="accPw">' +
        '<summary><span>' + esc(t('Change password')) + '</span></summary>' +
        '<div class="acc-bd prof-form">' +
          '<label class="fld"><span>' + esc(t('Current password')) + '</span>' +
            '<input id="pwCur" type="password" autocomplete="current-password"></label>' +
          '<label class="fld"><span>' + esc(t('New password')) + '</span>' +
            '<input id="pwNew" type="password" autocomplete="new-password"></label>' +
          '<label class="fld"><span>' + esc(t('Repeat the new password')) + '</span>' +
            '<input id="pwNew2" type="password" autocomplete="new-password"></label>' +
          '<div class="prof-actions"><button class="btn pri" id="pwSave" type="button">' + esc(t('Save password')) + '</button></div>' +
        '</div>' +
      '</details>' +
      '<details class="card acc" id="accDesign">' +
        '<summary><span>' + esc(t('Design')) + '</span></summary>' +
        '<div class="acc-bd">' +
        '<p class="note">' + esc(t('The cutting dashboard\'s colours and shapes: theme, accent colour, colours of your own, corners, spacing, typeface, click sound and language. Saved to your account, so it follows you to any device.')) + '</p>' +
        '<div class="prof-actions"><button class="btn" id="openAp" type="button">' + esc(t('Appearance')) + '</button></div>' +
        '</div>' +
      '</details>';
    applyI18n(page);
    apMark();

    page.querySelectorAll('details.acc').forEach(function (d) {
      d.addEventListener('toggle', function () {
        if (!d.open) return;
        page.querySelectorAll('details.acc').forEach(function (o) { if (o !== d) o.open = false; });
      });
    });

    var openAp = $('openAp');
    if (openAp) openAp.addEventListener('click', function () { apOpen(true); });

    var pick = $('phPick');
    var file = $('phFile');
    if (pick && file) {
      pick.addEventListener('click', function () { file.click(); });
      file.addEventListener('change', function () {
        var f = file.files && file.files[0];
        if (!f) return;
        pick.disabled = true;
        cropSquare(f).then(savePhoto).catch(function (err) {
          toast(err.message, true);
        }).then(function () { pick.disabled = false; file.value = ''; });
      });
    }
    var clear = $('phClear');
    if (clear) clear.addEventListener('click', function () { clear.disabled = true; savePhoto(null); });

    var save = $('pwSave');
    if (save) save.addEventListener('click', function () {
      var cur = $('pwCur').value || '';
      var a = $('pwNew').value || '';
      var b = $('pwNew2').value || '';
      if (!cur) return toast(t('Enter your current password.'), true);
      if (a.length < 6) return toast(t('Password must be at least 6 characters.'), true);
      if (a !== b) return toast(t('Passwords do not match.'), true);
      save.disabled = true;
      api('/api/me/password', { method: 'POST', body: { current: cur, next: a } }).then(function () {
        state.user.must_change = false;
        toast(t('Password saved'));
        renderProfile();
      }).catch(function (err) {
        toast(err.message, true);
        save.disabled = false;
      });
    });
  }

  /* -------------------------------------------------- admin: reset a password */

  function openReset(p) {
    var dlg = document.createElement('div');
    dlg.className = 'dlg';
    dlg.innerHTML =
      '<div class="dlg-card">' +
        '<div class="dlg-h"><b>' + esc(t('Reset password')) + '</b>' +
          '<button class="dlg-x" type="button" aria-label="' + esc(t('Close')) + '">×</button></div>' +
        '<p class="dlg-p">' + esc(t('A new password for')) + ' <b>' + esc(p.name) + '</b> (' + esc(p.code) + ').</p>' +
        '<label class="fld"><span>' + esc(t('New password')) + '</span>' +
          '<input id="rsPw" type="text" autocomplete="off" placeholder="' + esc(t('Leave it empty to generate one')) + '"></label>' +
        '<div class="dlg-out" id="rsOut" hidden></div>' +
        '<div class="dlg-actions">' +
          '<button class="btn" id="rsClose" type="button">' + esc(t('Close')) + '</button>' +
          '<button class="btn pri" id="rsGo" type="button">' + esc(t('Reset password')) + '</button>' +
        '</div>' +
      '</div>';
    document.body.appendChild(dlg);
    applyI18n(dlg);
    var close = function () { if (dlg.parentNode) dlg.parentNode.removeChild(dlg); };
    dlg.querySelector('.dlg-x').addEventListener('click', close);
    dlg.querySelector('#rsClose').addEventListener('click', close);
    dlg.addEventListener('click', function (ev) { if (ev.target === dlg) close(); });

    var go = dlg.querySelector('#rsGo');
    go.addEventListener('click', function () {
      var typed = (dlg.querySelector('#rsPw').value || '').trim();
      go.disabled = true;
      api('/api/people/' + p.id + '/password', { method: 'POST', body: typed ? { password: typed } : {} })
        .then(function (data) {
          var out = dlg.querySelector('#rsOut');
          var pw = data.password || typed;
          out.hidden = false;
          out.innerHTML = '<span>' + esc(t('Sign in with this, then set your own:')) + '</span>' +
            '<div class="pwline"><code>' + esc(pw) + '</code>' +
            '<button class="btn" id="rsCopy" type="button">' + esc(t('Copy')) + '</button></div>';
          var copy = dlg.querySelector('#rsCopy');
          copy.addEventListener('click', function () {
            var txt = pw;
            if (navigator.clipboard) navigator.clipboard.writeText(txt).then(function () { copy.textContent = t('Copied'); });
            else copy.textContent = txt;
          });
          dlg.querySelector('#rsPw').value = '';
          go.textContent = t('Done');
          go.disabled = false;
          go.onclick = close;
          p.must_change = true;
          toast(t('Password reset'));
          if (state.view === 'people') renderPeople();
        })
        .catch(function (err) {
          toast(err.message, true);
          go.disabled = false;
        });
    });
    var inp = dlg.querySelector('#rsPw');
    if (inp) inp.focus();
  }

  function deleteEntry(id) {
    api('/api/entries/' + id, { method: 'DELETE' }).then(function () {
      toast(t('Delete'));
      if (state.view === 'all') renderAll();
      else renderMine();
    }).catch(function (err) {
      toast(err.message, true);
    });
  }

  /* ---------------------------------------------------------------- dates */

  function todayISO() {
    var d = new Date();
    var m = String(d.getMonth() + 1).padStart(2, '0');
    var day = String(d.getDate()).padStart(2, '0');
    return d.getFullYear() + '-' + m + '-' + day;
  }

  /* The two dates he types: he writes them with dashes, 12-12-2026, and a
     slash or a dot is taken the same way. What is stored stays the stored
     form, 2026-12-12, and every date the site shows keeps the shape it had. */
  function pad2(v) {
    var t = String(v == null ? '' : v).trim();
    return t.length < 2 ? '0' + t : t;
  }

  function dateToISO(v) {
    var s = String(v == null ? '' : v).trim();
    if (!s) return '';
    var m = /^(\d{4})[-\/.](\d{1,2})[-\/.](\d{1,2})$/.exec(s);
    if (m) return m[1] + '-' + pad2(m[2]) + '-' + pad2(m[3]);
    m = /^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{4})$/.exec(s);
    if (m) return m[3] + '-' + pad2(m[2]) + '-' + pad2(m[1]);
    return '';
  }

  function isoToTyped(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ''));
    return m ? m[3] + '-' + m[2] + '-' + m[1] : String(iso || '');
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
      if (state.user) {
        if (state.view !== 'entry') setView(state.view);
        applyI18n(document.body);
      } else { setMode(state.mode); syncToday(); }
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

    function draw(tm) {
      ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      for (var j = 0; j < stars.length; j++) {
        var st = stars[j];
        var tw = st.a * (0.66 + 0.34 * Math.sin(tm * st.sp + st.ph));
        var x2 = ((st.x * W + tm * st.v) % (W + 40) + W + 40) % (W + 40) - 20;
        var y2 = st.y * H + Math.sin(tm * 0.06 + st.ph) * 2;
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
      if ($('fCode')) $('fCode').focus();
    });
    $('signOut').addEventListener('click', signOut);
    $('mtog').addEventListener('click', function () { document.body.classList.toggle('drawer'); });
    $('scrim').addEventListener('click', function () { document.body.classList.remove('drawer'); });
    $('newBtn').addEventListener('click', function () {
      if (location.hash !== '#entry') location.hash = '#entry';
      else setView('entry');
    });
    $('nav').addEventListener('click', function (ev) {
      var a = ev.target.closest('a[data-view]');
      if (!a) return;
      ev.preventDefault();
      var view = a.getAttribute('data-view');
      if (location.hash !== '#' + view) location.hash = '#' + view;
      else setView(view);
    });
    $('page').addEventListener('click', function (ev) {
      var b = ev.target.closest('[data-del]');
      if (b) { deleteEntry(b.getAttribute('data-del')); return; }
      /* a card opens that order's own screen; its buttons still do their own job */
      var card = ev.target.closest('[data-open]');
      if (card && !ev.target.closest('button') && !ev.target.closest('a')) {
        var id = card.getAttribute('data-open');
        if (location.hash !== '#order-' + id) location.hash = '#order-' + id;
        else setView('order-' + id);
      }
    });
    $('page').addEventListener('keydown', function (ev) {
      if (ev.key !== 'Enter') return;
      var card = ev.target.closest && ev.target.closest('[data-open]');
      if (card) { location.hash = '#order-' + card.getAttribute('data-open'); }
    });
    window.addEventListener('hashchange', function () {
      var view = (location.hash || '#home').slice(1);
      if (view !== state.view) setView(view);
    });
  }

  /* the chevron menu: the dashboard's own list, in the same order */
  function wireAccount() {
    var who = $('who'), menu = $('uMenu');
    if (!who || !menu) return;
    who.addEventListener('click', function (ev) {
      if (ev.target.closest('#uMenu')) return;
      menu.classList.toggle('on');
    });
    who.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); menu.classList.toggle('on'); }
    });
    document.addEventListener('click', function (ev) {
      if (!ev.target.closest('#who')) menu.classList.remove('on');
    });
    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') menu.classList.remove('on');
    });
    menu.addEventListener('click', function (ev) {
      var b = ev.target.closest('button[data-a]');
      if (!b) return;
      var a = b.getAttribute('data-a');
      menu.classList.remove('on');
      if (a === 'profile') setView('profile');
      else if (a === 'appearance') apOpen(true);
      else if (a === 'pass') { setView('profile'); var d = $('accPw'); if (d) d.open = true; }
      else if (a === 'users') setView('people');
      /* 'out' is the Sign out button, wired with the rest of the app */
    });
  }

  function boot() {
    apLoad();
    wireGate();
    apApply(false);
    apInit();
    wireClicks();
    wireAccount();
    wireLang();
    starfield();
    wire();
    syncToday();
    setMode('login');
    if (window.I18N) window.I18N.restore();
    syncLangButtons();

    /* the gate asks the server whether the one admin slot still has to be
       claimed with a code before it shows that field */
    api('/api/site').then(function (data) {
      state.claimRequired = !!(data && data.claim_required);
      if (state.claimRequired && state.mode === 'register') setMode('register');
    }).catch(function () {});

    state.token = readToken();
    if (!state.token) return;

    /* A refresh must not flash the sign-in card while the session is being
       checked: the card and the terminal behind it are held back until the
       answer is in, and only come back if the session is really gone. */
    var gateCard = document.querySelector('#gate .gate-card');
    var gateWin = document.getElementById('gateWin');
    var held = [];
    [gateCard, gateWin].forEach(function (el) {
      if (!el) return;
      held.push({ el: el, visibility: el.style.visibility });
      el.style.visibility = 'hidden';
    });
    function showGateAgain() {
      held.forEach(function (h) { h.el.style.visibility = h.visibility || ''; });
    }

    api('/api/me').then(function (data) {
      enterApp(data.user);
    }).catch(function (err) {
      showGateAgain();
      if (err.status === 401) saveToken(null);
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
