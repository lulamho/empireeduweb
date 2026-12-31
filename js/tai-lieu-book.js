/* The document book on Tài liệu: page turning by swipe, scroll, drag and keys, and zoom.
   TLBook(stage, onchange) runs one book inside a .tl-stage. js/tai-lieu.js uses two: the preview and the "Mở đề" window. */
window.TLBook = function (stage, onchange) {
  var RATIO = TLBook.RATIO, ZOOMS = TLBook.ZOOMS, stack = stage.querySelector('.tl-stack');
  var phone = matchMedia('(max-width: 1023px)'), calm = matchMedia('(prefers-reduced-motion: reduce)');
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function mix(a, b, t) { return a + (b - a) * t; }

  /* ---------- Book ----------
     One page shows at a time, bound on the left (Figma 12473:18620). Turning a page folds it over from the right edge:
     the page is cut off at the fold line, its back is the cut-off part mirrored across that line, with the print showing
     through faintly, and the next page lies underneath. Going back plays the same turn in reverse, in from the left edge.
     The fold leans, so the corner nearest the finger leads; it straightens as the page lands.
     turn = { a: the page being turned, b: the page under it, t: 0 lying flat … 1 turned over, lean: -1 top corner … 1 bottom corner } */
  var TIME = 600; // ms for a whole turn
  var page = 1, pages = [], zoom = 1, pan = { x: 0, y: 0 };
  var cards = [], box = { w: 0, h: 0, W: 1, H: 1 }, book = null, turn = null, shift = { x: 0, y: 0 }, frame = 0;

  function measure() {
    box.w = stage.clientWidth; box.h = stage.clientHeight;
    var W = Math.min((box.h - 49) * RATIO, phone.matches ? box.w - 32 : box.w * .8155) * zoom;
    box.W = Math.max(W, 1); box.H = box.W / RATIO;
    stage.style.setProperty('--book-w', Math.round(box.W) + 'px');
  }
  function load(card) {
    if (card.img) return;
    var img = card.img = new Image();
    img.alt = card.alt; img.draggable = false; img.decoding = 'async';
    img.onload = function () { card.el.classList.add('is-loaded'); };
    img.src = card.src; card.el.appendChild(img);
  }
  function part(name, parent) {
    var el = document.createElement('div');
    el.className = name; parent.appendChild(el);
    return el;
  }
  // list: [{ src, alt }], one per page
  function open(list, at) {
    settle(); pages = list; page = clamp(at || 1, 1, Math.max(list.length, 1));
    zoom = 1; pan.x = pan.y = 0; stack.innerHTML = ''; cards = []; measure();
    if (!list.length) return;
    var el = part('tl-book', stack);
    book = { el: el, edge2: part('tl-book__edge tl-book__edge--2', el), edge1: part('tl-book__edge', el), leaves: part('tl-book__leaves', el) };
    pages.forEach(function (p, i) { cards.push({ n: i + 1, el: part('tl-leaf', book.leaves), src: p.src, alt: p.alt, img: null }); });
    book.cast = part('tl-book__cast', book.leaves); book.fold = part('tl-book__fold', book.leaves); part('tl-book__spine', book.leaves);
    book.back = part('tl-book__back', book.fold); book.print = new Image(); book.print.alt = ''; book.back.appendChild(book.print);
    book.sheen = part('tl-book__sheen', book.back);
    paint(); changed();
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
    page = to; changed(); run();
  }
  function changed() { stage.classList.toggle('is-zoomed', zoom > 1); onchange(); }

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
    paint(); changed();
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
    stage.classList.remove('is-dragging');
    return d;
  }
  function cancelDrag() { var d = drop(); if (d && d.on && zoom <= 1) run(true); }
  stage.addEventListener('pointerdown', function (e) {
    if (e.target.closest('button') || (e.pointerType === 'mouse' && e.button !== 0)) return;
    if (!e.isPrimary) { cancelDrag(); return; } // second finger: a pinch
    if (window.visualViewport && visualViewport.scale > 1.01) return; // pinched in: the browser pans
    drag = { id: e.pointerId, a: point(e), last: [point(e)], axis: 'x', by: 0, on: false, book: !!e.target.closest('.tl-book'), pan: { x: pan.x, y: pan.y } };
  });
  stage.addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var dx = e.clientX - drag.a.x, dy = e.clientY - drag.a.y;
    if (!drag.on) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 6) return;
      var r = book.el.getBoundingClientRect();
      drag.lean = clamp((drag.a.y - r.top) / r.height * 2 - 1, -1, 1); // where the page was taken hold of
      drag.on = true; drag.axis = Math.abs(dy) > Math.abs(dx) ? 'y' : 'x'; // the first few pixels decide the direction
      if (zoom <= 1) drag.a[drag.axis] += Math.sign(drag.axis === 'y' ? dy : dx) * 6;
      settle();
      stage.setPointerCapture(e.pointerId); stage.classList.add('is-dragging');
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
  stage.addEventListener('pointerup', function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var d = drop();
    if (!d.on) { tap(e, d.book); return; }
    if (zoom > 1) return;
    var a = d.last[0], ms = e.timeStamp - a.t, v = ms > 0 && ms < 200 ? (point(e)[d.axis] - a[d.axis]) / ms : 0; // px/ms at release
    var dir = d.by < 0 ? 1 : -1, far = Math.abs(d.by) > box.W * .24, flick = Math.abs(v) > .4 && v * dir < 0 && Math.abs(d.by) > 12;
    var back = Math.abs(v) > .4 && v * dir > 0; // pulled back before letting go
    if (turn && (far || flick) && !back) { page += dir; changed(); }
    run(true);
  });
  stage.addEventListener('pointercancel', cancelDrag);
  stage.addEventListener('dragstart', function (e) { e.preventDefault(); });
  // Double-tap the page to zoom
  function tap(e, on) {
    var twice = lastTap && e.timeStamp - lastTap.t < 320 && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 24;
    if (!on || !twice) { lastTap = on ? point(e) : null; return; }
    lastTap = null;
    var b = stage.getBoundingClientRect();
    setZoom(zoom > 1 ? 1 : 2, { x: e.clientX - b.left - b.width / 2, y: e.clientY - b.top - b.height / 2 });
  }
  // Mouse wheel and trackpad: one scroll turns one page. A trackpad keeps sending ever smaller steps after the fingers lift,
  // so the rest of a scroll is ignored until it pauses, turns around, or (still going when the page has landed) stops slowing down.
  var wheel = { sum: 0, t: 0, dir: 0, size: 0, steady: 0, turned: 0 }, scrolled = -1e4;
  addEventListener('scroll', function () { scrolled = performance.now(); }, { passive: true });
  stage.addEventListener('wheel', function (e) {
    if (e.ctrlKey || !e.cancelable) return;
    if (zoom > 1) { e.preventDefault(); pan.x -= e.deltaX; pan.y -= e.deltaY; settle(); limitPan(); paint(); return; }
    var now = e.timeStamp, d = (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * (e.deltaMode ? 24 : 1), dir = Math.sign(d), size = Math.abs(d);
    if (!d || (!stage.closest('dialog') && now - scrolled < 160)) return; // the page itself is scrolling past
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
  if (window.visualViewport) visualViewport.addEventListener('resize', function () { stage.classList.toggle('is-pinched', visualViewport.scale > 1.01); });
  new ResizeObserver(function () { drop(); settle(); measure(); limitPan(); paint(); }).observe(stage);

  return {
    open: open, go: go,
    get page() { return page; },
    get total() { return cards.length; },
    get zoom() { return zoom; },
    set zoom(z) { if (z && z !== zoom) setZoom(z); },
    // Lands any turn that is still moving (before the stage is moved or hidden)
    rest: function () { drop(); settle(); paint(); },
    // Arrow keys and Page Up/Down; up and down only while the book itself has the focus. True when the key was used.
    key: function (e) {
      if (e.metaKey || e.ctrlKey || e.altKey) return false;
      var to = { ArrowRight: page + 1, ArrowLeft: page - 1, Home: 1, End: cards.length }[e.key];
      var up = e.target === stage && { ArrowDown: 1, PageDown: 1, ArrowUp: -1, PageUp: -1 }[e.key];
      if (up && cards[page - 1 + up]) to = page + up;
      if (to === undefined) return false;
      e.preventDefault(); go(to);
      return true;
    }
  };
};
TLBook.RATIO = 1240 / 1730;
TLBook.ZOOMS = [.75, 1, 1.25, 1.5, 2];
