/* ==========================================================================
   Gabbi Odum Creative: Consent-Aware Analytics & Business Intelligence
   - Google Tag Manager (GTM-NXXB325P) + Consent Mode v2
   - Strict Preview / Test Traffic Isolation (window.__gocAnalyticsLog)
   - Zero-PII First-Touch Session UTM & Referrer Attribution
   - Deduplicated Full-Funnel Event Taxonomy + Privacy Preferences Dialog
   ========================================================================== */

(function initGOCAnalytics() {
  'use strict';

  const CONSENT_KEY = 'goc_consent_v1';
  const VISIT_COUNT_KEY = 'goc_visit_count';
  const SESSION_ACTIVE_KEY = 'goc_session_active';
  const SESSION_RETURNING_KEY = 'goc_session_returning';
  const ATTRIBUTION_KEY = 'goc_attribution';
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

  window.dataLayer = window.dataLayer || [];
  window.__gocAnalyticsLog = window.__gocAnalyticsLog || [];
  if (typeof window.gtag !== 'function') {
    window.gtag = function gtag() {
      window.dataLayer.push(arguments);
    };
  }

  function safeStorageGet(storage, key) {
    try {
      return storage.getItem(key);
    } catch (_err) {
      return null;
    }
  }

  function safeStorageSet(storage, key, value) {
    try {
      storage.setItem(key, value);
    } catch (_err) {
      // Ignore storage quota or private-mode restrictions
    }
  }

  function safeStorageRemove(storage, key) {
    try {
      storage.removeItem(key);
    } catch (_err) {
      // Ignore storage restrictions
    }
  }

  /* ------------------------------------------------------------------------
     1. Strict Authorized Production Host Allowlist
        Only HTTPS gabbiodumcreative.com and www.gabbiodumcreative.com may
        count as production traffic. All staging, preview, github.io, and
        localhost hosts are strictly isolated as internal_preview.
     ------------------------------------------------------------------------ */
  const AUTHORIZED_PRODUCTION_HOSTS = new Set([
    'gabbiodumcreative.com',
    'www.gabbiodumcreative.com'
  ]);

  function isAuthorizedProductionHost() {
    const host = (window.location.hostname || '').toLowerCase();
    const params = new URLSearchParams(window.location.search || '');
    return (
      window.location.protocol === 'https:' &&
      AUTHORIZED_PRODUCTION_HOSTS.has(host) &&
      params.get('preview') !== '1' &&
      params.get('test_traffic') !== '1'
    );
  }

  const isProductionHost = isAuthorizedProductionHost();
  const isPreview = !isProductionHost;

  /* ------------------------------------------------------------------------
     2. Consent Mode v2 + GPC / DNT Respect
     ------------------------------------------------------------------------ */
  function hasBrowserPrivacySignal() {
    return (
      navigator.globalPrivacyControl === true ||
      navigator.doNotTrack === '1' ||
      window.doNotTrack === '1'
    );
  }

  function getStoredConsent() {
    const stored = safeStorageGet(window.localStorage, CONSENT_KEY);
    if (stored === 'granted' || stored === 'denied') {
      return stored;
    }
    return null;
  }

  function getEffectiveConsent() {
    const stored = getStoredConsent();
    if (stored) return stored;
    if (hasBrowserPrivacySignal()) return 'denied';
    return 'pending';
  }

  function pushConsentMode(command, analyticsStatus) {
    if (command === 'update') {
      window.gtag('consent', 'update', {
        analytics_storage: analyticsStatus,
        ad_storage: 'denied',
        ad_user_data: 'denied',
        ad_personalization: 'denied'
      });
    } else if (!window.__gocConsentDefaultSet) {
      window.gtag('consent', 'default', {
        analytics_storage: analyticsStatus,
        ad_storage: 'denied',
        ad_user_data: 'denied',
        ad_personalization: 'denied',
        wait_for_update: 500
      });
      window.__gocConsentDefaultSet = true;
    }

    window.dataLayer.push({
      event: command === 'default' ? 'goc_consent_default' : 'goc_consent_update',
      consent_command: command,
      analytics_storage: analyticsStatus,
      ad_storage: 'denied',
      ad_user_data: 'denied',
      ad_personalization: 'denied',
      traffic_type: isPreview ? 'internal_preview' : 'production'
    });
  }

  let consentState = getEffectiveConsent();
  pushConsentMode('default', consentState === 'granted' ? 'granted' : 'denied');

  /* ------------------------------------------------------------------------
     3. Zero-PII First-Touch Session Attribution (UTM & External Referrer)
     ------------------------------------------------------------------------ */
  function getAttribution() {
    const cached = safeStorageGet(window.sessionStorage, ATTRIBUTION_KEY);
    if (cached) {
      try {
        return JSON.parse(cached);
      } catch (_err) {
        // Recompute cleanly
      }
    }

    const params = new URLSearchParams(window.location.search || '');
    let referrerHost = 'direct';
    if (document.referrer) {
      try {
        const refUrl = new URL(document.referrer);
        if (refUrl.hostname && refUrl.hostname !== window.location.hostname) {
          referrerHost = refUrl.hostname.replace(/^www\./, '');
        }
      } catch (_err) {
        referrerHost = 'direct';
      }
    }

    const attribution = {
      utm_source: params.get('utm_source') || '',
      utm_medium: params.get('utm_medium') || '',
      utm_campaign: params.get('utm_campaign') || '',
      utm_content: params.get('utm_content') || '',
      utm_term: params.get('utm_term') || '',
      referrer_host: referrerHost
    };

    safeStorageSet(window.sessionStorage, ATTRIBUTION_KEY, JSON.stringify(attribution));
    return attribution;
  }

  const sessionAttribution = getAttribution();

  /* ------------------------------------------------------------------------
     4. Privacy-Safe Returning Visitor Detection (Session-Scoped, Consent-Gated)
        Page-to-page navigation within one session NEVER counts as a return visit.
     ------------------------------------------------------------------------ */
  let isReturningVisitor = false;
  let sessionCounted = false;

  function syncVisitCount() {
    if (consentState !== 'granted') {
      isReturningVisitor = false;
      return;
    }

    // If this browser session was already initialized on a previous page, preserve its status
    if (safeStorageGet(window.sessionStorage, SESSION_ACTIVE_KEY) === '1') {
      isReturningVisitor = safeStorageGet(window.sessionStorage, SESSION_RETURNING_KEY) === '1';
      sessionCounted = true;
      return;
    }

    if (sessionCounted) return;
    sessionCounted = true;

    const prevSessions = parseInt(safeStorageGet(window.localStorage, VISIT_COUNT_KEY) || '0', 10);
    const safePrev = Number.isNaN(prevSessions) ? 0 : prevSessions;
    isReturningVisitor = safePrev >= 1;

    safeStorageSet(window.localStorage, VISIT_COUNT_KEY, String(safePrev + 1));
    safeStorageSet(window.sessionStorage, SESSION_ACTIVE_KEY, '1');
    safeStorageSet(window.sessionStorage, SESSION_RETURNING_KEY, isReturningVisitor ? '1' : '0');
  }

  syncVisitCount();

  /* ------------------------------------------------------------------------
     5. Core Event Dispatcher (Deduplication + Preview Isolation)
     ------------------------------------------------------------------------ */
  function getPagePath() {
    return window.location.pathname || '/';
  }

  function getPageCategory() {
    const declared = document.body && document.body.dataset.pageCategory;
    if (declared) return declared;

    const path = getPagePath().toLowerCase();
    if (path === '/' || path.endsWith('/index.html')) return 'home';
    if (path.includes('project-')) return 'case_study';
    if (path.includes('media-kit')) return 'media_kit';
    if (path.includes('portfolio')) return 'portfolio';
    if (path.includes('photography')) return 'photography';
    if (path.includes('rate-card')) return 'rate_card';
    if (path.includes('press')) return 'press';
    if (path.includes('newsletter')) return 'newsletter';
    if (path.includes('links')) return 'links';
    return 'site';
  }

  function track(eventName, params) {
    if (!eventName) return;

    const payload = Object.assign(
      {
        event: eventName,
        page_path: getPagePath(),
        page_category: getPageCategory(),
        is_returning_visitor: isReturningVisitor,
        traffic_type: isPreview ? 'internal_preview' : 'production',
        consent_state: consentState,
        timestamp: new Date().toISOString()
      },
      sessionAttribution,
      params || {}
    );

    // Clean empty optional UTM strings for lean telemetry
    Object.keys(payload).forEach((key) => {
      if (key.startsWith('utm_') && payload[key] === '') {
        delete payload[key];
      }
    });

    window.__gocAnalyticsLog.push(payload);

    // Only transmit into live GTM dataLayer on production traffic with granted consent
    if (!isPreview && consentState === 'granted') {
      window.dataLayer.push(payload);
    }
  }

  /* ------------------------------------------------------------------------
     6. Consent Controls UI (Subtle Bottom-Left Bar + Footer Privacy Dialog)
     ------------------------------------------------------------------------ */
  let privacyBar = null;
  let privacyDialog = null;

  function updatePrivacyDialogStatus() {
    if (!privacyDialog) return;
    const statusNode = privacyDialog.querySelector('[data-privacy-current-state]');
    if (!statusNode) return;

    if (consentState === 'granted') {
      statusNode.textContent = 'Analytics cookies and session metrics: Allowed';
    } else if (consentState === 'denied') {
      statusNode.textContent = hasBrowserPrivacySignal() && !getStoredConsent()
        ? 'Essential only (Global Privacy Control / Do Not Track respected)'
        : 'Analytics cookies and session metrics: Essential only';
    } else {
      statusNode.textContent = 'Analytics cookies and session metrics: Waiting for your preference';
    }
  }

  function setConsent(decision) {
    if (decision !== 'granted' && decision !== 'denied') return;
    consentState = decision;
    safeStorageSet(window.localStorage, CONSENT_KEY, decision);

    if (decision === 'denied') {
      safeStorageRemove(window.localStorage, VISIT_COUNT_KEY);
      isReturningVisitor = false;
    } else {
      syncVisitCount();
    }

    pushConsentMode('update', decision);
    updatePrivacyDialogStatus();

    if (privacyBar) {
      privacyBar.classList.remove('is-visible');
      window.setTimeout(() => {
        if (privacyBar && privacyBar.parentNode) {
          privacyBar.parentNode.removeChild(privacyBar);
          privacyBar = null;
        }
      }, 260);
    }
  }

  function ensurePrivacyDialog() {
    if (privacyDialog) return privacyDialog;

    privacyDialog = document.createElement('dialog');
    privacyDialog.id = 'privacy-preferences-dialog';
    privacyDialog.className = 'privacy-dialog';
    privacyDialog.setAttribute('aria-labelledby', 'privacy-dialog-title');
    privacyDialog.innerHTML = `
      <div class="privacy-dialog__head">
        <p class="privacy-dialog__eyebrow">Privacy &amp; Analytics</p>
        <button class="privacy-dialog__close" type="button" data-privacy-close aria-label="Close privacy preferences">
          <span>Close</span>
          <span aria-hidden="true">&times;</span>
        </button>
      </div>
      <div class="privacy-dialog__body">
        <h2 id="privacy-dialog-title" class="privacy-dialog__title">Your privacy preferences.</h2>
        <p class="privacy-dialog__copy">
          Gabbi Odum Creative uses privacy-conscious analytics via Google Tag Manager to understand which campaigns, photography spreads, and links visitors explore. No personal names, email addresses, or advertising profiles are stored in analytics.
        </p>
        <p class="privacy-dialog__status" data-privacy-current-state></p>
        <div class="privacy-dialog__actions">
          <button class="btn-espresso" type="button" data-privacy-accept>Allow Analytics</button>
          <button class="btn-architectural" type="button" data-privacy-decline>Essential Only</button>
        </div>
      </div>
    `;

    document.body.appendChild(privacyDialog);

    const closeBtn = privacyDialog.querySelector('[data-privacy-close]');
    const acceptBtn = privacyDialog.querySelector('[data-privacy-accept]');
    const declineBtn = privacyDialog.querySelector('[data-privacy-decline]');

    if (closeBtn) closeBtn.addEventListener('click', () => privacyDialog.close());
    if (acceptBtn) {
      acceptBtn.addEventListener('click', () => {
        setConsent('granted');
        privacyDialog.close();
      });
    }
    if (declineBtn) {
      declineBtn.addEventListener('click', () => {
        setConsent('denied');
        privacyDialog.close();
      });
    }

    privacyDialog.addEventListener('click', (event) => {
      if (event.target === privacyDialog) {
        privacyDialog.close();
      }
    });

    updatePrivacyDialogStatus();
    return privacyDialog;
  }

  function openPrivacyDialog() {
    const dialog = ensurePrivacyDialog();
    updatePrivacyDialogStatus();
    if (typeof dialog.showModal === 'function') {
      dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
    }
  }

  function mountSubtlePrivacyBar() {
    if (consentState !== 'pending' || hasBrowserPrivacySignal()) return;

    privacyBar = document.createElement('aside');
    privacyBar.className = 'privacy-bar';
    privacyBar.setAttribute('aria-label', 'Analytics privacy notice');
    privacyBar.innerHTML = `
      <p class="privacy-bar__text">
        This studio uses lightweight analytics to measure portfolio visits. Zero personal data is sold or stored.
      </p>
      <div class="privacy-bar__actions">
        <button class="privacy-bar__btn privacy-bar__btn--primary" type="button" data-privacy-bar-accept>Accept Analytics</button>
        <button class="privacy-bar__btn privacy-bar__btn--quiet" type="button" data-privacy-bar-decline>Essential Only</button>
      </div>
    `;

    document.body.appendChild(privacyBar);

    const acceptBtn = privacyBar.querySelector('[data-privacy-bar-accept]');
    const declineBtn = privacyBar.querySelector('[data-privacy-bar-decline]');
    if (acceptBtn) acceptBtn.addEventListener('click', () => setConsent('granted'));
    if (declineBtn) declineBtn.addEventListener('click', () => setConsent('denied'));

    const delay = reducedMotionQuery.matches ? 250 : 1800;
    window.setTimeout(() => {
      if (privacyBar && consentState === 'pending') {
        privacyBar.classList.add('is-visible');
      }
    }, delay);
  }

  /* ------------------------------------------------------------------------
     7. Automatic Deduplicated Event Bindings
     ------------------------------------------------------------------------ */
  function detectSocialPlatform(href) {
    const url = (href || '').toLowerCase();
    if (url.includes('tiktok.com')) return 'tiktok';
    if (url.includes('instagram.com/gabbiodumphoto')) return 'instagram_photography';
    if (url.includes('instagram.com')) return 'instagram';
    if (url.includes('pinterest.com')) return 'pinterest';
    if (url.includes('youtube.com') || url.includes('youtu.be')) return 'youtube';
    if (url.includes('facebook.com')) return 'facebook';
    if (url.includes('shopltk.com')) return 'ltk';
    if (url.includes('mypixieset.com')) return 'pixieset';
    return null;
  }

  function inferPlacement(el) {
    if (!el || !el.closest) return 'page';
    if (el.closest('header')) return 'header';
    if (el.closest('footer')) return 'footer';
    if (el.closest('.mobile-drawer')) return 'mobile_drawer';
    if (el.closest('dialog')) return 'dialog';
    const section = el.closest('section[id]');
    if (section) return section.id;
    return getPageCategory();
  }

  // Page view + specialized page events (once per load)
  track('goc_page_view');

  const pathLower = getPagePath().toLowerCase();
  const projectMatch = pathLower.match(/(project-\d+)\.html/);
  if (projectMatch) {
    track('goc_case_study_view', { campaign_id: projectMatch[1] });
  }
  if (pathLower.includes('media-kit')) {
    track('goc_media_kit_view');
  }

  // Passive Scroll Depth Milestones (25, 50, 75, 90)
  const firedDepths = new Set();
  let scrollRafPending = false;

  function checkScrollDepth() {
    scrollRafPending = false;
    const docHeight = Math.max(
      document.documentElement.scrollHeight - window.innerHeight,
      1
    );
    const pct = Math.round(((window.scrollY || 0) / docHeight) * 100);
    [25, 50, 75, 90].forEach((threshold) => {
      if (pct >= threshold && !firedDepths.has(threshold)) {
        firedDepths.add(threshold);
        track('goc_scroll_depth', { percent_scrolled: threshold });
      }
    });
  }

  window.addEventListener(
    'scroll',
    () => {
      if (scrollRafPending) return;
      scrollRafPending = true;
      window.requestAnimationFrame(checkScrollDepth);
    },
    { passive: true }
  );

  // Delegated Click Tracking (Social, Portfolio, Media Kit, Loupe, Insights, Contact, Privacy)
  document.addEventListener('click', (event) => {
    const privacyTrigger = event.target.closest('[data-privacy-trigger]');
    if (privacyTrigger) {
      event.preventDefault();
      openPrivacyDialog();
      return;
    }

    const printTrigger = event.target.closest('[data-print-media-kit]');
    if (printTrigger) {
      track('goc_media_kit_print', { trigger: 'button' });
    }

    const insightsToggle = event.target.closest('[data-insights-toggle]');
    if (insightsToggle) {
      // Runs alongside metrics.js click; check upcoming expanded state
      window.setTimeout(() => {
        if (insightsToggle.getAttribute('aria-expanded') === 'true') {
          track('goc_audience_insights_expand', { placement: inferPlacement(insightsToggle) });
        }
      }, 0);
    }

    const loupeTrigger = event.target.closest('[data-loupe-item]');
    if (loupeTrigger) {
      track('goc_optical_loupe_open', {
        frame_code: loupeTrigger.dataset.loupeCode || '',
        placement: inferPlacement(loupeTrigger)
      });
    }

    const loupeZoomBtn = event.target.closest('[data-loupe-zoom-toggle]');
    if (loupeZoomBtn) {
      window.setTimeout(() => {
        track('goc_optical_loupe_2x_toggle', {
          zoom_enabled: loupeZoomBtn.getAttribute('aria-pressed') === 'true'
        });
      }, 0);
    }

    const campaignRow = event.target.closest('[data-campaign-row]');
    if (campaignRow) {
      track('goc_portfolio_interaction', {
        interaction_type: 'campaign_select',
        campaign_title: campaignRow.dataset.campaignTitle || ''
      });
    }

    const apertureOpen = event.target.closest('[data-aperture-open], [data-open-campaign]');
    if (apertureOpen) {
      track('goc_portfolio_interaction', {
        interaction_type: 'screening_folio_open',
        placement: inferPlacement(apertureOpen)
      });
    }

    const filterBtn = event.target.closest('[data-portfolio-filter], [data-filter]');
    if (filterBtn) {
      track('goc_portfolio_interaction', {
        interaction_type: 'category_filter',
        filter_value: filterBtn.dataset.portfolioFilter || filterBtn.dataset.filter || ''
      });
    }

    const link = event.target.closest('a[href]');
    if (!link) return;

    const href = link.getAttribute('href') || '';
    const hrefLower = href.toLowerCase();

    if (hrefLower.includes('media-kit.pdf')) {
      track('goc_media_kit_download', {
        file_name: 'media-kit.pdf',
        placement: inferPlacement(link)
      });
    }

    const socialPlatform = detectSocialPlatform(href);
    if (socialPlatform) {
      track('goc_social_click', {
        platform: socialPlatform,
        placement: inferPlacement(link)
      });
      return;
    }

    if (
      hrefLower.startsWith('mailto:') ||
      hrefLower.includes('#inquire') ||
      hrefLower.includes('rate-card')
    ) {
      track('goc_contact_click', {
        contact_method: hrefLower.startsWith('mailto:') ? 'email' : 'rate_card_cta',
        placement: inferPlacement(link)
      });
    }
  });

  // Print event tracking on interactive Media Kit
  if (pathLower.includes('media-kit')) {
    window.addEventListener('afterprint', () => {
      track('goc_media_kit_print', { trigger: 'browser_print' });
    });
  }

  // Form Start Tracking (Deduplicated once per form)
  const startedForms = new WeakSet();
  document.addEventListener('focusin', (event) => {
    const input = event.target.closest('input, textarea, select');
    if (!input) return;
    const form = input.closest('form[data-form]');
    if (!form || startedForms.has(form)) return;
    startedForms.add(form);
    track('goc_inquiry_form_start', {
      form_type: form.dataset.form || 'unknown',
      form_source: form.dataset.source || getPagePath()
    });
  });

  // Video Engagement Tracking (Capture-phase delegation handles dynamic <dialog> videos too)
  const videoMilestones = new Set();

  function getVideoId(video) {
    return video.currentSrc || video.getAttribute('src') || 'inline-video';
  }

  document.addEventListener(
    'play',
    (event) => {
      const video = event.target;
      if (!(video instanceof HTMLVideoElement)) return;
      const key = `${getVideoId(video)}::play`;
      if (videoMilestones.has(key)) return;
      videoMilestones.add(key);
      track('goc_video_engagement', {
        video_action: 'play',
        video_src: getVideoId(video)
      });
    },
    true
  );

  document.addEventListener(
    'timeupdate',
    (event) => {
      const video = event.target;
      if (!(video instanceof HTMLVideoElement) || !video.duration) return;
      if (video.currentTime / video.duration < 0.5) return;
      const key = `${getVideoId(video)}::progress_50`;
      if (videoMilestones.has(key)) return;
      videoMilestones.add(key);
      track('goc_video_engagement', {
        video_action: 'progress_50',
        video_src: getVideoId(video)
      });
    },
    true
  );

  document.addEventListener(
    'ended',
    (event) => {
      const video = event.target;
      if (!(video instanceof HTMLVideoElement)) return;
      const key = `${getVideoId(video)}::complete`;
      if (videoMilestones.has(key)) return;
      videoMilestones.add(key);
      track('goc_video_engagement', {
        video_action: 'complete',
        video_src: getVideoId(video)
      });
    },
    true
  );

  // Mount non-blocking subtle privacy notice bar if needed
  mountSubtlePrivacyBar();

  // Public API for forms.js & subpages
  window.GOCAnalytics = {
    track,
    getConsent: () => consentState,
    setConsent,
    openPrivacyDialog,
    isPreview,
    isAuthorizedProductionHost
  };
})();
