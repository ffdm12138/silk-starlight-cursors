"""Non-invasive QA. Loads private cursor handles and renders only to a memory DC."""
from readnative import *
import struct
from contextlib import contextmanager
from pathlib import Path
g.CreateCompatibleDC.argtypes=[W.HDC]
g.CreateCompatibleDC.restype=W.HDC
g.CreateDIBSection.argtypes=[W.HDC,W.LPVOID,W.UINT,W.LPVOID,W.HANDLE,W.DWORD]
g.CreateDIBSection.restype=W.HBITMAP
g.SelectObject.argtypes=[W.HDC,W.HANDLE]
g.SelectObject.restype=W.HANDLE
g.DeleteDC.argtypes=[W.HDC]
u.DrawIconEx.argtypes=[W.HDC,W.INT,W.INT,W.HANDLE,W.INT,W.INT,W.UINT,W.HBRUSH,W.UINT]
u.LoadCursorFromFileW.argtypes=[W.LPCWSTR]
u.LoadImageW.argtypes=[W.HANDLE,W.LPCWSTR,W.UINT,W.INT,W.INT,W.UINT]
class Surface:
 def __init__(self,w):
  self.w=w;self.dc=g.CreateCompatibleDC(None)
  bitmap=struct.pack('<IiiHHIIIIII',40,w,-w,1,32,0,4*w*w,0,0,0,0)
  self.bits=C.c_void_p()
  self.handle=g.CreateDIBSection(self.dc,C.c_char_p(bitmap),0,C.byref(self.bits),None,0)
  assert self.handle and self.dc and self.bits.value
  self.prev=g.SelectObject(self.dc,self.handle)
  self.size=4*w*w
 def render(self,h,i):
  C.memset(self.bits,0,self.size)
  if not u.DrawIconEx(self.dc,0,0,h,self.w,self.w,i,None,3):raise C.WinError(C.get_last_error())
  g.GdiFlush()
  return C.string_at(self.bits,self.size)
 def close(self):
  g.SelectObject(self.dc,self.prev);g.DeleteObject(self.handle);g.DeleteDC(self.dc)
@contextmanager
def handle(fn,w):
 h=u.LoadCursorFromFileW(str(fn)) if w==-1 else u.LoadImageW(None,str(fn),2,w,w,0x10)
 if not h:raise OSError('Load '+str(fn)+' width '+str(w)+' error '+str(C.get_last_error()))
 try:yield h
 finally:assert u.DestroyCursor(h)
def chunks(b,i,stop):
 while i<stop:
  k,n=struct.unpack_from('<4sI',b,i);assert i+8+n<=stop
  yield k,b[i+8:i+8+n];i+=8+n+(n&1)
 assert i==stop
