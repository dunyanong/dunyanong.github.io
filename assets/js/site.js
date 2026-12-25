/* The site's only script. Every page is readable and navigable without it. */
(() => {
  const root = document.documentElement;
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const systemDark = matchMedia('(prefers-color-scheme: dark)');
  const isDark = () => (root.dataset.theme ? root.dataset.theme === 'dark' : systemDark.matches);

  /* Theme: follows the system until the visitor chooses */
  $('[data-theme-toggle]').addEventListener('click', () => {
    root.dataset.theme = isDark() ? 'light' : 'dark';
    try { localStorage.setItem('theme', root.dataset.theme); } catch { /* storage blocked */ }
    drawDiagrams(true);
  });
  systemDark.addEventListener('change', () => { if (!root.dataset.theme) drawDiagrams(true); });

  /* Mobile menu */
  const nav = $('#nav');
  const menu = $('[data-menu]');
  const setMenu = (open) => {
    nav.classList.toggle('menu-open', open);
    menu.setAttribute('aria-expanded', open);
  };
  menu.addEventListener('click', () => setMenu(!nav.classList.contains('menu-open')));
  $('#nav-links').addEventListener('click', () => setMenu(false));
  matchMedia('(max-width: 700px)').addEventListener('change', () => setMenu(false));

  /* Search: the index is downloaded the first time search opens */
  const search = $('#search');
  const input = $('#search-input');
  const results = $('#search-results');
  let index;
  const openSearch = async () => {
    if (search.open) return;
    setMenu(false);
    search.showModal();
    input.select();
    if (index) return;
    try {
      index = (await (await fetch(results.dataset.index)).json()).map((p) => ({
        ...p, text: [p.title, p.category, p.tags, p.description, p.content].join(' ').toLowerCase(), head: `${p.title} ${p.tags}`.toLowerCase(),
      }));
      render();
    } catch { message('Search could not load. Please try again.'); }
  };
  const message = (text) => {
    const p = document.createElement('p');
    p.textContent = text;
    results.replaceChildren(p);
  };
  const render = () => {
    const words = input.value.toLowerCase().split(/\s+/).filter(Boolean);
    if (!index || !words.length) return results.replaceChildren();
    const found = index
      .filter((p) => words.every((w) => p.text.includes(w)))
      .sort((a, b) => words.filter((w) => b.head.includes(w)).length - words.filter((w) => a.head.includes(w)).length);
    if (!found.length) return message(`No write-ups match “${input.value.trim()}”.`);
    results.replaceChildren(...found.map((p) => {
      const a = document.createElement('a');
      const title = document.createElement('strong');
      const text = document.createElement('span');
      a.href = p.url;
      title.textContent = p.title;
      text.textContent = p.description;
      a.append(title, text);
      return a;
    }));
  };
  $('[data-search-open]').addEventListener('click', openSearch);
  input.addEventListener('input', render);
  // Search fields use the first Escape to clear themselves; close straight away instead
  input.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); search.close(); } });
  search.addEventListener('click', (e) => { if (e.target === search) search.close(); });
  $('form', search).addEventListener('submit', (e) => {
    if (e.submitter && document.activeElement !== input) return; // the close button
    e.preventDefault();
    $('a', results)?.click();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') setMenu(false);
    const typing = e.target.closest?.('input, textarea, [contenteditable]');
    if ((e.key === '/' && !typing) || (e.key === 'k' && (e.metaKey || e.ctrlKey))) {
      e.preventDefault();
      openSearch();
    }
  });

  /* Looping clips play only on screen, and always have a pause button */
  const clips = new IntersectionObserver((entries) => entries.forEach(({ target, isIntersecting }) => {
    if (isIntersecting && !target.dataset.stopped) target.play().catch(() => {});
    else target.pause();
  }), { rootMargin: '100px 0px' });
  $$('video[data-autoplay]').forEach((v) => {
    const box = document.createElement('div');
    box.className = 'clip';
    if (v.style.maxWidth) { box.style.maxWidth = v.style.maxWidth; }
    if (v.closest('.row-media')) box.style.height = '100%';
    v.replaceWith(box);
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'clip-toggle';
    const update = () => {
      button.toggleAttribute('data-paused', v.paused);
      button.setAttribute('aria-label', `${v.paused ? 'Play' : 'Pause'} clip: ${v.getAttribute('aria-label') || ''}`);
    };
    if (reduced) v.dataset.stopped = 'true';
    button.addEventListener('click', () => {
      if (v.paused) { delete v.dataset.stopped; v.play().catch(() => {}); } else { v.dataset.stopped = 'true'; v.pause(); }
    });
    v.addEventListener('play', update);
    v.addEventListener('pause', update);
    update();
    box.append(v, button);
    clips.observe(v);
  });

  /* Write-ups: image zoom */
  const images = $$('.prose figure img:not([src$=".gif"])');
  if (images.length) {
    const zoom = document.createElement('dialog');
    zoom.className = 'zoom';
    zoom.setAttribute('aria-label', 'Enlarged image');
    const close = document.createElement('button');
    close.type = 'button';
    close.className = 'icon-btn';
    close.setAttribute('aria-label', 'Close image');
    close.innerHTML = '<svg class="icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"/></svg>';
    const full = document.createElement('img');
    zoom.append(full, close);
    document.body.append(zoom);
    zoom.addEventListener('click', () => zoom.close());
    images.forEach((img) => {
      const show = () => {
        full.src = img.getAttribute('src');
        full.alt = img.alt;
        full.className = img.className;
        zoom.showModal();
      };
      img.tabIndex = 0;
      img.setAttribute('role', 'button');
      img.setAttribute('aria-label', `Enlarge image: ${img.alt}`);
      img.addEventListener('click', show);
      img.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); show(); }
      });
    });
  }

  /* Contents: folded on small screens, marks the current section */
  const toc = $('.toc details');
  if (toc) {
    const wide = matchMedia('(min-width: 1080px)');
    const fold = () => { toc.open = wide.matches; };
    fold();
    wide.addEventListener('change', fold);
    const links = new Map($$('a', toc).map((a) => [a.hash.slice(1), a]));
    const headings = [...links.keys()].map((id) => document.getElementById(id)).filter(Boolean);
    let waiting = false;
    const mark = () => {
      waiting = false;
      const current = headings.filter((h) => h.getBoundingClientRect().top < 140).pop();
      links.forEach((a, id) => {
        if (current && id === current.id) a.setAttribute('aria-current', 'true');
        else a.removeAttribute('aria-current');
      });
    };
    addEventListener('scroll', () => { if (!waiting) { waiting = true; requestAnimationFrame(mark); } }, { passive: true });
    mark();
  }

  /* Copy and share */
  const copy = async (text, label) => {
    const before = label.textContent;
    try { await navigator.clipboard.writeText(text); label.textContent = 'Copied'; } catch { label.textContent = 'Copy failed'; }
    setTimeout(() => { label.textContent = before; }, 1800);
  };
  $$('[data-copy-link]').forEach((b) => b.addEventListener('click', () => copy(location.href.split('#')[0], $('span', b))));
  $$('[data-share]').forEach((b) => {
    if (!navigator.share) return;
    b.hidden = false;
    b.addEventListener('click', () => navigator.share({ title: document.title, url: location.href.split('#')[0] }).catch(() => {}));
  });
  $$('.highlight pre, pre.highlight').forEach((pre) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'copy-code';
    button.textContent = 'Copy';
    button.addEventListener('click', () => copy(pre.innerText, button));
    (pre.closest('div.highlight') || pre.parentElement).append(button);
  });

  /* YouTube loads only after a click */
  $$('[data-youtube]').forEach((box) => $('a', box).addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey) return;
    e.preventDefault();
    const frame = document.createElement('iframe');
    frame.src = `https://www.youtube-nocookie.com/embed/${box.dataset.youtube}?autoplay=1`;
    frame.title = $('a', box).getAttribute('aria-label');
    frame.allow = 'autoplay; encrypted-media; picture-in-picture';
    frame.allowFullscreen = true;
    box.replaceChildren(frame);
    frame.focus();
  }));

  /* Mermaid (a large library) loads only when a diagram is about to be seen */
  const diagrams = $$('.language-mermaid').map((block) => {
    const outer = block.closest('div.language-mermaid') || block.closest('pre') || block;
    const box = document.createElement('div');
    box.className = 'mermaid-box';
    box.setAttribute('role', 'img');
    box.setAttribute('aria-label', 'Flow diagram');
    const source = block.textContent;
    return { outer, box, source };
  }).filter((d, i, all) => all.findIndex((x) => x.outer === d.outer) === i);
  let mermaid;
  let round = 0;
  async function drawDiagrams(again) {
    if (!diagrams.length || (again && !mermaid)) return;
    mermaid ??= (await import('https://cdn.jsdelivr.net/npm/mermaid@11.12.0/dist/mermaid.esm.min.mjs')).default;
    const css = getComputedStyle(root);
    const c = (name) => css.getPropertyValue(name).trim();
    mermaid.initialize({
      startOnLoad: false,
      theme: 'base',
      fontFamily: 'Geist, sans-serif',
      themeVariables: {
        background: c('--page'), primaryColor: c('--surface'), primaryTextColor: c('--text'), primaryBorderColor: c('--line-strong'),
        lineColor: c('--muted'), textColor: c('--text'), edgeLabelBackground: c('--page'), fontSize: '15px',
      },
    });
    round += 1;
    for (const [i, d] of diagrams.entries()) {
      const { svg } = await mermaid.render(`diagram-${round}-${i}`, d.source);
      d.box.innerHTML = svg;
      // Wide charts scroll sideways instead of shrinking until they can't be read
      const drawing = $('svg', d.box);
      drawing.style.minWidth = `${Math.round(drawing.viewBox.baseVal.width * 0.75)}px`;
      if (d.box.scrollWidth > d.box.clientWidth) d.box.tabIndex = 0;
    }
  }
  if (diagrams.length) {
    diagrams.forEach((d) => d.outer.replaceWith(d.box));
    const near = new IntersectionObserver((entries) => {
      if (entries.some((e) => e.isIntersecting)) { near.disconnect(); drawDiagrams().catch(() => diagrams.forEach((d) => { d.box.textContent = d.source; })); }
    }, { rootMargin: '600px 0px' });
    diagrams.forEach((d) => near.observe(d.box));
  }
})();
