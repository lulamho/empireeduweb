/* Desktop account menu in the top bar (Phòng luyện đề, Tài liệu); styles in css/phong-luyen-de.css */
(function () {
  var acct = document.querySelector('[data-tb-account]');
  if (!acct) return;
  var toggle = acct.querySelector('[data-tb-account-toggle]'), menu = acct.querySelector('.tb-account__menu');
  function setOpen(on) { toggle.setAttribute('aria-expanded', on); menu.hidden = !on; }
  toggle.addEventListener('click', function () { setOpen(menu.hidden); if (!menu.hidden) menu.querySelector('.menu-link').focus(); });
  document.addEventListener('click', function (e) { if (!menu.hidden && !acct.contains(e.target)) setOpen(false); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !menu.hidden) { setOpen(false); toggle.focus(); } });
  document.addEventListener('authchange', function () { setOpen(false); });
})();
