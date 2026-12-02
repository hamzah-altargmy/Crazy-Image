using System.Diagnostics;
using System.Drawing.Imaging;
using System.Globalization;
using System.Xml;

namespace CrazyImage;

sealed class ImageSourceException(string file, string reason) : Exception(reason)
{
    public string File { get; } = file;
    public string Reason { get; } = reason;
}

static class ImageDocuments
{
    internal static readonly HashSet<string> Extensions = new(StringComparer.OrdinalIgnoreCase) { ".png", ".jpg", ".jpeg", ".bmp" };
    public static async Task<string> Export(string[] files, string format, Action<int> progress, Func<Task> checkpoint, CancellationToken cancel)
    {
        if (files.Length == 0 || format is not ("pdf" or "docx" or "html")) throw new ArgumentException();
        var root = Path.Combine(Path.GetDirectoryName(files[0])!, "Crazy Image Output");
        Directory.CreateDirectory(root);
        if (new DirectoryInfo(root).Attributes.HasFlag(FileAttributes.ReparsePoint)) throw new IOException();
        var temp = Directory.CreateTempSubdirectory("crazy-document-").FullName;
        try
        {
            var source = Path.Combine(temp, format == "html" ? "Images.html" : "Images.fodt");
            await Write(source, files, format == "html", progress, checkpoint, cancel);
            await checkpoint();
            if (format != "html")
            {
                var custom = Environment.GetEnvironmentVariable("CRAZY_IMAGE_OFFICE");
                var office = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ProgramFiles), "LibreOffice", "program", "soffice.com");
                var start = new ProcessStartInfo(custom ?? (File.Exists(office) ? office : "soffice.com")) { UseShellExecute = false, CreateNoWindow = true };
                foreach (var arg in new[] { "-env:UserInstallation=" + new Uri(Path.Combine(temp, "profile")).AbsoluteUri, "--headless", "--infilter=OpenDocument Text Flat XML", "--convert-to", format == "pdf" ? "pdf:writer_pdf_Export" : "docx:Office Open XML Text", "--outdir", temp, source }) start.ArgumentList.Add(arg);
                using var process = Process.Start(start)!;
                using var timeout = CancellationTokenSource.CreateLinkedTokenSource(cancel);
                timeout.CancelAfter(TimeSpan.FromMinutes(5));
                try { await process.WaitForExitAsync(timeout.Token); } catch (OperationCanceledException) { if (!process.HasExited) process.Kill(true); await process.WaitForExitAsync(); throw; }
                source = Path.ChangeExtension(source, format);
                if (process.ExitCode != 0 || !File.Exists(source)) throw new IOException();
            }
            await checkpoint();
            var resultFolder = Path.Combine(root, DateTime.Now.ToString("yyyyMMdd-HHmmss") + "-" + Guid.NewGuid().ToString("N")[..8]);
            Directory.CreateDirectory(resultFolder);
            var dest = Path.Combine(resultFolder, "Images." + format);
            var partial = dest + ".partial";
            try { File.Copy(source, partial); File.Move(partial, dest); }
            finally { File.Delete(partial); }
            return dest;
        }
        finally { Directory.Delete(temp, true); }
    }

    private static async Task Write(string file, string[] files, bool html, Action<int> progress, Func<Task> checkpoint, CancellationToken cancel)
    {
        using var w = new StreamWriter(file, false, new System.Text.UTF8Encoding(false));
        if (html) w.Write("<!doctype html><html><head><meta charset='utf-8'/><title>Images</title><style>body{margin:0;background:#202830}figure{margin:1rem auto;text-align:center;break-after:page}img{max-width:100%;height:auto}@media print{body{background:white}figure{margin:0}img{max-height:95vh}figure:last-child{break-after:auto}}</style></head><body>");
        else w.Write(Header);
        for (int i = 0; i < files.Length; i++)
        {
            await checkpoint();
            await Task.Run(() => {
            if (SourceIntegrity.Check(files[i], "image") is string reason) throw new ImageSourceException(files[i], reason);
            using var image = Image.FromFile(files[i]); Thumbnails.Orient(image);
            using var bytes = new MemoryStream();
            bool jpeg = Path.GetExtension(files[i]).ToLowerInvariant() is ".jpg" or ".jpeg";
            image.Save(bytes, jpeg ? ImageFormat.Jpeg : ImageFormat.Png);
            if (html)
            {
                w.Write("<figure><img alt='"); w.Write((i + 1).ToString()); w.Write("' src='data:image/" + (jpeg ? "jpeg" : "png") + ";base64,");
            }
            else
            {
                var scale = Math.Min(17.0 / image.Width, 24.0 / image.Height);
                var width = (image.Width * scale).ToString("0.####", CultureInfo.InvariantCulture);
                var height = (image.Height * scale).ToString("0.####", CultureInfo.InvariantCulture);
                w.Write($"<text:p text:style-name='{(i == 0 ? "First" : "Next")}'><draw:frame draw:name='Image{i + 1}' text:anchor-type='as-char' svg:width='{width}cm' svg:height='{height}cm'><draw:image><office:binary-data>");
            }
            var buffer = bytes.GetBuffer(); w.Write(Convert.ToBase64String(buffer, 0, (int)bytes.Length));
            w.Write(html ? "'/></figure>" : "</office:binary-data></draw:image></draw:frame></text:p>");
            }, cancel);
            progress(i + 1);
        }
        w.Write(html ? "</body></html>" : "</office:text></office:body></office:document>");
    }
    private const string Header = """
    <office:document xmlns:office="urn:oasis:names:tc:opendocument:xmlns:office:1.0" xmlns:text="urn:oasis:names:tc:opendocument:xmlns:text:1.0" xmlns:draw="urn:oasis:names:tc:opendocument:xmlns:drawing:1.0" xmlns:svg="urn:oasis:names:tc:opendocument:xmlns:svg-compatible:1.0" xmlns:style="urn:oasis:names:tc:opendocument:xmlns:style:1.0" xmlns:fo="urn:oasis:names:tc:opendocument:xmlns:xsl-fo-compatible:1.0" office:mimetype="application/vnd.oasis.opendocument.text" office:version="1.3">
    <office:automatic-styles><style:page-layout style:name="Paper"><style:page-layout-properties fo:page-width="21cm" fo:page-height="29.7cm" fo:margin="1.5cm"/></style:page-layout>
    <style:style style:name="First" style:family="paragraph"><style:paragraph-properties fo:text-align="center"/></style:style><style:style style:name="Next" style:family="paragraph"><style:paragraph-properties fo:break-before="page" fo:text-align="center"/></style:style>
    </office:automatic-styles><office:master-styles><style:master-page style:name="Standard" style:page-layout-name="Paper"/></office:master-styles><office:body><office:text>
    """;
}
