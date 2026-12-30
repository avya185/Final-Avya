/**
 * Adds a subtle shimmer skeleton background and smooth fade-in transition to
 * images that are still downloading, without ever hiding cached or loaded media.
 * Scans only newly inserted nodes to avoid full-DOM queries on every mutation.
 */
const OBSERVED_ATTR = 'data-mvx-img-fade';

function enhanceImage(img: HTMLImageElement) {
  if (img.hasAttribute(OBSERVED_ATTR)) return;
  if (img.closest('#mvx-preloader') || img.closest('#main-nav')) return;

  img.setAttribute(OBSERVED_ATTR, 'true');
  if (img.complete) return;

  img.classList.add('mvx-img-loading', 'mvx-shimmer');
  const finish = () => {
    img.classList.remove('mvx-img-loading', 'mvx-shimmer');
    img.classList.add('mvx-img-loaded');
  };

  img.addEventListener('load', finish, { once: true });
  img.addEventListener('error', finish, { once: true });
  window.setTimeout(finish, 4500);
}

function scanNode(node: Element) {
  if (node.tagName === 'IMG') {
    enhanceImage(node as HTMLImageElement);
    return;
  }
  const imgs = node.querySelectorAll?.('img');
  if (imgs && imgs.length > 0) {
    imgs.forEach(enhanceImage);
  }
}

export function initImageFadeIn() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return;

  scanNode(document.body);

  const pending = new Set<Element>();
  let timer = 0;

  const flush = () => {
    timer = 0;
    const nodes = Array.from(pending);
    pending.clear();
    for (const el of nodes) {
      if (document.body.contains(el)) scanNode(el);
    }
  };

  const mo = new MutationObserver((mutations) => {
    let added = false;
    for (let i = 0; i < mutations.length; i++) {
      const list = mutations[i].addedNodes;
      for (let j = 0; j < list.length; j++) {
        const node = list[j];
        if (node.nodeType === 1) {
          pending.add(node as Element);
          added = true;
        }
      }
    }
    if (added && !timer) {
      timer = window.setTimeout(flush, 80);
    }
  });
  mo.observe(document.body, { childList: true, subtree: true });
}
