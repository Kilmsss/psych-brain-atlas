"""Small directory illustrations, rendered directly from the atlas meshes."""
import base64
from io import BytesIO
import json

import numpy as np
from PIL import Image, ImageDraw

from source import ROOT

DATA = ROOT / "src" / "data"
THUMB_COLORS = {
    "cortex": ["#e7a994", "#eeb69b", "#da9483"],
    "basal": ["#dc8663", "#f1b468", "#cc7f6a"],
    "limbic": ["#c88295", "#da9b83", "#e99d90"],
    "dien": ["#9c91c8", "#b5a6db", "#a292c1"],
    "stem": ["#e1b987", "#eac788", "#bca98d"],
    "cerebellum": ["#86acae", "#88b8b7", "#8bb7ac"],
    "csf": ["#6eb1d9", "#8bbced"],
    "white": ["#a8b7c7", "#cfd2dd", "#bcbccc"]
}


def thumbnail(group, regions, mesh, scale):
    cam = np.array([-.83, .39, -.46] if group in {"cortex", "stem", "limbic", "white"}
                   else [-.42, .48, -.86] if group not in {"cerebellum", "csf"} else [-.45, .33, .85])
    cam /= np.linalg.norm(cam)
    right = np.cross([0, 1, 0], cam)
    right /= np.linalg.norm(right)
    basis = np.stack([right, np.cross(right, cam), cam], axis=1)
    triangles, colors = [], []
    for r in regions:
        if r["group"] != group or r["id"] in {2, 41, 7, 46, 96, 77, 215}:
            continue
        n = r["vertices"]
        vertices = np.frombuffer(mesh, "<i2", 3*n, r["start"]).reshape(-1, 3) / scale
        indices = np.frombuffer(mesh, "<u2", 3*r["triangles"], r["start"]+8*n).reshape(-1, 3)
        tri = (vertices @ basis)[indices]
        norm = np.cross(tri[:, 2]-tri[:, 0], tri[:, 1]-tri[:, 0])
        take = norm[:, 2] > 0
        lit = norm[take] / np.linalg.norm(norm[take], axis=1)[:, None]
        luminance = .66 + .46 * (lit @ [-.32, -.62, .71])
        options = THUMB_COLORS[group]
        rgb = bytes.fromhex(options[r["id"] % len(options)][1:])
        triangles.append(tri[take])
        colors.append(np.clip(luminance[:, None] * np.array(list(rgb)), 20, 255))
    tri = np.concatenate(triangles)
    colors = np.concatenate(colors).astype("uint8")
    center = (tri.max((0, 1)) + tri.min((0, 1))) / 2
    factor = min(np.array([392, 322]) / np.ptp(tri[:, :, :2], axis=(0, 1)))
    pixels = ((tri[:, :, :2] - center[:2]) * factor + [208, 176]).reshape(-1, 6)
    image = Image.new("RGBA", (416, 352))
    draw = ImageDraw.Draw(image)
    for i in tri[:, :, 2].mean(1).argsort():
        draw.polygon(pixels[i].tolist(), tuple(colors[i]))
    buf = BytesIO()
    image.resize((104, 88), Image.Resampling.LANCZOS).save(buf, "PNG", optimize=True)
    return "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode()


if __name__ == "__main__":
    data = json.loads((DATA / "atlas.json").read_text(encoding="utf-8"))
    buf = (ROOT / "assets" / "atlas.bin").read_bytes()
    result = {key: thumbnail(key, data["regions"], buf, data["scale"]) for key in THUMB_COLORS}
    (DATA / "thumbnails.json").write_text(json.dumps(result), encoding="utf-8")
