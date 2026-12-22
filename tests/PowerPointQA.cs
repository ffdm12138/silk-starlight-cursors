// Windows-only QA. Compile together with windows/powerpoint/*.cs.
// Reads the public build tree and renders into memory. Never sets a cursor.
using System;
using System.Drawing;
using System.Drawing.Imaging;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Runtime.InteropServices;
using System.Collections.Generic;
using SilkStarlight.PowerPoint;

internal static class PowerPointQA
{
    [DllImport("user32.dll")]
    static extern bool DrawIconEx(IntPtr dc, int x, int y, IntPtr h, int w, int n, int frame, IntPtr brush, int flags);
    [DllImport("kernel32.dll")]
    static extern IntPtr GetCurrentProcess();
    [DllImport("user32.dll")]
    static extern int GetGuiResources(IntPtr process, int type);

    static byte[] Render(IntPtr h, int px, int frame, int bg)
    {
        using (var bm = new Bitmap(px, px, PixelFormat.Format32bppRgb))
        {
            using (var g = Graphics.FromImage(bm))
            {
                g.Clear(Color.FromArgb(bg, bg, bg));
                IntPtr dc = g.GetHdc();
                try
                {
                    if (!DrawIconEx(dc, 0, 0, h, px, px, frame, IntPtr.Zero, 3))
                        throw new InvalidDataException("DrawIconEx");
                }
                finally { g.ReleaseHdc(dc); }
            }
            var data = bm.LockBits(new Rectangle(0, 0, px, px), ImageLockMode.ReadOnly, PixelFormat.Format32bppRgb);
            byte[] bytes = new byte[px * px * 4];
            Marshal.Copy(data.Scan0, bytes, 0, bytes.Length);
            bm.UnlockBits(data);
            return bytes;
        }
    }

    static void Compare(Library lib, Theme theme, string role, string file)
    {
        int px = theme.Width;
        IntPtr original = Native.LoadImageW(IntPtr.Zero, file, 2, px, px, 0x10);
        IntPtr packed = IntPtr.Zero;
        try
        {
            packed = lib.Open(theme, role);
            Native.Icon a, b;
            if (Native.Describe(original, out a) != px || Native.Describe(packed, out b) != px
                 || a.X != b.X || a.Y != b.Y) throw new InvalidDataException("Width or hotspot: " + file);
            foreach (int frame in theme.Still ? new[] {0} : new[] {0, 6, 59, 119})
                foreach (int bg in new[] {18, 242})
                    if (!Render(original, px, frame, bg).SequenceEqual(Render(packed, px, frame, bg)))
                        throw new InvalidDataException("Pixel mismatch: " + file);
        }
        finally
        {
            if (packed != IntPtr.Zero) Native.DestroyCursor(packed);
            if (original != IntPtr.Zero) Native.DestroyCursor(original);
        }
    }

    [DllImport("kernel32.dll", CharSet = CharSet.Unicode)]
    static extern IntPtr LoadLibraryExW(string path, IntPtr file, uint flags);
    [DllImport("kernel32.dll")]
    static extern bool FreeLibrary(IntPtr module);
    [DllImport("user32.dll", EntryPoint="LoadImageW")]
    static extern IntPtr LoadResourceCursor(IntPtr module, IntPtr id, uint type, int w, int h, uint flags);

    static string Original(string dist, Theme theme, string role)
    {
        string name = role + (theme.Still ? ".cur" : ".ani");
        foreach (string group in new[] {"Extras", "PowerPointTools"})
        {
            string file = Path.Combine(dist, group, theme.Palette, theme.Width + "px", theme.Still ? "Static" : "", name);
            if (File.Exists(file)) return file;
        }
        return Path.Combine(theme.Folder, name);
    }

    // Optional integration test for the installed theme. Resolve the live
    // registry selection through the production parser. Feed *real* Office
    // resources through the map and compare to the original theme files.
    // No application activation, registry writes or global cursor changes.
    static void CheckLive(string dist, Library lib, string[] inputs, Dictionary<string, string> aliases)
    {
        Theme selected = Theme.Detect(Theme.CurrentPath(), Theme.LiveWidth());
        if (!lib.Supports(selected)) throw new Exception("No supported local selection to check.");
        int mapped = 0;
        foreach (string source in inputs)
        {
            string file = Path.GetFullPath(source), module = Path.GetFileName(file).ToUpperInvariant();
            IntPtr resources = LoadLibraryExW(file, IntPtr.Zero, 0x22);
            if (resources == IntPtr.Zero) throw new InvalidDataException(module);
            try
            {
                foreach (var item in aliases.Where(x => x.Key.StartsWith(module + ":")))
                {
                    int id = Int32.Parse(item.Key.Split(':')[1]);
                    IntPtr original = LoadResourceCursor(resources, (IntPtr)id, 2, 48, 48, 0);
                    try
                    {
                        string role = lib.Match(original);
                        if (role == null || role != item.Value) throw new Exception("Missing resource " + item.Key);
                        Compare(lib, selected, role, Original(dist, selected, role));
                        ++mapped;
                    }
                    finally { if (original != IntPtr.Zero) Native.DestroyCursor(original); }
                }
            }
            finally { FreeLibrary(resources); }
        }
        if (mapped != lib.Count) throw new Exception("Incomplete current scheme test");
        Console.WriteLine("Local {0}: {1} complete Office -> theme rendering checks", selected.Label, mapped);
    }

    // Optional: the user's installed DLLs, opened as resource data only.
    // Report the match count. No Office pixels are stored or exported.
    static void CheckOffice(Library lib, string data, string[] inputs)
    {
        var aliases = new Dictionary<string, string>();
        using (var file = new ZipArchive(File.OpenRead(data)))
        using (var reader = new StreamReader(file.GetEntry("Map.txt").Open()))
        {
            string line;
            while ((line = reader.ReadLine()) != null)
            {
                if (line.Length == 0 || line[0] == '#') continue;
                var fields = line.Split(' ');
                foreach (string id in fields.Skip(2)) aliases.Add(fields[0] + ":" + id, fields[1]);
            }
        }
        int matched = 0, passed = 0;
        if (Environment.GetEnvironmentVariable("SILK_TEST_ACTIVE") == "1")
            CheckLive(Path.GetDirectoryName(Path.GetDirectoryName(data)), lib, inputs, aliases);
        foreach (string source in inputs)
        {
            string file = Path.GetFullPath(source), module = Path.GetFileName(file).ToUpperInvariant();
            IntPtr resource = LoadLibraryExW(file, IntPtr.Zero, 0x22);
            if (resource == IntPtr.Zero) throw new InvalidDataException(module);
            try
            {
                var ids = aliases.Keys.Where(k => k.StartsWith(module + ":")).Select(k => Int32.Parse(k.Split(':')[1])).ToList();
                if (module == "OART.DLL") ids.AddRange(new int[] {2039,2042,2043,2044,2045});
                foreach (int id in ids)
                foreach (int width in new[] {32,40,48,60,64,72,96})
                {
                    IntPtr h = LoadResourceCursor(resource, (IntPtr)id, 2, width, width, 0);
                    try
                    {
                        if (h == IntPtr.Zero) throw new InvalidDataException("Missing " + module + ":" + id);
                        string expected;
                        aliases.TryGetValue(module + ":" + id, out expected);
                        if (lib.Match(h) != expected) throw new InvalidDataException("Wrong match " + module + ":" + id);
                        if (expected == null) ++passed; else ++matched;
                    }
                    finally { if (h != IntPtr.Zero) Native.DestroyCursor(h); }
                }
            }
            finally { FreeLibrary(resource); }
        }
        if (matched != lib.Count * 7 || passed != 35) throw new InvalidDataException("Incomplete Office test");
        Console.WriteLine("Office resource checks: {0} matched, {1} left native", matched, passed);
    }

    // Use only public file headers, even when exercising local-only names.
    // No system theme, registry, document or live cursor changes.
    static void CheckProfiles(string dist, Library lib)
    {
        string[] names = {"Firefly-Center","Firefly-Pure","Firefly-Portrait","Cyrene-Center",
                          "Cyrene-Pure","Cyrene-Portrait","Frost-Portrait","Frost-Pure"};
        string[] colors = {"Jade","Jade","Jade","Rose","Rose","Rose","Frost","Frost"};
        string root = Path.Combine(dist, "test-" + Guid.NewGuid().ToString("N")) + Path.DirectorySeparatorChar;
        var created = new HashSet<string>();
        int count = 0;
        try
        {
            foreach (int width in new[] {32,40,48,60,64,72,96})
            foreach (string mode in new[] {"Native","Static","Multi"})
            for (int i = 0; i < names.Length; ++i)
            {
                string revision = mode == "Multi" ? "AB12CD34EF56-FA12AB340000" : "AB12CD34EF56";
                string folder = Path.Combine(root, revision, mode, names[i]);
                string native = mode == "Multi" ? Path.Combine(folder, width + "px") : folder;
                string file = mode == "Static" ? "Arrow.cur" : "Arrow.ani";
                string basic = Path.Combine(dist, "Cursors", "02-Firefly-Pure", width + "px");
                string source = Path.Combine(basic, mode == "Static" ? "Static" : "", file);
                byte[] header;
                using (var reader = new BinaryReader(File.OpenRead(source))) header = reader.ReadBytes(84);
                Directory.CreateDirectory(native);
                for (string dir = native; dir.Length >= root.Length; dir = Path.GetDirectoryName(dir)) created.Add(dir);
                string path = Path.Combine(folder, file);
                string layer = Path.Combine(native, file);
                try
                {
                    File.WriteAllBytes(path, header);
                    if (mode == "Multi") File.WriteAllBytes(layer, header);
                    Theme t = Theme.DetectAt(root, path, width);
                    if (!lib.Supports(t) || t.Name != names[i] || t.Palette != colors[i] || t.Width != width ||
                        t.Mode != mode || t.Folder != native) throw new Exception("Profile mismatch: " + path);
                    if (mode == "Multi" && Theme.DetectAt(root, path, 117) != null) throw new Exception("Layer fallback");
                    File.WriteAllBytes(layer, new byte[12]);
                    if (Theme.DetectAt(root, path, width) != null) throw new Exception("Truncated cursor accepted");
                    ++count;
                }
                finally
                {
                    File.Delete(path);
                    if (layer != path) File.Delete(layer);
                }
            }
        }
        finally
        {
            foreach (string dir in created.OrderByDescending(s => s.Length)) Directory.Delete(dir, false);
            if (Directory.Exists(root)) Directory.Delete(root, false);
        }
        Console.WriteLine("{0} profile / mode / size checks including missing and truncated layers", count);
    }

    static int Main(string[] args)
    {
        try { return Check(args); }
        catch (Exception e) { Console.Error.WriteLine(e); return 1; }
    }

    // Exercise the production cache off-screen. Every role must already
    // have a usable same-size handle before scheduling any animation work.
    static void CheckCache(string dist, string data, Theme theme, IEnumerable<string> roles)
    {
        var clock = System.Diagnostics.Stopwatch.StartNew();
        using (var bank = new CursorBank(data, theme))
        {
            long prepare = clock.ElapsedMilliseconds;
            if (bank.PosterCount != roles.Count() || bank.AnimationCount != 0)
                throw new InvalidDataException("Incomplete poster cache " + theme.Label + " / " + bank.PosterCount);
            if (bank.Resolve(IntPtr.Zero) != null || bank.Resolve(Native.LoadCursorW(IntPtr.Zero, (IntPtr)32512)) != null)
                throw new InvalidDataException("Native cursor was claimed");
            long longest = 0;
            foreach (string role in roles)
            {
                IntPtr first = bank.Ready(role);
                clock.Restart();
                for (int i = 0; i < 100; ++i)
                    if (bank.Ready(role) != first) throw new Exception("Unstable handle " + role);
                longest = Math.Max(longest, clock.ElapsedTicks);
                bank.Request(role);
                IntPtr current = first;
                clock.Restart();
                while (!theme.Still && current == first && clock.ElapsedMilliseconds < 5000)
                {
                    System.Threading.Thread.Sleep(1);
                    bank.Collect(first);
                    current = bank.Ready(role);
                }
                if (theme.Still != (current == first) || bank.AnimationCount > 5)
                    throw new InvalidDataException("Animation promotion failed: " + role);
                Native.Icon a, b;
                if (Native.Describe(first, out a) != theme.Width || Native.Describe(current, out b) != theme.Width ||
                    a.X != b.X || a.Y != b.Y) throw new InvalidDataException("Poster hotspot: " + role);
                int frame = theme.Still || Path.GetDirectoryName(Original(dist, theme, role)) == theme.Folder ? 0 : 6;
                foreach (int bg in new[] {18,242})
                {
                    if (!Render(first, theme.Width, 0, bg).SequenceEqual(Render(current, theme.Width, frame, bg)))
                        throw new InvalidDataException("Poster pixels changed: " + role);
                }
            }
            Console.WriteLine("Immediate {0} posters, {1}, preload {2}ms, max 100 cached reads {3:F3}ms",
                bank.PosterCount, theme.Label, prepare, longest * 1000.0 / System.Diagnostics.Stopwatch.Frequency);
        }
    }

    static void CheckSwitch(string data, Theme theme)
    {
        for (int i = 0; i < 12; ++i)
        {
            using (var bank = new CursorBank(data, theme))
            {
                bank.Request("ArrowCrosshair");
                for (int step = 0; step < 128; ++step)
                {
                    string id = step % 2 == 0 ? "ArrowMove" : "RotateCW";
                    bank.Request(id);
                    if (bank.Ready(id) == IntPtr.Zero) throw new Exception("Missing pointer during rapid switches");
                }
                // Release while a loader may still own the archive.
            }
        }
    }

    static int Check(string[] args)
    {
        string dist = Path.GetFullPath(args[0]);
        string data = Path.Combine(dist, "PowerPoint", "Tools.zip");
        string[] palettes = {"Jade", "Rose", "Frost"};
        string[] folders = {"02-Firefly-Pure", "05-Cyrene-Pure", "08-Frost-Pure"};
        var roles = new HashSet<string>();
        using (var file = new ZipArchive(File.OpenRead(data)))
        using (var reader = new StreamReader(file.GetEntry("Map.txt").Open()))
        {
            string line;
            while ((line = reader.ReadLine()) != null)
                if (line.Length != 0 && line[0] != '#') roles.Add(line.Split(' ')[1]);
        }
        int checks = 0;
        IntPtr process = GetCurrentProcess();
        using (var lib = new Library(data))
        {
            CheckProfiles(dist, lib);
            if (args.Length > 1) CheckOffice(lib, data, args.Skip(1).ToArray());
            if (lib.Match(IntPtr.Zero) != null || lib.Match(Native.LoadCursorW(IntPtr.Zero, (IntPtr)32512)) != null)
                throw new Exception("Standard and hidden cursors must pass through");
            if (Theme.Detect("", 48) != null || Theme.Detect(@"C:\Other\Arrow.ani", 48) != null)
                throw new Exception("Foreign themes must pass through");
            // Initialize GDI+ and the Win32 animation loader before leak accounting.
            var warmup = new Theme { Width = 48, Palette = "Jade", Mode = "Native" };
            Compare(lib, warmup, "ArrowCrosshair", Original(dist, warmup, "ArrowCrosshair"));
            int users = GetGuiResources(process, 1), gdis = GetGuiResources(process, 0);
            var baseline = new Theme { Width=60, Palette="Jade", Mode="Native",
                Folder=Path.Combine(dist,"Cursors","02-Firefly-Pure","60px") };
            CheckSwitch(data, baseline);
            CheckCache(dist, data, baseline, roles);
            if (Environment.GetEnvironmentVariable("SILK_OFFICE_ONLY") == "1") return 0;
            foreach (int px in new[] {32,40,48,60,64,72,96})
            for (int p = 0; p < palettes.Length; ++p)
            foreach (bool still in new[] {false, true})
            {
                var theme = new Theme { Width = px, Palette = palettes[p], Mode = still ? "Static" : "Native" };
                if (!lib.Supports(theme)) throw new InvalidDataException("Unknown palette");
                theme.Folder = Path.Combine(dist, "Cursors", folders[p], px + "px", still ? "Static" : "");
                if ((px == 32 || px == 96) && p == 2) CheckCache(dist, data, theme, roles);
                foreach (string role in roles)
                {
                    Compare(lib, theme, role, Original(dist, theme, role));
                    ++checks;
                }
            }
            int deltaUsers = GetGuiResources(process, 1) - users, deltaGdi = GetGuiResources(process, 0) - gdis;
            Console.WriteLine("{0} mapped resources, {1} roles, {2} cursor checks. USER delta {3}, GDI delta {4}",
                              lib.Count, roles.Count, checks, deltaUsers, deltaGdi);
            if (deltaUsers > 8 || deltaGdi > 8) throw new InvalidDataException("Handle leak");
        }
        return 0;
    }
}
