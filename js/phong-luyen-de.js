/* Phòng luyện đề (phong-luyen-de.html)
   URL: phong-luyen-de.html?phong=thpt|hsa&mon=toan&nhom=c1&loc=da-lam (loc only for "Đã làm")
   Rooms › subjects (tabs) › groups (sidebar, or a bottom sheet on phones) › exams.
   A room sets data-room on .pld, which picks its colours in css/phong-luyen-de.css.
   The exam bank and the learner's progress below are demo data — replace with the API. */
(function () {
  var root = document.querySelector('.pld');
  if (!root) return;

  var IMG = 'assets/img/pld/';

  /* ---------- Demo data ---------- */
  // Room tabs. `open` rooms have content below; the others have no page yet.
  var TABS = [
    { id: 'vact', name: 'V-ACT', count: 28, letter: 'V', done: 7 },
    { id: 'hsa', name: 'HSA', count: 12, letter: 'H', done: 1, open: true },
    { id: 'thpt', name: 'THPT', count: 64, done: 1, open: true },
    { id: 'vact-2', name: 'V-ACT', count: 28, letter: 'V', done: 7 },
    { id: 'hsa-2', name: 'HSA', count: 12, letter: 'H', done: 1 },
    { id: 'thpt-2', name: 'THPT 2', count: 44, done: 1 }
  ];
  function chapters(list) {
    return list.map(function (c, k) {
      return { id: 'c' + (k + 1), short: 'Chương ' + (k + 1), title: 'Chương ' + (k + 1) + '. ' + c[0], topic: c[0], count: c[1] };
    });
  }
  function group(id, name, count, topic) { return { id: id, short: name, title: name, topic: topic, count: count }; }
  function sets(on, sch) {
    var g = [group('on-tap', 'Bộ đề ôn tập THPT 2026', on)];
    if (sch) g.push(group('truong-so', 'Bộ đề trường, Sở 2026', sch));
    return [{ label: 'Bộ đề chuẩn cấu trúc THPT', groups: g }];
  }
  var ROOMS = {
    thpt: {
      title: 'Phòng luyện đề THPT', count: 64, pick: 'Chọn nhóm đề', tabsLabel: 'Môn học', first: 'toan',
      sub: 'Ôn thi tốt nghiệp THPT · 9 môn · chuyên đề theo chương và bộ đề chuẩn cấu trúc',
      full: { type: 'full3', parts: 3, minutes: 180 },
      subjects: [
        { id: 'toan', name: 'Toán học', count: 46, branches: [
          { label: 'Chuyên đề theo chương', groups: chapters([
            ['Ứng dụng đạo hàm để khảo sát và vẽ đồ thị hàm số', 32],
            ['Vectơ và hệ trục tọa độ trong không gian', 1],
            ['Các số đặc trưng đo mức độ phân tán của mẫu số liệu ghép nhóm', 1],
            ['Nguyên hàm và tích phân', 2],
            ['Phương pháp tọa độ trong không gian', 2],
            ['Xác suất có điều kiện', 2]
          ]) }
        ].concat(sets(3, 2), [{ label: 'Bộ đề học kì 1', groups: [group('cuoi-ki-1', 'Bộ đề thi cuối kì 1', 1)] }]) },
        { id: 'anh', name: 'Tiếng Anh', count: 4, branches: sets(2, 2) },
        { id: 'ly', name: 'Vật lí', count: 3, branches: sets(2, 1) },
        { id: 'hoa', name: 'Hóa học', count: 2, branches: sets(1, 1) },
        { id: 'sinh', name: 'Sinh học', count: 2, branches: sets(1, 1) },
        { id: 'su', name: 'Lịch sử', count: 2, branches: sets(1, 1) },
        { id: 'dia', name: 'Địa lí', count: 2, branches: sets(1, 1) },
        { id: 'gdkt', name: 'GD Kinh tế & Pháp luật', count: 2, branches: sets(1, 1) },
        { id: 'tin', name: 'Tin học', count: 1, branches: sets(1, 0) }
      ]
    },
    hsa: {
      title: 'Phòng luyện đề HSA', count: 12, pick: 'Chọn thư mục', tabsLabel: 'Nhóm luyện', first: 'kho',
      sub: 'Đánh giá năng lực ĐHQG Hà Nội · 2 nhóm luyện · đề đủ 8 phần, 195 phút',
      full: { type: 'full8', parts: 8, minutes: 195 },
      subjects: [
        { id: 'page', name: 'Đề thi thử Page', count: 4, branches: [
          { label: 'Đề thi thử Page', groups: [group('thi-thu', 'Đề thi thử Page', 4, 'Đủ 8 phần · 195 phút')] }
        ] },
        { id: 'kho', name: 'Kho đề luyện tập', count: 8, branches: [
          { label: 'Kho đề luyện tập', groups: [
            group('tu-luyen', '2K8 - Đề tự luyện', 4, 'Đủ 8 phần · 195 phút'),
            group('thuc-chien', '2K8 - Đề thực chiến HSA (Sách Rồng)', 4, 'Đủ 8 phần · 195 phút')
          ] }
        ] }
      ]
    }
  };
  var TYPES = { mc: 'Nhiều lựa chọn', tf: 'Đúng/Sai', short: 'Trả lời ngắn', full3: 'Đủ 3 phần', full8: 'Đủ 8 phần' };

  // Exam names by "room/subject/group"; groups not listed get "Đề 01", "Đề 02"…
  var NAMED = {
    'thpt/toan/c1': (function () {
      var out = [['[QA] THPT · 10:41'], ['[QA] THPT · 10:30'], ['[QA] THPT · 10:18']];
      function add(type, label, nums) {
        nums.forEach(function (n) { out.push(['TOÁN 12 – CHƯƠNG 1. ỨNG DỤNG ĐẠO HÀM – ' + label + ' – ĐỀ ' + pad(n), type, type === 'tf' ? 45 : 60]); });
      }
      add('short', 'TRẢ LỜI NGẮN', [3, 1, 2]); add('tf', 'ĐÚNG/SAI', [1, 2]); add('mc', 'NHIỀU LỰA CHỌN', [1, 2, 3, 4]);
      add('tf', 'ĐÚNG/SAI', [3]); add('mc', 'NHIỀU LỰA CHỌN', [5, 6, 7, 8, 9, 10]);
      add('short', 'TRẢ LỜI NGẮN', [4, 5, 6, 7, 8, 9, 10]); add('tf', 'ĐÚNG/SAI', [4, 5, 6, 7, 8, 9]);
      return out;
    })(),
    'hsa/kho/tu-luyen': [['[QA] HSA 2027 · 25/11 08:58'], ['[QA] HSA 2027 · 25/11 08:55'], ['ĐỀ TỰ LUYỆN HSA SỐ 27'], ['ĐỀ TỰ LUYỆN HSA SỐ 26']]
  };
  // The learner's results, by "room/subject/group" then exam number
  var RESULTS = { 1: { state: 'done', last: 7.5, best: 8.25 }, 2: { state: 'done', last: 6, best: 6 }, 3: { state: 'doing', left: 24 } };
  var PROGRESS = { 'thpt/toan/c1': RESULTS, 'hsa/kho/tu-luyen': RESULTS };

  function keyOf(s, g) { return roomId + '/' + s.id + '/' + g.id; }
  // Done / in-progress totals of a group, for the sidebar bars
  function tally(s, g) {
    var p = PROGRESS[keyOf(s, g)] || {}, t = { done: 0, doing: 0 };
    Object.keys(p).forEach(function (k) { t[p[k].state]++; });
    return t;
  }
  function exams(s, g) {
    var names = NAMED[keyOf(s, g)] || [], p = PROGRESS[keyOf(s, g)] || {}, out = [];
    for (var n = 1; n <= g.count; n++) {
      var e = names[n - 1] || ['Đề ' + pad(n)];
      out.push({
        n: n, name: e[0], type: e[1] || room.full.type, parts: e[1] ? 1 : room.full.parts, minutes: e[2] || room.full.minutes,
        p: p[n] || { state: 'todo' }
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
  function fold(s) { return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/gi, 'd').toLowerCase(); }
  function byId(list, id) { return list.filter(function (x) { return x.id === id; })[0]; }
  function groupsOf(s) { return s.branches.reduce(function (a, b) { return a.concat(b.groups); }, []); }
  function branchOf(s, g) { return s.branches.filter(function (b) { return b.groups.indexOf(g) > -1; })[0]; }
  function icon(name) { return '<i class="pld-ic pld-ic--' + name + '" aria-hidden="true"></i>'; }

  /* ---------- State ---------- */
  var roomId, room, subject, grp, list = [], loadTimer;
  var view = { filter: 'todo', size: 10, q: '', page: 1 };

  var els = {
    rooms: $('[data-pld-rooms]'), title: $('[data-pld-room-title]'), count: $('[data-pld-room-count]'), sub: $('[data-pld-room-sub]'),
    subjects: $('[data-pld-subjects]'), side: $('[data-pld-side]'), group: $('[data-pld-group]'), search: $('[data-pld-search]'),
    list: $('[data-pld-list]'), rows: $('[data-pld-rows]'), filter: $('[data-pld-filter]'), size: $('[data-pld-size]'),
    empty: $('[data-pld-empty]'), emptyTitle: $('[data-pld-empty-title]'), emptySub: $('[data-pld-empty-sub]'), emptyBtn: $('[data-pld-empty-btn]'),
    pager: $('[data-pld-pager]'), range: $('[data-pld-range]'), pages: $('[data-pld-pages]'),
    picker: $('[data-pld-picker]'), pickerSub: $('[data-pld-picker-sub]'), pickerTitle: $('[data-pld-picker-title]'),
    sheet: $('[data-pld-sheet]'), sheetTitle: $('[data-pld-sheet-title]'), sheetGroups: $('[data-pld-sheet-groups]')
  };

  /* ---------- Rooms, subject tabs, group list ---------- */
  function renderRooms() {
    els.rooms.innerHTML = TABS.map(function (t) {
      var on = t.id === roomId;
      return '<a class="pld-room pld-room--' + t.id.split('-')[0] + (on ? ' is-active' : '') + '" href="' + (t.open ? '?phong=' + t.id : '#') + '"' +
        (t.open ? ' data-room="' + t.id + '"' : '') + (on ? ' aria-current="page"' : '') + '>' +
        '<span class="pld-room__top"><span class="pld-room__ic" aria-hidden="true">' + (t.letter || '<img src="' + IMG + 'ic-book-white.svg" width="20" height="20" alt="">') + '</span>' +
        '<span class="pld-room__text"><b>' + t.name + '</b><small>' + t.count + ' đề</small></span></span>' +
        '<span class="pld-room__bar" aria-hidden="true"><i style="width:' + t.done + '%"></i></span></a>';
    }).join('');
    els.rooms.scrollLeft = 0;
  }
  function renderHead() {
    root.dataset.room = roomId;
    els.title.textContent = room.title;
    els.count.textContent = room.count + ' đề';
    els.sub.textContent = room.sub;
    document.title = room.title + ' · Empire Team';
  }
  function bar(done, doing, n, cls) {
    return '<span class="pld-prog' + (cls || '') + '" aria-hidden="true"><i style="width:' + done / n * 100 + '%"></i>' +
      (doing ? '<i class="is-doing" style="width:' + doing / n * 100 + '%"></i>' : '') + '</span>';
  }
  function renderTabs() {
    els.subjects.setAttribute('aria-label', room.tabsLabel);
    els.subjects.innerHTML = room.subjects.map(function (s) {
      var on = s === subject;
      return '<button class="pld-tab' + (on ? ' is-active' : '') + '" type="button"' + (on ? ' aria-current="true"' : '') + ' data-subject="' + s.id + '">' +
        esc(s.name) + '<span>' + s.count + '</span></button>';
    }).join('');
    // Keep the chosen tab in view when the row scrolls
    var box = els.subjects, cur = $('.is-active', box), b = box.getBoundingClientRect(), c = cur.getBoundingClientRect();
    if (c.right > b.right || c.left < b.left) box.scrollLeft += c.left - b.left - 24;
  }
  function groupListHTML() {
    return subject.branches.map(function (b) {
      var total = b.groups.reduce(function (a, g) { return a + g.count; }, 0);
      return '<div class="pld-side__group"><p class="pld-side__label">' + esc(b.label) + ' <span>' + total + '</span></p><ul>' +
        b.groups.map(function (g) {
          var on = g === grp, t = tally(subject, g);
          return '<li><button class="pld-item' + (on ? ' is-active' : '') + '" type="button"' + (on ? ' aria-current="true"' : '') + ' data-group="' + g.id + '">' +
            '<span class="pld-item__row"><b>' + esc(g.short) + '</b><span>' + t.done + '/' + g.count + '</span></span>' +
            (g.topic ? '<span class="pld-item__topic" title="' + esc(g.topic) + '">' + esc(g.topic) + '</span>' : '') + bar(t.done, t.doing, g.count) + '</button></li>';
        }).join('') + '</ul></div>';
    }).join('');
  }
  function renderGroups() {
    var t = tally(subject, grp), html = groupListHTML();
    els.side.innerHTML = html; els.sheetGroups.innerHTML = html;
    els.sheetTitle.textContent = room.pick + ' · ' + subject.name;
    els.pickerSub.textContent = branchOf(subject, grp).label;
    els.pickerTitle.textContent = grp.short + ' · ' + t.done + '/' + grp.count + ' đề';
  }

  /* ---------- Summary card ---------- */
  function renderCard() {
    var done = list.filter(function (e) { return e.p.state === 'done'; }), doing = list.filter(function (e) { return e.p.state === 'doing'; }).length, n = list.length;
    // Điểm TB: average of the latest scores
    var avg = done.length ? (done.reduce(function (a, e) { return a + e.p.last; }, 0) / done.length).toFixed(1).replace('.', ',') + ' / 10' : '–';
    els.group.innerHTML = '<h3 class="pld-group__title">' + esc(grp.title) + '</h3>' +
      '<div class="pld-group__foot"><div class="pld-group__progress">' +
        '<p class="pld-group__legend"><span>Tiến độ bộ đề</span><b>' + done.length + ' đã xong' + (doing ? ' · ' + doing + ' đang làm' : '') + ' / ' + n + ' đề</b></p>' +
        bar(done.length, doing, n, ' pld-prog--lg') + '</div>' +
      '<dl class="pld-group__stats"><div><dt>Điểm TB</dt><dd>' + avg + '</dd></div><div><dt>Đang làm</dt><dd>' + doing + ' đề</dd></div></dl></div>';
  }

  /* ---------- Số đề mỗi trang ---------- */
  var SIZES = [10, 20, 50];
  function renderSize() {
    els.size.innerHTML = '<button class="pld-menu__btn" type="button" aria-haspopup="menu" aria-expanded="false">' + view.size + ' đề / trang' +
        '<img src="' + IMG + 'ic-chevron-down.svg" width="14" height="14" alt=""></button>' +
      '<div class="pld-menu__list" role="menu" aria-label="Số đề mỗi trang" hidden>' + SIZES.map(function (n) {
        return '<button class="pld-menu__opt" type="button" role="menuitemradio" tabindex="-1" aria-checked="' + (n === view.size) + '" data-value="' + n + '">' + n + ' đề / trang</button>';
      }).join('') + '</div>';
  }
  function sizeOpen() { return !$('.pld-menu__list', els.size).hidden; }
  function openSize(on, focus) {
    $('.pld-menu__btn', els.size).setAttribute('aria-expanded', on); $('.pld-menu__list', els.size).hidden = !on;
    if (focus) $(on ? '[aria-checked="true"]' : '.pld-menu__btn', els.size).focus();
  }
  els.size.addEventListener('click', function (e) {
    var opt = e.target.closest('.pld-menu__opt');
    if (opt) {
      view.size = Number(opt.dataset.value); view.page = 1;
      renderSize(); renderList(); $('.pld-menu__btn', els.size).focus();
    } else if (e.target.closest('.pld-menu__btn')) openSize(!sizeOpen(), true);
  });
  els.size.addEventListener('keydown', function (e) {
    if (!sizeOpen()) return;
    var opts = $$('.pld-menu__opt', els.size), i = opts.indexOf(document.activeElement), n = opts.length;
    var to = { ArrowDown: (i + 1) % n, ArrowUp: (i - 1 + n) % n, Home: 0, End: n - 1 }[e.key];
    if (to !== undefined) { e.preventDefault(); opts[to].focus(); }
    else if (e.key === 'Escape') { e.preventDefault(); openSize(false, true); }
    else if (e.key === 'Tab') openSize(false);
  });
  document.addEventListener('click', function (e) { if (!els.size.contains(e.target) && sizeOpen()) openSize(false); });

  /* ---------- Lọc: Chưa làm / Đã làm ---------- */
  var FILTERS = { todo: 'Chưa làm', done: 'Đã làm' };
  function other() { return view.filter === 'todo' ? 'done' : 'todo'; }
  // "Đã làm" also holds unfinished exams, and lists them first. Rows are numbered within each side.
  function inFilter(f) {
    var out = list.filter(function (e) { return (e.p.state === 'todo') === (f === 'todo'); });
    if (f === 'done') out.sort(function (a, b) { return (b.p.state === 'doing') - (a.p.state === 'doing') || a.n - b.n; });
    out.forEach(function (e, i) { e.no = i + 1; });
    return out;
  }
  function setFilter(f) {
    view.filter = f; view.page = 1;
    els.filter.dataset.pldFilter = f;
    $$('[data-filter]', els.filter).forEach(function (b) { b.setAttribute('aria-pressed', b.dataset.filter === f); });
  }
  function saveURL(push) {
    var u = new URL(location.href), q = u.searchParams;
    q.set('phong', roomId); q.set('mon', subject.id); q.set('nhom', grp.id);
    if (view.filter === 'done') q.set('loc', 'da-lam'); else q.delete('loc');
    history[push ? 'pushState' : 'replaceState'](null, '', u);
  }
  function chooseFilter(f) {
    if (f === view.filter) return;
    clearTimeout(loadTimer); setFilter(f); saveURL(); renderList();
  }
  els.filter.addEventListener('click', function (e) {
    var b = e.target.closest('[data-filter]');
    if (b) chooseFilter(b.dataset.filter);
  });

  /* ---------- List ---------- */
  function matches(f) {
    var needle = fold(view.q.trim()), num = /^(?:de\s*)?0*(\d+)$/.exec(needle);
    // "02" or "Đề 02" finds row 02 as well as names that contain it
    return inFilter(f).filter(function (e) {
      return !needle || (num && e.no === Number(num[1])) || fold(e.name + ' ' + TYPES[e.type]).indexOf(needle) > -1;
    });
  }
  function renderEmpty() {
    var q = view.q.trim(), n = q ? matches(other()).length : 0, side = FILTERS[other()];
    var t = q ? ['Không có đề nào khớp', '“' + q + '” không có trong mục ' + FILTERS[view.filter] + ' của ' + grp.short, n ? 'Xem ' + n + ' đề ở mục ' + side : 'Xoá tìm kiếm']
      : view.filter === 'done' ? ['Chưa có đề nào đã làm', 'Đề đã nộp hoặc đang làm dở sẽ hiện ở đây', 'Xem đề chưa làm']
      : ['Bạn đã làm hết đề trong nhóm này', 'Xem lại điểm hoặc làm lại để cải thiện kết quả', 'Xem đề đã làm'];
    els.emptyTitle.textContent = t[0]; els.emptySub.textContent = t[1]; els.emptyBtn.textContent = t[2];
    els.emptyBtn.dataset.action = q && !n ? 'clear' : 'switch';
  }
  function rowHTML(e) {
    var p = e.p, st = p.state, sr = '<span class="sr-only"> ' + esc(e.name) + '</span>';
    var aside = st === 'done'
      ? '<div class="pld-row__scores"><span class="pld-score"><b>' + score(p.last) + '</b>Gần nhất</span><span class="pld-score pld-score--best"><b>' + score(p.best) + '</b>Cao nhất</span></div>' +
        '<div class="pld-row__docs"><a class="pld-pill" href="#">' + icon('folder') + 'PDF' + sr + '</a><a class="pld-pill" href="#">' + icon('video') + 'Video' + sr + '</a></div>'
      : '<p class="pld-row__status">' + (st === 'doing' ? 'Đang làm dở · còn ' + p.left + ' phút' : 'Chưa làm') + '</p>';
    var btn = st === 'done' ? '<a class="pld-btn pld-btn--ghost" href="#">Làm lại' + sr + '</a>'
      : '<a class="pld-btn" href="#">' + (st === 'doing' ? 'Làm tiếp' : 'Vào thi') + sr + '<img class="pld-btn__arrow" src="' + IMG + 'ic-arrow-white.svg" width="24" height="24" alt=""></a>';
    return '<li class="pld-row" data-state="' + st + '">' +
      '<span class="pld-row__no">' + (st === 'done' ? '<img src="' + IMG + 'ic-check-circle.svg" width="20" height="20" alt="Đã làm">' : pad(e.no)) + '</span>' +
      '<div class="pld-row__info"><p class="pld-row__name">' + esc(e.name) + '</p>' +
        '<p class="pld-row__meta"><span class="pld-tag">' + TYPES[e.type] + '</span>' +
        '<span class="pld-meta pld-meta--parts">' + icon('quiz') + e.parts + ' phần</span><span class="pld-meta pld-meta--time">' + icon('clock') + e.minutes + ' phút</span></p>' +
        '<p class="pld-row__mstatus">' + (st === 'done' ? 'Cao nhất ' + score(p.best) + ' · gần nhất ' + score(p.last) : st === 'doing' ? 'Đang làm dở · còn ' + p.left + '\'' : 'Chưa làm') + '</p></div>' +
      aside + btn + '</li>';
  }
  function skeleton() {
    var row = '<li class="pld-row pld-row--skeleton" aria-hidden="true"><span class="pld-sk pld-sk--no"></span>' +
      '<span class="pld-sk__text"><span class="pld-sk pld-sk--a"></span><span class="pld-sk pld-sk--b"></span></span><span class="pld-sk pld-sk--btn"></span></li>';
    els.rows.innerHTML = new Array(Math.min(5, inFilter(view.filter).length || 1) + 1).join(row);
    els.empty.hidden = true; els.pager.hidden = true;
  }
  // 1 2 3 4 5, or 1 … 4 5 6 … 12 when there are many
  function pageNumbers(p, n) {
    var out = [];
    for (var i = 1; i <= n; i++) {
      if (n <= 5 || i === 1 || i === n || Math.abs(i - p) <= 1) out.push(i);
      else if (out[out.length - 1] !== 0) out.push(0);
    }
    return out;
  }
  function renderList() {
    var rows = matches(view.filter), n = rows.length, last = Math.max(1, Math.ceil(n / view.size));
    view.page = Math.min(view.page, last);
    var from = (view.page - 1) * view.size, to = Math.min(from + view.size, n), p = view.page;
    els.rows.innerHTML = rows.slice(from, to).map(rowHTML).join('');
    els.empty.hidden = n > 0; els.pager.hidden = !n;
    if (!n) { renderEmpty(); return; }
    var r = to - from > 1 ? (from + 1) + '–' + to : to;
    els.range.innerHTML = '<span class="is-long">Hiển thị ' + r + ' trong ' + n + ' đề</span><span class="is-short">' + r + ' / ' + n + ' đề</span>';
    els.pages.innerHTML =
      '<button class="pld-page" type="button" data-page="' + (p - 1) + '" aria-label="Trang trước"' + (p === 1 ? ' disabled' : '') + '>' + icon('chevron') + '</button>' +
      pageNumbers(p, last).map(function (i) {
        return i ? '<button class="pld-page' + (i === p ? ' is-active' : '') + '" type="button" data-page="' + i + '" aria-label="Trang ' + i + '"' + (i === p ? ' aria-current="page"' : '') + '>' + i + '</button>'
          : '<span class="pld-page pld-page--gap" aria-hidden="true">…</span>';
      }).join('') +
      '<button class="pld-page pld-page--next" type="button" data-page="' + (p + 1) + '" aria-label="Trang sau"' + (p === last ? ' disabled' : '') + '>' + icon('chevron') + '</button>';
  }

  /* ---------- Choosing a room / subject / group ---------- */
  function show(rid, sid, gid, opts) {
    opts = opts || {};
    // Re-rendering replaces the pressed control; remember where to hand keyboard focus back
    var focusIn = [els.rooms, els.subjects, els.side].filter(function (el) { return el.contains(document.activeElement); })[0];
    var newRoom = rid !== roomId;
    roomId = rid; room = ROOMS[rid];
    subject = byId(room.subjects, sid) || byId(room.subjects, room.first);
    grp = byId(groupsOf(subject), gid) || groupsOf(subject)[0];
    list = exams(subject, grp);
    view.q = ''; els.search.value = ''; setFilter(opts.filter || 'todo');
    if (newRoom) { renderRooms(); renderHead(); }
    renderTabs(); renderGroups(); renderCard();
    if (focusIn) $('.is-active', focusIn).focus({ preventScroll: true });
    if (!opts.fromHistory) saveURL(newRoom && !opts.instant);
    clearTimeout(loadTimer);
    if (opts.instant) { renderList(); return; }
    // Only the list shows a skeleton while a group loads
    skeleton();
    loadTimer = setTimeout(renderList, 260);
  }
  function fromURL(opts) {
    var q = new URLSearchParams(location.search), r = q.get('phong');
    opts.filter = q.get('loc') === 'da-lam' ? 'done' : 'todo';
    show(Object.prototype.hasOwnProperty.call(ROOMS, r) ? r : 'thpt', q.get('mon'), q.get('nhom'), opts);
  }

  /* ---------- Events ---------- */
  els.rooms.addEventListener('click', function (e) {
    var a = e.target.closest('.pld-room');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
    e.preventDefault(); // rooms without a page yet stay put
    if (a.dataset.room && a.dataset.room !== roomId) show(a.dataset.room);
  });
  window.addEventListener('popstate', function () { fromURL({ fromHistory: true, instant: true }); });
  els.subjects.addEventListener('click', function (e) {
    var b = e.target.closest('[data-subject]');
    if (b && b.dataset.subject !== subject.id) show(roomId, b.dataset.subject);
  });
  els.side.addEventListener('click', function (e) {
    var b = e.target.closest('[data-group]');
    if (b && b.dataset.group !== grp.id) show(roomId, subject.id, b.dataset.group);
  });
  els.search.addEventListener('input', function () { view.q = els.search.value; view.page = 1; renderList(); });
  els.pages.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b) return;
    view.page = Number(b.dataset.page); renderList();
    $('.is-active', els.pages).focus({ preventScroll: true });
    els.list.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  });
  els.emptyBtn.addEventListener('click', function () {
    if (els.emptyBtn.dataset.action === 'switch') { chooseFilter(other()); $('[aria-pressed="true"]', els.filter).focus({ preventScroll: true }); return; }
    view.q = ''; view.page = 1; els.search.value = ''; renderList(); els.search.focus({ preventScroll: true });
  });

  /* ---------- Bottom sheet (phones) ---------- */
  function closeSheet() { if (els.sheet.open) els.sheet.close(); }
  els.picker.addEventListener('click', function () { els.sheet.showModal(); $('.is-active', els.sheet).focus(); });
  els.sheet.addEventListener('click', function (e) {
    if (e.target === els.sheet || e.target.closest('[data-pld-sheet-close]')) { closeSheet(); return; }
    var b = e.target.closest('[data-group]');
    if (!b) return;
    closeSheet(); els.picker.focus({ preventScroll: true });
    if (b.dataset.group !== grp.id) show(roomId, subject.id, b.dataset.group);
  });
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

  renderSize();
  fromURL({ instant: true });
})();
