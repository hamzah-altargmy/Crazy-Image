using System.IO.Compression;
using System.Xml;
using System.Xml.Linq;

namespace CrazyImage;

static class WorkbookPreview
{
    // Office can store a ready-made thumbnail as a package-level relationship.
    private const string ThumbnailRelation = "http://schemas.openxmlformats.org/package/2006/relationships/metadata/thumbnail";

    public static string? Read(string path)
    {
        if (Path.GetExtension(path).Equals(".xls", StringComparison.OrdinalIgnoreCase)) return null;
        try
        {
            using var file = new FileStream(path, FileMode.Open, FileAccess.Read, FileShare.ReadWrite | FileShare.Delete);
            using var package = new ZipArchive(file, ZipArchiveMode.Read);
            var relationships = package.GetEntry("_rels/.rels");
            if (relationships == null || relationships.Length > 65536) return null;
            using var stream = relationships.Open();
            using var reader = XmlReader.Create(stream, new XmlReaderSettings { MaxCharactersInDocument = 65536, DtdProcessing = DtdProcessing.Prohibit });
            var relation = XDocument.Load(reader).Root?.Elements().FirstOrDefault(e =>
                (string?)e.Attribute("Type") == ThumbnailRelation && (string?)e.Attribute("TargetMode") != "External");
            var target = (string?)relation?.Attribute("Target");
            if (string.IsNullOrWhiteSpace(target)) return null;
            var part = package.GetEntry(Uri.UnescapeDataString(target.TrimStart('/')));
            if (part == null || part.Length is < 16 or > 800000) return null;
            using var input = part.Open();
            var data = new byte[(int)part.Length];
            input.ReadExactly(data);
            var jpeg = data[0] == 0xff && data[1] == 0xd8 && data[2] == 0xff;
            var png = data.AsSpan().StartsWith(new byte[] { 137, 80, 78, 71, 13, 10, 26, 10 });
            if (!jpeg && !png) return null;
            using var memory = new MemoryStream(data, writable: false);
            using var image = Image.FromStream(memory, false, true);
            return "data:image/" + (jpeg ? "jpeg" : "png") + ";base64," + Convert.ToBase64String(data);
        }
        catch (Exception ex) when (ex is IOException or InvalidDataException or XmlException or ArgumentException or OutOfMemoryException or System.Runtime.InteropServices.ExternalException) { return null; }
    }
}
