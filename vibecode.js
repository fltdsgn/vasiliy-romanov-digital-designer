(() => {
  const section = document.querySelector('.vibecode');
  if (!section) return;
  const viewport = section.querySelector('.vibecode__viewport');
  const track = section.querySelector('.vibecode__track');
  const originals = [...track.querySelectorAll('.vibe-card')];
  if (!originals.length) return;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
  function copy(card, index) {
    const clone = card.cloneNode(true);
    clone.dataset.copy = index;
    clone.setAttribute('aria-hidden', 'true');
    clone.querySelectorAll('[id]').forEach(el => el.removeAttribute('id'));
    clone.querySelectorAll('button,a,[tabindex]').forEach(el => { el.tabIndex = -1; });
    return clone;
  }
  track.prepend(...originals.map(copy));
  track.append(...originals.map(copy));
  const cards = [...track.querySelectorAll('.vibe-card')];
  window.createVibeLens?.(section.querySelector('.vibecode__lens'));
  let positions = [], start = 0, cycle = 0, current = 0;
  let frame = 0, timer = 0, settleTimer = 0;
  let visible = false, hovering = false, focused = false, drag = null;

  function jump(x) {
    viewport.classList.add('is-jumping');
    viewport.scrollLeft = x;
    viewport.classList.remove('is-jumping');
  }
  function measure() {
    const previous = current;
    const inset = parseFloat(getComputedStyle(track).paddingLeft) || 0;
    positions = cards.map(card => card.offsetLeft - inset);
    start = positions[originals.length];
    cycle = positions[originals.length * 2] - start;
    jump(start + (positions[originals.length + previous] - start));
    update();
  }
  function update() {
    frame = 0;
    const x = viewport.scrollLeft;
    let nearest = 0;
    positions.forEach((p, i) => { if (Math.abs(p - x) < Math.abs(positions[nearest] - x)) nearest = i; });
    current = nearest % originals.length;

  }
  function normalize() {
    if (!cycle) return;
    const x = viewport.scrollLeft;
    if (x < start - 1) {
      jump(x + cycle);
      if (drag) drag.scroll += cycle;
    } else if (x >= start + cycle - 1) {
      jump(x - cycle);
      if (drag) drag.scroll -= cycle;
    }
  }
  function onScroll() {
    if (!frame) frame = requestAnimationFrame(update);
    clearTimeout(settleTimer);
    settleTimer = setTimeout(() => { if (!drag) { normalize(); update(); } }, 180);
  }
  function step(direction) {
    normalize();
    const x = viewport.scrollLeft;
    const next = direction > 0
      ? positions.find(p => p > x + 3)
      : [...positions].reverse().find(p => p < x - 3);
    if (next !== undefined) viewport.scrollTo({left:next, behavior:reduced.matches ? 'instant' : 'smooth'});
  }
  function scheduleAutoplay() {
    clearTimeout(timer);
    if (reduced.matches || !visible || hovering || focused || drag || originals.length < 2) return;
    timer = setTimeout(() => { step(1); scheduleAutoplay(); }, 4200);
  }
  viewport.addEventListener('scroll', onScroll, {passive:true});
  viewport.addEventListener('keydown', event => {
    if (event.target !== viewport || !['ArrowLeft','ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    step(event.key === 'ArrowRight' ? 1 : -1);
  });
  section.addEventListener('pointerenter', event => {
    if (event.pointerType === 'mouse') { hovering = true; scheduleAutoplay(); }
  });
  section.addEventListener('pointerleave', () => { hovering = false; scheduleAutoplay(); });
  section.addEventListener('focusin', () => { focused = true; scheduleAutoplay(); });
  section.addEventListener('focusout', event => { focused = section.contains(event.relatedTarget); scheduleAutoplay(); });
  viewport.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'mouse' || event.button !== 0 || event.target.closest('button,a')) return;
    drag = {x:event.clientX, scroll:viewport.scrollLeft, moved:false};
    scheduleAutoplay();
  });
  window.addEventListener('pointermove', event => {
    if (!drag) return;
    const distance = event.clientX - drag.x;
    if (!drag.moved && Math.abs(distance) < 5) return;
    drag.moved = true;
    viewport.classList.add('is-dragging');
    viewport.scrollLeft = drag.scroll - distance;
    normalize();
  });
  function finishDrag() {
    if (!drag) return;
    drag = null;
    viewport.classList.remove('is-dragging');
    normalize();
    scheduleAutoplay();
  }
  window.addEventListener('pointerup', finishDrag);
  window.addEventListener('blur', finishDrag);
  window.addEventListener('resize', measure, {passive:true});
  reduced.addEventListener('change', () => { measure(); scheduleAutoplay(); });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; scheduleAutoplay(); }, {threshold:.15}).observe(section);
  } else visible = true;
  measure();
  scheduleAutoplay();

  const dialog = document.querySelector('[data-vibe-dialog]');
  originals.forEach(card => {
    card.querySelector('[data-vibe-preview]')?.addEventListener('click', () => {
      const image = card.querySelector('img');
      const video = card.querySelector('video');
      const previewImage = dialog.querySelector('img');
      dialog.querySelector('video')?.remove();
      previewImage.hidden = !!video;
      if (video) {
        const player = document.createElement('video');
        player.src = video.currentSrc || video.src;
        player.poster = video.poster;
        player.controls = true;
        player.playsInline = true;
        dialog.querySelector('h2').before(player);
      } else {
        previewImage.src = image.currentSrc || image.src;
        previewImage.alt = image.alt;
      }
      dialog.querySelector('h2').textContent = card.querySelector('h3').textContent;
      dialog.querySelector('p').textContent = card.querySelector('.vibe-card__caption p').textContent;
      dialog.showModal();
    });
  });
  track.addEventListener('click', event => {
    const card = event.target.closest('[data-copy]');
    const button = event.target.closest('button');
    if (card && button) originals[Number(card.dataset.copy)].querySelector('button')?.click();
  });
  const videos = [...track.querySelectorAll('video')];
  if ('IntersectionObserver' in window) {
    const videoObserver = new IntersectionObserver(entries => {
      entries.forEach(({target, isIntersecting}) => {
        if (isIntersecting && !reduced.matches) {
          target.muted = true;
          target.play().catch(() => {});
        } else target.pause();
      });
    }, {threshold: .25});
    videos.forEach(video => videoObserver.observe(video));
  }
  dialog?.addEventListener('close', () => { dialog.querySelector('video')?.remove(); });
  dialog?.querySelector('[data-vibe-close]').addEventListener('click', () => dialog.close());
  dialog?.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
})();

(() => {
  const track = document.querySelector('.vibecode__track');
  if (!track) return;
  let down = null;
  let moved = false;
  track.addEventListener('pointerdown', e => {
    down = {x:e.clientX, y:e.clientY};
    moved = false;
  });
  window.addEventListener('pointermove', e => {
    if (down && Math.hypot(e.clientX-down.x,e.clientY-down.y)>6) moved = true;
  });
  window.addEventListener('pointerup', () => { down = null; });
  window.addEventListener('pointercancel', () => { down = null; moved = true; });
  track.addEventListener('click', e => {
    const link = e.target.closest('.vibe-card')?.querySelector('.vibe-card__open');
    if (!link || e.target.closest('a,button') || moved) return;
    if (link.tagName === 'BUTTON') link.click();
    else link.click();
  });
})();
