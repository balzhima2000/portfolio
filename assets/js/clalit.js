// Clalit case: the footnote sidenote and the section side navigation.
(function () {
  // ── Sidenote: click the underlined phrase to show its source ──
  const btn = document.querySelector('.c-note-btn');
  const note = document.getElementById('note-1');
  if (btn && note) {
    const set = (open) => {
      note.classList.toggle('open', open);
      btn.setAttribute('aria-expanded', String(open));
    };
    btn.addEventListener('click', () => set(!note.classList.contains('open')));
    document.addEventListener('click', (e) => {
      if (!note.contains(e.target) && e.target !== btn) set(false);
    });
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') set(false); });
  }

  // ── Side navigation ──
  const toc = document.querySelector('.c-toc');
  if (!toc) return;
  const links = Array.from(toc.querySelectorAll('a'));
  const items = links.map((a) => a.parentElement);
  const sections = links.map((a) => document.querySelector(a.getAttribute('href')));
  const bands = Array.from(document.querySelectorAll('.c-figure, .footer'));

  // Show it once the case body is reached; step aside while a full-width band
  // (dark screens, footer) passes behind it, since the lines would vanish into it.
  function update() {
    const mid = window.innerHeight / 2;
    const box = toc.querySelector('ul').getBoundingClientRect();
    const covered = bands.some((el) => {
      const r = el.getBoundingClientRect();
      return r.left < 70 && r.top < box.bottom + 8 && r.bottom > box.top - 8;
    });
    const started = sections[0].getBoundingClientRect().top < mid;
    toc.classList.toggle('hidden', !started || (covered && !toc.classList.contains('open')));

    let current = 0;
    sections.forEach((s, i) => { if (s.getBoundingClientRect().top < mid) current = i; });
    links.forEach((a, i) => {
      a.classList.toggle('active', i === current);
      if (i === current) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
  }

  // Hover: lines turn into names, spread apart, and the one under the pointer steps right.
  function spread(focus) {
    items.forEach((li, i) => {
      const open = toc.classList.contains('open');
      li.style.transform = open ? `translateY(${(i - (items.length - 1) / 2) * 12}px)` : '';
      const d = focus < 0 ? 3 : Math.abs(i - focus);
      li.querySelector('.name').style.setProperty('--indent', `${Math.max(0, 3 - d) * 4}px`);
    });
  }
  const open = (on, focus = -1) => { toc.classList.toggle('open', on); spread(focus); };
  toc.addEventListener('mouseenter', () => open(true));
  toc.addEventListener('mouseleave', () => { open(false); update(); });
  toc.addEventListener('focusin', (e) => open(true, links.indexOf(e.target)));
  toc.addEventListener('focusout', (e) => { if (!toc.contains(e.relatedTarget)) open(false); });
  links.forEach((a, i) => {
    a.addEventListener('mouseenter', () => spread(i));
    a.addEventListener('click', (e) => {
      e.preventDefault();
      if (typeof lenis !== 'undefined') lenis.scrollTo(sections[i], { offset: 0 });
      else sections[i].scrollIntoView({ behavior: 'smooth' });
      history.replaceState(null, '', a.getAttribute('href'));
    });
  });

  window.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  update();

  // The site's custom cursor can't follow the pointer into the prototype frame.
  const frame = document.querySelector('.c-proto iframe');
  if (frame) frame.addEventListener('mouseenter', () => {
    const c = document.getElementById('harmonic-cursor-root');
    if (c) c.style.display = 'none';
  });
})();
