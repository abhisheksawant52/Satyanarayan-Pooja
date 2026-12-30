(() => {
  const tray = document.getElementById('aartiTray');
  const guide = document.getElementById('guideAarti');
  let frame, start, pointer, visible = true, scene;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  function place(x, y) {
    tray.style.left = Math.max(20, Math.min(80,x)) + '%';
    tray.style.top = Math.max(46, Math.min(86,y)) + '%';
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
      place(50,86);
      stop();
      return;
    }
    const angle = turn * Math.PI * 2;
    place(50 - 28 * Math.sin(angle), 66 + 20 * Math.cos(angle));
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
  const litKey = key + '-confirmed-v3';
  let visitor, lit = false, syncing = false, requestNumber = 0;
  try {
    visitor = localStorage.getItem(key);
    lit = Boolean(visitor && localStorage.getItem(litKey) === visitor);
  } catch {}
  if (lit) showLit();
  window.addEventListener('storage', event => {
    if (event.key === litKey && event.newValue) showLit();
  });

  function newId() {
    if (crypto.randomUUID) return crypto.randomUUID();
    const bytes = crypto.getRandomValues(new Uint8Array(16));
    bytes[6] = (bytes[6] & 15) | 64;
    bytes[8] = (bytes[8] & 63) | 128;
    return Array.from(bytes, x => x.toString(16).padStart(2,'0')).join('').replace(/^(.{8})(.{4})(.{4})(.{4})/,'$1-$2-$3-$4-');
  }

  // Both counters use a stable browser identifier in separate tables.
  function visitorId() {
    visitor ||= newId();
    try {
      visitor = localStorage.getItem(key) || visitor;
      localStorage.setItem(key, visitor);
    } catch {}
    return visitor;
  }
  function showLit(ignite = false) {
    button.parentElement.classList.toggle('igniting', ignite && !lit);
    lit = true;
    button.parentElement.classList.add('lit');
    button.textContent = 'Diya lit';
    button.disabled = true;
    notice.textContent = 'Thank you! Your diya is lit. Each browser can light one diya for this celebration.';
  }

  async function sync(light = false) {
    if (syncing || (light && lit)) return;
    const current = ++requestNumber;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10000);
    try {
      const options = {cache:'no-store',signal:controller.signal};
      if (light) {
        syncing = true;
        button.disabled = true;
        button.textContent = 'Lighting...';
        Object.assign(options,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({visitor:visitorId()})});
      }
      const response = await fetch('/api/pooja-public-status?view=diyas',options);
      if (!response.ok) throw new Error();
      const data = await response.json();
      if (current !== requestNumber) return;
      if (!Number.isSafeInteger(data.count) || data.count < (light ? 1 : 0)) throw new Error();
      count.textContent = data.count.toLocaleString('en-IN');
      if (light) {
        try { localStorage.setItem(litKey,visitor); } catch {}
        showLit(true);
      } else if (data.count === 0 && lit) {
        try { localStorage.removeItem(litKey); } catch {}
        lit = false;
        button.parentElement.classList.remove('lit', 'igniting');
        button.textContent = 'Light a diya';
        button.disabled = false;
        notice.textContent = 'One diya per browser for this celebration.';
      } else if (!lit && button.textContent !== 'Retry lighting') {
        notice.textContent = 'One diya per browser for this celebration.';
      }
    } catch {
      if (current !== requestNumber || lit) return;
      if (light) {
        button.textContent = 'Retry lighting';
        notice.textContent = 'Lighting is unconfirmed. Retry without counting your diya twice.';
      } else notice.textContent = 'Live updates unavailable. Reconnecting...';
    } finally {
      clearTimeout(timeout);
      if (light) {
        syncing = false;
        button.disabled = lit;
      }
    }
  }
  button.onclick = () => sync(true);
  const flowerLayer = document.getElementById('flowerLayer');
  const flowerNotice = document.getElementById('flowerNotice');
  const flowerCount = document.getElementById('flowerCount');
  const choices = [...document.querySelectorAll('#flowerChoices button')];
  let flowerTotal = -1;
  let flowerBusy = false;
  let flowerOffline = false;

  function offer(kind) {
    const group = document.createElement('div');
    group.dataset.flower = kind;
    const flower = document.createElement('i');
    flower.className = 'altar-flower';
    flower.style.setProperty('--landing', {rose:'19%',lotus:'79%',marigold:'29%'}[kind]);
    group.append(flower);
    if (!reduced.matches) {
      for (let i=0; i<32; i++) {
        const petal = document.createElement('span');
        petal.className = 'falling-petal';
        petal.style.setProperty('--x', Math.random()*98 + '%');
        petal.style.setProperty('--delay', Math.random()*.9 + 's');
        petal.style.setProperty('--duration', 1.5 + Math.random()*1.2 + 's');
        petal.addEventListener('animationend', () => petal.remove(), {once:true});
        group.append(petal);
      }
    }
    flowerLayer.querySelector('[data-flower="' + kind + '"]')?.remove();
    flowerLayer.append(group);
  }

  async function syncFlowers(choice) {
    if (flowerBusy) return;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(),10000);
    try {
      const options = {cache:'no-store',signal:controller.signal};
      if (choice) {
        flowerBusy = true;
        choices.forEach(item => item.disabled = true);
        offer(choice.dataset.flower);
        flowerNotice.textContent = 'Offering your flower...';
        options.method = 'POST';
        options.headers = {'Content-Type':'application/json'};
        options.body = JSON.stringify({visitor:visitorId(),flower:choice.dataset.flower});
      }
      const response = await fetch('/api/pooja-public-status?view=flowers',options);
      if (!response.ok) throw new Error();
      const data = await response.json();
      if (!Number.isSafeInteger(data.count) || data.count < 0) throw new Error();
      flowerTotal = Math.max(flowerTotal,data.count);
      flowerCount.textContent = flowerTotal.toLocaleString('en-IN');
      if (choice) {
        choice.classList.add('offered');
        flowerNotice.textContent = choice.textContent + ' offered. Each flower counts once per browser.';
      } else if (flowerOffline && !flowerBusy) {
        flowerNotice.textContent = 'Community count connected. Tap a flower to offer it.';
      }
      flowerOffline = false;
    } catch {
      if (choice) flowerNotice.textContent = 'Flower offered here. Tap again to retry the community count.';
      else if (!flowerBusy) {
        flowerOffline = true;
        flowerNotice.textContent = 'Live flower count unavailable. Reconnecting...';
      }
    } finally {
      clearTimeout(timer);
      if (choice) {
        choices.forEach(item => item.disabled = false);
        flowerBusy = false;
      }
    }
  }
  for (const choice of choices) choice.onclick = () => syncFlowers(choice);

  let loading = false;
  function refresh() {
    const active = visible && !document.hidden;
    if (!active) stop();
    scene?.active(active);
    if (!active) return;
    sync();
    syncFlowers();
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
  setInterval(() => {
    if (!visible || document.hidden) return;
    if (!syncing) sync();
    syncFlowers();
  }, 15000);
})();

// Layer thin, widening ribbons along a rising plume. Each bend travels
// upward from the ember, fading as it mixes with the surrounding air.
(() => {
  const canvas = document.getElementById('mandirIncense');
  const ctx = canvas?.getContext('2d');
  if (!ctx) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let visible = !('IntersectionObserver' in window);
  let frame, last = -Infinity;

  function incense(x, side, time) {
    const tip = x + side * 9;
    ctx.beginPath();
    ctx.moveTo(x, 470);
    ctx.lineTo(tip, 407);
    ctx.strokeStyle = '#e0ad6e';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    const glow = ctx.createRadialGradient(tip,407,0,tip,407,8);
    glow.addColorStop(0,'#fff7ad');
    glow.addColorStop(.22,'#ff6617');
    glow.addColorStop(1,'#ff470000');
    ctx.fillStyle = glow;
    ctx.fillRect(tip-8,399,16,16);
    const mist = ctx.createLinearGradient(0,407,0,135);
    mist.addColorStop(0,'#ffefd39c');
    mist.addColorStop(.24,'#fff6e15e');
    mist.addColorStop(.58,'#fbecdc38');
    mist.addColorStop(1,'#fff7ef00');
    ctx.fillStyle = mist;
    for (let layer=0; layer<8; layer++) {
      ctx.beginPath();
      for (let step=0; step<=160; step++) {
        const u = step <= 80 ? step/80 : (160-step)/80;
        const phase = time - u*6.5 + side*2;
        const wave = Math.sin(phase*1.35) + .42*Math.sin(phase*3.1 + u*4);
        const curl = Math.sin(phase*2.1 + layer*.39);
        const center = tip + side*u*(16 + 21*wave) + u*12*curl;
        const width = .45 + u*(layer+1)*(1.3+.55*Math.sin(phase*3));
        ctx.lineTo(center + (step<=80 ? width : -width),407-272*u+u*7*curl);
      }
      ctx.globalAlpha = .15 - layer*.014;
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  function draw(ms) {
    if (ms-last >= 50) {
      last = ms;
      ctx.clearRect(0,0,540,540);
      incense(66,1,ms/1000);
      incense(474,-1,ms/1150);
    }
    if (!reduced.matches) frame = requestAnimationFrame(draw);
  }
  function update() {
    cancelAnimationFrame(frame);
    last = -Infinity;
    if (visible && !document.hidden) draw(performance.now());
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([item]) => {
      visible = item.isIntersecting;
      update();
    }).observe(canvas);
  } else update();
  reduced.addEventListener?.('change',update);
  document.addEventListener('visibilitychange',update);
})();
