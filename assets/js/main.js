/* Tadpolelabs — Main interaction JS
   Handles: mobile drawer, cart drawer, announcement bar dismiss,
   scroll-reveal, sticky header, newsletter validation, toast system,
   filter bottom sheet, PDP gallery, sticky PDP CTA, cart count.

   No framework dependency. Vanilla ES2020.
*/

(function () {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ────────────────────────────────────────────────────
  // Utility: focus trap
  // ────────────────────────────────────────────────────

  function trapFocus(container, onEscape) {
    const focusables = container.querySelectorAll(
      'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    );
    if (focusables.length === 0) return () => {};
    const first = focusables[0];
    const last = focusables[focusables.length - 1];

    function onKey(e) {
      if (e.key === 'Escape' && onEscape) {
        e.preventDefault();
        onEscape();
        return;
      }
      if (e.key !== 'Tab') return;
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }
    container.addEventListener('keydown', onKey);
    return () => container.removeEventListener('keydown', onKey);
  }

  function lockScroll() {
    document.body.style.overflow = 'hidden';
    document.body.style.paddingRight = `${window.innerWidth - document.documentElement.clientWidth}px`;
  }
  function unlockScroll() {
    document.body.style.overflow = '';
    document.body.style.paddingRight = '';
  }

  // ────────────────────────────────────────────────────
  // Announcement bar dismiss
  // ────────────────────────────────────────────────────

  (function () {
    const bar = document.querySelector('[data-announce]');
    if (!bar) return;
    const dismissed = localStorage.getItem('tl-announce-dismissed');
    if (dismissed && (Date.now() - parseInt(dismissed, 10)) < 30 * 24 * 60 * 60 * 1000) {
      bar.hidden = true;
      return;
    }
    const btn = bar.querySelector('[data-announce-dismiss]');
    if (btn) {
      btn.addEventListener('click', () => {
        bar.hidden = true;
        localStorage.setItem('tl-announce-dismissed', Date.now().toString());
      });
    }
  })();

  // ────────────────────────────────────────────────────
  // Sticky header shrink
  // ────────────────────────────────────────────────────

  (function () {
    const header = document.querySelector('[data-header]');
    if (!header) return;
    let ticking = false;
    function onScroll() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        const shrunk = window.scrollY > 120;
        header.classList.toggle('is-shrunk', shrunk);
        ticking = false;
      });
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
  })();

  // ────────────────────────────────────────────────────
  // Backdrop (shared)
  // ────────────────────────────────────────────────────

  let backdrop;
  function ensureBackdrop() {
    if (!backdrop) {
      backdrop = document.createElement('div');
      backdrop.className = 'tl-backdrop';
      backdrop.setAttribute('data-backdrop', '');
      document.body.appendChild(backdrop);
    }
    return backdrop;
  }

  // ────────────────────────────────────────────────────
  // Mobile drawer nav
  // ────────────────────────────────────────────────────

  (function () {
    const drawer = document.querySelector('[data-drawer="nav"]');
    const trigger = document.querySelector('[data-drawer-open="nav"]');
    const closeBtn = drawer && drawer.querySelector('[data-drawer-close]');
    if (!drawer || !trigger) return;
    let untrap = null;
    let lastFocus = null;
    const bd = ensureBackdrop();

    function open() {
      lastFocus = document.activeElement;
      drawer.classList.add('is-open');
      bd.classList.add('is-open');
      trigger.setAttribute('aria-expanded', 'true');
      drawer.setAttribute('aria-hidden', 'false');
      lockScroll();
      setTimeout(() => {
        const first = drawer.querySelector('a, button');
        if (first) first.focus();
      }, 50);
      untrap = trapFocus(drawer, close);
      bd.addEventListener('click', close, { once: true });
    }
    function close() {
      drawer.classList.remove('is-open');
      bd.classList.remove('is-open');
      trigger.setAttribute('aria-expanded', 'false');
      drawer.setAttribute('aria-hidden', 'true');
      unlockScroll();
      if (untrap) { untrap(); untrap = null; }
      if (lastFocus) lastFocus.focus();
    }
    trigger.addEventListener('click', open);
    if (closeBtn) closeBtn.addEventListener('click', close);
  })();

  // ────────────────────────────────────────────────────
  // Cart drawer
  // ────────────────────────────────────────────────────

  (function () {
    const drawer = document.querySelector('[data-drawer="cart"]');
    const triggers = document.querySelectorAll('[data-drawer-open="cart"]');
    if (!drawer || !triggers.length) return;
    const closeBtn = drawer.querySelector('[data-drawer-close]');
    let untrap = null;
    let lastFocus = null;
    const bd = ensureBackdrop();

    function open() {
      lastFocus = document.activeElement;
      drawer.classList.add('is-open');
      bd.classList.add('is-open');
      drawer.setAttribute('aria-hidden', 'false');
      lockScroll();
      setTimeout(() => {
        const first = drawer.querySelector('button, a');
        if (first) first.focus();
      }, 50);
      untrap = trapFocus(drawer, close);
      bd.addEventListener('click', close, { once: true });
    }
    function close() {
      drawer.classList.remove('is-open');
      bd.classList.remove('is-open');
      drawer.setAttribute('aria-hidden', 'true');
      unlockScroll();
      if (untrap) { untrap(); untrap = null; }
      if (lastFocus) lastFocus.focus();
    }
    triggers.forEach(t => t.addEventListener('click', (e) => { e.preventDefault(); open(); }));
    if (closeBtn) closeBtn.addEventListener('click', close);
    window.tlCloseCart = close;
  })();

  // ────────────────────────────────────────────────────
  // Filter bottom sheet (mobile shop)
  // ────────────────────────────────────────────────────

  (function () {
    const sheet = document.querySelector('[data-sheet="filters"]');
    const triggers = document.querySelectorAll('[data-sheet-open="filters"]');
    if (!sheet || !triggers.length) return;
    const closeBtns = sheet.querySelectorAll('[data-sheet-close]');
    let untrap = null;
    let lastFocus = null;
    const bd = ensureBackdrop();

    function open() {
      lastFocus = document.activeElement;
      sheet.classList.add('is-open');
      bd.classList.add('is-open');
      sheet.setAttribute('aria-hidden', 'false');
      lockScroll();
      untrap = trapFocus(sheet, close);
      bd.addEventListener('click', close, { once: true });
    }
    function close() {
      sheet.classList.remove('is-open');
      bd.classList.remove('is-open');
      sheet.setAttribute('aria-hidden', 'true');
      unlockScroll();
      if (untrap) { untrap(); untrap = null; }
      if (lastFocus) lastFocus.focus();
    }
    triggers.forEach(t => t.addEventListener('click', (e) => { e.preventDefault(); open(); }));
    closeBtns.forEach(b => b.addEventListener('click', close));
  })();

  // ────────────────────────────────────────────────────
  // Scroll-in reveal
  // ────────────────────────────────────────────────────

  (function () {
    if (prefersReducedMotion) return;
    const items = document.querySelectorAll('.tl-reveal');
    if (!items.length) return;
    if (!('IntersectionObserver' in window)) {
      items.forEach(el => el.classList.add('is-visible'));
      return;
    }
    const obs = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          e.target.classList.add('is-visible');
          obs.unobserve(e.target);
        }
      });
    }, { rootMargin: '0px 0px -10% 0px' });
    items.forEach(el => obs.observe(el));
  })();

  // ────────────────────────────────────────────────────
  // Toast system
  // ────────────────────────────────────────────────────

  function toast(message, type = 'success', timeout = 5000) {
    let container = document.querySelector('[data-toast-container]');
    if (!container) {
      container = document.createElement('div');
      container.className = 'tl-toast-container';
      container.setAttribute('data-toast-container', '');
      container.setAttribute('aria-live', 'polite');
      container.setAttribute('aria-atomic', 'true');
      document.body.appendChild(container);
    }
    const t = document.createElement('div');
    t.className = `tl-toast tl-toast--${type}`;
    t.setAttribute('role', type === 'error' ? 'alert' : 'status');
    t.innerHTML = `<span>${message}</span><button class="tl-toast__close" aria-label="Dismiss">✕</button>`;
    container.appendChild(t);
    const dismiss = () => t.remove();
    t.querySelector('.tl-toast__close').addEventListener('click', dismiss);
    let timer = setTimeout(dismiss, timeout);
    t.addEventListener('mouseenter', () => clearTimeout(timer));
    t.addEventListener('mouseleave', () => { timer = setTimeout(dismiss, 2500); });
  }
  window.tlToast = toast;

  // ────────────────────────────────────────────────────
  // Newsletter form (inline validation + fake subscribe)
  // ────────────────────────────────────────────────────

  (function () {
    const forms = document.querySelectorAll('[data-newsletter]');
    forms.forEach(form => {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const input = form.querySelector('input[type="email"]');
        const value = (input.value || '').trim();
        if (!value || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value)) {
          input.setAttribute('aria-invalid', 'true');
          toast("That doesn't look like a full email address.", 'error');
          input.focus();
          return;
        }
        input.removeAttribute('aria-invalid');
        // Fake subscribe
        const btn = form.querySelector('button[type="submit"]');
        if (btn) btn.disabled = true;
        setTimeout(() => {
          form.innerHTML = '<p style="color: var(--tl-success); font-weight: 500; margin: 0;">✓ You\'re in. Check your inbox.</p>';
        }, 400);
      });
    });
  })();

  // ────────────────────────────────────────────────────
  // Add-to-cart buttons (simulated)
  // ────────────────────────────────────────────────────

  (function () {
    const buttons = document.querySelectorAll('[data-add-to-cart]');
    buttons.forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        const count = document.querySelector('[data-cart-count]');
        if (count) {
          const next = parseInt(count.textContent || '0', 10) + 1;
          count.textContent = next;
          count.hidden = false;
          count.classList.remove('is-bumped');
          void count.offsetWidth;
          count.classList.add('is-bumped');
        }
        toast('Added to your cart.', 'success');
        if (navigator.vibrate && !prefersReducedMotion) navigator.vibrate(10);
      });
    });
  })();

  // ────────────────────────────────────────────────────
  // PDP gallery
  // ────────────────────────────────────────────────────

  (function () {
    const main = document.querySelector('[data-gallery-main]');
    const thumbs = document.querySelectorAll('[data-gallery-thumb]');
    if (!main || !thumbs.length) return;
    thumbs.forEach(thumb => {
      thumb.addEventListener('click', () => {
        const label = thumb.getAttribute('data-image-label') || '';
        const tone = thumb.getAttribute('data-tone') || '';
        thumbs.forEach(t => t.classList.remove('is-active'));
        thumb.classList.add('is-active');
        // crossfade the placeholder
        main.style.opacity = '0';
        setTimeout(() => {
          const ph = main.querySelector('.tl-img-ph');
          if (ph) {
            ph.setAttribute('data-label', label);
            ph.className = `tl-img-ph tl-img-ph--4x5 ${tone}`;
          }
          main.style.opacity = '1';
        }, 150);
      });
    });
  })();

  // ────────────────────────────────────────────────────
  // PDP sticky CTA (mobile)
  // ────────────────────────────────────────────────────

  (function () {
    const inlineCta = document.querySelector('[data-pdp-inline-cta]');
    const stickyCta = document.querySelector('[data-pdp-sticky-cta]');
    if (!inlineCta || !stickyCta) return;
    if (!('IntersectionObserver' in window)) return;
    const obs = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        stickyCta.classList.toggle('is-visible', !e.isIntersecting && e.boundingClientRect.top < 0);
      });
    }, { threshold: 0 });
    obs.observe(inlineCta);
  })();

  // ────────────────────────────────────────────────────
  // Filter chip remove (active filters row)
  // ────────────────────────────────────────────────────

  (function () {
    document.querySelectorAll('.tl-chip__remove').forEach(btn => {
      btn.addEventListener('click', () => {
        const chip = btn.closest('.tl-chip');
        if (chip) chip.remove();
      });
    });
  })();

  // ────────────────────────────────────────────────────
  // Sort select on shop page (cosmetic)
  // ────────────────────────────────────────────────────

  (function () {
    const sort = document.querySelector('[data-shop-sort]');
    if (!sort) return;
    sort.addEventListener('change', () => {
      toast(`Sorted by ${sort.options[sort.selectedIndex].text.toLowerCase()}.`, 'info', 2500);
    });
  })();

  // ────────────────────────────────────────────────────
  // Mark current-page nav link
  // ────────────────────────────────────────────────────

  (function () {
    const path = window.location.pathname.replace(/\/index\.html$/, '/').toLowerCase();
    document.querySelectorAll('.tl-nav__primary a, .tl-drawer__nav a').forEach(a => {
      const href = a.getAttribute('href') || '';
      const hrefPath = href.replace(/\/index\.html$/, '/').toLowerCase();
      if (href && (hrefPath === path || (hrefPath !== '/' && path.startsWith(hrefPath)))) {
        a.setAttribute('aria-current', 'page');
      }
    });
  })();

  // ────────────────────────────────────────────────────
  // Pill filter (homepage collection switcher)
  // ────────────────────────────────────────────────────
  (function () {
    const groups = document.querySelectorAll('[data-pill-filter]');
    if (!groups.length) return;

    groups.forEach(group => {
      const targetSelector = group.getAttribute('data-pill-filter');
      const target = targetSelector ? document.querySelector(targetSelector) : null;
      if (!target) return;

      const pills = Array.from(group.querySelectorAll('[data-filter]'));
      const cards = Array.from(target.querySelectorAll('[data-collections]'));
      const empty = document.querySelector('[data-pill-filter-empty]');

      function apply(filter) {
        let visible = 0;
        cards.forEach(card => {
          const cols = (card.getAttribute('data-collections') || '').split(/\s+/).filter(Boolean);
          const match = filter === 'all' || cols.includes(filter);
          card.hidden = !match;
          if (match) visible++;
        });
        if (empty) empty.hidden = visible > 0;
      }

      pills.forEach(pill => {
        pill.addEventListener('click', () => {
          const filter = pill.getAttribute('data-filter') || 'all';
          pills.forEach(p => {
            const active = p === pill;
            p.classList.toggle('is-active', active);
            p.setAttribute('aria-pressed', active ? 'true' : 'false');
          });
          apply(filter);
          if (target.scrollIntoView && window.innerWidth < 768) {
            const top = target.getBoundingClientRect().top + window.scrollY - 80;
            window.scrollTo({ top, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
          }
        });
      });
    });
  })();

})();
