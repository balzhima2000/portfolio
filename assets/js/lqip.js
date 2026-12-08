// Blurred loading placeholders.
// Each img.lqip (and archive video.lqip) carries a tiny blurred copy of itself as an inline
// background-image (written by tools/lqip.py). Here we wait for the real
// picture, play a short blur-to-sharp step, then drop the placeholder so it
// never shows through transparent PNGs. Pictures that are already loaded
// (cached) skip the animation.
(function () {
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function done(img) {
    img.classList.remove('is-sharpening');
    img.classList.add('is-loaded');
  }

  function sharpen(img) {
    if (reduce) { done(img); return; }
    img.classList.add('is-sharpening');
    img.addEventListener('animationend', function () { done(img); }, { once: true });
    // safety net in case animationend never fires (element hidden, etc.)
    setTimeout(function () { done(img); }, 1200);
  }

  document.querySelectorAll('img.lqip').forEach(function (img) {
    if (img.complete && img.naturalWidth) { done(img); return; }
    img.addEventListener('load', function () {
      // decode first so the sharp frame is ready when the blur starts lifting
      (img.decode ? img.decode().catch(function () {}) : Promise.resolve())
        .then(function () { sharpen(img); });
    }, { once: true });
    // on error keep the blurred placeholder rather than a broken-image icon
  });

  // Archive videos: the placeholder is their first frame, cleared once a
  // real frame can be shown.
  document.querySelectorAll('video.lqip').forEach(function (vid) {
    if (vid.readyState >= 2) { done(vid); return; }
    vid.addEventListener('loadeddata', function () { sharpen(vid); }, { once: true });
  });
})();
