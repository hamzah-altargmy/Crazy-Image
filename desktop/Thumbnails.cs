using System.Diagnostics;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;

namespace CrazyImage;

static class Thumbnails
{
    private static readonly SemaphoreSlim slots = new(2);
    private static readonly Dictionary<string, string> cache = new();
    public static async Task<string?> Get(string path, string kind, Func<bool> active)
    {
        await slots.WaitAsync();
        try
        {
            if (!active()) return null;
            var info = new FileInfo(path);
            var key = $"{path}|{info.Length}|{info.LastWriteTimeUtc.Ticks}";
            if (cache.TryGetValue(key, out var hit)) return hit;
            string data;
            if (kind == "image") data = await Task.Run(() => ImageThumb(path));
            else
            {
                var start = new ProcessStartInfo("node.exe") { UseShellExecute = false, CreateNoWindow = true, RedirectStandardOutput = true };
                start.ArgumentList.Add(Path.Combine(AppContext.BaseDirectory, "engine", "thumb.cjs"));
                start.ArgumentList.Add(path); start.ArgumentList.Add(kind);
                using var process = Process.Start(start)!;
                var text = process.StandardOutput.ReadToEndAsync();
                using var timeout = new CancellationTokenSource(TimeSpan.FromSeconds(80));
                try { await process.WaitForExitAsync(timeout.Token); }
                catch (OperationCanceledException) { if (!process.HasExited) process.Kill(true); return null; }
                if (process.ExitCode != 0) return null;
                data = await text;
            }
            if (data.Length == 0 || data.Length > 1200000) return null;
            if (cache.Count >= 96) cache.Remove(cache.Keys.First());
            return cache[key] = "data:image/jpeg;base64," + data;
        }
        catch (Exception ex) when (ex is IOException or ArgumentException or UnauthorizedAccessException or System.ComponentModel.Win32Exception or OutOfMemoryException) { return null; }
        finally { slots.Release(); }
    }
    internal static void Orient(Image im)
    {
        if (!im.PropertyIdList.Contains(274)) return;
        var bytes = im.GetPropertyItem(274)?.Value;
        if (bytes == null || bytes.Length < 2) return;
        var turns = new[] { RotateFlipType.RotateNoneFlipNone, RotateFlipType.RotateNoneFlipNone, RotateFlipType.RotateNoneFlipX, RotateFlipType.Rotate180FlipNone, RotateFlipType.Rotate180FlipX, RotateFlipType.Rotate90FlipX, RotateFlipType.Rotate90FlipNone, RotateFlipType.Rotate270FlipX, RotateFlipType.Rotate270FlipNone };
        var n = BitConverter.ToUInt16(bytes); if (n < turns.Length) im.RotateFlip(turns[n]);
    }
    private static string ImageThumb(string file)
    {
        using var im = Image.FromFile(file); Orient(im);
        var scale = Math.Min(1.0, 240.0 / Math.Max(im.Width, im.Height));
        using var bmp = new Bitmap(Math.Max(1, (int)(im.Width * scale)), Math.Max(1, (int)(im.Height * scale)));
        using (var g = Graphics.FromImage(bmp)) { g.Clear(Color.White); g.InterpolationMode = InterpolationMode.HighQualityBicubic; g.DrawImage(im, 0, 0, bmp.Width, bmp.Height); }
        using var stream = new MemoryStream(); bmp.Save(stream, ImageFormat.Jpeg);
        return Convert.ToBase64String(stream.ToArray());
    }
}
