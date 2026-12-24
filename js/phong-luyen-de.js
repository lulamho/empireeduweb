/* Phòng luyện đề · THPT (phong-luyen-de.html)
   URL: phong-luyen-de.html?mon=toan&nhom=c1
   Subjects › groups (chương / bộ đề) › exams. Desktop: subject tabs + group sidebar, search and sort.
   Phones: bottom-sheet picker + question-type chips. "Xem thêm" pages by 20.
   The exam bank and the learner's progress below are demo data — replace with the API. */
(function () {
  var root = document.querySelector('.pld');
  if (!root) return;

  var IMG = 'assets/img/pld/';

  /* ---------- Demo data ---------- */
  function chapters(list) {
    return list.map(function (c, k) {
      return { id: 'c' + (k + 1), short: 'Chương ' + (k + 1), name: c[0], topic: c[1], count: 30, kind: 'chapter' };
    });
  }
  function sets(on, sch) {
    var g = [{ id: 'on-tap', short: 'Ôn tập THPT 2026', name: 'Ôn tập THPT 2026', topic: 'Cấu trúc mới', count: on, kind: 'set' }];
    if (sch) g.push({ id: 'truong-so', short: 'Trường & Sở 2026', name: 'Trường & Sở 2026', topic: 'Tổng hợp toàn quốc', count: sch, kind: 'set' });
    return g;
  }
  var SUBJECTS = [
    { id: 'toan', name: 'Toán học', short: 'Toán học', icon: 'sub-toan.svg', tint: '#faf1e5', count: 395,
      branches: [
        { label: 'Chuyên đề theo chương', groups: chapters([
          ['Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số', 'Ứng dụng đạo hàm'],
          ['Vectơ và hệ trục tọa độ trong không gian', 'Vectơ & Tọa độ Oxyz'],
          ['Các số đặc trưng đo mức độ phân tán của mẫu số liệu ghép nhóm', 'Thống kê mẫu ghép nhóm'],
          ['Nguyên hàm và tích phân', 'Nguyên hàm & Tích phân'],
          ['Phương pháp tọa độ trong không gian', 'Mặt phẳng, đường thẳng, mặt cầu'],
          ['Xác suất có điều kiện', 'Xác suất có điều kiện']
        ]) },
        { label: 'Bộ đề chuẩn cấu trúc', groups: sets(51, 164) },
        { label: 'Bộ đề học kì 1 · 2', groups: [{ id: 'cuoi-ki-1', short: 'Cuối kì 1', name: 'Cuối kì 1', topic: 'Toán 12', count: 2, kind: 'set' }] }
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
    'toan/c1/3': { state: 'doing', left: 24, at: 7, of: 12 },
    'toan/c1/11': { state: 'done', last: 7, best: 8.25 },
    'toan/c1/12': { state: 'done', last: 7.25, best: 8 },
    'toan/c1/21': { state: 'done', last: 8, best: 8.25 },
    'toan/c1/22': { state: 'done', last: 6.75, best: 8 },
    'toan/c2/1': { state: 'done', last: 7, best: 7 },
    'toan/on-tap/1': { state: 'done', last: 6.75, best: 7.25 },
    'toan/on-tap/2': { state: 'done', last: 7.5, best: 7.5 }
  };
  var TYPES = [
    { id: 'all', label: 'Tất cả dạng' },
    { id: 'mc', label: 'Nhiều lựa chọn' },
    { id: 'tf', label: 'Đúng/Sai' },
    { id: 'short', label: 'Trả lời ngắn' },
    { id: 'full', label: 'Đủ 3 phần' }
  ];
  var TYPE_LONG = { mc: 'nhiều lựa chọn', tf: 'đúng/sai', short: 'trả lời ngắn', full: 'đề đầy đủ 3 phần' };

  // Done / in-progress totals of a group, for the sidebar bars
  function tally(s, g) {
    var pre = s.id + '/' + g.id + '/', t = { done: 0, doing: 0 };
    Object.keys(PROGRESS).forEach(function (k) { if (k.indexOf(pre) === 0) t[PROGRESS[k].state]++; });
    return t;
  }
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
  function groupTitle(g) { return g.kind === 'chapter' ? g.short + ': ' + g.name : g.name; }
  function typeLabel(id) { return TYPES.filter(function (t) { return t.id === id; })[0].label; }
  function unit() { return group.kind === 'chapter' ? 'chương' : 'bộ đề'; }
  function arrow() { return '<img class="pld-btn__arrow" src="' + IMG + 'ic-arrow-white.svg" width="24" height="24" alt="">'; }

  /* ---------- State ---------- */
  var q = new URLSearchParams(location.search);
  var subject = findSubject(q.get('mon')) || SUBJECTS[0];
  var group = findGroup(subject, q.get('nhom')) || groupsOf(subject)[0];
  var list = [], filter = { type: 'all', q: '', sort: 'order' }, shown = 10, PAGE = 10, MORE = 20;
  var loadTimer;

  var els = {
    subjects: $('[data-pld-subjects]'), side: $('[data-pld-side]'), group: $('[data-pld-group]'), types: $('[data-pld-types]'),
    search: $('[data-pld-search]'), sort: $('[data-pld-sort]'), rows: $('[data-pld-rows]'),
    listTitle: $('[data-pld-list-title]'), listCount: $('[data-pld-list-count]'),
    empty: $('[data-pld-empty]'), emptySub: $('[data-pld-empty-sub]'), more: $('[data-pld-more]'), moreLabel: $('[data-pld-more-label]'),
    picker: $('[data-pld-picker]'), pickerSub: $('[data-pld-picker-sub]'), pickerTitle: $('[data-pld-picker-title]'),
    sheet: $('[data-pld-sheet]'), tiles: $('[data-pld-tiles]'), sheetGroups: $('[data-pld-sheet-groups]')
  };

  /* ---------- Subject tabs + group sidebar (desktop) ---------- */
  function total(b) { return b.groups.reduce(function (a, g) { return a + g.count; }, 0); }
  function bar(done, doing, n, cls) {
    return '<span class="pld-prog' + (cls || '') + '" aria-hidden="true"><i style="width:' + done / n * 100 + '%"></i>' +
      (doing ? '<i class="is-doing" style="width:' + doing / n * 100 + '%"></i>' : '') + '</span>';
  }
  function renderTabs() {
    els.subjects.innerHTML = SUBJECTS.map(function (s) {
      var on = s === subject;
      return '<button class="pld-tab' + (on ? ' is-active' : '') + '" type="button"' + (on ? ' aria-current="true"' : '') + ' data-subject="' + s.id + '">' +
        esc(s.name) + '<span>' + s.count + '</span></button>';
    }).join('');
    // Narrow desktops: keep the chosen tab in view
    var cur = $('.is-active', els.subjects), box = els.subjects;
    if (cur.offsetLeft - box.offsetLeft + cur.offsetWidth > box.clientWidth) box.scrollLeft = cur.offsetLeft - box.offsetLeft - 40;
  }
  function renderSide() {
    els.side.innerHTML = subject.branches.map(function (b) {
      return '<div class="pld-side__group"><p class="pld-side__label">' + esc(b.label) + ' <span>' + total(b) + '</span></p><ul>' +
        b.groups.map(function (g) {
          var on = g === group, t = tally(subject, g);
          return '<li><button class="pld-item' + (on ? ' is-active' : '') + '" type="button"' + (on ? ' aria-current="true"' : '') + ' data-group="' + g.id + '">' +
            '<span class="pld-item__row"><b>' + esc(g.short) + '</b><span>' + t.done + '/' + g.count + '<span class="sr-only"> đề đã làm</span></span></span>' +
            '<span class="pld-item__topic">' + esc(g.topic) + '</span>' + bar(t.done, t.doing, g.count) + '</button></li>';
        }).join('') + '</ul></div>';
    }).join('');
  }

  /* ---------- Bottom sheet (phones) ---------- */
  var sheetSubject = subject;
  function treeHTML(s) {
    return s.branches.map(function (b) {
      return '<p class="pld-label pld-label--flush">' + esc(b.label) + ' · ' + total(b) + '</p>' +
        '<ul class="pld-tree">' + b.groups.map(function (g) {
          var on = s === subject && g === group;
          var label = g.kind === 'chapter' ? 'Ch.' + g.id.slice(1) + ' · ' + g.name : g.name;
          return '<li><button class="pld-tree__item' + (on ? ' is-active' : '') + '" type="button" data-subject="' + s.id + '" data-group="' + g.id + '"' +
            (on ? ' aria-current="true"' : '') + '><span>' + esc(label) + '</span><b>' + g.count + '</b></button></li>';
        }).join('') + '</ul>';
    }).join('');
  }
  function renderSheet() {
    els.tiles.innerHTML = SUBJECTS.map(function (s) {
      var on = s === sheetSubject;
      return '<button class="pld-tile' + (on ? ' is-active' : '') + '" type="button" aria-pressed="' + on + '" data-tile="' + s.id + '" style="--tint:' + s.tint + '">' +
        '<span class="pld-subject__ic"><img src="' + IMG + s.icon + '" width="22" height="22" alt=""></span>' +
        '<span class="pld-tile__name">' + esc(s.short) + '</span><span class="pld-tile__count">' + s.count + '</span></button>';
    }).join('');
    els.sheetGroups.innerHTML = treeHTML(sheetSubject);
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
    var c = { done: 0, doing: 0, sum: 0, resume: null, firstTodo: null };
    list.forEach(function (e) {
      if (e.p.state === 'done') { c.done++; c.sum += e.p.best; }
      else if (e.p.state === 'doing') { c.doing++; c.resume = c.resume || e; }
      else if (!c.firstTodo) c.firstTodo = e;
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
    var c = counts(), n = list.length, fresh = !c.done && !c.doing;
    var next = c.resume || c.firstTodo;
    var cta = next
      ? '<a class="pld-btn" href="#">' + (fresh ? 'Bắt đầu' : 'Làm tiếp') + ' · ' + next.name + '</a>' +
        '<p>' + (c.resume ? 'Đang làm ' + next.p.at + '/' + next.p.of + ' câu · Còn ' + next.p.left + ' phút' : next.minutes + ' phút · ' + typeLabel(next.type)) + '</p>'
      : '<a class="pld-btn pld-btn--ghost" href="#">Xem kết quả</a>';
    var foot = fresh
      ? '<p class="pld-group__hint">Bạn chưa làm đề nào trong ' + unit() + ' này. Bắt đầu với đề ' +
          (next.type === 'mc' ? 'trắc nghiệm ' : '') + TYPE_LONG[next.type].replace(/^đề /, '') + ', ' + next.minutes + ' phút.</p>'
      : '<div class="pld-group__progress">' +
          '<p class="pld-group__legend"><span>Tiến độ bộ đề</span><b>' + c.done + ' đã xong' + (c.doing ? ' · ' + c.doing + ' đang làm' : '') + ' / ' + n + ' đề</b></p>' +
          bar(c.done, c.doing, n, ' pld-prog--lg') + '<b class="pld-group__ratio">' + c.done + '/' + n + '</b></div>' +
        '<dl class="pld-group__stats"><div><dt>Điểm TB</dt><dd>' + (c.done ? (c.sum / c.done).toFixed(1).replace('.', ',') + ' / 10' : '–') + '</dd></div>' +
          '<div><dt>Đang làm</dt><dd>' + c.doing + ' đề</dd></div></dl>';
    els.group.innerHTML =
      '<div class="pld-group__top"><div class="pld-group__info">' +
        '<h3 class="pld-group__title"><span class="pld-group__full">' + esc(groupTitle(group)) + '</span><span class="pld-group__short">' + esc(group.name) + '</span></h3>' +
        '<p class="pld-group__meta">' + esc(makeup()) + '</p></div>' +
        '<div class="pld-group__cta">' + cta + '</div></div>' +
      '<div class="pld-group__foot">' + foot + '</div>';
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
  }
  function filtered() {
    var needle = fold(filter.q.trim());
    var out = list.filter(function (e) {
      if (filter.type !== 'all' && e.type !== filter.type) return false;
      if (needle) {
        var hay = fold(e.name + ' ' + typeLabel(e.type));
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
        '<p class="pld-row__meta"><span class="pld-tag">' + esc(typeLabel(e.type)) + '</span>' +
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
    els.listTitle.textContent = 'Danh sách đề · ' + n + ' đề phù hợp';
    els.listCount.textContent = 'Hiển thị ' + show + ' / ' + n;
    els.rows.innerHTML = rows.slice(0, show).map(rowHTML).join('');
    els.empty.hidden = n > 0;
    if (!n) {
      var bits = [];
      if (filter.q.trim()) bits.push('“' + filter.q.trim() + '”');
      if (filter.type !== 'all') bits.push(typeLabel(filter.type));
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
    filter.type = 'all'; filter.q = ''; shown = PAGE;
    els.search.value = '';
    var inTabs = els.subjects.contains(document.activeElement), inSide = els.side.contains(document.activeElement);
    renderTabs(); renderSide(); syncPicker(); renderGroup(); renderTypes();
    // Re-rendering replaces the pressed button; hand keyboard focus to its successor
    if (inTabs || inSide) $('.is-active', inTabs ? els.subjects : els.side).focus({ preventScroll: true });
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
    var b = e.target.closest('[data-subject]');
    if (b && b.dataset.subject !== subject.id) select(findSubject(b.dataset.subject));
  });
  els.side.addEventListener('click', function (e) {
    var b = e.target.closest('[data-group]');
    if (b && b.dataset.group !== group.id) select(subject, findGroup(subject, b.dataset.group));
  });
  els.types.addEventListener('click', function (e) {
    var b = e.target.closest('[data-type]');
    if (!b) return;
    filter.type = b.dataset.type; shown = PAGE;
    $$('[data-type]', els.types).forEach(function (x) { var on = x === b; x.classList.toggle('is-active', on); x.setAttribute('aria-pressed', on); });
    renderList();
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
    filter.type = 'all'; filter.q = ''; shown = PAGE; els.search.value = '';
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
  // The sheet and type chips are phone-only, search is desktop-only: drop what the new layout can't show
  matchMedia('(min-width: 1024px)').addEventListener('change', function (m) {
    if (m.matches) closeSheet();
    filter.type = 'all'; filter.q = ''; els.search.value = ''; shown = PAGE;
    renderTypes(); renderList();
  });

  /* ---------- Room tabs: ‹ › and dots move the row one room at a time, in a loop ---------- */
  (function () {
    var row = $('[data-pld-rooms]'), box = $('[data-pld-dots]');
    if (!row || !box) return;
    var rooms = $$('.pld-room', row), n = rooms.length, lead = 0, settle = null; // settle() ends the running slide
    var still = matchMedia('(prefers-reduced-motion: reduce)');
    var dots = rooms.map(function (r, i) {
      var b = document.createElement('button');
      b.type = 'button'; b.setAttribute('aria-label', 'Chuyển đến ' + $('b', r).textContent);
      b.addEventListener('click', function () { move(i - lead); });
      return box.appendChild(b);
    });
    function paint() { dots.forEach(function (d, i) { d.classList.toggle('is-active', i === lead); if (i === lead) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current'); }); }
    function ghost(r) { var c = r.cloneNode(true); c.setAttribute('aria-hidden', 'true'); c.tabIndex = -1; return c; }
    // d > 0: next rooms slide in from the right; d < 0: from the left
    function move(d) {
      if (settle) settle();
      if (!d) return;
      var k = Math.abs(d), now = $$('.pld-room', row), step = now[1].offsetLeft - now[0].offsetLeft, extra;
      lead = (lead + d + n) % n; paint();
      if (d > 0) extra = now.slice(0, k).map(function (r) { return row.appendChild(ghost(r)); });
      else {
        extra = now.slice(-k).map(ghost); // stand-ins for the rooms leaving on the right
        now.slice(-k).reverse().forEach(function (r) { row.insertBefore(r, row.firstChild); });
        extra.forEach(function (g) { row.appendChild(g); });
      }
      var anims = [], timer;
      settle = function () {
        settle = null; clearTimeout(timer);
        extra.forEach(function (g) { g.remove(); });
        if (d > 0) now.slice(0, k).forEach(function (r) { row.appendChild(r); });
        anims.forEach(function (a) { a.cancel(); });
        row.classList.remove('is-moving');
      };
      if (still.matches || !row.animate) { settle(); return; }
      row.classList.add('is-moving');
      var from = d > 0 ? 0 : -k * step, to = d > 0 ? -k * step : 0;
      anims = $$('.pld-room', row).map(function (r) {
        return r.animate([{ transform: 'translateX(' + from + 'px)' }, { transform: 'translateX(' + to + 'px)' }], { duration: 600, easing: 'cubic-bezier(.16, 1, .3, 1)', fill: 'both' });
      });
      timer = setTimeout(settle, 600);
    }
    $('[data-pld-prev]').addEventListener('click', function () { move(-1); });
    $('[data-pld-next]').addEventListener('click', function () { move(1); });
    paint();
  })();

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
