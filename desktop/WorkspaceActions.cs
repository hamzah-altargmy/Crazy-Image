using System.Diagnostics;
using System.Text.Json;
namespace CrazyImage;

sealed partial class MainWindow
{
    private readonly RecentJobs history = new();
    private bool picking;
    private readonly SourceInspection inspection = new();
    private void PublishRecent() => Send(new { type = "history", jobs = history.List().Select(x => new { x.Id, x.Name, x.Kind, x.Count, x.Time }) });
    private void SaveRecent(string name, string path, string kind, int count, string? cover)
    {
        try { history.Add(name, path, kind, count, cover); PublishRecent(); }
        catch (Exception e) when (e is IOException or UnauthorizedAccessException) { Send(new { type = "historyError" }); }
    }
    private async Task NativePick(JsonElement req)
    {
        if (picking) return;
        picking = true;
        bool images = req.GetProperty("images").GetBoolean();
        try
        {
            var rows = await browser.Pick(this, req.GetProperty("folders").GetBoolean(), images, folder);
            if (rows.Length > 0) folder = rows[0].Root;
            Send(new { type = "picked", folders = req.GetProperty("folders").GetBoolean(), images, rows = rows.Select(e => new { e.Id, e.Name, e.Kind, e.File, e.Root }) });
        }
        catch (Exception e) when (e is IOException or UnauthorizedAccessException) { Send(new { type = "pickError", images }); }
        finally { picking = false; }
    }
    private async Task Thumbnail(JsonElement data)
    {
        var item = browser.Find(data.GetProperty("id").GetString()!);
        if (item == null) return;
        var src = await Thumbnails.Get(item.File, item.Kind, () => !IsDisposed);
        if (!IsDisposed) Send(new { type = "thumb", id = item.Id, src });
    }
    private async Task RecentCover(JsonElement data)
    {
        var item = history.List().FirstOrDefault(x => x.Id == data.GetProperty("id").GetString());
        if (item?.Cover == null || !File.Exists(item.Cover)) return;
        var src = await Thumbnails.Get(item.Cover, "image", () => !IsDisposed);
        if (!IsDisposed) Send(new { type = "cover", id = item.Id, src });
    }
    private void OpenRecent(JsonElement data)
    {
        var job = history.List().FirstOrDefault(x => x.Id == data.GetProperty("id").GetString());
        if (job == null) return;
        ShowResult(job.Kind, job.Output);
    }
    private void ShowResult(string kind, string resultPath)
    {
        if (kind != "images")
        {
            if (!File.Exists(resultPath)) { Send(new { type = "missingRecent" }); return; }
            if (new[] { ".pdf", ".docx", ".html" }.Contains(Path.GetExtension(resultPath).ToLowerInvariant()))
                Process.Start(new ProcessStartInfo(resultPath) { UseShellExecute = true });
            return;
        }
        if (!Directory.Exists(resultPath)) { Send(new { type = "missingRecent" }); return; }
        output = resultPath;
        var opts = new EnumerationOptions { RecurseSubdirectories = true, AttributesToSkip = FileAttributes.ReparsePoint, IgnoreInaccessible = true };
        var items = new List<object>();
        foreach (var dir in Directory.EnumerateDirectories(output, "*.images", opts))
        {
            var pages = Directory.GetFiles(dir, "page-*").Select(Path.GetFileName).Where(n => n != null && System.Text.RegularExpressions.Regex.IsMatch(n, @"^page-\d+\.(png|jpg)$")).OrderBy(n => n!.Length).ThenBy(n => n, StringComparer.Ordinal).ToArray();
            if (pages.Length > 0) items.Add(new { type = "ok", name = Path.GetRelativePath(output, dir)[..^7], images = pages.Length, pages });
        }
        var origin = previews.Begin(output);
        foreach (var item in items) previews.Register(JsonSerializer.SerializeToElement(item));
        Send(new { type = "restored", origin, path = output, items });
    }
}
