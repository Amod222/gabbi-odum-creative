/* ==========================================================================
   Gabbi Odum Creative: Shared Production-Safe Form Handler
   - Strict authorized production host allowlist (HTTPS gabbiodumcreative.com ONLY)
   - Never transmits from localhost, file:, staging, or unauthorized preview hosts
   - Verifies genuine HTTP 2xx + server response before displaying confirmation
   ========================================================================== */

(function initEditorialForms() {
  'use strict';

  const ENDPOINTS = {
    rateCard:
      'https://script.google.com/macros/s/AKfycbyBX3YS7ocqVrOk_DHtg7j2haibLMr2nNl6z2lwobw2OW7cBLrf5p49HidomMue_wB3Jw/exec',
    newsletter:
      'https://script.google.com/macros/s/AKfycbxJKa1021e7_HJ5T0KbM6liMn3u3ceD2DOe2X4KactmJvXkrzyDfMLJVmNXy9MKdbnR/exec'
  };

  // Only authorized production domain over HTTPS may transmit live form data
  const ALLOWED_PRODUCTION_HOSTS = new Set([
    'gabbiodumcreative.com',
    'www.gabbiodumcreative.com'
  ]);

  const PERSONAL_EMAIL_DOMAINS = new Set([
    'gmail.com',
    'yahoo.com',
    'hotmail.com',
    'outlook.com',
    'icloud.com',
    'aol.com',
    'protonmail.com',
    'live.com',
    'msn.com'
  ]);

  const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function isAuthorizedProductionHost() {
    const host = (window.location.hostname || '').toLowerCase();
    return window.location.protocol === 'https:' && ALLOWED_PRODUCTION_HOSTS.has(host);
  }

  function getStatusElement(form) {
    let statusEl = form.querySelector('[data-form-status], output[role="status"]');
    if (!statusEl) {
      statusEl = document.createElement('output');
      statusEl.setAttribute('role', 'status');
      statusEl.setAttribute('aria-live', 'polite');
      statusEl.className = 'form-status';
      form.appendChild(statusEl);
    }
    return statusEl;
  }

  function setStatus(statusEl, message, type, allowHtml) {
    if (!statusEl) return;
    statusEl.classList.remove('form-status--success', 'form-status--error');
    if (type === 'success') statusEl.classList.add('form-status--success');
    if (type === 'error') statusEl.classList.add('form-status--error');

    if (allowHtml) {
      statusEl.innerHTML = message;
    } else {
      statusEl.textContent = message;
    }
  }

  function setSubmitting(form, isBusy, busyLabel) {
    const submitBtn = form.querySelector('button[type="submit"], input[type="submit"]');
    if (!submitBtn) return;

    if (isBusy) {
      submitBtn.dataset.originalLabel = submitBtn.textContent;
      submitBtn.disabled = true;
      submitBtn.textContent = busyLabel || 'Sending...';
    } else {
      submitBtn.disabled = false;
      if (submitBtn.dataset.originalLabel) {
        submitBtn.textContent = submitBtn.dataset.originalLabel;
      }
    }
  }

  function validateServerConfirmation(rawText, formKind) {
    if (!rawText || !rawText.trim()) {
      throw new Error('Empty server response; delivery unconfirmed');
    }

    let parsed = null;
    try {
      parsed = JSON.parse(rawText);
    } catch (_err) {
      throw new Error('Non-JSON server response; delivery unconfirmed');
    }

    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      throw new Error('Unexpected server response payload; delivery unconfirmed');
    }

    if (
      parsed.ok === false ||
      parsed.success === false ||
      parsed.status === 'error' ||
      parsed.status === 'failed' ||
      Boolean(parsed.error)
    ) {
      throw new Error(parsed.error || 'Server declined submission');
    }

    const explicitlyConfirmed =
      parsed.ok === true ||
      parsed.success === true ||
      parsed.status === 'ok' ||
      parsed.status === 'success' ||
      (formKind === 'rateCard' && typeof parsed.sent === 'boolean') ||
      (formKind === 'newsletter' && parsed.subscribed === true);

    if (!explicitlyConfirmed) {
      throw new Error('Ambiguous server response; explicit confirmation required');
    }

    return parsed;
  }

  const REQUEST_TIMEOUT_MS = 12000;
  const inFlightForms = new WeakSet();

  async function postVerifiedJson(url, payload, formKind, timeoutMs) {
    const effectiveTimeout = typeof timeoutMs === 'number' ? timeoutMs : REQUEST_TIMEOUT_MS;
    const controller = typeof AbortController === 'function' ? new AbortController() : null;
    let timerId = null;

    if (controller) {
      timerId = window.setTimeout(() => controller.abort(), effectiveTimeout);
    }

    let response;
    try {
      response = await fetch(url, {
        method: 'POST',
        mode: 'cors',
        headers: { 'Content-Type': 'text/plain' },
        body: JSON.stringify(payload),
        signal: controller ? controller.signal : undefined
      });
    } catch (err) {
      if (err && err.name === 'AbortError') {
        const timeoutErr = new Error('Request timed out before server confirmation');
        timeoutErr.code = 'TIMEOUT';
        throw timeoutErr;
      }
      throw err;
    } finally {
      if (timerId !== null) window.clearTimeout(timerId);
    }

    // Reject opaque or non-2xx responses; never assume unverified delivery succeeded
    if (response.type === 'opaque' || !response.ok) {
      throw new Error(`Unverified response (${response.status || response.type})`);
    }

    const rawText = await response.text();
    return validateServerConfirmation(rawText, formKind);
  }

  /* ------------------------------------------------------------------------
     Brand Inquiry & Gated Rate Card Form Handler
     ------------------------------------------------------------------------ */
  function bindRateCardForm(form) {
    const statusEl = getStatusElement(form);

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (inFlightForms.has(form)) return;

      const nameField = form.querySelector('[name="name"]');
      const brandField = form.querySelector('[name="brand"]');
      const emailField = form.querySelector('[name="email"]');
      const notesField = form.querySelector('[name="notes"]');

      const name = nameField ? nameField.value.trim() : '';
      const brand = brandField ? brandField.value.trim() : '';
      const email = emailField ? emailField.value.trim() : '';
      const notes = notesField ? notesField.value.trim() : '';

      if (nameField && !name) {
        setStatus(statusEl, 'Please enter your name so we know who to address.', 'error');
        nameField.focus();
        return;
      }

      if (brandField && !brand) {
        setStatus(statusEl, 'Please enter your brand or agency name.', 'error');
        brandField.focus();
        return;
      }

      if (!email || !EMAIL_PATTERN.test(email)) {
        setStatus(statusEl, 'Please enter a valid work email address.', 'error');
        if (emailField) emailField.focus();
        return;
      }

      const domain = email.split('@')[1].toLowerCase();
      if (PERSONAL_EMAIL_DOMAINS.has(domain)) {
        setStatus(
          statusEl,
          'Automated rate card delivery requires a company or agency email address. If you are writing from a personal inbox, please email <a href="mailto:gabbiodumcollabs@gmail.com">gabbiodumcollabs@gmail.com</a> directly.',
          'error',
          true
        );
        if (emailField) emailField.focus();
        return;
      }

      if (!isAuthorizedProductionHost()) {
        if (window.GOCAnalytics && typeof window.GOCAnalytics.track === 'function') {
          window.GOCAnalytics.track('goc_rate_card_request', {
            form_source: form.dataset.source || window.location.pathname || 'homepage',
            submission_mode: 'preview_blocked'
          });
        }
        setStatus(
          statusEl,
          'Preview mode: your details passed validation. Live form transmission is disabled outside https://gabbiodumcreative.com.',
          'success'
        );
        form.reset();
        return;
      }

      const payload = {
        name,
        brand,
        email,
        notes,
        source: form.dataset.source || window.location.pathname || 'homepage'
      };

      inFlightForms.add(form);
      setSubmitting(form, true, 'Sending Request...');
      setStatus(statusEl, '', '');

      try {
        const result = await postVerifiedJson(ENDPOINTS.rateCard, payload, 'rateCard');

        const redirectUrl = form.dataset.redirect;
        if (window.GOCAnalytics && typeof window.GOCAnalytics.track === 'function') {
          window.GOCAnalytics.track('goc_rate_card_request', {
            form_source: payload.source,
            submission_mode: 'live_verified',
            automated_delivery: result && result.sent !== false
          });
        }
        if (redirectUrl) {
          window.location.href = redirectUrl;
          return;
        }

        if (result && result.sent === false) {
          setStatus(
            statusEl,
            'Thank you. Your inquiry has been received for personal review and Gabbi will reply shortly.',
            'success'
          );
        } else {
          setStatus(
            statusEl,
            'Thank you. Delivery is confirmed and the current rate card is on its way to your work inbox.',
            'success'
          );
        }
        form.reset();
      } catch (error) {
        const isTimeout = error && error.code === 'TIMEOUT';
        setStatus(
          statusEl,
          isTimeout
            ? 'The request timed out before confirmation arrived. Please try again or email <a href="mailto:gabbiodumcollabs@gmail.com">gabbiodumcollabs@gmail.com</a> directly.'
            : 'We could not confirm automatic delivery right now. Please email <a href="mailto:gabbiodumcollabs@gmail.com">gabbiodumcollabs@gmail.com</a> directly so nothing is missed.',
          'error',
          true
        );
      } finally {
        inFlightForms.delete(form);
        setSubmitting(form, false);
      }
    });
  }

  /* ------------------------------------------------------------------------
     Community Newsletter ("The Letter") Form Handler
     ------------------------------------------------------------------------ */
  function bindNewsletterForm(form) {
    const statusEl = getStatusElement(form);

    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      if (inFlightForms.has(form)) return;

      const emailField = form.querySelector('[name="email"]');
      const email = emailField ? emailField.value.trim() : '';

      if (!email || !EMAIL_PATTERN.test(email)) {
        setStatus(statusEl, 'Please enter a valid email address to join The Letter.', 'error');
        if (emailField) emailField.focus();
        return;
      }

      if (!isAuthorizedProductionHost()) {
        if (window.GOCAnalytics && typeof window.GOCAnalytics.track === 'function') {
          window.GOCAnalytics.track('goc_newsletter_signup', {
            form_source: form.dataset.source || window.location.pathname || 'homepage',
            submission_mode: 'preview_blocked'
          });
        }
        setStatus(
          statusEl,
          'Preview mode: your details passed validation. Live newsletter transmission is disabled outside https://gabbiodumcreative.com.',
          'success'
        );
        form.reset();
        return;
      }

      const payload = {
        email,
        source: form.dataset.source || window.location.pathname || 'homepage'
      };

      inFlightForms.add(form);
      setSubmitting(form, true, 'Joining...');
      setStatus(statusEl, '', '');

      try {
        await postVerifiedJson(ENDPOINTS.newsletter, payload, 'newsletter');

        if (window.GOCAnalytics && typeof window.GOCAnalytics.track === 'function') {
          window.GOCAnalytics.track('goc_newsletter_signup', {
            form_source: payload.source,
            submission_mode: 'live_verified'
          });
        }

        setStatus(
          statusEl,
          'Welcome to The Letter. Your subscription is confirmed.',
          'success'
        );
        form.reset();
      } catch (error) {
        const isTimeout = error && error.code === 'TIMEOUT';
        setStatus(
          statusEl,
          isTimeout
            ? 'The request timed out before confirmation arrived. Please try again or write to <a href="mailto:gabbiodumcollabs@gmail.com">gabbiodumcollabs@gmail.com</a>.'
            : 'We could not confirm your signup right now. Please try again shortly or write to <a href="mailto:gabbiodumcollabs@gmail.com">gabbiodumcollabs@gmail.com</a>.',
          'error',
          true
        );
      } finally {
        inFlightForms.delete(form);
        setSubmitting(form, false);
      }
    });
  }

  document.querySelectorAll('form[data-form="rate-card"]').forEach(bindRateCardForm);
  document.querySelectorAll('form[data-form="newsletter"]').forEach(bindNewsletterForm);

  window.GOCForms = {
    isAuthorizedProductionHost,
    validateServerConfirmation,
    postVerifiedJson,
    REQUEST_TIMEOUT_MS
  };
})();
