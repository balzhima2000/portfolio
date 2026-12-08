# portfolio
Balzhima's Portfolio

## Adding or swapping images

Images show a blurred preview while they load. After adding or replacing an
image (or an Archive video), run this once and commit the result:

    python3 tools/lqip.py

It writes a tiny blurred copy into each `<img>` tag (needs Pillow; videos also
need ffmpeg). The `<script src="assets/js/lqip.js">` is already on every page.
