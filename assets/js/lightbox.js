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

  // Controls follow the viewer design in Figma (Portfolio Page | Clalit Case
  // Study, "Desktop - 1"): thin chevrons and a thin ✕, with a soft rounded
  // plate behind each on hover. Styles go in one <style> so :hover works.
  const css = document.createElement('style');
  css.textContent = `
    #lightbox .lb-btn {
      position: absolute; display: block; padding: 0; margin: 0;
      border: 0; background: transparent; color: #fff; cursor: pointer;
      transition: background-color .15s ease;
    }
    #lightbox .lb-btn svg { display: block; }
    #lightbox .lb-btn:hover, #lightbox .lb-btn:focus-visible {
      background: rgba(255,255,255,0.15); outline: none;
    }
    #lightbox .lb-arrow {
      top: 50%; transform: translateY(-50%);
      width: 26px; height: 51px; border-radius: 13px;
    }
    #lightbox .lb-prev { left: 40px; }
    #lightbox .lb-next { right: 40px; }
    #lightbox .lb-close {
      top: 23px; right: 31px; width: 30px; height: 44px; border-radius: 15px;
    }
    @media (max-width: 600px) {
      #lightbox .lb-prev { left: 8px; }
      #lightbox .lb-next { right: 8px; }
      #lightbox .lb-close { top: 12px; right: 12px; }
    }
  `;
  document.head.appendChild(css);

  const icon = (d, w, h) =>
    `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" fill="none" aria-hidden="true">` +
    `<path d="${d}" stroke="currentColor" stroke-width="1.2" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

  function button(cls, label, svg) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'lb-btn ' + cls;
    b.setAttribute('aria-label', label);
    b.innerHTML = svg;
    return b;
  }

  const prev  = button('lb-arrow lb-prev', 'Previous image', icon('M15.7 12 10 25.4l5.7 13.4', 26, 51));
  const next  = button('lb-arrow lb-next', 'Next image',     icon('M10 12l5.7 13.4L10 38.8', 26, 51));
  const close = button('lb-close', 'Close',                  icon('M10 12l10 20M20 12 10 32', 30, 44));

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
