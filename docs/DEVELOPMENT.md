# Development and maintenance

## Build

Use Windows x64, .NET 10 SDK, Node.js 22+ and npm. Install the renderer prerequisites in the README for conversion tests. From the repository root run in PowerShell:

```powershell
npm.cmd ci --ignore-scripts
npm.cmd test
.\build.ps1
& ".\dist\Crazy Image.exe"
```

The build restores the pinned Microsoft WebView2 SDK and npm lockfile. It publishes a framework-dependent WinForms executable, local UI, Node worker, Playwright Core, notices and guides into dist. Package the contents of that folder together. The runtime uses the installed browser and office engines. No Node development server is involved.

## Execution path

1. Program.cs creates the native window and an isolated WebView2 profile in LocalAppData. The desktop owns the source location and selection from native Windows multi-select dialogs.
2. The local web view sends typed action names for folder selection, conversion and opening results. Only the mapped local UI origin is accepted. New windows, external navigation and host-object access are disabled.
3. The host passes options as JSON through the worker standard input in UTF-8. The worker owns discovery, selects a dedicated batch destination and emits newline-delimited JSON progress events. The UI renders filenames using textContent. Source documents are never loaded into the desktop UI.
4. engine/render.cjs delegates HTML to an isolated Edge browser, spreadsheets and Word files to a temporary LibreOffice profile, and rasterization to Poppler. It stages the complete image set before renaming its directory into place.
5. The desktop receives scan, file, output, ok, failed, fatal and done events. The activity view retains per-file results for the current batch. ConversionJobs schedules two independent tasks concurrently. ImageDocuments creates reverse outputs. RecentJobs persists result metadata. Set CRAZY_IMAGE_PROFILE_DIRECTORY to isolate history during tests and WEBVIEW2_USER_DATA_FOLDER to isolate the browser profile.

## Source map

| Location | Responsibility |
| --- | --- |
| desktop/Program.cs | Native lifecycle, source selection and worker bridge |
| desktop/SourceBrowser.cs | Directory discovery, supported extensions and selected-file validation |
| desktop/PreviewImages.cs | Read access for generated image previews |
| desktop/ui/index.html, hud.css | Semantic controls, adaptive layout, RTL and visual states |
| desktop/ui/app.js | View state, event handling and localized status updates |
| desktop/ui/languages.js | Eight interface dictionaries; guide-content.js holds the illustrated walkthrough translations |
| engine/batch.cjs | Argument validation, recursive discovery, unique outputs and progress |
| engine/render.cjs | Per-format export and temporary-file lifecycle |
| tests/batch.test.cjs | Empty scan, prior outputs, lock files, invalid options and translation keys |

## Design reference

The reference was the live [SeanTheme HUD dashboard](https://seantheme.com/hud/) and its [official documentation](https://seantheme.com/hud/documentation/index.html). A temporary browser-resource study was used to inspect the dashboard shell and open/close the reference theme control. The captured route replayed locally with 44 resources and zero missing requests in that session. Study resources were removed before packaging.

The reference header, sidebar and corner-framed metric cards map to language selection, workspace navigation and actual batch counts. The form and activity view serve conversion tasks. The desktop implements its own control styles, globe artwork, RTL behavior, focus outlines, menu transition and reduced-motion override. The product does not ship the publisher’s template. Exact pixel or animation parity across all HUD demo screens has not been measured.

## Result previews

The native preview handler serves an allowlist of successfully published image paths under a unique batch URL. The UI receives renderer-generated image filenames, encodes each relative path segment, and requests images from a dedicated image origin. Pages cannot navigate the host to a result and the CSP restricts executable code to the application origin. Large originals load on demand in the modal viewer. The current batch and gallery live in memory; its files remain available on disk across sessions.

The progress view uses worker events for counts and active filenames. The scanner represents an active operation. Completion, partial success, failure and an empty selection have distinct feedback. The gallery presents per-document thumbnails, page controls and an actual-size inspection mode.

## Verification checklist

Run npm test and the build. Launch the published executable. Select a fixture folder containing a PDF, a multi-page DOCX, a printable HTML form, and a workbook with a wide and a tall sheet. Include equal filenames in separate folders.

- Run a mixed PNG batch, check the result folders, and open the images.
- Switch HTML to full web page and Excel to print pages, select JPEG and verify the alternative output.
- Include a damaged PDF and an otherwise valid file. The failed file should have a translated error while the valid one still produces images.
- Re-run with no matches and check the empty result. Repeated successful runs use independent batch folders.
- Switch each language, check Arabic direction, navigate by keyboard, and check the compact layout at a small width. With reduced motion enabled, menu transitions should be disabled.

## Troubleshooting a source checkout

A NuGet connectivity error affects SDK restore. An official mirror of the WebView2 package is available through Microsoft’s dotnet-public Azure Artifacts NuGet feed. An offline restore may use a verified local NuGet package feed. For npm use the committed lockfile. Inspect renderer availability before diagnosing templates. Browser captures may depend on a page’s own fonts, external assets and scripts.

HTML files execute as browser documents in a separate sandboxed browser. They have no access to the native desktop bridge. Only process trusted inputs. Desktop launch is account-free and local. The app does not collect telemetry or upload converted files. A force-terminated process may leave a temporary directory or an incomplete batch; completed source outputs in earlier batches remain usable.

## Windows x64 acceptance run

The published executable was exercised through its real WebView2 window on Windows. The source picker displayed PDF, HTM, DOCX and XLSX in an Arabic-named subfolder. Search narrowed the list to XLSX. Selecting the parent directory recursively converted four inputs to six PNG images. The workbook viewer loaded a 4009 × 209 image and navigated to a portrait sheet. Actual-size view, Escape, all eight locale choices, light/dark settings and a 660 × 570 reduced-motion view were exercised. At that size the viewport scrolled by wheel with the native scrollbar hidden.

A batch containing a damaged PDF and a readable PDF showed partial completion with one document in the gallery and both entries in the log. Selecting only the readable file in the same picker produced one image and no errors. The worker was also run with HTML screen capture and Excel print pages in JPEG mode. Other Windows versions, older Excel formats and a clean Windows installation were not tested in this run.
