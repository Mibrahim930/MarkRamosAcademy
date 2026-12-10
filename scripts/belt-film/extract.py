#!/usr/bin/env python3
"""Lift the belt out of a generated clip as transparent frames.

extract.py <video> <outdir> <width> <height> [frames=96]

The clip shows a still jacket and a moving belt, and ends on the jacket alone.
The jacket (the last frames) is the clean plate; whatever is darker or more
coloured than the plate is belt. Output: outdir/000.webp ... (RGBA), trimmed to
the part where the belt moves, plus meta.json.
"""
import json, subprocess, sys, os
import numpy as np
from PIL import Image

video, out, W, H = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
N = int(sys.argv[5]) if len(sys.argv) > 5 else 96
os.makedirs(out, exist_ok=True)
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', video, '-vf', f'scale={W}:{H}:force_original_aspect_ratio=increase:flags=lanczos,crop={W}:{H}', '-pix_fmt', 'rgb24', '-f', 'rawvideo', '-'], capture_output=True, check=True).stdout
frames = np.frombuffer(raw, np.uint8).reshape(-1, H, W, 3)
T = len(frames)
plate = np.median(frames[-6:].astype(np.float32), axis=0)
plate = np.maximum(plate, 1)

LO, HI = 0.10, 0.80
def matte(fr):
    px = fr.astype(np.float32)
    ratio = np.clip(px / plate, 0, 1)
    a = 1 - ratio.min(axis=2)
    a = np.clip((a - LO) / (HI - LO), 0, 1)
    fg = np.where(a[..., None] > 0.02, (px - (1 - a[..., None]) * plate) / np.maximum(a[..., None], 0.02), 0)
    return a, np.clip(fg, 0, 255)

alphas = []
for i in range(T):
    a, _ = matte(frames[i])
    alphas.append(a > 0.5)
area = np.array([m.sum() for m in alphas])
moved = np.array([(alphas[i] ^ alphas[0]).sum() for i in range(T)])
first = max(0, int(np.argmax(moved > 0.004 * area[0])) - 2)
gone = np.nonzero(area > 0.0005 * W * H)[0]
last = min(T - 1, int(gone[-1]) + 1) if len(gone) else T - 1
idx = np.round(np.linspace(first, last, N - 1)).astype(int)
sizes = 0
for k, i in enumerate(idx):
    a, fg = matte(frames[i])
    rgba = np.dstack([fg, a * 255]).astype(np.uint8)
    p = os.path.join(out, f'{k:03d}.webp')
    Image.fromarray(rgba, 'RGBA').save(p, 'WEBP', quality=78, method=6, alpha_quality=85)
    sizes += os.path.getsize(p)
p = os.path.join(out, f'{N - 1:03d}.webp')
Image.fromarray(np.zeros((H, W, 4), np.uint8), 'RGBA').save(p, 'WEBP', quality=80)
sizes += os.path.getsize(p)
Image.fromarray(plate.astype(np.uint8), 'RGB').save(os.path.join(out, 'plate.png'))
json.dump({'frames': N, 'width': W, 'height': H, 'source_frames': [int(first), int(last)], 'bytes': sizes}, open(os.path.join(out, 'meta.json'), 'w'))
print(f'{video}: {T} frames, belt moves {first}..{last}, wrote {N} frames, {sizes/1e6:.2f} MB')
