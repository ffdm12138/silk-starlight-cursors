"""Compare shared Windows system cursors with a local native build, read-only."""
import json
from argparse import ArgumentParser
from collections import Counter
from pathlib import Path
import hold_qa as qa

IDS = {
    'Arrow': 32512, 'IBeam': 32513, 'Wait': 32514, 'Crosshair': 32515, 'UpArrow': 32516,
    'NWPen': 32631, 'SizeNWSE': 32642, 'SizeNESW': 32643, 'SizeWE': 32644, 'SizeNS': 32645,
    'SizeAll': 32646, 'No': 32648, 'Hand': 32649, 'AppStarting': 32650, 'Help': 32651,
    'Pin': 32671, 'Person': 32672,
}


def main():
    parser = ArgumentParser()
    parser.add_argument('--theme', choices=[f'{i:02}' for i in range(1, 9)], default='08')
    parser.add_argument('--size', type=int, default=48)
    parser.add_argument('--static', action='store_true')
    args = parser.parse_args()
    qa.N = args.size
    build = 'private' if args.theme in ('03', '06', '07') else 'dist'
    root = Path(__file__).resolve().parents[1] / build / 'Cursors'
    paths = list(root.glob(f'{args.theme}-*/{args.size}px/manifest.json'))
    if len(paths) != 1:
        raise SystemExit('Build the selected native theme and size before running this check.')
    manifest = json.loads(paths[0].read_text('utf8'))
    assert manifest['width'] == qa.N and manifest['number'] == args.theme
    assert {r for r, s in manifest['roles'].items() if s['system']} == set(IDS)
    qa.u.LoadCursorW.argtypes = [qa.W.HANDLE, qa.W.LPVOID]
    qa.u.LoadCursorW.restype = qa.W.HANDLE
    old = qa.u.SetThreadDpiAwarenessContext(-4)
    assert old
    surface = None
    counts = Counter()
    try:
        surface = qa.Surface(qa.N)
        for role, resource in IDS.items():
            spec = manifest['roles'][role]
            ref, _ = qa.native_frames(paths[0].parent / (role + '.ani'), spec)
            if args.static:
                ref = [ref[spec['staticFrame']]]
            # Shared handles belong to the system. Only the test copies are released.
            h = qa.u.LoadCursorW(None, resource)
            assert h, role
            actual = qa.info(h)[:3]
            expected = (qa.N, *spec['hotspot'])
            assert actual == expected, (role, 'width, x, y', actual, 'expected', expected)
            qa.check(h, surface, spec, ref[0], role, counts)
            for index, pair in enumerate(ref):
                for bg, expected in zip((24, 240), pair):
                    assert qa.render(surface, h, index, bg) == expected, (role, index, bg)
                counts['frames'] += 1
            print('OK', role, qa.N, 'px', len(ref), 'frames')
    finally:
        if surface:
            surface.close()
        assert qa.u.SetThreadDpiAwarenessContext(old)
    print('Active scheme matches', manifest['id'], dict(counts))


if __name__ == '__main__':
    if not __debug__:
        raise SystemExit('Run Python without -O to enable assertions')
    main()
