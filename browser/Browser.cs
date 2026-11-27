using System;
using System.Drawing;
using System.IO;
using System.Runtime.InteropServices;
using System.Linq;
using System.Threading.Tasks;
using System.Web.Script.Serialization;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

class Browser : Form, IMessageFilter {
    const string Home = "https://chatgpt.com/";
    static readonly Color Background = Color.FromArgb(25, 26, 28);
    static readonly Color Selected = Color.FromArgb(55, 57, 61);
    readonly Panel viewport = new Panel();
    readonly DarkTabs tabs = new DarkTabs();
    bool fullscreen;
    Rectangle savedBounds;
    FormWindowState savedState;

    sealed class DarkTabs : TabControl {
        public DarkTabs() { SetStyle(ControlStyles.UserPaint | ControlStyles.OptimizedDoubleBuffer, true); }
        protected override void OnPaint(PaintEventArgs e) {
            e.Graphics.Clear(Background);
            for (int n = 0; n < TabCount; n++) {
                var rect = GetTabRect(n);
                if (n == SelectedIndex) using (var brush = new SolidBrush(Browser.Selected)) e.Graphics.FillRectangle(brush,rect);
                TextRenderer.DrawText(e.Graphics, TabPages[n].Text, Font, rect, Color.WhiteSmoke,
                    TextFormatFlags.HorizontalCenter | TextFormatFlags.VerticalCenter | TextFormatFlags.SingleLine | TextFormatFlags.EndEllipsis | TextFormatFlags.NoPrefix);
            }
        }
    }
    [DllImport("dwmapi.dll")]
    static extern int DwmSetWindowAttribute(IntPtr hwnd, int attr, ref int value, int size);
    protected override void OnHandleCreated(EventArgs e) {
        base.OnHandleCreated(e);
        int enabled = 1;
        if (DwmSetWindowAttribute(Handle, 20, ref enabled, 4) != 0)
            DwmSetWindowAttribute(Handle, 19, ref enabled, 4);
    }
    void LayoutTabs() {
        tabs.Bounds = viewport.ClientRectangle;
        if (fullscreen) {
            var content = tabs.DisplayRectangle;
            tabs.SetBounds(-content.X, -content.Y, viewport.Width + tabs.Width - content.Width,
                viewport.Height + tabs.Height - content.Height);
        }
    }
    void ToggleFullscreen() {
        if (!fullscreen) {
            var monitor = Screen.FromControl(this).Bounds;
            savedState = WindowState;
            savedBounds = WindowState == FormWindowState.Normal ? Bounds : RestoreBounds;
            fullscreen = true;
            WindowState = FormWindowState.Normal;
            FormBorderStyle = FormBorderStyle.None;
            Bounds = monitor;
        } else {
            fullscreen = false;
            FormBorderStyle = FormBorderStyle.Sizable;
            Bounds = savedBounds;
            WindowState = savedState;
        }
        bar.Visible = !fullscreen;
        LayoutTabs();
        if (Current != null && Current.View != null) Current.View.Focus();
    }
    void NavigateHistory(bool forward) {
        var view = Current == null ? null : Current.View;
        if (view == null || view.CoreWebView2 == null) return;
        if (forward && view.CanGoForward) view.GoForward();
        if (!forward && view.CanGoBack) view.GoBack();
    }

    // Handle the physical buttons over WinForms controls. Consuming both messages
    // prevents Windows from synthesizing a second back/forward app command.
    public bool PreFilterMessage(ref Message msg) {
        const int xDown = 0x020B, xUp = 0x020C, xDoubleClick = 0x020D;
        if (msg.Msg != xDown && msg.Msg != xUp && msg.Msg != xDoubleClick) return false;
        if (ActiveForm != this || FromChildHandle(msg.HWnd) == null) return false;
        int button = (int)((msg.WParam.ToInt64() >> 16) & 0xffff);
        if (button != 1 && button != 2) return false;
        if (msg.Msg == xUp) NavigateHistory(button == 2);
        return true;
    }

    protected override void WndProc(ref Message msg) {
        const int appCommand = 0x0319;
        if (msg.Msg == appCommand) {
            int command = (int)((msg.LParam.ToInt64() >> 16) & 0x0fff);
            if (command == 1 || command == 2) {
                NavigateHistory(command == 2);
                msg.Result = (IntPtr)1;
                return;
            }
        }
        base.WndProc(ref msg);
    }
    protected override bool ProcessCmdKey(ref Message msg, Keys keyData) {
        if (keyData == Keys.F11) { ToggleFullscreen(); return true; }
        return base.ProcessCmdKey(ref msg, keyData);
    }
    readonly ToolStrip bar = new ToolStrip { GripStyle = ToolStripGripStyle.Hidden };
    readonly ToolStripTextBox address = new ToolStripTextBox { AutoSize = false };
    CoreWebView2Environment engine;
    string sessionFile;
    bool sessionReady;
    sealed class SavedTab {
        public string Url { get; set; }
        public string Title { get; set; }
        public bool Parked { get; set; }
    }
    sealed class Session {
        public SavedTab[] Tabs { get; set; }
        public int SelectedIndex { get; set; }
    }
    class Page : TabPage {
        public bool Parked;
        public WebView2 View;
        public string Url;
        public string Title = "Loading";
        public Page(string url) { Url = url; Text = Title; BackColor = Background; ForeColor = Color.WhiteSmoke; }
    }
    Page Current { get { return tabs.SelectedTab as Page; } }

    Browser(string[] urls) {
        using (var stream = typeof(Browser).Assembly.GetManifestResourceStream("Mervive.ico"))
        using (var appIcon = new Icon(stream)) Icon = (Icon)appIcon.Clone();
        Text = "Mervive Browser";
        Width = 1120; Height = 780;
        BackColor = Background;
        viewport.Dock = DockStyle.Fill;
        viewport.Controls.Add(tabs);
        viewport.SizeChanged += (s,e) => LayoutTabs();
        Controls.Add(viewport); Controls.Add(bar);
        bar.BackColor = Background; bar.ForeColor = Color.WhiteSmoke;
        bar.Renderer = new DarkToolbar();
        address.BackColor = Selected; address.ForeColor = Color.WhiteSmoke;
        Button("Back", () => NavigateHistory(false));
        Button("Forward", () => NavigateHistory(true));
        Button("Reload", () => { if (Current.View != null) Current.View.Reload(); });
        bar.Items.Add(address);
        address.KeyDown += (s,e) => {
            if (e.KeyCode != Keys.Enter) return;
            e.SuppressKeyPress = true;
            Uri uri;
            string raw = address.Text.Trim();
            if (!raw.Contains("://")) raw = "https://" + raw;
            if (Uri.TryCreate(raw, UriKind.Absolute, out uri) && (uri.Scheme == "http" || uri.Scheme == "https")) {
                Current.Url = uri.AbsoluteUri;
                if (Current.View != null && Current.View.CoreWebView2 != null) Current.View.Source = uri;
                else Open(Current);
            }
        };
        Button("Mervive Learn", () => Add("https://mervive.com/learn/"));
        Button("+ Tab", () => Add(Home));
        Button("Park tab", Park);
        Button("Close tab", CloseTab);
        SizeChanged += (s,e) => address.Width = Math.Max(120, ClientSize.Width - 520);
        address.Width = Width - 520;
        tabs.SelectedIndexChanged += (s,e) => { if (sessionReady && Current != null) { Sync(); Open(Current); } };
        bar.Enabled = false;
        Shown += async (s,e) => {
            try {
                string folder = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "MerviveBrowser", "Profile");
                engine = await CoreWebView2Environment.CreateAsync(null, folder);
                sessionFile = Path.Combine(engine.UserDataFolder, "mervive-tabs.json");
                Session saved = urls.Length == 0 ? ReadSession() : null;
                if (saved == null) {
                    sessionReady = true;
                    foreach (string url in urls.Length == 0 ? new[]{ Home } : urls) Add(url);
                } else {
                    foreach (SavedTab tab in saved.Tabs) {
                        var page = new Page(tab.Url);
                        page.Title = String.IsNullOrEmpty(tab.Title) ? tab.Url : tab.Title;
                        page.Text = ShortTitle(page.Title);
                        tabs.TabPages.Add(page);
                        if (tab.Parked) ShowParked(page);
                    }
                    tabs.SelectedIndex = Math.Max(0, Math.Min(saved.SelectedIndex, tabs.TabCount - 1));
                    sessionReady = true;
                    Sync();
                    if (!Current.Parked) Open(Current);
                }
                bar.Enabled = true;
            } catch (Exception ex) { MessageBox.Show(ex.Message, "Browser startup"); Close(); }
        };
    }
    static string ShortTitle(string title) { return title.Length > 30 ? title.Substring(0,30) + "…" : title; }
    Session ReadSession() {
        if (!File.Exists(sessionFile)) return null;
        try {
            var saved = new JavaScriptSerializer().Deserialize<Session>(File.ReadAllText(sessionFile));
            if (saved == null || saved.Tabs == null || saved.Tabs.Length == 0 ||
                saved.Tabs.Any(t => t == null || String.IsNullOrWhiteSpace(t.Url))) return null;
            return saved;
        } catch (IOException) { return null; }
        catch (UnauthorizedAccessException) { return null; }
        catch (ArgumentException) { return null; }
        catch (InvalidOperationException) { return null; }
    }
    protected override void OnFormClosing(FormClosingEventArgs e) {
        base.OnFormClosing(e);
        if (e.Cancel || !sessionReady || Current == null) return;
        var saved = new Session {
            Tabs = tabs.TabPages.Cast<Page>().Select(p => new SavedTab { Url = p.Url, Title = p.Title, Parked = p.Parked }).ToArray(),
            SelectedIndex = tabs.SelectedIndex
        };
        string temp = sessionFile + "." + Guid.NewGuid().ToString("N") + ".tmp";
        try {
            File.WriteAllText(temp, new JavaScriptSerializer().Serialize(saved));
            try { File.Move(temp, sessionFile); }
            catch (IOException) { if (!File.Exists(sessionFile)) throw; File.Replace(temp, sessionFile, null); }
        } catch (Exception ex) {
            if (!(ex is IOException || ex is UnauthorizedAccessException || ex is InvalidOperationException)) throw;
            MessageBox.Show("Could not save the open tabs. " + ex.Message, "Mervive Browser");
        } finally { try { File.Delete(temp); } catch (IOException) {} catch (UnauthorizedAccessException) {} }
    }
    sealed class DarkToolbar : ToolStripSystemRenderer {
        protected override void OnRenderButtonBackground(ToolStripItemRenderEventArgs e) {
            if (e.Item.Selected || e.Item.Pressed)
                using (var brush = new SolidBrush(Browser.Selected)) e.Graphics.FillRectangle(brush, new Rectangle(Point.Empty, e.Item.Size));
        }
        protected override void OnRenderToolStripBorder(ToolStripRenderEventArgs e) {}
    }
    void Button(string text, Action action) { bar.Items.Add(text, null, (s,e) => { if (Current != null) action(); }); }
    void Sync() { address.Text = Current.Url; Text = Current.Title + " — Mervive Browser"; }
    void Add(string url) {
        var page = new Page(url); tabs.TabPages.Add(page); tabs.SelectedTab = page; Open(page);
    }
    async void Open(Page page) {
        if (page.View != null || engine == null) return;
        page.Parked = false;
        var view = new WebView2 { Dock = DockStyle.Fill, DefaultBackgroundColor = Background };
        view.KeyDown += (s,e) => {
            if (e.KeyData == Keys.F11) { e.Handled = true; e.SuppressKeyPress = true; BeginInvoke((Action)ToggleFullscreen); }
        };
        page.View = view; page.Controls.Add(view);
        try {
            await view.EnsureCoreWebView2Async(engine);
            if (page.View != view || view.IsDisposed) return;
            var core = view.CoreWebView2;
            core.Profile.PreferredColorScheme = CoreWebView2PreferredColorScheme.Dark;
            core.SourceChanged += (s,e) => { page.Url = core.Source; if (Current == page) Sync(); };
            core.DocumentTitleChanged += (s,e) => {
                page.Title = core.DocumentTitle;
                page.Text = ShortTitle(page.Title);
                if (Current == page) Sync();
            };
            await LessonExport.Attach(core);
            if (page.View == view && !view.IsDisposed) core.Navigate(page.Url);
        } catch (Exception ex) {
            if (page.View == view && !view.IsDisposed) {
                page.View = null; view.Dispose(); MessageBox.Show(ex.Message, "Could not open tab");
            }
        }
    }
    void Park() {
        var page = Current;
        if (page.View == null) return;
        if (MessageBox.Show("Unload this page to free memory? Drafts and ongoing replies may be lost. The tab will reload from its URL.", "Park tab", MessageBoxButtons.OKCancel) != DialogResult.OK) return;
        var view = page.View; page.View = null; view.Dispose();
        ShowParked(page);
    }
    void ShowParked(Page page) {
        page.Parked = true;
        page.Text = "[Parked] " + ShortTitle(page.Title);
        var restore = new Button { Text = "Reopen page", AutoSize = true, Location = new Point(20,20) };
        restore.Click += (s,e) => Open(page); page.Controls.Add(restore);
        page.ControlAdded += RemoveRestore;
    }
    void RemoveRestore(object sender, ControlEventArgs e) {
        if (!(e.Control is WebView2)) return;
        var page = (Page)sender;
        page.ControlAdded -= RemoveRestore;
        foreach (var button in page.Controls.OfType<Button>().ToArray()) button.Dispose();
    }
    void CloseTab() {
        var page = Current;
        if (tabs.TabCount == 1) { Close(); return; }
        tabs.TabPages.Remove(page); page.Dispose();
    }
    [STAThread] static void Main(string[] args) {
        Application.EnableVisualStyles(); Application.SetCompatibleTextRenderingDefault(false);
        using (var browser = new Browser(args)) {
            Application.AddMessageFilter(browser);
            try { Application.Run(browser); } finally { Application.RemoveMessageFilter(browser); }
        }
    }
}
