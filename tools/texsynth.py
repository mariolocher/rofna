"""Seamless, non-mirrored texture synthesis from a small swatch (patch quilting, periodic).

synth(img, W, H) -> PIL.Image of size W x H that tiles seamlessly (REPEAT) and has no mirror symmetry.
Patches are drawn from the source at 1:1 pixel scale. Each patch is picked among random candidates to match what is
already placed around it (including the wrap-around), then pasted with a narrow feathered seam so veins/grain stay sharp.
"""
import numpy as np
from PIL import Image


def synth(img, W=1024, H=512, patch=64, overlap=20, ncand=300, seed=1, keep=24, feather=7, match=True):
    src = np.asarray(img.convert('RGB'), np.float32)
    sh, sw, _ = src.shape
    patch = min(patch, sh - 2, sw - 2)
    overlap = min(overlap, patch // 2)
    stride = patch - overlap
    jit = max(0, overlap // 2 - 2)                          # random patch offsets break the grid regularity
    nx, ny = -(-W // stride), -(-H // stride)               # ceil: patches wrap around the torus
    rng = np.random.default_rng(seed)
    out = np.zeros((H, W, 3), np.float32)
    filled = np.zeros((H, W), bool)
    d1 = np.minimum(np.arange(patch), patch - 1 - np.arange(patch)).astype(np.float32)   # distance to the patch edge
    alpha = np.clip((np.minimum.outer(d1, d1) - overlap / 2 + feather) / (2 * feather), 0, 1)
    py, px = np.mgrid[0:patch, 0:patch]
    for j in range(ny):
        for i in range(nx):
            jy_, jx_ = rng.integers(-jit, jit + 1, 2)
            ys = (j * stride + jy_ + py) % H
            xs = (i * stride + jx_ + px) % W
            have = filled[ys, xs]
            cx = rng.integers(0, sw - patch + 1, ncand)
            cy = rng.integers(0, sh - patch + 1, ncand)
            if have.sum() > 40:
                idx = np.flatnonzero(have.ravel())
                if len(idx) > 600:
                    idx = rng.choice(idx, 600, replace=False)
                cur = out[ys, xs].reshape(-1, 3)[idx]
                oy, ox = py.ravel()[idx], px.ravel()[idx]
                cand = src[(cy[:, None] + oy[None, :]), (cx[:, None] + ox[None, :])]
                err = ((cand - cur[None]) ** 2).mean(axis=(1, 2))
                k = rng.choice(np.argsort(err)[:keep])
            else:
                k = rng.integers(0, ncand)
            p = src[cy[k]:cy[k] + patch, cx[k]:cx[k] + patch]
            a = np.where(have, alpha, 1.0)[..., None].astype(np.float32)
            out[ys, xs] = out[ys, xs] * (1 - a) + p * a
            filled[ys, xs] = True
    if match:                                              # restore the swatch's contrast (selection favours bland patches)
        mo, so = out.mean((0, 1)), out.std((0, 1)) + 1e-6
        ms, ss = src.mean((0, 1)), src.std((0, 1))
        out = (out - mo) / so * ss + ms
    return Image.fromarray(np.clip(out + 0.5, 0, 255).astype(np.uint8))
