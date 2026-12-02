using System.Diagnostics;
using System.Text.Json;
using Microsoft.Web.WebView2.Core;

namespace CrazyImage;

sealed class SourceInspection
{
    private readonly PreviewImages images = new("sources");
    private CancellationTokenSource? current;
    private string? staged;

    public void Attach(CoreWebView2 core) => images.Attach(core);

    public void Close()
    {
        current?.Cancel();
        current = null;
        images.SetFiles([]);
        if (staged != null) _ = Remove(staged);
        staged = null;
    }

    private static async Task Remove(string directory)
    {
        for (int attempt = 0; attempt < 5; attempt++)
        {
            try { Directory.Delete(directory, true); return; }
            catch (DirectoryNotFoundException) { return; }
            catch (IOException) { await Task.Delay(150); }
            catch (UnauthorizedAccessException) { await Task.Delay(150); }
        }
    }

    public async Task Open(SourceEntry item, JsonElement data, Action<object> send)
    {
        Close();
        var request = data.GetProperty("request").GetInt32();
        using var cancellation = new CancellationTokenSource(TimeSpan.FromMinutes(5));
        current = cancellation;
        string? temp = null;
        try
        {
            string[] files;
            if (item.Kind == "image") files = File.Exists(item.File) ? [item.File] : [];
            else
            {
                temp = Directory.CreateTempSubdirectory("crazy-inspect-").FullName;
                var start = new ProcessStartInfo("node.exe") { UseShellExecute = false, CreateNoWindow = true };
                start.Environment["CRAZY_IMAGE_SHEET_HOST"] = Application.ExecutablePath;
                foreach (var arg in new[] { Path.Combine(AppContext.BaseDirectory, "engine", "inspect.cjs"), item.File, item.Kind, temp,
                    data.GetProperty("html").GetString() == "screen" ? "screen" : "print",
                    data.GetProperty("excel").GetString() == "print" ? "print" : "sheet" }) start.ArgumentList.Add(arg);
                using var worker = Process.Start(start)!;
                try { await worker.WaitForExitAsync(cancellation.Token); }
                catch (OperationCanceledException)
                {
                    if (!worker.HasExited) worker.Kill(true);
                    await worker.WaitForExitAsync();
                    throw;
                }
                if (worker.ExitCode != 0) throw new IOException();
                files = Directory.GetFiles(temp, "page-*.png").OrderBy(p => p.Length).ThenBy(p => p, StringComparer.Ordinal).ToArray();
            }
            if (files.Length == 0) throw new IOException();
            if (current != cancellation) return;
            send(new { type = "inspection", request, urls = images.SetFiles(files) });
            staged = temp;
            temp = null;
        }
        catch (Exception ex) when (ex is IOException or UnauthorizedAccessException or System.ComponentModel.Win32Exception or OperationCanceledException or InvalidOperationException)
        {
            if (current == cancellation) send(new { type = "inspection", request, urls = Array.Empty<string>() });
        }
        finally
        {
            if (current == cancellation) current = null;
            if (temp != null) await Remove(temp);
        }
    }
}
