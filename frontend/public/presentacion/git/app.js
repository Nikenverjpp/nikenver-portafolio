(() => {
  'use strict';

  const slides = Array.from(document.querySelectorAll('.slide'));
  const totalSlides = slides.length;

  const btnPrev = document.getElementById('btn-prev');
  const btnNext = document.getElementById('btn-next');
  const btnIndex = document.getElementById('btn-index');
  const btnFullscreen = document.getElementById('btn-fullscreen');
  const topbarCounter = document.getElementById('topbar-counter');
  const progressFill = document.getElementById('progress-fill');
  const dotsTrack = document.getElementById('dots-track');
  const indexDialog = document.getElementById('index-dialog');
  const indexGrid = document.getElementById('index-grid');
  const btnCloseDialog = document.getElementById('btn-close-dialog');
  const liveAnnouncer = document.getElementById('live-announcer');
  const deckViewport = document.getElementById('slide-stage');

  let currentIndex = 0;

  function buildNavigationUI() {
    const dotsFragment = document.createDocumentFragment();
    const indexFragment = document.createDocumentFragment();

    slides.forEach((slide, idx) => {
      const slideNum = idx + 1;
      const title = slide.dataset.title || `Diapositiva ${slideNum}`;

      // Puntos en barra inferior (tablist)
      const dot = document.createElement('button');
      dot.type = 'button';
      dot.className = 'dot-btn';
      dot.setAttribute('role', 'tab');
      dot.setAttribute('aria-label', `Ir a diapositiva ${slideNum}: ${title}`);
      dot.setAttribute('aria-selected', idx === 0 ? 'true' : 'false');
      dot.dataset.target = String(idx);
      dot.addEventListener('click', () => goToSlide(idx));
      dotsFragment.appendChild(dot);

      // Tarjetas dentro del modal Índice
      const card = document.createElement('button');
      card.type = 'button';
      card.className = 'index-item';
      card.dataset.target = String(idx);

      const numSpan = document.createElement('span');
      numSpan.className = 'index-num';
      numSpan.textContent = String(slideNum);

      const textSpan = document.createElement('span');
      textSpan.textContent = title;

      card.append(numSpan, textSpan);
      card.addEventListener('click', () => {
        indexDialog.close();
        goToSlide(idx);
      });
      indexFragment.appendChild(card);
    });

    dotsTrack.appendChild(dotsFragment);
    indexGrid.appendChild(indexFragment);
  }

  function updateUI(announce = true) {
    const slideNum = currentIndex + 1;
    const activeSlide = slides[currentIndex];
    const title = activeSlide.dataset.title || `Diapositiva ${slideNum}`;

    slides.forEach((slide, idx) => {
      const isCurrent = idx === currentIndex;
      slide.hidden = !isCurrent;
      slide.setAttribute('aria-hidden', isCurrent ? 'false' : 'true');
      slide.classList.toggle('is-active', isCurrent);
      if (isCurrent) {
        slide.scrollTop = 0;
      }
    });

    topbarCounter.textContent = `${slideNum} / ${totalSlides}`;
    progressFill.style.width = `${(slideNum / totalSlides) * 100}%`;

    btnPrev.disabled = currentIndex === 0;
    btnNext.disabled = currentIndex === totalSlides - 1;

    Array.from(dotsTrack.children).forEach((dot, idx) => {
      dot.setAttribute('aria-selected', idx === currentIndex ? 'true' : 'false');
    });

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

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {
        document.body.classList.toggle('is-tv-mode');
      });
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }

  function setupDialogDismissFallback() {
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      indexDialog.addEventListener('click', (event) => {
        if (event.target !== indexDialog) return;
        const rect = indexDialog.getBoundingClientRect();
        const isDialogContent = (
          rect.top <= event.clientY &&
          event.clientY <= rect.top + rect.height &&
          rect.left <= event.clientX &&
          event.clientX <= rect.left + rect.width
        );
        if (!isDialogContent) {
          indexDialog.close();
        }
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
        if (dx < 0) {
          goToSlide(currentIndex + 1);
        } else {
          goToSlide(currentIndex - 1);
        }
      }
    }, { passive: true });
  }

  function setupCopyButtons() {
    document.querySelectorAll('[data-copy-target]').forEach((btn) => {
      btn.addEventListener('click', async () => {
        const targetEl = document.getElementById(btn.dataset.copyTarget);
        if (!targetEl) return;

        const cleanText = targetEl.textContent.replace(/^[“"]|[”"]$/g, '').trim();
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

  // Event listeners principales
  btnPrev.addEventListener('click', () => goToSlide(currentIndex - 1));
  btnNext.addEventListener('click', () => goToSlide(currentIndex + 1));

  document.querySelectorAll('[data-goto-next]').forEach((el) => {
    el.addEventListener('click', () => goToSlide(currentIndex + 1));
  });

  btnIndex.addEventListener('click', () => {
    if (!indexDialog.open) {
      indexDialog.showModal();
    }
  });

  btnCloseDialog.addEventListener('click', () => indexDialog.close());

  btnFullscreen.addEventListener('click', toggleFullscreen);

  document.addEventListener('fullscreenchange', () => {
    const active = Boolean(document.fullscreenElement);
    btnFullscreen.setAttribute('aria-pressed', active ? 'true' : 'false');
    document.body.classList.toggle('is-tv-mode', active);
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
      case 'f':
      case 'F':
        if (!isInteractive) {
          event.preventDefault();
          toggleFullscreen();
        }
        break;
      case 'g':
      case 'G':
      case 'm':
      case 'M':
        if (!isInteractive) {
          event.preventDefault();
          indexDialog.showModal();
        }
        break;
      default:
        break;
    }
  });

  buildNavigationUI();
  setupDialogDismissFallback();
  setupTouchSwipe();
  setupCopyButtons();
  initFromHash();
  updateUI(false);
})();
