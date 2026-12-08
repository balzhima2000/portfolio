// Fullscreen viewer for the site's images (and Archive's looping videos).
// Click a picture to see it full-size; arrows / ← → page through the others in
// the page, ✕ / Escape / click-outside close. One shared script for every
// page that shows it: case pages and Archive. (Works is left out on purpose:
// a click on a Works card opens that project's case page.)
// Placeholder images (coming.png) are skipped.
(function () {
  const SELECTOR = '.case-img, .archive-img, .archive-item video';

  const items = Array.from(document.querySelectorAll(SELECTOR))
    .filter((el) => !(el.getAttribute('src') || '').includes('coming.png'));
  if (!items.length) return;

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

  // A single picture has nothing to page through, so hide the arrows.
  if (items.length < 2) { prev.style.display = 'none'; next.style.display = 'none'; }

  function open(index) {
    show(index);
    overlay.style.display = 'flex';
  }

  function closeViewer() {
    overlay.style.display = 'none';
    vid.pause();
    vid.removeAttribute('src');
  }

  items.forEach((el, i) => {
    el.style.cursor = 'pointer';
    el.addEventListener('click', () => open(i));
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
