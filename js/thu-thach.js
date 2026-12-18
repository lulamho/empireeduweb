/* Thử thách (thu-thach.html)
   URL: thu-thach.html?cd=01
   Ôn trộn: up to 10 cards that are due (same schedule as Thẻ lật · Lặp lại ngắt quãng),
   shuffled, alternating Gõ khái niệm (odd questions) and Chọn định nghĩa (even ones).
   A right answer marks the card Đã nhớ and moves it 3 days out; a wrong one marks it
   Chưa nhớ and brings it back tomorrow. Skips change nothing. Storage: "tv-the-lat". */
(function () {
  var DATA = window.TV_CARDS;
  var quiz = document.querySelector('[data-gk-quiz]');
  if (!DATA || !quiz) return;

  var A = 'assets/img/tv/';
  var KEYS = ['A', 'B', 'C', 'D'];
  var SIZE = 10, DAY = 864e5;

  var q = new URLSearchParams(location.search);
  var cd = (q.get('cd') || '01').replace(/[^0-9]/g, '');
  if (!DATA[cd]) cd = '01';
  var topic = DATA[cd];

  /* ---------- Saved marks and due dates (shared with Thẻ lật) ---------- */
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
  function isDue(c) { var d = store.due[c.key]; return !d || d <= Date.now(); }

  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (ch) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]; }); }

  function choices(c) {
    var seen = {}; seen[c.def] = 1;
    var picks = [];
    function take(list) { shuffle(list).forEach(function (o) { if (picks.length < 3 && !seen[o.def]) { seen[o.def] = 1; picks.push(o.def); } }); }
    take(withDef.filter(function (o) { return o !== c && o.si === c.si; }));
    take(withDef.filter(function (o) { return o.si !== c.si; }));
    var options = shuffle([c.def].concat(picks));
    return { options: options, answer: options.indexOf(c.def) };
  }
  function buildQuestions() {
    // Due cards, the ones not yet known first, mixed within each group
    var due = withDef.filter(isDue);
    var weak = shuffle(due.filter(function (c) { return store.marks[c.key] !== 1; }));
    var known = shuffle(due.filter(function (c) { return store.marks[c.key] === 1; }));
    return shuffle(weak.concat(known).slice(0, SIZE)).map(function (c, k) {
      if (k % 2 === 0) return { kind: 'type', card: c };
      var ch = choices(c);
      return { kind: 'choice', card: c, options: ch.options, answer: ch.answer };
    });
  }

  /* ---------- Checking a typed answer (as in Gõ khái niệm) ---------- */
  var TONES = /[\u0300\u0301\u0303\u0309\u0323]/g;
  function syllable(w) {
    var d = w.normalize('NFD'), tone = (d.match(TONES) || [''])[0];
    var base = d.replace(TONES, '').normalize('NFC');
    if (/^[^aăâeêioôơuưy]*y$/.test(base)) base = base.slice(0, -1) + 'i';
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
  function explain(c) {
    if (c.ex) return 'Ví dụ: ' + c.ex.split('; ').join('  •  ');
    return 'Mục: ' + c.sec;
  }

  /* ---------- Elements ---------- */
  function $(s) { return document.querySelector(s); }
  function $$(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }
  var typeCard = $('[data-gk-card]'), field = $('[data-gk-field]'), input = $('[data-gk-input]'), msg = $('[data-gk-msg]');
  var choiceCard = $('[data-tt-choice]'), optsEl = $('[data-tt-options]');
  var controls = $('[data-gk-controls]'), skipBtn = $('[data-gk-skip-btn]'), nextBtn = $('[data-gk-next]');
  var bar = $('[data-gk-bar]'), countEl = $('[data-gk-count]'), live = $('[data-gk-live]');
  var resultEl = $('[data-gk-result]'), exitDlg = $('[data-gk-exit]');
  var FB = {
    type: { box: $('[data-gk-feedback]'), art: $('[data-gk-fb-art]'), title: $('[data-gk-fb-title]'), body: $('[data-gk-fb-body]') },
    choice: { box: $('[data-tt-feedback]'), art: $('[data-tt-fb-art]'), title: $('[data-tt-fb-title]'), body: $('[data-tt-fb-body]') }
  };

  var home = 'luyen-tap.html?cd=' + cd + '&mode=thu-thach';
  $$('[data-gk-home]').forEach(function (a) { a.href = home; });
  $('[data-gk-topic]').textContent = topic.name;
  document.title = 'Thử thách · ' + topic.name + ' · Empire Team';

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

  function counts() { ['yes', 'no', 'skip'].forEach(function (k) { $('[data-gk-' + k + ']').textContent = tally[k]; }); }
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
  function fbOf() { return FB[questions[i].kind]; }
  function setFeedback(state, art, title, body) {
    var f = fbOf();
    f.box.dataset.state = state; f.art.src = A + art; f.title.textContent = title; f.body.textContent = body;
  }
  function typed() { return input.value.trim().length > 0; }

  function render(animate) {
    var Q = questions[i], c = Q.card, isType = Q.kind === 'type';
    answered = false;
    $('[data-gk-section]').textContent = c.sec;
    typeCard.hidden = !isType; choiceCard.hidden = isType;
    controls.classList.toggle('is-choice', !isType);
    controls.classList.remove('is-answered');
    nextBtn.disabled = true;
    if (isType) {
      $('[data-gk-prompt]').textContent = c.def;
      $('[data-gk-hint]').textContent = hint(c.name);
      field.dataset.state = 'typing';
      input.value = ''; input.readOnly = false; input.disabled = false;
      input.placeholder = 'Gõ tên khái niệm…';
      input.removeAttribute('aria-invalid');
      msg.textContent = '';
      setFeedback('tip', 'cd-topic-brush.svg', 'Mẹo làm bài', 'Gõ tên khái niệm có dấu, sau đó nhấn Enter hoặc chọn “Kiểm tra”.');
      nextBtn.textContent = 'Kiểm tra';
    } else {
      $('[data-tt-term]').textContent = c.name;
      optsEl.innerHTML = Q.options.map(function (text, k) {
        return '<button class="tn-option" type="button" data-k="' + k + '" aria-keyshortcuts="' + KEYS[k] + '">' +
          '<span class="tn-option__key" aria-hidden="true">' + KEYS[k] + '</span>' +
          '<span class="sr-only">Đáp án ' + KEYS[k] + ': </span>' +
          '<span class="tn-option__text">' + esc(text) + '</span>' +
          '<img class="tn-option__radio" src="' + A + 'tn-radio.svg" width="20" height="20" alt="">' +
          '</button>';
      }).join('');
      setFeedback('idle', 'cd-stat-total.svg', 'Chọn một đáp án', 'Chọn câu trả lời để xem giải thích hoặc bỏ qua nếu bạn chưa chắc.');
      nextBtn.textContent = i === questions.length - 1 ? 'Xem kết quả' : 'Câu tiếp';
    }
    quiz.scrollTop = 0;
    progress(); counts();
    var card = isType ? typeCard : choiceCard;
    if (animate) {
      card.classList.remove('is-enter'); void card.offsetWidth; card.classList.add('is-enter');
      live.textContent = 'Câu ' + (i + 1) + ' trên ' + questions.length + '. ' + (isType ? 'Gõ khái niệm: ' + c.def : 'Chọn định nghĩa đúng: ' + c.name);
    }
    if (isType) input.focus({ preventScroll: true });
    else if (animate) optsEl.firstElementChild.focus({ preventScroll: true });
  }

  // kind: 'yes' | 'no' | 'skip'
  function settle(kind) {
    var c = questions[i].card;
    if (kind !== 'skip') {
      store.marks[c.key] = kind === 'yes' ? 1 : 0;
      store.due[c.key] = Date.now() + (kind === 'yes' ? 3 : 1) * DAY;
      save();
    }
    tally[kind]++;
    results[i] = kind;
    counts(); bump(kind);
    controls.classList.add('is-answered');
    nextBtn.textContent = i === questions.length - 1 ? 'Xem kết quả' : 'Câu tiếp';
    nextBtn.disabled = false;
    nextBtn.focus({ preventScroll: true });
    var f = fbOf(), fbBox = f.box.getBoundingClientRect(), qBox = quiz.getBoundingClientRect();
    if (fbBox.bottom > qBox.bottom) quiz.scrollTo({ top: quiz.scrollTop + fbBox.bottom - qBox.bottom + 24, behavior: 'smooth' });
    live.textContent = f.title.textContent + '. ' + f.body.textContent;
  }

  function check(skipped) {
    if (answered) return;
    if (!skipped && !typed()) { input.focus(); return; }
    answered = true;
    var c = questions[i].card, kind;
    if (skipped) {
      kind = 'skip';
      field.dataset.state = 'skip';
      input.value = ''; input.placeholder = 'Đã bỏ qua'; input.disabled = true;
      setFeedback('skip', 'cd-stat-review.svg', 'Đã bỏ qua · Đáp án: ' + c.name, explain(c));
    } else if (norm(input.value) === norm(c.name)) {
      kind = 'yes';
      field.dataset.state = 'correct'; input.readOnly = true;
      setFeedback('correct', 'cd-stat-mastered.svg', 'Chính xác! · ' + c.name, explain(c));
    } else {
      kind = 'no';
      field.dataset.state = 'wrong'; input.readOnly = true;
      input.setAttribute('aria-invalid', 'true');
      msg.textContent = 'Câu trả lời chưa đúng.';
      setFeedback('wrong', 'cd-stat-learning.svg', 'Chưa chính xác · Đáp án: ' + c.name, explain(c));
    }
    settle(kind);
  }

  function reveal(chosen) {
    if (answered) return;
    answered = true;
    var Q = questions[i], c = Q.card, right = KEYS[Q.answer];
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
      setFeedback('skip', 'cd-stat-review.svg', 'Đã bỏ qua · Đáp án ' + right, explain(c));
    } else if (chosen === Q.answer) {
      kind = 'yes';
      setFeedback('correct', 'cd-stat-mastered.svg', 'Chính xác!', explain(c));
      buttons[chosen].classList.add('is-pop');
    } else {
      kind = 'no';
      setFeedback('wrong', 'cd-stat-learning.svg', 'Chưa chính xác · Đáp án ' + right, explain(c));
      buttons[chosen].classList.add('is-shake');
    }
    settle(kind);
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
    var n = questions.length, missedK = [];
    questions.forEach(function (Q, k) { if (results[k] !== 'yes') missedK.push(Q); });
    var perfect = n > 0 && !missedK.length;
    // Nothing due: say so instead of showing empty numbers
    $('[data-gk-stats]').hidden = !n; $('[data-gk-xp]').hidden = !n; $('[data-gk-again]').hidden = !n;
    $('#gk-result-title').textContent = n ? 'Hoàn thành thử thách!' : 'Chưa có thẻ đến hạn';
    $('[data-gk-result-art]').src = A + (!n ? 'cd-stat-total.svg' : perfect ? 'tn-check.svg' : 'tn-medal.svg?v=2');
    $('[data-gk-result-sub]').textContent = n
      ? 'Thử thách · ' + topic.name
      : 'Bạn đã ôn hết các thẻ đến hạn trong “' + topic.name + '”. Hãy quay lại sau nhé!';
    $('[data-gk-r-yes]').textContent = tally.yes;
    $('[data-gk-r-no]').textContent = n - tally.yes;
    $('[data-gk-r-rate]').textContent = (n ? Math.round(tally.yes / n * 100) : 0) + '%';
    $('[data-gk-r-time]').textContent = duration(Date.now() - startedAt);
    $('[data-gk-review]').hidden = !missedK.length;
    $('[data-gk-review-list]').innerHTML = missedK.map(function (Q) { return '<li>' + esc(Q.card.name) + '</li>'; }).join('');
    // Review cards show what the question showed: the definition for Gõ, the name for Chọn
    reviewCards = missedK.map(function (Q) {
      var c = Q.card, ex = c.ex ? 'Ví dụ: ' + c.ex + (/[.!?…]$/.test(c.ex) ? '' : '.') : '';
      return Q.kind === 'type'
        ? { front: c.def, answer: c.name, why: ex || c.def }
        : { front: c.name, answer: c.def, why: ex || c.sec };
    });
    resultEl.focus({ preventScroll: true });
    window.scrollTo(0, 0);
    live.textContent = n ? 'Hoàn thành thử thách! ' + tally.yes + ' trên ' + n + ' câu đúng.' : $('[data-gk-result-sub]').textContent;
  }

  /* ---------- Events ---------- */
  input.addEventListener('input', function () { if (!answered) nextBtn.disabled = !typed(); });
  typeCard.addEventListener('submit', function (e) { e.preventDefault(); if (answered) next(); else check(false); });
  optsEl.addEventListener('click', function (e) {
    var b = e.target.closest('.tn-option');
    if (b && !b.disabled) reveal(+b.dataset.k);
  });
  nextBtn.addEventListener('click', function () {
    if (answered) next(); else if (questions[i].kind === 'type') check(false);
  });
  skipBtn.addEventListener('click', function () { if (questions[i].kind === 'type') check(true); else reveal(null); });
  $('[data-gk-again]').addEventListener('click', start);
  $('[data-gk-review-cta]').addEventListener('click', function () {
    if (window.TVReview) window.TVReview.show(reviewCards, resultEl, this);
  });

  function openExit() { if (exitDlg.showModal) exitDlg.showModal(); else exitDlg.setAttribute('open', ''); }
  exitDlg.addEventListener('click', function (e) { if (e.target === exitDlg) exitDlg.close(); });
  $('[data-gk-stay]').addEventListener('click', function () { exitDlg.close(); });
  exitDlg.addEventListener('close', function () {
    if (!answered && !document.body.classList.contains('is-done') && questions[i].kind === 'type') input.focus({ preventScroll: true });
  });
  function started() { return !document.body.classList.contains('is-done') && (i > 0 || answered || typed()); }
  $('[data-gk-close]').addEventListener('click', function () {
    if (started()) openExit(); else location.href = home;
  });

  // Gõ: Enter kiểm tra · Chọn: A–D / 1–4, S bỏ qua · Enter / → câu tiếp · Esc thoát
  document.addEventListener('keydown', function (e) {
    if (e.defaultPrevented || e.isComposing || e.ctrlKey || e.metaKey || e.altKey) return;
    if (document.querySelector('dialog[open]') || document.body.classList.contains('is-done')) return;
    var k = e.key, up = k.length === 1 ? k.toUpperCase() : k, choice = questions[i] && questions[i].kind === 'choice';
    var pick = KEYS.indexOf(up) > -1 ? KEYS.indexOf(up) : '1234'.indexOf(k);
    if (choice && pick > -1 && !answered && pick < optsEl.children.length) { e.preventDefault(); reveal(pick); }
    else if (choice && up === 'S' && !answered) { e.preventDefault(); reveal(null); }
    else if ((k === 'Enter' || k === 'ArrowRight') && answered && document.activeElement !== nextBtn && document.activeElement !== input) { e.preventDefault(); next(); }
    else if (k === 'Escape') { e.preventDefault(); if (started()) openExit(); }
  });

  start();
})();
