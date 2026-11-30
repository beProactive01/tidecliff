"""Package the static game and replace the previous local archive only after verification."""
from hashlib import sha256
from pathlib import Path
from tempfile import NamedTemporaryFile
from zipfile import ZIP_DEFLATED, ZipFile

root = Path(__file__).resolve().parents[1]
archive = root.parent / '海岛上的日子-浏览器试玩.zip'
assert (root / 'dist/index.html').is_file(), 'Run npm run build first'
files = [root / name for name in ('启动海岛上的日子.command', '试玩说明.md', 'CREDITS.md', 'LICENSE')]
files += sorted(p for p in (root / 'dist').rglob('*') if p.is_file() and p.name != '.DS_Store')
with NamedTemporaryFile(dir=archive.parent, suffix='.zip', delete=False) as temp:
    pending = Path(temp.name)
try:
    with ZipFile(pending, 'w', compression=ZIP_DEFLATED, compresslevel=5) as z:
        for f in files:
            z.write(f, '海岛上的日子/' + str(f.relative_to(root)))
    with ZipFile(pending) as z:
        for f in files:
            name = '海岛上的日子/' + str(f.relative_to(root))
            if sha256(z.read(name)).digest() != sha256(f.read_bytes()).digest():
                raise ValueError('Archive mismatch: ' + name)
        if not (z.getinfo('海岛上的日子/启动海岛上的日子.command').external_attr >> 16) & 0o111:
            raise ValueError('Missing executable bit')
    pending.chmod(0o644)
    pending.replace(archive)
    print(str(archive), len(files), sha256(archive.read_bytes()).hexdigest())
finally:
    pending.unlink(missing_ok=True)
