const homeReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const animatedSections = document.querySelectorAll('.section-heading, .detail-card, .contribution-copy, .price-card, .countdown-copy, .closing-copy');

if (!homeReducedMotion && 'IntersectionObserver' in window) {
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

const venueMarker = document.querySelector('.venue-floor-marker');
const venueMapDetails = document.getElementById('venueMapInfo');
if (venueMarker && venueMapDetails) {
  venueMarker.addEventListener('click', () => {
    const expanded = venueMarker.getAttribute('aria-expanded') === 'true';
    venueMarker.setAttribute('aria-expanded', String(!expanded));
    venueMapDetails.hidden = expanded;
    venueMarker.classList.toggle('is-open', !expanded);
  });
  venueMarker.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || venueMapDetails.hidden) return;
    venueMapDetails.hidden = true;
    venueMarker.setAttribute('aria-expanded', 'false');
    venueMarker.classList.remove('is-open');
  });
}

const glowingSections = document.querySelectorAll('.closing-invitation');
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
