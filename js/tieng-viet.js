/* Hành trình tiếng Việt · top navigation dropdowns + collapsible menu */
(function () {
  'use strict';

  var ddButtons = Array.prototype.slice.call(document.querySelectorAll('[data-dd]'));
  var menuBtn = document.querySelector('.tv-menu-btn');
  var nav = document.getElementById('tv-nav');
  var topbar = document.querySelector('.tv-topbar');
  var compact = window.matchMedia('(max-width: 1023px)');

  function panelOf(btn) { return document.getElementById(btn.getAttribute('aria-controls')); }

  function setDropdown(btn, open) {
    btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    panelOf(btn).classList.toggle('is-open', open);
  }

  function closeDropdowns(except) {
    ddButtons.forEach(function (btn) { if (btn !== except) setDropdown(btn, false); });
  }

  function setMenu(open) {
    if (!menuBtn || !nav) return;
    menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    menuBtn.querySelector('.sr-only').textContent = open ? 'Đóng menu điều hướng' : 'Mở menu điều hướng';
    nav.classList.toggle('is-open', open);
    if (!open) closeDropdowns();
  }

  ddButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var open = btn.getAttribute('aria-expanded') !== 'true';
      closeDropdowns(btn);
      setDropdown(btn, open);
    });
  });

  if (menuBtn) {
    menuBtn.addEventListener('click', function () {
      setMenu(menuBtn.getAttribute('aria-expanded') !== 'true');
    });
  }

  // Close on outside click
  document.addEventListener('click', function (e) {
    if (!e.target.closest('.tv-dd')) closeDropdowns();
    if (menuBtn && menuBtn.getAttribute('aria-expanded') === 'true' && !topbar.contains(e.target)) setMenu(false);
  });

  // Close on Esc, returning focus to the control that opened it
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' && e.key !== 'Esc') return;
    var openBtn = ddButtons.filter(function (b) { return b.getAttribute('aria-expanded') === 'true'; })[0];
    if (openBtn) {
      setDropdown(openBtn, false);
      openBtn.focus();
    } else if (menuBtn && menuBtn.getAttribute('aria-expanded') === 'true') {
      setMenu(false);
      menuBtn.focus();
    }
  });

  // Desktop dropdowns: close when focus leaves the dropdown
  ddButtons.forEach(function (btn) {
    btn.parentNode.addEventListener('focusout', function (e) {
      if (compact.matches) return;
      if (e.relatedTarget && !btn.parentNode.contains(e.relatedTarget)) setDropdown(btn, false);
    });
  });

  // Leaving the compact layout resets the menu
  var onChange = function () { setMenu(false); closeDropdowns(); };
  if (compact.addEventListener) compact.addEventListener('change', onChange);
  else if (compact.addListener) compact.addListener(onChange);

  // Demo search: stay on the page
  var search = document.querySelector('.tv-search');
  if (search) search.addEventListener('submit', function (e) { e.preventDefault(); });
})();

/* Chuyên đề: open / close the list of items in each topic */
(function () {
  var toggles = document.querySelectorAll('[data-cd-toggle]');
  if (!toggles.length) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  Array.prototype.forEach.call(toggles, function (btn) {
    var body = document.getElementById(btn.getAttribute('aria-controls'));
    var card = btn.closest('.cd-topic');
    var title = card.querySelector('.cd-topic__title').textContent;
    btn.addEventListener('click', function () {
      var open = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', String(open));
      btn.setAttribute('aria-label', (open ? 'Thu gọn' : 'Mở') + ' danh sách mục — ' + title);
      card.classList.toggle('is-open', open);
      body.hidden = !open;
      if (open && !reduce) {
        body.classList.remove('is-entering');
        void body.offsetWidth;
        body.classList.add('is-entering');
      }
    });
  });
  // Opening chuyen-de.html#cd-03 expands that topic
  var target = location.hash && document.querySelector(location.hash + '.cd-topic');
  if (target && !target.classList.contains('is-open')) target.querySelector('[data-cd-toggle]').click();
})();

/* Luyện tập: topic switcher, chosen-mode badge, presets from ?cd= / ?mode= */
(function () {
  var form = document.querySelector('[data-lt-form]');
  if (!form) return;
  var badge = document.querySelector('[data-lt-mode]');
  var radios = form.querySelectorAll('input[name="mode"]');
  var nameEl = document.querySelector('[data-lt-name]');
  var countEl = document.querySelector('[data-lt-count]');
  var artEl = document.querySelector('[data-lt-art]');
  var sw = document.querySelector('[data-lt-switch]');
  var btn = sw.querySelector('button');
  var menu = sw.querySelector('[role="listbox"]');
  var opts = Array.prototype.slice.call(menu.querySelectorAll('[role="option"]'));
  var focusIdx = 0;

  function modeLabel(input) { return input.closest('.lt-mode').querySelector('.lt-mode__name').textContent; }
  function syncMode() {
    var on = form.querySelector('input[name="mode"]:checked');
    if (on) badge.textContent = modeLabel(on);
  }
  Array.prototype.forEach.call(radios, function (r) { r.addEventListener('change', syncMode); });

  function choose(opt) {
    opts.forEach(function (o) { o.setAttribute('aria-selected', String(o === opt)); });
    nameEl.textContent = opt.dataset.name;
    countEl.textContent = opt.dataset.count + ' thẻ';
    artEl.src = opt.dataset.art;
    menu.setAttribute('aria-activedescendant', opt.id);
  }
  function setFocus(i) {
    focusIdx = (i + opts.length) % opts.length;
    opts.forEach(function (o, k) { o.classList.toggle('is-focus', k === focusIdx); });
    menu.setAttribute('aria-activedescendant', opts[focusIdx].id);
    opts[focusIdx].scrollIntoView({ block: 'nearest' });
  }
  function open() {
    menu.hidden = false;
    btn.setAttribute('aria-expanded', 'true');
    var sel = opts.findIndex(function (o) { return o.getAttribute('aria-selected') === 'true'; });
    setFocus(sel < 0 ? 0 : sel);
    menu.focus();
  }
  function close(refocus) {
    if (menu.hidden) return;
    menu.hidden = true;
    btn.setAttribute('aria-expanded', 'false');
    if (refocus) btn.focus();
  }
  btn.addEventListener('click', function () { if (menu.hidden) open(); else close(true); });
  opts.forEach(function (o, k) {
    o.addEventListener('click', function () { choose(o); close(true); });
    o.addEventListener('mousemove', function () { if (k !== focusIdx) setFocus(k); });
  });
  menu.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown') { e.preventDefault(); setFocus(focusIdx + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setFocus(focusIdx - 1); }
    else if (e.key === 'Home') { e.preventDefault(); setFocus(0); }
    else if (e.key === 'End') { e.preventDefault(); setFocus(opts.length - 1); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(opts[focusIdx]); close(true); }
    else if (e.key === 'Escape' || e.key === 'Tab') { close(e.key === 'Escape'); }
  });
  document.addEventListener('click', function (e) { if (!sw.contains(e.target)) close(false); });

  // Presets: luyen-tap.html?cd=03&mode=trac-nghiem
  var params = new URLSearchParams(location.search);
  var cd = params.get('cd');
  if (cd) { var o = menu.querySelector('[data-cd="' + cd.replace(/[^0-9]/g, '') + '"]'); if (o) choose(o); }
  var mode = params.get('mode');
  if (mode) { var r = form.querySelector('input[name="mode"][value="' + mode.replace(/[^a-z-]/g, '') + '"]'); if (r) r.checked = true; }
  syncMode();

  // No practice session page yet: keep the choices on screen
  form.addEventListener('submit', function (e) { e.preventDefault(); });
})();

/* Side menu row (tablet/phone): show the current item */
(function () {
  var cur = document.querySelector('.tv-side__item.is-active');
  if (!cur) return;
  var list = cur.closest('.tv-sidebar');
  function show() {
    if (!list || list.scrollWidth <= list.clientWidth + 1) return;
    var r = cur.getBoundingClientRect(), l = list.getBoundingClientRect();
    list.scrollLeft += (r.left - l.left) - (l.width - r.width) / 2;
  }
  show();
  window.addEventListener('resize', show);
})();
