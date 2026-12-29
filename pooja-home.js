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

const invitationSection = document.querySelector('.invitation');
if (invitationSection && 'IntersectionObserver' in window) {
  const diyaGlowObserver = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    invitationSection.classList.add('is-lit');
    diyaGlowObserver.disconnect();
  }, { threshold: 0.3 });
  diyaGlowObserver.observe(invitationSection);
} else if (invitationSection) {
  invitationSection.classList.add('is-lit');
}
