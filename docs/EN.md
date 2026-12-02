# Crazy Image · مجنون الصور

A Windows x64 desktop app for converting documents into images and combining images into a single document. Choose individual files or folders, inspect their contents, and follow each conversion separately. The Arabic interface opens right to left. Change the language in the header at any time.

[دليل التشغيل بالعربية](AR.md) · [Development, verification and architecture](DEVELOPMENT.md) · [Third-party notices](NOTICES.md)

## Run the desktop app

The installer is unsigned. Windows SmartScreen may warn when you run it, and managed devices may block it. The release page includes a SHA-256 checksum to verify that the download matches the published file.

1. Run the [Windows x64 installer](https://github.com/hamzah-altargmy/Crazy-Image/releases/download/v1.3.4/Crazy-Image-1.3.4-Setup.exe) and launch Crazy Image from Start. For portable use, download the ZIP from Releases and extract the entire archive.
2. Install any missing prerequisites in the table below. For the portable edition, launch **Crazy Image.exe** from the extracted folder.
3. On Home, choose documents to images or images to document. Add files or folders with the native Windows picker. Ctrl selects separate entries and Shift selects a range. Add more locations by reopening the picker. Review thumbnails and paths before starting.
4. For documents, select format cards, HTML and Excel modes and PNG or JPEG. For images, use −1 and +1 to arrange PNG, JPEG or BMP sources, then choose PDF, DOCX or standalone HTML. PDF and DOCX creation require LibreOffice.
5. Name the task and start it. Two tasks run concurrently. Each has its own sources, progress, errors and result action. Outputs are saved in a separate batch under Crazy Image Output at the first selected source root. Home keeps the twelve most recent successful or partially successful batches.
6. Open **User guide** and scroll through the topics. Each step has written directions and a short silent video. Instructions follow the interface language. Preview images and offline videos follow the selected interface language.

[Illustrated English guide](guide-en.html) · [Read the illustrated guide on GitHub](VISUAL-EN.md)

| Input | Available output |
| --- | --- |
| PDF | Each PDF page as an image at 200 DPI |
| HTML, HTM | Each printed page at 200 DPI using print CSS, or a full-length browser capture at a 1440 CSS-pixel viewport |
| DOCX | Each printed page at 200 DPI |
| XLSX, XLS, XLSM, XLSB | One content-sized image per sheet, or one per printed page, at 200 DPI |

Full-sheet mode includes hidden worksheets and ignores saved print ranges. Choose print mode to respect the workbook’s print layout. Full-page HTML renders the screen layout, including visible toolbars. For office-like HTML forms select print mode. JPEG is smaller for photographs, while PNG retains sharp text and flat colors.

## Install from PowerShell

On Windows x64, open PowerShell as your regular user. When upgrading, let conversions finish and close Crazy Image first. These commands download version **1.3.4**, verify its SHA-256 checksum, and silently install it for the current user with a Start menu shortcut. See the prerequisites below.

```powershell
$version = '1.3.4'
$name = "Crazy-Image-$version-Setup.exe"
$url = "https://github.com/hamzah-altargmy/Crazy-Image/releases/download/v$version/$name"
$setup = Join-Path ([IO.Path]::GetTempPath()) $name
$expected = 'be61f11e8c91dc9d5d5b1aad4d42e494b6ecb04509a2792438627e842510275a'

Invoke-WebRequest -Uri $url -OutFile $setup -UseBasicParsing -ErrorAction Stop
if ((Get-FileHash -LiteralPath $setup -Algorithm SHA256 -ErrorAction Stop).Hash -ne $expected) {
    throw 'SHA-256 mismatch. Installation stopped.'
}

$installer = Start-Process -FilePath $setup -ArgumentList '/S' -Wait -PassThru -ErrorAction Stop
if ($installer.ExitCode -ne 0) {
    throw "Installer exited with code $($installer.ExitCode)."
}
```

**Check the installed version and launch the app.** After installation, expect `DisplayVersion` to show `1.3.4`.

```powershell
$app = Get-ItemProperty -LiteralPath 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\Crazy Image' -ErrorAction Stop
$app | Select-Object DisplayName, DisplayVersion, InstallLocation
Start-Process -FilePath (Join-Path $app.InstallLocation 'Crazy Image.exe')
```

The checksum applies to this version. For an upgrade, use the download URL and checksum from the [new release](https://github.com/hamzah-altargmy/Crazy-Image/releases).

## Prerequisites

| Component | Required for | Setup |
| --- | --- | --- |
| Windows x64, [.NET 10 Desktop Runtime](https://dotnet.microsoft.com/download/dotnet/10.0), [Edge WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/) | Desktop window | Install the x64 Windows Desktop runtime and Evergreen WebView2 |
| [Node.js](https://nodejs.org/) 22 or later | Conversion engine | Make `node.exe` available on PATH and reopen the app |
| [Poppler](https://poppler.freedesktop.org/) | Rasterizing print pages and whole sheets | Supply `pdftoppm.exe` on PATH or set `CRAZY_IMAGE_POPPLER` to its full path. A local Codex Poppler installation is also detected |
| [LibreOffice](https://www.libreoffice.org/download/download-libreoffice/) | Word and Excel | Default Windows installation is detected. For a custom install set `CRAZY_IMAGE_OFFICE` to the full path of `soffice.com` |
| Microsoft Edge | HTML | Install the stable Microsoft Edge browser. Playwright Core ships in the ZIP |

The package uses installed rendering engines to keep the download small. Install the document fonts on the converting computer. Word and Excel are rendered by LibreOffice, so font substitution, unsupported features and complex layouts can differ from Microsoft Office.

## Languages

العربية · English · Français · Español · Deutsch · Türkçe · Português · 简体中文. Language and reading direction change immediately. The app stores the language preference in its local WebView2 profile.

## Diagnostics and privacy

- **No matching files** — check the file types and folder. Word lock files and prior output folders are skipped.
- **Converter unavailable** — check the prerequisites for the failed file type and reopen the app after changing PATH.
- **Could not read or export** — check access, disk space, encryption, damaged files and whether the document opens in the rendering application. One failed file is recorded and the batch continues. An inaccessible source directory prevents an incomplete scan from being reported as complete.
- **Different layout** — install the original fonts, then verify the HTML print stylesheet or workbook print areas. Very large sheets and very tall webpages may exceed the rendering engine’s image or memory limits.
- **Results** — a writable source folder is required. Jobs stage each file before publishing its images. Outputs are local. HTML conversion can load fonts, scripts, or images referenced by the source page, including remote content. Use trusted documents. The desktop interface requires no sign-in.
- **While running** — allow the batch to finish before closing the window. The source folder can include mixed formats and repeated filenames in different subfolders.

For a source build, use the instructions in the development guide.

### Inspecting sources

Click a source thumbnail to inspect the full image or browse all rendered document pages before conversion. The viewer uses temporary files and the chosen Excel and HTML layout. Selecting individual files operates only on those files. After importing a folder, enable file selection below the path to restrict a task to checked cards. Without an embedded Excel thumbnail, the grid shows a sample of stored cell values. Open the full preview for charts and sheet layout.

Each task supports pause, resume and cancellation. Pausing takes effect at a file boundary or before publishing rendered pages. Completed outputs remain available after cancellation. Source problems, renderer errors and output failures appear separately in the task card. Expand a filename for the path and available diagnostics.
