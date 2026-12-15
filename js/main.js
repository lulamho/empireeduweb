(() => {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ------------------------------------------------------------------------
     Scroll reveal — elements fade 0 → 100 and glide up as they enter view.
     Elements entering together are staggered in document order (Apple-style).
     ------------------------------------------------------------------------ */
  function initReveal() {
    const items = $$('[data-reveal]');
    if (reduceMotion || !('IntersectionObserver' in window)) {
      items.forEach(el => el.removeAttribute('data-reveal'));
      return;
    }

    // Once revealed, drop the reveal hooks so the element's own hover transitions apply again.
    const settle = el => {
      el.removeAttribute('data-reveal');
      el.classList.remove('is-in');
      el.style.removeProperty('--d');
    };

    const io = new IntersectionObserver(entries => {
      const entering = entries
        .filter(e => e.isIntersecting)
        .map(e => e.target)
        .sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));

      entering.forEach((el, i) => {
        const delay = Math.min(i * 0.09, 0.63);
        el.style.setProperty('--d', `${delay}s`);
        el.classList.add('is-in');
        io.unobserve(el);
        setTimeout(() => settle(el), (delay + 1.25) * 1000);
      });
    }, { rootMargin: '0px 0px -10% 0px', threshold: 0.12 });

    items.forEach(el => io.observe(el));
  }

  /* ------------------------------------------------------------------------
     Spring physics (Framer-Motion-like) used by the liquid-glass nav pill.
     ------------------------------------------------------------------------ */
  const SPRING_FAST = { stiffness: 560, damping: 34 };
  const SPRING_SLOW = { stiffness: 250, damping: 25 };

  function createSpring(value) {
    return { x: value, v: 0, target: value, ...SPRING_FAST };
  }

  function stepSpring(s, dt) {
    const force = -s.stiffness * (s.x - s.target) - s.damping * s.v;
    s.v += force * dt;
    s.x += s.v * dt;
  }

  const isSettled = s => Math.abs(s.x - s.target) < 0.1 && Math.abs(s.v) < 0.1;

  /* ------------------------------------------------------------------------
     Sidebar navigation — one glass pill springs under the hovered item.
     The leading edge uses a stiff spring and the trailing edge a soft one,
     so the pill stretches like liquid while travelling and settles back.
     ------------------------------------------------------------------------ */
  function initNav() {
    const list = $('[data-nav]');
    const pill = $('[data-nav-pill]');
    if (!list || !pill) return;

    const links = $$('.side-link', list);
    // A page may have no active item (e.g. Về Empire): the pill then only shows on hover
    let active = links.find(l => l.classList.contains('is-active')) || null;
    let under = null;
    let start = null; // top edge
    let end = null;   // bottom edge
    let raf = 0;
    let last = 0;

    const rectOf = link => ({ a: link.offsetTop, b: link.offsetTop + link.offsetHeight });

    function render() {
      const size = Math.max(end.x - start.x, 0);
      const speed = Math.max(Math.abs(start.v), Math.abs(end.v));
      const squash = Math.min(speed / 9000, 0.06);
      pill.style.height = `${size}px`;
      pill.style.transform = `translateY(${start.x}px) scaleX(${1 - squash})`;
      pill.style.setProperty('--sheen', Math.min(speed / 1600, 1).toFixed(3));
      pill.style.setProperty('--sheen-y', end.v >= 0 ? '85%' : '15%');
    }

    function tick(now) {
      const dt = Math.min((now - last) / 1000, 1 / 30);
      last = now;
      const sub = 4;
      for (let i = 0; i < sub; i++) {
        stepSpring(start, dt / sub);
        stepSpring(end, dt / sub);
      }
      render();
      if (isSettled(start) && isSettled(end)) {
        start.x = start.target; end.x = end.target; start.v = end.v = 0;
        render();
        raf = 0;
        return;
      }
      raf = requestAnimationFrame(tick);
    }

    function moveTo(link, instant = false) {
      pill.style.opacity = link ? '' : '0';
      if (!link) {
        if (under) under.classList.remove('is-under');
        under = null;
        return;
      }
      const wasHidden = !under;
      if (under) under.classList.remove('is-under');
      under = link;
      link.classList.add('is-under');

      const { a, b } = rectOf(link);
      if (!start || instant || reduceMotion || wasHidden) {
        start = createSpring(a);
        end = createSpring(b);
        render();
        return;
      }

      const movingDown = a > start.target;
      Object.assign(movingDown ? end : start, SPRING_FAST);
      Object.assign(movingDown ? start : end, SPRING_SLOW);
      start.target = a;
      end.target = b;

      if (!raf) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    }

    links.forEach(link => {
      link.addEventListener('pointerenter', () => moveTo(link));
      link.addEventListener('focus', () => moveTo(link));
      link.addEventListener('click', () => {
        if (link.tagName !== 'A') return;
        if (active) {
          active.classList.remove('is-active');
          active.removeAttribute('aria-current');
        }
        active = link;
        link.classList.add('is-active');
        link.setAttribute('aria-current', 'page');
        moveTo(link);
      });
    });
    list.addEventListener('pointerleave', () => moveTo(active));
    list.addEventListener('focusout', e => {
      if (!list.contains(e.relatedTarget)) moveTo(active);
    });

    const snap = () => moveTo(under || active, true);
    window.addEventListener('resize', snap);
    if ('ResizeObserver' in window) new ResizeObserver(snap).observe(list);
    document.fonts && document.fonts.ready.then(snap);
    moveTo(active, true);
  }

  /* ------------------------------------------------------------------------
     Sidebar: account card expands inline (member), and below 1024px the whole
     sidebar becomes a drawer opened from the top bar.
     ------------------------------------------------------------------------ */
  function initSidebar() {
    const sidebar = $('[data-sidebar]');
    if (!sidebar) return;
    const accountBtn = $('[data-account-toggle]', sidebar);
    const accountMenu = $('[data-account-menu]', sidebar);
    if (!accountBtn || !accountMenu) return;
    const setAccount = open => {
      accountBtn.setAttribute('aria-expanded', String(open));
      accountMenu.classList.toggle('is-open', open);
      accountMenu.inert = !open;
    };
    setAccount(false);
    accountBtn.addEventListener('click', () => setAccount(accountBtn.getAttribute('aria-expanded') !== 'true'));
    document.addEventListener('authchange', () => setAccount(false));
  }

  /* ------------------------------------------------------------------------
     Expandable menu items (Hướng nghiệp, Tiện ích) in the sidebar and drawer.
     ------------------------------------------------------------------------ */
  function initSubmenus() {
    $$('[data-side-toggle]').forEach(btn => {
      const sub = document.getElementById(btn.getAttribute('aria-controls'));
      if (!sub) return;
      btn.addEventListener('click', () => {
        const open = btn.getAttribute('aria-expanded') !== 'true';
        btn.setAttribute('aria-expanded', String(open));
        sub.classList.toggle('is-open', open);
        sub.inert = !open;
      });
    });
  }

  /* ------------------------------------------------------------------------
     Mobile & tablet navigation: hamburger drawer, bottom sheets (tab menu) and
     the avatar account dropdown. One panel open at a time, with a shared overlay.
     ------------------------------------------------------------------------ */
  function initMobileNav() {
    const overlay = $('[data-moverlay]');
    if (!overlay) return;
    const mobile = window.matchMedia('(max-width: 1023px)');
    let panel = null;
    let trigger = null;

    const close = (restoreFocus = true) => {
      if (!panel) return;
      panel.classList.remove('is-open');
      panel.inert = true;
      overlay.classList.remove('is-open');
      document.documentElement.classList.remove('has-mpanel');
      if (trigger) {
        trigger.setAttribute('aria-expanded', 'false');
        if (restoreFocus) trigger.focus();
      }
      const done = overlay;
      setTimeout(() => { if (!panel) done.hidden = true; }, 350);
      panel = null;
      trigger = null;
    };

    const open = (target, btn, light = false) => {
      if (panel === target) { close(); return; }
      close(false);
      panel = target;
      trigger = btn;
      overlay.hidden = false;
      overlay.classList.toggle('moverlay--light', light);
      void overlay.offsetWidth;
      overlay.classList.add('is-open');
      target.inert = false;
      target.classList.add('is-open');
      if (!light) document.documentElement.classList.add('has-mpanel');
      btn && btn.setAttribute('aria-expanded', 'true');
      const first = $('button, a[href]', target);
      first && first.focus({ preventScroll: true });
    };

    const drawer = $('[data-mdrawer]');
    $$('[data-mdrawer-open]').forEach(btn => btn.addEventListener('click', () => drawer && open(drawer, btn)));
    $$('[data-sheet-open]').forEach(btn => btn.addEventListener('click', () => {
      const sheet = document.getElementById(btn.dataset.sheetOpen);
      sheet && open(sheet, btn);
    }));
    const account = $('[data-maccount]');
    $$('[data-maccount-toggle]').forEach(btn => btn.addEventListener('click', () => account && open(account, btn, true)));

    overlay.addEventListener('click', () => close());
    $$('[data-overlay-close]').forEach(btn => btn.addEventListener('click', () => close()));
    // Following a link (or signing in/out) closes the panel
    $$('[data-mdrawer] a, [data-sheet] a, [data-maccount] a').forEach(a => a.addEventListener('click', () => close(false)));
    document.addEventListener('authchange', () => close(false));
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && panel) close(); });
    mobile.addEventListener('change', () => { if (!mobile.matches) close(false); });

    // Avatar initial = first letter of the given name (last word of a Vietnamese name)
    const setInitial = () => {
      const name = ($('[data-user-name]') || {}).textContent || '';
      const given = name.trim().split(/\s+/).pop() || '';
      $$('[data-user-initial]').forEach(el => { el.textContent = given.charAt(0).toUpperCase() || '?'; });
    };
    setInitial();
    document.addEventListener('authchange', setInitial);
  }

  /* ------------------------------------------------------------------------
     Promo carousel — slide 1 is the intro video. Autoplays every 5s when there
     is more than one slide, and pauses while the video is playing.
     The slide artwork is drawn on the 736×368 Figma stage and scaled to fit.
     ------------------------------------------------------------------------ */
  function initPromo() {
    const promo = $('[data-promo]');
    if (!promo) return;
    const viewport = $('.promo__viewport', promo);
    const track = $('[data-promo-track]', promo);
    const slides = $$('[data-slide]', promo);
    const dotsBox = $('[data-promo-dots]', promo);
    const stages = $$('[data-stage]', promo);
    let index = 0;
    let playing = false;

    const fit = () => stages.forEach(s => s.style.setProperty('--stage-scale', (viewport.clientWidth / 736).toFixed(4)));
    fit();
    new ResizeObserver(fit).observe(viewport);

    const dots = slides.map((_, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.setAttribute('aria-label', `Slide ${i + 1}`);
      b.addEventListener('click', () => go(i));
      return dotsBox.appendChild(b);
    });

    function go(i) {
      index = (i + slides.length) % slides.length;
      track.style.transform = `translateX(${-index * 100}%)`;
      dots.forEach((d, k) => d.classList.toggle('is-active', k === index));
      slides.forEach((s, k) => s.inert = k !== index);
    }
    $('[data-promo-prev]', promo).addEventListener('click', () => go(index - 1));
    $('[data-promo-next]', promo).addEventListener('click', () => go(index + 1));
    go(0);
    if (slides.length > 1) autoplay(promo, 5000, () => { if (!playing) go(index + 1); });

    // Swipe / drag between slides; a swipe never triggers the slide's link
    let x0 = null;
    let swiped = false;
    viewport.addEventListener('pointerdown', e => {
      if (e.target.closest('[data-player]')) return;
      x0 = e.clientX; swiped = false;
    });
    viewport.addEventListener('pointerup', e => {
      if (x0 === null) return;
      const dx = e.clientX - x0;
      x0 = null;
      if (Math.abs(dx) > 40) { swiped = true; go(index + (dx < 0 ? 1 : -1)); }
    });
    viewport.addEventListener('pointercancel', () => { x0 = null; });
    viewport.addEventListener('click', e => { if (swiped) { e.preventDefault(); swiped = false; } }, true);
    viewport.addEventListener('dragstart', e => e.preventDefault());

    // Video player UI
    const video = $('[data-video]', promo);
    const playBtn = $('[data-play]', promo);
    const time = $('[data-time]', promo);
    const duration = $('[data-duration]', promo);
    const progress = $('[data-progress]', promo);
    const fmt = s => `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
    if (!video || !playBtn) return;

    playBtn.addEventListener('click', () => {
      const src = video.dataset.src;
      if (!src) { console.info('[Empire] Set data-src on the intro <video> to enable playback.'); return; }
      if (!video.src) video.src = src;
      video.hidden = false;
      video.paused ? video.play() : video.pause();
    });
    video.addEventListener('play', () => { playing = true; playBtn.textContent = '❚❚'; playBtn.setAttribute('aria-label', 'Tạm dừng'); });
    video.addEventListener('pause', () => { playing = false; playBtn.textContent = '▶'; playBtn.setAttribute('aria-label', 'Phát video'); });
    video.addEventListener('loadedmetadata', () => { duration.textContent = fmt(video.duration); });
    video.addEventListener('timeupdate', () => {
      time.textContent = fmt(video.currentTime);
      if (video.duration) progress.style.width = `${(video.currentTime / video.duration) * 100}%`;
    });
    $('[data-fullscreen]', promo).addEventListener('click', () => {
      if (!video.hidden && video.requestFullscreen) video.requestFullscreen();
    });
  }

  /* Horizontal card rows (teachers, news): drag with the mouse, swipe on touch */
  function initHScroll() {
    $$('[data-hscroll]').forEach(row => {
      let x0 = 0;
      let left0 = 0;
      let moved = false;
      row.addEventListener('pointerdown', e => {
        if (e.pointerType !== 'mouse' || e.button !== 0) return;
        x0 = e.clientX; left0 = row.scrollLeft; moved = false;
        const move = ev => {
          const dx = ev.clientX - x0;
          if (Math.abs(dx) > 4) { moved = true; row.classList.add('is-dragging'); }
          row.scrollLeft = left0 - dx;
        };
        const up = () => {
          row.classList.remove('is-dragging');
          window.removeEventListener('pointermove', move);
          window.removeEventListener('pointerup', up);
        };
        window.addEventListener('pointermove', move);
        window.addEventListener('pointerup', up);
      });
      // A drag shouldn't count as a click on the card underneath
      row.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
      row.addEventListener('dragstart', e => e.preventDefault());
    });
  }

  /* ------------------------------------------------------------------------
     Auth state (demo). Your backend should render <html data-auth="member">
     for signed-in users; until then "Đăng nhập" / "Đăng xuất" switch the
     header so every state can be reviewed. Also supports ?auth=member|guest.
     ------------------------------------------------------------------------ */
  function initAuth() {
    const setAuth = state => {
      document.documentElement.dataset.auth = state;
      try { localStorage.setItem('empire-auth', state); } catch (e) { /* storage unavailable */ }
      document.dispatchEvent(new CustomEvent('authchange', { detail: state }));
    };
    $$('[data-login]').forEach(btn => btn.addEventListener('click', e => {
      e.preventDefault();
      setAuth('member');
    }));
    $$('[data-logout]').forEach(btn => btn.addEventListener('click', () => setAuth('guest')));
    window.EmpireAuth = { setAuth };
  }

  /* Header gets a stronger glass treatment once the page scrolls */
  function initHeader() {
    const header = $('[data-header]');
    if (!header) return;
    const update = () => header.classList.toggle('is-scrolled', window.scrollY > 8);
    update();
    window.addEventListener('scroll', update, { passive: true });
  }

  /* Run `fn` on an interval only while `el` is on screen, the tab is visible and the user isn't hovering */
  function autoplay(el, ms, fn) {
    let visible = false;
    let hovered = false;
    let timer = 0;
    const sync = () => {
      const run = visible && !hovered && !document.hidden && !reduceMotion;
      if (run && !timer) timer = setInterval(fn, ms);
      if (!run && timer) { clearInterval(timer); timer = 0; }
    };
    new IntersectionObserver(([e]) => { visible = e.isIntersecting; sync(); }, { threshold: 0.25 }).observe(el);
    el.addEventListener('pointerenter', () => { hovered = true; sync(); });
    el.addEventListener('pointerleave', () => { hovered = false; sync(); });
    document.addEventListener('visibilitychange', sync);
    return { restart() { if (timer) { clearInterval(timer); timer = 0; } sync(); } };
  }

  /* ------------------------------------------------------------------------
     Thủ khoa lanes — auto-scroll every 3s, infinite loop, dots follow.
     ------------------------------------------------------------------------ */
  function initLanes() {
    $$('[data-lane]').forEach(lane => {
      const track = $('[data-lane-track]', lane);
      const dotsBox = $('[data-lane-dots]', lane);
      const originals = [...track.children];
      const n = originals.length;
      if (n < 2) return;

      originals.forEach(card => {
        const clone = card.cloneNode(true);
        clone.setAttribute('aria-hidden', 'true');
        track.appendChild(clone);
      });

      const dots = originals.map(() => dotsBox.appendChild(document.createElement('span')));
      let index = 0;
      const step = () => originals[1].offsetLeft - originals[0].offsetLeft;

      function go(next, animate = true) {
        index = next;
        track.classList.toggle('is-animating', animate);
        track.style.transform = `translateX(${-index * step()}px)`;
        dots.forEach((d, i) => d.classList.toggle('is-active', i === index % n));
      }

      track.addEventListener('transitionend', e => {
        if (e.target !== track || index < n) return;
        go(index - n, false);
        void track.offsetWidth;
      });

      dots.forEach((d, i) => d.addEventListener('click', () => go(i)));
      window.addEventListener('resize', () => go(index % n, false));
      go(0, false);
      autoplay(lane, 3000, () => go(index + 1));
    });
  }

  /* ------------------------------------------------------------------------
     Feedback slider — autoplay 4s, loop, pause on hover, HSA / V-ACT filter.
     ------------------------------------------------------------------------ */
  function initFeedback() {
    const slider = $('[data-fb-slider]');
    const track = $('[data-fb-track]');
    const filter = $('[data-fb-filter]');
    if (!slider || !track) return;

    const source = [...track.children];
    const STEP = 300; // 280px slide + 20px gap
    let slides = [];
    let n = 0;
    let start = 0;
    let index = 0;

    const offset = () => Math.min(300, Math.max(0, (slider.clientWidth - 340) / 2));

    function layout(animate) {
      track.classList.toggle('is-animating', animate);
      track.style.transform = `translateX(${offset() - index * STEP}px)`;
      slides.forEach((s, k) => {
        const d = k - index;
        s.classList.toggle('is-active', d === 0);
        s.classList.toggle('is-near', d >= 0 && d <= 2);
      });
    }

    function build(exam) {
      const items = source.filter(s => s.dataset.exam === exam);
      n = items.length;
      const copies = Math.max(3, Math.ceil(14 / n));
      const middle = Math.floor(copies / 2);
      track.replaceChildren();
      for (let c = 0; c < copies; c++) {
        items.forEach(s => {
          const clone = s.cloneNode(true);
          if (c !== middle) clone.setAttribute('aria-hidden', 'true');
          track.appendChild(clone);
        });
      }
      slides = [...track.children];
      start = n * middle;
      index = start;
      track.classList.add('no-anim');
      layout(false);
      void track.offsetWidth;
      track.classList.remove('no-anim');
    }

    track.addEventListener('transitionend', e => {
      if (e.target !== track || e.propertyName !== 'transform' || index < start + n) return;
      index -= n;
      track.classList.add('no-anim');
      layout(false);
      void track.offsetWidth;
      track.classList.remove('no-anim');
    });

    const player = autoplay(slider, 4000, () => { index += 1; layout(true); });

    if (filter) {
      const buttons = $$('[data-filter]', filter);
      buttons.forEach(btn => btn.addEventListener('click', () => {
        buttons.forEach(b => {
          const on = b === btn;
          b.classList.toggle('is-active', on);
          b.setAttribute('aria-selected', String(on));
        });
        build(btn.dataset.filter);
        player.restart();
      }));
    }

    window.addEventListener('resize', () => layout(false));
    build((filter && $('.is-active[data-filter]', filter)?.dataset.filter) || 'hsa');
  }

  /* ------------------------------------------------------------------------
     Stats count-up when the numbers enter view
     ------------------------------------------------------------------------ */
  function initCounters() {
    const nums = $$('[data-count]');
    if (reduceMotion || !nums.length) return;
    const fmt = new Intl.NumberFormat('vi-VN');
    const easeOutExpo = t => (t === 1 ? 1 : 1 - Math.pow(2, -10 * t));

    const io = new IntersectionObserver(entries => {
      entries.forEach(({ isIntersecting, target }) => {
        if (!isIntersecting) return;
        io.unobserve(target);
        const end = Number(target.dataset.count);
        const suffix = target.dataset.suffix || '';
        const t0 = performance.now();
        const dur = 1600;
        const frame = now => {
          const p = Math.min((now - t0) / dur, 1);
          target.textContent = fmt.format(Math.round(end * easeOutExpo(p))) + suffix;
          if (p < 1) requestAnimationFrame(frame);
        };
        requestAnimationFrame(frame);
      });
    }, { threshold: 0.6 });
    nums.forEach(el => io.observe(el));
  }

  /* ------------------------------------------------------------------------
     Small controls: exam toggles, leaderboard tabs, news ticker
     ------------------------------------------------------------------------ */
  function initToggles() {
    $$('[data-exam-toggle]').forEach(group => {
      const buttons = $$('button', group);
      buttons.forEach(btn => btn.addEventListener('click', () => {
        buttons.forEach(b => {
          const on = b === btn;
          b.classList.toggle('is-active', on);
          b.setAttribute('aria-checked', String(on));
        });
      }));
    });

    $$('[data-tabs]').forEach(tabs => {
      const ind = $('[data-tabs-ind]', tabs);
      const buttons = $$('[role="tab"]', tabs);
      const place = (btn, animate) => {
        ind.style.transition = animate && !reduceMotion
          ? 'transform .55s cubic-bezier(.34,1.56,.64,1), width .55s cubic-bezier(.34,1.56,.64,1)'
          : 'none';
        ind.style.width = `${btn.offsetWidth}px`;
        ind.style.transform = `translateX(${btn.offsetLeft - 4}px)`;
      };
      buttons.forEach(btn => btn.addEventListener('click', () => {
        buttons.forEach(b => {
          const on = b === btn;
          b.classList.toggle('is-active', on);
          b.setAttribute('aria-selected', String(on));
        });
        place(btn, true);
      }));
      const current = () => buttons.find(b => b.classList.contains('is-active')) || buttons[0];
      window.addEventListener('resize', () => place(current(), false));
      place(current(), false);
    });
  }

  function initTicker() {
    const track = $('[data-ticker]');
    if (!track) return;
    [...track.children].forEach(item => {
      const clone = item.cloneNode(true);
      clone.setAttribute('aria-hidden', 'true');
      clone.tabIndex = -1;
      track.appendChild(clone);
    });
    const pxPerSecond = 60;
    track.style.setProperty('--ticker-dur', `${Math.round(track.scrollWidth / 2 / pxPerSecond)}s`);
  }

  /* ------------------------------------------------------------------------
     Lead forms — client-side validation + confirmation (no backend wired yet)
     ------------------------------------------------------------------------ */
  function initForms() {
    $$('[data-lead-form]').forEach(form => {
      const note = $('[data-form-note]', form);
      const original = note ? note.textContent : '';

      form.addEventListener('submit', e => {
        e.preventDefault();
        const name = form.elements.name;
        const phone = form.elements.phone;
        const nameOk = name.value.trim().length > 1;
        const phoneOk = /^[0-9+ ]{9,13}$/.test(phone.value.trim());
        name.classList.toggle('is-invalid', !nameOk);
        phone.classList.toggle('is-invalid', !phoneOk);

        if (!nameOk || !phoneOk) {
          note.textContent = !nameOk ? 'Vui lòng nhập họ và tên.' : 'Số điện thoại chưa hợp lệ.';
          note.className = 'cap lead__note is-error';
          (!nameOk ? name : phone).focus();
          return;
        }

        note.textContent = '✓ Cảm ơn bạn! Empire sẽ liên hệ trong thời gian sớm nhất.';
        note.className = 'cap lead__note is-success';
        form.reset();
        setTimeout(() => {
          note.textContent = original;
          note.className = 'cap lead__note';
        }, 6000);
      });

      $$('input', form).forEach(input => input.addEventListener('input', () => input.classList.remove('is-invalid')));
    });
  }

  /* ------------------------------------------------------------------------
     Tabs (Về Empire · course groups). Arrow keys move between tabs.
     ------------------------------------------------------------------------ */
  function initTabs() {
    $$('[data-ab-tabs]').forEach(list => {
      const tabs = $$('[role="tab"]', list);
      const select = (tab, focus) => {
        tabs.forEach(t => {
          const on = t === tab;
          t.classList.toggle('is-active', on);
          t.setAttribute('aria-selected', String(on));
          t.tabIndex = on ? 0 : -1;
          const panel = document.getElementById(t.getAttribute('aria-controls'));
          if (!panel) return;
          panel.hidden = !on;
          if (on) {
            panel.classList.remove('is-entering');
            void panel.offsetWidth;
            panel.classList.add('is-entering');
          }
        });
        if (focus) tab.focus();
      };
      tabs.forEach((tab, i) => {
        tab.addEventListener('click', () => select(tab));
        tab.addEventListener('keydown', e => {
          const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
          if (!step) return;
          e.preventDefault();
          select(tabs[(i + step + tabs.length) % tabs.length], true);
        });
      });
    });
  }

  /* ------------------------------------------------------------------------
     Hoạt động (list page): topic chips filter the grid, the select flips the order.
     ------------------------------------------------------------------------ */
  function initActivities() {
    const root = $('[data-act-list]');
    if (!root) return;
    const grid = $('[data-act-grid]', root);
    const cards = $$('.act-card', grid);
    const chips = $$('[data-filter]', root);
    const sort = $('[data-sort]', root);
    const count = $('[data-act-count]', root);
    const empty = $('[data-act-empty]', root);
    const featured = 1; // the latest post above the list is always shown

    const play = list => {
      if (reduceMotion) return;
      list.forEach((card, i) => {
        card.classList.remove('is-entering');
        void card.offsetWidth;
        card.style.animationDelay = `${Math.min(i * 0.05, 0.3)}s`;
        card.classList.add('is-entering');
      });
    };
    cards.forEach(card => card.addEventListener('animationend', () => {
      card.classList.remove('is-entering');
      card.style.removeProperty('animation-delay');
    }));

    const filter = cat => {
      chips.forEach(c => {
        const on = c.dataset.filter === cat;
        c.classList.toggle('is-active', on);
        c.setAttribute('aria-pressed', String(on));
      });
      const shown = cards.filter(card => {
        const on = cat === 'all' || card.dataset.cat === cat;
        card.hidden = !on;
        if (on) card.removeAttribute('data-reveal');
        return on;
      });
      if (empty) empty.hidden = shown.length > 0;
      if (count) count.textContent = String(shown.length + featured);
      play(shown);
    };

    chips.forEach(chip => chip.addEventListener('click', () => filter(chip.dataset.filter)));
    if (sort) sort.addEventListener('change', () => {
      const ordered = sort.value === 'old' ? [...cards].reverse() : cards;
      ordered.forEach(card => grid.appendChild(card));
      play(ordered.filter(card => !card.hidden));
    });
  }

  /* ------------------------------------------------------------------------
     Bài viết: share buttons + table of contents that follows the reader.
     ------------------------------------------------------------------------ */
  function initPost() {
    const url = location.href.split('#')[0];

    const copy = async btn => {
      try {
        await navigator.clipboard.writeText(url);
      } catch (e) {
        const t = document.createElement('textarea');
        t.value = url;
        t.setAttribute('readonly', '');
        t.style.cssText = 'position:fixed;opacity:0';
        document.body.appendChild(t);
        t.select();
        document.execCommand('copy');
        t.remove();
      }
      const copyBtns = $$('[data-share="copy"]');
      copyBtns.forEach(b => {
        b.dataset.label = b.dataset.label || b.textContent;
        b.textContent = 'Đã sao chép!';
        b.classList.add('is-done');
      });
      clearTimeout(copy.t);
      copy.t = setTimeout(() => copyBtns.forEach(b => {
        b.textContent = b.dataset.label;
        b.classList.remove('is-done');
      }), 2000);
    };

    $$('[data-share]').forEach(btn => btn.addEventListener('click', async () => {
      const kind = btn.dataset.share;
      if (kind === 'facebook') {
        window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`, '_blank', 'noopener,width=640,height=560');
      } else if (kind === 'zalo' && navigator.share) {
        // Zalo has no plain share URL; the phone's share sheet lists Zalo when it is installed
        try { await navigator.share({ title: document.title, url }); } catch (e) { /* closed */ }
      } else {
        copy(btn);
      }
    }));

    const toc = $('[data-toc]');
    if (!toc) return;
    const items = $$('a[href^="#"]', toc);
    const heads = items.map(a => document.getElementById(a.getAttribute('href').slice(1))).filter(Boolean);
    const setActive = id => items.forEach(a => {
      const on = a.getAttribute('href') === `#${id}`;
      a.classList.toggle('is-active', on);
      if (on) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current');
    });
    // The active section is the last heading that has scrolled above the upper third of the screen
    const update = () => {
      const line = window.innerHeight / 3;
      let current = heads[0];
      heads.forEach(h => { if (h.getBoundingClientRect().top <= line) current = h; });
      if (current) setActive(current.id);
    };
    let ticking = false;
    window.addEventListener('scroll', () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => { update(); ticking = false; });
    }, { passive: true });
    update();
  }


  /* ==== Về Empire v2 section scripts ==== */
  /* ------------------------------------------------------------------------
     Sách (Về Empire): the shortcut cards under the shelf switch tabs; the
     card for the shelf that is already open is hidden. Tab switching itself
     is done by initTabs() — this just clicks the matching tab.
     ------------------------------------------------------------------------ */
  function initBooks() {
    const root = $('#sach');
    if (!root) return;
    const cards = $$('[data-books-go]', root);
    if (!cards.length) return;
    const tabOf = card => document.getElementById(card.dataset.booksGo);
    const sync = () => cards.forEach(card => {
      const tab = tabOf(card);
      card.parentElement.hidden = !!tab && tab.getAttribute('aria-selected') === 'true';
    });
    cards.forEach(card => card.addEventListener('click', () => {
      const tab = tabOf(card);
      if (!tab) return;
      tab.click();
      tab.focus({ preventScroll: true });
      tab.closest('[role="tablist"]').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'nearest' });
    }));
    const mo = new MutationObserver(sync);
    $$('[role="tab"]', root).forEach(tab => mo.observe(tab, { attributes: true, attributeFilter: ['aria-selected'] }));
    sync();
  }

  /* ------------------------------------------------------------------------
     Về Empire · Học viên nói về Empire — arrows step one card (looping at the
     ends), dots = one per reachable start position, both follow native scroll.
     ------------------------------------------------------------------------ */
  function initStudents() {
    const root = $('[data-ab-students]');
    if (!root) return;
    const track = $('[data-track]', root);
    const dots = $('[data-dots]', root);
    const cards = [...track.children];
    if (!cards.length) return;

    const step = () => (cards[1] ? cards[1].offsetLeft - cards[0].offsetLeft : track.clientWidth);
    const positions = () => Math.max(1, cards.length - Math.round((track.clientWidth - 24 + 16) / step()) + 1);
    const current = () => Math.round(track.scrollLeft / step());
    const behavior = reduceMotion ? 'auto' : 'smooth';
    const go = i => track.scrollTo({ left: i * step(), behavior });

    let count = 0;
    function buildDots() {
      const n = positions();
      if (n === count) return;
      count = n;
      dots.replaceChildren(...Array.from({ length: n }, (_, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.setAttribute('aria-label', `Xem nhóm cảm nhận ${i + 1}`);
        b.addEventListener('click', () => go(i));
        return b;
      }));
      dots.hidden = n < 2;
      sync();
    }
    function sync() {
      const i = Math.min(current(), count - 1);
      [...dots.children].forEach((d, k) => {
        d.classList.toggle('is-active', k === i);
        d.setAttribute('aria-current', String(k === i));
      });
    }

    $('[data-prev]', root).addEventListener('click', () => { const i = current(); go(i <= 0 ? count - 1 : i - 1); });
    $('[data-next]', root).addEventListener('click', () => { const i = current(); go(i >= count - 1 ? 0 : i + 1); });
    track.addEventListener('scroll', () => requestAnimationFrame(sync), { passive: true });
    window.addEventListener('resize', buildDots);
    buildDots();
  }

  /* ------------------------------------------------------------------------
     09 · Cộng đồng: thumbnails under each career-guidance preview pick the
     active photo/video and update the "n / 4" counter.
     (Program switching itself is handled by initTabs via [data-ab-tabs].)
     ------------------------------------------------------------------------ */
  function initCommunityGallery() {
    const galleries = $$('#cong-dong [data-ab-gallery]');
    if (!galleries.length) return;
    galleries.forEach(gallery => {
      const thumbs = $$('.ab-guide-thumb', gallery);
      const counter = $('[data-ab-counter]', gallery);
      thumbs.forEach((thumb, i) => {
        thumb.addEventListener('click', () => {
          thumbs.forEach(t => {
            const on = t === thumb;
            t.classList.toggle('is-active', on);
            t.setAttribute('aria-pressed', String(on));
          });
          if (counter) counter.textContent = `${i + 1} / ${thumbs.length}`;
        });
      });
    });
  }
  /* ==== end Về Empire v2 section scripts ==== */

  /* ------------------------------------------------------------------------
     Right column. While it fits the screen it sticks under the top bar; when
     it is taller it scrolls with the page and sticks once its bottom is in view.
     ------------------------------------------------------------------------ */
  function initRightcol() {
    const col = $('[data-rightcol]');
    if (!col) return;
    const update = () => {
      const topbar = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--topbar-h')) || 64;
      const top = Math.min(topbar + 20, window.innerHeight - col.offsetHeight - 20);
      col.style.setProperty('--rc-top', `${top}px`);
    };
    update();
    window.addEventListener('resize', update);
    if ('ResizeObserver' in window) new ResizeObserver(update).observe(col);
  }

  /* ------------------------------------------------------------------------
     Exam countdown. Exam dates come from the tabs' data-date (CMS, VN time).
     The default tab is the nearest upcoming exam; seconds tick in real time.
     ------------------------------------------------------------------------ */
  function initCountdown() {
    const root = $('[data-countdown]');
    if (!root) return;
    const tabs = $$('[role="tab"]', root);
    const label = $('[data-cd-label]', root);
    const icon = $('[data-cd-icon]', root);
    const note = $('[data-cd-note]', root);
    const out = { d: $('[data-cd="d"]', root), h: $('[data-cd="h"]', root), m: $('[data-cd="m"]', root), s: $('[data-cd="s"]', root) };
    const pad = n => String(n).padStart(2, '0');
    const left = tab => Math.max(0, new Date(tab.dataset.date).getTime() - Date.now());
    let active = null;

    const render = () => {
      // Day counts on every tab
      tabs.forEach(t => { $('[data-days]', t).textContent = `${Math.floor(left(t) / 864e5)} ngày`; });
      const ms = left(active);
      const sec = Math.floor(ms / 1000);
      const days = Math.floor(sec / 86400);
      out.d.textContent = days;
      out.h.textContent = pad(Math.floor(sec / 3600) % 24);
      out.m.textContent = pad(Math.floor(sec / 60) % 60);
      out.s.textContent = pad(sec % 60);
      const weeks = Math.floor(days / 7);
      const tip = active.dataset.tip;
      note.textContent = ms === 0 ? 'Kỳ thi đã diễn ra — chúc bạn đạt kết quả cao!'
        : weeks >= 1 ? `Còn ${weeks} tuần — ${tip}`
        : `Còn ${days} ngày — ${tip}`;
    };

    const select = (tab, focus) => {
      active = tab;
      tabs.forEach(t => {
        const on = t === tab;
        t.classList.toggle('is-active', on);
        t.setAttribute('aria-selected', String(on));
        t.tabIndex = on ? 0 : -1;
      });
      root.dataset.exam = tab.dataset.exam;
      label.textContent = tab.dataset.label;
      if (icon && tab.dataset.icon) icon.src = tab.dataset.icon;
      if (focus) tab.focus();
      render();
    };

    tabs.forEach((tab, i) => {
      tab.addEventListener('click', () => select(tab));
      tab.addEventListener('keydown', e => {
        const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
        if (!step) return;
        e.preventDefault();
        select(tabs[(i + step + tabs.length) % tabs.length], true);
      });
    });

    // Nearest exam that hasn't happened yet (falls back to the first tab)
    const upcoming = tabs.filter(t => left(t) > 0).sort((a, b) => left(a) - left(b));
    select(upcoming[0] || tabs[0]);
    setInterval(render, 1000);
  }

  /* ------------------------------------------------------------------------
     Header dropdowns (Hướng nghiệp, Tiện ích): one open at a time; outside
     click, Esc or leaving desktop width closes them.
     ------------------------------------------------------------------------ */
  function initHeaderMenus() {
    const menus = $$('[data-hmenu]');
    if (!menus.length) return;
    const parts = menus.map(m => ({ root: m, btn: $('button', m), panel: $('.hmenu', m) }));
    const close = (except, focusBtn) => parts.forEach(p => {
      if (p === except || p.btn.getAttribute('aria-expanded') !== 'true') return;
      p.btn.setAttribute('aria-expanded', 'false');
      p.panel.hidden = true;
      if (focusBtn) p.btn.focus();
    });
    parts.forEach(p => p.btn.addEventListener('click', () => {
      const open = p.btn.getAttribute('aria-expanded') !== 'true';
      close(p);
      p.btn.setAttribute('aria-expanded', String(open));
      p.panel.hidden = !open;
    }));
    document.addEventListener('click', e => { if (!menus.some(m => m.contains(e.target))) close(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape') close(null, true); });
    window.matchMedia('(max-width: 1023px)').addEventListener('change', () => close());
  }

  initHeader();
  initNav();
  initSidebar();
  initHeaderMenus();
  initSubmenus();
  initMobileNav();
  initPromo();
  initHScroll();
  initAuth();
  initLanes();
  initFeedback();
  initCounters();
  initToggles();
  initTicker();
  initForms();
  initRightcol();
  initCountdown();
  initTabs();
  initActivities();
  initPost();
  /* v2 calls */
  initBooks();
  initStudents();
  initCommunityGallery();
  initReveal();
})();
