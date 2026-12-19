"""Prepare the attribution shipped inside the HTML, independent of network access."""
from urllib.request import urlopen

from source import ROOT

URL = "https://raw.githubusercontent.com/Slicer/Slicer/main/License.txt"
TEXT = """SPL/NAC Brain Atlas · January 2017
https://www.openanatomy.org/atlas-pages/atlas-spl-nac-brain.html
https://www.openanatomy.org/atlases/nac/brain-2017-01.zip

Michael Halle, Florin Talos, Marianna Jakab, Nikos Makris, Dominic Meier,
Laurence Wald, Bruce Fischl, Ron Kikinis.
Surgical Planning Laboratory, Brigham and Women's Hospital, Harvard Medical
School; Athinoula A. Martinos Center for Biomedical Imaging and Center for
Morphometric Analysis, Massachusetts General Hospital, Harvard Medical School.
Additional contributors: Ilwoo Lyu, Martin Styner, Samira Farough, Ibraheem
Naeem, Maria Naeem, George Papadimitriou, Madiha Tahir.
Funding: NIH P41 RR013218, P41 EB015902; Google Faculty Research Award.

本教学版是修改作品，并非原始产品。采用 1 mm 单例分割标签，提取、平滑和简化脑部
表面，另加中英名称、教学配色、局部示意、功能解释和连接。未包含原始影像或原版浏览器。
不用于诊断、治疗或手术定位。原作者、机构及资助者未对本应用作出背书。
Modified educational derivative: remeshed, smoothed, decimated, recolored,
translated and selectively annotated. No endorsement by the original authors.

3D Slicer Contribution and Software License Agreement, version 1.0 (2005-12-20)
https://github.com/Slicer/Slicer/blob/main/License.txt

All or portions of this licensed product (such portions are the "Software") have been obtained under license from The Brigham and Women's Hospital, Inc. and are subject to the following terms and conditions:

"""
if __name__ == "__main__":
    with urlopen(URL, timeout=30) as response:
        license_text = response.read().decode().replace("\r\n", "\n")
    parts = license_text[license_text.index("PART B. DOWNLOADING AGREEMENT"):]
    assert "PART C. MISCELLANEOUS" in parts and "8. This Software License" in parts
    out = ROOT / "assets" / "SPL-NAC-LICENSE.txt"
    out.parent.mkdir(exist_ok=True)
    out.write_text(TEXT + parts, encoding="utf-8")
