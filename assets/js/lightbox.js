// Fullscreen viewer for the site's images (and Archive's looping videos).
// Click a picture to see it full-size; arrows / ← → page through the others in
// its group, ✕ / Escape / click-outside close. One shared script for every
// page: case pages, Archive and Works.
//
// Groups: pictures inside the same .swiper-wrapper (a Works card) page through
// each other only; everything else on the page is one group. Placeholders
// (coming.png) and the Coming Soon card are skipped.
(function () {
  const SELECTOR = '.case-img, .archive-img, .archive-item video, .wc-thumb';

  const all = Array.from(document.querySelectorAll(SELECTOR)).filter((el) =>
    !(el.getAttribute('src') || '').includes('coming.png') &&
    !el.closest('.under-construction'));
  if (!all.length) return;

  const groups = new Map();
  all.forEach((el) => {
    const key = el.closest('.swiper-wrapper') || document.body;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(el);
  });

  let items = [];
  let current = 0;

  const overlay = document.createElement('div');
  overlay.id = 'lightbox';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', 'Image viewer');
  Object.assign(overlay.style, {
    display: 'none', position: 'fixed', inset: '0',
    background: 'rgba(0,0,0,0.85)', zIndex: '999',
    alignItems: 'center', justifyContent: 'center',
  });

  const media = {
    maxHeight: '90vh', maxWidth: '92vw', width: 'auto', height: 'auto',
    objectFit: 'contain', userSelect: 'none', display: 'none',
  };

  const img = document.createElement('img');
  Object.assign(img.style, media);

  const vid = document.createElement('video');
  Object.assign(vid.style, media);
  vid.autoplay = true;
  vid.loop = true;
  vid.muted = true;
  vid.playsInline = true;

  const btnStyle = {
    position: 'absolute', top: '50%', transform: 'translateY(-50%)',
    background: 'none', border: 'none', color: '#fff',
    fontSize: '32px', cursor: 'pointer', padding: '20px', opacity: '0.6',
    fontFamily: 'inherit', lineHeight: '1',
  };

  const prev = document.createElement('button');
  prev.textContent = '←';
  prev.setAttribute('aria-label', 'Previous image');
  Object.assign(prev.style, { ...btnStyle, left: '20px' });

  const next = document.createElement('button');
  next.textContent = '→';
  next.setAttribute('aria-label', 'Next image');
  Object.assign(next.style, { ...btnStyle, right: '20px' });

  const close = document.createElement('button');
  close.textContent = '✕';
  close.setAttribute('aria-label', 'Close');
  Object.assign(close.style, {
    position: 'absolute', top: '20px', right: '20px',
    background: 'none', border: 'none', color: '#fff',
    fontSize: '20px', cursor: 'pointer', opacity: '0.6', lineHeight: '1',
    fontFamily: 'inherit',
  });

  overlay.append(prev, img, vid, next, close);
  document.body.appendChild(overlay);

  function show(index) {
    current = index;
    const el = items[current];
    const isVideo = el.tagName === 'VIDEO';

    img.style.display = isVideo ? 'none' : 'block';
    vid.style.display = isVideo ? 'block' : 'none';

    if (isVideo) {
      img.removeAttribute('src');
      vid.src = el.currentSrc || el.src;
      vid.play().catch(() => {});
    } else {
      vid.pause();
      vid.removeAttribute('src');
      img.src = el.currentSrc || el.src;
      img.alt = el.getAttribute('alt') || '';
    }
  }

  function open(group, index) {
    items = group;
    // A single picture has nothing to page through, so hide the arrows.
    const many = items.length > 1;
    prev.style.display = many ? '' : 'none';
    next.style.display = many ? '' : 'none';
    show(index);
    overlay.style.display = 'flex';
  }

  function closeViewer() {
    overlay.style.display = 'none';
    vid.pause();
    vid.removeAttribute('src');
  }

  groups.forEach((group) => {
    group.forEach((el, i) => {
      el.style.cursor = 'pointer';
      el.addEventListener('click', (e) => {
        // On Works the whole card links to the case; a photo opens the viewer.
        e.stopPropagation();
        open(group, i);
      });
    });
  });

  prev.addEventListener('click', (e) => { e.stopPropagation(); show((current - 1 + items.length) % items.length); });
  next.addEventListener('click', (e) => { e.stopPropagation(); show((current + 1) % items.length); });
  close.addEventListener('click', closeViewer);
  overlay.addEventListener('click', (e) => { if (e.target === overlay) closeViewer(); });

  document.addEventListener('keydown', (e) => {
    if (overlay.style.display === 'none') return;
    if (e.key === 'ArrowLeft' && items.length > 1)  prev.click();
    if (e.key === 'ArrowRight' && items.length > 1) next.click();
    if (e.key === 'Escape') closeViewer();
  });
})();
