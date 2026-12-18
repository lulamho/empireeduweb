/* Bài tập (bai-tap.html)
   URL: bai-tap.html?cd=01&soThe=10&thuTu=SEQUENTIAL|RANDOM
   Exam-style questions from js/bai-tap-data.js (TV_EXERCISES[cd]), answers A–D in the order
   given. Same screens as Trắc nghiệm; results list the questions to review, which can be
   flipped in place (Ôn lại bài tập). Nothing is saved: exercises are not cards. */
(function () {
  var BANK = window.TV_EXERCISES;
  var quiz = document.querySelector('[data-tn-quiz]');
  if (!BANK || !quiz) return;

  var A = 'assets/img/tv/';
  var KEYS = ['A', 'B', 'C', 'D'];
  var TOPICS = { '01': 'Từ và câu', '02': 'Tiếng Việt mở rộng', '03': 'Văn học dân gian và sân khấu dân gian', '04': 'Văn học trung đại Việt Nam', '05': 'Văn học Việt Nam hiện đại' };

  /* ---------- Settings from the URL ---------- */
  var q = new URLSearchParams(location.search);
  var cd = (q.get('cd') || '01').replace(/[^0-9]/g, '');
  if (!TOPICS[cd]) cd = '01';
  var soThe = Math.min(50, Math.max(1, parseInt(q.get('soThe'), 10) || 10));
  var thuTu = q.get('thuTu') === 'RANDOM' ? 'RANDOM' : 'SEQUENTIAL';
  var topicName = TOPICS[cd];
  var bank = BANK[cd] || [];

  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (ch) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]; }); }
  function buildQuestions() {
    var pool = bank.slice();
    if (thuTu === 'RANDOM') shuffle(pool);
    return pool.slice(0, soThe);
  }

  /* ---------- Elements ---------- */
  function $(s) { return document.querySelector(s); }
  function $$(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }
  var cardEl = $('[data-tn-card]'), optsEl = $('[data-tn-options]'), passage = $('[data-tn-passage]');
  var fb = $('[data-tn-feedback]'), fbArt = $('[data-tn-fb-art]'), fbTitle = $('[data-tn-fb-title]'), fbBody = $('[data-tn-fb-body]');
  var controls = $('[data-tn-controls]'), skipBtn = $('[data-tn-skip-btn]'), nextBtn = $('[data-tn-next]');
  var bar = $('[data-tn-bar]'), countEl = $('[data-tn-count]'), live = $('[data-tn-live]');
  var resultEl = $('[data-tn-result]'), exitDlg = $('[data-tn-exit]');

  var home = 'luyen-tap.html?cd=' + cd + '&mode=bai-tap';
  $$('[data-tn-home]').forEach(function (a) { a.href = home; });
  $('[data-tn-topic]').textContent = topicName;
  document.title = 'Bài tập · ' + topicName + ' · Empire Team';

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
    ['yes', 'no', 'skip'].forEach(function (k) { $('[data-tn-' + k + ']').textContent = tally[k]; });
  }
  function bump(k) {
    var chip = $('.tn-tally [data-tn-' + k + ']').parentNode;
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

  function render(animate) {
    var Q = questions[i];
    answered = false;
    $('[data-tn-section]').textContent = Q.type;
    $('[data-tn-ask]').textContent = Q.ask;
    $('[data-tn-term]').textContent = Q.prompt;
    passage.textContent = Q.passage || '';
    passage.hidden = !Q.passage;
    optsEl.innerHTML = Q.options.map(function (text, k) {
      return '<button class="tn-option" type="button" data-k="' + k + '" aria-keyshortcuts="' + KEYS[k] + '">' +
        '<span class="tn-option__key" aria-hidden="true">' + KEYS[k] + '</span>' +
        '<span class="sr-only">Đáp án ' + KEYS[k] + ': </span>' +
        '<span class="tn-option__text">' + esc(text) + '</span>' +
        '<img class="tn-option__radio" src="' + A + 'tn-radio.svg" width="20" height="20" alt="">' +
        '</button>';
    }).join('');
    setFeedback('idle', 'cd-stat-total.svg', 'Chọn một đáp án', 'Chọn câu trả lời để xem giải thích hoặc bỏ qua nếu bạn chưa chắc.');
    controls.classList.remove('is-answered');
    quiz.scrollTop = 0;
    nextBtn.disabled = true;
    nextBtn.textContent = i === questions.length - 1 ? 'Xem kết quả' : 'Câu tiếp';
    progress(); counts();
    if (animate) {
      cardEl.classList.remove('is-enter'); void cardEl.offsetWidth; cardEl.classList.add('is-enter');
      optsEl.firstElementChild.focus({ preventScroll: true });
      live.textContent = 'Câu ' + (i + 1) + ' trên ' + questions.length + '. ' + Q.ask + ' ' + Q.prompt;
    }
  }

  function reveal(chosen) {
    if (answered) return;
    answered = true;
    var Q = questions[i], right = KEYS[Q.answer];
    var buttons = Array.prototype.slice.call(optsEl.children);
    buttons.forEach(function (b, k) {
      b.disabled = true;
      if (k === Q.answer) mark(b, 'is-correct', '✓', 'Đúng');
      else if (k === chosen) mark(b, 'is-wrong', '✕', 'Sai');
      else b.classList.add('is-muted');
    });
    var kind;
    if (chosen === null) {
      kind = 'skip';
      setFeedback('skip', 'cd-stat-review.svg', 'Đã bỏ qua · Đáp án ' + right, Q.why);
    } else if (chosen === Q.answer) {
      kind = 'yes';
      setFeedback('correct', 'cd-stat-mastered.svg', 'Chính xác!', Q.why);
      buttons[chosen].classList.add('is-pop');
    } else {
      kind = 'no';
      setFeedback('wrong', 'cd-stat-learning.svg', 'Chưa chính xác · Đáp án ' + right, Q.why);
      buttons[chosen].classList.add('is-shake');
    }
    tally[kind]++;
    results[i] = kind;
    counts(); bump(kind);
    controls.classList.add('is-answered');
    nextBtn.disabled = false;
    nextBtn.focus({ preventScroll: true });
    var fbBox = fb.getBoundingClientRect(), qBox = quiz.getBoundingClientRect();
    if (fbBox.bottom > qBox.bottom) quiz.scrollTo({ top: quiz.scrollTop + fbBox.bottom - qBox.bottom + 24, behavior: 'smooth' });
    live.textContent = fbTitle.textContent + '. ' + fbBody.textContent;
  }
  function mark(b, cls, sign, word) {
    b.classList.add(cls);
    b.querySelector('.tn-option__radio').remove();
    var t = document.createElement('span');
    t.className = 'tn-option__tag';
    t.innerHTML = '<span aria-hidden="true">' + sign + '</span><span class="tn-option__word">  ' + word + '</span>';
    b.appendChild(t);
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
    var n = questions.length, missed = questions.filter(function (Q, k) { return results[k] !== 'yes'; });
    var perfect = n > 0 && !missed.length;
    // A chuyên đề without exercises yet: say so instead of showing empty numbers
    $('[data-tn-stats]').hidden = !n; $('[data-tn-xp]').hidden = !n; $('[data-tn-again]').hidden = !n;
    $('#tn-result-title').textContent = n ? 'Hoàn thành lượt học!' : 'Chưa có bài tập';
    $('[data-tn-result-art]').src = A + (!n ? 'cd-stat-total.svg' : perfect ? 'tn-check.svg' : 'tn-medal.svg?v=2');
    $('[data-tn-result-sub]').textContent = n
      ? 'Bài tập · ' + topicName
      : 'Chuyên đề “' + topicName + '” chưa có câu bài tập. Bạn có thể ôn bằng Thẻ lật hoặc Trắc nghiệm.';
    // Sai counts every question not answered right (wrong or skipped)
    $('[data-tn-r-yes]').textContent = tally.yes;
    $('[data-tn-r-no]').textContent = n - tally.yes;
    $('[data-tn-r-rate]').textContent = (n ? Math.round(tally.yes / n * 100) : 0) + '%';
    $('[data-tn-r-time]').textContent = duration(Date.now() - startedAt);
    $('[data-tn-review]').hidden = !missed.length;
    $('[data-tn-review-list]').innerHTML = missed.map(function (Q) { return '<li>' + esc(Q.tag) + '</li>'; }).join('');
    reviewCards = missed.map(function (Q) { return { front: Q.front, answer: Q.options[Q.answer], why: Q.why }; });
    resultEl.focus({ preventScroll: true });
    window.scrollTo(0, 0);
    live.textContent = n ? 'Hoàn thành lượt học! ' + tally.yes + ' trên ' + n + ' câu đúng.' : $('[data-tn-result-sub]').textContent;
  }

  /* ---------- Events ---------- */
  optsEl.addEventListener('click', function (e) {
    var b = e.target.closest('.tn-option');
    if (b && !b.disabled) reveal(+b.dataset.k);
  });
  skipBtn.addEventListener('click', function () { reveal(null); });
  nextBtn.addEventListener('click', next);
  $('[data-tn-again]').addEventListener('click', start);
  $('[data-tn-review-cta]').addEventListener('click', function () {
    if (window.TVReview) window.TVReview.show(reviewCards, resultEl, this);
  });

  function openExit() { if (exitDlg.showModal) exitDlg.showModal(); else exitDlg.setAttribute('open', ''); }
  exitDlg.addEventListener('click', function (e) { if (e.target === exitDlg) exitDlg.close(); });   // backdrop
  $('[data-tn-stay]').addEventListener('click', function () { exitDlg.close(); });
  function started() { return !document.body.classList.contains('is-done') && (i > 0 || answered); }
  $('[data-tn-close]').addEventListener('click', function () {
    if (started()) openExit(); else location.href = home;
  });

  // A–D or 1–4 chọn · Enter / → câu tiếp · S bỏ qua · Esc thoát
  document.addEventListener('keydown', function (e) {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
    if (document.querySelector('dialog[open]') || document.body.classList.contains('is-done')) return;
    var k = e.key, up = k.length === 1 ? k.toUpperCase() : k;
    var pick = KEYS.indexOf(up) > -1 ? KEYS.indexOf(up) : '1234'.indexOf(k);
    if (pick > -1 && !answered && pick < optsEl.children.length) { e.preventDefault(); reveal(pick); }
    else if (up === 'S' && !answered) { e.preventDefault(); reveal(null); }
    else if ((k === 'Enter' || k === 'ArrowRight') && answered && document.activeElement !== nextBtn) { e.preventDefault(); next(); }
    else if (k === 'Escape') { e.preventDefault(); if (started()) openExit(); }   // keep Esc from closing the dialog it opens
  });

  start();
})();
