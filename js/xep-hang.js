/* Bảng xếp hạng (xep-hang.html): period tabs + scroll indicator for ranks 4–20 */
(function () {
  'use strict';

  var tablist = document.querySelector('[data-xh-tabs]');
  if (!tablist) return;

  var reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var tabs = Array.prototype.slice.call(tablist.querySelectorAll('[role="tab"]'));

  /* ---------- Period tabs (Tất cả / Tuần này) ---------- */
  function select(tab, focus) {
    tabs.forEach(function (t) {
      var on = t === tab;
      var panel = document.getElementById(t.getAttribute('aria-controls'));
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
      if (!panel) return;
      if (on && panel.hidden) {
        panel.hidden = false;
        if (!reduceMotion) {
          panel.classList.remove('is-entering');
          void panel.offsetWidth;
          panel.classList.add('is-entering');
        }
      } else if (!on) {
        panel.hidden = true;
      }
    });
    if (focus) tab.focus();
    updateThumbs();
  }

  tabs.forEach(function (tab, i) {
    tab.addEventListener('click', function () { select(tab, false); });
    tab.addEventListener('keydown', function (e) {
      var next = null;
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next = tabs[(i + 1) % tabs.length];
      else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') next = tabs[(i - 1 + tabs.length) % tabs.length];
      else if (e.key === 'Home') next = tabs[0];
      else if (e.key === 'End') next = tabs[tabs.length - 1];
      if (next) { e.preventDefault(); select(next, true); }
    });
  });

  document.addEventListener('animationend', function (e) {
    if (e.target.classList && e.target.classList.contains('xh-panel')) e.target.classList.remove('is-entering');
  });

  /* ---------- Slim scroll indicator (Figma 201:2557) ---------- */
  var tables = Array.prototype.slice.call(document.querySelectorAll('[data-xh-scroll]'));
  var INSET = 4;

  function update(table) {
    var scroller = table.querySelector('[data-xh-scroller]');
    var thumb = table.querySelector('[data-xh-thumb]');
    if (!scroller || !thumb) return;
    var view = scroller.clientHeight;
    var full = scroller.scrollHeight;
    if (!view || full <= view + 1) { thumb.style.opacity = '0'; return; }
    var track = view - INSET * 2;
    var size = Math.max(24, Math.round(track * view / full));
    var ratio = scroller.scrollTop / (full - view);
    thumb.style.opacity = '';
    thumb.style.top = (scroller.offsetTop + INSET) + 'px';
    thumb.style.height = size + 'px';
    thumb.style.transform = 'translateY(' + Math.round(ratio * (track - size)) + 'px)';
  }

  function updateThumbs() { tables.forEach(update); }

  tables.forEach(function (table) {
    var scroller = table.querySelector('[data-xh-scroller]');
    if (!scroller) return;
    table.classList.add('has-thumb');
    scroller.addEventListener('scroll', function () { update(table); }, { passive: true });
  });

  window.addEventListener('resize', updateThumbs);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(updateThumbs);
  updateThumbs();
})();
