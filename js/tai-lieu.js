/* Tài liệu (tai-lieu.html)
   URL: tai-lieu.html?ky-thi=thpt|hsa&lop=11&bo=cuoi-ki-2&de=12&tep=handout&mo=lat-sach|cuon-trang (defaults are left out)
   Exam (tabs) › class › set (chips) › exam list, with a page preview next to it.
   Below 1024px the preview opens full screen. "Mở đề" opens the exam in a window (mo=…), as a book or as one long scroll.
   The list is in js/tai-lieu-data.js, the book itself in js/tai-lieu-book.js. */
(function () {
  var root = document.querySelector('.tl');
  if (!root) return;

  var IMG = 'assets/img/tai-lieu/', PDF = 'assets/files/tai-lieu/', SIZE = 10, ZOOMS = TLBook.ZOOMS;

  /* ---------- Demo data ---------- */
  // Every exam shows the same few demo pages; give each exam its own files when the API is ready
  var FILES = [
    { id: 'de-thi', name: 'Đề thi', pages: 6 },
    { id: 'handout', name: 'Handout', pages: 4 },
    { id: 'loi-giai', name: 'Lời giải', pages: 4 }
  ];
  function pagesOf(f) {
    var list = [];
    for (var n = 1; n <= f.pages; n++) list.push({ src: IMG + f.id + '-' + n + '.jpg', alt: f.name + ' trang ' + n });
    return list;
  }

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
    'side', 'viewer', 'none', 'expand', 'files', 'stage', 'sheet', 'sheet-opts', 'full', 'modal', 'modal-files', 'modal-stage', 'doc', 'thumbs', 'download'].forEach(function (k) {
    els[k.replace(/-(.)/g, function (m, c) { return c.toUpperCase(); })] = $('[data-tl-' + k + ']');
  });

  /* ---------- State ---------- */
  var roomId, room, exam, file;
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
    put('mo', els.modal.open && modal.view);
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
    if (!exam) { book.open([]); return; }
    $$('[data-tl-name]').forEach(function (el) { el.textContent = exam.name; });
    $$('[data-tl-meta]').forEach(function (el) { el.textContent = exam.meta; });
    els.viewer.setAttribute('aria-label', 'Xem trước: ' + exam.name);
    setFile(fileId);
  }
  function setFile(id, at) {
    file = FILES.filter(function (f) { return f.id === id && (f.id !== 'handout' || exam.handout); })[0] || FILES[0];
    els.files.innerHTML = els.modalFiles.innerHTML = FILES.map(function (f) {
      var none = f.id === 'handout' && !exam.handout;
      return '<button class="tl-file" type="button" aria-pressed="' + (f === file) + '" data-file="' + f.id + '"' + (none ? ' disabled title="Đề này chưa có Handout"' : '') + '>' + f.name + '</button>';
    }).join('');
    els.download.href = PDF + file.id + '.pdf';
    els.download.download = (exam.name + ' - ' + file.name).replace(/[\\/:*?"<>|]/g, '-') + '.pdf';
    book.open(pagesOf(file), at);
  }

  // Page number, step buttons and zoom around a document
  function syncBar(box, page, total, zoom) {
    $$('[data-tl-page]', box).forEach(function (el) { el.textContent = page; });
    $$('[data-tl-total]', box).forEach(function (el) { el.textContent = total; });
    $$('[data-tl-step]', box).forEach(function (b) { var to = page + Number(b.dataset.tlStep); b.disabled = to < 1 || to > total; });
    $$('[data-tl-zoom-value]', box).forEach(function (el) { el.textContent = Math.round(zoom * 100) + '%'; });
    $$('[data-tl-zoom]', box).forEach(function (b) { b.disabled = nextZoom(zoom, b) === undefined; });
  }
  function nextZoom(zoom, b) { return ZOOMS[ZOOMS.indexOf(zoom) + Number(b.dataset.tlZoom)]; }

  var book = TLBook(els.stage, function () { syncBar(els.viewer, book.page, book.total, book.zoom); });
  els.viewer.addEventListener('keydown', book.key);
  els.viewer.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.tlStep) {
      book.go(book.page + Number(b.dataset.tlStep));
      if (b.disabled) els.stage.focus({ preventScroll: true });
    } else if (b.dataset.tlZoom) book.zoom = nextZoom(book.zoom, b);
    else if (b.dataset.file) {
      if (b.dataset.file === file.id) return;
      setFile(b.dataset.file); saveURL(); $('[aria-pressed="true"]', els.files).focus({ preventScroll: true });
    } else if (b === els.expand) { if (els.full.open) closeFull(); else openFull(); }
    else if (b.hasAttribute('data-tl-close')) closeFull();
    else if (b.hasAttribute('data-tl-open')) { openModal('lat-sach', b); saveURL(true, { modal: true }); }
  });

  /* ---------- "Mở đề": the exam in a window (12480:18521, 12480:18590) ----------
     Two views of the same file: lat-sach (the book) and cuon-trang (every page in one scroll, with thumbnails).
     It opens on the page the preview shows, and the preview follows when it closes. */
  var modal = { view: 'lat-sach', page: 1, zoom: 1, from: null, auto: 0 };
  var modalBook = TLBook(els.modalStage, function () { modal.page = modalBook.page; modal.zoom = modalBook.zoom; syncModal(); });

  function openModal(name, from) {
    if (els.modal.open || !exam) return;
    if (els.full.open && !phone.matches) shut();
    book.rest(); modal.from = from || null;
    document.documentElement.classList.add('has-tl-modal');
    els.modal.showModal();
    showModal(name, book.page);
  }
  function showModal(name, page) {
    var scroll = name === 'cuon-trang', list = pagesOf(file);
    stopScroll(); modal.view = scroll ? name : 'lat-sach'; modal.page = page; modal.zoom = 1;
    els.modal.dataset.view = modal.view;
    $$('[data-tl-view]', els.modal).forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.tlView === modal.view); });
    if (scroll) {
      els.thumbs.innerHTML = list.map(function (p, i) {
        return '<button class="tl-thumb" type="button" aria-label="Trang ' + (i + 1) + '" data-page="' + (i + 1) + '"><img src="' + p.src + '" width="1240" height="1730" alt="" draggable="false"><span aria-hidden="true">' + (i + 1) + '</span></button>';
      }).join('');
      els.doc.innerHTML = list.map(function (p) { return '<div class="tl-doc__page"><img src="' + p.src + '" width="1240" height="1730" alt="' + p.alt + '" draggable="false"></div>'; }).join('');
      els.doc.style.setProperty('--zoom', 1);
      els.doc.scrollTop = pageTop(page); els.doc.scrollLeft = 0;
      syncModal();
    } else { els.doc.innerHTML = els.thumbs.innerHTML = ''; modalBook.open(list, page); }
    (scroll ? els.doc : els.modalStage).focus({ preventScroll: true });
  }
  function syncModal() {
    syncBar(els.modal, modal.page, file.pages, modal.zoom);
    $$('.tl-thumb', els.thumbs).forEach(function (b) {
      var on = Number(b.dataset.page) === modal.page;
      if (on === (b.getAttribute('aria-current') === 'true')) return;
      if (!on) { b.removeAttribute('aria-current'); return; }
      b.setAttribute('aria-current', 'true');
      // Keep the current thumbnail in sight without moving anything else
      var t = els.thumbs, across = t.scrollWidth > t.clientWidth, gap = across ? 12 : 24;
      if (across) t.scrollLeft = clamp(t.scrollLeft, b.offsetLeft + b.offsetWidth + gap - t.clientWidth, b.offsetLeft - gap);
      else t.scrollTop = clamp(t.scrollTop, b.offsetTop + b.offsetHeight + gap - t.clientHeight, b.offsetTop - gap);
    });
  }
  function pageTop(n) { var p = els.doc.children[n - 1]; return p ? p.offsetTop - els.doc.firstElementChild.offsetTop : 0; }
  function stopScroll() { cancelAnimationFrame(modal.auto); modal.auto = 0; }
  function scrollToPage(n) {
    n = clamp(n, 1, file.pages); stopScroll();
    modal.page = n; syncModal();
    var a = els.doc.scrollTop, b = Math.min(pageTop(n), els.doc.scrollHeight - els.doc.clientHeight), start = 0;
    if (calm.matches) { els.doc.scrollTop = b; return; }
    modal.auto = requestAnimationFrame(function step(now) {
      start = start || now;
      var k = clamp((now - start) / 300, 0, 1);
      els.doc.scrollTop = mix(a, b, 1 - Math.pow(1 - k, 3));
      modal.auto = k < 1 ? requestAnimationFrame(step) : 0;
    });
  }
  function modalGo(n) { if (modal.view === 'cuon-trang') scrollToPage(n); else modalBook.go(n); }
  // The current page is the one crossing a line 40% down the window; at the very end it is the last one
  els.doc.addEventListener('scroll', function () {
    if (modal.auto || !els.doc.children.length) return;
    var d = els.doc, line = d.scrollTop + d.clientHeight * .4, n = 1;
    if (d.scrollTop + d.clientHeight >= d.scrollHeight - 2 && d.scrollTop > 0) n = file.pages;
    else while (n < file.pages && d.children[n].offsetTop <= line) n++;
    if (n !== modal.page) { modal.page = n; syncModal(); }
  }, { passive: true });
  ['wheel', 'pointerdown', 'keydown'].forEach(function (t) { els.doc.addEventListener(t, stopScroll, { passive: true }); });
  function zoomDoc(z) {
    if (!z) return;
    var d = els.doc, h = d.clientHeight / 2, at = (d.scrollTop + h) / d.scrollHeight;
    stopScroll(); modal.zoom = z; d.style.setProperty('--zoom', z);
    d.scrollTop = at * d.scrollHeight - h; d.scrollLeft = (d.scrollWidth - d.clientWidth) / 2;
    syncModal();
  }

  function closeModal() {
    if (!els.modal.open) return;
    // Opened from the page: it is its own history step, so the back button and this do the same thing
    if (history.state && history.state.modal) { history.back(); return; }
    hideModal(); saveURL();
  }
  function hideModal() {
    if (!els.modal.open) return;
    stopScroll(); modalBook.rest(); els.modal.close();
    document.documentElement.classList.remove('has-tl-modal');
    setFile(file.id, modal.page);
    els.doc.innerHTML = els.thumbs.innerHTML = ''; modalBook.open([]);
    var back = modal.from && modal.from.offsetParent ? modal.from : els.stage;
    back.focus({ preventScroll: true });
  }
  els.modal.addEventListener('cancel', function (e) { e.preventDefault(); closeModal(); });
  // A click on the dark area closes it, but not a drag that started inside and ended there
  var pressed = null;
  els.modal.addEventListener('pointerdown', function (e) { pressed = e.target; });
  els.modal.addEventListener('click', function (e) {
    if (e.target === els.modal) { if (pressed === els.modal) closeModal(); return; }
    var b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.tlStep) { modalGo(modal.page + Number(b.dataset.tlStep)); if (b.disabled) (modal.view === 'cuon-trang' ? els.doc : els.modalStage).focus({ preventScroll: true }); }
    else if (b.dataset.page) scrollToPage(Number(b.dataset.page));
    else if (b.dataset.tlZoom) { if (modal.view === 'cuon-trang') zoomDoc(nextZoom(modal.zoom, b)); else modalBook.zoom = nextZoom(modalBook.zoom, b); }
    else if (b.dataset.tlView) { if (b.dataset.tlView !== modal.view) { showModal(b.dataset.tlView, modal.page); saveURL(); b.focus({ preventScroll: true }); } }
    else if (b.dataset.file) {
      if (b.dataset.file === file.id) return;
      setFile(b.dataset.file); showModal(modal.view, 1); saveURL(); $('[aria-pressed="true"]', els.modalFiles).focus({ preventScroll: true });
    } else if (b.hasAttribute('data-tl-modal-close')) closeModal();
  });
  els.modal.addEventListener('keydown', function (e) {
    if (modal.view === 'lat-sach') { modalBook.key(e); return; }
    var d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!d || modal.zoom > 1 || e.metaKey || e.ctrlKey || e.altKey) return;
    e.preventDefault(); scrollToPage(modal.page + d);
  });

  /* ---------- Full screen: phones, and "Toàn màn hình" ---------- */
  function openFull() {
    if (els.full.open || !exam) return;
    book.rest(); els.full.appendChild(els.viewer); els.full.showModal();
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
    book.rest(); els.full.close(); els.side.insertBefore(els.viewer, els.none);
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
    if (q.get('mo') && exam) openModal(q.get('mo'));
  }

  els.rooms.addEventListener('click', function (e) {
    var a = e.target.closest('[data-room]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault();
    if (a.dataset.room === roomId) return;
    showRoom(a.dataset.room); saveURL(true); $('.is-active', els.rooms).focus({ preventScroll: true });
  });
  window.addEventListener('popstate', function () {
    if (els.modal.open) { hideModal(); saveURL(); return; }
    if (history.state && history.state.modal && els.full.open) { openModal(new URLSearchParams(location.search).get('mo')); return; } // forward again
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
