"""Remove only the empty margins around partner logos.

The logo pixels are copied unchanged: the file is cropped to the bounding box of
non-empty pixels (transparent, or uniform white around UNDP), plus a 2 px margin.
No resizing, recolouring or retouching. Usage: python3 scripts/trim-logos.py public/partners/*.png
"""
import sys
from PIL import Image, ImageChops

def content_box(im):
    alpha = im.getchannel("A").point(lambda v: 255 if v > 8 else 0).getbbox()
    rgb = Image.alpha_composite(Image.new("RGBA", im.size, (255, 255, 255, 255)), im).convert("RGB")
    nonwhite = ImageChops.difference(rgb, Image.new("RGB", im.size, (255, 255, 255))).convert("L").point(lambda v: 255 if v > 20 else 0).getbbox()
    boxes = [b for b in (alpha, nonwhite) if b]
    # the smaller box wins: transparent margins, or an opaque white border
    return min(boxes, key=lambda b: (b[2] - b[0]) * (b[3] - b[1]))

for path in sys.argv[1:]:
    im = Image.open(path).convert("RGBA")
    l, t, r, b = content_box(im)
    m = 2
    box = (max(0, l - m), max(0, t - m), min(im.width, r + m), min(im.height, b + m))
    if box == (0, 0, im.width, im.height):
        print(f"{path}: unchanged {im.size}")
        continue
    im.crop(box).save(path, optimize=True)
    print(f"{path}: {im.size} -> {(box[2]-box[0], box[3]-box[1])}")
