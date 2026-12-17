/* Thẻ lật (the-lat.html)
   URL: the-lat.html?cd=01&kieu=xem|nho|lap&soThe=10&thuTu=SEQUENTIAL|RANDOM&the=ALL|NOT_KNOWN|KNOWN
   - xem: Duyệt xem — every card in the topic, Trước / Sau, nothing is saved
   - nho: Đã nhớ / Chưa nhớ — self-rating, marks are saved
   - lap: Lặp lại ngắt quãng — only cards that are due; Chưa nhớ → due in 1 day, Đã nhớ → in 3 days
   Marks, due dates and stars live in localStorage ("tv-the-lat"). */
(function () {
  var DATA = window.TV_CARDS;
  var card = document.querySelector('[data-tl-card]');
  if (!DATA || !card) return;

  var DAY = 864e5;
  var MODES = { xem: 'Duyệt xem', nho: 'Đã nhớ / Chưa nhớ', lap: 'Lặp lại ngắt quãng' };
  var A = 'assets/img/tv/';

  /* ---------- Settings from the URL ---------- */
  var q = new URLSearchParams(location.search);
  var cd = (q.get('cd') || '01').replace(/[^0-9]/g, '');
  if (!DATA[cd]) cd = '01';
  var kieu = MODES[q.get('kieu')] ? q.get('kieu') : 'xem';
  var soThe = Math.min(50, Math.max(1, parseInt(q.get('soThe'), 10) || 10));
  var thuTu = q.get('thuTu') === 'RANDOM' ? 'RANDOM' : 'SEQUENTIAL';
  var loai = ['NOT_KNOWN', 'KNOWN'].indexOf(q.get('the')) > -1 ? q.get('the') : 'ALL';
  var rating = kieu !== 'xem';
  var topic = DATA[cd];
  document.body.dataset.kieu = kieu;

  /* ---------- Saved progress ---------- */
  var STORE = 'tv-the-lat';
  var store;
  try { store = JSON.parse(localStorage.getItem(STORE)) || {}; } catch (e) { store = {}; }
  store.marks = store.marks || {}; store.due = store.due || {}; store.stars = store.stars || {};
  function save() { try { localStorage.setItem(STORE, JSON.stringify(store)); } catch (e) { /* private mode */ } }

  /* ---------- Cards ---------- */
  var all = [], bySec = [];
  topic.sections.forEach(function (sec, si) {
    bySec[si] = [];
    sec[1].forEach(function (r, pos) {
      var c = { key: cd + ':' + all.length, idx: all.length, sec: sec[0], si: si, pos: pos, name: r[0], def: r[1] || '', ex: r[2] || '', conf: r[3] || '' };
      all.push(c); bySec[si].push(c);
    });
  });

  function esc(s) { return String(s).replace(/[&<>"]/g, function (ch) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]; }); }
  function shuffle(a) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function isDue(c) { var d = store.due[c.key]; return !d || d <= Date.now(); }
  function lowerName(n) {
    var w = n.split(' ');
    if (w.length > 1 && w[1].charAt(0) !== w[1].charAt(0).toLocaleLowerCase('vi')) return n;   // "Truyện Kiều"
    return n.charAt(0).toLocaleLowerCase('vi') + n.slice(1);
  }
  // Question side for the rating modes: one example, "là A hay B?" with a neighbour in the same section
  function partner(c) {
    var list = bySec[c.si];
    if (list.length > 1) { var j = c.pos ^ 1; if (j >= list.length) j = c.pos - 1; return list[j]; }
    return all.length > 1 ? all[(c.idx + 1) % all.length] : null;
  }
  function firstExample(ex) {
    var s = ex.split('; ')[0].trim();
    var m = s.match(/^([^:“”"]{1,28}):\s+(.+)$/);       // drop a short "Nhãn: " prefix
    if (m) s = m[2];
    var inner = s.match(/^“([^“”]*)”$/);
    return inner ? inner[1] : s;
  }

  /* ---------- Faces ---------- */
  function top(c, back) {
    var on = !!store.stars[c.key];
    return '<div class="tl-face__top">' +
      '<span class="tl-chip ' + (back ? 'tl-chip--positive">Mặt sau' : 'tl-chip--brand">Mặt trước') + '</span>' +
      '<p class="tl-face__crumb">' + esc(topic.name) + '<i aria-hidden="true">›</i><span class="sr-only">, </span>' + esc(c.sec) + '</p>' +
      '<button class="tl-star" type="button" aria-pressed="' + on + '" aria-label="Gắn sao thẻ này"><img src="' + A + 'tl-star.svg" width="24" height="24" alt=""></button>' +
      '</div>';
  }
  function flipHint(back) {
    return '<button class="tl-flip" type="button"><img src="' + A + (back ? 'tl-flip-back.svg' : 'tl-flip-front.svg') + '" width="20" height="20" alt="">' +
      '<span>Chạm vào thẻ<span class="tl-kbd-only"> hoặc nhấn</span></span><kbd class="tl-key tl-kbd-only">Space</kbd>' +
      '<span>' + (back ? 'để lật về mặt trước' : 'để xem đáp án') + '</span></button>';
  }
  function examples(ex) { return ex.split('; ').map(function (s) { return '<span class="tl-ex">' + esc(s) + '</span>'; }).join(''); }
  function box(kind, icon, label, html) {
    return '<div class="tl-box tl-box--' + kind + '">' + (icon ? '<img src="' + A + icon + '" width="56" height="56" alt="">' : '') +
      '<div class="tl-box__text"><p class="tl-box__label">' + label + '</p><p class="tl-box__value">' + html + '</p></div></div>';
  }
  function frontHTML(c) {
    var body;
    if (rating && c.ex) {
      var p = partner(c), quote = firstExample(c.ex);
      var pair = p ? [c, p].sort(function (a, b) { return a.idx - b.idx; }) : null;
      var ask = pair ? 'là ' + lowerName(pair[0].name) + ' hay ' + lowerName(pair[1].name) + '?' : 'là khái niệm nào?';
      var size = quote.length > 90 ? ' is-xlong' : quote.length > 40 ? ' is-long' : '';
      body = '<img class="tl-face__qart" src="' + A + 'tl-question.svg" width="96" height="96" alt="">' +
        '<p class="tl-face__quote' + size + '">' + (/[“”]/.test(quote) ? esc(quote) : '“' + esc(quote) + '”') + '</p>' +
        '<p class="tl-face__ask">' + esc(ask) + '</p>';
    } else {
      body = '<img class="tl-face__art" src="' + topic.art + '" width="128" height="128" alt="">' +
        '<p class="tl-face__term">' + esc(c.name) + '</p>';
    }
    return top(c, false) + '<div class="tl-face__body">' + body + '</div>' + flipHint(false);
  }
  function backHTML(c) {
    var html = '<p class="tl-face__name">' + esc(c.name) + '</p>';
    if (rating) {
      html += box('def', 'tl-definition.svg', 'Đáp án', c.def ? esc(c.def) : examples(c.ex));
    } else {
      if (c.def) html += box('def', 'tl-definition.svg', 'Định nghĩa', esc(c.def));
      if (c.ex) html += box('ex', 'tl-example.svg', 'Ví dụ', examples(c.ex));
    }
    if (c.conf) html += box('warn', '', 'Dễ nhầm', esc(c.conf));
    return top(c, true) + '<div class="tl-face__body">' + html + '</div>' + flipHint(true);
  }

  /* ---------- Elements ---------- */
  function $(s) { return document.querySelector(s); }
  function $$(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }
  var front = $('[data-tl-front]'), back = $('[data-tl-back]');
  var deckEl = $('[data-tl-deck]'), doneEl = $('[data-tl-done]');
  var bar = $('[data-tl-bar]'), countEl = $('[data-tl-count]'), live = $('[data-tl-live]');
  var prevBtn = $('[data-tl-prev]'), nextBtn = $('[data-tl-next]');
  var undoBtn = $('[data-tl-undo]'), autoBtn = $('[data-tl-auto]'), fullBtn = $('[data-tl-full]');
  var exitDlg = $('[data-tl-exit]'), keysDlg = $('[data-tl-keysdlg]');

  $('[data-tl-topic]').textContent = topic.name;
  $('[data-tl-mode]').textContent = MODES[kieu];
  document.title = 'Thẻ lật · ' + topic.name + ' · ' + MODES[kieu] + ' · Empire Team';
  $$('a[href="luyen-tap.html"]').forEach(function (a) { a.href = 'luyen-tap.html?cd=' + cd + '&mode=the-lat'; });

  /* ---------- Session ---------- */
  // ?ids=0,4,7 → study exactly those cards (Trắc nghiệm "Ôn lại thẻ sai")
  var ids = (q.get('ids') || '').split(',').filter(function (v) { return /^\d+$/.test(v); }).map(Number)
    .filter(function (n, k, arr) { return all[n] && arr.indexOf(n) === k; });
  function buildDeck() {
    if (ids.length) return ids.map(function (n) { return all[n]; });
    var pool = all.slice();
    if (kieu === 'nho' && loai !== 'ALL') {
      var f = pool.filter(function (c) { return (store.marks[c.key] === 1) === (loai === 'KNOWN'); });
      if (f.length) pool = f;
    }
    if (kieu === 'lap') pool = pool.filter(isDue);
    if (thuTu === 'RANDOM') shuffle(pool);
    return rating ? pool.slice(0, soThe) : pool;
  }
  var deck = buildDeck();
  var i = 0, flipped = false, done = false, history = [], results = {}, known = 0, unknown = 0;

  function setFlipped(v, instant) {
    flipped = v;
    if (instant) card.classList.add('is-instant');
    card.classList.toggle('is-flipped', v);
    front.inert = v; back.inert = !v;
    if (instant) { void card.offsetWidth; card.classList.remove('is-instant'); }
  }
  function flip() {
    if (done) return;
    var hadFocus = card.contains(document.activeElement);
    setFlipped(!flipped);
    if (hadFocus) (flipped ? back : front).querySelector('.tl-flip').focus({ preventScroll: true });
    live.textContent = flipped ? 'Mặt sau. ' + said(back) : 'Mặt trước.';
    scheduleAuto();
  }
  function said(face) { return face.querySelector('.tl-face__body').innerText.replace(/\s*\n+\s*/g, '. '); }
  function progress() {
    var n = deck.length, at = done ? n : i + 1;
    countEl.textContent = at + ' / ' + n + (kieu === 'lap' ? ' đến hạn hôm nay' : '');
    bar.firstElementChild.style.width = (n ? at / n * 100 : 100) + '%';
    bar.setAttribute('aria-valuemax', n);
    bar.setAttribute('aria-valuenow', at);
    bar.setAttribute('aria-valuetext', at + ' trên ' + n + ' thẻ');
  }
  function tallies() {
    $$('[data-tl-known]').forEach(function (b) { b.textContent = known; });
    $$('[data-tl-unknown]').forEach(function (b) { b.textContent = unknown; });
    undoBtn.disabled = !history.length;
  }
  function bump(v) {
    var chip = $('.tl-deck [data-tl-' + (v ? 'known' : 'unknown') + ']').parentNode;
    chip.classList.remove('is-bump'); void chip.offsetWidth; chip.classList.add('is-bump');
  }
  function render(dir) {
    if (i >= deck.length) { finish(); return; }
    done = false;
    doneEl.hidden = true; deckEl.hidden = false;
    var c = deck[i];
    front.innerHTML = frontHTML(c);
    back.innerHTML = backHTML(c);
    setFlipped(false, true);
    card.classList.remove('is-enter', 'is-enter-back');
    if (dir) { void card.offsetWidth; card.classList.add(dir === 'back' ? 'is-enter-back' : 'is-enter'); }
    if (prevBtn) prevBtn.disabled = i === 0;
    progress(); tallies();
    if (dir) live.textContent = 'Thẻ ' + (i + 1) + ' trên ' + deck.length + '. ' + said(front);
    scheduleAuto();
  }
  function finish() {
    done = true;
    stopAuto();
    deckEl.hidden = true; doneEl.hidden = false;
    var empty = !deck.length;
    $('[data-tl-done-title]').textContent = empty ? 'Không còn thẻ đến hạn' : 'Xong ' + deck.length + ' thẻ!';
    $('[data-tl-done-sub]').textContent = empty ? 'Bạn đã ôn hết các thẻ đến hạn của “' + topic.name + '”. Quay lại sau nhé!' : topic.name;
    doneEl.querySelector('.tl-tally').hidden = empty;
    $('[data-tl-restart]').hidden = empty;
    var retry = $('[data-tl-retry]');
    retry.hidden = !rating || !unknown;
    retry.textContent = 'Ôn lại ' + unknown + ' thẻ chưa nhớ';
    $('[data-tl-home]').className = 'btn ' + (retry.hidden ? 'btn--filled' : 'btn--ghost btn--sm-radius');
    progress(); tallies();
    doneEl.focus({ preventScroll: true });
    live.textContent = $('[data-tl-done-title]').textContent;
  }
  function go(step) {
    if (done && step < 0) { i = deck.length - 1; render('back'); return; }
    if (done) return;
    var to = i + step;
    if (to < 0) return;
    i = to;
    render(step > 0 ? 'next' : 'back');
  }
  function rate(v) {
    if (done || !deck[i]) return;
    var c = deck[i];
    history.push({ i: i, key: c.key, v: v, mark: store.marks[c.key], due: store.due[c.key] });
    store.marks[c.key] = v;
    if (kieu === 'lap') store.due[c.key] = Date.now() + (v ? 3 : 1) * DAY;
    save();
    results[c.key] = v;
    if (v) known++; else unknown++;
    bump(v);
    var b = $('[data-tl-rate="' + v + '"]');
    b.classList.add('is-press'); setTimeout(function () { b.classList.remove('is-press'); }, 140);
    i++;
    render('next');
  }
  function undo() {
    var h = history.pop();
    if (!h) return;
    if (h.mark === undefined) delete store.marks[h.key]; else store.marks[h.key] = h.mark;
    if (h.due === undefined) delete store.due[h.key]; else store.due[h.key] = h.due;
    save();
    delete results[h.key];
    if (h.v) known--; else unknown--;
    i = h.i;
    render('back');
    live.textContent = 'Đã hoàn tác. ' + live.textContent;
  }
  function restart(cards) {
    deck = cards; i = 0; history = []; results = {}; known = 0; unknown = 0;
    render('next');
    card.querySelector('.tl-flip').focus({ preventScroll: true });
  }

  /* ---------- Tự chạy: turns the card after 2.5 s ---------- */
  var auto = false, autoT;
  function stopAuto() { clearTimeout(autoT); }
  function scheduleAuto() { stopAuto(); if (auto && !flipped && !done) autoT = setTimeout(flip, 2500); }

  /* ---------- Events ---------- */
  var swiped = false;
  card.addEventListener('click', function (e) {
    var star = e.target.closest('.tl-star');
    if (star) {
      var c = deck[i], on = !store.stars[c.key];
      if (on) store.stars[c.key] = 1; else delete store.stars[c.key];
      save();
      card.querySelectorAll('.tl-star').forEach(function (s) { s.setAttribute('aria-pressed', String(on)); });
      star.classList.remove('is-pop'); void star.offsetWidth; star.classList.add('is-pop');
      live.textContent = on ? 'Đã gắn sao.' : 'Đã bỏ sao.';
      return;
    }
    if (swiped) { swiped = false; return; }
    flip();
  });

  // Swipe: Duyệt xem ← next / → previous; rating modes ← Chưa nhớ / → Đã nhớ
  var drag = null, SWIPE = 72;
  card.addEventListener('pointerdown', function (e) {
    if (done || e.button > 0 || e.target.closest('.tl-star')) return;
    drag = { x: e.clientX, y: e.clientY, dx: 0, on: false, id: e.pointerId };
  });
  card.addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.on) {
      if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy)) return;
      drag.on = true; card.setPointerCapture(e.pointerId); card.classList.add('is-dragging');
    }
    drag.dx = dx;
    card.style.transform = 'translateX(' + dx + 'px) rotate(' + dx / 40 + 'deg)';
    card.classList.toggle('is-left', rating && dx < -SWIPE);
    card.classList.toggle('is-right', rating && dx > SWIPE);
  });
  function endDrag() {
    if (!drag) return;
    var d = drag; drag = null;
    if (!d.on) return;
    swiped = true;
    setTimeout(function () { swiped = false; }, 0);
    card.style.transform = '';
    card.classList.remove('is-dragging', 'is-left', 'is-right');
    if (Math.abs(d.dx) < SWIPE) return;
    if (rating) rate(d.dx > 0 ? 1 : 0); else go(d.dx < 0 ? 1 : -1);
  }
  card.addEventListener('pointerup', endDrag);
  card.addEventListener('pointercancel', endDrag);

  if (prevBtn) prevBtn.addEventListener('click', function () { go(-1); });
  if (nextBtn) nextBtn.addEventListener('click', function () { go(1); });
  $$('[data-tl-rate]').forEach(function (b) { b.addEventListener('click', function () { rate(+b.dataset.tlRate); }); });
  undoBtn.addEventListener('click', undo);
  $('[data-tl-shuffle]').addEventListener('click', function () {
    if (done || deck.length - i < 2) { live.textContent = 'Không còn thẻ để xáo trộn.'; return; }
    deck = deck.slice(0, i).concat(shuffle(deck.slice(i)));
    render('next');
    live.textContent = 'Đã xáo trộn các thẻ còn lại. ' + live.textContent;
  });
  autoBtn.addEventListener('click', function () {
    auto = !auto;
    autoBtn.setAttribute('aria-pressed', String(auto));
    live.textContent = auto ? 'Tự chạy: thẻ sẽ tự lật sau vài giây.' : 'Đã tắt tự chạy.';
    scheduleAuto();
  });
  var root = document.documentElement;
  if (!document.fullscreenEnabled || !root.requestFullscreen) fullBtn.hidden = true;
  fullBtn.addEventListener('click', function () {
    if (document.fullscreenElement) document.exitFullscreen(); else root.requestFullscreen().catch(function () {});
  });
  document.addEventListener('fullscreenchange', function () { fullBtn.setAttribute('aria-pressed', String(!!document.fullscreenElement)); });

  $('[data-tl-restart]').addEventListener('click', function () { restart(rating ? deck : buildDeck()); });
  $('[data-tl-retry]').addEventListener('click', function () {
    restart(deck.filter(function (c) { return results[c.key] === 0; }));
  });

  // Dialogs
  function openDlg(d) { stopAuto(); if (d.showModal) d.showModal(); else d.setAttribute('open', ''); }
  function closeDlg(d) { if (d.close) d.close(); else d.removeAttribute('open'); }
  [exitDlg, keysDlg].forEach(function (d) {
    d.addEventListener('click', function (e) { if (e.target === d) closeDlg(d); });   // backdrop
    d.addEventListener('close', scheduleAuto);
  });
  function leave() {
    if (!rating || done) { location.href = 'luyen-tap.html?cd=' + cd + '&mode=the-lat'; return; }
    openDlg(exitDlg);
  }
  $('[data-tl-close]').addEventListener('click', leave);
  $('[data-tl-stay]').addEventListener('click', function () { closeDlg(exitDlg); });
  $('[data-tl-keys]').addEventListener('click', function () { openDlg(keysDlg); });
  $('[data-tl-dlg-close]').addEventListener('click', function () { closeDlg(keysDlg); });

  // Keyboard: Space lật · ←/→ chuyển thẻ hoặc đánh dấu · Z hoàn tác · Esc thoát
  document.addEventListener('keydown', function (e) {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
    if (document.querySelector('dialog[open]')) return;
    var k = e.key;
    if (k === ' ' || k === 'Spacebar') {
      if (done) return;
      e.preventDefault(); flip();
    } else if (k === 'ArrowLeft' || k === 'ArrowRight') {
      var fwd = k === 'ArrowRight';
      if (rating) { if (!done) { e.preventDefault(); rate(fwd ? 1 : 0); } }
      else { e.preventDefault(); go(fwd ? 1 : -1); }
    } else if ((k === 'z' || k === 'Z') && rating) {
      undo();
    } else if (k === 'Escape' && rating && !done) {
      e.preventDefault();          // else the same Esc press closes the dialog it just opened
      openDlg(exitDlg);
    }
  });

  render(null);
})();
