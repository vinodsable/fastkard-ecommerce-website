/* ==========================================================================
   FastKard — script.js
   Works with the existing index.html. Features that need extra HTML
   (add-to-cart buttons) are wired up through event delegation, so they
   start working as soon as you add the buttons.
   ========================================================================== */
(() => {
  'use strict';

  /* ---------- Helpers ---------- */
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const scrollBehavior = reduceMotion ? 'auto' : 'smooth';

  const storage = {
    get(key, fallback) {
      try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
      } catch { return fallback; }
    },
    set(key, value) {
      try { localStorage.setItem(key, JSON.stringify(value)); } catch { /* storage blocked */ }
    }
  };

  // Restart a CSS animation class on an element
  const replayClass = (el, className) => {
    if (!el) return;
    el.classList.remove(className);
    void el.offsetWidth; // force reflow
    el.classList.add(className);
  };

  /* ---------- Element references ---------- */
  const header = $('.site-header');
  const toTop = $('#toTop');
  const searchForm = $('.search-area');
  const searchInput = $('.nav-search');
  const searchSelect = $('.nav-select');
  const categoriesArea = $('.categories-area');
  const categoriesBtn = $('.all-categories');
  const navLinkList = $('.nav-links');
  const cartLink = $('.cart-area');
  const cartBadge = $('.cart-badge');
  const newsletterForm = $('#newsletterForm');
  const newsletterEmail = $('#newsletterEmail');
  const newsletterMsg = $('#newsletterMsg');
  const thankYou = $('#thankyou');
  const shopSections = $$('.shop-section');

  /* ---------- 1. Page loader ---------- */
  const MIN_LOADER_MS = 900;
  const finishLoading = () => document.body.classList.add('is-loaded');
  const onReady = () => setTimeout(finishLoading, Math.max(0, MIN_LOADER_MS - performance.now()));

  if (document.readyState === 'complete') onReady();
  else window.addEventListener('load', onReady, { once: true });
  setTimeout(finishLoading, 3500); // safety net

  /* ---------- 2. Toast (tiny feedback message) ---------- */
  let toastEl = null;
  let toastTimer = 0;
  const showToast = (message) => {
    if (!toastEl) {
      toastEl = document.createElement('div');
      toastEl.className = 'toast';
      toastEl.setAttribute('role', 'status');
      toastEl.setAttribute('aria-live', 'polite');
      document.body.append(toastEl);
    }
    toastEl.textContent = message;
    requestAnimationFrame(() => toastEl.classList.add('is-visible'));
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove('is-visible'), 2400);
  };

  /* ---------- 3. Header, back-to-top, sticky offset ---------- */
  let scrollTicking = false;
  const handleScroll = () => {
    const y = window.scrollY;
    header?.classList.toggle('is-scrolled', y > 8);
    toTop?.classList.toggle('is-visible', y > 500);
    scrollTicking = false;
  };
  window.addEventListener('scroll', () => {
    if (!scrollTicking) {
      scrollTicking = true;
      requestAnimationFrame(handleScroll);
    }
  }, { passive: true });
  handleScroll();

  toTop?.addEventListener('click', () => window.scrollTo({ top: 0, behavior: scrollBehavior }));

  if (header && 'ResizeObserver' in window) {
    new ResizeObserver(() => {
      document.documentElement.style.setProperty('--header-h', `${header.offsetHeight}px`);
    }).observe(header);
  }

  /* ---------- 4. Scroll reveal + staggered children ---------- */
  $$('.trusticon-area, .footer1').forEach((el) => el.classList.add('reveal'));
  $$('.card-box').forEach((box) => $$('.card', box).forEach((card, i) => card.style.setProperty('--i', i)));
  $$('.trusticon').forEach((el, i) => el.style.setProperty('--i', i));
  $$('.footer-col').forEach((el, i) => el.style.setProperty('--i', i));

  const revealTargets = $$('.reveal');
  if ('IntersectionObserver' in window && !reduceMotion) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -6% 0px' });
    revealTargets.forEach((el) => observer.observe(el));
  } else {
    revealTargets.forEach((el) => el.classList.add('is-visible'));
  }

  /* ---------- 5. Smooth scrolling + dead "#" links ---------- */
  document.addEventListener('click', (event) => {
    const link = event.target.closest('a[href^="#"]');
    if (!link) return;
    const hash = link.getAttribute('href');
    if (hash === '#') { event.preventDefault(); return; } // placeholder links: don't jump to top
    const target = document.getElementById(hash.slice(1));
    if (target) {
      event.preventDefault();
      target.scrollIntoView({ behavior: scrollBehavior, block: 'start' });
    }
  });

  /* ---------- 6. Mobile category menu (uses the existing "All Categories" button) ---------- */
  const mobileQuery = window.matchMedia('(max-width: 900px)');
  const setMenu = (open) => {
    if (!categoriesArea || !categoriesBtn) return;
    categoriesArea.classList.toggle('is-open', open);
    categoriesBtn.setAttribute('aria-expanded', String(open));
  };

  if (categoriesBtn && navLinkList) {
    navLinkList.id = navLinkList.id || 'mainNav';
    categoriesBtn.setAttribute('aria-controls', navLinkList.id);
    categoriesBtn.setAttribute('aria-expanded', 'false');
    $$('.nav-link').forEach((link, i) => link.style.setProperty('--n', i));

    categoriesBtn.addEventListener('click', () => {
      if (mobileQuery.matches) setMenu(!categoriesArea.classList.contains('is-open'));
    });
    document.addEventListener('click', (event) => {
      if (mobileQuery.matches && categoriesArea && !categoriesArea.contains(event.target)) setMenu(false);
    });
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') setMenu(false);
    });
    mobileQuery.addEventListener('change', () => setMenu(false));
  }

  /* ---------- 7. Category navigation (nav links scroll to matching sections) ---------- */
  const sectionIndex = shopSections.map((el) => ({
    el,
    key: ($('h2', el)?.textContent || '').trim().toLowerCase()
  })).filter((s) => s.key);

  $$('.nav-link').forEach((link) => {
    const label = link.textContent.trim().toLowerCase();
    const match = sectionIndex.find((s) => label.includes(s.key.split(' ')[0]));
    if (!match) return;
    link.addEventListener('click', () => {
      match.el.hidden = false;
      match.el.scrollIntoView({ behavior: scrollBehavior, block: 'start' });
      setMenu(false);
    });
  });

  /* ---------- 8. Search (filters the category cards on the page) ---------- */
  let emptyMessage = null;

  shopSections.forEach((section) => {
    const name = $('h2', section)?.textContent.trim();
    if (!name || !searchSelect) return;
    section.dataset.category = name;
    searchSelect.add(new Option(name, name));
  });

  const toggleEmptyMessage = (show, query) => {
    if (show) {
      if (!emptyMessage && shopSections.length) {
        emptyMessage = document.createElement('p');
        emptyMessage.className = 'search-empty';
        emptyMessage.setAttribute('role', 'status');
        shopSections[shopSections.length - 1].after(emptyMessage);
      }
      if (!emptyMessage) return;
      emptyMessage.textContent = query
        ? `No products found for “${query}”. Try a different word or pick another category.`
        : 'Nothing in this category yet.';
      emptyMessage.hidden = false;
    } else if (emptyMessage) {
      emptyMessage.hidden = true;
    }
  };

  const applyFilter = () => {
    if (!searchInput || !searchSelect) return false;
    const query = searchInput.value.trim();
    const needle = query.toLowerCase();
    const category = searchSelect.value;
    let totalShown = 0;

    shopSections.forEach((section) => {
      const inCategory = category === 'All' || section.dataset.category === category;
      const sectionName = (section.dataset.category || '').toLowerCase();
      let shownHere = 0;

      $$('.card', section).forEach((card) => {
        const title = ($('.card-title', card)?.textContent || '').toLowerCase();
        const matches = inCategory && (!needle || title.includes(needle) || sectionName.includes(needle));
        card.hidden = !matches;
        if (matches) shownHere += 1;
      });

      section.hidden = shownHere === 0;
      totalShown += shownHere;
    });

    toggleEmptyMessage(totalShown === 0, query);
    return Boolean(needle) || category !== 'All';
  };

  if (searchForm && searchInput && searchSelect) {
    let searchTimer = 0;
    searchInput.addEventListener('input', () => {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(applyFilter, 150);
    });
    searchSelect.addEventListener('change', applyFilter);
    searchInput.addEventListener('keydown', (event) => {
      if (event.key === 'Escape' && searchInput.value) {
        searchInput.value = '';
        applyFilter();
      }
    });
    searchForm.addEventListener('submit', (event) => {
      event.preventDefault();
      const isFiltering = applyFilter();
      if (!isFiltering) return;
      const firstVisible = shopSections.find((section) => !section.hidden);
      (firstVisible || emptyMessage)?.scrollIntoView({ behavior: scrollBehavior, block: 'start' });
    });
  }

  /* ---------- 9. Cart (works with any .add-to-cart button) ---------- */
  const CART_KEY = 'fastkard-cart';
  let cart = storage.get(CART_KEY, []);
  if (!Array.isArray(cart)) cart = [];

  const cartCount = () => cart.reduce((sum, item) => sum + (Number(item.qty) || 0), 0);

  const renderCart = () => {
    const count = cartCount();
    if (cartBadge) cartBadge.textContent = count > 99 ? '99+' : String(count);
    cartLink?.setAttribute('aria-label', `Cart, ${count} ${count === 1 ? 'item' : 'items'}`);
  };
  renderCart();

  document.addEventListener('click', (event) => {
    const button = event.target.closest('.add-to-cart');
    if (!button) return;
    event.preventDefault();

    const card = button.closest('.card');
    const name = button.dataset.name || card?.querySelector('.card-title')?.textContent.trim() || 'Item';
    const id = button.dataset.id || name.toLowerCase().replace(/\s+/g, '-');
    const price = Number(button.dataset.price) || 0;

    const existing = cart.find((item) => item.id === id);
    if (existing) existing.qty += 1;
    else cart.push({ id, name, price, qty: 1 });

    storage.set(CART_KEY, cart);
    renderCart();
    replayClass(cartBadge, 'is-bumping');
    replayClass(cartLink, 'is-bumping');
    button.classList.add('is-added');
    setTimeout(() => button.classList.remove('is-added'), 1200);
    showToast(`${name} added to your bag`);
  });

  cartLink?.addEventListener('click', (event) => {
    event.preventDefault();
    const count = cartCount();
    showToast(count ? `Your bag has ${count} ${count === 1 ? 'item' : 'items'}` : 'Your bag is empty');
  });

  /* ---------- 10. Newsletter validation ---------- */
  const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  const setNewsletterMessage = (text, type = '') => {
    if (!newsletterMsg) return;
    newsletterMsg.textContent = text;
    newsletterMsg.className = `newsletter-msg${type ? ` is-${type}` : ''}`;
  };

  if (newsletterForm && newsletterEmail) {
    newsletterForm.noValidate = true; // show our own messages instead of the browser bubble

    newsletterEmail.addEventListener('input', () => {
      newsletterEmail.classList.remove('is-invalid');
      newsletterEmail.removeAttribute('aria-invalid');
      if (newsletterMsg?.classList.contains('is-error')) setNewsletterMessage('');
    });

    newsletterForm.addEventListener('submit', (event) => {
      event.preventDefault();
      const email = newsletterEmail.value.trim();
      let error = '';

      if (!email) error = 'Enter your email address to subscribe.';
      else if (!EMAIL_PATTERN.test(email)) error = 'That email doesn’t look right. Check it and try again.';

      if (error) {
        setNewsletterMessage(error, 'error');
        newsletterEmail.setAttribute('aria-invalid', 'true');
        replayClass(newsletterEmail, 'is-invalid');
        newsletterEmail.focus();
        return;
      }

      // Front-end only: connect this to your backend or an email service later.
      setNewsletterMessage('You’re subscribed. Thanks for joining the list.', 'success');
      newsletterForm.reset();
      if (thankYou) {
        thankYou.classList.add('show');
        thankYou.scrollIntoView({ behavior: scrollBehavior, block: 'nearest' });
      }
    });
  }

  /* ---------- 11. Button ripple ---------- */
  document.addEventListener('pointerdown', (event) => {
    if (reduceMotion) return;
    const el = event.target.closest('.hero-btn, .newsletter-form button, .add-to-cart, .all-categories, .search-icon');
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const size = Math.max(rect.width, rect.height);
    const ripple = document.createElement('span');
    ripple.className = 'ripple';
    ripple.style.cssText = `width:${size}px;height:${size}px;left:${event.clientX - rect.left - size / 2}px;top:${event.clientY - rect.top - size / 2}px`;
    el.append(ripple);
    ripple.addEventListener('animationend', () => ripple.remove());
  });
})();
