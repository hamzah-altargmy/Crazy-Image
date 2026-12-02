using System.Drawing.Imaging;
namespace CrazyImage;

static class SheetFrame
{
    // The worker supplies temporary PNGs so JPEG is compressed only once, after framing.
    public static int Save(string directory, string format)
    {
        if (format is not ("png" or "jpg")) return 1;
        try
        {
            foreach (var input in Directory.GetFiles(directory, "page-*.png"))
            {
                var dest = Path.ChangeExtension(input, format);
                var staged = dest + ".framed";
                using (var original = Image.FromFile(input))
                {
                    int pad = Math.Clamp((int)Math.Round(Math.Min(original.Width, original.Height) * .025), 10, 32);
                    using var frame = new Bitmap(original.Width + 2 * pad, original.Height + 2 * pad, PixelFormat.Format24bppRgb);
                    frame.SetResolution(200, 200);
                    using (var graphics = Graphics.FromImage(frame))
                    {
                        graphics.Clear(Color.White);
                        graphics.DrawImageUnscaled(original, pad, pad);
                    }
                    frame.Save(staged, format == "jpg" ? ImageFormat.Jpeg : ImageFormat.Png);
                }
                File.Move(staged, dest, true);
                if (dest != input) File.Delete(input);
            }
            return 0;
        }
        catch (Exception) { return 1; }
    }
}
