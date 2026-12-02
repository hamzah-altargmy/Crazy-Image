using System.Text.Json;
namespace CrazyImage;

sealed record RecentJob(string Id, string Name, string Output, string Kind, int Count, string? Cover, DateTimeOffset Time);
sealed class RecentJobs
{
    private readonly string store = Path.Combine(Environment.GetEnvironmentVariable("CRAZY_IMAGE_PROFILE_DIRECTORY") ?? Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Crazy Image"), "Recent");
    public RecentJob[] List()
    {
        if (!Directory.Exists(store)) return [];
        var items = new List<RecentJob>();
        foreach (var file in new DirectoryInfo(store).GetFiles("*.json").OrderByDescending(f => f.LastWriteTimeUtc).Take(12))
        {
            try { var job = JsonSerializer.Deserialize<RecentJob>(File.ReadAllText(file.FullName)); if (job != null) items.Add(job); }
            catch (Exception ex) when (ex is IOException or JsonException or UnauthorizedAccessException) { }
        }
        return items.ToArray();
    }
    public void Add(string name, string output, string kind, int count, string? cover)
    {
        Directory.CreateDirectory(store);
        var id = Guid.NewGuid().ToString("N");
        var entry = new RecentJob(id, name, output, kind, count, cover, DateTimeOffset.Now);
        var target = Path.Combine(store, id + ".json");
        File.WriteAllText(target + ".tmp", JsonSerializer.Serialize(entry)); File.Move(target + ".tmp", target);
        foreach (var older in new DirectoryInfo(store).GetFiles("*.json").OrderByDescending(f => f.LastWriteTimeUtc).Skip(12))
            try { older.Delete(); } catch (IOException) { }
    }
}
