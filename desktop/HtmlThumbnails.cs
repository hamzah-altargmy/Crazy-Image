using System.Diagnostics;
using System.Text;
using System.Text.Json;

namespace CrazyImage;

static class HtmlThumbnails
{
    // Requests and idle shutdown run on the WinForms synchronization context.
    private static readonly SemaphoreSlim gate = new(1);
    private static readonly System.Windows.Forms.Timer idle = new() { Interval = 20000 };
    private static Process? worker;

    static HtmlThumbnails()
    {
        idle.Tick += (_, _) => CloseWorker();
        Application.ApplicationExit += (_, _) => CloseWorker();
    }

    private static void CloseWorker()
    {
        idle.Stop();
        if (worker == null) return;
        try { worker.StandardInput.Close(); }
        catch (IOException) { }
        finally { worker.Dispose(); worker = null; }
    }

    public static async Task<string> Render(string path)
    {
        await gate.WaitAsync();
        try
        {
            idle.Stop();
            if (worker == null || worker.HasExited)
            {
                CloseWorker();
                var start = new ProcessStartInfo("node.exe")
                {
                    CreateNoWindow = true, UseShellExecute = false,
                    RedirectStandardInput = true, RedirectStandardOutput = true,
                    StandardInputEncoding = new UTF8Encoding(false)
                };
                start.ArgumentList.Add(Path.Combine(AppContext.BaseDirectory, "engine", "html-thumbnails.cjs"));
                worker = Process.Start(start)!;
            }
            await worker.StandardInput.WriteLineAsync(JsonSerializer.Serialize(path));
            await worker.StandardInput.FlushAsync();
            using var timeout = new CancellationTokenSource(TimeSpan.FromSeconds(45));
            return await worker.StandardOutput.ReadLineAsync(timeout.Token) ?? "";
        }
        catch (Exception ex) when (ex is IOException or OperationCanceledException or InvalidOperationException)
        {
            if (worker is { HasExited: false }) worker.Kill(true);
            CloseWorker();
            return "";
        }
        finally
        {
            if (worker != null) idle.Start();
            gate.Release();
        }
    }
}
