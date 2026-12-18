// Progressive enhancement only: every page works without this file.
(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // mobile menu
  const menuBtn = $('.menu-btn');
  menuBtn && menuBtn.addEventListener('click', () => {
    const open = document.body.classList.toggle('nav-open');
    menuBtn.setAttribute('aria-expanded', open);
  });

  // close ticker (remembered for this visit)
  $$('[data-close]').forEach((b) => b.addEventListener('click', () => { $('#' + b.dataset.close).remove(); sessionStorage.setItem('ticker-closed', '1'); }));
  if (sessionStorage.getItem('ticker-closed')) { const t = $('#ticker'); t && t.remove(); }

  // back to top
  const top = $('[data-top]');
  if (top) {
    addEventListener('scroll', () => top.classList.toggle('show', scrollY > 600), { passive: true });
    top.addEventListener('click', () => scrollTo({ top: 0 }));
  }

  // hero slider
  const hero = $('[data-slider]');
  if (hero) {
    const slides = $$('.slide', hero), dots = $$('.dots button', hero);
    let i = 0, timer;
    const go = (n) => {
      i = (n + slides.length) % slides.length;
      slides.forEach((s, k) => { s.classList.toggle('is-on', k === i); s.setAttribute('aria-hidden', k !== i); });
      dots.forEach((d, k) => d.classList.toggle('on', k === i));
      const img = $('img[loading=lazy]', slides[i]); if (img) img.loading = 'eager';
    };
    const auto = () => { clearInterval(timer); if (!matchMedia('(prefers-reduced-motion: reduce)').matches) timer = setInterval(() => go(i + 1), 7000); };
    $('[data-next]', hero).addEventListener('click', () => { go(i + 1); auto(); });
    $('[data-prev]', hero).addEventListener('click', () => { go(i - 1); auto(); });
    dots.forEach((d) => d.addEventListener('click', () => { go(+d.dataset.go); auto(); }));
    hero.addEventListener('mouseenter', () => clearInterval(timer));
    hero.addEventListener('mouseleave', auto);
    auto();
  }

  // course tiles on the home page: open the course's icon and lesson tree in place
  const grid = $('[data-course-grid]'), panel = $('[data-course-panel]');
  if (grid && panel) {
    const cache = new Map();
    grid.addEventListener('click', async (e) => {
      const tile = e.target.closest('[data-course]');
      if (!tile || e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      const was = tile.getAttribute('aria-expanded') === 'true';
      $$('[data-course]', grid).forEach((t) => t.setAttribute('aria-expanded', 'false'));
      if (was) { panel.hidden = true; return; }
      tile.setAttribute('aria-expanded', 'true');
      const slug = tile.dataset.course;
      if (!cache.has(slug)) {
        const r = await fetch('/api/course/' + slug);
        if (!r.ok) { location.href = tile.href; return; }
        const txt = await r.text();
        cache.set(slug, txt);
      }
      panel.innerHTML = cache.get(slug);
      panel.hidden = false;
      panel.style.animation = 'none'; panel.offsetHeight; panel.style.animation = '';
      panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    });
  }

  // lessons page: a course's tree is fetched the first time its block is opened
  $$('details.course-block').forEach((d) => d.addEventListener('toggle', async () => {
    const slot = $('[data-lazy-tree]', d);
    if (!d.open || !slot || slot.dataset.done) return;
    slot.dataset.done = '1';
    const r = await fetch('/api/course/' + slot.dataset.lazyTree + '?tree');
    if (r.ok) slot.innerHTML = await r.text();
  }));

  // tabs (multimedia box)
  $$('[data-tabs]').forEach((box) => {
    const tabs = $$('[role=tab]', box);
    tabs.forEach((t) => t.addEventListener('click', () => {
      tabs.forEach((x) => { x.setAttribute('aria-selected', x === t); $('#' + x.getAttribute('aria-controls')).hidden = x !== t; });
    }));
  });

  // video facades: load the embed only when asked
  document.addEventListener('click', (e) => {
    const f = e.target.closest('.facade');
    if (!f) return;
    e.preventDefault();
    const ifr = document.createElement('iframe');
    ifr.src = f.dataset.embed; ifr.allow = 'autoplay; fullscreen'; ifr.allowFullscreen = true; ifr.title = 'ویدئو';
    f.replaceChildren(ifr); f.classList.remove('facade');
  });

  // filters: submit on change
  $$('[data-autosubmit]').forEach((s) => s.addEventListener('change', () => {
    const f = s.form;
    if (s.name === 'year') { const t = f.querySelector('[name=topic]'); if (t) t.value = ''; }
    f.submit();
  }));

  // keyword tree filter
  const kf = $('[data-kw-filter]'), kt = $('[data-kw-tree]');
  if (kf && kt) kf.addEventListener('input', () => {
    const q = kf.value.trim();
    $$('li', kt).forEach((li) => {
      const hit = !q || li.textContent.includes(q);
      li.hidden = !hit;
      const d = li.querySelector(':scope > details'); if (d && q && hit) d.open = true;
    });
  });

  // lightbox for galleries
  $$('[data-gallery]').forEach((g) => {
    const links = $$('a', g);
    let lb, idx = 0;
    const show = () => {
      const a = links[idx];
      lb.querySelector('img').src = a.href;
      lb.querySelector('p').textContent = a.dataset.caption || '';
    };
    const close = () => { lb.remove(); lb = null; document.removeEventListener('keydown', key); };
    const key = (e) => { if (e.key === 'Escape') close(); if (e.key === 'ArrowLeft') { idx = (idx + 1) % links.length; show(); } if (e.key === 'ArrowRight') { idx = (idx - 1 + links.length) % links.length; show(); } };
    links.forEach((a, k) => a.addEventListener('click', (e) => {
      e.preventDefault(); idx = k;
      lb = document.createElement('div'); lb.className = 'lightbox'; lb.setAttribute('role', 'dialog');
      const ic = (d) => `<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7"><path d="${d}"/></svg>`;
      lb.innerHTML = `<figure><img alt=""><p></p></figure><button class="lb-x" aria-label="بستن">${ic('M6 6l12 12M18 6L6 18')}</button><button class="lb-p" aria-label="قبلی">${ic('M15 6l-6 6 6 6')}</button><button class="lb-n" aria-label="بعدی">${ic('M15 6l-6 6 6 6')}</button>`;
      lb.querySelector('.lb-x').onclick = close;
      lb.querySelector('.lb-n').onclick = () => { idx = (idx + 1) % links.length; show(); };
      lb.querySelector('.lb-p').onclick = () => { idx = (idx - 1 + links.length) % links.length; show(); };
      lb.addEventListener('click', (ev) => { if (ev.target === lb) close(); });
      document.body.append(lb); show(); document.addEventListener('keydown', key);
    }));
  });
})();
