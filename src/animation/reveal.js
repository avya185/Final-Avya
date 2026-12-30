const REVEAL_SELECTOR =
  '.reveal, .reveal-up, .reveal-down, .reveal-left, .reveal-right, .reveal-scale, .reveal-fade';
const VISIBLE_CLASS = 'is-visible';
const OBSERVED_ATTR = 'data-reveal-observed';

let intersectionObserver = null;
let mutationObserver = null;
let initialized = false;
let pendingRoots = new Set();
let scanTimer = 0;

function getIntersectionObserver() {
  if (intersectionObserver) return intersectionObserver;

  intersectionObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting || entry.boundingClientRect.top < window.innerHeight * 0.96) {
          entry.target.classList.add(VISIBLE_CLASS);
          intersectionObserver.unobserve(entry.target);
        }
      });
    },
    {
      threshold: 0.01,
      rootMargin: '0px 0px -12px 0px',
    }
  );

  return intersectionObserver;
}

function observeElement(el) {
  if (!el || el.classList.contains(VISIBLE_CLASS) || el.hasAttribute(OBSERVED_ATTR)) return;
  el.setAttribute(OBSERVED_ATTR, 'true');
  const rect = el.getBoundingClientRect();
  if (rect.width > 0 && rect.height > 0 && rect.top < window.innerHeight * 0.98) {
    el.classList.add(VISIBLE_CLASS);
    return;
  }
  getIntersectionObserver().observe(el);
}

function scanSubtree(root) {
  if (!root || root.nodeType !== 1) return;
  if (root.matches && root.matches(REVEAL_SELECTOR)) {
    observeElement(root);
  }
  if (typeof root.querySelectorAll === 'function') {
    root.querySelectorAll(REVEAL_SELECTOR).forEach(observeElement);
  }
}

function flushPendingRoots() {
  scanTimer = 0;
  const roots = Array.from(pendingRoots);
  pendingRoots.clear();
  for (const root of roots) {
    if (document.body.contains(root)) scanSubtree(root);
  }
}

function scanForRevealElements(root = document.body) {
  scanSubtree(root);
}

export function initScrollReveal() {
  if (initialized) return;
  if (typeof window === 'undefined' || typeof IntersectionObserver === 'undefined') {
    document.querySelectorAll(REVEAL_SELECTOR).forEach((el) => el.classList.add(VISIBLE_CLASS));
    return;
  }

  initialized = true;
  scanForRevealElements(document.body);

  mutationObserver = new MutationObserver((mutations) => {
    let addedAny = false;
    for (let i = 0; i < mutations.length; i++) {
      const added = mutations[i].addedNodes;
      for (let j = 0; j < added.length; j++) {
        const node = added[j];
        if (node.nodeType === 1 && node.id !== 'mavionix-ai-assistant') {
          pendingRoots.add(node);
          addedAny = true;
        }
      }
    }
    if (addedAny && !scanTimer) {
      scanTimer = window.setTimeout(flushPendingRoots, 60);
    }
  });

  mutationObserver.observe(document.body, { childList: true, subtree: true });

  window.addEventListener('hashchange', () => window.setTimeout(() => scanForRevealElements(document.body), 180));
}

export function refreshScrollReveal() {
  scanForRevealElements(document.body);
}
