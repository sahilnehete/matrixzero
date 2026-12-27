"""Assemble manual Windows release downloads. Run from the root after npm run guide."""

from hashlib import sha256
from json import loads
from pathlib import Path
from shutil import copyfile
from zipfile import ZIP_DEFLATED, ZIP_STORED, ZipFile


def digest(file):
    with file.open("rb") as stream:
        h = sha256()
        for block in iter(lambda: stream.read(1024 * 1024), b""):
            h.update(block)
        return h.hexdigest()


def verify(condition, message):
    if not condition:
        raise ValueError(message)


def source_files():
    # Exclude developer settings, local profiles, build outputs and dependencies.
    for path in (
        ".gitattributes", ".gitignore", ".prettierignore", ".prettierrc.json",
        "LICENSE", "README.md", "index.html", "package.json", "package-lock.json",
        "playwright.config.ts", "tsconfig.json", "vite.config.ts", "public/valley.png",
        "public/mark.svg", ".cache/model.tgz",
    ):
        yield Path(path)
    for directory in ("docs", "desktop", "src", "tests", "tools", "licenses"):
        for path in sorted(Path(directory).rglob("*")):
            if path.is_file() and path.suffix in {
                ".md", ".html", ".png", ".txt", ".ts", ".tsx", ".css", ".mjs",
                ".cjs", ".nsi", ".py",
            }:
                yield path


def make_kit():
    version = loads(Path("package.json").read_text(encoding="utf-8"))["version"]
    prefix = f"Mark-Zero-{version}"
    release = Path("release")
    installer = release / f"{prefix}-Setup-x64.exe"
    guide = release / "Mark-Zero-Guide.pdf"
    sources = release / f"{prefix}-Source.zip"
    kit = release / f"{prefix}-Windows-x64.zip"
    icon = release / "Mark-Zero.ico"
    sums = release / "SHA256SUMS.txt"
    original = Path("out") / installer.name
    setup_hash = digest(original)
    verify(guide.stat().st_mtime >= original.stat().st_mtime, "Regenerate the PDF for this installer.")
    verify(
        digest(Path(".cache/model.tgz")) ==
        "81a1b7306ded1750e31325f02349c249fca34e4a65024164dc3c07ca7fd8550b",
        "May model archive does not match the release pin.",
    )
    stages = list(Path("out").glob(f"build-*/win/{prefix}.ico"))
    verify(bool(stages), "Run npm run package:win in this checkout first.")
    copyfile(max(stages, key=lambda p: p.stat().st_mtime), icon)
    copyfile(original, installer)
    verify(digest(installer) == setup_hash, "Incomplete installer copy.")
    files = list(source_files())
    with ZipFile(sources, "w", compression=ZIP_DEFLATED, compresslevel=7) as z:
        for path in files:
            verify(not path.is_symlink(), f"Unexpected source symlink {path}")
            z.write(path, "Mark-Zero/" + path.as_posix())
    with ZipFile(sources) as z:
        for path in files:
            verify(z.read("Mark-Zero/" + path.as_posix()) == path.read_bytes(), f"Mismatch {path}")
    print(f"Verified {len(files)} source files")
    artifacts = [installer, guide, sources, release / "Mark-Zero.png", icon, release / "Mark-Zero-Icon.png"]
    hashes = {p.name: digest(p) for p in artifacts}
    manifest = "".join(f"{value}  {name}\n" for name, value in hashes.items())
    start = f"""Mark Zero {version} for Windows 10 and 11 x64
Build with AI by Sahil

1. In File Explorer, select the downloaded ZIP and choose Extract All.
2. Follow page 1 of Mark-Zero-Guide.pdf to verify the unsigned installer.
   Expected installer SHA-256
   {setup_hash}
3. Close Mark Zero and open {installer.name}.
   Choose Next, review the license, choose I Agree, then Finish.
4. In Today, ask May to plan your day. See pages 2 and 3 for more.

Only the installer is needed to run Mark Zero. May's offline model and the
desktop runtime are included. Ollama for generative chat is optional.
Keep separate protected backups. No automatic cloud sync is included.

Already installed? Back up first, then run setup using the same Windows
account. If a pinned shortcut still has the previous icon, unpin it and
pin Mark Zero again from Start. The ICO and PNG files are optional copies.

Developers can extract {sources.name} and open README.md for build
requirements, test commands and packaging instructions. See LICENSE.txt
for the MIT terms. Third-party notices are installed with the application.
"""
    with ZipFile(kit, "w", compression=ZIP_STORED) as z:
        z.writestr(f"{prefix}/START HERE.txt", start.replace("\n", "\r\n"))
        for path in artifacts:
            z.write(path, f"{prefix}/{path.name}")
        z.writestr(f"{prefix}/SHA256SUMS.txt", manifest)
        z.write("LICENSE", f"{prefix}/LICENSE.txt")
    with ZipFile(kit) as z:
        verify(z.testzip() is None, "ZIP integrity check failed.")
        for name, expected in hashes.items():
            verify(sha256(z.read(f"{prefix}/{name}")).hexdigest() == expected, f"Mismatch {name}")
    sums.write_bytes((manifest + f"{digest(kit)}  {kit.name}\n").encode("utf-8"))
    print(f"Verified {kit} and wrote {sums}")


if __name__ == "__main__":
    make_kit()
