"""Automated Dec 21 AGENTS.md Pre-Flight Validator for 2026 W-2 OBBBA Audit Suite."""

from __future__ import annotations

import ast
import hashlib
import json
from pathlib import Path
import re
import struct
import sys
import zipfile
import zlib

ROOT = Path(__file__).resolve().parent
DIST = ROOT / "dist"
ASSETS = DIST / "assets"
TEXT_EXTS = {".py", ".mjs", ".js", ".json", ".md", ".html", ".css", ".yml", ".yaml", ".toml", ".csv", ".txt"}
COPYLEFT_TERMS = ("gpl", "lgpl", "agpl", "mpl-2.0", "mpl 2.0", "certifi", "extract-msg", "python-stdnum", "pymupdf", "apca-w3")
SECRET_PATTERNS = (
    re.compile(r"polar_oat_[A-Za-z0-9_-]{10,}"),
    re.compile(r"sk-[A-Za-z0-9]{20,}"),
    re.compile(r"ghp_[A-Za-z0-9]{20,}"),
    re.compile(r"POLAR_[A-Z0-9_]+_CHECKOUT_URL"),
    re.compile(r"\b(?:OPENAI|ANTHROPIC|GEMINI)_API_KEY\b"),
)


def check_png(*, path: Path, width: int, height: int) -> None:
    assert path.is_file(), f"Missing PNG asset: {path}"
    data = path.read_bytes()
    assert data[:8] == b"\x89PNG\r\n\x1a\n", f"Invalid PNG signature: {path}"
    w, h = struct.unpack(">II", data[16:24])
    assert (w, h) == (width, height), f"{path.name}: expected {width}x{height}, got {w}x{h}"
    off = 8
    while off < len(data):
        size = int.from_bytes(data[off : off + 4], "big")
        end = off + 8 + size
        crc = int.from_bytes(data[end : end + 4], "big")
        assert zlib.crc32(data[off + 4 : end]) == crc, f"PNG CRC failure: {path}"
        off = end + 4
    assert off == len(data) and data[-8:-4] == b"IEND", f"Truncated PNG: {path}"


def check_utf8_lf_and_secrets() -> int:
    checked = 0
    for p in sorted(ROOT.rglob("*")):
        rel = p.relative_to(ROOT)
        if any(part.startswith(".") or part == "__pycache__" for part in rel.parts):
            continue
        if not p.is_file() or p.suffix.lower() not in TEXT_EXTS:
            continue
        raw = p.read_bytes()
        assert not raw.startswith(b"\xef\xbb\xbf"), f"UTF-8 BOM detected: {rel}"
        assert b"\r" not in raw, f"CR/CRLF detected: {rel}"
        assert raw.endswith(b"\n"), f"Missing trailing LF: {rel}"
        text = raw.decode("utf-8")
        if p.name != "validate_preflight.py":
            for pat in SECRET_PATTERNS:
                assert not pat.search(text), f"Disallowed secret/placeholder match ({pat.pattern}) in {rel}"
        checked += 1
    return checked


def check_python_kwonly_rule() -> int:
    checked = 0
    for p in sorted(ROOT.rglob("*.py")):
        rel = p.relative_to(ROOT)
        if any(part.startswith(".") or part == "__pycache__" for part in rel.parts):
            continue
        tree = ast.parse(p.read_text(encoding="utf-8"), filename=str(rel))
        for node in ast.walk(tree):
            if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
                checked += 1
                args = node.args
                pos_count = len(args.posonlyargs) + len(args.args)
                total_params = pos_count + len(args.kwonlyargs)
                if total_params > 4:
                    assert pos_count <= 4 and len(args.kwonlyargs) > 0, (
                        f"Function '{node.name}' in {rel}:{node.lineno} has {total_params} params "
                        f"with {pos_count} positional; must use keyword-only '*'."
                    )
    return checked


def check_action_yml() -> int:
    text = (ROOT / "action.yml").read_text(encoding="utf-8")
    m = re.search(r'^description:\s*"([^"]+)"\s*$', text, flags=re.M)
    assert m, "action.yml missing top-level description"
    desc = m.group(1)
    assert len(desc) < 125, f"action.yml description too long ({len(desc)} >= 125): {desc}"
    return len(desc)


def check_edge_cert_notes() -> int:
    kit = (DIST / "SUBMISSION_KIT.md").read_text(encoding="utf-8")
    m = re.search(
        r"<!-- EDGE_CERT_NOTES_START -->\n(.*?)\n<!-- EDGE_CERT_NOTES_END -->",
        kit,
        flags=re.S,
    )
    assert m, "SUBMISSION_KIT.md missing EDGE_CERT_NOTES block"
    notes = m.group(1).strip()
    assert len(notes) + 128 < 2000, f"Edge Certification Notes too long ({len(notes)} >= 2000)"
    for required in ("FREE TIER", "PRO TIER", "unlimited / >=2 activations", "Validate license"):
        assert required in notes, f"Edge Certification Notes missing required clause: {required}"
    return len(notes)


def check_license_and_rules_parity() -> None:
    pyproject = (ROOT / "python" / "pyproject.toml").read_text(encoding="utf-8")
    assert 'license = "MIT"' in pyproject, "pyproject.toml must declare MIT license"
    assert "dependencies = []" in pyproject, "Python package must have zero runtime dependencies"
    lower_py = pyproject.lower()
    for banned in COPYLEFT_TERMS:
        assert banned not in lower_py, f"Banned copyleft/dep reference '{banned}' in pyproject.toml"

    canonical = json.loads((ROOT / "rules" / "irs_2026_w2_obbba.json").read_text(encoding="utf-8"))
    py_copy = json.loads(
        (ROOT / "python" / "src" / "w2_obbba_2026" / "data" / "irs_2026_w2_obbba.json").read_text(
            encoding="utf-8"
        )
    )
    assert canonical == py_copy, "Python data JSON drifted from canonical rules/irs_2026_w2_obbba.json"
    assert len(canonical["ttoc_codes"]) == 71, "Expected 71 TD 10044 TTOCs"
    assert canonical["nonqualifying_ttoc"]["code"] == "000"


def check_assets_and_zips() -> int:
    for n in (16, 32, 48, 128, 300):
        check_png(path=ASSETS / f"icon-{n}.png", width=n, height=n)
    for label in ("calculator", "ttoc", "batch"):
        for w, h in ((1280, 800), (640, 400)):
            check_png(path=ASSETS / f"{label}-{w}x{h}.png", width=w, height=h)
    check_png(path=ASSETS / "promo-440x280.png", width=440, height=280)

    manifest = json.loads((ROOT / "extension" / "manifest.json").read_text(encoding="utf-8"))
    assert manifest["description"] in (DIST / "SUBMISSION_KIT.md").read_text("utf8")
    assert len(manifest["description"]) <= 132
    assert manifest["manifest_version"] == 3
    assert manifest["permissions"] == ["storage"]
    assert manifest["host_permissions"] == ["https://api.polar.sh/*"]
    assert (DIST / "PRIVACY.html").is_file()

    sums_text = (DIST / "SHA256SUMS.txt").read_text(encoding="utf-8").strip().splitlines()
    assert len(sums_text) == 4, f"Expected 4 ZIP checksums in SHA256SUMS.txt, got {len(sums_text)}"
    for line in sums_text:
        expected_hash, name = line.split("  ", 1)
        zip_path = DIST / name
        assert zip_path.is_file(), f"Missing packaged ZIP: {zip_path}"
        actual_hash = hashlib.sha256(zip_path.read_bytes()).hexdigest()
        assert actual_hash == expected_hash, f"SHA-256 mismatch for {name}"
        with zipfile.ZipFile(zip_path, "r") as zf:
            assert zf.testzip() is None, f"ZIP integrity failure: {name}"
            entry = "polar.mjs" if "polar.mjs" in zf.namelist() else "src/w2_obbba_2026/config.py"
            for value in ("https://buy.polar.sh/polar_cl_OKqtpKZTQT5T0zOWenEMhztfdBYkpKKdfVqDt41tbuN", "f0197909-2ef4-4f86-8dfd-541748dd88f2"):
                assert value in zf.read(entry).decode() and value in (DIST / "SUBMISSION_KIT.md").read_text("utf8")
    return len(sums_text)


def main() -> int:
    text_files = check_utf8_lf_and_secrets()
    py_funcs = check_python_kwonly_rule()
    action_len = check_action_yml()
    edge_len = check_edge_cert_notes()
    check_license_and_rules_parity()
    zip_count = check_assets_and_zips()

    print(
        json.dumps(
            {
                "status": "PASS",
                "utf8_lf_files_verified": text_files,
                "python_functions_kwonly_verified": py_funcs,
                "github_action_description_chars": action_len,
                "edge_cert_notes_chars": edge_len,
                "td10044_ttoc_count": 71,
                "verified_zips": zip_count,
                "copyleft_dependencies": 0,
            },
            indent=2,
        )
    )
    return 0


if __name__ == "__main__":
    sys.exit(main())
