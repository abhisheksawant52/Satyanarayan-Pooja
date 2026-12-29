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

const countdownValue = document.getElementById('eventCountdownValue');
const countdownLabel = document.getElementById('eventCountdownLabel');
if (countdownValue && countdownLabel) {
  const eventDay = Date.UTC(2027, 0, 26);
  const indiaDate = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Kolkata',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });

  function updateEventCountdown() {
    const dateParts = Object.fromEntries(indiaDate.formatToParts(new Date())
      .filter(part => part.type !== 'literal')
      .map(part => [part.type, Number(part.value)]));
    const today = Date.UTC(dateParts.year, dateParts.month - 1, dateParts.day);
    const daysRemaining = Math.round((eventDay - today) / 86400000);

    if (daysRemaining < 0) {
      countdownValue.textContent = '—';
      countdownLabel.textContent = 'event day has passed';
    } else if (daysRemaining === 0) {
      countdownValue.textContent = 'TODAY';
      countdownLabel.textContent = 'pooja day';
    } else {
      countdownValue.textContent = String(daysRemaining);
      countdownLabel.textContent = daysRemaining === 1 ? 'day to go' : 'days to go';
    }
  }

  updateEventCountdown();
  window.setInterval(updateEventCountdown, 60000);
}
