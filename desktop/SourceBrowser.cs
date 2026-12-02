using System.Text.Json;
namespace CrazyImage;

sealed record SourceEntry(string Id, string File, string Kind, string Root)
{
    public string Name => Path.GetFileName(File);
}
sealed class SourceBrowser
{
    private readonly Dictionary<string, string> formats = JsonSerializer.Deserialize<Dictionary<string, string>>(
        System.IO.File.ReadAllText(Path.Combine(AppContext.BaseDirectory, "engine", "formats.json")))!;
    private readonly Dictionary<string, SourceEntry> known = new(StringComparer.OrdinalIgnoreCase);
    private readonly Dictionary<string, SourceEntry> byId = new();
    public SourceEntry? Find(string id) => byId.GetValueOrDefault(id);

    public SourceEntry[] Resolve(JsonElement ids, bool images)
    {
        var entries = ids.EnumerateArray().Select(i => Find(i.GetString()!) ?? throw new ArgumentException()).Distinct().ToArray();
        if (entries.Length == 0 || entries.Any(e => (e.Kind == "image") != images)) throw new ArgumentException();
        return entries;
    }
    public async Task<SourceEntry[]> Pick(Form owner, bool folders, bool images, string? initial)
    {
        string[] paths;
        if (folders)
        {
            using var picker = new FolderBrowserDialog { Multiselect = true, InitialDirectory = initial ?? "", ShowNewFolderButton = false };
            if (picker.ShowDialog(owner) != DialogResult.OK) return [];
            paths = picker.SelectedPaths;
        }
        else
        {
            string mask = images ? string.Join(';', ImageDocuments.Extensions.Select(x => "*" + x)) : string.Join(';', formats.Keys.Select(x => "*" + x));
            using var picker = new OpenFileDialog { Multiselect = true, Filter = mask + "|" + mask, InitialDirectory = initial ?? "", CheckFileExists = true, RestoreDirectory = true };
            if (picker.ShowDialog(owner) != DialogResult.OK) return [];
            paths = picker.FileNames;
        }
        return await Import(paths, folders, images);
    }
    public async Task<SourceEntry[]> Import(string[] paths, bool folders, bool images)
    {
        var found = await Task.Run(() =>
        {
            var list = new List<(string File, string Kind, string Root)>();
            foreach (string chosen in paths)
            {
                var root = folders ? chosen : Path.GetDirectoryName(chosen)!;
                IEnumerable<string> files = folders ? Walk(root) : new[] { chosen };
                foreach (var file in files)
                {
                    if (Path.GetFileName(file).StartsWith("~$")) continue;
                    var ext = Path.GetExtension(file).ToLowerInvariant();
                    var kind = images ? (ImageDocuments.Extensions.Contains(ext) ? "image" : null) : formats.GetValueOrDefault(ext);
                    if (kind != null) list.Add((file, kind, root));
                }
            }
            return list;
        });
        var result = new List<SourceEntry>();
        foreach (var item in found)
        {
            if (!known.TryGetValue(item.File, out var entry))
            {
                entry = new(Guid.NewGuid().ToString("N"), item.File, item.Kind, item.Root);
                known[item.File] = entry; byId[entry.Id] = entry;
            }

            byId[entry.Id] = entry;
            result.Add(entry);
        }
        return result.DistinctBy(x => x.Id).ToArray();
    }
    private static IEnumerable<string> Walk(string dir)
    {
        foreach (var entry in new DirectoryInfo(dir).EnumerateFileSystemInfos().OrderBy(e => e.Name, StringComparer.OrdinalIgnoreCase))
        {
            if ((entry.Attributes & (FileAttributes.ReparsePoint | FileAttributes.System)) != 0) continue;
            if (entry is DirectoryInfo)
            {
                if (entry.Name.Equals("Crazy Image Output", StringComparison.OrdinalIgnoreCase)) continue;
                foreach (string child in Walk(entry.FullName)) yield return child;
            }
            else yield return entry.FullName;
        }
    }

    public static object[] WorkerFiles(SourceEntry[] entries, string root)
    {
        var used = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        return entries.Select(e =>
        {
            string name = Path.GetRelativePath(root, e.File);
            if (Path.IsPathRooted(name) || name.StartsWith(".." + Path.DirectorySeparatorChar))
                name = Path.Combine(new DirectoryInfo(e.Root).Name.Replace(':', '_'), Path.GetRelativePath(e.Root, e.File));
            if (!used.Add(name)) { name = Path.Combine(e.Id, name); used.Add(name); }
            return (object)new { file = e.File, name };
        }).ToArray();
    }
}
