const siteReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const siteFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
const siteScene = document.querySelector('.site-3d-atmosphere');

if (!siteReducedMotion && siteFinePointer) {
  let sceneFrame = 0;
  window.addEventListener('pointermove', event => {
    if (!siteScene || sceneFrame) return;
    sceneFrame = requestAnimationFrame(() => {
      const x = (event.clientX / Math.max(window.innerWidth, 1) - 0.5) * 2;
      const y = (event.clientY / Math.max(window.innerHeight, 1) - 0.5) * 2;
      siteScene.style.setProperty('--site-parallax-far-x', `${x * 14}px`);
      siteScene.style.setProperty('--site-parallax-far-y', `${y * 11}px`);
      siteScene.style.setProperty('--site-parallax-near-x', `${x * -22}px`);
      siteScene.style.setProperty('--site-parallax-near-y', `${y * -17}px`);
      sceneFrame = 0;
    });
  }, { passive: true });

  document.querySelectorAll('[data-site-3d-card]').forEach(card => {
    card.classList.add('site-3d-card');
    card.addEventListener('pointermove', event => {
      const bounds = card.getBoundingClientRect();
      const horizontal = (event.clientX - bounds.left) / Math.max(bounds.width, 1) - 0.5;
      const vertical = (event.clientY - bounds.top) / Math.max(bounds.height, 1) - 0.5;
      card.style.setProperty('--site-tilt-x', `${(horizontal * 3).toFixed(2)}deg`);
      card.style.setProperty('--site-tilt-y', `${(vertical * -2.5).toFixed(2)}deg`);
    }, { passive: true });
    card.addEventListener('pointerleave', () => {
      card.style.setProperty('--site-tilt-x', '0deg');
      card.style.setProperty('--site-tilt-y', '0deg');
    });
  });
}
