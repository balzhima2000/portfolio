#!/usr/bin/env python3
"""Add blurred loading placeholders to every <img> on the site.

For each local raster <img> (and each local <video>, using its first frame)
in the top-level *.html pages this script:
  - makes a tiny (16px wide) JPEG of the picture,
  - wraps it in an SVG that blurs it (the same trick Next.js uses for
    placeholder="blur"), and
  - writes it into the tag as an inline background-image, plus class="lqip".

assets/js/lqip.js then removes the placeholder once the real picture loads,
and assets/css/style.css animates the blur-to-sharp step.

Run it again whenever you add or swap an image (no build step on deploy):
    python3 tools/lqip.py
Needs Pillow (pip install pillow), and ffmpeg for videos (videos are skipped
without it). Safe to run repeatedly.
"""
import base64, io, re, shutil, subprocess, sys, tempfile
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SKIP = {"img/coming.png"}          # flat placeholder art, nothing to blur
TINY_W = 16

TAG_RE = re.compile(r"<(?:img|video)\b[^>]*>", re.S)

def first_frame(path):
    if not shutil.which("ffmpeg"):
        return None
    with tempfile.TemporaryDirectory() as d:
        out = Path(d) / "f.png"
        subprocess.run(["ffmpeg", "-loglevel", "error", "-y", "-i", str(path),
                        "-frames:v", "1", str(out)], check=True)
        return Image.open(out).copy()

def placeholder(path):
    im = first_frame(path) if path.suffix.lower() == ".mp4" else Image.open(path)
    if im is None:
        return None
    if getattr(im, "n_frames", 1) > 1:
        im.seek(0)
    im = im.convert("RGBA")
    w, h = im.size
    bg = Image.new("RGBA", im.size, (255, 255, 255, 255))
    im = Image.alpha_composite(bg, im).convert("RGB")
    tw = TINY_W
    th = max(1, round(h * tw / w))
    small = im.resize((tw, th), Image.LANCZOS)
    buf = io.BytesIO()
    small.save(buf, "JPEG", quality=70, optimize=True)
    b64 = base64.b64encode(buf.getvalue()).decode()
    sw, sh = 320, round(320 * h / w)
    svg = (
        f"<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 {sw} {sh}'>"
        "<filter id='b' color-interpolation-filters='sRGB'>"
        "<feGaussianBlur stdDeviation='20'/>"
        "<feColorMatrix values='1 0 0 0 0 0 1 0 0 0 0 0 1 0 0 0 0 0 100 -1' result='s'/>"
        "<feFlood x='0' y='0' width='100%' height='100%'/>"
        "<feComposite operator='out' in='s'/><feComposite in2='SourceGraphic'/>"
        "<feGaussianBlur stdDeviation='20'/></filter>"
        f"<image width='100%' height='100%' x='0' y='0' preserveAspectRatio='none' "
        f"filter='url(%23b)' href='data:image/jpeg;base64,{b64}'/></svg>"
    )
    # keep it readable-ish but safe inside a double-quoted HTML attribute
    svg = svg.replace("<", "%3C").replace(">", "%3E").replace('"', "'")
    return f"url(&quot;data:image/svg+xml;charset=utf-8,{svg}&quot;)", (w, h)

def attr(tag, name):
    m = re.search(rf'\s{name}="([^"]*)"', tag)
    return m.group(1) if m else None

def set_attr(tag, name, value):
    if attr(tag, name) is not None:
        return re.sub(rf'(\s{name}=")[^"]*(")', lambda m: m.group(1) + value + m.group(2), tag, count=1)
    return re.sub(r"\s*/?>$", lambda m: f' {name}="{value}"' + m.group(0), tag, count=1)

def process(tag, cache):
    src = attr(tag, "src")
    if not src or src.startswith(("http", "data:")) or src in SKIP:
        return tag
    if not src.lower().endswith((".webp", ".png", ".jpg", ".jpeg", ".mp4")):
        return tag
    path = ROOT / src.lstrip("/")
    if not path.exists():
        print(f"  missing: {src}", file=sys.stderr)
        return tag
    if src not in cache:
        cache[src] = placeholder(path)
    if cache[src] is None:
        print(f"  skipped (no ffmpeg): {src}", file=sys.stderr)
        return tag
    bg, (w, h) = cache[src]
    # inline style: drop any old placeholder, keep anything else
    style = attr(tag, "style") or ""
    style = re.sub(r"background-image:url\(&quot;data:image/svg\+xml[^;]*?;charset=utf-8,.*?&quot;\);?", "", style).strip()
    style = f"background-image:{bg};" + (style if style.startswith(";") or not style else style)
    tag = set_attr(tag, "style", style)
    classes = (attr(tag, "class") or "").split()
    if "lqip" not in classes:
        classes.append("lqip")
    tag = set_attr(tag, "class", " ".join(classes))
    # Videos: width/height give the box its shape before any frame arrives
    # (otherwise it starts as a 300x150 default box).
    if tag.startswith("<video") and attr(tag, "width") is None:
        tag = set_attr(tag, "width", str(w))
        tag = set_attr(tag, "height", str(h))
    # No width/height on images here: carousel thumbs size themselves in CSS, and a
    # width attribute would override that. Give other new images their
    # width/height in the HTML so the box (and placeholder) shows before load.
    return tag

def main():
    cache = {}
    for page in sorted(ROOT.glob("*.html")):
        html = page.read_text(encoding="utf-8")
        new = TAG_RE.sub(lambda m: process(m.group(0), cache), html)
        if new != html:
            page.write_text(new, encoding="utf-8")
            print(f"updated {page.name}")
    print(f"{len(cache)} placeholders")

if __name__ == "__main__":
    main()
