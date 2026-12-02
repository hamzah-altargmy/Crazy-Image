using System.Text.Json;
namespace CrazyImage;

sealed record SourceEntry(string Name, bool IsFolder, string Kind);
sealed record SourcePage(string Path, string? Parent, string[] Drives, SourceEntry[] Entries);
sealed class SourceBrowser
{
    private readonly Dictionary<string, string> formats = JsonSerializer.Deserialize<Dictionary<string, string>>(
        File.ReadAllText(Path.Combine(AppContext.BaseDirectory, "engine", "formats.json")))!;
    public SourcePage? Current { get; private set; }
    private int revision;

    public async Task<SourcePage?> Read(string location)
    {
        int id = ++revision;
        Current = null;
        var page = await Task.Run(() =>
        {
            var directory = new DirectoryInfo(Path.GetFullPath(location));
            var entries = new List<SourceEntry>();
            foreach (var item in directory.EnumerateFileSystemInfos())
            {
                if ((item.Attributes & (FileAttributes.ReparsePoint | FileAttributes.System)) != 0) continue;
                if (item is DirectoryInfo)
                {
                    if (!item.Name.Equals("Crazy Image Output", StringComparison.OrdinalIgnoreCase))
                        entries.Add(new(item.Name, true, ""));
                }
                else if (!item.Name.StartsWith("~$") && formats.TryGetValue(item.Extension.ToLowerInvariant(), out var kind))
                    entries.Add(new(item.Name, false, kind));
            }
            return new SourcePage(directory.FullName, directory.Parent?.FullName,
                Environment.GetLogicalDrives(), entries.OrderByDescending(x => x.IsFolder)
                .ThenBy(x => x.Name, StringComparer.CurrentCultureIgnoreCase).ToArray());
        });
        if (id != revision) return null;
        Current = page;
        return page;
    }

    public string[]? Select(string[] requested)
    {
        if (Current == null) throw new InvalidOperationException();
        if (requested.Length == 0) return null;
        var allowed = Current.Entries.Where(e => !e.IsFolder).Select(e => e.Name).ToHashSet(StringComparer.OrdinalIgnoreCase);
        if (requested.Any(name => !allowed.Contains(name))) throw new InvalidOperationException();
        return requested.Distinct(StringComparer.OrdinalIgnoreCase).ToArray();
    }
}
