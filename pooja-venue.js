(() => {
  const view = document.getElementById('estateView');
  const select = document.getElementById('wingPicker');
  const route = document.getElementById('dinnerRoute');
  const pause = document.getElementById('estatePause');
  const info = document.getElementById('podiumInfo');
  const pin = document.getElementById('podiumPin');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const towers = [...view.querySelectorAll('[data-wing]')];
  let scene, loading = false, active = false, paused = reduced.matches, directions = false;
  let stats;
  function showWing(wing) {
    select.value = wing;
    for (const button of towers) button.setAttribute('aria-pressed', String(button.dataset.wing === wing));
    const line = document.getElementById('wingCount');
    const row = stats?.find(item => item.wing === wing);
    if (stats === null) line.textContent = 'Registration totals temporarily unavailable.';
    else if (stats) {
      const n = row?.families || 0, people = row?.people || 0;
      line.textContent = `Wing ${wing} | ${n} ${n === 1 ? 'family' : 'families'} registered | ${people} ${people === 1 ? 'person' : 'people'}`;
    }
    scene?.highlight(wing);
  }
  document.addEventListener('pooja-wings', event => {
    stats = event.detail;
    if (stats) {
      const names = [...new Set(['A', 'B', ...stats.map(row => row.wing)])].sort((a,b) => a.localeCompare(b,'en',{numeric:true}));
      const current = select.value;
      select.replaceChildren(...names.map(name => new Option('Wing ' + name,name)));
      select.value = names.includes(current) ? current : 'A';
    }
    showWing(select.value);
  });
  for (const button of towers) button.onclick = () => showWing(button.dataset.wing);
  select.onchange = () => showWing(select.value);
  showWing('A');
  pin.onclick = () => {
    info.hidden = !info.hidden;
    pin.setAttribute('aria-expanded',String(!info.hidden));
  };
  route.onclick = () => {
    directions = !directions;
    route.setAttribute('aria-pressed',String(directions));
    route.textContent = directions ? 'Hide dinner route' : 'Show dinner route';
    document.getElementById('routeText').textContent = directions
      ? 'From the 7th Floor Podium Lawn, follow the event signs to the dinner area between Wings A and B.'
      : 'Dinner is between Wings A and B.';
    document.getElementById('dinnerPin').hidden = !directions;
    info.hidden = true;
    pin.setAttribute('aria-expanded','false');
    scene?.route(directions);
  };
  function play() {
    pause.textContent = paused ? 'Play animation' : 'Pause animation';
    scene?.animate(active && !document.hidden && !paused);
  }
  pause.onclick = () => { paused = !paused; play(); };
  reduced.addEventListener?.('change', () => { paused = reduced.matches; play(); });
  document.addEventListener('visibilitychange',play);
  async function enter(visible) {
    active = visible;
    play();
    if (!active || loading) return;
    loading = true;
    try {
      const module = await import('./pooja-estate.bundle.js');
      scene = module.mount(view,showWing);
      scene.highlight(select.value);
      scene.route(directions);
      view.classList.add('ready');
      pause.hidden = false;
      play();
    } catch {
      // Keep the venue illustration and accessible HTML controls.
      view.querySelector('canvas')?.remove();
    }
  }
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => enter(entry.isIntersecting)).observe(view);
  } else enter(true);
})();
