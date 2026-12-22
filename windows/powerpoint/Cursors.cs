using System;
using System.Collections.Generic;
using System.IO;
using System.IO.Compression;
using System.Security.Cryptography;
using System.Text.RegularExpressions;
using Microsoft.Win32;

namespace SilkStarlight.PowerPoint
{
    internal sealed class Theme
    {
        internal string Folder, Name, Palette, Mode;
        internal int Width;
        internal bool Still { get { return Mode == "Static"; } }
        internal string Label { get { return Name + " / " + Width + " px / " + Mode; } }
        static readonly Regex Pattern = new Regex(
            @"^[0-9a-f]{12}(?:-[0-9a-f]{12})?\\(Native|Static|Multi)\\(Firefly-(?:Center|Pure|Portrait)|Cyrene-(?:Center|Pure|Portrait)|Frost-(?:Pure|Portrait))\\Arrow\.(ani|cur)$",
            RegexOptions.IgnoreCase | RegexOptions.CultureInvariant);

        internal static string CurrentPath()
        {
            using (RegistryKey key = Registry.CurrentUser.OpenSubKey(@"Control Panel\Cursors"))
                return key == null ? "" : key.GetValue("Arrow") as string ?? "";
        }

        internal static int LiveWidth()
        {
            Native.Icon info;
            return Native.Describe(Native.LoadCursorW(IntPtr.Zero, (IntPtr)32512), out info);
        }

        internal static Theme Detect(string path, int pixels)
        {
            string root = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
                                       @"AstralCursors\Silk-and-Starlight-V4\");
            return DetectAt(root, path, pixels);
        }

        internal static Theme DetectAt(string root, string path, int pixels)
        {
            if (String.IsNullOrEmpty(path) || !path.StartsWith(root, StringComparison.OrdinalIgnoreCase)) return null;
            Match m = Pattern.Match(path.Substring(root.Length));
            if (!m.Success || !File.Exists(path)) return null;
            bool still = m.Groups[1].Value.Equals("Static", StringComparison.OrdinalIgnoreCase);
            bool mixed = m.Groups[1].Value.Equals("Multi", StringComparison.OrdinalIgnoreCase);
            if (still != m.Groups[3].Value.Equals("cur", StringComparison.OrdinalIgnoreCase)) return null;
            string name = m.Groups[2].Value, folder = Path.GetDirectoryName(path);
            if (mixed) folder = Path.Combine(folder, pixels + "px");
            string native = Path.Combine(folder, still ? "Arrow.cur" : "Arrow.ani");
            if (!File.Exists(native)) return null;
            // Use the actual native layer. CursorBaseSize is a DPI-adjusted hint.
            byte[] header = new byte[84];
            using (var stream = File.OpenRead(native))
                if (stream.Read(header, 0, header.Length) != header.Length) return null;
            int dir = still ? 0 : 76;
            if (!still && (BitConverter.ToUInt32(header, 0) != 0x46464952 ||
                BitConverter.ToUInt32(header, 8) != 0x4e4f4341 || BitConverter.ToUInt32(header, 68) != 0x6e6f6369))
                return null;
            if (BitConverter.ToUInt32(header, dir) != 0x20000 || BitConverter.ToUInt16(header, dir + 4) != 1 ||
                header[dir+6] != header[dir+7]) return null;
            int width = header[dir+6];
            if (width < 32 || width > 128 || (mixed && width != pixels)) return null;
            return new Theme { Folder = folder, Name = name, Width = width,
                Palette = name.StartsWith("Firefly-", StringComparison.OrdinalIgnoreCase) ? "Jade" :
                          name.StartsWith("Cyrene-", StringComparison.OrdinalIgnoreCase) ? "Rose" : "Frost",
                Mode = still ? "Static" : mixed ? "Multi" : "Native" };
        }
    }

    internal sealed class Library : IDisposable
    {
        readonly ZipArchive archive;
        readonly Dictionary<string, string> map = new Dictionary<string, string>(StringComparer.OrdinalIgnoreCase);
        readonly Dictionary<string, string> index = new Dictionary<string, string>(StringComparer.Ordinal);
        internal int Count { get { return map.Count; } }

        internal Library(string path)
        {
            archive = new ZipArchive(File.OpenRead(path), ZipArchiveMode.Read);
            try
            {
                using (var reader = new StreamReader(archive.GetEntry("Map.txt").Open()))
                {
                    string line;
                    while ((line = reader.ReadLine()) != null)
                    {
                        if (line.Length == 0 || line[0] == '#') continue;
                        string[] fields = line.Split(new[] {' ', '\t'}, StringSplitOptions.RemoveEmptyEntries);
                        if (fields.Length < 3 || !Regex.IsMatch(fields[1], "^[A-Za-z]+$")) throw new InvalidDataException();
                        for (int i = 2; i < fields.Length; ++i)
                            map.Add(fields[0] + ":" + UInt16.Parse(fields[i]), fields[1]);
                    }
                }
                using (var reader = new StreamReader(archive.GetEntry("Index.txt").Open()))
                {
                    string line;
                    while ((line = reader.ReadLine()) != null)
                    {
                        string[] fields = line.Split(' ');
                        if (fields.Length != 2 || fields[1].Length != 64) throw new InvalidDataException();
                        index.Add(fields[0], fields[1]);
                    }
                }
                if (map.Count == 0 || index.Count == 0) throw new InvalidDataException();
            }
            catch { archive.Dispose(); throw; }
        }

        internal string Match(IntPtr handle)
        {
            Native.Icon info;
            if (Native.Describe(handle, out info) == 0 || info.Id == 0 || String.IsNullOrEmpty(info.Module)) return null;
            string role;
            map.TryGetValue(Native.ModuleName(info.Module) + ":" + info.Id, out role);
            return role;
        }

        internal bool Supports(Theme theme)
        {
            return theme != null && index.ContainsKey(theme.Palette + "/" + theme.Width + "/ArrowCrosshair.ani");
        }

        internal IEnumerable<string> Roles { get { return new HashSet<string>(map.Values); } }

        internal IntPtr Open(Theme theme, string role)
        {
            return Open(theme, role, theme.Still);
        }

        // The 63 tool posters are independently checksummed CURs. Native
        // installations contain only ANIs for the other 11 roles, so read
        // just the first native CUR from each local file at theme activation.
        internal IntPtr Poster(Theme theme, string role)
        {
            return Open(theme, role, true);
        }

        static byte[] FirstFrame(string path, int px)
        {
            using (var reader = new BinaryReader(File.OpenRead(path)))
            {
                byte[] prefix = reader.ReadBytes(76);
                if (prefix.Length != 76 || BitConverter.ToUInt32(prefix, 0) != 0x46464952 ||
                    BitConverter.ToUInt32(prefix, 8) != 0x4e4f4341 || BitConverter.ToUInt32(prefix, 68) != 0x6e6f6369)
                    throw new InvalidDataException();
                int length = BitConverter.ToInt32(prefix, 72);
                if (length != 62 + px * (((px * 3 + 3) / 4) * 4 + ((px + 31) / 32) * 4))
                    throw new InvalidDataException();
                byte[] frame = reader.ReadBytes(length);
                if (frame.Length != length) throw new InvalidDataException();
                return frame;
            }
        }

        IntPtr Open(Theme theme, string role, bool still)
        {
            int px = theme.Width;
            string file = role + (still ? ".cur" : ".ani");
            string key = theme.Palette + "/" + px + "/" + file, digest;
            byte[] bytes = null;
            if (index.TryGetValue(key, out digest))
            {
                ZipArchiveEntry entry = archive.GetEntry(key);
                if (entry == null || entry.Length < 88 || entry.Length > 8 * 1024 * 1024)
                    throw new InvalidDataException();
                using (var reader = new BinaryReader(entry.Open()))
                    bytes = reader.ReadBytes((int)entry.Length);
                if (bytes.Length != entry.Length) throw new InvalidDataException();
                using (SHA256 hash = SHA256.Create())
                    if (BitConverter.ToString(hash.ComputeHash(bytes)).Replace("-", "").ToLowerInvariant() != digest)
                        throw new InvalidDataException();
            }
            else if (still && !theme.Still)
            {
                bytes = FirstFrame(Path.Combine(theme.Folder, role + ".ani"), px);
            }

            IntPtr cursor;
            int hotX = -1, hotY = -1;
            if (bytes != null)
            {
                int offset = still ? 0 : 76;
                if (bytes.Length < offset + 62 || BitConverter.ToUInt32(bytes, offset) != 0x20000 ||
                    BitConverter.ToUInt16(bytes, offset+4) != 1 || bytes[offset+6] != px || bytes[offset+7] != px ||
                    BitConverter.ToUInt32(bytes, offset+18) != 22 || BitConverter.ToUInt32(bytes, offset+22) != 40 ||
                    BitConverter.ToInt32(bytes, offset+26) != px || BitConverter.ToInt32(bytes, offset+30) != px*2 ||
                    BitConverter.ToUInt16(bytes, offset+36) != 24 || BitConverter.ToUInt32(bytes, offset+38) != 0)
                    throw new InvalidDataException();
                hotX = BitConverter.ToUInt16(bytes, offset+10);
                hotY = BitConverter.ToUInt16(bytes, offset+12);
                if (hotX >= px || hotY >= px) throw new InvalidDataException();
                if (still)
                {
                    // RT_CURSOR is the little-endian hotspot followed by the DIB.
                    var resource = new byte[bytes.Length - 18];
                    Buffer.BlockCopy(bytes, 10, resource, 0, 4);
                    Buffer.BlockCopy(bytes, 22, resource, 4, bytes.Length - 22);
                    bytes = resource;
                }
                cursor = Native.CreateIconFromResourceEx(bytes, bytes.Length, false, 0x30000, px, px, 0);
            }
            else
            {
                string path = Path.Combine(theme.Folder, file);
                if (!File.Exists(path)) return IntPtr.Zero;
                cursor = Native.LoadImageW(IntPtr.Zero, path, 2, px, px, 0x10);
            }
            if (cursor == IntPtr.Zero) return cursor;
            Native.Icon info;
            if (Native.Describe(cursor, out info) == px && (hotX < 0 || (info.X == hotX && info.Y == hotY)))
                return cursor;
            Native.DestroyCursor(cursor);
            return IntPtr.Zero;
        }

        public void Dispose() { archive.Dispose(); }
    }

    // One cache per installed scheme. The message handler only accesses ready
    // HCURSORs. A single background job can build an animation at a time.
    internal sealed class CursorBank : IDisposable
    {
        const int MaxAnimations = 5;
        readonly Library library;
        readonly Theme theme;
        readonly Dictionary<string, IntPtr> posters = new Dictionary<string, IntPtr>();
        readonly Dictionary<string, IntPtr> animations = new Dictionary<string, IntPtr>();
        readonly LinkedList<string> order = new LinkedList<string>();
        readonly HashSet<string> failed = new HashSet<string>();
        readonly Dictionary<IntPtr, string> mapped = new Dictionary<IntPtr, string>();
        readonly object gate = new object();
        bool loading, disposed;
        string finished;
        IntPtr result;
        internal readonly int Count;
        internal int AnimationCount { get { return animations.Count; } }
        internal int PosterCount { get { return posters.Count; } }

        internal CursorBank(string path, Theme selection)
        {
            theme = selection;
            library = new Library(path);
            if (!library.Supports(theme)) return;
            Count = library.Count;
            foreach (string role in library.Roles)
            {
                try
                {
                    IntPtr image = library.Poster(theme, role);
                    if (image != IntPtr.Zero) posters.Add(role, image);
                }
                catch (IOException) { }
                catch (InvalidDataException) { }
                catch (UnauthorizedAccessException) { }
            }
        }

        internal string Resolve(IntPtr handle)
        {
            string role;
            if (mapped.TryGetValue(handle, out role)) return role;
            role = library.Match(handle);
            if (role == null || !posters.ContainsKey(role)) return null;
            if (mapped.Count >= 192) mapped.Clear();
            mapped.Add(handle, role);
            return role;
        }

        internal IntPtr Ready(string role)
        {
            IntPtr value;
            if (animations.TryGetValue(role, out value))
            {
                if (order.First.Value != role)
                {
                    order.Remove(role);
                    order.AddFirst(role);
                }
                return value;
            }
            return posters.TryGetValue(role, out value) ? value : IntPtr.Zero;
        }

        // Call only after the matching poster is on screen. Busy jobs do not
        // accumulate: at the next tick we request only the still-active role.
        internal void Request(string role)
        {
            if (theme.Still || animations.ContainsKey(role) || failed.Contains(role) || !posters.ContainsKey(role)) return;
            lock (gate)
            {
                if (loading || disposed || finished != null) return;
                loading = true;
                try { loading = System.Threading.ThreadPool.QueueUserWorkItem(Load, role); }
                catch { loading = false; }
            }
        }

        void Load(object key)
        {
            string role = (string)key;
            IntPtr handle = IntPtr.Zero;
            try { handle = library.Open(theme, role); }
            catch { } // A damaged animation leaves the verified still in use.
            lock (gate)
            {
                loading = false;
                if (!disposed)
                {
                    result = handle;
                    finished = role;
                    return;
                }
            }
            // The user changed scheme or disconnected while this job ran.
            if (handle != IntPtr.Zero) Native.DestroyCursor(handle);
            library.Dispose();
        }

        // UI thread only. Collecting a finished job never changes the cursor.
        internal void Collect(IntPtr displayed)
        {
            IntPtr handle;
            string role;
            lock (gate)
            {
                if (finished == null) return;
                role = finished;
                handle = result;
                finished = null;
                result = IntPtr.Zero;
            }
            if (handle == IntPtr.Zero) { failed.Add(role); return; }
            animations.Add(role, handle);
            order.AddFirst(role);
            while (order.Count > MaxAnimations)
            {
                var node = order.Last;
                if (animations[node.Value] == displayed) node = node.Previous;
                Native.DestroyCursor(animations[node.Value]);
                animations.Remove(node.Value);
                order.Remove(node);
            }
        }

        public void Dispose()
        {
            bool release;
            lock (gate)
            {
                if (disposed) return;
                disposed = true;
                release = !loading;
                if (result != IntPtr.Zero) Native.DestroyCursor(result);
                result = IntPtr.Zero;
                finished = null;
            }
            // The engine restores the actual Office handle before disposal.
            IntPtr active = Native.GetCursor();
            foreach (IntPtr h in posters.Values) if (h != active) Native.DestroyCursor(h);
            foreach (IntPtr h in animations.Values) if (h != active) Native.DestroyCursor(h);
            if (release) library.Dispose();
        }
    }
}
