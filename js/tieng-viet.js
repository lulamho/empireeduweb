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
