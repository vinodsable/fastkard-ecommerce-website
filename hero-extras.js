/* ==========================================================================
   FASTKARD EXTRAS — paste at the VERY END of script.js (after the last `})();`)
   Self-contained: it does not use or change any existing variable.
   It builds the hero floaters with JS, so index.html needs NO changes.
   ========================================================================== */
(() => {
  'use strict';

  const hero = document.querySelector('.hero-section');
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 1. Hero floating products, badges, particles ---------- */
  if (hero) {
    const fx = document.createElement('div');
    fx.className = 'fk-hero-fx';
    fx.setAttribute('aria-hidden', 'true');

    // Change the file names/positions here if you want different products.
    // A missing image is removed automatically (no broken-image icon).
    const floaters = [
      { cls: 'fk-f-shoes',     src: 'images/shoes.jpg',      x: '73%', y: '30%', size: 'clamp(130px, 17vw, 240px)', rot: '6deg',  dur: '6.5s', delay: '0s',    pop: '.6s', depth: 36 },
      { cls: 'fk-f-headphone', src: 'images/headphone.jpg',  x: '55%', y: '8%',  size: 'clamp(110px, 14vw, 190px)', rot: '-7deg', dur: '7s',   delay: '-2s',   pop: '.8s', depth: 24 },
      { cls: 'fk-f-watch',     src: 'images/smartwatch.jpg', x: '54%', y: '58%', size: 'clamp(100px, 12vw, 165px)', rot: '5deg',  dur: '5.5s', delay: '-1s',   pop: '1s',  depth: 18 },
      { cls: 'fk-f-speaker',   src: 'images/speaker.jpg',    x: '84%', y: '6%',  size: 'clamp(80px, 9vw, 125px)',   rot: '-5deg', dur: '6s',   delay: '-3.5s', pop: '1.2s', depth: 14 }
    ];

    const glow = document.createElement('div');
    glow.className = 'fk-glow';
    fx.append(glow);

    [
      { size: 'clamp(260px, 30vw, 420px)', x: '62%', y: '-8%', spin: '50s' },
      { size: 'clamp(160px, 18vw, 260px)', x: '44%', y: '64%', spin: '38s' }
    ].forEach((r) => {
      const ring = document.createElement('div');
      ring.className = 'fk-ring';
      ring.style.cssText = `width:${r.size};aspect-ratio:1;left:${r.x};top:${r.y};--spin:${r.spin}`;
      fx.append(ring);
    });

    floaters.forEach((f) => {
      const wrap = document.createElement('div');
      wrap.className = `fk-float ${f.cls}`;
      wrap.style.cssText = `--x:${f.x};--y:${f.y};--size:${f.size};--rot:${f.rot};--dur:${f.dur};--delay:${f.delay};--pop:${f.pop};--depth:${f.depth}`;

      const inner = document.createElement('div');
      inner.className = 'fk-float-inner';

      const img = new Image();
      img.alt = '';
      img.decoding = 'async';
      img.addEventListener('error', () => wrap.remove(), { once: true });
      img.src = f.src;

      inner.append(img);
      wrap.append(inner);
      fx.append(wrap);
    });

    // Discount badge (edit the text freely)
    const discount = document.createElement('div');
    discount.className = 'fk-badge fk-badge-discount fk-bob';
    discount.style.cssText = '--x:69.5%;--y:12%;--pop:1.1s';
    discount.innerHTML = '<span>20%<small>OFF</small></span>';
    fx.append(discount);

    // Animated cart badge with a "+1" popping up
    const cart = document.createElement('div');
    cart.className = 'fk-badge fk-badge-cart fk-bob';
    cart.style.cssText = '--x:80%;--y:76%;--pop:1.3s';
    cart.innerHTML = '<i class="fa-solid fa-cart-shopping"></i><span class="fk-plus">+1</span>';
    fx.append(cart);

    // Glowing particles
    if (!reduce) {
      const count = window.innerWidth < 700 ? 8 : 16;
      for (let i = 0; i < count; i += 1) {
        const spark = document.createElement('span');
        spark.className = 'fk-spark';
        const size = 3 + Math.random() * 5;
        spark.style.cssText = [
          `--l:${(Math.random() * 100).toFixed(1)}%`,
          `--s:${size.toFixed(1)}px`,
          `--c:${Math.random() > 0.35 ? 'var(--accent)' : 'var(--secondary)'}`,
          `--d:${(7 + Math.random() * 8).toFixed(1)}s`,
          `--dl:${(-Math.random() * 12).toFixed(1)}s`,
          `--dx:${(Math.random() * 80 - 40).toFixed(0)}px`
        ].join(';');
        fx.append(spark);
      }
    }

    hero.append(fx);

    // Pause the looping animations while the hero is off-screen (performance)
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => {
        fx.classList.toggle('is-paused', !entry.isIntersecting);
      }, { threshold: 0 }).observe(hero);
    }

    // Desktop only: floaters drift gently with the mouse
    if (!reduce && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
      let frame = 0;
      hero.addEventListener('pointermove', (event) => {
        if (frame) return;
        frame = requestAnimationFrame(() => {
          frame = 0;
          const r = hero.getBoundingClientRect();
          fx.style.setProperty('--fx-x', ((event.clientX - r.left) / r.width - 0.5).toFixed(3));
          fx.style.setProperty('--fx-y', ((event.clientY - r.top) / r.height - 0.5).toFixed(3));
        });
      });
      hero.addEventListener('pointerleave', () => {
        fx.style.setProperty('--fx-x', 0);
        fx.style.setProperty('--fx-y', 0);
      });
    }
  }

  /* ---------- 2. Soft fade-in for category card images ---------- */
  document.querySelectorAll('.card img').forEach((img) => {
    const ready = () => img.classList.add('is-ready');
    if (img.complete) ready();
    else {
      img.addEventListener('load', ready, { once: true });
      img.addEventListener('error', ready, { once: true });
    }
  });
})();
