(() => {
  'use strict';

  const slides = Array.from(document.querySelectorAll('.slide'));
  const totalSlides = slides.length;

  const btnPrev = document.getElementById('btn-prev');
  const btnNext = document.getElementById('btn-next');
  const btnIndex = document.getElementById('btn-index');
  const topbarCounter = document.getElementById('topbar-counter');
  const bottomCounter = document.getElementById('bottom-counter');
  const progressFill = document.getElementById('progress-fill');
  const indexDialog = document.getElementById('index-dialog');
  const indexGrid = document.getElementById('index-grid');
  const btnCloseDialog = document.getElementById('btn-close-dialog');
  const liveAnnouncer = document.getElementById('live-announcer');
  const deckViewport = document.getElementById('slide-stage');

  let currentIndex = 0;
  let supportsDisplayTransition;

  function canTransitionDisplay() {
    if (supportsDisplayTransition !== undefined) return supportsDisplayTransition;
    if (!window.CSS?.supports?.('transition-behavior', 'allow-discrete') || !document.body) {
      return false;
    }
    const probe = document.createElement('div');
    probe.style.cssText = 'transition: display 1s allow-discrete !important; display: block;';
    document.body.appendChild(probe);
    getComputedStyle(probe).display;
    probe.style.display = 'none';
    supportsDisplayTransition = getComputedStyle(probe).display === 'block';
    probe.remove();
    return supportsDisplayTransition;
  }

  function supportsTopLayerExit() {
    return window.CSS?.supports?.('overlay', 'auto') && canTransitionDisplay();
  }

  async function closeDialogAnimated(dialog) {
    if (!dialog.open) return;
    if (!supportsTopLayerExit()) {
      dialog.setAttribute('data-closing', '');
      const animations = dialog.getAnimations({ subtree: true });
      if (animations.length > 0) {
        await Promise.race([
          Promise.allSettled(animations.map((a) => a.finished)),
          new Promise((r) => setTimeout(r, 400)),
        ]);
      }
      if (!dialog.hasAttribute('data-closing')) return;
      dialog.removeAttribute('data-closing');
    }
    dialog.close();
  }

  function buildIndexItems() {
    const fragment = document.createDocumentFragment();
    slides.forEach((slide, idx) => {
      const slideNum = idx + 1;
      const title = slide.dataset.title || `Lámina ${slideNum}`;

      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'index-item';
      card.dataset.target = String(idx);

      const num = document.createElement('span');
      num.className = 'index-num';
      num.textContent = String(slideNum);

      const label = document.createElement('span');
      label.textContent = title;

      card.append(num, label);
      card.addEventListener('click', () => {
        closeDialogAnimated(indexDialog);
        goToSlide(idx);
      });
      fragment.appendChild(card);
    });
    indexGrid.appendChild(fragment);
  }

  function updateUI(announce = true) {
    const slideNum = currentIndex + 1;
    const activeSlide = slides[currentIndex];
    const title = activeSlide.dataset.title || `Lámina ${slideNum}`;

    slides.forEach((slide, idx) => {
      const isCurrent = idx === currentIndex;
      slide.hidden = !isCurrent;
      slide.setAttribute('aria-hidden', isCurrent ? 'false' : 'true');
      slide.classList.toggle('is-active', isCurrent);
      if (isCurrent) slide.scrollTop = 0;
    });

    topbarCounter.textContent = `${slideNum} / ${totalSlides}`;
    bottomCounter.textContent = `${slideNum} de ${totalSlides}`;
    progressFill.style.width = `${(slideNum / totalSlides) * 100}%`;

    btnPrev.disabled = currentIndex === 0;
    btnNext.disabled = currentIndex === totalSlides - 1;

    Array.from(indexGrid.children).forEach((item, idx) => {
      item.classList.toggle('is-current', idx === currentIndex);
      if (idx === currentIndex) {
        item.setAttribute('aria-current', 'page');
      } else {
        item.removeAttribute('aria-current');
      }
    });

    document.title = `${slideNum}/${totalSlides}: ${title} | U.E.P. Colegio Gonzaga`;

    if (window.location.hash !== `#${slideNum}`) {
      history.replaceState(null, '', `#${slideNum}`);
    }

    if (announce) {
      liveAnnouncer.textContent = `Diapositiva ${slideNum} de ${totalSlides}: ${title}`;
    }
  }

  function goToSlide(targetIdx, announce = true) {
    const clamped = Math.max(0, Math.min(totalSlides - 1, targetIdx));
    if (clamped === currentIndex && !slides[clamped].hidden) return;
    currentIndex = clamped;
    updateUI(announce);
  }

  function setupDialogFallbacks() {
    // Fallback para navegadores sin command/commandfor
    if (!('commandForElement' in HTMLButtonElement.prototype)) {
      btnIndex.addEventListener('click', () => {
        if (!indexDialog.open) indexDialog.showModal();
      });
      btnCloseDialog.addEventListener('click', () => {
        closeDialogAnimated(indexDialog);
      });
    }

    // Fallback para navegadores sin closedby="any" (ej. Safari)
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      const isOutside = (e, dialog) => {
        const r = dialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      let pressedOutside = false;
      indexDialog.addEventListener('pointerdown', (e) => {
        pressedOutside = isOutside(e, indexDialog);
      });
      indexDialog.addEventListener('pointerup', (e) => {
        if (pressedOutside && isOutside(e, indexDialog)) {
          closeDialogAnimated(indexDialog);
        }
      });
    }

    // Animar salida controlada si falta soporte nativo de overlay/allow-discrete
    if (!supportsTopLayerExit()) {
      indexDialog.addEventListener('cancel', (event) => {
        event.preventDefault();
        closeDialogAnimated(indexDialog);
      });
    }
  }

  function setupTouchSwipe() {
    let startX = 0;
    let startY = 0;
    let startTime = 0;
    let ignoreSwipe = false;

    deckViewport.addEventListener('pointerdown', (event) => {
      if (event.pointerType !== 'touch') return;
      ignoreSwipe = Boolean(event.target.closest('.table-wrapper, button, a, dialog'));
      startX = event.clientX;
      startY = event.clientY;
      startTime = Date.now();
    }, { passive: true });

    deckViewport.addEventListener('pointerup', (event) => {
      if (event.pointerType !== 'touch' || ignoreSwipe) return;
      const dx = event.clientX - startX;
      const dy = event.clientY - startY;
      const elapsed = Date.now() - startTime;

      if (elapsed < 700 && Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.45) {
        if (dx < 0) goToSlide(currentIndex + 1);
        else goToSlide(currentIndex - 1);
      }
    }, { passive: true });
  }

  function setupCopyButtons() {
    document.querySelectorAll('[data-copy-target]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const target = document.getElementById(btn.dataset.copyTarget);
        if (!target) return;

        const cleanText = target.textContent.replace(/^[“"]|[”"]$/g, '').trim();
        let copied = false;

        if (navigator.clipboard && window.isSecureContext) {
          try {
            await navigator.clipboard.writeText(cleanText);
            copied = true;
          } catch {
            copied = false;
          }
        }

        if (!copied) {
          const area = document.createElement('textarea');
          area.value = cleanText;
          area.setAttribute('readonly', '');
          area.style.position = 'fixed';
          area.style.opacity = '0';
          document.body.appendChild(area);
          area.select();
          try {
            copied = document.execCommand('copy');
          } catch {
            copied = false;
          }
          document.body.removeChild(area);
        }

        if (copied) {
          const original = btn.textContent;
          btn.textContent = '¡Copiado!';
          btn.classList.add('is-copied');
          liveAnnouncer.textContent = 'Instrucción copiada al portapapeles';
          window.setTimeout(() => {
            btn.textContent = original;
            btn.classList.remove('is-copied');
          }, 1800);
        }
      });
    });
  }

  function initFromHash() {
    const raw = window.location.hash.replace('#', '');
    const parsed = Number.parseInt(raw, 10);
    if (!Number.isNaN(parsed) && parsed >= 1 && parsed <= totalSlides) {
      currentIndex = parsed - 1;
    }
  }

  btnPrev.addEventListener('click', () => goToSlide(currentIndex - 1));
  btnNext.addEventListener('click', () => goToSlide(currentIndex + 1));
  document.querySelectorAll('[data-goto-next]').forEach((el) => {
    el.addEventListener('click', () => goToSlide(currentIndex + 1));
  });

  window.addEventListener('hashchange', () => {
    const raw = window.location.hash.replace('#', '');
    const parsed = Number.parseInt(raw, 10);
    if (!Number.isNaN(parsed) && parsed >= 1 && parsed <= totalSlides) {
      goToSlide(parsed - 1);
    }
  });

  document.addEventListener('keydown', (event) => {
    if (indexDialog.open) return;
    if (event.metaKey || event.ctrlKey || event.altKey) return;

    const tag = event.target?.tagName?.toLowerCase();
    const isInteractive = tag === 'button' || tag === 'a' || tag === 'input' || tag === 'textarea' || tag === 'select';

    switch (event.key) {
      case 'ArrowRight':
      case 'PageDown':
        event.preventDefault();
        goToSlide(currentIndex + 1);
        break;
      case 'ArrowLeft':
      case 'PageUp':
        event.preventDefault();
        goToSlide(currentIndex - 1);
        break;
      case ' ':
        if (!isInteractive) {
          event.preventDefault();
          goToSlide(currentIndex + 1);
        }
        break;
      case 'Home':
        event.preventDefault();
        goToSlide(0);
        break;
      case 'End':
        event.preventDefault();
        goToSlide(totalSlides - 1);
        break;
      default:
        break;
    }
  });

  buildIndexItems();
  setupDialogFallbacks();
  setupTouchSwipe();
  setupCopyButtons();
  initFromHash();
  updateUI(false);
})();
