# Crazy Image · مجنون الصور

A Windows x64 desktop utility for turning document folders into PNG or JPEG images. Choose a folder once and convert supported files in its subfolders. The Arabic interface opens right to left. Change the language in the header at any time.

[دليل التشغيل بالعربية](docs/AR.md) · [Development, verification and architecture](docs/DEVELOPMENT.md) · [Third-party notices](docs/NOTICES.md)

## Run the desktop app

1. Download the Windows x64 ZIP from this private repository’s **Releases**. Extract the complete folder into a location you can write to.
2. Install any missing prerequisites in the table below. Launch **Crazy Image.exe** from the extracted folder.
3. Select **Choose conversion source**. Browse a drive, paste a path or search the current folder. Supported documents appear alongside directories with their extensions. Use the current folder and its subfolders, or check individual files and confirm the selection. Select the types and export modes, then choose **Start conversion**. Follow counts on screen or open **Activity log** for individual results.
4. The live view shows the active document and completed file count. On completion, the gallery shows a thumbnail for each successful file. Select a thumbnail to browse pages, switch between fit and actual size, or use the arrow keys. Escape closes the viewer. A mixed-success batch includes a link back to the failure log. Select **Open results** to browse the files in Explorer. Each run creates a new batch in `Crazy Image Output` inside the source folder. Within the batch, subfolders mirror the originals. Each source file has its own `filename.ext.images` directory. Repeated runs preserve earlier batches.

| Input | Available output |
| --- | --- |
| PDF | Each PDF page as an image at 200 DPI |
| HTML, HTM | Each printed page at 200 DPI using print CSS, or a full-length browser capture at a 1440 CSS-pixel viewport |
| DOCX | Each printed page at 200 DPI |
| XLSX, XLS, XLSM, XLSB | One content-sized image per sheet, or one per printed page, at 200 DPI |

Full-sheet mode includes hidden worksheets and ignores saved print ranges. Choose print mode to respect the workbook’s print layout. Full-page HTML renders the screen layout, including visible toolbars. For office-like HTML forms select print mode. JPEG is smaller for photographs, while PNG retains sharp text and flat colors.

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
