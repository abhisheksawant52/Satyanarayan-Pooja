(() => {
  const tray = document.getElementById('aartiTray');
  const guide = document.getElementById('guideAarti');
  let frame, start, pointer, visible = true, scene;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  function place(x, y) {
    tray.style.left = Math.max(20, Math.min(80,x)) + '%';
    tray.style.top = Math.max(16, Math.min(82,y)) + '%';
    scene?.tilt((x - 50) / 30);
  }
  function stop() {
    cancelAnimationFrame(frame);
    guide.textContent = 'Start aarti';
    guide.setAttribute('aria-pressed', 'false');
    start = undefined;
  }
  function circle(time) {
    start ??= time;
    const turn = (time - start) / (reduced.matches ? 8500 : 5000);
    if (turn >= 3) {
      place(50,78);
      stop();
      return;
    }
    const angle = turn * Math.PI * 2;
    place(50 - 28 * Math.sin(angle), 49 + 29 * Math.cos(angle));
    frame = requestAnimationFrame(circle);
  }
  guide.onclick = () => {
    if (guide.getAttribute('aria-pressed') === 'true') return stop();
    guide.setAttribute('aria-pressed','true');
    guide.textContent = 'Stop aarti';
    frame = requestAnimationFrame(circle);
  };
  tray.onpointerdown = event => {
    if (!event.isPrimary) return;
    stop();
    pointer = event.pointerId;
    tray.setPointerCapture(pointer);
  };
  tray.onpointermove = event => {
    if (pointer !== event.pointerId) return;
    const box = tray.parentElement.getBoundingClientRect();
    place((event.clientX-box.left)*100/box.width, (event.clientY-box.top)*100/box.height);
  };
  tray.onlostpointercapture = () => { pointer = undefined; };

  const button = document.getElementById('lightDiya');
  const notice = document.getElementById('diyaNotice');
  const count = document.getElementById('diyaCount');
  const key = 'gn-pooja-diya-2027';
  let visitor, lit = false, syncing = false, total = -1;
  try {
    visitor = localStorage.getItem(key);
    lit = Boolean(visitor && localStorage.getItem(key + '-lit') === visitor);
  } catch {}
  function glow() {
    button.parentElement.classList.add('lit');
    button.textContent = 'Diya lit';
    button.disabled = true;
    notice.textContent = 'Your diya is part of the community celebration.';
  }
  if (lit) glow();

  async function sync(light = false) {
    if (light && (syncing || lit)) return;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    try {
      const options = {cache:'no-store',signal:controller.signal};
      if (light) {
        syncing = true;
        button.disabled = true;
        button.textContent = 'Lighting...';
        if (!visitor) {
          const bytes = crypto.getRandomValues(new Uint8Array(16));
          bytes[6] = (bytes[6] & 15) | 64;
          bytes[8] = (bytes[8] & 63) | 128;
          visitor = Array.from(bytes, x => x.toString(16).padStart(2,'0')).join('').replace(/^(.{8})(.{4})(.{4})(.{4})/,'$1-$2-$3-$4-');
        }
        try {
          visitor = localStorage.getItem(key) || visitor;
          localStorage.setItem(key, visitor);
        } catch {}
        Object.assign(options,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({visitor})});
      }
      const response = await fetch('/api/pooja-public-status?view=diyas',options);
      if (!response.ok) throw new Error();
      const data = await response.json();
      if (!Number.isSafeInteger(data.count) || data.count < 0) throw new Error();
      total = Math.max(total,data.count);
      count.textContent = total.toLocaleString('en-IN');
      if (light) {
        lit = true;
        try { localStorage.setItem(key + '-lit',visitor); } catch {}
        glow();
      } else if (lit) glow();
      else if (!syncing && !button.parentElement.classList.contains('lit')) notice.textContent = 'One diya per browser for this celebration.';
    } catch {
      if (light) {
        button.parentElement.classList.add('lit');
        button.disabled = false;
        button.textContent = 'Try again';
        notice.textContent = 'Your diya is lit here. Retry to confirm it in the community count.';
      } else if (!syncing && !button.parentElement.classList.contains('lit')) {
        notice.textContent = 'Live updates unavailable. Reconnecting...';
      }
    } finally {
      clearTimeout(timeout);
      if (light) syncing = false;
    }
  }
  button.onclick = () => sync(true);
  let loading = false;
  function refresh() {
    const active = visible && !document.hidden;
    if (!active) stop();
    scene?.active(active);
    if (!active) return;
    sync();
    if (!loading) {
      loading = true;
      import('./pooja-thali.bundle.js').then(module => {
        scene = module.mount(tray, reduced);
        scene.active(visible && !document.hidden);
      }).catch(() => tray.classList.remove('rendering'));
    }
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      refresh();
    }).observe(tray.parentElement);
  } else refresh();
  document.addEventListener('visibilitychange',refresh);
  setInterval(() => { if (visible && !document.hidden && !syncing) sync(); }, 15000);
})();
