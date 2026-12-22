"""Audit the exact files to attach to a public release. Requires only Python."""
from pathlib import Path
from hashlib import sha256
import base64
import json
import re
import struct
import zipfile
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / 'dist'
OUT = DIST / 'release'
PUBLIC = ['01-Firefly-Center', '02-Firefly-Pure', '04-Cyrene-Center', '05-Cyrene-Pure', '08-Frost-Pure']
WIDTHS = [32, 40, 48, 60, 64, 72, 96]
ROLES = ('Arrow Help AppStarting Wait Crosshair IBeam NWPen No SizeNS SizeWE '
         'SizeNWSE SizeNESW SizeAll UpArrow Hand Pin Person ZoomIn ZoomOut').split()
PALETTES = ['Jade', 'Rose', 'Frost']
PALETTE_FOR = dict(zip(PUBLIC, ['Jade', 'Jade', 'Rose', 'Rose', 'Frost']))
TOOLS = (
    'ArrowCrosshair ArrowPrecision ArrowMove HandCrosshair ArrowClick ArrowCopy '
    'ArrowAlias ArrowNoDrop ContextMenu ArrowSelect ArrowText ArrowLink '
    'ArrowRotate ArrowMirror Grab Grabbing HandClick HandPlus '
    'HandMinus '
    'LaserPointer Spotlight Pencil Highlighter Brush Eraser '
    'Eyedropper FormatPainter PaintBucket PenCrosshair Lasso DrawShape '
    'DrawTextBox Connector EditPoints AddPoint DeletePoint Measure '
    'Comment '
    'Cell FillHandle RowSelect ColumnSelect TableSelect RowResize '
    'ColResize InsertRow InsertColumn DrawTable TableEraser VerticalText '
    'TextLTR TextRTL TextCopy TextMove TextLink TextAdd '
    'TextComment '
    'ResizeN ResizeNE ResizeE ResizeSE ResizeS ResizeSW '
    'ResizeW ResizeNW RotateCW RotateCCW Crop CropN '
    'CropNE CropE CropSE CropS CropSW CropW '
    'CropNW '
    'AllScroll ScrollNS ScrollWE PanN PanNE PanE '
    'PanSE PanS PanSW PanW PanNW ZoomArea '
    'ZoomFit ZoomActual SkewX SkewY '
).split()
CSS = dict(part.split('=') for part in (
    'default=Arrow context-menu=ContextMenu help=Help pointer=Hand '
    'progress=AppStarting wait=Wait cell=Cell crosshair=Crosshair '
    'text=IBeam vertical-text=VerticalText alias=ArrowAlias copy=ArrowCopy '
    'move=SizeAll no-drop=ArrowNoDrop not-allowed=No grab=Grab '
    'grabbing=Grabbing n-resize=ResizeN ne-resize=ResizeNE e-resize=ResizeE '
    'se-resize=ResizeSE s-resize=ResizeS sw-resize=ResizeSW w-resize=ResizeW '
    'nw-resize=ResizeNW ew-resize=SizeWE ns-resize=SizeNS nesw-resize=SizeNESW '
    'nwse-resize=SizeNWSE col-resize=ColResize row-resize=RowResize all-scroll=AllScroll '
    'zoom-in=ZoomIn zoom-out=ZoomOut '
).split())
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


def inspect_size(w, archive, folder):
    shared = ['LICENSE', 'Guide.txt', 'Apply-or-Restore.cmd', 'Setup/Apply.ps1', 'Setup/Catalog.json']
    expected = set(shared) | {'Extras/README.md'}

    def read(name):
        return archive.read(folder + name)

    for name in shared:
        if name != 'Setup/Catalog.json':
            assert read(name) == (DIST / name).read_bytes()
    assert read('Extras/README.md') == (ROOT / 'docs' / 'EXTRAS.md').read_bytes()
    assert read('Setup/Apply.ps1').startswith(b'\xef\xbb\xbf')
    index = json.loads(read('Setup/Catalog.json'))
    assert index['sizes'] == [w] and index['defaultSize'] == w
    assert index['layout'] == 'collection' and not index['multi']
    assert [s['number'] + '-' + s['id'] for s in index['themes']] == PUBLIC

    def verify_files(prefix, names, main):
        expected.add(prefix + 'manifest.json')
        raw = read(prefix + 'manifest.json')
        assert raw == (DIST / prefix / 'manifest.json').read_bytes()
        assert b'-Portrait' not in raw and b'file://' not in raw
        manifest = json.loads(raw)
        assert manifest['width'] == w and list(manifest['roles']) == names
        for r, spec in manifest['roles'].items():
            p, q = prefix + r + '.ani', prefix + 'Static/' + r + '.cur'
            expected.update([p, q])
            ani, cur = read(p), read(q)
            assert ani == (DIST / p).read_bytes() and cur == (DIST / q).read_bytes()
            assert checksum(ani) == spec['sha256'] and checksum(cur) == spec['curSha256']
            assert ani[:4] == b'RIFF' and ani[8:12] == b'ACON'
            assert cur[:8] == bytes([0, 0, 2, 0, 1, 0, w, w])
            assert list(struct.unpack_from('<HH', cur, 10)) == spec['hotspot']
            assert spec['system'] is (main and not r.startswith('Zoom'))
            assert (spec['frames'], spec['staticFrame'], spec['jiffies']) == (120, 6, 1)
            start = 68 + spec['staticFrame'] * (len(cur) + 8)
            assert ani[start:start + 4] == b'icon' and ani[start + 8:start + 8 + len(cur)] == cur
        return manifest, checksum(raw)

    tools = {}
    for pal in PALETTES:
        meta, _ = verify_files(f'Extras/{pal}/{w}px/', TOOLS, False)
        assert meta['id'] == pal
        tools[pal] = meta['roles']
    for scheme, theme in zip(index['themes'], PUBLIC):
        meta, h = verify_files(f'Cursors/{theme}/{w}px/', ROLES, True)
        assert scheme['hashes'] == {str(w): h}
        assert meta['id'] == scheme['id'] and meta['number'] == scheme['number']
        pal = PALETTE_FOR[theme]
        css = f'Extras/{theme}-{w}px.css'
        expected.add(css)
        lines = [f"/* Silk & Starlight | {scheme['id']} | {w} px */"]
        for keyword, name in CSS.items():
            prefix = '../Cursors/' + theme if name in ROLES else './' + pal
            x, y = (meta['roles'] if name in ROLES else tools[pal])[name]['hotspot']
            url = f'{prefix}/{w}px/Static/{name}.cur'
            lines.append(f'.silk-{keyword} {{ cursor: url("{url}") {x} {y}, {keyword}; }}')
        lines += ['.silk-auto { cursor: auto; }', '.silk-none { cursor: none; }']
        assert read(css).decode('ascii').splitlines() == lines
    assert sorted(archive.namelist()) == sorted(folder + p for p in expected)
    print(w, 'px', len(expected), 'verified entries', flush=True)


def check_size(w):
    stem = f'{PREFIX}{w}px'
    with zipfile.ZipFile(OUT / (stem + '.zip')) as archive:
        inspect_size(w, archive, stem + '/')


def check_vectors():
    files = [t + '/' + r + '.svg' for t in PUBLIC for r in ROLES]
    files.extend(f'Extras/{pal}/{name}.svg' for pal in PALETTES for name in TOOLS)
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
    assert not obj['local'] and obj['sizes'] == WIDTHS and obj['roles'] == ROLES + TOOLS
    assert [x[0] for group in obj['extraGroups'] for x in group['items']] == TOOLS
    assert obj['core'] == len(ROLES)
    for t in PUBLIC:
        theme = t[3:]
        pal = PALETTE_FOR[t]
        assert obj['palettes'][theme] == pal
        assert len(obj['ids'][theme]) == len(obj['hs'][theme]) == 111
        for w in WIDTHS:
            basic = json.loads((DIST / 'Cursors' / t / f'{w}px/manifest.json').read_bytes())
            extra = json.loads((DIST / 'Extras' / pal / f'{w}px/manifest.json').read_bytes())
            spec = {**basic['roles'], **extra['roles']}
            assert [s[str(w)] for s in obj['hs'][theme]] == [v['hotspot'] for v in spec.values()]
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
            assert (dimensions & 16383) + 1 == 120
            assert ((dimensions >> 14) & 16383) + 1 == w * w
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
