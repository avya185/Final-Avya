/**
 * Global GPU-friendly 3D card engine.
 * - Stamps `.mvx-3d-card` incrementally only onto newly mounted DOM subtrees
 *   (no full-page layout thrash on unrelated mutations or scroll frames).
 * - Enables mouse-tracking 3D tilt + specular sheen strictly on desktop fine
 *   pointers with `will-change: transform` active only during hover.
 */

const CARD_SELECTOR = [
  '.mvx-tilt',
  '.mvx-hero-3d-card',
  '#main-content article.border',
  '#main-content details',
  '#main-content blockquote',
  '#main-content [data-category]',
  '#main-content button.group.rounded-2xl',
  '#main-content button.group.rounded-lg',
  '#main-content button.rounded-2xl.border',
  '#main-content div.rounded-sm.border',
  '#main-content div.rounded-md.border',
  '#main-content div.rounded-lg.border',
  '#main-content div.rounded-xl.border',
  '#main-content div.rounded-2xl.border',
  '#main-content div.rounded-3xl.border',
  '#main-content li.rounded-lg.border',
  '#main-content li.rounded-xl.border',
  '#main-content li.rounded-2xl.border',
  '#main-content form.rounded-sm.border',
  '#main-content form.rounded-lg.border',
  '#main-content main .flex.gap-4.sm\\:gap-6',
  'footer div.rounded-lg.border',
].join(',');

const HARD_EXCLUDE_SELECTOR = [
  'input',
  'select',
  'textarea',
  'table',
  '[role="dialog"]',
  '[role="tablist"]',
  '#mavionix-ai-assistant',
  '.mvx-no-tilt',
  '.mvx-dashboard-flat',
  '#main-nav',
].join(',');

const TILT_EXCLUDE_SELECTOR = [
  'form',
  'input',
  'select',
  'textarea',
  'table',
  '[role="dialog"]',
  '[role="tablist"]',
  '#mavionix-ai-assistant',
  '.mvx-no-tilt',
  '.mvx-dashboard-flat',
  '#main-nav',
].join(',');

const GRADIENT_RE = /bg-gradient-to-|from-purple-950|bg-purple-950|bg-purple-900|from-emerald-500|bg-emerald-50/;

function isCardShape(el: HTMLElement): boolean {
  if (el.closest(HARD_EXCLUDE_SELECTOR)) return false;
  if (el.classList.contains('fixed') || el.classList.contains('overflow-x-auto')) return false;
  const tag = el.tagName;
  if (tag === 'SPAN' || tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return false;
  const rect = el.getBoundingClientRect();
  if (rect.width < 110 || rect.height < 64) return false;
  if (rect.width > window.innerWidth * 0.94 && rect.height > window.innerHeight * 0.72) return false;
  const cls = typeof el.className === 'string' ? el.className : '';
  if (GRADIENT_RE.test(cls)) {
    el.classList.add('mvx-keep-gradient');
  }
  return true;
}

function stampSubtree(root: Element) {
  if (!root || !document.body.contains(root)) return;
  if (
    root.closest('#mavionix-ai-assistant') ||
    root.closest('#main-nav') ||
    root.closest('.mvx-dashboard-flat')
  ) {
    return;
  }

  const candidates: HTMLElement[] = [];
  if (root.matches?.(CARD_SELECTOR)) {
    candidates.push(root as HTMLElement);
  }
  if (root.querySelectorAll) {
    root.querySelectorAll<HTMLElement>(CARD_SELECTOR).forEach((el) => candidates.push(el));
  }

  for (let i = 0; i < candidates.length; i++) {
    const el = candidates[i];
    if (el.dataset.mvxCard === '1') continue;
    // Never nest a heavy 3D card inside another 3D card (eliminates double/triple card stacks site-wide)
    if (el.parentElement?.closest('.mvx-3d-card')) continue;
    if (isCardShape(el)) {
      el.classList.add('mvx-3d-card');
      el.dataset.mvxCard = '1';
    }
  }
}

function shouldEnableTilt(): boolean {
  if (typeof window === 'undefined') return false;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  return !reduced && finePointer;
}

export function initTilt3D(): () => void {
  if (typeof window === 'undefined') return () => {};

  stampSubtree(document.body);

  const pendingRoots = new Set<Element>();
  let scanTimer = 0;
  let resizeTimer = 0;

  const flushScans = () => {
    scanTimer = 0;
    const roots = Array.from(pendingRoots);
    pendingRoots.clear();
    for (const root of roots) {
      stampSubtree(root);
    }
  };

  const scheduleHashScan = () => {
    if (scanTimer) window.clearTimeout(scanTimer);
    pendingRoots.add(document.getElementById('main-content') || document.body);
    scanTimer = window.setTimeout(flushScans, 240);
  };

  const scheduleResizeScan = () => {
    if (resizeTimer) window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(() => {
      resizeTimer = 0;
      stampSubtree(document.getElementById('main-content') || document.body);
    }, 280);
  };

  const mo = new MutationObserver((mutations) => {
    let added = false;
    for (let i = 0; i < mutations.length; i++) {
      const nodes = mutations[i].addedNodes;
      for (let j = 0; j < nodes.length; j++) {
        const n = nodes[j];
        if (n.nodeType === 1) {
          const el = n as Element;
          if (el.id !== 'mavionix-ai-assistant' && !el.closest('#mavionix-ai-assistant')) {
            pendingRoots.add(el);
            added = true;
          }
        }
      }
    }
    if (added && !scanTimer) {
      scanTimer = window.setTimeout(flushScans, 200);
    }
  });
  mo.observe(document.body, { childList: true, subtree: true });
  window.addEventListener('hashchange', scheduleHashScan);
  window.addEventListener('resize', scheduleResizeScan, { passive: true });

  if (!shouldEnableTilt()) {
    return () => {
      if (scanTimer) window.clearTimeout(scanTimer);
      if (resizeTimer) window.clearTimeout(resizeTimer);
      mo.disconnect();
      window.removeEventListener('hashchange', scheduleHashScan);
      window.removeEventListener('resize', scheduleResizeScan);
    };
  }

  let activeCard: HTMLElement | null = null;
  let activeRect: DOMRect | null = null;
  let rafId = 0;
  let nextEvent: PointerEvent | null = null;

  const resetCard = (card: HTMLElement | null) => {
    if (!card) return;
    card.classList.remove('is-tilting');
    card.style.setProperty('--rx', '0deg');
    card.style.setProperty('--ry', '0deg');
    card.style.setProperty('--tz', '0px');
  };

  const applyTilt = () => {
    rafId = 0;
    const e = nextEvent;
    if (!e) return;

    const target = e.target as HTMLElement | null;
    if (target?.closest?.(TILT_EXCLUDE_SELECTOR)) {
      resetCard(activeCard);
      activeCard = null;
      activeRect = null;
      return;
    }

    const card = (target?.closest?.('.mvx-3d-card') as HTMLElement | null) || null;
    if (activeCard && activeCard !== card) {
      resetCard(activeCard);
      activeCard = null;
      activeRect = null;
    }
    if (!card || card.dataset.mvxCard !== '1') return;

    if (!activeRect || activeCard !== card) {
      activeRect = card.getBoundingClientRect();
      activeCard = card;
    }

    const rect = activeRect;
    if (rect.width <= 0 || rect.height <= 0) return;
    const px = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
    const py = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));

    const sizeFactor = Math.min(1, 380 / Math.max(rect.width, rect.height, 200));
    const maxDeg = 3.2 + sizeFactor * 5.2;

    const ry = (px - 0.5) * 2 * maxDeg;
    const rx = (0.5 - py) * 2 * maxDeg;

    card.style.setProperty('--rx', `${rx.toFixed(2)}deg`);
    card.style.setProperty('--ry', `${ry.toFixed(2)}deg`);
    card.style.setProperty('--tz', '12px');
    card.style.setProperty('--gx', `${(px * 100).toFixed(1)}%`);
    card.style.setProperty('--gy', `${(py * 100).toFixed(1)}%`);
    card.classList.add('is-tilting');
  };

  const clearRect = () => {
    activeRect = null;
  };

  const onPointerMove = (e: PointerEvent) => {
    nextEvent = e;
    if (!rafId) rafId = window.requestAnimationFrame(applyTilt);
  };

  const onPointerLeave = () => {
    resetCard(activeCard);
    activeCard = null;
    activeRect = null;
  };

  document.addEventListener('pointermove', onPointerMove, { passive: true });
  document.addEventListener('pointerleave', onPointerLeave, { passive: true });
  window.addEventListener('scroll', clearRect, { passive: true });
  window.addEventListener('blur', onPointerLeave);

  return () => {
    if (scanTimer) window.clearTimeout(scanTimer);
    if (resizeTimer) window.clearTimeout(resizeTimer);
    if (rafId) window.cancelAnimationFrame(rafId);
    mo.disconnect();
    resetCard(activeCard);
    window.removeEventListener('hashchange', scheduleHashScan);
    window.removeEventListener('resize', scheduleResizeScan);
    window.removeEventListener('scroll', clearRect);
    document.removeEventListener('pointermove', onPointerMove);
    document.removeEventListener('pointerleave', onPointerLeave);
    window.removeEventListener('blur', onPointerLeave);
  };
}
