const siteMusic = document.getElementById('siteMusic');

if (siteMusic) {
  const currentTimeKey = 'godrejNestSiteMusicTime';
  const enabledKey = 'godrejNestSiteMusicEnabled';
  const mobilePlayback = window.matchMedia('(pointer: coarse)').matches;
  let startPointSet = false;
  let playbackRequested = false;
  let lastSavedAt = 0;

  function readSessionValue(key) {
    try {
      return window.sessionStorage.getItem(key);
    } catch {
      return null;
    }
  }

  function writeSessionValue(key, value) {
    try {
      window.sessionStorage.setItem(key, String(value));
    } catch {
      // Playback continues even when session storage is unavailable.
    }
  }

  const wasEnabled = readSessionValue(enabledKey) === 'true';
  siteMusic.muted = mobilePlayback && !wasEnabled;
  siteMusic.volume = 0.35;

  function savePlaybackPosition() {
    if (!Number.isFinite(siteMusic.currentTime)) return;
    writeSessionValue(currentTimeKey, siteMusic.currentTime);
  }

  function removeGestureListeners() {
    window.removeEventListener('pointerdown', enableMusicAfterGesture, true);
    window.removeEventListener('touchstart', enableMusicAfterGesture, true);
    window.removeEventListener('touchend', enableMusicAfterGesture, true);
    window.removeEventListener('click', enableMusicAfterGesture, true);
    window.removeEventListener('keydown', enableMusicAfterGesture, true);
  }

  function playbackFailed(error) {
    playbackRequested = false;
    if (error.name !== 'NotAllowedError') console.error('Could not play the devotional background music.', error);
  }

  function startMusic() {
    if (siteMusic.readyState >= HTMLMediaElement.HAVE_METADATA && !startPointSet) {
      const savedTime = Number(readSessionValue(currentTimeKey));
      siteMusic.currentTime = Number.isFinite(savedTime) && savedTime >= 0 && savedTime < siteMusic.duration - 2
        ? savedTime
        : 0;
      startPointSet = true;
    }
    if (playbackRequested && !siteMusic.paused) return;

    playbackRequested = true;
    siteMusic.play().then(() => {
      if (!siteMusic.muted) removeGestureListeners();
    }).catch(playbackFailed);
  }

  function enableMusicAfterGesture(event) {
    if (event?.target?.closest?.('#ringBell, .skip-ceremony')) return;
    if (mobilePlayback) {
      siteMusic.muted = false;
      writeSessionValue(enabledKey, true);
    }
    if (!siteMusic.paused) {
      removeGestureListeners();
      return;
    }
    startMusic();
  }

  window.addEventListener('pointerdown', enableMusicAfterGesture, { capture: true, passive: true });
  window.addEventListener('touchstart', enableMusicAfterGesture, { capture: true, passive: true });
  window.addEventListener('touchend', enableMusicAfterGesture, { capture: true, passive: true });
  window.addEventListener('click', enableMusicAfterGesture, true);
  window.addEventListener('keydown', enableMusicAfterGesture, true);

  siteMusic.addEventListener('loadedmetadata', startMusic, { once: true });
  siteMusic.addEventListener('error', () => console.error('The devotional background music could not be loaded.', siteMusic.error));
  siteMusic.addEventListener('timeupdate', () => {
    const now = Date.now();
    if (now - lastSavedAt < 2000) return;
    lastSavedAt = now;
    savePlaybackPosition();
  });
  siteMusic.addEventListener('ended', () => {
    siteMusic.currentTime = 0;
    startPointSet = true;
    playbackRequested = false;
    startMusic();
  });
  window.addEventListener('pagehide', savePlaybackPosition);

  if (siteMusic.readyState >= HTMLMediaElement.HAVE_METADATA) startMusic();
  else siteMusic.load();
}
