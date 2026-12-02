using System.Diagnostics;
using System.Text;
using System.Text.Json;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace CrazyImage;

static class Program
{
    [STAThread]
    static void Main(string[] args)
    {
        if (args is ["--frame-sheets", var directory, var format]) { Environment.ExitCode = SheetFrame.Save(directory, format); return; }
        ApplicationConfiguration.Initialize();
        Application.Run(new MainWindow(args));
    }
}

sealed partial class MainWindow : Form
{
    private readonly WebView2 view = new() { Dock = DockStyle.Fill };
    private const string Home = "https://crazy-image.invalid/index.html";
    private string? folder, output;
    private readonly PreviewImages previews = new();
    private string[] launchPaths;
    private readonly ConversionJobs jobs = new();
    private readonly SourceBrowser browser = new();


    public MainWindow(string[] initial)
    {
        launchPaths = initial.Where(p => File.Exists(p) || Directory.Exists(p)).Select(Path.GetFullPath).ToArray();
        Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        Text = "Crazy Image | مجنون الصور";
        Size = new Size(1170, 800);
        MinimumSize = new Size(600, 530);
        StartPosition = FormStartPosition.CenterScreen;
        Controls.Add(view);
        FormClosed += (_, _) => inspection.Close();
        Shown += async (_, _) => await Init();
        FormClosing += (_, e) => { if (jobs.Busy) { e.Cancel = true; Send(new { type = "busyJobs" }); } };
    }

    private async Task Init()
    {
        try
        {
            var profile = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Crazy Image", "WebView");
            var env = await CoreWebView2Environment.CreateAsync(null, profile);
            await view.EnsureCoreWebView2Async(env);
            var core = view.CoreWebView2;
            core.SetVirtualHostNameToFolderMapping("crazy-image.invalid", Path.Combine(AppContext.BaseDirectory, "ui"), CoreWebView2HostResourceAccessKind.Deny);
            previews.Attach(core);
            inspection.Attach(core);
            core.Settings.AreHostObjectsAllowed = false;
            core.Settings.AreDevToolsEnabled = false;
            core.Settings.AreDefaultContextMenusEnabled = false;
            core.NavigationStarting += (_, e) =>
            {
                e.Cancel = e.Uri != Home;
                const string profileUrl = "https://github.com/hamzah-altargmy";
                if (e.Uri == profileUrl && e.IsUserInitiated && core.Source == Home)
                {
                    try { Process.Start(new ProcessStartInfo(profileUrl) { UseShellExecute = true }); }
                    catch (System.ComponentModel.Win32Exception) { MessageBox.Show(this, profileUrl, Text, MessageBoxButtons.OK, MessageBoxIcon.Information); }
                }
            };
            core.NewWindowRequested += (_, e) => e.Handled = true;
            core.PermissionRequested += (_, e) => e.State = CoreWebView2PermissionState.Deny;
            core.WebMessageReceived += (_, e) =>
            {
                if (e.Source != Home) return;
                var message = e.WebMessageAsJson;
                BeginInvoke(async () =>
                {
                    try { await Dispatch(message); }
                    catch { Send(new { type = "fatal" }); }
                });
            };
            core.NavigationCompleted += async (_, e) =>
            {
                if (!e.IsSuccess) return;
                Send(new { type = "fileIcons", icons = new { word = FileTypeIcons.Read(".docx", "Word.Document.12"), excel = FileTypeIcons.Read(".xlsx", "Excel.Sheet.12"), pdf = FileTypeIcons.Read(".pdf") } });
                PublishRecent();
                foreach (var group in launchPaths.GroupBy(p => (folders: Directory.Exists(p), images: ImageDocuments.Extensions.Contains(Path.GetExtension(p)))))
                {
                    try
                    {
                        var rows = await browser.Import(group.ToArray(), group.Key.folders, group.Key.images);
                        if (rows.Length > 0) folder = rows[0].Root;
                        if (rows.Length > 0) Send(new { type = "picked", folders = group.Key.folders, images = group.Key.images, rows = rows.Select(x => new { x.Id, x.Name, x.Kind, x.File, x.Root }), launch = true });
                    }
                    catch (IOException) { Send(new { type = "pickError", images = group.Key.images }); }
                }
                launchPaths = [];
            };
            var version = typeof(Program).Assembly.GetName().Version!.ToString(3);
            await core.AddScriptToExecuteOnDocumentCreatedAsync(
                $"window.crazyImageVersion = {JsonSerializer.Serialize(version)};");
            core.Navigate(Home);
        }
        catch (Exception error) { MessageBox.Show(error.Message, Text); Close(); }
    }

    private void Send(object value) =>
        view.CoreWebView2.PostWebMessageAsJson(JsonSerializer.Serialize(value));

    private async Task Dispatch(string message)
    {
        using var doc = JsonDocument.Parse(message);
        var data = doc.RootElement;
        switch (data.GetProperty("action").GetString())
        {
            case "pickNative": await NativePick(data); break;
            case "inspect":
                var source = browser.Find(data.GetProperty("id").GetString()!);
                if (source != null) await inspection.Open(source, data, message => { if (!IsDisposed) Send(message); });
                break;
            case "closeInspection": inspection.Close(); break;
            case "thumbnail": await Thumbnail(data); break;

            case "recent": OpenRecent(data); break;
            case "recentCover": await RecentCover(data); break;
            case "open" when output != null && Directory.Exists(output):
                Process.Start(new ProcessStartInfo(output) { UseShellExecute = true });
                break;
            case "jobControl":
                jobs.Command(data.GetProperty("id").GetString()!, data.GetProperty("command").GetString()!, j => Send(new { type = "job", job = j }));
                break;
            case "jobResult":
                var finished = jobs.Find(data.GetProperty("id").GetString()!);
                if (finished?.Output != null && finished.Images > 0 && finished.Status is "done" or "partial" or "canceled")
                    ShowResult(finished.Format is "png" or "jpg" ? "images" : finished.Format, finished.Output);
                break;
            case "run" or "makeDocument" when !picking:
                bool reverse = data.GetProperty("action").GetString() == "makeDocument";
                var selected = browser.Resolve(data.GetProperty("ids"), reverse);
                await jobs.Start(selected, data, reverse, j => Send(new { type = "job", job = j }),
                    j => SaveRecent(j.Name, j.Output!, reverse ? j.Format : "images", j.Images, j.Cover));
                break;
        }
    }

}
