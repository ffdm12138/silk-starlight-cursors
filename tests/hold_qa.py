"""Check per-size Windows files without setting the desktop cursor or injecting input."""
from pathlib import Path
from argparse import ArgumentParser
from contextlib import ExitStack
from collections import Counter
import hashlib, json, struct
import numpy as np
from native_qa import C, W, II, Surface, chunks, handle, info, g, u

u.CopyImage.argtypes=[W.HANDLE,W.UINT,W.INT,W.INT,W.UINT]
u.CopyImage.restype=W.HANDLE
u.CopyIcon.argtypes=[W.HANDLE]
u.CopyIcon.restype=W.HANDLE
u.CreateIconIndirect.argtypes=[C.POINTER(II)]
u.CreateIconIndirect.restype=W.HANDLE
u.SetThreadDpiAwarenessContext.argtypes=[W.HANDLE]
u.SetThreadDpiAwarenessContext.restype=W.HANDLE
u.GetDpiForSystem.restype=W.UINT
N=48
DRAG=['Arrow','Hand','SizeWE','SizeNWSE','SizeAll','SizeNESW','SizeNS','No']

def native_frames(path,spec):
 raw=path.read_bytes()
 assert hashlib.sha256(raw).hexdigest()==spec['sha256']
 assert struct.unpack_from('<4sI4s',raw)==(b'RIFF',len(raw)-8,b'ACON')
 (ah,h),(li,l)=list(chunks(memoryview(raw),12,len(raw)))
 assert ah==b'anih' and li==b'LIST' and l[:4]==b'fram'
 assert struct.unpack('<9I',h)==(36,120,120,0,0,0,0,1,1)
 frames=list(chunks(l,4,len(l)))
 assert len(frames)==len({f for tag,f in frames})==120
 stride=((N+31)//32)*4
 if path.stem not in ('Wait','AppStarting'):
  assert len({f[-stride*N:] for tag,f in frames})==1,('changing silhouette',path)
 still=path.parent/'Static'/(path.stem+'.cur')
 data=still.read_bytes()
 assert hashlib.sha256(data).hexdigest()==spec['curSha256']
 assert data==frames[spec['staticFrame']][1]
 result=[]
 for tag,cur in frames:
  assert tag==b'icon' and struct.unpack_from('<3H',cur)==(0,2,1)
  assert struct.unpack_from('<4B2H2I',cur,6)==(N,N,0,0,*spec['hotspot'],len(cur)-22,22)
  row=(3*N+3)//4*4
  assert struct.unpack_from('<IiiHHIIIIII',cur,22)==(40,N,N*2,1,24,0,row*N,0,0,0,0)
  raw_rows=np.frombuffer(cur,'u1',row*N,offset=62).reshape(N,row)
  assert not raw_rows[:,3*N:].any()
  rgb=raw_rows[:,:3*N].reshape(N,N,3)[::-1]
  bits=np.frombuffer(cur,'u1',offset=62+row*N).reshape(N,stride)
  assert not np.unpackbits(bits,axis=1)[:,N:].any()
  trans=np.unpackbits(bits,axis=1)[::-1,:N].astype(bool)
  assert not rgb[trans].any()
  assert trans[[0,-1],:].all() and trans[:,[0,-1]].all()
  x,y=spec['hotspot']
  assert bool(trans[y,x])==(path.stem=='Crosshair')
  if spec['symmetry']=='turn':
   assert np.array_equal(rgb,rgb[::-1,::-1]) and np.array_equal(trans,trans[::-1,::-1])
  result.append(tuple(np.where(trans[:,:,None],bg,rgb).tobytes() for bg in (24,240)))
 return result,still

def render(s,h,i,bg):
 C.memset(s.bits,bg,s.size)
 if not u.DrawIconEx(s.dc,0,0,h,N,N,i,None,3):
  cause=C.WinError(C.get_last_error())
  raise RuntimeError(f'Cannot render cursor {h:#x}, frame {i}, width {N}, background {bg}') from cause
 g.GdiFlush()
 return np.frombuffer(C.string_at(s.bits,s.size),'u1').reshape(-1,4)[:,:3].tobytes()

def copy_bitmaps(h):
 ii=II()
 assert u.GetIconInfo(h,C.byref(ii))
 try:
  assert not ii.fIcon
  return u.CreateIconIndirect(C.byref(ii))
 finally:
  for obj in (ii.hbmMask,ii.hbmColor):assert g.DeleteObject(obj)

def check(h,s,spec,reference,label,counts):
 w,x,y,bpp,_=info(h)
 assert w==N and [x,y]==spec['hotspot'],(label,w,x,y)
 # Copy into a private handle. Do not release the source or replace a system cursor.
 for method,make in [('CopyImage',lambda src:u.CopyImage(src,2,N,N,0)),('CopyIcon',u.CopyIcon),('CreateIconIndirect',copy_bitmaps)]:
  copy=make(h)
  assert copy and copy!=h
  try:
   assert info(copy)[:3]==(N,x,y)
   for side,bg in enumerate((24,240)):
    assert render(s,copy,0,bg)==reference[side],(method,label,bg)
    counts[method]+=1
  finally:
   assert u.DestroyCursor(copy)

def main():
 global N
 parser=ArgumentParser()
 kind=parser.add_mutually_exclusive_group()
 kind.add_argument('--local',action='store_true',help='Check local portrait builds')
 kind.add_argument('--extras',action='store_true',help='Check the optional application cursors')
 parser.add_argument('--size',type=int,nargs='+')
 parser.add_argument('--theme')
 args=parser.parse_args()
 base=Path(__file__).resolve().parents[1]/('private' if args.local else 'dist')/('Extras' if args.extras else 'Cursors')
 drag=['ArrowCrosshair','ArrowPrecision','ArrowMove','Grab','Grabbing','RowResize','CropNE','PanSE'] if args.extras else DRAG
 sources=sorted(base.glob('*/*px/manifest.json'))
 if args.size:sources=[p for p in sources if int(p.parent.name[:-2]) in args.size]
 if args.theme:sources=[p for p in sources if p.parent.parent.name.startswith(args.theme)]
 assert sources,'Build the chosen themes and sizes first'
 counts=Counter()
 for mode in (-1,-4):
  old=u.SetThreadDpiAwarenessContext(mode)
  assert old
  s=None
  try:
   print('Thread DPI',u.GetDpiForSystem(),'context',mode,flush=True)
   for path in sources:
    role='manifest'
    m=json.loads(path.read_text('utf8'));theme=m['id']
    folder=path.parent
    N=m['width']
    if s:s.close()
    s=Surface(N)
    assert len(list(folder.glob('*.ani')))==len(list((folder/'Static').glob('*.cur')))==len(m['roles'])==(92 if args.extras else 19)
    if args.extras:assert all(x['system'] is False for x in m['roles'].values())
    with ExitStack() as stack:
     handles={};refs={}
     for role,spec in m['roles'].items():
      fn=folder/(role+'.ani')
      # A 120-frame ANI allocates many USER/GDI objects. Keep only the
      # handles needed again for dragging, release all others immediately.
      with ExitStack() as current:
       refs[role],still=native_frames(fn,spec)
       h=(stack if role in drag else current).enter_context(handle(fn,N))
       if role in drag:handles[role]=h
       check(h,s,spec,refs[role][0],fn,counts)
       with handle(still,N) as frozen:
        sample=refs[role][spec['staticFrame']]
        check(frozen,s,spec,sample,still,counts)
        for side,bg in enumerate((24,240)):
         assert render(s,frozen,0,bg)==sample[side],(still,bg)
         counts['static']+=1
       for i,pair in enumerate(refs[role]):
        for side,bg in enumerate((24,240)):
         assert render(s,h,i,bg)==pair[side],(fn,i,bg)
         counts['animated']+=1
       # A rotating outline uses a different mask on every frame. Hold
       # the same handle through two more loops, including both wraps.
       if role in ('Wait','AppStarting'):
        for i in range(120,360):
         j=i%120;side=(i//120)%2
         assert render(s,h,j,(24,240)[side])==refs[role][j][side],(fn,i)
         counts['spinner_hold']+=1
      if role not in drag:del refs[role]
     # Exercise long holds across frame wrap, then alternate handles as
     # a drag crosses edges and corners. Compare every draw against its CUR.
     for r in drag:
      role=r
      for i in range(360):
       j=i%120;side=(i//30)%2
       assert render(s,handles[r],j,(24,240)[side])==refs[r][j][side],(theme,r,i)
       counts['hold']+=1
     for i in range(960):
      role=r=drag[i%len(drag)];j=(i//len(drag)+i*11)%120;side=(i//5)%2
      assert render(s,handles[r],j,(24,240)[side])==refs[r][j][side],(theme,r,i)
      counts['switch']+=1
    print('OK',theme,N,flush=True)
  except Exception as e:
   raise RuntimeError(f'Failed at {path.parent} / {role}, DPI mode {mode}') from e
  finally:
   if s:s.close()
   assert u.SetThreadDpiAwarenessContext(old)
 print('PASS',dict(counts),flush=True)

if __name__=='__main__':
 if not __debug__:raise SystemExit('Run Python without -O to enable assertions')
 main()
