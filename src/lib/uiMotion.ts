// Smooth GPU-composited sliding highlight controller for sidebar navigation & segmented tabs (inspired by Flux).

function placeGlider(glider: HTMLElement, target: HTMLElement) {
  glider.style.width = `${target.offsetWidth}px`;
  glider.style.height = `${target.offsetHeight}px`;
  glider.style.transform = `translate3d(${target.offsetLeft}px, ${target.offsetTop}px, 0)`;
}

function syncOneSeg(seg: HTMLElement) {
  const active = seg.querySelector<HTMLElement>(':scope > button.active');
  let glider = seg.querySelector<HTMLElement>(':scope > .seg-glider');
  if (!active) {
    if (glider) glider.style.opacity = '0';
    return;
  }
  if (!glider) {
    glider = document.createElement('span');
    glider.className = 'seg-glider';
    glider.setAttribute('aria-hidden', 'true');
    glider.style.opacity = '0';
    seg.prepend(glider);
    const prevT = glider.style.transition;
    glider.style.transition = 'none';
    placeGlider(glider, active);
    void glider.offsetWidth;
    glider.style.transition = prevT;
  } else {
    placeGlider(glider, active);
  }
  glider.style.opacity = '1';
  seg.classList.add('has-glider');
}

export function attachSegGliders(rootEl: HTMLElement): () => void {
  let raf = 0;
  const syncAll = () => {
    raf = 0;
    rootEl.querySelectorAll<HTMLElement>('.seg, .hub-tabs-pill').forEach(syncOneSeg);
  };
  const schedule = () => {
    if (!raf) raf = requestAnimationFrame(syncAll);
  };

  schedule();

  const mo = new MutationObserver((records) => {
    for (const r of records) {
      if ((r.target as HTMLElement)?.classList?.contains('seg-glider')) continue;
      if (
        r.type === 'childList' &&
        [...r.addedNodes, ...r.removedNodes].every((n) => (n as HTMLElement)?.classList?.contains('seg-glider'))
      ) {
        continue;
      }
      schedule();
      return;
    }
  });
  mo.observe(rootEl, { subtree: true, childList: true, attributes: true, attributeFilter: ['class'] });

  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(schedule) : null;
  ro?.observe(rootEl);
  window.addEventListener('resize', schedule);

  return () => {
    if (raf) cancelAnimationFrame(raf);
    mo.disconnect();
    ro?.disconnect();
    window.removeEventListener('resize', schedule);
  };
}

export function syncNavGlider(navEl: HTMLElement | undefined, gliderEl: HTMLElement | undefined, instant = false) {
  if (!navEl || !gliderEl) return;
  const active = navEl.querySelector<HTMLElement>('.nav-item.active');
  if (!active) {
    gliderEl.style.opacity = '0';
    return;
  }
  const navRect = navEl.getBoundingClientRect();
  const actRect = active.getBoundingClientRect();
  const top = actRect.top - navRect.top + navEl.scrollTop;
  const left = actRect.left - navRect.left;

  const apply = () => {
    gliderEl.style.width = `${actRect.width}px`;
    gliderEl.style.height = `${actRect.height}px`;
    gliderEl.style.transform = `translate3d(${left}px, ${top}px, 0)`;
    gliderEl.style.opacity = '1';
  };

  if (instant || gliderEl.style.opacity === '0' || !gliderEl.style.width) {
    const prev = gliderEl.style.transition;
    gliderEl.style.transition = 'none';
    apply();
    void gliderEl.offsetWidth;
    gliderEl.style.transition = prev;
  } else {
    apply();
  }
}
