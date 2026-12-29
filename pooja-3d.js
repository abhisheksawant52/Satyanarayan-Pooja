const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if (finePointer && !reducedMotion) {
  document.querySelectorAll('.hero-art, .contribution-art, .registration-pooja-art, .detail-card, .price-card, .registration-form, .coupon-ticket').forEach(element => {
    element.addEventListener('pointermove', event => {
      const bounds = element.getBoundingClientRect();
      const x = (event.clientX - bounds.left) / bounds.width * 2 - 1;
      const y = (event.clientY - bounds.top) / bounds.height * 2 - 1;
      const distance = Math.hypot(x, y);
      const maxAngle = element.matches('.hero-art, .contribution-art, .registration-pooja-art') ? 5 : element.matches('.detail-card') ? 4.5 : 3.5;
      const angle = Math.min(distance, 1) * maxAngle;

      element.style.setProperty('--tilt-axis', `${-y} ${x} 0`);
      element.style.setProperty('--tilt-angle', `${angle}deg`);
    });

    element.addEventListener('pointerleave', () => {
      element.style.setProperty('--tilt-axis', '0 0 1');
      element.style.setProperty('--tilt-angle', '0deg');
    });
  });

  const hero = document.querySelector('.hero');
  if (hero) {
    const shrine = hero.querySelector('.hero-art');
    const petals = [...hero.querySelectorAll('.hero-petal')];
    hero.addEventListener('pointermove', event => {
      const bounds = hero.getBoundingClientRect();
      const x = (event.clientX - bounds.left) / bounds.width * 2 - 1;
      const y = (event.clientY - bounds.top) / bounds.height * 2 - 1;
      hero.style.setProperty('--hero-glow-x', `${x * 12}px`);
      hero.style.setProperty('--hero-glow-y', `${y * 10}px`);
      if (shrine) {
        shrine.style.setProperty('--art-shift-x', `${-x * 9}px`);
        shrine.style.setProperty('--art-shift-y', `${-y * 8}px`);
      }
      petals.forEach((petal, index) => {
        const depth = index + 1;
        petal.style.setProperty('--petal-shift-x', `${x * depth * 2}px`);
        petal.style.setProperty('--petal-shift-y', `${y * depth * 1.5}px`);
      });
    });
    hero.addEventListener('pointerleave', () => {
      hero.style.setProperty('--hero-glow-x', '0px');
      hero.style.setProperty('--hero-glow-y', '0px');
      if (shrine) {
        shrine.style.setProperty('--art-shift-x', '0px');
        shrine.style.setProperty('--art-shift-y', '0px');
      }
      petals.forEach(petal => {
        petal.style.setProperty('--petal-shift-x', '0px');
        petal.style.setProperty('--petal-shift-y', '0px');
      });
    });
  }
}

if (!reducedMotion) {
  const hero = document.querySelector('.hero');
  const petals = [...document.querySelectorAll('.hero-petal')];
  let scrollFrame = 0;

  if (hero && petals.length) {
    const shrine = hero.querySelector('.hero-art');
    const updatePetalDepth = () => {
      if (scrollFrame) return;
      scrollFrame = requestAnimationFrame(() => {
        const heroTop = hero.getBoundingClientRect().top + window.scrollY;
        const scrollThroughHero = Math.max(0, Math.min(1, (window.scrollY + window.innerHeight - heroTop) / (hero.offsetHeight + window.innerHeight)));
        if (shrine) shrine.style.setProperty('--art-scroll-y', `${(-scrollThroughHero * 30).toFixed(1)}px`);
        hero.style.setProperty('--hero-glow-scroll-y', `${(scrollThroughHero * 46).toFixed(1)}px`);
        petals.forEach((petal, index) => {
          const depth = index + 1;
          petal.style.setProperty('--petal-scroll-y', `${(-scrollThroughHero * depth * 15).toFixed(1)}px`);
          petal.style.setProperty('--petal-scroll-x', `${(Math.sin(scrollThroughHero * 3 + index) * depth * 4).toFixed(1)}px`);
        });
        scrollFrame = 0;
      });
    };

    updatePetalDepth();
    window.addEventListener('scroll', updatePetalDepth, { passive: true });
    window.addEventListener('resize', updatePetalDepth, { passive: true });
  }
}
