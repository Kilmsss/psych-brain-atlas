"""Fetch the public SPL/NAC release once. No input MRI is shipped in the web app."""
from collections import Counter
from pathlib import Path
from subprocess import run
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
SOURCE = "https://www.openanatomy.org/atlases/nac/brain-2017-01.zip"
ARCHIVE = ROOT / ".cache" / SOURCE.split("/")[-1]


def acquire():
    if not ARCHIVE.exists():
        ARCHIVE.parent.mkdir(exist_ok=True)
        partial = ARCHIVE.with_suffix(".partial")
        run(["curl", "-fLsS", "--retry", "3", "--connect-timeout", "20",
             "-C", "-", "-o", str(partial), SOURCE], check=True)
        with ZipFile(partial) as archive:
            if archive.testzip() is not None:
                raise ValueError("Invalid atlas archive")
        partial.replace(ARCHIVE)
    return ZipFile(ARCHIVE)


if __name__ == "__main__":
    with acquire() as release:
        print(Counter(Path(p).suffix for p in release.namelist()))
        for entry in release.infolist():
            if not entry.is_dir() and Path(entry.filename).suffix.lower() not in {
                    ".vtk", ".vtp", ".obj", ".stl", ".png", ".jpg"}:
                print(entry.filename, entry.file_size)
