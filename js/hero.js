/* ==========================================================================
   Gabbi Odum Creative: Hero Parallax, Scroll Header & Accessible Mobile Nav
   ========================================================================== */

(function initHeroAndChrome() {
  'use strict';

  const header = document.querySelector('[data-site-header]');
  const hero = document.querySelector('[data-hero]');
  const navToggle = document.querySelector('[data-nav-toggle]');
  const drawer = document.querySelector('[data-mobile-drawer]');

  const desktopQuery = window.matchMedia('(min-width: 768px)');
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  /* ------------------------------------------------------------------------
     1. Accessible Mobile Navigation Drawer
     ------------------------------------------------------------------------ */
  let isDrawerOpen = false;
  let lastFocusedElement = null;

  function getFocusableElements(container) {
    return Array.from(
      container.querySelectorAll(
        'a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
    );
  }

  function setDrawerState(open, { restoreFocus = true } = {}) {
    if (!drawer || !navToggle) return;
    isDrawerOpen = Boolean(open);

    if (isDrawerOpen) {
      lastFocusedElement = document.activeElement;
    }

    drawer.classList.toggle('is-open', isDrawerOpen);
    drawer.setAttribute('aria-hidden', String(!isDrawerOpen));
    navToggle.setAttribute('aria-expanded', String(isDrawerOpen));
    navToggle.setAttribute(
      'aria-label',
      isDrawerOpen ? 'Close navigation menu' : 'Open navigation menu'
    );
    document.documentElement.classList.toggle('is-drawer-open', isDrawerOpen);

    if (isDrawerOpen) {
      const focusables = getFocusableElements(drawer);
      if (focusables.length > 0) {
        window.requestAnimationFrame(() => focusables[0].focus());
      }
    } else if (restoreFocus && lastFocusedElement && typeof lastFocusedElement.focus === 'function') {
      lastFocusedElement.focus();
      lastFocusedElement = null;
    }
  }

  if (navToggle && drawer) {
    navToggle.addEventListener('click', () => {
      setDrawerState(!isDrawerOpen);
    });

    drawer.addEventListener('click', (event) => {
      const link = event.target.closest('a[href]');
      if (link) {
        setDrawerState(false, { restoreFocus: false });
      }
    });

    document.addEventListener('keydown', (event) => {
      if (!isDrawerOpen) return;

      if (event.key === 'Escape') {
        event.preventDefault();
        setDrawerState(false);
        return;
      }

      if (event.key === 'Tab') {
        const focusables = [navToggle, ...getFocusableElements(drawer)];
        const first = focusables[0];
        const last = focusables[focusables.length - 1];

        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    });

    desktopQuery.addEventListener('change', (event) => {
      if (event.matches && isDrawerOpen) {
        setDrawerState(false, { restoreFocus: false });
      }
    });
  }

  /* ------------------------------------------------------------------------
     2. Unified Passive Scroll Handler (Header State + Desktop Hero Parallax)
     ------------------------------------------------------------------------ */
  let rafScheduled = false;

  function resetHeroParallax() {
    if (!hero) return;
    hero.style.setProperty('--hero-plate-y', '0px');
    hero.style.setProperty('--hero-masthead-y', '0px');
    hero.style.setProperty('--hero-anchor-y', '0px');
    hero.style.setProperty('--hero-masthead-opacity', '1');
  }

  function updateOnScroll() {
    rafScheduled = false;

    const scrollY = window.scrollY || window.pageYOffset || 0;
    const heroHeight = hero ? hero.offsetHeight : 0;

    // Header scrolled state & reading progress hairline
    if (header) {
      const threshold = hero
        ? desktopQuery.matches
          ? Math.max(120, heroHeight * 0.78)
          : 40
        : 48;
      header.classList.toggle('is-scrolled', scrollY > threshold);

      if (!reducedMotionQuery.matches) {
        const scrollable = Math.max(
          document.documentElement.scrollHeight - window.innerHeight,
          1
        );
        const readProgress = Math.min(Math.max(scrollY / scrollable, 0), 1);
        header.style.setProperty('--scroll-progress', readProgress.toFixed(4));
      }
    }

    // Desktop-only GPU-composited depth parallax (BG & FG 100% locked together)
    if (!hero) return;

    if (!desktopQuery.matches || reducedMotionQuery.matches) {
      resetHeroParallax();
      return;
    }

    const parallaxSpan = Math.max(heroHeight * 0.85, 520);
    const progress = Math.min(Math.max(scrollY / parallaxSpan, 0), 1);

    const mastheadOffset = (progress * 54).toFixed(2);
    const anchorOffset = (progress * 18).toFixed(2);
    const mastheadOpacity = (1 - progress * 0.68).toFixed(3);
    const plateOffset = (progress * -18).toFixed(2);

    hero.style.setProperty('--hero-masthead-y', `${mastheadOffset}px`);
    hero.style.setProperty('--hero-anchor-y', `${anchorOffset}px`);
    hero.style.setProperty('--hero-masthead-opacity', mastheadOpacity);
    hero.style.setProperty('--hero-plate-y', `${plateOffset}px`);
  }

  function scheduleScrollUpdate() {
    if (rafScheduled) return;
    rafScheduled = true;
    window.requestAnimationFrame(updateOnScroll);
  }

  window.addEventListener('scroll', scheduleScrollUpdate, { passive: true });
  window.addEventListener('resize', scheduleScrollUpdate, { passive: true });
  desktopQuery.addEventListener('change', scheduleScrollUpdate);
  reducedMotionQuery.addEventListener('change', scheduleScrollUpdate);

  // Initial state sync
  updateOnScroll();

  /* ------------------------------------------------------------------------
     3. Wide Desktop Sticky Right-Edge Chapter Rail (>= 1360px)
     ------------------------------------------------------------------------ */
  const rail = document.querySelector('[data-chapter-rail]');
  if (rail) {
    const railLinks = Array.from(rail.querySelectorAll('.chapter-rail__link'));
    const targets = railLinks
      .map((link) => {
        const href = link.getAttribute('href') || '';
        const id = href.startsWith('#') ? href.slice(1) : '';
        const el = id ? document.getElementById(id) : null;
        return el ? { link, el } : null;
      })
      .filter(Boolean);

    function syncRail() {
      if (targets.length === 0) return;
      const midY = window.innerHeight * 0.42;
      let current = targets[0];
      for (let i = 0; i < targets.length; i += 1) {
        const rect = targets[i].el.getBoundingClientRect();
        if (rect.top <= midY) {
          current = targets[i];
        }
      }
      railLinks.forEach((l) => {
        const isCurrent = l === current.link;
        l.classList.toggle('is-active', isCurrent);
        if (isCurrent) {
          l.setAttribute('aria-current', 'location');
        } else {
          l.removeAttribute('aria-current');
        }
      });
      const onDark = current.el.getAttribute('data-surface') === 'espresso';
      rail.classList.toggle('is-on-dark', onDark);
    }

    let railRaf = false;
    window.addEventListener(
      'scroll',
      () => {
        if (railRaf) return;
        railRaf = true;
        window.requestAnimationFrame(() => {
          railRaf = false;
          syncRail();
        });
      },
      { passive: true }
    );
    window.addEventListener('resize', syncRail, { passive: true });
    syncRail();
  }
})();
