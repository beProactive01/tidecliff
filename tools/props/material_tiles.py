"""Seam quilting and RGB encoding for generated material tiles."""
import numpy as np
from PIL import Image


def stitch(image):
    """Join opposite margins along a low-error path with a soft 4-pixel transition."""
    h, w, _ = image.shape
    width = w // 7
    period = w - width
    left, right = image[:, :width], image[:, period:]
    diff = np.mean(np.square(left - right), axis=2)
    diff[:, :4] += 1e5
    diff[:, -4:] += 1e5
    steps = np.zeros((h, width), dtype=int)
    cost = diff[0]
    for y in range(1, h):
        pad = np.pad(cost, 1, constant_values=np.inf)
        candidates = np.stack([pad[:width], pad[1:-1], pad[2:]])
        steps[y] = np.argmin(candidates, axis=0) - 1
        cost = candidates.min(axis=0) + diff[y]
    path = np.zeros(h, dtype=int)
    path[-1] = np.argmin(cost)
    for y in range(h-1, 0, -1):
        path[y-1] = path[y] + steps[y, path[y]]
    slope = np.clip((np.arange(width) - path[:, None] + 2) / 4, 0, 1)[..., None]
    out = image[:, :period].copy()
    out[:, :width] = right * (1-slope) + left * slope
    return out


def as_image(data):
    return Image.fromarray(np.clip(data, 0, 255).round().astype(np.uint8))
