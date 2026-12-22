"""Audit the exact files to attach to a public release. Requires only Python."""
from pathlib import Path
from hashlib import sha256
import base64
import json
import re
import zipfile
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / 'dist'
OUT = DIST / 'release'
PUBLIC = ['01-Firefly-Center', '02-Firefly-Pure', '04-Cyrene-Center', '05-Cyrene-Pure', '08-Frost-Pure']
WIDTHS = [32, 40, 48, 60, 64, 72, 96]
ROLES = ('Arrow Help AppStarting Wait Crosshair IBeam NWPen No SizeNS SizeWE '
         'SizeNWSE SizeNESW SizeAll UpArrow Hand Pin Person ZoomIn ZoomOut').split()
PREFIX = 'Silk-Starlight-'


def checksum(data):
    return sha256(data).hexdigest()


def check_index():
    filenames = {PREFIX + str(w) + 'px.zip' for w in WIDTHS} | {PREFIX + 'SVG.zip', PREFIX + 'Preview.html'}
    entries = (OUT / 'SHA256SUMS.txt').read_text('ascii').splitlines()
    assert len(filenames) == len(entries)
    assert {p.name for p in OUT.iterdir()} == filenames | {'SHA256SUMS.txt'}
    for entry in entries:
        digest, file = entry.split('  ')
        filenames.remove(file)
        assert checksum((OUT / file).read_bytes()) == digest
    assert not filenames


def verify_zip(stem, paths):
    with zipfile.ZipFile(OUT / (PREFIX + stem + '.zip')) as archive:
        folder = PREFIX + stem + '/'
        assert sorted(archive.namelist()) == sorted(folder + p for p in paths)
        data = {path: archive.read(folder + path) for path in paths}
        assert data['LICENSE'] == (ROOT / 'LICENSE').read_bytes()
        return data


def check_size(w):
    shared = ['LICENSE', 'Guide.txt', 'Apply-or-Restore.cmd', 'Setup/Apply.ps1', 'Setup/Catalog.json']
    assets = ['manifest.json'] + [r + '.ani' for r in ROLES] + ['Static/' + r + '.cur' for r in ROLES]
    paths = [f'Cursors/{t}/{w}px/{file}' for t in PUBLIC for file in assets]
    data = verify_zip(f'{w}px', paths + shared)
    for path in paths:
        assert data[path] == (DIST / path).read_bytes(), path
    for file in shared:
        if file != 'Setup/Catalog.json':
            assert data[file] == (DIST / file).read_bytes()
    assert data['Setup/Apply.ps1'].startswith(b'\xef\xbb\xbf')
    index = json.loads(data['Setup/Catalog.json'])
    assert index['sizes'] == [w] and index['defaultSize'] == w
    assert index['layout'] == 'collection' and not index['multi']
    assert [s['number'] + '-' + s['id'] for s in index['themes']] == PUBLIC
    for s, t in zip(index['themes'], PUBLIC):
        prefix = f'Cursors/{t}/{w}px/'
        meta = data[prefix + 'manifest.json']
        assert s['hashes'] == {str(w): checksum(meta)}
        manifest = json.loads(meta)
        assert manifest['width'] == w and list(manifest['roles']) == ROLES
        assert manifest['id'] == s['id'] and manifest['number'] == s['number']
        for r, spec in manifest['roles'].items():
            ani = data[prefix + r + '.ani']
            cur = data[prefix + 'Static/' + r + '.cur']
            assert checksum(ani) == spec['sha256'] and checksum(cur) == spec['curSha256']
            assert ani[:4] == b'RIFF' and ani[8:12] == b'ACON' and cur in ani
            assert cur[:8] == bytes([0, 0, 2, 0, 1, 0, w, w])
            assert spec['frames'] == 120 and spec['system'] == (not r.startswith('Zoom'))
    print(w, 'px', len(data), 'verified entries', flush=True)


def check_vectors():
    files = [t + '/' + r + '.svg' for t in PUBLIC for r in ROLES]
    data = verify_zip('SVG', files + ['LICENSE'])
    for rel in files:
        assert data[rel] == (ROOT / 'svg' / rel).read_bytes()
        tree = ET.fromstring(data[rel])
        assert tree.attrib['viewBox'] == '0 0 32 32'
        for tag in tree.iter():
            assert tag.tag.split('}')[-1] not in {'image', 'script', 'text', 'foreignObject'}
            assert not any(a.endswith('href') for a in tag.attrib)
    print('SVG', len(files), 'self-contained vectors')


def check_preview():
    page = (OUT / (PREFIX + 'Preview.html')).read_text('utf8')
    assert 'const sheets=' not in page and '-HD.png' not in page and '-Portrait"' not in page
    assert not re.search(r'(?:\b[A-Za-z]:[\\/]|file:///|<script[^>]+src=|<iframe\b)', page)
    start = page.index('>', page.index('<script id="frames"')) + 1
    obj = json.loads(page[start:page.index('</script>', start)])
    assert not obj['local'] and obj['sizes'] == WIDTHS and obj['roles'] == ROLES
    assert obj['slots'] == [1, 2, 4, 5, 8]
    assert obj['themes'] == list(obj['ids']) == list(obj['hs']) == [s[3:] for s in PUBLIC]
    assert len(obj['icons']) == 5
    ids = {n for theme in obj['ids'].values() for n in theme}
    assert ids == set(range(len(obj['imgs'])))
    for series in obj['imgs']:
        assert len(series) == len(WIDTHS)
        for w, text in zip(WIDTHS, series):
            header = base64.b64decode(text[:40])
            assert header[8:16] == b'WEBPVP8L' and header[20] == 0x2f
            dimensions = int.from_bytes(header[21:25], 'little')
            assert (dimensions & 16383) + 1 == w
            assert ((dimensions >> 14) & 16383) + 1 == w * 120
    print('Preview', len(ids), 'referenced sprite groups, no external resources')


if __name__ == '__main__':
    if not __debug__:
        raise SystemExit('Run Python without -O to enable assertions')
    check_index()
    check_vectors()
    for width in WIDTHS:
        check_size(width)
    check_preview()
    print('Release verified')
