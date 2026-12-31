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

  /* ---------- Book ----------
     One page shows at a time, bound on the left (Figma 12473:18620). Turning a page folds it over from the right edge:
     the page is cut off at the fold line, its back is the cut-off part mirrored across that line, with the print showing
     through faintly, and the next page lies underneath. Going back plays the same turn in reverse, in from the left edge.
     The fold leans, so the corner nearest the finger leads; it straightens as the page lands.
     turn = { a: the page being turned, b: the page under it, t: 0 lying flat … 1 turned over, lean: -1 top corner … 1 bottom corner } */
  var TIME = 600; // ms for a whole turn
  var ZOOMS = [.75, 1, 1.25, 1.5, 2], zoom = 1, pan = { x: 0, y: 0 };
  var cards = [], box = { w: 0, h: 0, W: 1, H: 1 }, book = null, turn = null, shift = { x: 0, y: 0 }, frame = 0;

  function measure() {
    box.w = els.stage.clientWidth; box.h = els.stage.clientHeight;
    var W = Math.min((box.h - 49) * RATIO, phone.matches ? box.w - 32 : box.w * .8155) * zoom;
    box.W = Math.max(W, 1); box.H = box.W / RATIO;
  }
  function load(card) {
    if (card.img) return;
    var img = card.img = new Image();
    img.alt = file.name + ' trang ' + card.n; img.draggable = false; img.decoding = 'async';
    img.onload = function () { card.el.classList.add('is-loaded'); };
    img.src = card.src; card.el.appendChild(img);
  }
  function part(name, parent) {
    var el = document.createElement('div');
    el.className = name; parent.appendChild(el);
    return el;
  }
  function buildStack() {
    settle();
    zoom = 1; pan.x = pan.y = 0; els.stack.innerHTML = ''; measure();
    var el = part('tl-book', els.stack);
    book = { el: el, edge2: part('tl-book__edge tl-book__edge--2', el), edge1: part('tl-book__edge', el), leaves: part('tl-book__leaves', el) };
    cards = [];
    for (var n = 1; n <= file.pages; n++) cards.push({ n: n, el: part('tl-leaf', book.leaves), src: pageSrc(file, n), img: null });
    book.cast = part('tl-book__cast', book.leaves); book.fold = part('tl-book__fold', book.leaves); part('tl-book__spine', book.leaves);
    book.back = part('tl-book__back', book.fold); book.print = new Image(); book.print.alt = ''; book.back.appendChild(book.print);
    book.sheen = part('tl-book__sheen', book.back);
    paint(); syncPage();
  }
  // Paper edges on the right: one for each page still to come, two at most
  function edges(n) { return clamp(cards.length - n, 0, 2); }
  // Keeps the part of a shape on one side of a line (nx, ny: its direction; d: its distance from the corner)
  function cut(shape, nx, ny, d) {
    var out = [];
    shape.forEach(function (a, i) {
      var b = shape[(i + 1) % shape.length], da = a[0] * nx + a[1] * ny - d, db = b[0] * nx + b[1] * ny - d, k = da / (da - db);
      if (da <= 0) out.push(a);
      if (da * db < 0) out.push([mix(a[0], b[0], k), mix(a[1], b[1], k)]);
    });
    return 'polygon(' + (out.length ? out : [[0, 0], [0, 0], [0, 0]]).map(function (q) { return q[0].toFixed(2) + 'px ' + q[1].toFixed(2) + 'px'; }).join(',') + ')';
  }
  // Draws the fold on the turning page (el)
  function bend(el, W, H, t, lean) {
    var on = t > 0 && t < 1;
    book.cast.style.display = book.fold.style.display = on ? 'block' : 'none';
    if (!on) return;
    var a = lean * .2 * Math.sin(Math.PI * Math.min(1, t * 1.05)), nx = Math.cos(a), ny = Math.sin(a), x = W * (1 - t), d = x * nx + H / 2 * ny;
    var sheet = [[0, 0], [W, 0], [W, H], [0, H]], src = cards[turn.a - 1].src;
    el.style.clipPath = cut(sheet, nx, ny, d);
    if (book.print.getAttribute('src') !== src) book.print.src = src;
    book.back.style.clipPath = cut(sheet, -nx, -ny, -d);
    book.back.style.transform = 'matrix(' + [1 - 2 * nx * nx, -2 * nx * ny, -2 * nx * ny, 1 - 2 * ny * ny, 2 * d * nx, 2 * d * ny].map(function (v) { return v.toFixed(5); }).join(',') + ')';
    // Shading on the back runs outward from the fold
    var len = W * nx + H * Math.abs(ny), from = (W * nx + H * ny - len) / 2, r = Math.max(40, W * t);
    function at(v) { return ((d + v - from) / len * 100).toFixed(2) + '%'; }
    book.sheen.style.background = 'linear-gradient(' + (90 + a * 180 / Math.PI).toFixed(2) + 'deg,rgba(90,115,140,.42) ' + at(0) + ',rgba(140,165,190,.2) ' + at(r * .09) +
      ',rgba(255,255,255,0) ' + at(r * .3) + ',rgba(255,255,255,0) ' + at(r * .75) + ',rgba(120,145,170,.16) ' + at(r) + ')';
    book.cast.style.width = (40 + W * .16 * Math.sin(Math.PI * t)).toFixed(1) + 'px';
    book.cast.style.transform = 'translateX(' + x.toFixed(1) + 'px) rotate(' + a.toFixed(4) + 'rad)';
    book.cast.style.opacity = Math.min(1, (1 - t) * 4);
  }
  function paint() {
    if (!cards.length) return;
    var W = box.W, a = turn ? turn.a : page, b = turn ? turn.b : page, t = turn ? turn.t : 0, left = mix(edges(a), edges(b), t);
    var top = Math.max((box.h - box.H) / 2, zoom > 1 ? 24 : -1e4) + pan.y;
    book.el.style.width = W + 'px'; book.el.style.height = box.H + 'px';
    book.el.style.transform = 'translate(' + Math.round((box.w - W) / 2 + pan.x + shift.x) + 'px,' + Math.round(top + shift.y) + 'px)';
    book.edge1.style.opacity = clamp(left, 0, 1); book.edge2.style.opacity = clamp(left - 1, 0, 1);
    cards.forEach(function (c) {
      var on = c.n === a || c.n === b, st = c.el.style;
      if (on || Math.abs(c.n - page) <= 2) load(c);
      st.visibility = on ? 'visible' : 'hidden'; st.zIndex = c.n === a ? 2 : 1;
      st.clipPath = t >= 1 && c.n === a ? 'inset(0 100% 0 0)' : 'none';
      c.el.setAttribute('aria-hidden', c.n !== page);
    });
    bend(cards[a - 1].el, W, box.H, t, turn ? turn.lean : 0);
  }
  // Ends any turn at once; call paint() after it
  function settle() { cancelAnimationFrame(frame); frame = 0; turn = null; shift = { x: 0, y: 0 }; }
  // Finishes the turn from wherever it is. After a swipe the page is already moving, so it only slows down.
  function run(swiped) {
    cancelAnimationFrame(frame);
    if (calm.matches || zoom > 1) { settle(); paint(); return; }
    var t0 = turn ? turn.t : 0, t1 = turn && page === turn.b ? 1 : 0, s0 = shift, start = 0;
    var ms = swiped ? Math.max(TIME * Math.abs(t1 - t0), 240) : TIME;
    frame = requestAnimationFrame(function step(now) {
      start = start || now;
      var k = clamp((now - start) / ms, 0, 1), e = swiped ? 1 - Math.pow(1 - k, 3) : k < .5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k);
      if (turn) turn.t = mix(t0, t1, e);
      shift = { x: s0.x * (1 - e), y: s0.y * (1 - e) };
      if (k < 1) frame = requestAnimationFrame(step); else settle();
      paint();
    });
  }
  function turnTo(to, lean) { return { a: Math.min(page, to), b: Math.max(page, to), t: to > page ? 0 : 1, lean: lean }; }
  function go(to) {
    to = clamp(to, 1, cards.length);
    if (to === page) return;
    pan.x = pan.y = 0;
    // Changing direction halfway through a turn folds the same page back
    if (!turn || (to !== turn.a && to !== turn.b)) { settle(); turn = turnTo(to, 1); }
    page = to; syncPage(); run();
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
    paint(); syncPage();
  }
  function limitPan() {
    var mx = Math.max(0, (box.W - box.w) / 2 + 24), my = Math.max(0, box.H + 48 - box.h);
    pan.x = clamp(pan.x, -mx, mx); pan.y = clamp(pan.y, -my, 0);
  }

  /* ---------- Swipe and scroll ----------
     Up or left turns to the next page, down or right to the previous one. */
  var drag = null, lastTap = null;
  function point(e) { return { x: e.clientX, y: e.clientY, t: e.timeStamp }; }
  function drop() {
    if (!drag) return;
    var d = drag; drag = null;
    els.stage.classList.remove('is-dragging');
    return d;
  }
  function cancelDrag() { var d = drop(); if (d && d.on && zoom <= 1) run(true); }
  els.stage.addEventListener('pointerdown', function (e) {
    if (e.target.closest('button') || (e.pointerType === 'mouse' && e.button !== 0)) return;
    if (!e.isPrimary) { cancelDrag(); return; } // second finger: a pinch
    if (window.visualViewport && visualViewport.scale > 1.01) return; // pinched in: the browser pans
    drag = { id: e.pointerId, a: point(e), last: [point(e)], axis: 'x', by: 0, on: false, book: !!e.target.closest('.tl-book'), pan: { x: pan.x, y: pan.y } };
  });
  els.stage.addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var dx = e.clientX - drag.a.x, dy = e.clientY - drag.a.y;
    if (!drag.on) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 6) return;
      var r = book.el.getBoundingClientRect();
      drag.lean = clamp((drag.a.y - r.top) / r.height * 2 - 1, -1, 1); // where the page was taken hold of
      drag.on = true; drag.axis = Math.abs(dy) > Math.abs(dx) ? 'y' : 'x'; // the first few pixels decide the direction
      if (zoom <= 1) drag.a[drag.axis] += Math.sign(drag.axis === 'y' ? dy : dx) * 6;
      settle();
      els.stage.setPointerCapture(e.pointerId); els.stage.classList.add('is-dragging');
    }
    if (zoom > 1) { pan.x = drag.pan.x + dx; pan.y = drag.pan.y + dy; limitPan(); paint(); return; }
    // The fold follows the finger. No page on that side: the book gives a little instead.
    var by = drag.by = point(e)[drag.axis] - drag.a[drag.axis], to = page + (by < 0 ? 1 : -1);
    settle();
    if (!cards[to - 1]) shift[drag.axis] = by * .12;
    else if (by) { turn = turnTo(to, drag.lean); turn.t = Math.abs(turn.t - clamp(Math.abs(by) / box.W, 0, 1)); }
    drag.last.push(point(e)); if (drag.last.length > 5) drag.last.shift();
    paint();
  });
  els.stage.addEventListener('pointerup', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var d = drop();
    if (!d.on) { tap(e, d.book); return; }
    if (zoom > 1) return;
    var a = d.last[0], ms = e.timeStamp - a.t, v = ms > 0 && ms < 200 ? (point(e)[d.axis] - a[d.axis]) / ms : 0; // px/ms at release
    var dir = d.by < 0 ? 1 : -1, far = Math.abs(d.by) > box.W * .24, flick = Math.abs(v) > .4 && v * dir < 0 && Math.abs(d.by) > 12;
    var back = Math.abs(v) > .4 && v * dir > 0; // pulled back before letting go
    if (turn && (far || flick) && !back) { page += dir; syncPage(); }
    run(true);
  });
  els.stage.addEventListener('pointercancel', cancelDrag);
  els.stage.addEventListener('dragstart', function (e) { e.preventDefault(); });
  // Double-tap the page to zoom
  function tap(e, on) {
    var twice = lastTap && e.timeStamp - lastTap.t < 320 && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 24;
    if (!on || !twice) { lastTap = on ? point(e) : null; return; }
    lastTap = null;
    var b = els.stage.getBoundingClientRect();
    setZoom(zoom > 1 ? 1 : 2, { x: e.clientX - b.left - b.width / 2, y: e.clientY - b.top - b.height / 2 });
  }
  // Mouse wheel and trackpad: one scroll turns one page. A trackpad keeps sending ever smaller steps after the fingers lift,
  // so the rest of a scroll is ignored until it pauses, turns around, or (still going when the page has landed) stops slowing down.
  var wheel = { sum: 0, t: 0, dir: 0, size: 0, steady: 0, turned: 0 }, scrolled = -1e4;
  addEventListener('scroll', function () { scrolled = performance.now(); }, { passive: true });
  els.stage.addEventListener('wheel', function (e) {
    if (e.ctrlKey || !e.cancelable) return;
    if (zoom > 1) { e.preventDefault(); pan.x -= e.deltaX; pan.y -= e.deltaY; settle(); limitPan(); paint(); return; }
    var now = e.timeStamp, d = (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * (e.deltaMode ? 24 : 1), dir = Math.sign(d), size = Math.abs(d);
    if (!d || (!els.full.open && now - scrolled < 160)) return; // the page itself is scrolling past
    var gap = now - wheel.t;
    wheel.steady = gap < 160 && size >= wheel.size ? wheel.steady + 1 : 0;
    if (gap > 600 || dir !== Math.sign(wheel.sum)) wheel.sum = 0;
    if (gap > 160 || dir !== wheel.dir || (now - wheel.turned > TIME && size > 24 && wheel.steady > 1)) wheel.dir = 0;
    wheel.t = now; wheel.size = size;
    if (wheel.dir) { e.preventDefault(); return; }
    if (!cards[page - 1 + dir]) return; // first or last page: scroll the page as usual
    e.preventDefault();
    wheel.sum += d;
    if (Math.abs(wheel.sum) < 30) return;
    wheel.sum = 0; wheel.dir = dir; wheel.turned = now; wheel.steady = 0;
    go(page + dir);
  }, { passive: false });
  if (window.visualViewport) visualViewport.addEventListener('resize', function () { els.stage.classList.toggle('is-pinched', visualViewport.scale > 1.01); });

  els.viewer.addEventListener('keydown', function (e) {
    var to = { ArrowRight: page + 1, ArrowLeft: page - 1, Home: 1, End: cards.length }[e.key];
    var up = e.target === els.stage && { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1 }[e.key];
    if (up && cards[page - 1 + up]) to = page + up;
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
  new ResizeObserver(function () { drop(); settle(); measure(); limitPan(); paint(); }).observe(els.stage);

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
