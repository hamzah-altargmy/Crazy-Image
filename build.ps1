param([string]$Output = (Join-Path $PSScriptRoot 'dist'), [switch]$NoRestore)
$ErrorActionPreference = 'Stop'
Push-Location $PSScriptRoot
try {
    $buildArgs = @("publish", "desktop/CrazyImage.csproj", "-c", "Release", "--self-contained", "false", "-o", $Output)
    if ($NoRestore) { $buildArgs += "--no-restore" }
    dotnet @buildArgs
    if ($LASTEXITCODE) { throw 'Desktop build failed' }
    Copy-Item package.json,package-lock.json -Destination $Output
    npm.cmd ci --prefix $Output --omit=dev --ignore-scripts --no-fund --no-audit
    if ($LASTEXITCODE) { throw 'HTML engine installation failed' }
    Copy-Item README.md,LICENSE,docs -Destination $Output -Recurse -Force
    $readme = Join-Path $Output "README.md"
    (Get-Content -Raw $readme).Replace("(desktop/ui/guide-media/", "(ui/guide-media/") | Set-Content -Encoding utf8 $readme
    foreach ($item in Get-ChildItem (Join-Path $Output "docs") -File | Where-Object { $_.Name -like "VISUAL-*.md" -or $_.Name -like "guide*.html" }) {
        $guide = $item.FullName
        (Get-Content -Raw $guide).Replace("../desktop/ui/guide-media/", "../ui/guide-media/") | Set-Content -Encoding utf8 $guide
    }
    $lic = Join-Path ([Environment]::GetFolderPath('UserProfile')) '.nuget/packages/microsoft.web.webview2/1.0.4370.26/LICENSE.txt'
    if (Test-Path $lic) { Copy-Item $lic (Join-Path $Output 'WebView2-LICENSE.txt') }
    Get-Item (Join-Path $Output 'Crazy Image.exe')
} finally { Pop-Location }
