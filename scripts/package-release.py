"""Package the tested HTML locally. No Git writes or network access."""
from hashlib import sha256
from io import BytesIO
import json
from pathlib import Path
import re
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

root = Path(__file__).resolve().parents[1]
pkg = json.loads((root / 'package.json').read_text())
name = pkg['name']
version = pkg['version']
if not re.fullmatch(r'\d+\.\d+\.\d+', version):
    raise ValueError('Expected a semantic application version')
html = (root / 'dist' / (name + '.html')).read_bytes()
manifest = json.loads(re.search(rb'const MANIFEST=(.+);\n', html)[1])
if manifest['appVersion'] != version or manifest['toolId'] != name:
    raise ValueError('Rebuild the HTML from this checkout first')
readme = (root / 'README.md').read_text().split('## Development and files')[0]
credit = next(line for line in readme.splitlines() if line.startswith('Developed by '))
readme = '# Offline Mass Calculator ' + version + '\n\n' + credit + '\n\nOpen **' + name + '.html** from the extracted folder. No installation or internet connection is needed.\n\n## Enter compounds' + readme.split('## Enter compounds')[1]
files = {
    name + '.html': html,
    'README.md': readme.encode(),
    'LICENSE': (root / 'LICENSE').read_bytes(),
    'OFL.txt': (root / 'fonts/OFL.txt').read_bytes(),
    'CHANGELOG.md': (root / 'CHANGELOG.md').read_bytes()
}
buffer = BytesIO()
with ZipFile(buffer, 'w') as archive:
    for filename, data in files.items():
        item = ZipInfo(name + '/' + filename)  # Fixed timestamp and permissions
        item.create_system = 3
        item.external_attr = 0o100644 << 16
        archive.writestr(item, data, compress_type=ZIP_DEFLATED, compresslevel=9)
with ZipFile(buffer) as archive:
    for filename, data in files.items():
        if archive.read(name + '/' + filename) != data:
            raise ValueError('ZIP verification failed for ' + filename)
out = root / 'release' / ('v' + version)
out.mkdir(parents=True, exist_ok=True)
asset = out / (name + '-app.zip')
payload = buffer.getvalue()
# Keep successive candidates separate if the existing bytes differ.
if asset.exists() and asset.read_bytes() != payload:
    out = out / ('candidate-' + sha256(payload).hexdigest()[:12])
    out.mkdir(exist_ok=True)
    asset = out / asset.name
for path, data in [(asset,payload), (out / (asset.name+'.sha256'),
                   (sha256(payload).hexdigest()+'  '+asset.name+'\n').encode())]:
    if path.exists():
        if path.read_bytes() != data:
            raise ValueError('Existing file differs: ' + str(path))
    else:
        with path.open('xb') as f:
            f.write(data)
# Keep the selected candidate outside version control, separate from immutable assets.
(root / 'release' / 'current.txt').write_text(asset.relative_to(root).as_posix() + '\n')
print('Verified', asset, len(payload), 'bytes')
