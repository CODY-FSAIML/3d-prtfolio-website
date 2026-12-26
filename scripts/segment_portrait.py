import cv2
import numpy as np
from pathlib import Path
from PIL import Image, ImageOps

SRC = Path("public/models/images/ravi-portrait.jpeg")
OUT_PNG = Path("public/images/ravi-portrait-cutout.png")
OUT_WEBP = Path("public/images/ravi-portrait-cutout.webp")


def main():
    pil_img = ImageOps.exif_transpose(Image.open(SRC)).convert("RGB")
    rgb = np.array(pil_img)
    h, w = rgb.shape[:2]
    bgr = cv2.cvtColor(rgb, cv2.COLOR_RGB2BGR)
    gray = cv2.cvtColor(bgr, cv2.COLOR_BGR2GRAY)

    # Pure-black backdrop is near 0..3; hair/headphones have subtle detail >= 4.
    # Build a clean foreground mask from pixels > 3, then close interior gaps cleanly.
    non_black = (gray > 3).astype(np.uint8) * 255

    # Close small gaps along dark hair/headphone edges without expanding into backdrop
    k_close = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (17, 17))
    closed = cv2.morphologyEx(non_black, cv2.MORPH_CLOSE, k_close)

    # Keep only the largest connected component (the person)
    num_labels, labels, stats, _ = cv2.connectedComponentsWithStats(closed, connectivity=8)
    if num_labels > 1:
        largest = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))
        fg_bin = np.where(labels == largest, 255, 0).astype(np.uint8)
    else:
        fg_bin = closed

    # Fill any dark interior holes (pupils, dark hair strands, headphone cups, shirt folds)
    contours, _ = cv2.findContours(fg_bin, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    filled = np.zeros_like(fg_bin)
    cv2.drawContours(filled, contours, -1, 255, thickness=cv2.FILLED)

    # Bridge the tiny pure-black shadow notch on left temple hair using upper-head convex hull
    head_y0, head_y1 = int(h * 0.14), int(h * 0.31)
    head_slice = filled[head_y0:head_y1, :]
    hc, _ = cv2.findContours(head_slice, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    if hc:
        all_pts = np.vstack(hc)
        hull = cv2.convexHull(all_pts)
        cv2.drawContours(head_slice, [hull], -1, 255, thickness=cv2.FILLED)

    # Gentle 1px erosion + soft blur to remove any 1px black fringe halo
    k_erode = cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (3, 3))
    refined = cv2.erode(filled, k_erode, iterations=1)
    alpha = cv2.GaussianBlur(refined, (7, 7), 1.6)

    # Softly fade bottom 7% so torso emerges organically from portal mist
    bottom_start = int(h * 0.91)
    for y in range(bottom_start, h):
        t = 1.0 - (y - bottom_start) / max(1, (h - bottom_start))
        alpha[y, :] = (alpha[y, :].astype(np.float32) * (t ** 1.3)).astype(np.uint8)

    rgba = np.dstack([rgb, alpha])
    out_img = Image.fromarray(rgba, mode="RGBA")
    out_img.save(OUT_PNG, "PNG", optimize=True)
    out_img.save(OUT_WEBP, "WEBP", lossless=False, quality=92, method=6)

    print(f"Saved {OUT_PNG} ({OUT_PNG.stat().st_size} bytes) and {OUT_WEBP} ({OUT_WEBP.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
