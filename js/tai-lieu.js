/* Tài liệu (tai-lieu.html)
   URL: tai-lieu.html?ky-thi=thpt|hsa&lop=11&bo=cuoi-ki-2&de=12&tep=handout (defaults are left out)
   Exam (tabs) › class › set (chips) › exam list, with a page preview next to it.
   Below 1024px the preview opens full screen. The list is in js/tai-lieu-data.js. */
(function () {
  var root = document.querySelector('.tl');
  if (!root) return;

  var IMG = 'assets/img/tai-lieu/', SIZE = 10, RATIO = 1240 / 1730;

  /* ---------- Demo data ---------- */
  // Every exam shows the same few demo pages; give each exam its own files when the API is ready
  var FILES = [
    { id: 'de-thi', name: 'Đề thi', pages: 6 },
    { id: 'handout', name: 'Handout', pages: 4 },
    { id: 'loi-giai', name: 'Lời giải', pages: 4 }
  ];
  function pageSrc(file, n) { return IMG + file.id + '-' + n + '.jpg'; }

  function hsa(name, set, noHandout) { return noHandout ? [name, set, 0] : [name, set]; }
  var ROOMS = {
    thpt: { subject: 'Toán', sets: [{ id: 'truong-so', name: 'Đề trường, sở' }, { id: 'cuoi-ki-2', name: 'Cuối kì II' }], rows: window.TL_THPT || [] },
    hsa: {
      subject: 'HSA', sets: [{ id: 'kho', name: 'Kho đề luyện tập' }, { id: 'page', name: 'Đề thi thử Page' }],
      rows: [26, 25, 24, 23].map(function (n) { return hsa('Đề tự luyện HSA số ' + n, 0); })
        .concat(['04', '03', '02', '01'].map(function (n) { return hsa('Đề thực chiến HSA số ' + n, 0, n === '04'); }))
        .concat(['04', '03', '02', '01'].map(function (n) { return hsa('Đề thi thử Page số ' + n, 1); }))
    }
  };
  // V-ACT has no content yet, so its tab does not open
  var TABS = [{ id: 'vact', name: 'V-ACT', letter: 'V', count: 28 }, { id: 'hsa', name: 'HSA', letter: 'H', count: 12 }, { id: 'thpt', name: 'THPT', count: 123 }];
  var CLASSES = [12, 11, 10], YEAR = '2025–2026';

  Object.keys(ROOMS).forEach(function (id) {
    var r = ROOMS[id];
    r.exams = r.rows.map(function (row, i) {
      var meta = r.subject + ' · ' + r.sets[row[1]].name + ' · ' + YEAR;
      return { no: i + 1, name: row[0], set: r.sets[row[1]].id, handout: row[2] !== 0, meta: meta, key: fold(row[0] + ' ' + meta) };
    });
  });

  /* ---------- Helpers ---------- */
  function $(s, el) { return (el || document).querySelector(s); }
  function $$(s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function fold(s) { return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase(); }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function mix(a, b, t) { return a + (b - a) * t; }
  function icon(name) { return '<i class="tl-ic tl-ic--' + name + '" aria-hidden="true"></i>'; }
  var phone = matchMedia('(max-width: 1023px)'), calm = matchMedia('(prefers-reduced-motion: reduce)');

  var els = {};
  ['search', 'rooms', 'class', 'class-label', 'class-menu', 'chips', 'list', 'rows', 'empty', 'empty-title', 'empty-sub', 'empty-btn', 'pager', 'range', 'pages',
    'side', 'viewer', 'none', 'name', 'meta', 'zoom-value', 'expand', 'files', 'stage', 'stack', 'sheet', 'sheet-opts', 'full'].forEach(function (k) {
    els[k.replace(/-(.)/g, function (m, c) { return c.toUpperCase(); })] = $('[data-tl-' + k + ']');
  });

  /* ---------- State ---------- */
  var roomId, room, exam, file, page = 1;
  var view = { cls: 12, set: '', q: '', page: 1 };

  function inClass() { return view.cls === 12 ? room.exams : []; } // demo: only Lớp 12 has exams
  function matches(set) {
    var words = fold(view.q).split(/\s+/).filter(Boolean);
    return inClass().filter(function (e) {
      return (!set || e.set === set) && words.every(function (w) { return e.key.indexOf(w) > -1; });
    });
  }
  function saveURL(push, state) {
    var u = new URL(location.href), q = u.searchParams;
    function put(k, v) { if (v) q.set(k, v); else q.delete(k); }
    q.set('ky-thi', roomId);
    put('lop', view.cls !== 12 && view.cls);
    put('bo', view.set);
    var showing = exam && (!phone.matches || els.full.open);
    put('de', showing && exam.no);
    put('tep', showing && file.id !== 'de-thi' && file.id);
    history[push ? 'pushState' : 'replaceState'](state || (push ? null : history.state), '', u);
  }

  /* ---------- Exam tabs, class, sets ---------- */
  function renderRooms() {
    root.dataset.room = roomId;
    els.rooms.innerHTML = TABS.map(function (t) {
      var on = t.id === roomId, open = ROOMS[t.id], tag = open ? 'a' : 'span';
      return '<' + tag + ' class="tl-room tl-room--' + t.id + (on ? ' is-active' : '') + '"' + (open ? ' href="?ky-thi=' + t.id + '" data-room="' + t.id + '"' : ' title="Sắp có"') + (on ? ' aria-current="page"' : '') + '>' +
        '<span class="tl-room__ic" aria-hidden="true">' + (t.letter || '<img src="assets/img/pld/ic-book-white.svg" width="20" height="20" alt="">') + '</span>' +
        '<span class="tl-room__text"><b>' + t.name + '</b><small>' + t.count + ' đề</small></span></' + tag + '>';
    }).join('');
  }
  function renderClass() {
    els.classLabel.textContent = 'Lớp ' + view.cls;
    function opts(role) {
      return CLASSES.map(function (c) {
        return '<button class="tl-opt" type="button" role="' + role + '" aria-checked="' + (c === view.cls) + '" data-class="' + c + '">Lớp ' + c + icon('check') + '</button>';
      }).join('');
    }
    els.classMenu.innerHTML = opts('menuitemradio');
    els.sheetOpts.innerHTML = opts('radio');
  }
  function renderChips() {
    var all = inClass();
    els.chips.innerHTML = [{ id: '', name: 'Tất cả' }].concat(room.sets).map(function (s) {
      var n = s.id ? all.filter(function (e) { return e.set === s.id; }).length : all.length;
      return '<button class="tl-chip" type="button" aria-pressed="' + (s.id === view.set) + '" data-set="' + s.id + '">' + s.name + '<span>' + n + '</span></button>';
    }).join('');
  }

  /* ---------- List ---------- */
  function rowHTML(e) {
    // "Lần 2" stays readable when a long name is cut
    var m = /^(.*?)( · Lần \d+)?$/.exec(e.name);
    return '<li><button class="tl-row" type="button" data-exam="' + e.no + '" title="' + esc(e.name) + '"' + (e === exam ? ' aria-current="true"' : '') + '>' +
      '<svg class="tl-row__paper" viewBox="0 0 44 48" aria-hidden="true"><use href="#tl-paper"/></svg>' +
      '<span class="tl-row__info"><span class="tl-row__name"><span>' + esc(m[1]) + '</span>' + (m[2] ? '<span>' + m[2] + '</span>' : '') + '</span>' +
      '<span class="tl-row__meta"><span>' + e.meta + '</span><i></i>' + (e.handout ? 3 : 2) + ' tệp</span></span>' + icon('right') + icon('check') + '</button></li>';
  }
  // Desktop: 1 2 3 … 13 · 1 … 6 … 13 · 1 … 11 12 13. Phones have room for one number fewer.
  function pageNumbers(p, n) {
    var small = phone.matches;
    if (n <= (small ? 4 : 5)) return Array.apply(null, Array(n)).map(function (_, i) { return i + 1; });
    if (small) return p <= 2 ? [1, 2, 0, n] : p >= n - 1 ? [1, 0, n - 1, n] : [1, p, 0, n];
    return p <= 3 ? [1, 2, 3, 0, n] : p >= n - 2 ? [1, 0, n - 2, n - 1, n] : [1, 0, p, 0, n];
  }
  function renderList() {
    var list = matches(view.set), n = list.length, last = Math.max(1, Math.ceil(n / SIZE));
    view.page = clamp(view.page, 1, last);
    var from = (view.page - 1) * SIZE, to = Math.min(from + SIZE, n), p = view.page;
    els.rows.innerHTML = list.slice(from, to).map(rowHTML).join('');
    els.rows.hidden = !n; els.empty.hidden = n > 0; els.pager.hidden = !n;
    if (!n) { renderEmpty(); return; }
    var r = to - from > 1 ? (from + 1) + '–' + to : to;
    els.range.innerHTML = '<span class="is-long">' + r + ' trong ' + n + ' đề</span><span class="is-short">' + r + ' / ' + n + ' đề</span>';
    function step(d, cls, label) {
      return '<button class="tl-page tl-page--' + cls + '" type="button" data-page="' + (p + d) + '" aria-label="' + label + '"' + (p + d < 1 || p + d > last ? ' disabled' : '') + '>' + icon('right') + '</button>';
    }
    els.pages.innerHTML = step(-1, 'prev', 'Trang danh sách trước') + pageNumbers(p, last).map(function (i) {
      return i ? '<button class="tl-page' + (i === p ? ' is-active" aria-current="page' : '') + '" type="button" data-page="' + i + '" aria-label="Trang danh sách ' + i + '">' + i + '</button>'
        : '<span class="tl-page tl-page--gap" aria-hidden="true">' + icon('dots') + '</span>';
    }).join('') + step(1, 'next', 'Trang danh sách sau');
  }
  function renderEmpty() {
    var q = view.q.trim(), wider = q && view.set ? matches('').length : 0;
    var t = !inClass().length ? ['Chưa có đề Lớp ' + view.cls, 'Đề mới sẽ hiện ở đây khi được thêm vào thư viện', 'Xem đề Lớp 12', 'class']
      : wider ? ['Không có đề nào khớp', '“' + q + '” không có trong bộ đề này', 'Xem ' + wider + ' đề ở bộ khác', 'set']
      : ['Không có đề nào khớp', 'Thử tên trường, tỉnh hoặc sở khác', 'Xoá tìm kiếm', 'clear'];
    els.emptyTitle.textContent = t[0]; els.emptySub.textContent = t[1]; els.emptyBtn.textContent = t[2]; els.emptyBtn.dataset.action = t[3];
  }

  /* ---------- Preview: chosen exam and file ---------- */
  function select(e, fileId) {
    exam = e || null;
    els.viewer.hidden = !exam; els.none.hidden = !!exam;
    $$('.tl-row', els.rows).forEach(function (b) {
      if (exam && Number(b.dataset.exam) === exam.no) b.setAttribute('aria-current', 'true'); else b.removeAttribute('aria-current');
    });
    if (!exam) { els.stack.innerHTML = ''; cards = []; return; }
    els.name.textContent = exam.name; els.meta.textContent = exam.meta;
    els.viewer.setAttribute('aria-label', 'Xem trước: ' + exam.name);
    setFile(fileId);
  }
  function setFile(id) {
    file = FILES.filter(function (f) { return f.id === id && (f.id !== 'handout' || exam.handout); })[0] || FILES[0];
    els.files.innerHTML = FILES.map(function (f) {
      var none = f.id === 'handout' && !exam.handout;
      return '<button class="tl-file" type="button" aria-pressed="' + (f === file) + '" data-file="' + f.id + '"' + (none ? ' disabled title="Đề này chưa có Handout"' : '') + '>' + f.name + '</button>';
    }).join('');
    page = 1; buildStack();
  }

  /* ---------- Page stack ----------
     Pages are cards in a pile: the current one in front, the next two fanned out to the right behind it, the previous two to the left.
     SLOT gives each place relative to the current page (x, y in page widths; r in degrees; s = size), from Figma 12468:18431.
     Dragging moves the front page with the finger while the pile follows; letting go past a third of the way, or with a flick, turns the page. */
  var SLOT = {
    '0': { x: 0, y: 0, r: 0, s: 1, o: 1 },
    '1': { x: .1153, y: .026, r: 2.5, s: .941, o: 1 }, '2': { x: .2157, y: .0568, r: 5, s: .88, o: 1 }, '3': { x: .2157, y: .0568, r: 5, s: .88, o: 0 },
    '-1': { x: -.0555, y: .067, r: -2.5, s: .941, o: 1 }, '-2': { x: -.0921, y: .1334, r: -5, s: .88, o: 1 }, '-3': { x: -.0921, y: .1334, r: -5, s: .88, o: 0 }
  };
  var TILT = 23, REACH = .44, TIME = 350, EASE = 'cubic-bezier(.22, .8, .3, 1)';
  var ZOOMS = [.75, 1, 1.25, 1.5, 2], zoom = 1, pan = { x: 0, y: 0 };
  var cards = [], box = { w: 0, h: 0, W: 1, H: 1 }, running = [];

  function measure() {
    box.w = els.stage.clientWidth; box.h = els.stage.clientHeight;
    var W = Math.min((box.h - 49) * RATIO, box.w * .8155) * zoom;
    box.W = Math.max(W, 1); box.H = box.W / RATIO;
  }
  function slot(rel) { return SLOT[clamp(rel, -3, 3)]; }
  function blend(a, b, t) { return { x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), r: mix(a.r, b.r, t), s: mix(a.s, b.s, t), o: mix(a.o, b.o, t) }; }
  // The front page tilts around its centre as it is dragged; everything else is placed by its top-left corner
  function held(d) {
    var r = clamp(d / box.W * TILT, -16, 16), a = r * Math.PI / 180, cx = .5, cy = .5 / RATIO;
    return { x: d / box.W + cx - (cx * Math.cos(a) - cy * Math.sin(a)), y: cy - (cx * Math.sin(a) + cy * Math.cos(a)) + Math.abs(d) / box.W * .05, r: r, s: 1, o: 1 };
  }
  function css(p) {
    var x = (box.w - box.W) / 2 + pan.x + p.x * box.W, y = Math.max((box.h - box.H) / 2, zoom > 1 ? 24 : -1e4) + pan.y + p.y * box.W;
    return 'translate(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px) rotate(' + p.r.toFixed(3) + 'deg) scale(' + p.s.toFixed(4) + ')';
  }
  // Back to front: two away, the side you are not heading to, the side you are, then the current page
  function depth(rel, dir) { return rel === 0 ? 10 : Math.abs(rel) > 1 ? 4 - Math.min(Math.abs(rel), 4) : (rel > 0) === (dir >= 0) ? 8 : 6; }

  function load(card) {
    if (card.img) return;
    var img = card.img = new Image();
    img.alt = file.name + ' trang ' + card.n; img.draggable = false; img.decoding = 'async';
    img.onload = function () { card.el.classList.add('is-loaded'); };
    img.src = card.src; card.el.appendChild(img);
  }
  function buildStack() {
    settle();
    zoom = 1; pan.x = pan.y = 0; els.stack.innerHTML = ''; measure();
    cards = [];
    for (var n = 1; n <= file.pages; n++) {
      var el = document.createElement('div');
      el.className = 'tl-sheetpage'; el.dataset.n = n;
      cards.push({ n: n, el: el, src: pageSrc(file, n), img: null });
      els.stack.appendChild(el);
    }
    layout(); syncPage();
  }
  // Puts every page in place at once; d = how far the front page is dragged
  function layout(d) {
    if (!cards.length) return;
    d = d || 0;
    var t = clamp(Math.abs(d) / (box.W * REACH), 0, 1), dir = d > 0 ? -1 : 1, held0 = d && held(d);
    if (d && !cards[page - 1 + dir]) t = 0; // nothing on that side: the pile stays put
    cards.forEach(function (c) {
      var rel = c.n - page, p = rel === 0 && d ? held0 : blend(slot(rel), slot(rel - dir), t), st = c.el.style;
      if (Math.abs(rel) <= 3) load(c);
      st.width = box.W + 'px'; st.height = box.H + 'px';
      st.transform = css(p); st.zIndex = depth(rel, dir);
      st.opacity = zoom > 1 && rel ? 0 : p.o;
      c.el.classList.toggle('is-current', rel === 0);
      c.el.setAttribute('aria-hidden', rel !== 0);
    });
  }
  function settle() { running.splice(0).forEach(function (a) { a.cancel(); }); }
  // Moves the pile from where it is now (drag offset d) to `to`; the page that leaves swings out, then slips in behind
  function animate(d, to) {
    var from = page, dir = to === from ? 0 : to > from ? 1 : -1;
    settle(); layout(d);
    var before = cards.map(function (c) { return { transform: c.el.style.transform, opacity: c.el.style.opacity }; });
    page = to; layout(); syncPage();
    if (calm.matches || zoom > 1 || !cards[0].el.animate) return;
    cards.forEach(function (c, i) {
      var a = before[i], b = { transform: c.el.style.transform, opacity: c.el.style.opacity }, frames = [a, b];
      if (a.transform === b.transform && a.opacity === b.opacity) return;
      if (dir && c.n === from) {
        var out = css(held(-dir * Math.max(Math.abs(d), box.W * .62))), under = c.el.style.zIndex;
        frames = [
          { transform: a.transform, zIndex: 20, easing: 'cubic-bezier(.3, .7, .5, 1)' }, { transform: out, zIndex: 20, offset: .45 },
          { transform: out, zIndex: under, offset: .45, easing: 'cubic-bezier(.4, 0, .3, 1)' }, { transform: b.transform, zIndex: under }
        ];
        running.push(c.el.animate(frames, { duration: TIME }));
        return;
      }
      running.push(c.el.animate(frames, { duration: TIME, easing: EASE }));
    });
  }
  function syncPage() {
    var n = cards.length;
    $$('[data-tl-page]', els.viewer).forEach(function (el) { el.textContent = page; });
    $$('[data-tl-total]', els.viewer).forEach(function (el) { el.textContent = n; });
    $$('[data-tl-step]', els.viewer).forEach(function (b) { b.disabled = !cards[page - 1 + Number(b.dataset.tlStep)]; });
    els.zoomValue.textContent = Math.round(zoom * 100) + '%';
    $$('[data-tl-zoom]', els.viewer).forEach(function (b) { b.disabled = ZOOMS[ZOOMS.indexOf(zoom) + Number(b.dataset.tlZoom)] === undefined; });
    els.stage.classList.toggle('is-zoomed', zoom > 1);
  }
  function go(to, d) {
    to = clamp(to, 1, cards.length);
    if (to === page && !d) return;
    pan.x = pan.y = 0;
    animate(d || 0, to);
  }

  /* Zoom: above 100% dragging moves around the page instead of turning it */
  function setZoom(z, at) {
    var k = z / zoom, x0 = pan.x, y0 = pan.y;
    settle(); zoom = z; measure();
    if (z > 1) {
      // keep the point under the pointer (or the top of the page) where it is
      pan.x = at ? (x0 - at.x) * k + at.x : x0 * k;
      pan.y = at ? (y0 - at.y) * k + at.y - box.h / 2 + box.H / 2 : y0 * k;
      limitPan();
    } else pan.x = pan.y = 0;
    layout(); syncPage();
  }
  function limitPan() {
    var mx = Math.max(0, (box.W - box.w) / 2 + 24), my = Math.max(0, box.H + 48 - box.h);
    pan.x = clamp(pan.x, -mx, mx); pan.y = clamp(pan.y, -my, 0);
  }

  /* ---------- Swipe ---------- */
  var drag = null, lastTap = null;
  function point(e) { return { x: e.clientX, y: e.clientY, t: e.timeStamp }; }
  function drop() {
    if (!drag) return;
    var d = drag; drag = null;
    els.stage.classList.remove('is-dragging');
    return d;
  }
  function cancelDrag() { var d = drop(); if (d && d.on && zoom <= 1) animate(d.dx, page); }
  els.stage.addEventListener('pointerdown', function (e) {
    if (e.target.closest('button') || (e.pointerType === 'mouse' && e.button !== 0)) return;
    if (!e.isPrimary) { cancelDrag(); return; } // second finger: a pinch
    if (window.visualViewport && visualViewport.scale > 1.01) return; // pinched in: the browser pans
    var card = e.target.closest('.tl-sheetpage');
    drag = { id: e.pointerId, a: point(e), last: [point(e)], dx: 0, on: false, card: card ? Number(card.dataset.n) : 0, pan: { x: pan.x, y: pan.y } };
  });
  els.stage.addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var dx = e.clientX - drag.a.x, dy = e.clientY - drag.a.y;
    if (!drag.on) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 6) return;
      if (zoom <= 1 && Math.abs(dy) > Math.abs(dx)) { if (e.pointerType !== 'mouse') drag = null; return; } // a vertical scroll
      drag.on = true; drag.a.x += zoom <= 1 ? Math.sign(dx) * 6 : 0; dx = e.clientX - drag.a.x;
      settle();
      els.stage.setPointerCapture(e.pointerId); els.stage.classList.add('is-dragging');
    }
    if (zoom > 1) { pan.x = drag.pan.x + dx; pan.y = drag.pan.y + dy; limitPan(); layout(); return; }
    // No page on that side: the front page resists
    drag.dx = cards[page - 1 + (dx < 0 ? 1 : -1)] ? dx : dx * .22;
    drag.last.push(point(e)); if (drag.last.length > 5) drag.last.shift();
    layout(drag.dx);
  });
  els.stage.addEventListener('pointerup', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var d = drop();
    if (!d.on) { tap(e, d.card); return; }
    if (zoom > 1) return;
    var a = d.last[0], ms = e.timeStamp - a.t, v = ms > 0 && ms < 200 ? (e.clientX - a.x) / ms : 0; // px/ms at release
    var dir = d.dx < 0 ? 1 : -1, far = Math.abs(d.dx) > box.W * .24, flick = Math.abs(v) > .4 && v * dir < 0 && Math.abs(d.dx) > 12;
    var back = Math.abs(v) > .4 && v * dir > 0; // pulled back before letting go
    animate(d.dx, cards[page - 1 + dir] && (far || flick) && !back ? page + dir : page);
  });
  els.stage.addEventListener('pointercancel', cancelDrag);
  els.stage.addEventListener('dragstart', function (e) { e.preventDefault(); });
  // Tap a page behind to turn to it; double-tap the front page to zoom
  function tap(e, n) {
    var twice = lastTap && e.timeStamp - lastTap.t < 320 && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 24;
    if (n && n !== page && zoom <= 1) { lastTap = null; go(page + Math.sign(n - page)); return; }
    if (!n || !twice) { lastTap = n ? point(e) : null; return; }
    lastTap = null;
    var b = els.stage.getBoundingClientRect();
    setZoom(zoom > 1 ? 1 : 2, { x: e.clientX - b.left - b.width / 2, y: e.clientY - b.top - b.height / 2 });
  }
  // Trackpads: a sideways two-finger swipe turns one page
  var wheel = { sum: 0, t: 0, lock: false };
  els.stage.addEventListener('wheel', function (e) {
    if (e.ctrlKey) return;
    if (zoom > 1) { e.preventDefault(); pan.x -= e.deltaX; pan.y -= e.deltaY; settle(); limitPan(); layout(); return; }
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault();
    if (e.timeStamp - wheel.t > 160) { wheel.sum = 0; wheel.lock = false; }
    wheel.t = e.timeStamp;
    if (wheel.lock) return;
    wheel.sum += e.deltaX;
    if (Math.abs(wheel.sum) > 40) { wheel.lock = true; go(page + Math.sign(wheel.sum)); }
  }, { passive: false });
  if (window.visualViewport) visualViewport.addEventListener('resize', function () { els.stage.classList.toggle('is-pinched', visualViewport.scale > 1.01); });

  els.viewer.addEventListener('keydown', function (e) {
    var to = { ArrowRight: page + 1, ArrowLeft: page - 1, Home: 1, End: cards.length }[e.key];
    if (to === undefined || e.metaKey || e.ctrlKey || e.altKey) return;
    e.preventDefault(); go(to);
  });
  els.viewer.addEventListener('click', function (e) {
    var b = e.target.closest('button, a');
    if (!b) return;
    if (b.dataset.tlStep) {
      go(page + Number(b.dataset.tlStep));
      if (b.disabled) els.stage.focus({ preventScroll: true });
    } else if (b.dataset.tlZoom) setZoom(ZOOMS[ZOOMS.indexOf(zoom) + Number(b.dataset.tlZoom)]);
    else if (b.dataset.file) {
      if (b.dataset.file === file.id) return;
      setFile(b.dataset.file); saveURL(); $('[aria-pressed="true"]', els.files).focus({ preventScroll: true });
    } else if (b === els.expand) { if (els.full.open) closeFull(); else openFull(); }
    else if (b.hasAttribute('data-tl-close')) closeFull();
    else if (b.hasAttribute('data-tl-open')) e.preventDefault(); // the exam's own page is not designed yet
  });
  new ResizeObserver(function () { drop(); settle(); measure(); limitPan(); layout(); }).observe(els.stage);

  /* ---------- Full screen: phones, and "Toàn màn hình" ---------- */
  function openFull() {
    if (els.full.open || !exam) return;
    settle(); els.full.appendChild(els.viewer); els.full.showModal();
    document.documentElement.classList.add('has-tl-full');
    els.expand.setAttribute('aria-pressed', 'true');
    els.stage.focus({ preventScroll: true });
    if (!phone.matches && els.viewer.requestFullscreen) els.viewer.requestFullscreen().catch(function () { /* the dialog already fills the window */ });
  }
  function closeFull() {
    if (!els.full.open) return;
    // On phones the preview is its own history step, so the back button and this do the same thing
    if (history.state && history.state.preview) { history.back(); return; }
    shut(); saveURL();
  }
  function shut() {
    if (!els.full.open) return;
    if (document.fullscreenElement) document.exitFullscreen();
    settle(); els.full.close(); els.side.insertBefore(els.viewer, els.none);
    document.documentElement.classList.remove('has-tl-full');
    els.expand.setAttribute('aria-pressed', 'false');
    var row = exam && $('[data-exam="' + exam.no + '"]', els.rows);
    if (phone.matches) { if (row) row.focus({ preventScroll: true }); } else els.expand.focus({ preventScroll: true });
  }
  els.full.addEventListener('cancel', function (e) { e.preventDefault(); closeFull(); });
  document.addEventListener('fullscreenchange', function () { if (!document.fullscreenElement && !phone.matches) closeFull(); });
  phone.addEventListener('change', function () { closeFull(); if (els.sheet.open) els.sheet.close(); openMenu(false); renderList(); });

  /* ---------- Choosing ---------- */
  function refresh(opts) {
    opts = opts || {};
    renderChips();
    var first = matches(view.set)[0], pick = opts.exam && room.exams[opts.exam - 1];
    if (pick && matches(view.set).indexOf(pick) < 0) pick = null;
    exam = pick || first || null;
    view.page = exam ? Math.floor(matches(view.set).indexOf(exam) / SIZE) + 1 : 1;
    renderList(); select(exam, opts.file);
  }
  function showRoom(id, opts) {
    opts = opts || {};
    roomId = id; room = ROOMS[id];
    view.set = room.sets.some(function (s) { return s.id === opts.set; }) ? opts.set : '';
    view.q = ''; els.search.value = '';
    if (opts.cls) view.cls = opts.cls;
    renderRooms(); renderClass(); refresh(opts);
  }
  function setClass(c) {
    if (c === view.cls) return;
    view.cls = c; view.set = ''; renderClass(); refresh(); saveURL();
  }
  function setSet(id) {
    view.set = id; refresh(); saveURL();
    $('[aria-pressed="true"]', els.chips).focus({ preventScroll: true });
  }
  function fromURL() {
    var q = new URLSearchParams(location.search), r = q.get('ky-thi'), c = Number(q.get('lop'));
    showRoom(Object.prototype.hasOwnProperty.call(ROOMS, r) ? r : 'thpt', { set: q.get('bo'), cls: CLASSES.indexOf(c) > -1 ? c : 12, exam: Number(q.get('de')), file: q.get('tep') });
    if (phone.matches && q.get('de') && exam) openFull();
  }

  els.rooms.addEventListener('click', function (e) {
    var a = e.target.closest('[data-room]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    if (a.dataset.room === roomId) return;
    showRoom(a.dataset.room); saveURL(true); $('.is-active', els.rooms).focus({ preventScroll: true });
  });
  window.addEventListener('popstate', function () {
    if (els.full.open) { shut(); return; } // back from the preview: the list is still as it was
    fromURL();
  });
  els.chips.addEventListener('click', function (e) {
    var b = e.target.closest('[data-set]');
    if (b && b.dataset.set !== view.set) setSet(b.dataset.set);
  });
  // While searching, the open document stays; only the list changes
  els.search.addEventListener('input', function () { view.q = els.search.value; view.page = 1; renderList(); });
  els.rows.addEventListener('click', function (e) {
    var b = e.target.closest('[data-exam]');
    if (!b) return;
    var ex = room.exams[b.dataset.exam - 1];
    if (ex !== exam || phone.matches) select(ex);
    if (phone.matches) { openFull(); saveURL(true, { preview: true }); } else saveURL();
  });
  els.pages.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    view.page = Number(b.dataset.page); renderList();
    $('.is-active', els.pages).focus({ preventScroll: true });
    if (phone.matches) els.list.parentNode.scrollIntoView({ block: 'start', behavior: calm.matches ? 'auto' : 'smooth' });
  });
  els.emptyBtn.addEventListener('click', function () {
    var a = els.emptyBtn.dataset.action;
    if (a === 'class') { setClass(12); els.class.focus({ preventScroll: true }); return; }
    if (a === 'set') { view.set = ''; view.page = 1; renderChips(); renderList(); saveURL(); return; }
    view.q = els.search.value = ''; renderList(); els.search.focus({ preventScroll: true });
  });

  /* ---------- Class: menu on desktop, bottom sheet on phones ---------- */
  function openMenu(on, focus) {
    els.class.setAttribute('aria-expanded', on); els.classMenu.hidden = !on;
    if (focus) (on ? $('[aria-checked="true"]', els.classMenu) : els.class).focus({ preventScroll: true });
  }
  els.class.addEventListener('click', function () {
    if (phone.matches) { els.sheet.showModal(); $('[aria-checked="true"]', els.sheet).focus(); } else openMenu(els.classMenu.hidden, true);
  });
  els.classMenu.addEventListener('click', function (e) {
    var b = e.target.closest('[data-class]');
    if (b) { openMenu(false, true); setClass(Number(b.dataset.class)); }
  });
  els.classMenu.addEventListener('keydown', function (e) {
    var opts = $$('.tl-opt', els.classMenu), i = opts.indexOf(document.activeElement), n = opts.length;
    var to = { ArrowDown: (i + 1) % n, ArrowUp: (i - 1 + n) % n, Home: 0, End: n - 1 }[e.key];
    if (to !== undefined) { e.preventDefault(); opts[to].focus(); }
    else if (e.key === 'Escape') { e.preventDefault(); openMenu(false, true); }
    else if (e.key === 'Tab') openMenu(false);
  });
  document.addEventListener('click', function (e) { if (!els.classMenu.hidden && !e.target.closest('.tl-class')) openMenu(false); });
  els.sheet.addEventListener('click', function (e) {
    var b = e.target.closest('[data-class]');
    if (!b && e.target !== els.sheet && !e.target.closest('[data-tl-sheet-close]')) return;
    els.sheet.close(); els.class.focus({ preventScroll: true });
    if (b) setClass(Number(b.dataset.class));
  });

  fromURL();
})();
