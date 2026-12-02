using System.Text.Json;
using Microsoft.Web.WebView2.Core;

namespace CrazyImage;

sealed class PreviewImages(string scope = "results")
{
    private readonly string Base = "https://preview.crazy-image.invalid/" + scope + "/";
    private readonly Dictionary<string, string> allowlist = new(StringComparer.Ordinal);
    private string batchUrl = "";
    private string root = "";

    public string Begin(string directory)
    {
        root = Path.GetFullPath(directory);
        allowlist.Clear();
        batchUrl = Base + Guid.NewGuid().ToString("N");
        return batchUrl;
    }

    public void Register(JsonElement result)
    {
        var name = result.GetProperty("name").GetString()!;
        foreach (var entry in result.GetProperty("pages").EnumerateArray())
        {
            string file = entry.GetString()!;
            if (!System.Text.RegularExpressions.Regex.IsMatch(file, @"^page-\d+\.(png|jpg)$")) continue;
            var relative = Path.Combine(name + ".images", file);
            var absolute = Path.GetFullPath(Path.Combine(root, relative));
            if (!absolute.StartsWith(Path.TrimEndingDirectorySeparator(root) + Path.DirectorySeparatorChar, StringComparison.OrdinalIgnoreCase)) continue;
            var encoded = string.Join("/", relative.Split(Path.DirectorySeparatorChar).Select(Uri.EscapeDataString));
            allowlist[Uri.UnescapeDataString(new Uri(batchUrl + "/" + encoded).AbsoluteUri)] = absolute;
        }
    }

    public string[] SetFiles(string[] files)
    {
        allowlist.Clear();
        var prefix = Base + Guid.NewGuid().ToString("N") + "/";
        return files.Select((file, index) =>
        {
            var url = prefix + index;
            allowlist[url] = file;
            return url;
        }).ToArray();
    }

    public void Attach(CoreWebView2 core)
    {
        core.AddWebResourceRequestedFilter(Base + "*", CoreWebView2WebResourceContext.Image);
        core.WebResourceRequested += (_, e) =>
        {
            if (!e.Request.Uri.StartsWith(Base, StringComparison.Ordinal)) return;
            if (allowlist.TryGetValue(Uri.UnescapeDataString(new Uri(e.Request.Uri).AbsoluteUri), out var file))
            {
                try
                {
                    var stream = File.OpenRead(file);
                    var mime = Path.GetExtension(file).ToLowerInvariant() switch { ".png" => "image/png", ".bmp" => "image/bmp", _ => "image/jpeg" };
                    e.Response = core.Environment.CreateWebResourceResponse(stream, 200, "OK",
                        "Content-Type: " + mime + "\r\nCache-Control: no-store\r\nX-Content-Type-Options: nosniff");
                    return;
                }
                catch (IOException) { }
                catch (UnauthorizedAccessException) { }
            }
            e.Response = core.Environment.CreateWebResourceResponse(null, 404, "Not Found", "");
        };
    }
}
