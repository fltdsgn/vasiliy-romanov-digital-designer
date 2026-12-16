(() => {
  const stack = document.querySelector('.archive__stack');
  if (!stack) return;
  const board = stack.querySelector('.archive-stack__deck');
  const cards = [...stack.querySelectorAll('[data-archive-card]')];
  if (!board || !cards.length) return;
  const visible = cards.slice(0, 6);
  const positions = new Map();
  let active = null, layer = 10, suppressClick = false;
  const offsets = [[0,0,22], [-48,12,-7], [34,20,-4], [-28,28,5], [22,36,-8], [-12,44,2]];
  const clamp = (n, min, max) => Math.max(min, Math.min(max, n));

  function place(card, x, y) {
    const maxY = Math.max(0, board.clientHeight - card.offsetHeight);
    y = clamp(y, 0, maxY);
    card.style.left = x + 'px'; card.style.top = y + 'px';
    positions.set(card, { x, y });
  }
  function reset() {
    layer = 10;
    visible.forEach((card, index) => {
      const [dx,dy,angle] = offsets[index];
      card.style.setProperty('--card-angle', angle + 'deg');
      card.style.zIndex = String(6 - index);
      place(card, (board.clientWidth-card.offsetWidth)/2+dx,
        (board.clientHeight-card.offsetHeight + (document.querySelector("#archive .archive__heading")?.offsetHeight || 0))/2+32+dy);
    });
  }
  visible.forEach(card => {
    card.classList.add('is-draggable-card');
    card.tabIndex = 0;
    card.setAttribute('aria-hidden', 'false');
    card.addEventListener('pointerdown', event => {
      if (event.button !== 0 || active) return;
      const pos = positions.get(card);
      if (!pos) return;
      suppressClick = false;
      active = { card, id: event.pointerId, x: event.clientX, y: event.clientY,
        left: pos.x, top: pos.y, moved: false };
      card.style.zIndex = String(++layer);
      card.classList.add('is-card-held');
      card.setPointerCapture(event.pointerId);
      event.preventDefault();
    });
    card.addEventListener('pointermove', event => {
      if (!active || active.card !== card || active.id !== event.pointerId) return;
      const dx = event.clientX-active.x, dy = event.clientY-active.y;
      if (Math.hypot(dx,dy)>5) active.moved = true;
      if (active.moved) place(card, active.left+dx, active.top+dy);
    });
    function release(event) {
      if (!active || active.card !== card || active.id !== event.pointerId) return;
      suppressClick = active.moved;
      active = null;
      card.classList.remove('is-card-held');
      if (card.hasPointerCapture(event.pointerId)) card.releasePointerCapture(event.pointerId);
    }
    card.addEventListener('pointerup', release);
    card.addEventListener('pointercancel', release);
    card.addEventListener('lostpointercapture', release);
    card.addEventListener('click', event => {
      event.preventDefault(); event.stopImmediatePropagation();
      if (suppressClick) { suppressClick = false; return; }
      openArchiveProject(card);
    }, true);
    card.addEventListener('keydown', event => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault(); event.stopImmediatePropagation(); openArchiveProject(card);
      }
    }, true);
    card.addEventListener('dragstart', event => event.preventDefault());
  });
  const extras = cards.slice(6);
  extras.forEach(card => {
    card.classList.add('archive-stack__extra-card');
    card.tabIndex = -1; card.setAttribute('aria-hidden','true');
  });
  requestAnimationFrame(reset);
  let oldWidth = 0;
  new ResizeObserver(() => {
    if (board.clientWidth === oldWidth) return;
    oldWidth = board.clientWidth;
    visible.forEach(card => {
      const pos = positions.get(card);
      if (pos) place(card, pos.x, pos.y);
    });
  }).observe(board);
})();