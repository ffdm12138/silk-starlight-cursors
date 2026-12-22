using System;
using System.Collections.Generic;
using System.IO;
using System.Reflection;
using System.Runtime.InteropServices;
using System.Windows.Forms;
using Extensibility;

[assembly: AssemblyVersion("1.3.0.1")]
[assembly: AssemblyTitle("Silk & Starlight for PowerPoint")]
[assembly: ComVisible(false)]

namespace SilkStarlight.PowerPoint
{
    // The CMD's status page can inspect the current configuration. No
    // documents, input history, filenames or pointer positions are recorded.
    [ComVisible(true), Guid("01A29ED4-FDDB-7713-8704-15DA74C68F95")]
    [InterfaceType(ComInterfaceType.InterfaceIsIDispatch)]
    public interface IStatus
    {
        [DispId(1)] string Info { get; }
        [DispId(2)] string Build { get; }
    }

    [ComVisible(true), ClassInterface(ClassInterfaceType.None), ComDefaultInterface(typeof(IStatus))]
    public sealed class Status : StandardOleMarshalObject, IStatus
    {
        internal string Text = "Starting";
        public string Info { get { return Text; } }
        public string Build { get { return typeof(Status).Assembly.GetName().Name; } }
    }

    [ComVisible(true), Guid("1A41485C-A7C6-422A-AE93-D7A2F642EFF2")]
    [ProgId("SilkStarlight.PptCursors.1"), ClassInterface(ClassInterfaceType.None)]
    [ComDefaultInterface(typeof(IDTExtensibility2))]
    public sealed class AddIn : IDTExtensibility2
    {
        readonly Status status = new Status();
        Engine engine;

        public void OnConnection(object app, ext_ConnectMode mode, object instance, ref Array custom)
        {
            try
            {
                if (engine != null) return;
                engine = new Engine(status);
                engine.Start();
            }
            catch (Exception e) { Stop(); status.Text = "Unavailable / " + e.GetType().Name; }
            try
            {
                instance.GetType().InvokeMember("Object", BindingFlags.SetProperty, null, instance, new object[] {status});
            }
            catch { } // Some hosts do not expose the optional automation object.
        }

        void Stop()
        {
            if (engine == null) return;
            try { engine.Dispose(); } catch { }
            engine = null;
            status.Text = "Disconnected";
        }

        public void OnDisconnection(ext_DisconnectMode reason, ref Array custom) { Stop(); }
        public void OnBeginShutdown(ref Array custom) { Stop(); }
        public void OnStartupComplete(ref Array custom) { }
        public void OnAddInsUpdate(ref Array custom) { }
    }

    internal sealed class Engine : IDisposable
    {
        const int ActiveMs = 15, BackgroundMs = 160;
        const uint SetCursorMessage = 0x0020, MouseMove = 0x0200;
        readonly Status status;
        readonly uint thread = Native.GetCurrentThreadId();
        readonly Timer timer = new Timer { Interval = BackgroundMs };
        readonly System.Diagnostics.Stopwatch clock = System.Diagnostics.Stopwatch.StartNew();
        readonly HashSet<IntPtr> panes = new HashSet<IntPtr>();
        static readonly Native.Subclass callback = WindowProc;
        static readonly uint checkMessage = Native.RegisterWindowMessageW("SilkStarlight.PptCursors.1.Check.v1");
        [ThreadStatic] static Engine current;
        string archive;
        CursorBank bank;
        IntPtr original, replacement, unknown, lastRoot, pending, ownerPane;
        string lastPath, activeRole;
        int lastWidth;
        long nextRefresh, nextScan;
        bool busy, closed;

        internal Engine(Status value) { status = value; }

        internal void Start()
        {
            if (current != null) throw new InvalidOperationException();
            archive = Path.Combine(Path.GetDirectoryName(typeof(Engine).Assembly.Location), "Tools.zip");
            current = this;
            timer.Tick += Poll;
            Poll(null, EventArgs.Empty);
            timer.Start();
        }

        void Refresh()
        {
            string path = Theme.CurrentPath();
            int width = Theme.LiveWidth();
            if (lastPath == path && lastWidth == width && (bank != null || path.Length == 0)) return;
            Theme theme = Theme.Detect(path, width);
            var next = theme == null ? null : new CursorBank(archive, theme);
            if (next != null && next.PosterCount == 0) { next.Dispose(); next = null; }
            Switch(next);
            lastPath = path;
            lastWidth = width;
            status.Text = bank == null ? "Standby / original PowerPoint cursors" :
                theme.Label + " / " + bank.Count + " mappings";
        }

        void Poll(object sender, EventArgs e)
        {
            if (closed || busy || thread != Native.GetCurrentThreadId()) return;
            bool active = false;
            try
            {
                long now = clock.ElapsedMilliseconds;
                if (now >= nextRefresh)
                {
                    nextRefresh = now + 1000;
                    Refresh();
                }
                if (bank == null) return;
                bank.Collect(Native.GetCursor());
                IntPtr root = Native.GetForegroundWindow();
                if (root == IntPtr.Zero || Native.GetWindowThreadProcessId(root, IntPtr.Zero) != thread) return;
                if (root != lastRoot || now >= nextScan || panes.Count == 0)
                {
                    string name = Native.ClassName(root);
                    if (name == "PPTFrameClass") Scan(root);
                    else if (name == "screenClass") Attach(root);
                    else return;
                    lastRoot = root;
                    nextScan = now + 1000;
                }

                // This is just a fallback for tool changes that send no mouse
                // message. No archive reads, cursor creation or scans per frame.
                Native.Point pt;
                if (!Native.GetCursorPos(out pt)) return;
                IntPtr pane = Native.WindowFromPoint(pt);
                if (!panes.Contains(pane) || Native.GetAncestor(pane, 2) != root) return;
                active = true;
                Replace(pane);
            }
            catch (Exception ex)
            {
                lastPath = null;
                Switch(null);
                status.Text = "Standby / " + ex.GetType().Name;
            }
            finally
            {
                int interval = active ? ActiveMs : BackgroundMs;
                if (!closed && timer.Interval != interval) timer.Interval = interval;
            }
        }

        void Scan(IntPtr root)
        {
            Native.EnumChildWindows(root, delegate(IntPtr h, IntPtr unused)
            {
                if (!panes.Contains(h) && Native.IsWindowVisible(h))
                {
                    string kind = Native.ClassName(h);
                    if (kind == "mdiClass" || kind == "paneClassDC" || kind == "screenClass") Attach(h);
                }
                return true;
            }, IntPtr.Zero);
        }

        void Attach(IntPtr h)
        {
            if (panes.Contains(h) || Native.GetWindowThreadProcessId(h, IntPtr.Zero) != thread) return;
            if (Native.SetWindowSubclass(h, callback, Native.Cookie, UIntPtr.Zero)) panes.Add(h);
        }

        // Windows may ask twice for the same client hit during a mouse move.
        // Only coalesce redundant requests at the *same* point in this frame.
        // A changed position, modifier, button or cursor always goes to Office.
        long duplicateUntil;
        Native.Point previous;
        bool Duplicate(IntPtr h, IntPtr w, IntPtr l)
        {
            long now = clock.ElapsedMilliseconds;
            if (w != h || (l.ToInt64() & 0xffffffffL) != ((long)MouseMove << 16 | 1))
            {
                duplicateUntil = 0;
                return false;
            }
            Native.Point pt;
            if (!Native.GetCursorPos(out pt)) return false;
            if (now < duplicateUntil && previous.X == pt.X && previous.Y == pt.Y &&
                ownerPane == h && replacement != IntPtr.Zero && Native.GetCursor() == replacement &&
                Native.GetAncestor(h, 2) == Native.GetForegroundWindow()) return true;
            previous = pt;
            duplicateUntil = now + ActiveMs;
            return false;
        }

        static IntPtr WindowProc(IntPtr h, uint message, IntPtr w, IntPtr l, UIntPtr id, UIntPtr data)
        {
            var owner = current;
            if (message == 0x0082) // WM_NCDESTROY
            {
                Native.RemoveWindowSubclass(h, callback, id);
                if (owner != null)
                {
                    owner.panes.Remove(h);
                    if (owner.pending == h) owner.pending = IntPtr.Zero;
                    if (owner.ownerPane == h) owner.ownerPane = IntPtr.Zero;
                }
            }
            if (owner == null || owner.closed || owner.bank == null || owner.busy)
                return Native.DefSubclassProc(h, message, w, l);
            try
            {
                if (message == checkMessage && checkMessage != 0 && owner.pending == h)
                {
                    owner.pending = IntPtr.Zero;
                    Native.Point pt;
                    if (Native.GetCursorPos(out pt) && Native.WindowFromPoint(pt) == h) owner.Replace(h);
                    return IntPtr.Zero;
                }
                if (message == SetCursorMessage && owner.Duplicate(h, w, l)) return (IntPtr)1;
            }
            catch { } // No managed exception may cross the window procedure.

            IntPtr result = Native.DefSubclassProc(h, message, w, l);
            if (owner.closed || owner.bank == null || owner.busy) return result;
            bool mouse = message >= MouseMove && message <= 0x020E;
            bool client = message == SetCursorMessage && w == h && (l.ToInt64() & 0xffff) == 1;
            bool change = (message >= 0x0100 && message <= 0x0109) || message == 0x0215;
            if (!mouse && !client && !change) return result;
            try
            {
                if (change || (mouse && message != MouseMove)) owner.duplicateUntil = 0;
                if (mouse || client) owner.Replace(h);
                // Some Office tools set their cursor again on return to the
                // message loop. Coalesce one follow-up per thread, with no
                // recursion and no synthesized mouse input.
                if (owner.pending == IntPtr.Zero && checkMessage != 0 && owner.panes.Contains(h) &&
                    Native.PostMessageW(h, checkMessage, IntPtr.Zero, IntPtr.Zero)) owner.pending = h;
            }
            catch { }
            return result;
        }

        void Replace(IntPtr h)
        {
            if (busy || bank == null || !panes.Contains(h)) return;
            IntPtr seen = Native.GetCursor();
            if (seen == IntPtr.Zero || seen == unknown) return;
            if (Native.GetAncestor(h, 2) != Native.GetForegroundWindow()) return;
            busy = true;
            try
            {
                if (seen == replacement)
                {
                    // A late animation may replace only its own visible poster.
                    if (h != ownerPane || activeRole == null) return;
                    IntPtr ready = bank.Ready(activeRole);
                    if (ready != seen && ready != IntPtr.Zero && Native.GetCursor() == seen)
                    {
                        Native.SetCursor(ready);
                        replacement = ready;
                    }
                    bank.Request(activeRole);
                    return;
                }

                string role = seen == original ? activeRole : bank.Resolve(seen);
                if (role == null) { unknown = seen; duplicateUntil = 0; return; }
                IntPtr target = bank.Ready(role);
                if (target == IntPtr.Zero || Native.GetCursor() != seen) return;
                Native.SetCursor(target);
                original = seen;
                ownerPane = h;
                activeRole = role;
                replacement = target;
                bank.Request(role);
                if (timer.Interval != ActiveMs) timer.Interval = ActiveMs;
            }
            finally { busy = false; }
        }

        void Switch(CursorBank next)
        {
            CursorBank previousBank = bank;
            bank = next;
            duplicateUntil = 0;
            pending = unknown = IntPtr.Zero;
            if (original != IntPtr.Zero && Native.GetCursor() == replacement)
            {
                IntPtr ready = next == null ? IntPtr.Zero : next.Ready(activeRole);
                if (ready != IntPtr.Zero)
                {
                    Native.SetCursor(ready);
                    replacement = ready;
                    next.Request(activeRole);
                }
                else
                {
                    Native.Icon info;
                    IntPtr restore = Native.Describe(original, out info) > 0 ? original :
                        Native.LoadCursorW(IntPtr.Zero, (IntPtr)32512);
                    if (restore != IntPtr.Zero) Native.SetCursor(restore);
                    replacement = IntPtr.Zero;
                }
            }
            else replacement = IntPtr.Zero;
            if (replacement == IntPtr.Zero)
            {
                original = ownerPane = IntPtr.Zero;
                activeRole = null;
            }
            if (previousBank != null) previousBank.Dispose();
        }

        public void Dispose()
        {
            closed = true;
            timer.Stop();
            timer.Tick -= Poll;
            timer.Dispose();
            foreach (IntPtr h in panes) Native.RemoveWindowSubclass(h, callback, Native.Cookie);
            panes.Clear();
            if (current == this) current = null;
            Switch(null);
        }
    }
}
