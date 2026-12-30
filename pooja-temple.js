(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const entry = document.getElementById('templeEntry');
  let visited = false;
  try { visited = sessionStorage.getItem('temple-entry-2027') === 'seen'; } catch {}
  if (!visited && !location.hash && !reduced.matches && entry.showModal) {
    const doors = new Image();
    doors.onload = () => {
      if (entry.open) entry.classList.add('doors-ready');
    };
    doors.src = 'pooja-renders/temple-doors.webp';
    entry.showModal();
    entry.querySelector('button').onclick = () => entry.close();
    setTimeout(() => entry.close(), 2650);
    try { sessionStorage.setItem('temple-entry-2027', 'seen'); } catch {}
  }

  const invite = document.querySelector('.gold-invite');
  const lotus = invite.querySelector('.bloom');
  if (!reduced.matches && 'IntersectionObserver' in window) {
    lotus.classList.add('bud');
    const observer = new IntersectionObserver(entries => {
      if (entries.some(item => item.isIntersecting)) {
        lotus.classList.remove('bud');
        observer.disconnect();
      }
    }, { threshold:0.45 });
    observer.observe(lotus);
  }

  invite.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || reduced.matches) return;
    const box = invite.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width;
    const y = (event.clientY - box.top) / box.height;
    invite.style.setProperty('--yaw', (x - .5) * 9 + 'deg');
    invite.style.setProperty('--pitch', (.5 - y) * 11 + 'deg');
    invite.style.setProperty('--shine', x * 100 + '%');
  });
  invite.addEventListener('pointerleave', () => {
    for (const key of ['--yaw','--pitch','--shine']) invite.style.removeProperty(key);
  });

  const bell = document.getElementById('ringBell');
  let audio;
  let last = -Infinity;
  bell.addEventListener('click', async () => {
    if (performance.now() - last < 700) return;
    last = performance.now();
    bell.classList.remove('swing');
    void bell.offsetWidth;
    bell.classList.add('swing');
    try {
      const Context = window.AudioContext || window.webkitAudioContext;
      audio ||= new Context();
      await audio.resume();
      const start = audio.currentTime;
      // Inharmonic resonances of one bronze strike, with shorter upper partials.
      for (const [hz, level, decay] of [[465,.085,3.6],[468,.04,3],[965,.052,2.7],[1324,.038,2],[1947,.024,1.3],[3150,.012,.35],[5100,.008,.09]]) {
        const tone = audio.createOscillator();
        const envelope = audio.createGain();
        tone.frequency.value = hz;
        envelope.gain.setValueAtTime(0,start);
        envelope.gain.linearRampToValueAtTime(level,start+.005);
        envelope.gain.exponentialRampToValueAtTime(.00001,start+decay);
        tone.connect(envelope).connect(audio.destination);
        tone.start(start);
        tone.stop(start+decay);
      }
    } catch {
      bell.setAttribute('aria-label','Temple bell. Sound unavailable on this device.');
    }
  });
})();
