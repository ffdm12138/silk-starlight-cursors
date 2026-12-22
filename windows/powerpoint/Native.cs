using System;
using System.Runtime.InteropServices;
using System.Globalization;
using System.IO;
using System.Text;

namespace SilkStarlight.PowerPoint
{
    // Displayed cursors and the host windows belong to the Office UI thread.
    // The loader only constructs private handles, never sets a cursor.
    internal static class Native
    {
        internal delegate IntPtr Subclass(IntPtr hwnd, uint msg, IntPtr w, IntPtr l,
                                          UIntPtr id, UIntPtr data);
        internal delegate bool Visit(IntPtr hwnd, IntPtr data);
        internal static readonly UIntPtr Cookie = new UIntPtr(0x53494C4B);

        [DllImport("comctl32.dll")]
        internal static extern bool SetWindowSubclass(IntPtr h, Subclass fn, UIntPtr id, UIntPtr data);
        [DllImport("comctl32.dll")]
        internal static extern bool RemoveWindowSubclass(IntPtr h, Subclass fn, UIntPtr id);
        [DllImport("comctl32.dll")]
        internal static extern IntPtr DefSubclassProc(IntPtr h, uint m, IntPtr w, IntPtr l);
        [DllImport("user32.dll", CharSet = CharSet.Unicode)]
        internal static extern uint RegisterWindowMessageW(string name);
        [DllImport("user32.dll")]
        internal static extern bool PostMessageW(IntPtr hwnd, uint msg, IntPtr w, IntPtr l);
        [DllImport("user32.dll")]
        internal static extern bool EnumChildWindows(IntPtr h, Visit visit, IntPtr data);
        [DllImport("user32.dll")]
        internal static extern bool IsWindowVisible(IntPtr h);
        [DllImport("user32.dll")]
        internal static extern IntPtr GetForegroundWindow();
        [DllImport("user32.dll")]
        internal static extern IntPtr GetAncestor(IntPtr h, uint mode);
        [DllImport("user32.dll")]
        internal static extern uint GetWindowThreadProcessId(IntPtr h, IntPtr pid);
        [DllImport("kernel32.dll")]
        internal static extern uint GetCurrentThreadId();
        [DllImport("user32.dll", CharSet = CharSet.Unicode)]
        static extern int GetClassNameW(IntPtr h, StringBuilder name, int max);
        [StructLayout(LayoutKind.Sequential)]
        internal struct Point { internal int X, Y; }
        [DllImport("user32.dll")]
        internal static extern bool GetCursorPos(out Point point);
        [DllImport("user32.dll")]
        internal static extern IntPtr WindowFromPoint(Point point);

        [DllImport("user32.dll")]
        internal static extern IntPtr GetCursor();
        [DllImport("user32.dll")]
        internal static extern IntPtr SetCursor(IntPtr h);
        [DllImport("user32.dll")]
        internal static extern bool DestroyCursor(IntPtr h);
        [DllImport("user32.dll")]
        internal static extern IntPtr LoadCursorW(IntPtr module, IntPtr id);
        [DllImport("user32.dll", CharSet = CharSet.Unicode)]
        internal static extern IntPtr LoadImageW(IntPtr module, string file, uint type, int w, int h, uint flags);
        [DllImport("user32.dll")]
        internal static extern IntPtr CreateIconFromResourceEx(byte[] bits, int length,
            bool icon, uint version, int width, int height, uint flags);

        [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)]
        internal struct Icon
        {
            internal int Size, IsIcon, X, Y;
            internal IntPtr Mask, Color;
            internal ushort Id;
            [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 260)] internal string Module;
            [MarshalAs(UnmanagedType.ByValTStr, SizeConst = 260)] internal string Resource;
        }

        [StructLayout(LayoutKind.Sequential)]
        struct Bitmap
        {
            internal int Type, Width, Height, Stride;
            internal ushort Planes, Bpp;
            internal IntPtr Bits;
        }
        [DllImport("user32.dll", CharSet = CharSet.Unicode)]
        static extern bool GetIconInfoExW(IntPtr h, ref Icon info);
        [DllImport("gdi32.dll")]
        static extern int GetObjectW(IntPtr h, int size, out Bitmap bitmap);
        [DllImport("gdi32.dll")]
        static extern bool DeleteObject(IntPtr h);

        internal static string ClassName(IntPtr h)
        {
            var name = new StringBuilder(128);
            return GetClassNameW(h, name, name.Capacity) == 0 ? "" : name.ToString();
        }

        [DllImport("kernel32.dll")]
        static extern IntPtr GetCurrentProcess();
        [DllImport("psapi.dll", CharSet = CharSet.Unicode)]
        static extern uint GetMappedFileNameW(IntPtr process, IntPtr address, StringBuilder name, uint size);

        internal static string ModuleName(string module)
        {
            if (String.IsNullOrEmpty(module)) return "";
            // A resource-only mapping (notably localized PPINTL) can be
            // reported as U+0001 followed by a hexadecimal module token.
            // Resolve only this process's image name. Never dereference the
            // token, infer a module from an ID alone or open another process.
            if (module[0] == '\x01')
            {
                ulong value;
                if (module.Length > 1 + 2 * IntPtr.Size ||
                    !UInt64.TryParse(module.Substring(1), NumberStyles.AllowHexSpecifier,
                                     CultureInfo.InvariantCulture, out value) || value == 0) return "";
                IntPtr mapped = IntPtr.Size == 8 ? new IntPtr(unchecked((long)value)) : new IntPtr(unchecked((int)value));
                var name = new StringBuilder(1024);
                uint length = GetMappedFileNameW(GetCurrentProcess(), mapped, name, (uint)name.Capacity);
                if (length == 0 || length >= name.Capacity) return "";
                module = name.ToString();
            }
            if (module.IndexOfAny(Path.GetInvalidPathChars()) >= 0) return "";
            return Path.GetFileName(module);
        }

        // GetIconInfoEx allocates *copies* of both bitmaps. The original
        // Office/system HCURSOR remains owned by the caller, never by us.
        internal static int Describe(IntPtr h, out Icon info)
        {
            info = new Icon { Size = Marshal.SizeOf(typeof(Icon)) };
            if (h == IntPtr.Zero || !GetIconInfoExW(h, ref info)) return 0;
            try
            {
                Bitmap b;
                if (info.IsIcon != 0 || GetObjectW(info.Mask, Marshal.SizeOf(typeof(Bitmap)), out b) == 0)
                    return 0;
                return (info.Color == IntPtr.Zero ? b.Height / 2 : b.Height) == b.Width ? b.Width : 0;
            }
            finally
            {
                if (info.Mask != IntPtr.Zero) DeleteObject(info.Mask);
                if (info.Color != IntPtr.Zero) DeleteObject(info.Color);
                info.Mask = info.Color = IntPtr.Zero;
            }
        }
    }
}
