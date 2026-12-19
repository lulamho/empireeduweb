/* Phòng luyện đề · THPT (phong-luyen-de.html)
   URL: phong-luyen-de.html?mon=toan&nhom=c1
   Subjects › groups (chương / bộ đề) › exams. Desktop picks from the sidebar tree, phones from a
   bottom sheet. Filters: question type, status, search; sort; "Xem thêm" pages by 20.
   The exam bank and the learner's progress below are demo data — replace with the API. */
(function () {
  var root = document.querySelector('.pld');
  if (!root) return;

  var IMG = 'assets/img/pld/';

  /* ---------- Demo data ---------- */
  function chapters(list) {
    return list.map(function (name, k) {
      return { id: 'c' + (k + 1), short: 'Chương ' + (k + 1), name: name, count: 30, kind: 'chapter' };
    });
  }
  function sets(on, sch) {
    var g = [{ id: 'on-tap', short: 'Ôn tập THPT 2026', name: 'Ôn tập THPT 2026', count: on, kind: 'set' }];
    if (sch) g.push({ id: 'truong-so', short: 'Trường, Sở 2026', name: 'Trường, Sở 2026', count: sch, kind: 'set' });
    return g;
  }
  var SUBJECTS = [
    { id: 'toan', name: 'Toán học', short: 'Toán học', icon: 'sub-toan.svg', tint: '#faf1e5', count: 395,
      branches: [
        { label: 'Chuyên đề theo chương', groups: chapters([
          'Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số',
          'Vectơ và hệ trục tọa độ trong không gian',
          'Các số đặc trưng đo mức độ phân tán của mẫu số liệu ghép nhóm',
          'Nguyên hàm và tích phân',
          'Phương pháp tọa độ trong không gian',
          'Xác suất có điều kiện'
        ]) },
        { label: 'Bộ đề chuẩn cấu trúc', groups: sets(51, 164) }
      ] },
    { id: 'anh', name: 'Tiếng Anh', short: 'Tiếng Anh', icon: 'sub-anh.svg', tint: '#f6effe', count: 80, branches: [{ label: 'Bộ đề chuẩn cấu trúc', groups: sets(30, 50) }] },
    { id: 'ly', name: 'Vật lí', short: 'Vật lí', icon: 'sub-ly.svg', tint: '#faf1e5', count: 123, branches: [{ label: 'Bộ đề chuẩn cấu trúc', groups: sets(43, 80) }] },
    { id: 'hoa', name: 'Hóa học', short: 'Hóa học', icon: 'sub-hoa.svg', tint: '#e8f0fe', count: 54, branches: [{ label: 'Bộ đề chuẩn cấu trúc', groups: sets(20, 34) }] },
    { id: 'sinh', name: 'Sinh học', short: 'Sinh học', icon: 'sub-sinh.svg', tint: '#eaf8f1', count: 67, branches: [{ label: 'Bộ đề chuẩn cấu trúc', groups: sets(25, 42) }] },
    { id: 'su', name: 'Lịch sử', short: 'Lịch sử', icon: 'sub-su.svg', tint: '#fbecea', count: 104, branches: [{ label: 'Bộ đề chuẩn cấu trúc', groups: sets(36, 68) }] },
    { id: 'dia', name: 'Địa lí', short: 'Địa lí', icon: 'sub-dia.svg', tint: '#e5f5f7', count: 108, branches: [{ label: 'Bộ đề chuẩn cấu trúc', groups: sets(38, 70) }] },
    { id: 'gdkt', name: 'GDKT & Pháp luật', short: 'GDKT & PL', icon: 'sub-gdkt.svg', tint: '#fcecf8', count: 99, branches: [{ label: 'Bộ đề chuẩn cấu trúc', groups: sets(35, 64) }] },
    { id: 'tin', name: 'Tin học', short: 'Tin học', icon: 'sub-tin.svg', tint: '#e8f0fe', count: 2, branches: [{ label: 'Bộ đề chuẩn cấu trúc', groups: sets(2, 0) }] }
  ];
  // The learner's results, by "subject/group/exam number"
  var PROGRESS = {
    'toan/c1/1': { state: 'done', last: 7.5, best: 8.25 },
    'toan/c1/2': { state: 'done', last: 6, best: 6 },
    'toan/c1/3': { state: 'doing', left: 24 },
    'toan/c1/11': { state: 'done', last: 7, best: 7.75 },
    'toan/c1/12': { state: 'done', last: 5.5, best: 6.5 },
    'toan/c1/21': { state: 'done', last: 8, best: 8 },
    'toan/c1/22': { state: 'done', last: 6.75, best: 7.25 }
  };
  var TYPES = [
    { id: 'all', label: 'Tất cả dạng' },
    { id: 'mc', label: 'Nhiều lựa chọn' },
    { id: 'tf', label: 'Đúng/Sai' },
    { id: 'short', label: 'Trả lời ngắn' },
    { id: 'full', label: 'Đủ 3 phần' }
  ];
  var TYPE_LONG = { mc: 'trắc nghiệm nhiều lựa chọn', tf: 'đúng/sai', short: 'trả lời ngắn', full: 'đề đầy đủ 3 phần' };

  function exams(subject, group) {
    var out = [];
    for (var n = 1; n <= group.count; n++) {
      // A chương has 10 of each part type; a bộ đề has full exams
      var type = group.kind === 'chapter' ? (n <= 10 ? 'mc' : n <= 20 ? 'tf' : 'short') : 'full';
      out.push({
        n: n, name: 'Đề ' + pad(n), type: type,
        parts: type === 'full' ? 3 : 1, minutes: type === 'full' ? 90 : 60,
        p: PROGRESS[subject.id + '/' + group.id + '/' + n] || { state: 'todo' }
      });
    }
    return out;
  }

  /* ---------- Helpers ---------- */
  function $(s, el) { return (el || document).querySelector(s); }
  function $$(s, el) { return Array.prototype.slice.call((el || document).querySelectorAll(s)); }
  function pad(n) { return n < 10 ? '0' + n : String(n); }
  function score(v) { return (v % 1 ? String(v) : v.toFixed(1)).replace('.', ','); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function fold(s) { return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'd').toLowerCase(); }
  function findSubject(id) { return SUBJECTS.filter(function (s) { return s.id === id; })[0]; }
  function groupsOf(s) { return s.branches.reduce(function (a, b) { return a.concat(b.groups); }, []); }
  function findGroup(s, id) { return groupsOf(s).filter(function (g) { return g.id === id; })[0]; }
  function branchOf(s, g) { return s.branches.filter(function (b) { return b.groups.indexOf(g) > -1; })[0]; }
  function groupTitle(g) { return g.kind === 'chapter' ? g.short + '. ' + g.name : g.name; }
  function arrow() { return '<img class="pld-btn__arrow" src="' + IMG + 'ic-arrow-white.svg" width="24" height="24" alt="">'; }

  /* ---------- State ---------- */
  var q = new URLSearchParams(location.search);
  var subject = findSubject(q.get('mon')) || SUBJECTS[0];
  var group = findGroup(subject, q.get('nhom')) || groupsOf(subject)[0];
  var list = [], filter = { type: 'all', status: 'all', q: '', sort: 'order' }, shown = 10, PAGE = 10, MORE = 20;
  var loadTimer;

  var els = {
    subjects: $('[data-pld-subjects]'), group: $('[data-pld-group]'), types: $('[data-pld-types]'),
    search: $('[data-pld-search]'), sort: $('[data-pld-sort]'), rows: $('[data-pld-rows]'),
    listTitle: $('[data-pld-list-title]'), listCount: $('[data-pld-list-count]'),
    empty: $('[data-pld-empty]'), emptySub: $('[data-pld-empty-sub]'), more: $('[data-pld-more]'), moreLabel: $('[data-pld-more-label]'),
    picker: $('[data-pld-picker]'), pickerSub: $('[data-pld-picker-sub]'), pickerTitle: $('[data-pld-picker-title]'),
    sheet: $('[data-pld-sheet]'), tiles: $('[data-pld-tiles]'), sheetGroups: $('[data-pld-sheet-groups]')
  };

  /* ---------- Sidebar (desktop) ---------- */
  function treeHTML(s, cls) {
    return s.branches.map(function (b) {
      var total = b.groups.reduce(function (a, g) { return a + g.count; }, 0);
      return '<p class="pld-label ' + (cls || '') + '">' + esc(b.label) + ' · ' + total + '</p>' +
        '<ul class="pld-tree">' + b.groups.map(function (g) {
          var on = s === subject && g === group;
          var label = cls ? (g.kind === 'chapter' ? 'Ch.' + g.id.slice(1) + ' · ' + g.name : g.name) : g.short;
          return '<li><button class="pld-tree__item' + (on ? ' is-active' : '') + '" type="button" data-subject="' + s.id + '" data-group="' + g.id + '"' +
            (on ? ' aria-current="true"' : '') + '><span>' + esc(label) + '</span><b>' + g.count + '</b></button></li>';
        }).join('') + '</ul>';
    }).join('');
  }
  function renderSide() {
    els.subjects.innerHTML = SUBJECTS.map(function (s) {
      var on = s === subject;
      return '<li>' +
        '<button class="pld-subject' + (on ? ' is-active' : '') + '" type="button" aria-expanded="' + on + '" data-subject="' + s.id + '" style="--tint:' + s.tint + '">' +
          '<span class="pld-subject__ic"><img src="' + IMG + s.icon + '" width="22" height="22" alt=""></span>' +
          '<span class="pld-subject__name">' + esc(s.name) + '</span><span class="pld-count">' + s.count + '</span></button>' +
        (on ? '<div class="pld-branch">' + treeHTML(s) + '</div>' : '') +
        '</li>';
    }).join('');
  }

  /* ---------- Bottom sheet (phones) ---------- */
  var sheetSubject = subject;
  function renderSheet() {
    els.tiles.innerHTML = SUBJECTS.map(function (s) {
      var on = s === sheetSubject;
      return '<button class="pld-tile' + (on ? ' is-active' : '') + '" type="button" aria-pressed="' + on + '" data-tile="' + s.id + '" style="--tint:' + s.tint + '">' +
        '<span class="pld-subject__ic"><img src="' + IMG + s.icon + '" width="22" height="22" alt=""></span>' +
        '<span class="pld-tile__name">' + esc(s.short) + '</span><span class="pld-tile__count">' + s.count + '</span></button>';
    }).join('');
    els.sheetGroups.innerHTML = treeHTML(sheetSubject, 'pld-label--flush');
  }
  function openSheet() {
    sheetSubject = subject; renderSheet();
    if (els.sheet.showModal) els.sheet.showModal(); else els.sheet.setAttribute('open', '');
    var cur = $('.pld-tree__item.is-active', els.sheet) || $('.pld-tile', els.sheet);
    if (cur) cur.focus();
  }
  function closeSheet() { if (els.sheet.open) els.sheet.close(); }

  /* ---------- Group card ---------- */
  function counts() {
    var c = { done: 0, doing: null, firstTodo: null, best: null };
    list.forEach(function (e) {
      if (e.p.state === 'done') { c.done++; if (c.best === null || e.p.best > c.best) c.best = e.p.best; }
      else if (e.p.state === 'doing' && !c.doing) c.doing = e;
      else if (e.p.state === 'todo' && !c.firstTodo) c.firstTodo = e;
    });
    return c;
  }
  function makeup() {
    var by = {};
    list.forEach(function (e) { by[e.type] = (by[e.type] || 0) + 1; });
    return [list.length + ' đề'].concat(['mc', 'tf', 'short', 'full'].filter(function (t) { return by[t]; }).map(function (t) {
      return by[t] + ' ' + TYPE_LONG[t];
    })).join(' · ');
  }
  function renderGroup() {
    var c = counts(), n = list.length, title = groupTitle(group);
    var fresh = !c.done && !c.doing;
    els.group.classList.toggle('is-fresh', fresh);
    if (fresh) {
      var first = list[0];
      els.group.innerHTML =
        '<h3 class="pld-group__title"><span class="pld-group__full">' + esc(title) + '</span><span class="pld-group__short">' + esc(group.name) + '</span></h3>' +
        '<p class="pld-group__meta">' + esc(makeup()) + '</p>' +
        '<div class="pld-group__start"><p>Bạn chưa làm đề nào trong ' + (group.kind === 'chapter' ? 'chương' : 'bộ đề') + ' này. Bắt đầu với ' +
          TYPE_LONG[first.type].replace('trắc nghiệm', 'đề trắc nghiệm') + ', ' + first.minutes + ' phút.</p>' +
          '<a class="pld-btn" href="#">Bắt đầu · ' + first.name + '</a></div>';
      return;
    }
    var next = c.doing || c.firstTodo, pct = n ? c.done / n * 100 : 0;
    els.group.innerHTML =
      '<span class="pld-group__ic"><img src="' + IMG + 'ic-folder-white.svg" width="22" height="22" alt=""></span>' +
      '<div class="pld-group__info">' +
        '<h3 class="pld-group__title"><span class="pld-group__full">' + esc(title) + '</span><span class="pld-group__short">' + esc(group.name) + '</span></h3>' +
        '<p class="pld-group__meta">' + esc(makeup()) + '</p>' +
        '<div class="pld-group__progress"><span class="pld-group__bar" role="progressbar" aria-label="Tiến độ" aria-valuemin="0" aria-valuemax="' + n + '" aria-valuenow="' + c.done + '"><span style="width:' + pct + '%"></span></span>' +
          '<b>' + c.done + '/' + n + '<span class="pld-group__unit"> đề đã làm</span></b></div>' +
      '</div>' +
      (next ? '<a class="pld-btn pld-group__go" href="#">Làm tiếp · ' + next.name + '</a>'
            : '<a class="pld-btn pld-btn--ghost pld-group__go" href="#">Xem kết quả</a>');
  }

  /* ---------- Filters ---------- */
  function renderTypes() {
    var by = { all: list.length };
    list.forEach(function (e) { by[e.type] = (by[e.type] || 0) + 1; });
    var types = TYPES.filter(function (t) { return by[t.id]; });
    if (!by[filter.type]) filter.type = 'all';
    els.types.innerHTML = types.map(function (t) {
      var on = t.id === filter.type;
      return '<button class="pld-chip' + (on ? ' is-active' : '') + '" type="button" aria-pressed="' + on + '" data-type="' + t.id + '">' +
        esc(t.label) + '<span class="pld-chip__n">' + by[t.id] + '</span></button>';
    }).join('');
    els.search.placeholder = 'Tìm đề trong ' + (group.kind === 'chapter' ? 'chương' : 'bộ đề') + ' này…';
  }
  function filtered() {
    var needle = fold(filter.q.trim());
    var out = list.filter(function (e) {
      if (filter.type !== 'all' && e.type !== filter.type) return false;
      if (filter.status !== 'all' && e.p.state !== filter.status) return false;
      if (needle) {
        var hay = fold(e.name + ' ' + TYPES.filter(function (t) { return t.id === e.type; })[0].label);
        if (hay.indexOf(needle) < 0 && String(e.n) !== needle) return false;
      }
      return true;
    });
    var rank = { doing: 0, todo: 1, done: 2 };
    if (filter.sort === 'todo') out.sort(function (a, b) { return rank[a.p.state] - rank[b.p.state] || a.n - b.n; });
    if (filter.sort === 'best') out.sort(function (a, b) { return (b.p.best || -1) - (a.p.best || -1) || a.n - b.n; });
    return out;
  }

  /* ---------- List ---------- */
  function rowHTML(e) {
    var p = e.p, st = p.state === 'todo' ? 'todo' : p.state;
    var no = st === 'done'
      ? '<img src="' + IMG + 'ic-check-circle.svg" width="20" height="20" alt="Đã làm">'
      : pad(e.n);
    var mstatus = st === 'done' ? 'Cao nhất ' + score(p.best) + ' · gần nhất ' + score(p.last)
      : st === 'doing' ? 'Đang làm dở · còn ' + p.left + '\'' : 'Chưa làm';
    var aside;
    if (st === 'done') {
      aside = '<div class="pld-row__scores"><span class="pld-score"><b>' + score(p.last) + '</b>Gần nhất</span>' +
        '<span class="pld-score pld-score--best"><b>' + score(p.best) + '</b>Cao nhất</span></div>' +
        '<a class="pld-pill" href="#"><img src="' + IMG + 'ic-folder.svg" width="14" height="14" alt="">PDF<span class="sr-only"> ' + e.name + '</span></a>' +
        '<a class="pld-pill" href="#"><img src="' + IMG + 'ic-video.svg" width="14" height="14" alt="">Video<span class="sr-only"> chữa ' + e.name + '</span></a>';
    } else {
      aside = '<p class="pld-row__status">' + (st === 'doing' ? 'Đang làm dở · còn ' + p.left + ' phút' : 'Chưa làm') + '</p>';
    }
    var btn = st === 'done' ? '<a class="pld-btn pld-btn--ghost pld-btn--sm" href="#">Làm lại<span class="sr-only"> ' + e.name + '</span></a>'
      : '<a class="pld-btn" href="#">' + (st === 'doing' ? 'Làm tiếp' : 'Vào thi') + '<span class="sr-only"> ' + e.name + '</span>' + arrow() + '</a>';
    return '<li class="pld-row" data-state="' + st + '">' +
      '<span class="pld-row__no" aria-hidden="' + (st !== 'done') + '">' + no + '</span>' +
      '<div class="pld-row__info"><p class="pld-row__name">' + e.name + '</p>' +
        '<p class="pld-row__meta"><span class="pld-tag">' + esc(TYPES.filter(function (t) { return t.id === e.type; })[0].label) + '</span>' +
        '<span class="pld-meta pld-meta--parts"><img src="' + IMG + 'ic-quiz.svg" width="13" height="13" alt="">' + e.parts + ' phần</span>' +
        '<span class="pld-meta"><img src="' + IMG + 'ic-clock.svg" width="13" height="13" alt="">' + e.minutes + ' phút</span></p>' +
        '<p class="pld-row__mstatus">' + mstatus + '</p></div>' +
      aside + btn + '</li>';
  }
  function skeleton() {
    els.rows.innerHTML = new Array(5).join('.').split('.').map(function () {
      return '<li class="pld-row pld-row--skeleton" aria-hidden="true"><span class="pld-sk pld-sk--no"></span>' +
        '<span class="pld-sk__text"><span class="pld-sk pld-sk--a"></span><span class="pld-sk pld-sk--b"></span></span><span class="pld-sk pld-sk--btn"></span></li>';
    }).join('');
    els.empty.hidden = true; els.more.hidden = true;
    els.listCount.textContent = 'Đang tải…';
  }
  function renderList() {
    var rows = filtered(), n = rows.length, show = Math.min(shown, n);
    var t = TYPES.filter(function (x) { return x.id === filter.type; })[0];
    els.listTitle.textContent = t.label + ' · ' + n + ' đề';
    els.listCount.textContent = 'Hiển thị ' + show + ' / ' + n;
    els.rows.innerHTML = rows.slice(0, show).map(rowHTML).join('');
    els.empty.hidden = n > 0;
    if (!n) {
      var bits = [];
      if (filter.q.trim()) bits.push('“' + filter.q.trim() + '”');
      if (filter.type !== 'all') bits.push(t.label);
      if (filter.status !== 'all') bits.push($('[data-pld-status="' + filter.status + '"]').textContent);
      els.emptySub.textContent = bits.join(' · ') + ' — ' + group.short + ' có ' + list.length + ' đề';
    }
    var left = n - show;
    els.more.hidden = left <= 0;
    els.moreLabel.textContent = 'Xem thêm ' + Math.min(MORE, left) + ' đề';
  }

  /* ---------- Choosing ---------- */
  function syncPicker() {
    els.pickerSub.textContent = subject.name + ' · ' + branchOf(subject, group).label;
    els.pickerTitle.textContent = group.short + ' · ' + group.count + ' đề';
  }
  function select(s, g, opts) {
    subject = s; group = g || groupsOf(s)[0];
    list = exams(subject, group);
    filter.type = 'all'; filter.status = 'all'; filter.q = ''; shown = PAGE;
    els.search.value = '';
    $$('[data-pld-status]').forEach(function (b) { var on = b.dataset.pldStatus === 'all'; b.classList.toggle('is-active', on); b.setAttribute('aria-pressed', on); });
    renderSide(); syncPicker(); renderGroup(); renderTypes();
    var u = new URL(location.href); u.searchParams.set('mon', subject.id); u.searchParams.set('nhom', group.id);
    history.replaceState(null, '', u);
    clearTimeout(loadTimer);
    if (opts && opts.instant) { renderList(); return; }
    // Only the list shows a skeleton while a group loads; sidebar and card stay put
    skeleton();
    loadTimer = setTimeout(renderList, 260);
  }

  /* ---------- Events ---------- */
  els.subjects.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    var s = findSubject(b.dataset.subject);
    if (b.classList.contains('pld-subject')) { if (s !== subject) select(s); return; }
    var g = findGroup(s, b.dataset.group);
    if (g && g !== group) select(s, g);
  });
  els.types.addEventListener('click', function (e) {
    var b = e.target.closest('[data-type]');
    if (!b) return;
    filter.type = b.dataset.type; shown = PAGE;
    $$('[data-type]', els.types).forEach(function (x) { var on = x === b; x.classList.toggle('is-active', on); x.setAttribute('aria-pressed', on); });
    renderList();
  });
  $$('[data-pld-status]').forEach(function (b) {
    b.addEventListener('click', function () {
      filter.status = b.dataset.pldStatus; shown = PAGE;
      $$('[data-pld-status]').forEach(function (x) { var on = x === b; x.classList.toggle('is-active', on); x.setAttribute('aria-pressed', on); });
      renderList();
    });
  });
  els.search.addEventListener('input', function () { filter.q = els.search.value; shown = PAGE; renderList(); });
  els.sort.addEventListener('change', function () { filter.sort = els.sort.value; renderList(); });
  els.more.addEventListener('click', function () {
    var first = shown;
    shown += MORE; renderList();
    var row = els.rows.children[first];
    if (row) { var a = row.querySelector('a'); if (a) a.focus({ preventScroll: true }); }
  });
  $('[data-pld-clear]').addEventListener('click', function () {
    filter.type = 'all'; filter.status = 'all'; filter.q = ''; shown = PAGE; els.search.value = '';
    $$('[data-pld-status]').forEach(function (x) { var on = x.dataset.pldStatus === 'all'; x.classList.toggle('is-active', on); x.setAttribute('aria-pressed', on); });
    renderTypes(); renderList();
  });

  els.picker.addEventListener('click', openSheet);
  els.sheet.addEventListener('click', function (e) {
    if (e.target === els.sheet || e.target.closest('[data-pld-sheet-close]')) { closeSheet(); return; }
    var tile = e.target.closest('[data-tile]');
    if (tile) { sheetSubject = findSubject(tile.dataset.tile); renderSheet(); $('[data-tile="' + sheetSubject.id + '"]', els.sheet).focus(); return; }
    var item = e.target.closest('[data-group]');
    if (item) {
      var s = findSubject(item.dataset.subject);
      closeSheet(); select(s, findGroup(s, item.dataset.group));
      els.picker.focus();
    }
  });
  // The sheet only makes sense on phones; close it if the screen grows
  matchMedia('(min-width: 1024px)').addEventListener('change', function (m) { if (m.matches) closeSheet(); });

  /* ---------- Desktop account menu in the top bar ---------- */
  var acct = $('[data-tb-account]');
  if (acct) {
    var toggle = $('[data-tb-account-toggle]', acct), menu = $('.tb-account__menu', acct);
    var setOpen = function (on) { toggle.setAttribute('aria-expanded', on); menu.hidden = !on; };
    toggle.addEventListener('click', function () { setOpen(menu.hidden); if (!menu.hidden) menu.querySelector('.menu-link').focus(); });
    document.addEventListener('click', function (e) { if (!menu.hidden && !acct.contains(e.target)) setOpen(false); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !menu.hidden) { setOpen(false); toggle.focus(); } });
    document.addEventListener('authchange', function () { setOpen(false); });
  }

  select(subject, group, { instant: true });
})();
