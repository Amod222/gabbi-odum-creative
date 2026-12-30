/* ==========================================================================
   Gabbi Odum Creative: Centralized Metrics & Site-Config Hydration + Motion
   - Fetches data/metrics.json and data/site-config.json over HTTP(S)
   - Hydrates [data-metric], [data-metric-bar], [data-config-href], [data-config-text]
   - Subtle zero-CLS 750ms cubic ease-out count-up on .metric-cell__figure
   - Controls expandable Audience Insights Dossier & animated hairline bars
   ========================================================================== */

(function initMetricsAndInsights() {
  'use strict';

  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  function resolvePath(obj, path) {
    if (!obj || !path) return undefined;
    return path.split('.').reduce((acc, part) => {
      if (acc && Object.prototype.hasOwnProperty.call(acc, part)) {
        return acc[part];
      }
      return undefined;
    }, obj);
  }

  function hydrateMetrics(data) {
    if (!data || typeof data !== 'object') return;
    window.__gocMetrics = data;

    document.querySelectorAll('[data-metric]').forEach((el) => {
      const val = resolvePath(data, el.dataset.metric);
      if (val !== undefined && val !== null) {
        const formatted = String(val);
        el.dataset.metricFinal = formatted;
        if (el.dataset.countAnimated !== 'running') {
          el.textContent = formatted;
        }
      }
    });

    document.querySelectorAll('[data-metric-bar]').forEach((bar) => {
      const pct = Number(resolvePath(data, bar.dataset.metricBar));
      if (!Number.isNaN(pct) && pct >= 0 && pct <= 100) {
        bar.dataset.targetWidth = `${pct}%`;
      }
    });
  }

  function hydrateSiteConfig(cfg) {
    if (!cfg || typeof cfg !== 'object') return;
    window.__gocSiteConfig = cfg;

    document.querySelectorAll('[data-config-href]').forEach((el) => {
      const val = resolvePath(cfg, el.dataset.configHref);
      if (typeof val === 'string' && val.trim()) {
        el.setAttribute('href', val.trim());
      }
    });

    document.querySelectorAll('[data-config-text]').forEach((el) => {
      const val = resolvePath(cfg, el.dataset.configText);
      if (val !== undefined && val !== null) {
        el.textContent = String(val);
      }
    });
  }

  if (window.location.protocol === 'http:' || window.location.protocol === 'https:') {
    window.__gocHydrationReady = Promise.all([
      fetch('data/metrics.json', { cache: 'no-cache' })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data) hydrateMetrics(data);
        })
        .catch(() => {}),
      fetch('data/site-config.json', { cache: 'no-cache' })
        .then((res) => (res.ok ? res.json() : null))
        .then((cfg) => {
          if (cfg) hydrateSiteConfig(cfg);
        })
        .catch(() => {})
    ]);
  }

  /* ------------------------------------------------------------------------
     Subtle Zero-CLS One-Time 0.6s Count-Up on Stat Figures (Progressive)
     ------------------------------------------------------------------------ */
  const statFigures = Array.from(document.querySelectorAll('.metric-cell__figure, .metric-card__figure'));

  function animateStatFigure(el) {
    if (!el || el.dataset.countAnimated) return;
    const finalText = (el.dataset.metricFinal || el.textContent || '').trim();
    const match = finalText.match(/^([^0-9]*)(\d+(?:\.\d+)?)(.*)$/);
    if (!match) return;

    const prefix = match[1] || '';
    const numericStr = match[2];
    const suffix = match[3] || '';
    const targetVal = parseFloat(numericStr);
    const decimals = numericStr.includes('.') ? numericStr.split('.')[1].length : 0;

    if (Number.isNaN(targetVal) || targetVal <= 0) return;

    el.dataset.countAnimated = 'running';
    const duration = 600;
    const startTime = performance.now();

    function step(now) {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = targetVal * eased;

      if (progress < 1) {
        el.textContent = `${prefix}${current.toFixed(decimals)}${suffix}`;
        window.requestAnimationFrame(step);
      } else {
        el.dataset.countAnimated = 'done';
        el.textContent = el.dataset.metricFinal || finalText;
      }
    }

    window.requestAnimationFrame(step);
  }

  if (statFigures.length > 0 && !reducedMotionQuery.matches && 'IntersectionObserver' in window) {
    const statObserver = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            animateStatFigure(entry.target);
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.25 }
    );

    statFigures.forEach((fig) => statObserver.observe(fig));
  }

  /* ------------------------------------------------------------------------
     Interactive Option A Stat Cards + Single Shared Detail Panel
     - Hover previews on fine-pointer desktop; click/tap retains selection
     - Keyboard accessible (ArrowLeft/Right, Home/End, Enter/Space, focus)
     ------------------------------------------------------------------------ */
  const metricTablist = document.querySelector('[data-metrics-tablist]');
  const detailPanel = document.getElementById('metrics-detail-panel');

  if (metricTablist && detailPanel) {
    const cards = Array.from(metricTablist.querySelectorAll('[data-metric-card]'));
    const titleEl = detailPanel.querySelector('[data-detail-title]');
    const windowEl = detailPanel.querySelector('[data-detail-window]');
    const bodyEl = detailPanel.querySelector('[data-detail-body]');
    const fineHoverQuery = window.matchMedia('(hover: hover) and (pointer: fine)');

    let selectedIndex = 0;
    let activeDisplayIndex = 0;
    let swapTimer = null;

    function applyPanelContent(card) {
      if (!card) return;
      if (titleEl) titleEl.textContent = card.dataset.detailTitle || '';
      if (windowEl) windowEl.textContent = card.dataset.detailWindow || '';
      if (bodyEl) bodyEl.textContent = card.dataset.detailBody || '';
      detailPanel.setAttribute('aria-labelledby', card.id || '');
    }

    function renderPanel(index, options) {
      const card = cards[index];
      if (!card) return;
      const immediate = Boolean(options && options.immediate) || reducedMotionQuery.matches;

      if (index === activeDisplayIndex && !options?.force) return;
      activeDisplayIndex = index;

      window.clearTimeout(swapTimer);
      if (immediate) {
        detailPanel.classList.remove('is-swapping');
        applyPanelContent(card);
      } else {
        detailPanel.classList.add('is-swapping');
        swapTimer = window.setTimeout(() => {
          applyPanelContent(card);
          detailPanel.classList.remove('is-swapping');
        }, 120);
      }
    }

    function syncCardStates(previewIndex) {
      cards.forEach((card, idx) => {
        const isSelected = idx === selectedIndex;
        const isPreview = previewIndex !== null && previewIndex === idx && !isSelected;
        card.classList.toggle('is-selected', isSelected);
        card.classList.toggle('is-previewing', isPreview);
        card.setAttribute('aria-selected', String(isSelected));
        card.setAttribute('tabindex', isSelected ? '0' : '-1');
        const ind = card.querySelector('.metric-card__indicator');
        if (ind) ind.textContent = isSelected ? '\u2212' : '+';
      });
    }

    function selectCard(index, focusCard) {
      if (index < 0 || index >= cards.length) return;
      selectedIndex = index;
      syncCardStates(null);
      renderPanel(selectedIndex);
      if (focusCard) {
        cards[selectedIndex].focus();
      }
    }

    cards.forEach((card, idx) => {
      card.addEventListener('click', () => {
        selectCard(idx, false);
      });

      card.addEventListener('pointerenter', () => {
        if (!fineHoverQuery.matches) return;
        syncCardStates(idx);
        renderPanel(idx);
      });

      card.addEventListener('focus', () => {
        syncCardStates(idx);
        renderPanel(idx);
      });

      card.addEventListener('keydown', (event) => {
        let targetIdx = null;
        if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
          targetIdx = (idx + 1) % cards.length;
        } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
          targetIdx = (idx - 1 + cards.length) % cards.length;
        } else if (event.key === 'Home') {
          targetIdx = 0;
        } else if (event.key === 'End') {
          targetIdx = cards.length - 1;
        } else if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault();
          selectCard(idx, false);
          return;
        }

        if (targetIdx !== null) {
          event.preventDefault();
          selectCard(targetIdx, true);
        }
      });
    });

    metricTablist.addEventListener('pointerleave', () => {
      if (!fineHoverQuery.matches) return;
      syncCardStates(null);
      renderPanel(selectedIndex);
    });

    // Initialize clean default state without flash
    syncCardStates(null);
    renderPanel(0, { immediate: true, force: true });

    window.GOCMetrics = {
      selectCard: (idx) => selectCard(idx, false),
      getSelectedIndex: () => selectedIndex,
      getActiveDisplayIndex: () => activeDisplayIndex
    };
  }

  /* ------------------------------------------------------------------------
     Expandable Editorial Audience Insights Dossier
     ------------------------------------------------------------------------ */
  const toggles = Array.from(document.querySelectorAll('[data-insights-toggle]'));

  toggles.forEach((toggle) => {
    const targetId = toggle.getAttribute('aria-controls');
    const panel = targetId ? document.getElementById(targetId) : null;
    if (!panel) return;

    const labelEl = toggle.querySelector('[data-insights-toggle-label]');
    const symbolEl = toggle.querySelector('[data-insights-toggle-symbol]');
    const bars = Array.from(panel.querySelectorAll('.insight-bar__fill'));

    function setBarsExpanded(open) {
      bars.forEach((bar) => {
        const targetWidth = bar.dataset.targetWidth || bar.getAttribute('data-target-width') || '0%';
        bar.style.width = open ? targetWidth : '0%';
      });
    }

    if (panel.hidden && !reducedMotionQuery.matches) {
      setBarsExpanded(false);
    }

    toggle.addEventListener('click', () => {
      const isCurrentlyOpen = toggle.getAttribute('aria-expanded') === 'true';
      const nextOpen = !isCurrentlyOpen;

      toggle.setAttribute('aria-expanded', String(nextOpen));
      if (labelEl) {
        labelEl.textContent = nextOpen ? 'Close Audience Insights' : 'Explore Audience Insights';
      }
      if (symbolEl) {
        symbolEl.textContent = nextOpen ? '\u2212' : '+';
      }

      if (nextOpen) {
        panel.hidden = false;
        if (reducedMotionQuery.matches) {
          panel.classList.add('is-open');
          setBarsExpanded(true);
        } else {
          window.requestAnimationFrame(() => {
            panel.classList.add('is-open');
            window.requestAnimationFrame(() => setBarsExpanded(true));
          });
        }
      } else {
        panel.classList.remove('is-open');
        setBarsExpanded(false);
        panel.hidden = true;
      }
    });
  });
})();
