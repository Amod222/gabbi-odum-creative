/* ==========================================================================
   Gabbi Odum Creative: The Light Table & Editorial Motion Engine
   - Part 1: Campaign Screening Desk + Aperture Frame + Screening Folio <dialog>
   - Part 2: Editorial Spread / 35mm Contact Sheet Switch + 2x Optical Loupe
   - Part 3: Clickable Brand Roster Proof Links & Interactive Offerings Spread
   - Part 4: Progressive Below-the-Fold Editorial Reveals ([data-reveal])
   ========================================================================== */

(function initLightTable() {
  'use strict';

  const BLANK_GIF = 'data:image/gif;base64,R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7';
  const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointerQuery = window.matchMedia('(hover: hover) and (pointer: fine)');

  /* ------------------------------------------------------------------------
     Utility: Close <dialog> on backdrop click
     ------------------------------------------------------------------------ */
  function enableBackdropDismiss(dialog, onClose) {
    if (!dialog) return;
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) {
        if (typeof onClose === 'function') {
          onClose();
        } else {
          dialog.close();
        }
      }
    });
  }

  /* ------------------------------------------------------------------------
     Part 1: Campaign Screening Desk & Darkroom Screening Folio (<dialog>)
     ------------------------------------------------------------------------ */
  const ledgerRows = Array.from(document.querySelectorAll('[data-campaign-row]'));
  const apertureSlides = Array.from(document.querySelectorAll('[data-aperture-slide]'));
  const apertureReadout = document.querySelector('[data-aperture-readout]');
  const apertureNote = document.querySelector('[data-aperture-note]');
  const apertureTriggers = Array.from(document.querySelectorAll('[data-aperture-open]'));
  const aperturePrevBtn = document.querySelector('[data-aperture-prev]');
  const apertureNextBtn = document.querySelector('[data-aperture-next]');
  const showreelTriggers = Array.from(document.querySelectorAll('[data-showreel-trigger]'));
  const rosterCampaignTriggers = Array.from(document.querySelectorAll('[data-open-campaign]'));

  const folioDialog = document.getElementById('screening-folio');
  let activeCampaignIndex = 0;
  let lastFolioTrigger = null;

  function getCampaignData(el) {
    if (!el) return null;
    return {
      index: el.dataset.campaignIndex || '01 / 06',
      format: el.dataset.campaignFormat || 'EDITORIAL CAMPAIGN',
      title: el.dataset.campaignTitle || '',
      tag: el.dataset.campaignTag || '',
      metrics: el.dataset.campaignMetrics || '',
      deliverables: el.dataset.campaignDeliverables || '',
      note: el.dataset.campaignNote || '',
      mediaType: el.dataset.mediaType || 'image',
      mediaSrc: el.dataset.mediaSrc || '',
      mediaPoster: el.dataset.mediaPoster || '',
      mediaAlt: el.dataset.mediaAlt || '',
      hasAudio: el.dataset.hasAudio === 'true',
      aspect: el.dataset.aspect || 'portrait',
      liveUrl: el.dataset.liveUrl || '',
      liveLabel: el.dataset.liveLabel || 'View Live Post',
      projectUrl: el.dataset.projectUrl || '',
      projectLabel: el.dataset.projectLabel || 'Open Project Folio'
    };
  }

  function syncApertureVideos(activeIdx) {
    apertureSlides.forEach((slide, idx) => {
      const video = slide.querySelector('video');
      if (!video) return;
      if (idx === activeIdx && !reducedMotionQuery.matches) {
        const playPromise = video.play();
        if (playPromise && typeof playPromise.catch === 'function') {
          playPromise.catch(() => {});
        }
      } else {
        video.pause();
      }
    });
  }

  function setActiveCampaign(index) {
    if (ledgerRows.length === 0) return;
    const total = ledgerRows.length;
    const bounded = ((index % total) + total) % total;
    activeCampaignIndex = bounded;

    ledgerRows.forEach((row, idx) => {
      const isCurrent = idx === bounded;
      row.classList.toggle('is-active', isCurrent);
      row.setAttribute('aria-pressed', String(isCurrent));
    });

    apertureSlides.forEach((slide, idx) => {
      const isCurrent = idx === bounded;
      slide.classList.toggle('is-active', isCurrent);
      slide.setAttribute('aria-hidden', String(!isCurrent));
    });

    const data = getCampaignData(ledgerRows[bounded]);
    if (data) {
      if (apertureReadout) {
        apertureReadout.textContent = `${data.index} \u00B7 ${data.format}`;
      }
      if (apertureNote) {
        apertureNote.textContent = data.note;
      }
    }

    syncApertureVideos(bounded);
  }

  function stopFolioMedia() {
    if (!folioDialog) return;
    const activeVideo = folioDialog.querySelector('video');
    if (activeVideo) {
      activeVideo.pause();
    }
  }

  function closeFolioDialog() {
    if (!folioDialog) return;
    stopFolioMedia();
    if (folioDialog.open) {
      folioDialog.close();
    }
  }

  function openScreeningFolio(data, triggerEl) {
    if (!folioDialog || !data) return;
    lastFolioTrigger = triggerEl || document.activeElement;

    const readoutEl = folioDialog.querySelector('[data-folio-readout]');
    const bodyEl = folioDialog.querySelector('[data-folio-body]');
    const stageEl = folioDialog.querySelector('[data-folio-stage]');
    const tagEl = folioDialog.querySelector('[data-folio-tag]');
    const titleEl = folioDialog.querySelector('[data-folio-title]');
    const noteEl = folioDialog.querySelector('[data-folio-note]');
    const metricsEl = folioDialog.querySelector('[data-folio-metrics]');
    const deliverablesEl = folioDialog.querySelector('[data-folio-deliverables]');
    const liveLinkEl = folioDialog.querySelector('[data-folio-live-link]');
    const projectLinkEl = folioDialog.querySelector('[data-folio-project-link]');

    if (readoutEl) {
      readoutEl.textContent = `${data.index} \u00B7 ${data.format}`;
    }
    if (bodyEl) {
      bodyEl.setAttribute('data-aspect', data.aspect || 'portrait');
    }
    if (tagEl) tagEl.textContent = data.tag;
    if (titleEl) titleEl.textContent = data.title;
    if (noteEl) noteEl.textContent = data.note;
    if (metricsEl) metricsEl.textContent = data.metrics;
    if (deliverablesEl) deliverablesEl.textContent = data.deliverables;

    if (liveLinkEl) {
      if (data.liveUrl) {
        liveLinkEl.href = data.liveUrl;
        liveLinkEl.textContent = `${data.liveLabel} \u2197`;
        liveLinkEl.hidden = false;
      } else {
        liveLinkEl.hidden = true;
      }
    }

    if (projectLinkEl) {
      if (data.projectUrl) {
        projectLinkEl.href = data.projectUrl;
        projectLinkEl.textContent = `${data.projectLabel} \u2192`;
        projectLinkEl.hidden = false;
      } else {
        projectLinkEl.hidden = true;
      }
    }

    if (stageEl) {
      stageEl.innerHTML = '';
      if (data.mediaType === 'video' && data.mediaSrc) {
        const video = document.createElement('video');
        video.className = 'folio-stage__media';
        video.src = data.mediaSrc;
        if (data.mediaPoster) video.poster = data.mediaPoster;
        video.controls = true;
        video.playsInline = true;
        video.loop = true;
        video.muted = true;
        video.preload = 'auto';

        stageEl.appendChild(video);

        // Only mount a Sound toggle when the video actually contains an audio track
        if (data.hasAudio) {
          const soundBtn = document.createElement('button');
          soundBtn.type = 'button';
          soundBtn.className = 'folio-stage__sound';
          soundBtn.setAttribute('aria-pressed', 'false');
          soundBtn.textContent = 'Sound: Off';
          soundBtn.addEventListener('click', () => {
            video.muted = !video.muted;
            const soundOn = !video.muted;
            soundBtn.setAttribute('aria-pressed', String(soundOn));
            soundBtn.textContent = soundOn ? 'Sound: On' : 'Sound: Off';
          });
          stageEl.appendChild(soundBtn);
        }

        if (!reducedMotionQuery.matches) {
          const playPromise = video.play();
          if (playPromise && typeof playPromise.catch === 'function') {
            playPromise.catch(() => {});
          }
        }
      } else if (data.mediaSrc) {
        const img = document.createElement('img');
        img.className = 'folio-stage__media';
        img.src = data.mediaSrc;
        img.alt = data.mediaAlt || data.title;
        stageEl.appendChild(img);
      }
    }

    if (typeof folioDialog.showModal === 'function') {
      folioDialog.showModal();
    } else {
      folioDialog.setAttribute('open', '');
    }
  }

  if (ledgerRows.length > 0) {
    const canHoverDesktop = window.matchMedia('(hover: hover) and (min-width: 1024px)');

    ledgerRows.forEach((row, idx) => {
      row.addEventListener('mouseenter', () => {
        if (canHoverDesktop.matches) {
          if (
            document.activeElement &&
            document.activeElement !== row &&
            document.activeElement.classList.contains('ledger-row')
          ) {
            document.activeElement.blur();
          }
          setActiveCampaign(idx);
        }
      });

      row.addEventListener('focus', () => {
        setActiveCampaign(idx);
      });

      row.addEventListener('click', () => {
        if (canHoverDesktop.matches || activeCampaignIndex === idx) {
          setActiveCampaign(idx);
          openScreeningFolio(getCampaignData(row), row);
        } else {
          setActiveCampaign(idx);
        }
      });
    });

    apertureTriggers.forEach((trigger) => {
      trigger.addEventListener('click', () => {
        const currentRow = ledgerRows[activeCampaignIndex];
        openScreeningFolio(getCampaignData(currentRow), trigger);
      });
    });

    if (aperturePrevBtn) {
      aperturePrevBtn.addEventListener('click', () => {
        setActiveCampaign(activeCampaignIndex - 1);
      });
    }

    if (apertureNextBtn) {
      apertureNextBtn.addEventListener('click', () => {
        setActiveCampaign(activeCampaignIndex + 1);
      });
    }

    rosterCampaignTriggers.forEach((trigger) => {
      trigger.addEventListener('click', () => {
        const idx = parseInt(trigger.dataset.openCampaign || '0', 10);
        if (!Number.isNaN(idx) && ledgerRows[idx]) {
          setActiveCampaign(idx);
          openScreeningFolio(getCampaignData(ledgerRows[idx]), trigger);
        }
      });
    });

    setActiveCampaign(0);
  }

  showreelTriggers.forEach((btn) => {
    btn.addEventListener('click', () => {
      openScreeningFolio(getCampaignData(btn), btn);
    });
  });

  if (folioDialog) {
    const closeBtn = folioDialog.querySelector('[data-folio-close]');
    const inquireBtn = folioDialog.querySelector('[data-folio-inquire]');

    if (closeBtn) {
      closeBtn.addEventListener('click', closeFolioDialog);
    }

    if (inquireBtn) {
      inquireBtn.addEventListener('click', (event) => {
        const target = document.getElementById('inquire');
        if (target) {
          event.preventDefault();
          closeFolioDialog();
          target.scrollIntoView({
            behavior: reducedMotionQuery.matches ? 'auto' : 'smooth'
          });
          const firstField = target.querySelector('input[name="name"]');
          if (firstField) {
            window.setTimeout(() => firstField.focus({ preventScroll: true }), 420);
          }
        }
      });
    }

    enableBackdropDismiss(folioDialog, closeFolioDialog);

    folioDialog.addEventListener('close', () => {
      stopFolioMedia();
      if (lastFolioTrigger && typeof lastFolioTrigger.focus === 'function') {
        lastFolioTrigger.focus();
        lastFolioTrigger = null;
      }
    });
  }

  /* ------------------------------------------------------------------------
     Part 2: Light Table Mode Switch (Editorial Spread vs 35mm Contact Sheet)
     ------------------------------------------------------------------------ */
  const modeButtons = Array.from(document.querySelectorAll('[data-light-table-mode]'));
  const spreadPanel = document.querySelector('[data-light-table-panel="spread"]');
  const contactPanel = document.querySelector('[data-light-table-panel="contact"]');
  const lightTableToolbar = document.querySelector('.light-table-toolbar');

  function setLightTableMode(mode, shouldScroll) {
    modeButtons.forEach((btn) => {
      const isSelected = btn.dataset.lightTableMode === mode;
      btn.setAttribute('aria-pressed', String(isSelected));
    });

    if (spreadPanel) spreadPanel.hidden = mode !== 'spread';
    if (contactPanel) contactPanel.hidden = mode !== 'contact';

    if (shouldScroll && mode === 'contact' && lightTableToolbar) {
      lightTableToolbar.scrollIntoView({
        behavior: reducedMotionQuery.matches ? 'auto' : 'smooth',
        block: 'nearest'
      });
    }
  }

  if (modeButtons.length > 0) {
    modeButtons.forEach((btn) => {
      btn.addEventListener('click', () => {
        setLightTableMode(btn.dataset.lightTableMode, true);
      });
    });
  }

  /* ------------------------------------------------------------------------
     Part 3: Genuine 2x Darkroom Optical Loupe + 35mm Filmstrip (<dialog>)
     ------------------------------------------------------------------------ */
  const loupeTriggers = Array.from(document.querySelectorAll('[data-loupe-item]'));

  function ensureLoupeDialog() {
    let dialog = document.getElementById('optical-loupe');
    if (dialog) return dialog;

    dialog = document.createElement('dialog');
    dialog.id = 'optical-loupe';
    dialog.className = 'darkroom-dialog darkroom-dialog--loupe';
    dialog.setAttribute('data-surface', 'espresso');
    dialog.setAttribute('aria-label', 'Archival photograph optical loupe');
    dialog.innerHTML = `
      <div class="darkroom-dialog__bar">
        <p class="darkroom-dialog__readout" data-loupe-readout>FRAME 01A / 10A</p>
        <div class="darkroom-dialog__bar-actions">
          <button class="darkroom-dialog__tool" type="button" data-loupe-zoom-toggle aria-pressed="false">2&times; Loupe</button>
          <button class="darkroom-dialog__close" type="button" data-loupe-close aria-label="Close optical loupe">
            <span>Close</span>
            <span aria-hidden="true">&times;</span>
          </button>
        </div>
      </div>
      <div class="loupe-body">
        <div class="loupe-stage" data-loupe-stage>
          <img class="loupe-stage__img" src="${BLANK_GIF}" alt="" data-loupe-img>
          <div class="loupe-lens" data-loupe-lens aria-hidden="true"></div>
        </div>
      </div>
      <div class="loupe-dock">
        <div class="loupe-controls">
          <div class="loupe-caption-wrap">
            <p class="loupe-category" data-loupe-category></p>
            <p class="loupe-caption" data-loupe-caption></p>
          </div>
          <div class="loupe-nav">
            <button class="loupe-nav__btn" type="button" data-loupe-prev aria-label="Previous photograph">&larr; Prev</button>
            <button class="loupe-nav__btn" type="button" data-loupe-next aria-label="Next photograph">Next &rarr;</button>
          </div>
        </div>
        <div class="loupe-filmstrip" data-loupe-filmstrip role="list" aria-label="35mm archival filmstrip"></div>
        <div class="loupe-footer-links">
          <a class="link-inverse" href="photography.html">Full Photography Monograph &rarr;</a>
          <a class="link-inverse" href="https://gabbiodumphotography.mypixieset.com/" target="_blank" rel="noopener noreferrer">Pixieset Archive &#8599;</a>
        </div>
      </div>
    `;
    document.body.appendChild(dialog);
    return dialog;
  }

  if (loupeTriggers.length > 0) {
    const loupeDialog = ensureLoupeDialog();
    const loupeReadout = loupeDialog.querySelector('[data-loupe-readout]');
    const loupeStage = loupeDialog.querySelector('[data-loupe-stage]');
    const loupeImg = loupeDialog.querySelector('[data-loupe-img]');
    const loupeLens = loupeDialog.querySelector('[data-loupe-lens]');
    const loupeZoomToggle = loupeDialog.querySelector('[data-loupe-zoom-toggle]');
    const loupeCategory = loupeDialog.querySelector('[data-loupe-category]');
    const loupeCaption = loupeDialog.querySelector('[data-loupe-caption]');
    const loupeFilmstrip = loupeDialog.querySelector('[data-loupe-filmstrip]');
    const loupeClose = loupeDialog.querySelector('[data-loupe-close]');
    const loupePrev = loupeDialog.querySelector('[data-loupe-prev]');
    const loupeNext = loupeDialog.querySelector('[data-loupe-next]');

    // Deduplicate frames across Spread + Contact Sheet by canonical src
    const uniqueFrames = [];
    const srcToIndex = new Map();

    loupeTriggers.forEach((trigger) => {
      const src = trigger.dataset.loupeSrc || '';
      if (!src) return;
      if (!srcToIndex.has(src)) {
        srcToIndex.set(src, uniqueFrames.length);
        uniqueFrames.push({
          code: trigger.dataset.loupeCode || String(uniqueFrames.length + 1).padStart(2, '0') + 'A',
          src,
          alt: trigger.dataset.loupeAlt || '',
          category: trigger.dataset.loupeCategory || 'Commercial & Editorial Photography',
          caption: trigger.dataset.loupeCaption || ''
        });
      }
    });

    uniqueFrames.sort((a, b) => a.code.localeCompare(b.code, undefined, { numeric: true }));
    srcToIndex.clear();
    uniqueFrames.forEach((frame, idx) => srcToIndex.set(frame.src, idx));

    let currentLoupeIdx = 0;
    let lastLoupeTrigger = null;
    let isLoupeZoomArmed = false;
    let thumbButtons = [];

    function resetLoupeZoom() {
      isLoupeZoomArmed = false;
      if (loupeZoomToggle) {
        loupeZoomToggle.setAttribute('aria-pressed', 'false');
      }
      if (loupeStage) {
        loupeStage.classList.remove('is-loupe-armed');
      }
      if (loupeImg) {
        loupeImg.classList.remove('is-zoomed');
      }
      if (loupeLens) {
        loupeLens.classList.remove('is-visible');
      }
    }

    function setLoupeZoomArmed(armed) {
      isLoupeZoomArmed = Boolean(armed);
      if (loupeZoomToggle) {
        loupeZoomToggle.setAttribute('aria-pressed', String(isLoupeZoomArmed));
      }
      if (loupeStage) {
        loupeStage.classList.toggle('is-loupe-armed', isLoupeZoomArmed);
      }

      const useCursorLens = finePointerQuery.matches && !reducedMotionQuery.matches;
      if (!isLoupeZoomArmed) {
        if (loupeImg) loupeImg.classList.remove('is-zoomed');
        if (loupeLens) loupeLens.classList.remove('is-visible');
      } else if (!useCursorLens && loupeImg) {
        loupeImg.classList.add('is-zoomed');
      }
    }

    function buildFilmstrip() {
      if (!loupeFilmstrip) return;
      loupeFilmstrip.innerHTML = '';
      thumbButtons = uniqueFrames.map((frame, idx) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'loupe-thumb';
        btn.setAttribute('role', 'listitem');
        btn.setAttribute('aria-label', `Inspect frame ${frame.code}: ${frame.caption}`);
        btn.innerHTML = `<img class="loupe-thumb__img" src="${frame.src}" alt="" loading="lazy" decoding="async">`;
        btn.addEventListener('click', () => renderLoupeFrame(idx));
        loupeFilmstrip.appendChild(btn);
        return btn;
      });
    }

    buildFilmstrip();

    function renderLoupeFrame(idx) {
      if (uniqueFrames.length === 0) return;
      currentLoupeIdx = (idx + uniqueFrames.length) % uniqueFrames.length;
      const frame = uniqueFrames[currentLoupeIdx];
      const totalCode = uniqueFrames[uniqueFrames.length - 1].code;

      if (loupeReadout) {
        loupeReadout.textContent = `FRAME ${frame.code} / ${totalCode}`;
      }
      if (loupeImg) {
        loupeImg.src = frame.src;
        loupeImg.alt = frame.alt;
      }
      if (loupeLens) {
        loupeLens.style.backgroundImage = `url("${frame.src}")`;
        loupeLens.classList.remove('is-visible');
      }
      if (loupeCategory) {
        loupeCategory.textContent = frame.category;
      }
      if (loupeCaption) {
        loupeCaption.textContent = frame.caption;
      }

      thumbButtons.forEach((btn, tIdx) => {
        const isCurrent = tIdx === currentLoupeIdx;
        btn.classList.toggle('is-active', isCurrent);
        btn.setAttribute('aria-current', isCurrent ? 'true' : 'false');
        if (isCurrent) {
          btn.scrollIntoView({ behavior: 'auto', inline: 'nearest', block: 'nearest' });
        }
      });
    }

    function openLoupe(src, triggerEl) {
      lastLoupeTrigger = triggerEl || document.activeElement;
      resetLoupeZoom();
      const idx = srcToIndex.has(src) ? srcToIndex.get(src) : 0;
      renderLoupeFrame(idx);
      if (typeof loupeDialog.showModal === 'function') {
        loupeDialog.showModal();
      } else {
        loupeDialog.setAttribute('open', '');
      }
    }

    loupeTriggers.forEach((trigger) => {
      trigger.addEventListener('click', () => {
        openLoupe(trigger.dataset.loupeSrc || '', trigger);
      });
    });

    if (loupeZoomToggle) {
      loupeZoomToggle.addEventListener('click', () => {
        setLoupeZoomArmed(!isLoupeZoomArmed);
      });
    }

    if (loupeStage && loupeImg && loupeLens) {
      loupeStage.addEventListener('pointermove', (event) => {
        if (!isLoupeZoomArmed || !finePointerQuery.matches || reducedMotionQuery.matches) {
          loupeLens.classList.remove('is-visible');
          return;
        }
        const imgRect = loupeImg.getBoundingClientRect();
        const stageRect = loupeStage.getBoundingClientRect();
        const relX = event.clientX - imgRect.left;
        const relY = event.clientY - imgRect.top;

        if (relX < 0 || relY < 0 || relX > imgRect.width || relY > imgRect.height) {
          loupeLens.classList.remove('is-visible');
          return;
        }

        const lensSize = 190;
        const half = lensSize / 2;
        const zoomFactor = 2.2;
        const bgW = imgRect.width * zoomFactor;
        const bgH = imgRect.height * zoomFactor;
        const bgX = -(relX * zoomFactor - half);
        const bgY = -(relY * zoomFactor - half);

        loupeLens.style.backgroundSize = `${bgW.toFixed(1)}px ${bgH.toFixed(1)}px`;
        loupeLens.style.backgroundPosition = `${bgX.toFixed(1)}px ${bgY.toFixed(1)}px`;
        loupeLens.style.transform = `translate3d(${(event.clientX - stageRect.left - half).toFixed(1)}px, ${(event.clientY - stageRect.top - half).toFixed(1)}px, 0)`;
        loupeLens.classList.add('is-visible');
      });

      loupeStage.addEventListener('pointerleave', () => {
        loupeLens.classList.remove('is-visible');
      });

      loupeImg.addEventListener('click', () => {
        if (!finePointerQuery.matches || reducedMotionQuery.matches) {
          setLoupeZoomArmed(!isLoupeZoomArmed);
        }
      });
    }

    if (loupeClose) {
      loupeClose.addEventListener('click', () => loupeDialog.close());
    }
    if (loupePrev) {
      loupePrev.addEventListener('click', () => renderLoupeFrame(currentLoupeIdx - 1));
    }
    if (loupeNext) {
      loupeNext.addEventListener('click', () => renderLoupeFrame(currentLoupeIdx + 1));
    }

    loupeDialog.addEventListener('keydown', (event) => {
      if (!loupeDialog.open) return;
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        renderLoupeFrame(currentLoupeIdx - 1);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        renderLoupeFrame(currentLoupeIdx + 1);
      }
    });

    enableBackdropDismiss(loupeDialog, () => loupeDialog.close());

    loupeDialog.addEventListener('close', () => {
      resetLoupeZoom();
      if (lastLoupeTrigger && typeof lastLoupeTrigger.focus === 'function') {
        lastLoupeTrigger.focus();
        lastLoupeTrigger = null;
      }
    });
  }

  /* ------------------------------------------------------------------------
     Part 4: Chapter 06 Interactive Offerings Visual Proof Switcher
     ------------------------------------------------------------------------ */
  const offeringRows = Array.from(document.querySelectorAll('[data-offering-row]'));
  const offeringSlides = Array.from(document.querySelectorAll('[data-offering-slide]'));
  const offeringCodeEl = document.querySelector('.offerings-visual [data-offering-code]');
  const offeringCaptionEl = document.querySelector('.offerings-visual [data-offering-caption]');

  function setActiveOffering(index) {
    if (offeringRows.length === 0) return;
    const bounded = Math.max(0, Math.min(index, offeringRows.length - 1));

    offeringRows.forEach((row, idx) => {
      row.classList.toggle('is-active', idx === bounded);
    });

    offeringSlides.forEach((slide, idx) => {
      const isCurrent = idx === bounded;
      slide.classList.toggle('is-active', isCurrent);
      slide.setAttribute('aria-hidden', String(!isCurrent));
    });

    const activeRow = offeringRows[bounded];
    if (activeRow) {
      if (offeringCodeEl && activeRow.dataset.offeringCode) {
        offeringCodeEl.textContent = activeRow.dataset.offeringCode;
      }
      if (offeringCaptionEl && activeRow.dataset.offeringCaption) {
        offeringCaptionEl.textContent = activeRow.dataset.offeringCaption;
      }
    }
  }

  if (offeringRows.length > 0) {
    const offeringDesktopQuery = window.matchMedia('(min-width: 1024px)');

    offeringRows.forEach((row, idx) => {
      const trigger = row.querySelector('.offering-row__trigger');

      row.addEventListener('mouseenter', () => {
        if (offeringDesktopQuery.matches) setActiveOffering(idx);
      });
      row.addEventListener('focusin', () => {
        if (offeringDesktopQuery.matches) setActiveOffering(idx);
      });

      const handleToggle = () => {
        setActiveOffering(idx);
        if (!offeringDesktopQuery.matches) {
          const nextOpen = !row.classList.contains('is-mobile-open');
          offeringRows.forEach((other) => {
            other.classList.remove('is-mobile-open');
            const ot = other.querySelector('.offering-row__trigger');
            if (ot) ot.setAttribute('aria-expanded', 'false');
          });
          row.classList.toggle('is-mobile-open', nextOpen);
          if (trigger) trigger.setAttribute('aria-expanded', String(nextOpen));
        }
      };

      if (trigger) {
        trigger.addEventListener('click', handleToggle);
      } else {
        row.addEventListener('click', handleToggle);
      }
    });
    setActiveOffering(0);
  }

  /* ------------------------------------------------------------------------
     Part 5: Snappy Progressive Below-the-Fold Editorial Reveals ([data-reveal])
     ------------------------------------------------------------------------ */
  const revealNodes = Array.from(document.querySelectorAll('[data-reveal]'));

  if (revealNodes.length > 0 && !reducedMotionQuery.matches && 'IntersectionObserver' in window) {
    document.documentElement.classList.add('has-reveal-js');

    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed');
            obs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.02, rootMargin: '0px 0px -10px 0px' }
    );

    revealNodes.forEach((node) => {
      const rect = node.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.98) {
        node.classList.add('is-revealed');
      } else {
        observer.observe(node);
      }
    });
  }
})();
