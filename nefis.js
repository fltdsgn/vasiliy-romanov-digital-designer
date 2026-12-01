(() => {
  const page = document.querySelector('.nefis-page');
  if (!page) return;

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const compare = page.querySelector('[data-nefis-compare]');
  const phoneLayout = window.matchMedia('(max-width: 600px)');
  const innerGallery = page.querySelector('[data-nefis-assembly]');
  const innerGalleryItems = [...(innerGallery?.children ?? [])];
  const reveal = [...page.querySelectorAll('.nefis-overview > h2, .nefis-facts > div, .nefis-contribution, .nefis-outcome__copy, .nefis-section__heading, .nefis-compare, .nefis-rationale article, .nefis-showcase figure, .nefis-products__outcome, .nefis-products__gallery > *, .nefis-flow__player, .nefis-account__profile, .nefis-account__details > *, .nefis-reflection > *, .nefis-related > *')];
  if (phoneLayout.matches) reveal.push(...innerGalleryItems.slice(0, 5));

  if (!reducedMotion.matches && 'IntersectionObserver' in window) {
    reveal.forEach((element, index) => {
      element.dataset.nefisReveal = '';
      element.style.setProperty('--nefis-delay', `${Math.min(index % 3, 2) * 70}ms`);
    });
    const observer = new IntersectionObserver((entries, instance) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        instance.unobserve(entry.target);
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -4% 0px' });
    reveal.forEach((element) => observer.observe(element));
    const hero = page.querySelector('.nefis-hero');
    requestAnimationFrame(() => requestAnimationFrame(() => hero?.classList.add('is-entered')));
  } else {
    page.querySelector('.nefis-hero')?.classList.add('is-entered');
  }

  const assemblyItems = innerGalleryItems;
  if (!phoneLayout.matches && !reducedMotion.matches && assemblyItems.length) {
    const entries = [[0, 1], [0, 1], [-1, 0], [-1, 0], [1, 0], [1, 0], [0, 1], [-1, 0], [1, 0]];
    let assemblyFrame = 0;
    let itemDocumentTops = [];
    const measureAssembly = () => {
      const scrollY = window.scrollY;
      itemDocumentTops = assemblyItems.map((item) => {
        const previousTransform = item.style.transform;
        item.style.transform = 'none';
        const top = item.getBoundingClientRect().top + scrollY;
        item.style.transform = previousTransform;
        return top;
      });
    };
    const updateAssembly = () => {
      assemblyFrame = 0;
      const viewportHeight = window.innerHeight;
      const startAt = viewportHeight * .92;
      const travel = viewportHeight * .82;
      assemblyItems.forEach((item, index) => {
        const itemTop = itemDocumentTops[index] - window.scrollY;
        const stagger = (index % 3) * .045;
        const rawProgress = (startAt - itemTop) / travel;
        const progress = Math.max(0, Math.min(1, (rawProgress - stagger) / (1 - stagger)));
        const [directionX, directionY] = window.innerWidth >= 601 && window.innerWidth <= 999
          ? [0, 1]
          : entries[index % entries.length];
        const distance = window.innerWidth <= 600 ? Math.min(window.innerWidth * .12, 84) : Math.min(window.innerWidth * .2, 280);
        const offsetX = directionX * distance * (1 - progress);
        const offsetY = directionY * viewportHeight * .32 * (1 - progress);
        const scale = .86 + progress * .14;
        item.style.opacity = String(progress);
        item.style.transform = `translate3d(${offsetX}px, ${offsetY}px, 0) scale(${scale})`;
      });
    };
    const requestAssemblyUpdate = () => {
      if (!assemblyFrame) assemblyFrame = window.requestAnimationFrame(updateAssembly);
    };
    const handleAssemblyResize = () => {
      measureAssembly();
      requestAssemblyUpdate();
    };
    measureAssembly();
    window.addEventListener('scroll', requestAssemblyUpdate, { passive: true });
    window.addEventListener('resize', handleAssemblyResize);
    requestAssemblyUpdate();
  }

  if (compare) {
    const scrollFrame = compare.querySelector('[data-nefis-compare-scroll]');
    const handle = compare.querySelector('[data-nefis-compare-handle]');
    let dragging = false;
    const setSplit = (clientX) => {
      const bounds = compare.getBoundingClientRect();
      const value = Math.max(0, Math.min(100, ((clientX - bounds.left) / bounds.width) * 100));
      compare.style.setProperty('--split', `${value}%`);
      handle?.setAttribute('aria-valuenow', String(Math.round(value)));
    };
    handle?.addEventListener('pointerdown', (event) => {
      if (event.button !== undefined && event.button !== 0) return;
      dragging = true;
      handle.setPointerCapture?.(event.pointerId);
      setSplit(event.clientX);
      event.preventDefault();
    });
    handle?.addEventListener('pointermove', (event) => {
      if (dragging) setSplit(event.clientX);
    });
    const stopDrag = () => { dragging = false; };
    handle?.addEventListener('pointerup', stopDrag);
    handle?.addEventListener('pointercancel', stopDrag);
    handle?.addEventListener('lostpointercapture', stopDrag);
    handle?.addEventListener('keydown', (event) => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      const current = Number(handle.getAttribute('aria-valuenow')) || 50;
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? 100 : current + (event.key === 'ArrowRight' ? 2 : -2);
      const value = Math.max(0, Math.min(100, next));
      compare.style.setProperty('--split', `${value}%`);
      handle.setAttribute('aria-valuenow', String(value));
    });
    // Keep each design at the same full-page height for a stable side-by-side comparison.
    const canvas = compare.querySelector('[data-nefis-compare-canvas]');
    const images = [...(canvas?.querySelectorAll('img') ?? [])];
    const matchImageHeights = () => {
      if (!canvas || images.length < 2 || !images.every((image) => image.naturalWidth && image.naturalHeight)) return;
      const maxRatio = Math.max(...images.map((image) => image.naturalHeight / image.naturalWidth));
      canvas.style.aspectRatio = `1 / ${maxRatio}`;
    };
    images.forEach((image) => image.addEventListener('load', matchImageHeights, { once: true }));
    matchImageHeights();
    scrollFrame?.addEventListener('keydown', (event) => {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp') event.stopPropagation();
    });
  }

  const videos = [...page.querySelectorAll('[data-nefis-video][data-src]')];
  const loadVideo = (video) => {
    if (video.dataset.loaded) return;
    video.src = video.dataset.src;
    video.dataset.loaded = 'true';
    video.load();
    if (video.dataset.nefisVideo === 'loop') {
      const attemptPlay = () => video.play().catch(() => {});
      if (video.readyState >= 2) attemptPlay();
      else video.addEventListener('canplay', attemptPlay, { once: true });
    }
  };
  if ('IntersectionObserver' in window) {
    const videoObserver = new IntersectionObserver((entries, instance) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        loadVideo(entry.target);
        instance.unobserve(entry.target);
      });
    }, { rootMargin: '300px 0px' });
    videos.forEach((video) => videoObserver.observe(video));
  } else videos.forEach(loadVideo);

  const flowPreview = page.querySelector('.nefis-flow__player video');
  const flowOpen = page.querySelector('[data-nefis-flow-open]');
  const flowDialog = page.querySelector('[data-nefis-flow-dialog]');
  const flowDialogVideo = flowDialog?.querySelector('video');
  const flowClose = flowDialog?.querySelector('[data-nefis-flow-close]');
  const mobileFlowQuery = window.matchMedia('(max-width:600px)');
  if (flowPreview && flowOpen && flowDialog && flowDialogVideo) {
    const syncFlowPreview = () => {
      flowOpen.hidden = !mobileFlowQuery.matches;
      if (mobileFlowQuery.matches) flowPreview.removeAttribute('controls');
      else flowPreview.setAttribute('controls', '');
    };
    const openFlowVideo = () => {
      if (!mobileFlowQuery.matches || flowDialog.open) return;
      loadVideo(flowPreview);
      flowPreview.pause();
      flowDialogVideo.src = flowPreview.dataset.src || flowPreview.currentSrc || flowPreview.src;
      flowDialog.showModal();
      flowDialogVideo.play().catch(() => {});
    };
    const closeFlowVideo = () => {
      if (flowDialog.open) flowDialog.close();
    };
    syncFlowPreview();
    mobileFlowQuery.addEventListener?.('change', syncFlowPreview);
    flowOpen.addEventListener('click', openFlowVideo);
    flowClose?.addEventListener('click', closeFlowVideo);
    flowDialog.addEventListener('click', (event) => {
      if (event.target === flowDialog) closeFlowVideo();
    });
    flowDialog.addEventListener('close', () => {
      flowDialogVideo.pause();
      flowDialogVideo.removeAttribute('src');
      flowDialogVideo.load();
      if (mobileFlowQuery.matches && !document.hidden) flowPreview.play().catch(() => {});
    });
  }
})();
