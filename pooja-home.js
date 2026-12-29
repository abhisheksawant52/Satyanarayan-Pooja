const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const animatedSections = document.querySelectorAll('.detail-card, .invitation > img, .invitation > div, .contribution-copy');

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

const poojaMusic = document.getElementById('poojaMusic');
const musicToggle = document.getElementById('poojaMusicToggle');
const musicLabel = document.getElementById('poojaMusicLabel');
const musicStatus = document.getElementById('poojaMusicStatus');
const MUSIC_START_SECONDS = 27;

if (poojaMusic && musicToggle && musicLabel && musicStatus) {
  poojaMusic.volume = 0.35;

  function updateMusicButton() {
    const isPlaying = !poojaMusic.paused;
    musicToggle.setAttribute('aria-pressed', String(isPlaying));
    musicLabel.textContent = isPlaying ? 'Pause devotional music' : 'Play devotional music';
  }

  function reportAutoplayBlocked() {
    musicStatus.textContent = 'Autoplay is blocked by this browser. Press the button to start the music.';
  }

  poojaMusic.addEventListener('loadedmetadata', () => {
    if (Number.isFinite(poojaMusic.duration) && poojaMusic.duration <= MUSIC_START_SECONDS) {
      musicStatus.textContent = 'This audio track is too short to play from the selected start point.';
      musicToggle.disabled = true;
      return;
    }

    poojaMusic.currentTime = MUSIC_START_SECONDS;
    poojaMusic.play().catch(reportAutoplayBlocked);
  }, { once: true });

  poojaMusic.addEventListener('play', updateMusicButton);
  poojaMusic.addEventListener('pause', updateMusicButton);
  poojaMusic.addEventListener('error', () => {
    musicStatus.textContent = 'The music could not be loaded.';
    musicToggle.disabled = true;
  });
  poojaMusic.addEventListener('ended', () => {
    poojaMusic.currentTime = MUSIC_START_SECONDS;
    poojaMusic.play().catch(reportAutoplayBlocked);
  });

  musicToggle.addEventListener('click', async () => {
    if (!poojaMusic.paused) {
      poojaMusic.pause();
      return;
    }

    if (poojaMusic.readyState < HTMLMediaElement.HAVE_METADATA ||
        (Number.isFinite(poojaMusic.duration) && poojaMusic.duration <= MUSIC_START_SECONDS)) {
      musicStatus.textContent = 'The music is still loading. Please wait a moment.';
      return;
    }

    if (poojaMusic.currentTime < MUSIC_START_SECONDS || poojaMusic.currentTime >= poojaMusic.duration) {
      poojaMusic.currentTime = MUSIC_START_SECONDS;
    }
    try {
      await poojaMusic.play();
      musicStatus.textContent = '';
    } catch {
      reportAutoplayBlocked();
    }
  });

  poojaMusic.load();
}
