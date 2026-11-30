"""Build the native launchers and package the prebuilt game for macOS and Windows."""
from concurrent.futures import ThreadPoolExecutor
from hashlib import file_digest, sha256
from os import environ
from pathlib import Path
from subprocess import check_output, run
from sys import argv
from tempfile import NamedTemporaryFile, TemporaryDirectory
from zipfile import ZIP_DEFLATED, ZipFile

root = Path(__file__).resolve().parents[1]
archive = Path(argv[1]).resolve() if len(argv) > 1 else root.parent / '海岛上的日子-浏览器试玩.zip'
assert (root / 'dist/index.html').is_file(), 'Run npm run build first'
files = [root / name for name in ('启动海岛上的日子.command', 'Play-Windows.cmd', '试玩说明.md', 'CREDITS.md', 'LICENSE')]
files += sorted(p for p in (root / 'dist').rglob('*') if p.is_file() and p.name != '.DS_Store')
entries = {str(path.relative_to(root)): path for path in files}
prefix = 'Saltwater Days/'

with TemporaryDirectory(prefix='saltwater-launchers-') as temp_dir:
    binary_dir = Path(temp_dir)
    targets = [
        ('darwin', 'arm64', 'mac-arm64'),
        ('darwin', 'amd64', 'mac-x64'),
        ('windows', 'amd64', 'play-windows-x64.exe'),
        ('windows', 'arm64', 'play-windows-arm64.exe'),
    ]

    def build(target):
        system, arch, name = target
        env = dict(environ, CGO_ENABLED='0', GOOS=system, GOARCH=arch)
        run(['go', 'build', '-p', '4', '-trimpath', '-ldflags=-s -w', '-o', binary_dir / name,
             root / 'tools/launcher/main.go'], check=True, env=env)
        print(f'Built launcher for {system}/{arch}', flush=True)

    with ThreadPoolExecutor(max_workers=2) as pool:
        list(pool.map(build, targets))

    mac = binary_dir / 'play-macos'
    run(['lipo', '-create', binary_dir / 'mac-arm64', binary_dir / 'mac-x64', '-output', mac], check=True)
    run(['codesign', '--force', '--sign', '-', mac], check=True)
    mac.chmod(0o755)
    goroot = Path(check_output(['go', 'env', 'GOROOT'], text=True).strip())
    go_license = goroot / 'LICENSE'
    if not go_license.is_file():
        go_license = goroot.parent / 'LICENSE'  # Homebrew stores it alongside libexec.
    entries.update({
        '.launchers/play-macos': mac,
        '.launchers/play-windows-x64.exe': binary_dir / 'play-windows-x64.exe',
        '.launchers/play-windows-arm64.exe': binary_dir / 'play-windows-arm64.exe',
        '.launchers/GO-LICENSE.txt': go_license,
        '.launchers/GO-PATENTS.txt': goroot / 'PATENTS',
    })

    with NamedTemporaryFile(dir=archive.parent, suffix='.zip', delete=False) as temp:
        pending = Path(temp.name)
    try:
        with ZipFile(pending, 'w', compression=ZIP_DEFLATED, compresslevel=5) as z:
            for name, path in entries.items():
                z.write(path, prefix + name)
        with ZipFile(pending) as z:
            for name, path in entries.items():
                if sha256(z.read(prefix + name)).digest() != sha256(path.read_bytes()).digest():
                    raise ValueError('Archive mismatch: ' + name)
            for name in ('启动海岛上的日子.command', '.launchers/play-macos'):
                if not (z.getinfo(prefix + name).external_attr >> 16) & 0o111:
                    raise ValueError('Missing executable bit: ' + name)
        pending.chmod(0o644)
        pending.replace(archive)
        with archive.open('rb') as data:
            print(str(archive), len(entries), file_digest(data, 'sha256').hexdigest())
    finally:
        pending.unlink(missing_ok=True)
