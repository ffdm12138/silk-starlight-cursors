"""Open cursor handles and report their intrinsic sizes. Never sets desktop pointer."""
import ctypes as C
from ctypes import wintypes as W
u=C.WinDLL('user32',use_last_error=True)
g=C.WinDLL('gdi32',use_last_error=True)
class II(C.Structure):
 _fields_=[('fIcon',W.BOOL),('xHotspot',W.DWORD),('yHotspot',W.DWORD),('hbmMask',W.HBITMAP),('hbmColor',W.HBITMAP)]
class BM(C.Structure):
 _fields_=[('bmType',W.LONG),('bmWidth',W.LONG),('bmHeight',W.LONG),('bmWidthBytes',W.LONG),('bmPlanes',W.WORD),('bmBitsPixel',W.WORD),('bmBits',W.LPVOID)]
u.GetIconInfo.argtypes=[W.HANDLE,C.POINTER(II)]
u.LoadImageW.restype=W.HANDLE
u.LoadCursorFromFileW.restype=W.HANDLE
u.DestroyCursor.argtypes=[W.HANDLE]
g.DeleteObject.argtypes=[W.HANDLE]
g.GetObjectW.argtypes=[W.HANDLE,W.INT,W.LPVOID]
g.GetBitmapBits.argtypes=[W.HANDLE,W.LONG,W.LPVOID]
def info(h):
 ii=II()
 if not h or not u.GetIconInfo(h,C.byref(ii)): raise C.WinError(C.get_last_error())
 try:
  bm=BM()
  if not g.GetObjectW(ii.hbmColor,C.sizeof(bm),C.byref(bm)): raise C.WinError(C.get_last_error())
  b=C.create_string_buffer(bm.bmWidthBytes*bm.bmHeight)
  if not g.GetBitmapBits(ii.hbmColor,len(b),b): raise C.WinError(C.get_last_error())
  return bm.bmWidth,ii.xHotspot,ii.yHotspot,bm.bmBitsPixel,bytes(b)
 finally:
  for t in (ii.hbmMask,ii.hbmColor):g.DeleteObject(t)
