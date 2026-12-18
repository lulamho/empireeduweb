/* Ôn lại thẻ sai: the missed cards as tap-to-flip rows, opened from a results screen.
   Shared by Trắc nghiệm and Gõ khái niệm. Markup: [data-tv-review] with
   [data-tv-review-list] and [data-tv-review-back]. */
(function () {
  var panel = document.querySelector('[data-tv-review]');
  if (!panel) return;
  var list = panel.querySelector('[data-tv-review-list]');
  var backBtn = panel.querySelector('[data-tv-review-back]');
  var from = null, opener = null;

  function esc(s) { return String(s).replace(/[&<>"]/g, function (ch) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]; }); }
  function back(c) {
    var ex = (c.ex || '').split('; ').filter(Boolean).join('; ');
    return c.def + (ex ? ' Ví dụ: ' + ex + (/[.!?…]$/.test(ex) ? '' : '.') : '');
  }

  // cards: [{ name, def, ex }] (Thẻ lật style), or [{ front, answer, why }] (Bài tập)
  // resultEl: the screen to hide and come back to
  function show(cards, resultEl, openerBtn) {
    from = resultEl; opener = openerBtn || null;
    list.innerHTML = cards.map(function (c) {
      return '<li><button class="tn-flip__card" type="button" aria-pressed="false">' +
        '<span class="tn-flip__body"><span class="tn-flip__name">' + esc(c.front || c.name) + '</span>' +
        '<span class="tn-flip__title">' + esc(c.answer || c.name) + '</span>' +
        '<span class="tn-flip__def">' + esc(c.why || back(c)) + '</span></span>' +
        '<span class="tn-flip__act" aria-hidden="true">Lật thẻ  ↻</span></button></li>';
    }).join('');
    from.hidden = true; panel.hidden = false;
    window.scrollTo(0, 0);
    panel.focus({ preventScroll: true });
  }
  function hide() {
    if (panel.hidden) return;
    panel.hidden = true;
    if (from) from.hidden = false;
    if (opener) opener.focus({ preventScroll: true });
  }

  list.addEventListener('click', function (e) {
    var b = e.target.closest('.tn-flip__card');
    if (!b) return;
    var on = b.getAttribute('aria-pressed') !== 'true';
    b.setAttribute('aria-pressed', on);
    b.querySelector('.tn-flip__act').textContent = on ? 'Lật lại  ↻' : 'Lật thẻ  ↻';
  });
  backBtn.addEventListener('click', hide);

  window.TVReview = { show: show, hide: hide };
})();
