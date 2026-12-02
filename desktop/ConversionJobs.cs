using System.Diagnostics;
using System.Text;
using System.Text.Json;
namespace CrazyImage;

sealed class ConversionJob
{
    public string Id { get; } = Guid.NewGuid().ToString("N");
    public required string Name { get; init; }
    public required string[] Sources { get; init; }
    public required string Format { get; init; }
    public string Status { get; set; } = "queued";
    public int Total { get; set; }
    public int Processed { get; set; }
    public int Errors { get; set; }
    public int Images { get; set; }
    public string Current { get; set; } = "";
    public List<string> Failed { get; } = [];
    public string? Output { get; set; }
    public string? Cover { get; set; }
}
sealed class ConversionJobs
{
    private readonly SemaphoreSlim slots = new(2);
    private readonly Dictionary<string, ConversionJob> jobs = new();
    public bool Busy => jobs.Values.Any(j => j.Status is "working" or "queued");
    public ConversionJob? Find(string id) => jobs.GetValueOrDefault(id);
    public async Task Start(SourceEntry[] entries, JsonElement request, bool document, Action<ConversionJob> update, Action<ConversionJob> saved)
    {
        var format = request.GetProperty("format").GetString()!;
        if (document && format is not ("docx" or "pdf" or "html")) throw new ArgumentException();
        var title = request.GetProperty("title").GetString()?.Trim();
        var roots = entries.Select(e => e.Root).Distinct(StringComparer.OrdinalIgnoreCase).ToArray();
        var job = new ConversionJob
        {
            Name = string.IsNullOrEmpty(title) ? (entries.Length == 1 ? entries[0].Name : new DirectoryInfo(roots[0]).Name) + " · " + format.ToUpperInvariant() : title,
            Sources = roots,
            Format = format,
            Total = entries.Length
        };
        jobs.Add(job.Id, job); update(job);
        await slots.WaitAsync();
        try
        {
            job.Status = "working"; update(job);
            if (document)
            {
                var progress = new Progress<int>(n => { if (job.Status == "working") { job.Processed = n; job.Current = entries[n - 1].Name; update(job); } });
                job.Output = await ImageDocuments.Export(entries.Select(e => e.File).ToArray(), format, ((IProgress<int>)progress).Report);
                job.Cover = entries[0].File; job.Images = entries.Length; job.Processed = entries.Length;
            }
            else await Forward(entries, request, job, update);
            job.Status = job.Errors > 0 ? (job.Images > 0 ? "partial" : "failed") : job.Total == 0 ? "empty" : "done";
        }
        catch (Exception ex)
        {
            job.Errors++; job.Status = job.Images > 0 ? "partial" : "failed"; job.Failed.Add(job.Current.Length > 0 ? job.Current : job.Name);
            Debug.WriteLine(ex.GetType().Name);
        }
        finally { slots.Release(); }
        if (job.Output != null && job.Images > 0) saved(job);
        job.Current = ""; update(job);
    }
    private static async Task Forward(SourceEntry[] entries, JsonElement data, ConversionJob job, Action<ConversionJob> update)
    {
        string root = entries[0].Root;
        var start = new ProcessStartInfo("node.exe") { CreateNoWindow = true, UseShellExecute = false, RedirectStandardInput = true, RedirectStandardOutput = true, StandardInputEncoding = new UTF8Encoding(false), StandardOutputEncoding = Encoding.UTF8, WorkingDirectory = AppContext.BaseDirectory };
        start.ArgumentList.Add(Path.Combine(AppContext.BaseDirectory, "engine", "batch.cjs"));
        using var worker = Process.Start(start)!;
        await worker.StandardInput.WriteAsync(JsonSerializer.Serialize(new { root, sources = SourceBrowser.WorkerFiles(entries, root), types = data.GetProperty("types"), format = job.Format, excel = data.GetProperty("excel"), html = data.GetProperty("html") }));
        worker.StandardInput.Close();
        while (await worker.StandardOutput.ReadLineAsync() is string line)
        {
            using var doc = JsonDocument.Parse(line); var e = doc.RootElement;
            switch (e.GetProperty("type").GetString())
            {
                case "scan": job.Total = e.GetProperty("total").GetInt32(); break;
                case "file": job.Current = e.GetProperty("name").GetString()!; break;
                case "failed": job.Processed++; job.Errors++; job.Failed.Add(e.GetProperty("name").GetString()!); break;
                case "output": job.Output = e.GetProperty("path").GetString(); break;
                case "ok":
                    job.Processed++; job.Images += e.GetProperty("images").GetInt32();
                    job.Cover ??= Path.Combine(job.Output!, e.GetProperty("name").GetString() + ".images", e.GetProperty("pages")[0].GetString()!); break;
            }
            update(job);
        }
        await worker.WaitForExitAsync();
        if (worker.ExitCode != 0 && worker.ExitCode != 2) throw new IOException();
    }
}
