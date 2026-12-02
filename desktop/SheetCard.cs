using System.Drawing.Imaging;
using System.Globalization;
using System.Text;
using ExcelDataReader;

namespace CrazyImage;

static class SheetCard
{
    static SheetCard() => Encoding.RegisterProvider(CodePagesEncodingProvider.Instance);

    public static string? Read(string path)
    {
        try
        {
            using var stream = new FileStream(path, FileMode.Open, FileAccess.Read, FileShare.ReadWrite | FileShare.Delete);
            using var sheet = ExcelReaderFactory.CreateReader(stream, new ExcelReaderConfiguration { SinglePassMode = true });
            do
            {
                if (!string.Equals(sheet.VisibleState, "visible", StringComparison.OrdinalIgnoreCase)) continue;
                var rows = new List<Dictionary<int, string>>();
                var columns = new SortedSet<int>();
                for (int visited = 0; visited < 256 && rows.Count < 7 && sheet.Read(); visited++)
                {
                    if (sheet.RowHeight == 0) continue;
                    var cells = new Dictionary<int, string>();
                    for (int c = 0; c < Math.Min(sheet.FieldCount, 256); c++)
                    {
                        if (sheet.GetValue(c) is not { } value) continue;
                        var text = value is DateTime date ? date.ToShortDateString() : Convert.ToString(value, CultureInfo.CurrentCulture);
                        if (string.IsNullOrWhiteSpace(text)) continue;
                        columns.Add(c);
                        cells[c] = text[..Math.Min(text.Length, 160)];
                    }
                    if (cells.Count > 0) rows.Add(cells);
                }
                if (rows.Count > 0) return Paint(rows, columns.Take(5).ToArray());
            } while (sheet.NextResult());
        }
        catch (Exception ex) when (ex is not OutOfMemoryException) { /* Unsupported workbooks use the office renderer. */ }
        return null;
    }

    private static string Paint(List<Dictionary<int, string>> rows, int[] columns)
    {
        using var bitmap = new Bitmap(480, 210);
        using var g = Graphics.FromImage(bitmap);
        g.Clear(Color.White);
        using var font = new Font("Segoe UI", 10);
        using var heading = new Font(font, FontStyle.Bold);
        using var tint = new SolidBrush(Color.FromArgb(225, 240, 237));
        using var ink = new SolidBrush(Color.FromArgb(31, 54, 61));
        using var line = new Pen(Color.FromArgb(204, 216, 217));
        using var format = new StringFormat { Trimming = StringTrimming.EllipsisCharacter, FormatFlags = StringFormatFlags.NoWrap, LineAlignment = StringAlignment.Center };
        const int inset = 8;
        int width = (bitmap.Width - 2 * inset) / columns.Length;
        for (int r = 0; r < rows.Count; r++)
        {
            int y = inset + r * 27;
            if (r == 0) g.FillRectangle(tint, inset, y, width * columns.Length, 27);
            for (int i = 0; i < columns.Length; i++)
            {
                int x = inset + i * width;
                g.DrawRectangle(line, x, y, width, 27);
                if (rows[r].TryGetValue(columns[i], out var text))
                    g.DrawString(text, r == 0 ? heading : font, ink, new RectangleF(x + 4, y, width - 8, 27), format);
            }
        }
        using var result = new MemoryStream();
        bitmap.Save(result, ImageFormat.Png);
        return "data:image/png;base64," + Convert.ToBase64String(result.ToArray());
    }
}
