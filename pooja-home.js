const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const animatedSections = document.querySelectorAll('.section-heading, .detail-card, .invitation > div, .invitation-art, .contribution-copy, .price-card, .countdown-copy, .closing-copy');

if (!reducedMotion && 'IntersectionObserver' in window) {
  const revealObserver = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('is-visible');
      revealObserver.unobserve(entry.target);
    }
  }, { threshold: 0.15 });

  animatedSections.forEach(section => {
    section.classList.add('will-reveal');
    revealObserver.observe(section);
  });
}

const rangoli = document.querySelector('.event-rangoli');
if (rangoli && 'IntersectionObserver' in window) {
  const rangoliObserver = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    rangoli.classList.add('is-rangoli-visible');
    rangoliObserver.disconnect();
  }, { threshold: 0.35 });
  rangoliObserver.observe(rangoli);
} else if (rangoli) {
  rangoli.classList.add('is-rangoli-visible');
}

const glowingSections = document.querySelectorAll('.invitation, .closing-invitation');
if (glowingSections.length && 'IntersectionObserver' in window) {
  const diyaGlowObserver = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('is-lit');
      diyaGlowObserver.unobserve(entry.target);
    }
  }, { threshold: 0.3 });
  glowingSections.forEach(section => diyaGlowObserver.observe(section));
} else {
  glowingSections.forEach(section => section.classList.add('is-lit'));
}
