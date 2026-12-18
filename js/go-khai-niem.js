/* Gõ khái niệm (go-khai-niem.html)
   URL: go-khai-niem.html?cd=01&soThe=10&thuTu=SEQUENTIAL|RANDOM&the=ALL|NOT_KNOWN|KNOWN
   Each question shows a card's definition; the learner types the concept's name (with
   diacritics) and checks it. A right answer marks the card Đã nhớ and a wrong one Chưa nhớ,
   in the same browser storage as Thẻ lật and Trắc nghiệm ("tv-the-lat"). */
(function () {
  var DATA = window.TV_CARDS;
  var quiz = document.querySelector('[data-gk-quiz]');
  if (!DATA || !quiz) return;

  var A = 'assets/img/tv/';

  /* ---------- Settings from the URL ---------- */
  var q = new URLSearchParams(location.search);
  var cd = (q.get('cd') || '01').replace(/[^0-9]/g, '');
  if (!DATA[cd]) cd = '01';
  var soThe = Math.min(50, Math.max(1, parseInt(q.get('soThe'), 10) || 10));
  var thuTu = q.get('thuTu') === 'RANDOM' ? 'RANDOM' : 'SEQUENTIAL';
  var loai = ['NOT_KNOWN', 'KNOWN'].indexOf(q.get('the')) > -1 ? q.get('the') : 'ALL';
  var topic = DATA[cd];

  /* ---------- Saved marks (shared with Thẻ lật) ---------- */
  var STORE = 'tv-the-lat';
  var store;
  try { store = JSON.parse(localStorage.getItem(STORE)) || {}; } catch (e) { store = {}; }
  store.marks = store.marks || {}; store.due = store.due || {}; store.stars = store.stars || {};
  function save() { try { localStorage.setItem(STORE, JSON.stringify(store)); } catch (e) { /* private mode */ } }

  /* ---------- Cards ---------- */
  var all = [];
  topic.sections.forEach(function (sec, si) {
    sec[1].forEach(function (r) {
      all.push({ key: cd + ':' + all.length, idx: all.length, sec: sec[0], si: si, name: r[0], def: (r[1] || '').trim(), ex: (r[2] || '').trim() });
    });
  });
  var withDef = all.filter(function (c) { return c.def; });

  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (ch) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]; }); }

  function buildQuestions() {
    var pool = withDef.slice();
    if (loai !== 'ALL') {
      var f = pool.filter(function (c) { return (store.marks[c.key] === 1) === (loai === 'KNOWN'); });
      if (f.length) pool = f;
    }
    if (thuTu === 'RANDOM') shuffle(pool);
    return pool.slice(0, soThe);
  }

  /* ---------- Checking an answer ----------
     Diacritics must be right, but case, punctuation, spacing and where the tone mark sits
     ("hoà" / "hòa", "kỉ" / "kỷ") don't matter. */
  var TONES = /[\u0300\u0301\u0303\u0309\u0323]/g;
  function syllable(w) {
    var d = w.normalize('NFD'), tone = (d.match(TONES) || [''])[0];
    var base = d.replace(TONES, '').normalize('NFC');
    if (/^[^aăâeêioôơuưy]*y$/.test(base)) base = base.slice(0, -1) + 'i';   // kỷ → kỉ, lý → lí
    return base + (tone ? '~' + tone.charCodeAt(0) : '');
  }
  function norm(s) {
    return s.normalize('NFC').toLocaleLowerCase('vi').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()
      .split(' ').filter(Boolean).map(syllable).join(' ');
  }
  function hint(name) {
    var chars = name.match(/[\p{L}\p{N}]/gu) || [];
    var unit = /\p{N}/u.test(name) ? 'kí tự' : 'chữ cái';
    return 'Gợi ý: ' + chars.length + ' ' + unit + ', bắt đầu bằng “' + (chars[0] || '').toLocaleUpperCase('vi') + '”';
  }
  // Explanation under the answer: the card's examples, else its section
  function explain(c) {
    if (c.ex) return 'Ví dụ: ' + c.ex.split('; ').join('  •  ');
    return 'Mục: ' + c.sec;
  }

  /* ---------- Elements ---------- */
  function $(s) { return document.querySelector(s); }
  function $$(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }
  var cardEl = $('[data-gk-card]'), field = $('[data-gk-field]'), input = $('[data-gk-input]'), msg = $('[data-gk-msg]');
  var fb = $('[data-gk-feedback]'), fbArt = $('[data-gk-fb-art]'), fbTitle = $('[data-gk-fb-title]'), fbBody = $('[data-gk-fb-body]');
  var controls = $('[data-gk-controls]'), skipBtn = $('[data-gk-skip-btn]'), nextBtn = $('[data-gk-next]');
  var bar = $('[data-gk-bar]'), countEl = $('[data-gk-count]'), live = $('[data-gk-live]');
  var resultEl = $('[data-gk-result]'), exitDlg = $('[data-gk-exit]');

  var home = 'luyen-tap.html?cd=' + cd + '&mode=go-khai-niem';
  $$('[data-gk-home]').forEach(function (a) { a.href = home; });
  $('[data-gk-topic]').textContent = topic.name;
  document.title = 'Gõ khái niệm · ' + topic.name + ' · Empire Team';

  /* ---------- Session ---------- */
  var questions, i, answered, tally, results, startedAt, reviewCards = [];

  function start() {
    questions = buildQuestions();
    i = 0; tally = { yes: 0, no: 0, skip: 0 }; results = [];
    startedAt = Date.now();
    document.body.classList.remove('is-done');
    if (window.TVReview) window.TVReview.hide();
    resultEl.hidden = true; quiz.hidden = false;
    if (!questions.length) { finish(); return; }
    render(false);
  }

  function counts() {
    ['yes', 'no', 'skip'].forEach(function (k) { $('[data-gk-' + k + ']').textContent = tally[k]; });
  }
  function bump(k) {
    var chip = $('[data-gk-' + k + ']').parentNode;
    chip.classList.remove('is-bump'); void chip.offsetWidth; chip.classList.add('is-bump');
  }
  function progress() {
    var n = questions.length;
    countEl.textContent = 'Câu ' + (i + 1) + ' / ' + n;
    bar.firstElementChild.style.width = ((i + 1) / n * 100) + '%';
    bar.setAttribute('aria-valuemax', n);
    bar.setAttribute('aria-valuenow', i + 1);
    bar.setAttribute('aria-valuetext', 'Câu ' + (i + 1) + ' trên ' + n);
  }
  function setFeedback(state, art, title, body) {
    fb.dataset.state = state;
    fbArt.src = A + art;
    fbTitle.textContent = title;
    fbBody.textContent = body;
  }
  function typed() { return input.value.trim().length > 0; }

  function render(animate) {
    var c = questions[i];
    answered = false;
    $('[data-gk-section]').textContent = c.sec;
    $('[data-gk-prompt]').textContent = c.def;
    $('[data-gk-hint]').textContent = hint(c.name);
    field.dataset.state = 'typing';
    input.value = ''; input.readOnly = false; input.disabled = false;
    input.placeholder = 'Gõ tên khái niệm…';
    input.removeAttribute('aria-invalid');
    msg.textContent = '';
    setFeedback('tip', 'cd-topic-brush.svg', 'Mẹo làm bài', 'Gõ tên khái niệm có dấu, sau đó nhấn Enter hoặc chọn “Kiểm tra”.');
    controls.classList.remove('is-answered');
    nextBtn.textContent = 'Kiểm tra';
    nextBtn.disabled = true;
    quiz.scrollTop = 0;
    progress(); counts();
    if (animate) {
      cardEl.classList.remove('is-enter'); void cardEl.offsetWidth; cardEl.classList.add('is-enter');
      live.textContent = 'Câu ' + (i + 1) + ' trên ' + questions.length + '. ' + c.def;
    }
    input.focus({ preventScroll: true });
  }

  function check(skipped) {
    if (answered) return;
    if (!skipped && !typed()) { input.focus(); return; }
    answered = true;
    var c = questions[i], kind;
    if (skipped) {
      kind = 'skip';
      field.dataset.state = 'skip';
      input.value = ''; input.placeholder = 'Đã bỏ qua'; input.disabled = true;
      setFeedback('skip', 'cd-stat-review.svg', 'Đã bỏ qua · Đáp án: ' + c.name, explain(c));
    } else if (norm(input.value) === norm(c.name)) {
      kind = 'yes';
      field.dataset.state = 'correct';
      input.readOnly = true;
      setFeedback('correct', 'cd-stat-mastered.svg', 'Chính xác! · ' + c.name, explain(c));
    } else {
      kind = 'no';
      field.dataset.state = 'wrong';
      input.readOnly = true;
      input.setAttribute('aria-invalid', 'true');
      msg.textContent = 'Câu trả lời chưa đúng.';
      setFeedback('wrong', 'cd-stat-learning.svg', 'Chưa chính xác · Đáp án: ' + c.name, explain(c));
    }
    if (kind !== 'skip') { store.marks[c.key] = kind === 'yes' ? 1 : 0; save(); }
    tally[kind]++;
    results[i] = kind;
    counts(); bump(kind);
    controls.classList.add('is-answered');
    nextBtn.textContent = i === questions.length - 1 ? 'Xem kết quả' : 'Câu tiếp';
    nextBtn.disabled = false;
    nextBtn.focus({ preventScroll: true });
    // Bring the explanation into view inside the scrolling question area
    var fbBox = fb.getBoundingClientRect(), qBox = quiz.getBoundingClientRect();
    if (fbBox.bottom > qBox.bottom) quiz.scrollTo({ top: quiz.scrollTop + fbBox.bottom - qBox.bottom + 24, behavior: 'smooth' });
    live.textContent = fbTitle.textContent + '. ' + fbBody.textContent;
  }

  function next() {
    if (!answered) return;
    if (i >= questions.length - 1) { finish(); return; }
    i++;
    render(true);
  }

  function duration(ms) {
    var t = Math.max(1, Math.round(ms / 1000)), m = Math.floor(t / 60), sec = t % 60;
    return m ? m + ' phút' + (sec ? ' ' + sec + ' giây' : '') : sec + ' giây';
  }
  function finish() {
    document.body.classList.add('is-done');
    quiz.hidden = true; resultEl.hidden = false;
    var n = questions.length, missed = questions.filter(function (c, k) { return results[k] !== 'yes'; });
    var perfect = n > 0 && !missed.length;
    $('[data-gk-result-art]').src = A + (perfect ? 'tn-check.svg' : 'tn-medal.svg?v=2');
    $('[data-gk-result-sub]').textContent = n
      ? 'Gõ khái niệm · ' + topic.name
      : 'Chưa có câu hỏi phù hợp trong “' + topic.name + '”.';
    // Sai counts every question not answered right (wrong or skipped)
    $('[data-gk-r-yes]').textContent = tally.yes;
    $('[data-gk-r-no]').textContent = n - tally.yes;
    $('[data-gk-r-rate]').textContent = (n ? Math.round(tally.yes / n * 100) : 0) + '%';
    $('[data-gk-r-time]').textContent = duration(Date.now() - startedAt);
    $('[data-gk-review]').hidden = !missed.length;
    $('[data-gk-review-list]').innerHTML = missed.map(function (c) { return '<li>' + esc(c.name) + '</li>'; }).join('');
    reviewCards = missed;
    $('[data-gk-review-cta]').textContent = 'Ôn lại ' + missed.length + ' thẻ sai bằng thẻ lật';
    resultEl.focus({ preventScroll: true });
    window.scrollTo(0, 0);
    live.textContent = 'Hoàn thành lượt học! ' + tally.yes + ' trên ' + n + ' câu đúng.';
  }

  /* ---------- Events ---------- */
  input.addEventListener('input', function () { if (!answered) nextBtn.disabled = !typed(); });
  cardEl.addEventListener('submit', function (e) { e.preventDefault(); if (answered) next(); else check(false); });   // Enter in the field
  nextBtn.addEventListener('click', function () { if (answered) next(); else check(false); });
  skipBtn.addEventListener('click', function () { check(true); });
  $('[data-gk-again]').addEventListener('click', start);
  $('[data-gk-review-cta]').addEventListener('click', function () {
    if (window.TVReview) window.TVReview.show(reviewCards, resultEl, this);
  });

  function openExit() { if (exitDlg.showModal) exitDlg.showModal(); else exitDlg.setAttribute('open', ''); }
  exitDlg.addEventListener('click', function (e) { if (e.target === exitDlg) exitDlg.close(); });   // backdrop
  $('[data-gk-stay]').addEventListener('click', function () { exitDlg.close(); });
  exitDlg.addEventListener('close', function () { if (!answered && !document.body.classList.contains('is-done')) input.focus({ preventScroll: true }); });
  function started() { return !document.body.classList.contains('is-done') && (i > 0 || answered || typed()); }
  $('[data-gk-close]').addEventListener('click', function () {
    if (started()) openExit(); else location.href = home;
  });

  // Enter: Kiểm tra (in the field) / Câu tiếp · Esc: thoát
  document.addEventListener('keydown', function (e) {
    if (e.defaultPrevented || e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return;
    if (document.querySelector('dialog[open]') || document.body.classList.contains('is-done')) return;
    if ((e.key === 'Enter' || e.key === 'ArrowRight') && answered && document.activeElement !== nextBtn && document.activeElement !== input) { e.preventDefault(); next(); }
    else if (e.key === 'Escape') { e.preventDefault(); if (started()) openExit(); }   // keep Esc from closing the dialog it opens
  });

  start();
})();
