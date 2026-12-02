using System.IO.Compression;
using System.Text;
using System.Xml;
using System.Xml.Linq;
using ExcelDataReader;
using ExcelDataReader.Exceptions;

namespace CrazyImage;

internal static class SourceIntegrity
{
    internal static string? Check(string path, string kind)
    {
        try
        {
            using var file = new FileStream(path, FileMode.Open, FileAccess.Read, FileShare.ReadWrite | FileShare.Delete);
            if (file.Length == 0) return "sourceEmpty";
            if (kind == "html") return null;
            var header = new byte[Math.Min(1024, file.Length)];
            file.ReadExactly(header);
            file.Position = 0;
            if (kind == "image")
            {
                bool matches = Path.GetExtension(path).ToLowerInvariant() switch
                {
                    ".png" => header.AsSpan().StartsWith(new byte[] { 137, 80, 78, 71, 13, 10, 26, 10 }),
                    ".bmp" => header.AsSpan().StartsWith("BM"u8),
                    _ => header.AsSpan().StartsWith(new byte[] { 255, 216, 255 })
                };
                return matches ? null : "sourceFormat";
            }
            if (kind == "pdf")
                return Encoding.ASCII.GetString(header).Contains("%PDF-", StringComparison.Ordinal) ? null : "sourceFormat";
            if (kind is not ("excel" or "word")) return null;
            if (header.AsSpan().StartsWith(new byte[] { 0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1 }))
            {
                if (kind == "excel")
                {
                    Encoding.RegisterProvider(CodePagesEncodingProvider.Instance);
                    using var reader = ExcelReaderFactory.CreateReader(file, new ExcelReaderConfiguration { SinglePassMode = true });
                }
                return null;
            }
            // Legacy XLS also permits raw BIFF, XML spreadsheets and HTML tables.
            if (Path.GetExtension(path).Equals(".xls", StringComparison.OrdinalIgnoreCase)) return null;
            if (!header.AsSpan().StartsWith("PK"u8)) return "sourceFormat";
            using var zip = new ZipArchive(file, ZipArchiveMode.Read);
            var relationships = zip.GetEntry("_rels/.rels");
            if (zip.GetEntry("[Content_Types].xml") == null || relationships == null) return "sourceFormat";
            if (relationships.Length > 1000000) return null;
            using var relStream = relationships.Open();
            using var xml = XmlReader.Create(relStream, new XmlReaderSettings { DtdProcessing = DtdProcessing.Prohibit });
            var rel = XDocument.Load(xml).Root?.Elements().FirstOrDefault(e =>
                ((string?)e.Attribute("Type"))?.EndsWith("/officeDocument", StringComparison.Ordinal) == true);
            var target = (string?)rel?.Attribute("Target");
            if (string.IsNullOrEmpty(target)) return "sourceFormat";
            var main = zip.GetEntry(Uri.UnescapeDataString(target.TrimStart('/')));
            if (main == null || main.Length == 0) return "sourceCorrupt";
            if (main.Name.EndsWith(".xml", StringComparison.OrdinalIgnoreCase) && main.Length <= 4000000)
            {
                using var content = main.Open();
                using var parser = XmlReader.Create(content, new XmlReaderSettings { DtdProcessing = DtdProcessing.Prohibit });
                while (parser.Read()) { }
            }
            return null;
        }
        catch (InvalidPasswordException) { return "sourcePassword"; }
        catch (InvalidDataException) { return "sourceCorrupt"; }
        catch (XmlException) { return "sourceCorrupt"; }
        catch (FileNotFoundException) { return "sourceMissing"; }
        catch (DirectoryNotFoundException) { return "sourceMissing"; }
        catch (UnauthorizedAccessException) { return "accessFailed"; }
        catch (IOException) { return "accessFailed"; }
        catch (Exception ex) when (ex is not OutOfMemoryException) { return null; }
    }
}
