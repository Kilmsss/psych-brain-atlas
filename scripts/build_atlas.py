"""Reconstruct the SPL/NAC brain labels as individual, pickable WebGL meshes.

The only input volume is the original subject's own segmentation. Derived
teaching patches always use a strict subset of their parent label's voxels.
"""
import csv
import hashlib
import json
from pathlib import Path

import fast_simplification
import numpy as np
from scipy import ndimage, sparse
from skimage.measure import marching_cubes

from regions import REGIONS
from source import ARCHIVE, ROOT
from volume import Volume

DATA = ROOT / "src" / "data"
ASSETS = ROOT / "assets"
SHA256 = "0db330e943c048ffb36aab5c914f699267886af62bac7eb4485267b96c56d234"
SCALE = 128


def patches(v):
    """Approximate territories, not functional or histological boundaries."""
    for label in [12, 51]:
        p = v.points(label)
        lateral = np.abs(p[:, 0] - v.midline)
        # Postcommissural, biased to the lateral part of the putamen.
        take = (p[:, 2] > v.ac[2]) & (lateral >= np.median(lateral))
        yield label, "post", p[take], "前连合冠状面之后、偏外侧的壳核体素；外侧范围采用距中线的中位数近似。"
    for label in [11, 50]:
        p = v.points(label)
        yield label, "ant", p[p[:, 2] < v.ac[2]], "以前连合冠状面前方的尾状核示意前部。"
    for label in [1000, 2000]:
        p = v.points(label)
        yield label, "ant", p[p[:, 2] < np.median(p[:, 2])], "取岛叶前半部示意前岛，未区分岛短回及细胞构筑。"
    for label in [1027, 2027]:
        p = v.points(label)
        keep = (p[:, 1] > np.quantile(p[:, 1], .34)) & (p[:, 2] > np.quantile(p[:, 2], .12))
        yield label, "dl", p[keep], "以额中回前部靠背侧区域示意背外侧前额叶，避开最前端；并非布罗德曼分区。"
    for label in [1028, 2028]:
        p = v.points(label)
        medial = np.abs(p[:, 0] - v.midline) < 13
        mpfc = medial & (p[:, 2] < v.ac[2] - 27)
        yield label, "med", p[mpfc], "以额上回内侧靠前部分示意内侧前额叶，范围限于本例额上回内。"
        sma = medial & (p[:, 2] >= v.ac[2]) & (p[:, 1] >= 40)
        yield label, "sma", p[sma], "取前连合冠状面之后的额上回后内侧高位区域，示意辅助运动区。"
    # A landmark within the midbrain, medial to SN and ventral to the red
    # nuclei. Do not imply a separately segmented VTA or laterality here.
    sn = np.vstack([v.points(i) for i in (66, 71)]).mean(0)
    red = np.vstack([v.points(i) for i in (79, 84)]).mean(0)
    p = v.points(40)
    keep = (np.abs(p[:, 0] - sn[0]) <= 4) & (np.abs(p[:, 1] - sn[1]) < 3)
    keep &= (p[:, 2] >= sn[2] - 5) & (p[:, 2] < red[2])
    yield 40, "vta", p[keep], "仅在中脑主体内标出黑质内侧、红核腹侧的被盖邻域。原图谱未分割 VTA，不能作为核团边界。"
    p = v.points(3008)
    yield 3008, "top", p[p[:, 1] >= p[:, 1].max() - 2], "以垂体漏斗最上端为正中隆起邻近地标。原图谱没有正中隆起的独立分割。"


def smooth(vertices, faces, cycles):
    # Taubin smoothing: remove voxel stair steps with little volume shrinkage.
    a, b, c = faces.T
    edges = sparse.csr_matrix((np.ones(faces.size), (np.r_[a, b, c], np.r_[b, c, a])),
                              shape=(len(vertices),) * 2)
    edges = edges + edges.T
    weights = 1 / np.maximum(1, np.asarray(edges.sum(1)))
    for _ in range(cycles):
        for factor in (.54, -.52):
            vertices += factor * ((edges @ vertices) * weights - vertices)
    return vertices


def surface(points, label):
    low = points.min(0) - 4
    coords = (points - low).astype(int)
    field = np.zeros(coords.max(0) + 5, dtype=np.float32)
    field[tuple(coords.T)] = 1
    # Small thin structures need a gentler filter than the gyral ribbon.
    sigma = .69 if REGIONS[label]["lobe"] else .56 if len(points) > 600 else .42
    field = ndimage.gaussian_filter(field, sigma)
    xyz, tri, _, _ = marching_cubes(field, .415, gradient_direction="ascent", allow_degenerate=False)
    count = len(tri)
    fraction = .145 if label in (2, 41, 7, 46) else .26
    keep = min(102000, max(360, int(fraction * count + 5 * np.sqrt(count))))
    if keep < count:
        xyz, tri = fast_simplification.simplify(xyz, tri, target_count=keep)
    xyz = smooth(xyz.astype(float) + low, tri, 5 if count > 3000 else 3)
    assert len(xyz) < 65536 and tri.max() < len(xyz)
    a, b, c = xyz[tri].transpose((1, 0, 2))
    normal = np.cross(b-a, c-a)
    assert np.einsum("ij,ij->", a, normal) > 0, label
    normals = np.zeros_like(xyz)
    for vertex in tri.T:
        np.add.at(normals, vertex, normal)
    normals /= np.maximum(1e-8, np.linalg.norm(normals, axis=1)[:, None])
    local = ndimage.map_coordinates(ndimage.gaussian_filter(field, 2.3),
                                    (xyz + normals - low).T, order=1)
    return xyz, tri, normals, local


def write_mesh(out, v, occlusion, label, points):
    xyz, tri, normals, local = surface(points, label)
    # Sample tissue outside the local surface for sulcal ambient occlusion.
    near, far = [ndimage.map_coordinates(grid, (xyz + normals * d - v.origin).T, order=1)
                 for grid, d in zip(occlusion, (1.6, 3.5))]
    ao = np.clip(.58 * near + .42 * far, 0, 1)
    # One 16-bit position triple, two baked 8-bit shading terms per vertex,
    # then 16-bit triangle indices. All offsets remain 2-byte aligned.
    offset = out.tell()
    out.write(np.rint(xyz * SCALE).astype("<i2").tobytes())
    out.write(np.rint(255 * np.c_[ao, local]).astype("u1").tobytes())
    out.write(tri.astype("<u2").tobytes())
    # An actual labelled voxel near the centroid, even for concave nuclei.
    anchor = points[np.argmin(np.sum((points - points.mean(0)) ** 2, axis=1))]
    assert v.labels[tuple((anchor - v.origin).astype(int))] == label
    return dict(id=label, start=offset, vertices=len(xyz), triangles=len(tri),
                voxels=len(points), anchor=anchor.astype(int).tolist())


def build():
    DATA.mkdir(exist_ok=True, parents=True)
    ASSETS.mkdir(exist_ok=True)
    v = Volume()
    with ARCHIVE.open("rb") as f:
        assert hashlib.file_digest(f, "sha256").hexdigest() == SHA256
    # Test paired anatomy by original label name AND relative position.
    for i, entry in REGIONS.items():
        if entry["side"] != "M":
            assert ("left" if entry["side"] == "L" else "right") in v.names[i].lower(), i
        if entry["side"] == "L":
            other = next(k for k, r in REGIONS.items() if r["zh"] == entry["zh"] and r["side"] == "R")
            assert v.points(i)[:, 0].mean() < v.points(other)[:, 0].mean(), i
    tissue = ((v.labels > 1) & (v.labels < 4000)).astype(np.float32)
    ao = [ndimage.gaussian_filter(tissue, sigma) for sigma in (2.6, 7.5)]
    regions, extra = [], []
    with (ASSETS / "atlas.bin").open("wb") as out:
        for i, entry in REGIONS.items():
            geom = write_mesh(out, v, ao, i, v.points(i))
            regions.append({**entry, **geom, "source": v.names[i]})
            if len(regions) % 40 == 0:
                print(len(regions), "structures:", out.tell(), "bytes", flush=True)
        for label, key, pts, method in patches(v):
            assert 0 < len(pts) < len(v.points(label))
            assert np.all(v.labels[tuple((pts - v.origin).astype(int).T)] == label)
            geom = write_mesh(out, v, ao, label, pts)
            extra.append({**geom, "patch": key, "method": method})
        print(len(regions), "regions,", len(extra), "teaching patches,",
              sum(r["triangles"] for r in regions + extra), "triangles,", out.tell(), "bytes")
    atlas = dict(scale=SCALE, origin=v.origin.tolist(), ac=v.ac.tolist(), sha256=SHA256,
                 regions=regions, patches=extra)
    (DATA / "atlas.json").write_text(json.dumps(atlas, ensure_ascii=False, indent=2), encoding="utf-8")
    with (ASSETS / "structures.csv").open("w", newline="", encoding="utf-8-sig") as f:
        w = csv.writer(f)
        w.writerow(["SPL/NAC ID", "分组", "侧别", "名称", "English", "缩写", "原始标签", "原体素数", "说明"])
        for r in regions:
            w.writerow(r[k] for k in ("id", "section", "side", "zh", "en", "abbr", "source", "voxels", "note"))


if __name__ == "__main__":
    build()
