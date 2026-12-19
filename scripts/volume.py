"""Read the original 1 mm label map, in millimetres (right, superior, posterior)."""
from io import BytesIO

import nrrd
import numpy as np
from scipy import ndimage

from regions import REGIONS
from source import acquire

PREFIX = "brain-2017-01/"


class Volume:
    def __init__(self):
        with acquire() as zf:
            source = BytesIO(zf.read(PREFIX + "volumes/labels/hncma-atlas.nrrd"))
            table = zf.read(PREFIX + "colortables/hncma-atlas-lut.ctbl")
        self.names = {int(s.split()[0]): s.split()[1] for s in table.decode().splitlines()
                      if s and s[0].isdigit()}
        h = nrrd.read_header(source)
        assert h["space"] == "left-posterior-superior"
        assert np.array_equal(h["space directions"], [[0, 1, 0], [0, 0, -1], [1, 0, 0]])
        assert np.array_equal(h["space origin"], [-128, -128, 128])
        raw = nrrd.read_data(h, source)
        # voxel (i,j,k) -> (128-k,128-j,i-128); this is a proper rotation of RAS.
        self.labels = np.ascontiguousarray(raw.transpose(2, 1, 0)[::-1, ::-1])
        self.origin = np.array([-127., -127., -128.])
        self.bounds = ndimage.find_objects(self.labels)
        active = {i for i, sl in enumerate(self.bounds, 1) if sl and 1 < i < 4000}
        assert active == REGIONS.keys(), active ^ REGIONS.keys()
        self.midline = np.median(self.points(3008)[:, 0])
        self.ac = np.median(self.points(142)[np.abs(self.points(142)[:, 0] - self.midline) < 3], axis=0)

    def points(self, label):
        area = self.bounds[label - 1]
        ijk = np.argwhere(self.labels[area] == label)
        return ijk + [s.start for s in area] + self.origin


if __name__ == "__main__":
    v = Volume()
    print("Right / superior / posterior (mm). AC:", v.ac, "midline:", v.midline)
    for idx in [142, 11, 50, 12, 51, 13, 25, 26, 58, 17, 18, 40, 66, 71, 79, 84, 35, 61,
                383, 388, 3004, 3008, 3011, 1012, 1014, 1024, 1022, 1028, 1027,
                1002, 1000, 1023, 1025, 1030, 1011, 323, 324]:
        p = v.points(idx)
        print(idx, v.names[idx], p.mean(0).round(1), p.min(0), p.max(0))
    for idx, r in REGIONS.items():
        dx = v.points(idx)[:, 0].mean() - v.midline
        if (r["side"] == "L" and dx >= 0) or (r["side"] == "R" and dx <= 0):
            print("Check small/midline structure:", idx, dx)
