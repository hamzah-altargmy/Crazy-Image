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
        ApplicationConfiguration.Initialize();
        Application.Run(new MainWindow(args.FirstOrDefault()));
    }
}

sealed class MainWindow : Form
{
    private readonly WebView2 view = new() { Dock = DockStyle.Fill };
    private const string Home = "https://crazy-image.invalid/index.html";
    private string? folder, output;
    private readonly PreviewImages previews = new();
    private bool running;
    private readonly SourceBrowser browser = new();
    private string[]? selectedFiles;

    public MainWindow(string? initialFolder)
    {
        if (initialFolder != null && Directory.Exists(initialFolder)) folder = Path.GetFullPath(initialFolder);
        Text = "Crazy Image | مجنون الصور";
        Size = new Size(1170, 800);
        MinimumSize = new Size(600, 530);
        StartPosition = FormStartPosition.CenterScreen;
        Controls.Add(view);
        Shown += async (_, _) => await Init();
        FormClosing += (_, e) => { if (running) e.Cancel = true; };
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
            core.Settings.AreHostObjectsAllowed = false;
            core.Settings.AreDevToolsEnabled = false;
            core.Settings.AreDefaultContextMenusEnabled = false;
            core.NavigationStarting += (_, e) => e.Cancel = e.Uri != Home;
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
            core.NavigationCompleted += (_, e) =>
            {
                if (e.IsSuccess && folder != null) Send(new { type = "folder", path = folder });
            };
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
            case "browse" when !running:
                string? path = data.GetProperty("location").GetString();
                if (string.IsNullOrWhiteSpace(path)) path = folder ?? Environment.GetFolderPath(Environment.SpecialFolder.MyDocuments);
                try
                {
                    var page = await browser.Read(path);
                    if (page != null) Send(new { type = "listing", page });
                }
                catch (Exception error) when (error is IOException or UnauthorizedAccessException or ArgumentException or NotSupportedException)
                { Send(new { type = "browseError" }); }
                break;
            case "choose" when !running && browser.Current != null:
                var names = data.GetProperty("files").Deserialize<string[]>()!;
                selectedFiles = browser.Select(names);
                folder = browser.Current.Path;
                var fileSet = names.ToHashSet(StringComparer.OrdinalIgnoreCase);
                var selectedKinds = browser.Current.Entries.Where(e => fileSet.Contains(e.Name)).Select(e => e.Kind).Distinct();
                Send(new { type = "folder", path = folder, count = names.Length, kinds = selectedKinds });
                break;
            case "open" when output != null && Directory.Exists(output):
                Process.Start(new ProcessStartInfo(output) { UseShellExecute = true });
                break;
            case "run" when !running && folder != null:
                await RunBatch(data);
                break;
        }
    }

    private async Task RunBatch(JsonElement data)
    {
        running = true;
        output = null;
        try
        {
            var info = new ProcessStartInfo("node.exe")
            {
                CreateNoWindow = true,
                UseShellExecute = false,
                RedirectStandardOutput = true,
                RedirectStandardInput = true,
                StandardInputEncoding = new UTF8Encoding(false),
                StandardOutputEncoding = Encoding.UTF8,
                WorkingDirectory = AppContext.BaseDirectory
            };
            info.ArgumentList.Add(Path.Combine(AppContext.BaseDirectory, "engine", "batch.cjs"));
            var options = JsonSerializer.Serialize(new
            {
                root = folder,
                files = selectedFiles,
                types = data.GetProperty("types"),
                format = data.GetProperty("format"),
                excel = data.GetProperty("excel"),
                html = data.GetProperty("html")
            });
            using var worker = Process.Start(info) ?? throw new InvalidOperationException();
            await worker.StandardInput.WriteAsync(options);
            worker.StandardInput.Close();
            while (await worker.StandardOutput.ReadLineAsync() is string line)
            {
                using var doc = JsonDocument.Parse(line);
                var item = doc.RootElement;
                if (item.GetProperty("type").GetString() == "output")
                {
                    output = item.GetProperty("path").GetString()!;
                    Send(new { type = "output", path = output, origin = previews.Begin(output) });
                    continue;
                }
                if (item.GetProperty("type").GetString() == "ok")
                    previews.Register(item);
                view.CoreWebView2.PostWebMessageAsJson(line);
            }
            await worker.WaitForExitAsync();
            Send(new { type = "done", code = worker.ExitCode });
        }
        catch { Send(new { type = "fatal" }); Send(new { type = "done", code = 1 }); }
        finally { running = false; }
    }
}
