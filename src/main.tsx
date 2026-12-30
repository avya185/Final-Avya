import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import './animation/reveal.css';
import './styles/theme3d.css';
import { initScrollReveal } from './animation/reveal.js';
import { initTilt3D } from './utils/tilt3d';
import { initImageFadeIn } from './utils/imageLoader';
import { CurrencyProvider } from './context/CurrencyContext.tsx';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <CurrencyProvider>
      <App />
    </CurrencyProvider>
  </StrictMode>,
);

// Start the plain CSS/JS scroll-reveal observer once, at app boot.
// It keeps watching the DOM for new .reveal* elements automatically.
initScrollReveal();
// Enable GPU-accelerated 3D perspective tilt & specular sheen on cards.
initTilt3D();
// Add subtle shimmer skeleton & smooth fade-in for downloading images.
initImageFadeIn();

// Fade out the instant brand preloader smoothly once React has painted.
const hidePreloader = () => {
  const preloader = document.getElementById('mvx-preloader');
  if (!preloader || preloader.classList.contains('mvx-preloader-hide')) return;
  preloader.classList.add('mvx-preloader-hide');
  window.setTimeout(() => preloader.remove(), 480);
};

window.requestAnimationFrame(() => {
  window.requestAnimationFrame(() => {
    window.setTimeout(hidePreloader, 160);
  });
});

// Safety fallback so preloader never stalls on slow devices
window.setTimeout(hidePreloader, 2600);
