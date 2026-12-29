const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if (finePointer && !reducedMotion) {
  document.querySelectorAll('.hero-art, .invitation-art, .detail-card, .price-card, .registration-form, .coupon-ticket').forEach(element => {
    element.addEventListener('pointermove', event => {
      const bounds = element.getBoundingClientRect();
      const x = (event.clientX - bounds.left) / bounds.width * 2 - 1;
      const y = (event.clientY - bounds.top) / bounds.height * 2 - 1;
      const distance = Math.hypot(x, y);
      const angle = Math.min(distance, 1) * (element.matches('.hero-art, .invitation-art') ? 5 : 3.5);

      element.style.setProperty('--tilt-axis', `${-y} ${x} 0`);
      element.style.setProperty('--tilt-angle', `${angle}deg`);
    });

    element.addEventListener('pointerleave', () => {
      element.style.setProperty('--tilt-axis', '0 0 1');
      element.style.setProperty('--tilt-angle', '0deg');
    });
  });
}
