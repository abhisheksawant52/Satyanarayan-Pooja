const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const animatedSections = document.querySelectorAll('.section-heading, .detail-card, .invitation > div, .invitation-art, .contribution-copy, .price-card');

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

const poojaMusic = document.getElementById('poojaMusic');
const MUSIC_START_SECONDS = 0;

if (poojaMusic) {
  const mobilePlayback = window.matchMedia('(pointer: coarse)').matches;
  poojaMusic.muted = mobilePlayback;
  poojaMusic.volume = 0.35;
  let startPointSet = false;
  let playbackRequested = false;

  function removeMusicGestureListeners() {
    window.removeEventListener('pointerdown', retryMusicFromGesture, true);
    window.removeEventListener('touchstart', retryMusicFromGesture, true);
    window.removeEventListener('touchend', retryMusicFromGesture, true);
    window.removeEventListener('click', retryMusicFromGesture, true);
    window.removeEventListener('keydown', retryMusicFromGesture, true);
  }

  function reportPlaybackFailure(error) {
    if (error.name === 'NotAllowedError') {
      console.info('Background music autoplay was blocked by the browser.');
      playbackRequested = false;
      return;
    }

    console.error('Could not play the devotional background music.', error);
    playbackRequested = false;
  }

  function retryMusicFromGesture() {
    if (mobilePlayback) poojaMusic.muted = false;
    if (!poojaMusic.paused) {
      removeMusicGestureListeners();
      return;
    }
    startMusic();
  }

  function startMusic() {
    if (Number.isFinite(poojaMusic.duration) && poojaMusic.duration <= MUSIC_START_SECONDS) {
      console.error('The devotional background music is too short to play from the selected start point.');
      return;
    }

    if (poojaMusic.readyState >= HTMLMediaElement.HAVE_METADATA && !startPointSet) {
      poojaMusic.currentTime = MUSIC_START_SECONDS;
      startPointSet = true;
    }
    if (playbackRequested && !poojaMusic.paused) return;

    playbackRequested = true;
    poojaMusic.play().then(() => {
      if (!poojaMusic.muted) removeMusicGestureListeners();
    }).catch(reportPlaybackFailure);
  }

  window.addEventListener('pointerdown', retryMusicFromGesture, { capture: true, passive: true });
  window.addEventListener('touchstart', retryMusicFromGesture, { capture: true, passive: true });
  window.addEventListener('touchend', retryMusicFromGesture, { capture: true, passive: true });
  window.addEventListener('click', retryMusicFromGesture, true);
  window.addEventListener('keydown', retryMusicFromGesture, true);

  const musicMetadataReady = poojaMusic.readyState >= HTMLMediaElement.HAVE_METADATA;
  if (!musicMetadataReady) {
    poojaMusic.addEventListener('loadedmetadata', startMusic, { once: true });
  }

  poojaMusic.addEventListener('error', () => {
    console.error('The devotional background music could not be loaded.', poojaMusic.error);
  });
  poojaMusic.addEventListener('ended', () => {
    poojaMusic.currentTime = MUSIC_START_SECONDS;
    startPointSet = true;
    playbackRequested = false;
    startMusic();
  });

  if (musicMetadataReady) {
    startMusic();
  } else {
    poojaMusic.load();
  }
}
