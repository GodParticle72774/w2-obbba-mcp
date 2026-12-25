"""Dependency-free icon generator, canonical rules sync, and reproducible release packager."""

from __future__ import annotations

import hashlib
import json
import math
from pathlib import Path
import struct
import sys
import zipfile
import zlib

ROOT = Path(__file__).resolve().parent
RULES_JSON = ROOT / "rules" / "irs_2026_w2_obbba.json"
PY_DATA_JSON = ROOT / "python" / "src" / "w2_obbba_2026" / "data" / "irs_2026_w2_obbba.json"
EXT_DIR = ROOT / "extension"
EXT_RULES_MJS = EXT_DIR / "rules_data.mjs"
DIST = ROOT / "dist"
ASSETS = DIST / "assets"
ICON_SIZES = (16, 32, 48, 128, 300)
VERSION = "1.0.0"


def _seg_dist(*, x: float, y: float, ax: float, ay: float, bx: float, by: float) -> float:
    dx, dy = bx - ax, by - ay
    t = min(1.0, max(0.0, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy)))
    return math.hypot(x - ax - t * dx, y - ay - t * dy)


def _pixel(x: float, y: float) -> tuple[int, int, int, int]:
    # Rounded dark-navy shield badge with crisp mint audit checkmark and W-2 header bars
    if math.hypot(max(abs(x - 50.0) - 27.0, 0.0), max(abs(y - 50.0) - 27.0, 0.0)) > 22.0:
        return (0, 0, 0, 0)
    navy = (14, 37, 56, 255)
    teal = (11, 107, 92, 255)
    mint = (124, 240, 210, 255)
    white = (244, 249, 251, 255)
    # Inner white form sheet
    if 21.0 <= x <= 79.0 and 16.0 <= y <= 84.0:
        if y <= 27.0:
            return teal
        # Checkmark badge on lower sheet
        if min(
            _seg_dist(x=x, y=y, ax=33.0, ay=58.0, bx=45.0, by=70.0),
            _seg_dist(x=x, y=y, ax=45.0, ay=70.0, bx=68.0, by=44.0),
        ) < 4.5:
            return teal
        # Two crisp ledger lines at top of sheet
        if (33.0 <= y <= 37.0 and 28.0 <= x <= 72.0) or (42.0 <= y <= 45.5 and 28.0 <= x <= 56.0):
            return mint
        return white
    return navy


def _png_chunk(tag: bytes, data: bytes) -> bytes:
    return struct.pack(">I", len(data)) + tag + data + struct.pack(">I", zlib.crc32(tag + data))


def render_icon_png(n: int) -> bytes:
    """Render an anti-aliased RGBA PNG icon using only Python stdlib."""
    raw = bytearray()
    scale = 6 if n <= 48 else 2
    for y in range(n):
        raw.append(0)
        for x in range(n):
            samples = [
                _pixel((x + (i + 0.5) / scale) * 100.0 / n, (y + (j + 0.5) / scale) * 100.0 / n)
                for i in range(scale)
                for j in range(scale)
            ]
            solid = [p for p in samples if p[3]]
            for ch in range(3):
                raw.append(round(sum(p[ch] for p in solid) / max(len(solid), 1)))
            raw.append(round(255 * len(solid) / len(samples)))
    header = struct.pack(">IIBBBBB", n, n, 8, 6, 0, 0, 0)
    return (
        b"\x89PNG\r\n\x1a\n"
        + _png_chunk(b"IHDR", header)
        + _png_chunk(b"IDAT", zlib.compress(bytes(raw), 9))
        + _png_chunk(b"IEND", b"")
    )


def sync_canonical_rules() -> None:
    """Sync canonical rules/irs_2026_w2_obbba.json to Python data and MV3 rules_data.mjs."""
    raw_text = RULES_JSON.read_text(encoding="utf-8")
    parsed = json.loads(raw_text)
    assert len(parsed["ttoc_codes"]) == 71, "Canonical rules must contain exactly 71 TD 10044 TTOCs."
    PY_DATA_JSON.parent.mkdir(parents=True, exist_ok=True)
    PY_DATA_JSON.write_text(raw_text, encoding="utf-8", newline="\n")
    js = (
        "// Auto-generated from rules/irs_2026_w2_obbba.json (Single Source of Truth)\n"
        "export const RULES = Object.freeze("
        + json.dumps(parsed, indent=2, ensure_ascii=False)
        + ")\n"
    )
    EXT_RULES_MJS.write_text(js, encoding="utf-8", newline="\n")


def generate_icons() -> None:
    """Generate 16, 32, 48, 128, and 300 px PNG icons."""
    ASSETS.mkdir(parents=True, exist_ok=True)
    (EXT_DIR / "icons").mkdir(parents=True, exist_ok=True)
    for n in ICON_SIZES:
        png = render_icon_png(n)
        (ASSETS / f"icon-{n}.png").write_bytes(png)
        if n != 300:
            (EXT_DIR / "icons" / f"{n}.png").write_bytes(png)


def _write_reproducible_zip(*, out_path: Path, entries: list[tuple[str, Path]]) -> str:
    with zipfile.ZipFile(out_path, "w") as zf:
        for arcname, src in sorted(entries, key=lambda pair: pair[0]):
            info = zipfile.ZipInfo(arcname, (2026, 12, 21, 0, 0, 0))
            info.create_system = 3
            info.external_attr = 0o100644 << 16
            zf.writestr(info, src.read_bytes(), zipfile.ZIP_DEFLATED, compresslevel=9)
    with zipfile.ZipFile(out_path, "r") as chk:
        assert chk.testzip() is None, f"Corrupt ZIP: {out_path}"
    return hashlib.sha256(out_path.read_bytes()).hexdigest()


def package_all() -> None:
    """Build Chrome MV3, Edge MV3, MIT Starter, and Commercial Polar Pack ZIPs + SHA256SUMS."""
    sync_canonical_rules()
    if not (ASSETS / "icon-300.png").is_file():
        generate_icons()

    ext_files = [
        "manifest.json",
        "index.html",
        "style.css",
        "app.mjs",
        "engine.mjs",
        "polar.mjs",
        "rules_data.mjs",
        "icons/16.png",
        "icons/32.png",
        "icons/48.png",
        "icons/128.png",
    ]
    actual_ext = {p.relative_to(EXT_DIR).as_posix() for p in EXT_DIR.rglob("*") if p.is_file()}
    assert set(ext_files) == actual_ext, f"Extension file mismatch: {actual_ext ^ set(ext_files)}"

    sums: list[str] = []

    # 1. Chrome & Edge MV3 ZIPs
    for browser in ("chrome", "edge"):
        out = DIST / f"w2_obbba_2026_{browser}_v{VERSION}.zip"
        digest = _write_reproducible_zip(
            out_path=out,
            entries=[(name, EXT_DIR / name) for name in ext_files],
        )
        sums.append(f"{digest}  {out.name}")

    # 2. MIT Starter Package ZIP (for PyPI / GitHub Action funnel)
    mit_entries: list[tuple[str, Path]] = [
        ("LICENSE", ROOT / "LICENSE"),
        ("README.md", ROOT / "python" / "README.md"),
        ("pyproject.toml", ROOT / "python" / "pyproject.toml"),
        ("action.yml", ROOT / "action.yml"),
        ("rules/irs_2026_w2_obbba.json", RULES_JSON),
    ]
    py_src = ROOT / "python" / "src"
    for p in sorted(py_src.rglob("*")):
        if p.is_file() and "__pycache__" not in p.parts:
            mit_entries.append(("src/" + p.relative_to(py_src).as_posix(), p))
    mit_out = DIST / f"w2_obbba_2026_mit_starter_v{VERSION}.zip"
    mit_digest = _write_reproducible_zip(out_path=mit_out, entries=mit_entries)
    sums.append(f"{mit_digest}  {mit_out.name}")

    # 3. Commercial Polar Pack ZIP (full rule pack + CLI + batch templates + docs)
    comm_entries = list(mit_entries) + [
        ("templates/sample_payroll_clean.csv", ROOT / "templates" / "sample_payroll_clean.csv"),
        (
            "templates/sample_payroll_exceptions.csv",
            ROOT / "templates" / "sample_payroll_exceptions.csv",
        ),
        ("templates/sample_w3_transmittal.json", ROOT / "templates" / "sample_w3_transmittal.json"),
        ("PRIVACY.html", DIST / "PRIVACY.html"),
    ]
    comm_out = DIST / f"w2_obbba_2026_commercial_pack_v{VERSION}.zip"
    comm_digest = _write_reproducible_zip(out_path=comm_out, entries=comm_entries)
    sums.append(f"{comm_digest}  {comm_out.name}")

    (DIST / "SHA256SUMS.txt").write_text("\n".join(sums) + "\n", encoding="utf-8", newline="\n")
    print("\n".join(sums))


if __name__ == "__main__":
    DIST.mkdir(parents=True, exist_ok=True)
    if "--icons" in sys.argv:
        sync_canonical_rules()
        generate_icons()
        print("Icons generated cleanly.")
    else:
        package_all()
