/* Portfolio — shared behaviour */
(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  /* ---------------- header ---------------- */
  const head = $('.site-head');

  const onScroll = () => {
    if (head) head.classList.toggle('is-stuck', window.scrollY > 18);
  };

  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  /* ---------------- mobile navigation ---------------- */
  const menuBtn = $('.menu-btn');
  const mobileMenu = $('.mobile-menu');
  let menuScrim = null;

  const closeMenu = () => {
    if (!menuBtn || !mobileMenu) return;

    menuBtn.setAttribute('aria-expanded', 'false');
    menuBtn.setAttribute('aria-label', 'Open menu');
    mobileMenu.classList.remove('is-open');
    mobileMenu.setAttribute('aria-hidden', 'true');
    mobileMenu.setAttribute('inert', '');
    menuScrim?.classList.remove('is-on');
    document.body.classList.remove('is-locked');
  };

  if (menuBtn && mobileMenu) {
    menuScrim = document.createElement('div');
    menuScrim.className = 'menu-scrim';
    menuScrim.setAttribute('aria-hidden', 'true');
    document.body.appendChild(menuScrim);

    menuScrim.addEventListener('click', closeMenu);

    mobileMenu.setAttribute('aria-hidden', 'true');
    mobileMenu.setAttribute('inert', '');

    menuBtn.addEventListener('click', () => {
      const open = menuBtn.getAttribute('aria-expanded') === 'true';

      menuBtn.setAttribute('aria-expanded', String(!open));
      menuBtn.setAttribute('aria-label', open ? 'Open menu' : 'Close menu');

      if (!open) mobileMenu.scrollTop = 0;

      mobileMenu.classList.toggle('is-open', !open);
      menuScrim.classList.toggle('is-on', !open);
      mobileMenu.setAttribute('aria-hidden', String(open));

      if (open) mobileMenu.setAttribute('inert', '');
      else mobileMenu.removeAttribute('inert');

      document.body.classList.toggle('is-locked', !open);
    });

    $$('a', mobileMenu).forEach((a) => {
      a.addEventListener('click', closeMenu);
    });

    document.addEventListener('click', (e) => {
      if (!mobileMenu.classList.contains('is-open')) return;
      if (e.target.closest('.mobile-menu') || e.target.closest('.menu-btn')) return;
      closeMenu();
    });
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') closeMenu();
  });

  window.matchMedia('(min-width: 901px)').addEventListener('change', closeMenu);

  /* ---------------- scroll reveal ---------------- */
  const revealNodes = $$('.reveal');

  if (revealNodes.length) {
    if ('IntersectionObserver' in window && !reduce) {
      const io = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-in');
            io.unobserve(entry.target);
          }
        });
      }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });

      revealNodes.forEach((node) => {
        if (!node.style.getPropertyValue('--d')) {
          const group = node.parentElement;
          const peers = group ? $$('.reveal', group) : [];
          const index = Math.max(0, peers.indexOf(node));
          node.style.setProperty('--d', `${Math.min(index * 70, 420)}ms`);
        }

        io.observe(node);
      });
    } else {
      revealNodes.forEach((node) => node.classList.add('is-in'));
    }
  }

  /* ---------------- toast ---------------- */
  let toastTimer = null;
  const toastEl = $('.toast');

  const toast = (message) => {
    if (!toastEl) return;

    toastEl.textContent = message;
    toastEl.classList.add('is-on');

    clearTimeout(toastTimer);

    toastTimer = setTimeout(() => {
      toastEl.classList.remove('is-on');
    }, 2200);
  };

  /* ---------------- copy to clipboard ---------------- */
  const fallbackCopy = (value) => {
    const ta = document.createElement('textarea');

    ta.value = value;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';

    document.body.appendChild(ta);
    ta.select();

    try {
      document.execCommand('copy');
    } catch (err) {
      /* Clipboard unavailable */
    }

    document.body.removeChild(ta);
  };

  document.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-copy]');
    if (!btn) return;

    const value = btn.getAttribute('data-copy');

    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(value)
        .then(() => toast(`Copied ${value}`))
        .catch(() => {
          fallbackCopy(value);
          toast(`Copied ${value}`);
        });
    } else {
      fallbackCopy(value);
      toast(`Copied ${value}`);
    }
  });
  /* ---------------- project screenshot viewers ---------------- */
  const projectViewers = $$('[data-project-viewer]');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  projectViewers.forEach((viewer) => {
    const track = $('.project-viewer-track', viewer);
    if (!track) return;

    const originalItems = Array.from(track.children);

    originalItems.forEach((item) => {
      const clone = item.cloneNode(true);
      clone.setAttribute('aria-hidden', 'true');
      clone.querySelectorAll('img').forEach((img) => img.setAttribute('alt', ''));
      track.appendChild(clone);
    });

    let offset = 0;
    let sequenceHeight = 0;
    let animationFrame = null;
    let previousTime = 0;
    let pauseTimer = null;

    const measure = () => {
      sequenceHeight = track.scrollHeight / 2;
      offset = sequenceHeight > 0 ? offset % sequenceHeight : 0;
      track.style.transform = `translate3d(0, ${-offset}px, 0)`;
    };

    const update = () => {
      if (sequenceHeight <= 0) return;
      offset = ((offset % sequenceHeight) + sequenceHeight) % sequenceHeight;
      track.style.transform = `translate3d(0, ${-offset}px, 0)`;
    };

    const stop = () => {
      if (animationFrame) cancelAnimationFrame(animationFrame);
      animationFrame = null;
      previousTime = 0;
    };

    const animate = (time) => {
      if (!previousTime) previousTime = time;

      const elapsed = Math.min(time - previousTime, 50);
      previousTime = time;

      offset += elapsed * 0.018;
      update();

      animationFrame = requestAnimationFrame(animate);
    };

    const start = () => {
      if (reduceMotion.matches || animationFrame) return;
      previousTime = 0;
      animationFrame = requestAnimationFrame(animate);
    };

    /* Automatic movement runs continuously, without hover. */

    viewer.addEventListener('wheel', (event) => {
      event.preventDefault();
      stop();
      clearTimeout(pauseTimer);

      offset += event.deltaY;
      update();

      pauseTimer = setTimeout(() => {
        start();
      }, 1400);
    }, { passive: false });

    reduceMotion.addEventListener('change', () => {
      if (reduceMotion.matches) stop();
      else if (viewer.matches(':hover')) start();
    });

    const images = track.querySelectorAll('img');
    images.forEach((img) => {
      if (!img.complete) {
        img.addEventListener('load', measure, { once: true });
      }
    });

    measure();
    if (!reduceMotion.matches) start();
    window.addEventListener('resize', measure);
  });
})();