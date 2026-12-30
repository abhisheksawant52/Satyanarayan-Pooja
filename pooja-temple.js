(() => {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const entry = document.getElementById('templeEntry');
  const replay = document.getElementById('replayEntry');
  const canvas = document.getElementById('omParticles');
  let timer, frame, sequence = 0;

  function formOm() {
    const ctx = canvas.getContext('2d', {willReadFrequently:true});
    if (!ctx) return;
    const size = canvas.width;
    const mid = size / 2;
    ctx.clearRect(0,0,size,size);
    ctx.font = 'bold 440px "Nirmala UI", "Kohinoor Devanagari", "Noto Sans Devanagari", sans-serif';
    const om = '\u0950';
    const metrics = ctx.measureText(om);
    const x = mid + (metrics.actualBoundingBoxLeft - metrics.actualBoundingBoxRight)/2;
    const y = mid + (metrics.actualBoundingBoxAscent - metrics.actualBoundingBoxDescent)/2;
    ctx.fillStyle = '#fff0a4';
    ctx.fillText(om,x,y);
    const mask = ctx.getImageData(0,0,size,size).data;
    ctx.clearRect(0,0,size,size);
    const dots = [];
    const spacing = innerWidth < 600 ? 6 : 5;
    for (let py=0; py<size; py+=spacing) {
      for (let px=0; px<size; px+=spacing) {
        if (mask[4*(py*size+px)+3] < 100) continue;
        dots.push({ x:px+Math.random()*2, y:py+Math.random()*2,
          angle:Math.random()*Math.PI*2, radius:110+Math.random()*224,
          delay:Math.random()*.35, depth:Math.random() });
      }
    }
    const start = performance.now();
    function draw(now) {
      if (!entry.open || reduced.matches) return;
      const t = (now-start)/1000;
      ctx.clearRect(0,0,size,size);
      ctx.globalAlpha = Math.max(0,Math.min(1,(t-1)*4));
      ctx.fillStyle = '#ffba37';
      ctx.shadowColor = '#ff9a00';
      ctx.shadowBlur = 22;
      ctx.fillText(om,x,y);
      ctx.shadowBlur = 0;
      for (const dot of dots) {
        const remaining = Math.min(1,Math.max(0,1-(t-dot.delay)/1.02)) ** 2;
        const angle = dot.angle + remaining*2.4;
        const radius = remaining*dot.radius;
        const width = 2 + dot.depth*3;
        ctx.globalAlpha = .76 + .24*Math.sin(9*t+dot.angle);
        ctx.fillStyle = dot.depth > .55 ? '#fff9c6' : '#ffce55';
        ctx.fillRect(dot.x*(1-remaining)+mid*remaining+Math.cos(angle)*radius,
          dot.y*(1-remaining)+mid*remaining+Math.sin(angle)*radius,width,width);
      }
      ctx.globalAlpha = 1;
      if (t < 1.9) frame = requestAnimationFrame(draw);
    }
    draw(start);
  }

  function playEntry() {
    if (entry.open || reduced.matches || !entry.showModal) return;
    const run = ++sequence;
    clearTimeout(timer);
    cancelAnimationFrame(frame);
    entry.classList.remove('doors-ready','om-ready');
    entry.showModal();
    const doors = new Image();
    timer = setTimeout(() => entry.close(), 4500);
    doors.onerror = () => { if (run === sequence) entry.close(); };
    doors.onload = () => {
      if (run !== sequence || !entry.open) return;
      clearTimeout(timer);
      const openDoors = () => {
        if (run !== sequence || !entry.open) return;
        entry.classList.add('doors-ready');
        timer = setTimeout(() => entry.close(), 3650);
      };
      timer = setTimeout(openDoors, 1780);
      entry.classList.add('om-ready');
      formOm();
    };
    doors.src = 'pooja-renders/temple-doors.webp';
  }
  entry.addEventListener('close', () => {
    if (entry.open) return;
    sequence++;
    clearTimeout(timer);
    cancelAnimationFrame(frame);
  });
  reduced.addEventListener?.('change', () => {
    replay.hidden = reduced.matches || !entry.showModal;
    if (reduced.matches && entry.open) entry.close();
  });
  entry.querySelector('button').onclick = () => entry.close();
  replay.hidden = !entry.showModal || reduced.matches;
  replay.addEventListener('click', playEntry);
  if (!location.hash || performance.getEntriesByType?.('navigation')[0]?.type === 'reload') playEntry();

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
