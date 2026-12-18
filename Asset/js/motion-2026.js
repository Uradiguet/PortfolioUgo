/* ==========================================================================
   Motion 2026 — animations au scroll et interactions du portfolio.
   JavaScript natif, aucune dépendance. Respecte prefers-reduced-motion.
   ========================================================================== */
(() => {
  'use strict';
  window.__motion = true;

  const d = document;
  const root = d.documentElement;
  const $ = (s, c = d) => c.querySelector(s);
  const $$ = (s, c = d) => Array.from(c.querySelectorAll(s));
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const vh = () => window.innerHeight;

  /* ------------------------------------------------------------------
     Éléments ajoutés à la page
     ------------------------------------------------------------------ */
  const progress = d.createElement('div');
  progress.className = 'scroll-progress';
  progress.setAttribute('aria-hidden', 'true');
  d.body.prepend(progress);

  const backTop = d.createElement('button');
  backTop.className = 'back-top magnetic';
  backTop.type = 'button';
  backTop.setAttribute('aria-label', 'Retour en haut de la page');
  backTop.innerHTML = '<svg viewBox="0 0 56 56" aria-hidden="true"><circle class="track" cx="28" cy="28" r="26"/><circle class="bar" cx="28" cy="28" r="26"/></svg><b aria-hidden="true">↑</b>';
  d.body.append(backTop);
  const ringBar = $('.bar', backTop);
  const ringLen = 2 * Math.PI * 26;
  ringBar.style.strokeDasharray = ringLen;
  ringBar.style.strokeDashoffset = ringLen;
  backTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' }));

  /* ------------------------------------------------------------------
     Découpage des titres en mots (en conservant <em>, <br>, <span>)
     ------------------------------------------------------------------ */
  function splitWords(el) {
    let i = 0;
    const walk = (node) => {
      Array.from(node.childNodes).forEach((child) => {
        if (child.nodeType === 3) {
          const parts = child.textContent.split(/(\s+)/);
          const frag = d.createDocumentFragment();
          parts.forEach((part) => {
            if (!part) return;
            if (/^\s+$/.test(part)) { frag.append(d.createTextNode(part)); return; }
            const w = d.createElement('i');
            w.className = 'w';
            const wi = d.createElement('i');
            wi.className = 'wi';
            wi.style.setProperty('--i', i++);
            wi.textContent = part;
            w.append(wi);
            frag.append(w);
          });
          child.replaceWith(frag);
        } else if (child.nodeType === 1 && child.tagName !== 'BR') {
          walk(child);
        }
      });
    };
    if (!el.getAttribute('aria-label')) el.setAttribute('aria-label', el.textContent.replace(/\s+/g, ' ').trim());
    walk(el);
    $$('.w', el).forEach((w) => w.setAttribute('aria-hidden', 'true'));
    el.classList.add('split');
  }

  function splitChars(el) {
    let i = 0;
    const label = el.textContent.trim();
    const walk = (node) => {
      Array.from(node.childNodes).forEach((child) => {
        if (child.nodeType === 3) {
          const frag = d.createDocumentFragment();
          Array.from(child.textContent).forEach((c) => {
            const s = d.createElement('i');
            s.className = 'ch';
            s.setAttribute('aria-hidden', 'true');
            s.style.setProperty('--i', i++);
            s.textContent = c;
            frag.append(s);
          });
          child.replaceWith(frag);
        } else if (child.nodeType === 1) walk(child);
      });
    };
    walk(el);
    if (!el.getAttribute('aria-label')) el.setAttribute('aria-label', label);
  }

  /* ------------------------------------------------------------------
     Mode mouvement réduit : on affiche tout, on garde seulement
     les interactions utiles (barre de progression, retour en haut).
     ------------------------------------------------------------------ */
  if (reduce) {
    root.classList.add('motion-on');
    $('.preloader')?.remove();
    const onScrollReduced = () => {
      const max = d.documentElement.scrollHeight - vh();
      const p = max > 0 ? scrollY / max : 0;
      progress.style.transform = `scaleX(${p})`;
      backTop.classList.toggle('show', scrollY > vh() * 0.8);
      ringBar.style.strokeDashoffset = ringLen * (1 - p);
    };
    addEventListener('scroll', onScrollReduced, { passive: true });
    onScrollReduced();
    return;
  }

  /* ------------------------------------------------------------------
     Préparation des apparitions
     ------------------------------------------------------------------ */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const el = entry.target;
      el.classList.add('in');
      io.unobserve(el);
      if (el.classList.contains('rv')) settle(el);
    });
  }, { rootMargin: '0px 0px -12% 0px', threshold: 0.08 });

  // Après l'apparition, on rend la main aux styles d'origine (hover, etc.).
  function settle(el) {
    const delay = parseFloat(getComputedStyle(el).getPropertyValue('--d')) || 0;
    setTimeout(() => {
      el.classList.remove('rv', 'in', 'rv-left', 'rv-scale');
      el.style.removeProperty('--d');
      if (el.dataset.tilt !== undefined) el.classList.add('tilt');
    }, (delay + 1.35) * 1000);
  }

  function reveal(selector, opts = {}) {
    const groups = new Map();
    $$(selector).forEach((el) => {
      if (el.closest('.hero')) return;
      const parent = el.parentElement;
      const idx = groups.get(parent) || 0;
      groups.set(parent, idx + 1);
      el.classList.add('rv');
      if (opts.variant) el.classList.add(opts.variant);
      el.style.setProperty('--d', `${(opts.base || 0) + idx * (opts.step ?? 0.08)}s`);
      io.observe(el);
    });
  }

  // Titres de sections
  $$('.section h2, .about-panel h2, .contact-band h2').forEach((h) => { splitWords(h); io.observe(h); });

  reveal('.section-head .kicker, .about-content .kicker, .contact-layout .kicker', { step: 0 });
  reveal('.section-side', { base: 0.25 });
  reveal('.service-card', { step: 0.12 });
  reveal('.about-content > p:not(.kicker)', { base: 0.2, step: 0.1 });
  reveal('.about-meta > div', { base: 0.1, step: 0.12 });
  reveal('.about-content > .button', { base: 0.3 });
  reveal('.about-portrait', { variant: 'rv-scale' });
  reveal('.skill-tile', { step: 0.1 });
  reveal('.project-filters', {});
  reveal('.journey-column', { step: 0.15 });
  reveal('.timeline article', { variant: 'rv-left', base: 0.15, step: 0.1 });
  reveal('.document-card', { base: 0.2 });
  reveal('.contact-right > *', { base: 0.2, step: 0.1 });
  reveal('.footer-main > div, .footer-links > div', { step: 0.1 });

  // Cartes de projet : décalage par colonne plutôt que par index global
  $$('.project-card').forEach((card, i) => {
    card.classList.add('rv');
    card.style.setProperty('--d', `${(i % 3) * 0.1}s`);
    io.observe(card);
  });

  // Inclinaison 3D sur les cartes
  $$('.service-card, .skill-tile, .project-card').forEach((card) => {
    card.dataset.tilt = '';
    card.classList.add('tilt-ready');
  });

  // Logo du pied de page lettre par lettre
  const footerBrand = $('.footer-brand');
  if (footerBrand) { splitChars(footerBrand); io.observe(footerBrand); }

  /* ------------------------------------------------------------------
     Hero : préparation et séquence d'entrée
     ------------------------------------------------------------------ */
  const hero = $('.hero');
  const heroArt = $('.hero-art');
  const heroTitle = $('.hero h1');
  if (heroTitle) splitWords(heroTitle);
  const heroBits = $$('.hero-copy > *:not(h1)');
  heroBits.forEach((el, i) => {
    el.classList.add('rv');
    el.style.setProperty('--d', `${i === 0 ? 0 : 0.35 + i * 0.09}s`);
  });
  heroArt?.classList.add('intro');

  function playHero() {
    requestAnimationFrame(() => {
      heroBits.forEach((el) => { el.classList.add('in'); settle(el); });
      heroTitle?.style.setProperty('--d', '.12s');
      heroTitle?.classList.add('in');
      heroArt?.classList.add('in');
    });
  }

  // Le script est prêt : on peut afficher la page
  root.classList.add('motion-on');

  const preloader = $('.preloader');
  const introSeen = root.classList.contains('no-intro');
  if (preloader && !introSeen) {
    const count = $('.preloader-count', preloader);
    const start = performance.now();
    const dur = 1100;
    const tick = (t) => {
      const p = clamp((t - start) / dur, 0, 1);
      if (count) count.textContent = String(Math.round(p * 100)).padStart(3, '0');
      if (p < 1) requestAnimationFrame(tick);
      else {
        preloader.classList.add('done');
        setTimeout(playHero, 250);
        setTimeout(() => preloader.remove(), 1200);
      }
    };
    requestAnimationFrame(tick);
    try { sessionStorage.setItem('ur-intro', '1'); } catch (e) { /* stockage indisponible */ }
  } else {
    preloader?.remove();
    playHero();
  }

  /* ------------------------------------------------------------------
     Parallaxe souris dans le hero
     ------------------------------------------------------------------ */
  const mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  if (hero && finePointer) {
    hero.addEventListener('mousemove', (e) => {
      const r = hero.getBoundingClientRect();
      mouse.tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      mouse.ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
    });
    hero.addEventListener('mouseleave', () => { mouse.tx = 0; mouse.ty = 0; });
  }

  /* ------------------------------------------------------------------
     Cartes inclinées + projecteur
     ------------------------------------------------------------------ */
  if (finePointer) {
    $$('[data-tilt]').forEach((card) => {
      const strength = card.classList.contains('project-card') ? 5 : 8;
      card.addEventListener('mousemove', (e) => {
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width;
        const py = (e.clientY - r.top) / r.height;
        card.classList.add('tilting');
        card.style.setProperty('--ry', `${(px - 0.5) * strength}deg`);
        card.style.setProperty('--rx', `${(0.5 - py) * strength}deg`);
        card.style.setProperty('--gx', `${px * 100}%`);
        card.style.setProperty('--gy', `${py * 100}%`);
      });
      card.addEventListener('mouseleave', () => {
        card.classList.remove('tilting');
        card.style.setProperty('--rx', '0deg');
        card.style.setProperty('--ry', '0deg');
      });
    });
  }

  /* ------------------------------------------------------------------
     Boutons magnétiques
     ------------------------------------------------------------------ */
  if (finePointer) {
    $$('.button, .nav-contact, .project-download').forEach((b) => b.classList.add('magnetic'));
    $$('.magnetic').forEach((el) => {
      const force = el.classList.contains('back-top') ? 0.4 : 0.28;
      el.addEventListener('mousemove', (e) => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left - r.width / 2) * force;
        const y = (e.clientY - r.top - r.height / 2) * force;
        el.classList.add('pulling');
        el.style.translate = `${x}px ${y}px`;
      });
      el.addEventListener('mouseleave', () => {
        el.classList.remove('pulling');
        el.style.translate = '0 0';
      });
    });
  }

  /* ------------------------------------------------------------------
     Navigation : effet "roll", lien actif et indicateur
     ------------------------------------------------------------------ */
  const nav = $('.site-nav');
  const navLinks = $$('.site-nav > a:not(.nav-contact)');
  navLinks.forEach((a) => {
    const t = a.textContent.trim();
    a.setAttribute('aria-label', t);
    a.innerHTML = `<span class="roll" aria-hidden="true"><span>${t}</span><span>${t}</span></span>`;
  });
  const indicator = d.createElement('span');
  indicator.className = 'nav-indicator';
  indicator.setAttribute('aria-hidden', 'true');
  nav?.append(indicator);

  function moveIndicator(link) {
    if (!link || !nav) { indicator.classList.remove('show'); return; }
    indicator.style.width = `${link.offsetWidth}px`;
    indicator.style.transform = `translateX(${link.offsetLeft}px)`;
    indicator.classList.add('show');
  }

  const sectionMap = new Map();
  navLinks.forEach((a) => {
    const target = $(a.getAttribute('href'));
    if (target) sectionMap.set(target, a);
  });
  let activeLink = null;
  const navIO = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      const link = sectionMap.get(entry.target);
      if (entry.isIntersecting) {
        activeLink = link;
        navLinks.forEach((a) => a.classList.toggle('is-active', a === link));
        moveIndicator(link);
      } else if (activeLink === link) {
        activeLink = null;
        link.classList.remove('is-active');
        moveIndicator(null);
      }
    });
  }, { rootMargin: '-45% 0px -50% 0px' });
  sectionMap.forEach((_, section) => navIO.observe(section));
  addEventListener('resize', () => moveIndicator(activeLink));

  /* ------------------------------------------------------------------
     Filtres de projets : compteurs + transition FLIP
     ------------------------------------------------------------------ */
  const filters = $$('.filter');
  const cards = $$('.project-card');
  filters.forEach((btn) => {
    const cat = btn.dataset.filter;
    if (cat === 'all' || $('span', btn)) return;
    const n = cards.filter((c) => c.dataset.category === cat).length;
    const s = d.createElement('span');
    s.textContent = n;
    btn.append(' ', s);
  });

  // Écoute en phase de capture sur le conteneur : on mémorise les positions
  // AVANT que portfolio-2026.js ne masque/affiche les cartes.
  $('.project-filters')?.addEventListener('click', (ev) => {
    if (!ev.target.closest('.filter')) return;
    {
      const before = new Map();
      cards.forEach((c) => { if (!c.hidden) before.set(c, c.getBoundingClientRect()); });
      requestAnimationFrame(() => {
        cards.forEach((c) => {
          if (c.hidden) return;
          c.classList.remove('rv', 'in');
          const old = before.get(c);
          const now = c.getBoundingClientRect();
          if (old) {
            const dx = old.left - now.left;
            const dy = old.top - now.top;
            if (dx || dy) {
              c.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }],
                { duration: 650, easing: 'cubic-bezier(.16,1,.3,1)' });
            }
          } else {
            c.animate([{ opacity: 0, transform: 'translateY(30px) scale(.94)' }, { opacity: 1, transform: 'none' }],
              { duration: 700, easing: 'cubic-bezier(.16,1,.3,1)', delay: 80 });
          }
        });
      });
    }
  }, true);

  /* ------------------------------------------------------------------
     Compteurs animés (À propos)
     ------------------------------------------------------------------ */
  $$('.about-meta strong').forEach((el) => {
    const m = el.textContent.trim().match(/^(\d+)(\D*)$/);
    if (!m) return;
    const target = +m[1];
    const suffix = m[2];
    el.textContent = `0${suffix}`;
    const cio = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      cio.disconnect();
      const start = performance.now();
      const step = (t) => {
        const p = clamp((t - start) / 1400, 0, 1);
        const e = 1 - Math.pow(1 - p, 4);
        el.textContent = `${Math.round(target * e)}${suffix}`;
        if (p < 1) requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }, { threshold: 0.6 });
    cio.observe(el);
  });

  /* ------------------------------------------------------------------
     Curseur personnalisé
     ------------------------------------------------------------------ */
  let cursor = null;
  if (finePointer) {
    const dot = d.createElement('div');
    dot.className = 'cursor-dot';
    const ring = d.createElement('div');
    ring.className = 'cursor-ring';
    ring.innerHTML = '<em>VOIR ↗</em>';
    [dot, ring].forEach((n) => { n.setAttribute('aria-hidden', 'true'); d.body.append(n); });
    cursor = { dot, ring, x: -100, y: -100, rx: -100, ry: -100, seen: false };
    root.classList.add('has-cursor', 'cursor-hidden');

    addEventListener('mousemove', (e) => {
      cursor.x = e.clientX; cursor.y = e.clientY;
      if (!cursor.seen) { cursor.rx = cursor.x; cursor.ry = cursor.y; cursor.seen = true; }
      root.classList.remove('cursor-hidden');
      const t = e.target;
      const view = !!t.closest('.project-image');
      const link = !view && !!t.closest('a, button, .filter, .sticker');
      const dark = !!t.closest('.about-panel, .contact-band, .preloader');
      ring.classList.toggle('is-view', view);
      dot.classList.toggle('is-view', view);
      ring.classList.toggle('is-link', link);
      ring.classList.toggle('is-dark', dark);
      dot.classList.toggle('is-dark', dark);
    }, { passive: true });
    d.addEventListener('mouseleave', () => root.classList.add('cursor-hidden'));
    addEventListener('mousedown', () => ring.classList.add('is-down'));
    addEventListener('mouseup', () => ring.classList.remove('is-down'));
  }

  /* ------------------------------------------------------------------
     Boucle principale : tout ce qui dépend du scroll
     ------------------------------------------------------------------ */
  const header = $('.site-header');
  const tickerTrack = $('.ticker-track');
  const aboutPanel = $('.about-panel');
  const contactBand = $('.contact-band');
  const aboutCircle = $('.about-circle');
  const aboutImg = $('.about-portrait img');
  const contactDeco = $('.contact-deco');
  const timelines = $$('.timeline');
  const menuToggle = $('.menu-toggle');

  let lastY = scrollY;
  let velocity = 0;
  let tickerX = 0;
  let tickerDir = 1;
  let tickerHalf = 0;
  const measureTicker = () => { if (tickerTrack) tickerHalf = tickerTrack.scrollWidth / 2; };
  measureTicker();
  addEventListener('resize', measureTicker);
  d.fonts?.ready.then(measureTicker);

  // Progression 0→1 d'un élément entre son entrée en bas et sa sortie en haut
  const through = (el, startOffset = 1, endOffset = 0) => {
    const r = el.getBoundingClientRect();
    const start = vh() * startOffset;
    const end = vh() * endOffset - r.height;
    return clamp((start - r.top) / (start - end), 0, 1);
  };

  function frame() {
    const y = scrollY;
    const dy = y - lastY;
    lastY = y;
    velocity = lerp(velocity, dy, 0.15);
    const max = d.documentElement.scrollHeight - vh();
    const p = max > 0 ? y / max : 0;

    // Barre de progression + bouton retour en haut
    progress.style.transform = `scaleX(${p})`;
    ringBar.style.strokeDashoffset = ringLen * (1 - p);
    backTop.classList.toggle('show', y > vh() * 0.8);

    // En-tête
    if (header) {
      const menuOpen = menuToggle?.getAttribute('aria-expanded') === 'true';
      header.classList.toggle('scrolled', y > 20);
      if (!menuOpen && Math.abs(dy) > 2) header.classList.toggle('hide', dy > 0 && y > 260);
      if (menuOpen) header.classList.remove('hide');
    }

    // Hero : parallaxe souris + scroll
    if (hero && y < vh() * 1.3) {
      mouse.x = lerp(mouse.x, mouse.tx, 0.08);
      mouse.y = lerp(mouse.y, mouse.ty, 0.08);
      hero.style.setProperty('--mx', mouse.x.toFixed(3));
      hero.style.setProperty('--my', mouse.y.toFixed(3));
      hero.style.setProperty('--sy', y.toFixed(1));
    }

    // Ticker : vitesse et sens suivent le scroll
    if (tickerTrack && tickerHalf) {
      if (Math.abs(velocity) > 0.5) tickerDir = velocity > 0 ? 1 : -1;
      tickerX -= (0.7 + Math.abs(velocity) * 0.45) * tickerDir;
      if (tickerX <= -tickerHalf) tickerX += tickerHalf;
      if (tickerX > 0) tickerX -= tickerHalf;
      const skew = clamp(velocity * -0.25, -8, 8);
      tickerTrack.style.transform = `translate3d(${tickerX}px,0,0) skewX(${skew}deg)`;
    }

    // Panneaux sombres qui s'ouvrent en entrant
    [aboutPanel, contactBand].forEach((panel) => {
      if (!panel) return;
      const r = panel.getBoundingClientRect();
      const t = clamp((vh() - r.top) / (vh() * 0.75), 0, 1);
      const e = 1 - Math.pow(1 - t, 3);
      const inset = innerWidth > 760 ? 4 : 2.5;
      panel.style.setProperty('--cx', `${((1 - e) * inset).toFixed(2)}%`);
      panel.style.setProperty('--cr', `${((1 - e) * 48).toFixed(1)}px`);
    });

    // Portrait "À propos"
    if (aboutPanel && aboutCircle) {
      const t = through(aboutPanel);
      aboutCircle.style.setProperty('--cs', (0.82 + Math.sin(t * Math.PI) * 0.2).toFixed(3));
      aboutImg?.style.setProperty('--py', `${((t - 0.5) * -40).toFixed(1)}px`);
    }

    // Grand ✳ du contact qui tourne
    if (contactDeco && contactBand) {
      contactDeco.style.setProperty('--rot', `${(through(contactBand) * 180).toFixed(1)}deg`);
    }

    // Frise du parcours qui se dessine
    timelines.forEach((tl) => {
      const r = tl.getBoundingClientRect();
      const line = clamp((vh() * 0.75 - r.top) / r.height, 0, 1);
      tl.style.setProperty('--p', line.toFixed(3));
      $$(':scope > article', tl).forEach((a) => {
        a.classList.toggle('lit', a.offsetTop <= line * r.height + 4);
      });
    });

    // Curseur
    if (cursor && cursor.seen) {
      cursor.rx = lerp(cursor.rx, cursor.x, 0.18);
      cursor.ry = lerp(cursor.ry, cursor.y, 0.18);
      cursor.dot.style.transform = `translate3d(${cursor.x}px,${cursor.y}px,0)`;
      cursor.ring.style.transform = `translate3d(${cursor.rx}px,${cursor.ry}px,0)`;
    }

    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
