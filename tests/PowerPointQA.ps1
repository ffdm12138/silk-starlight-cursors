[CmdletBinding()]
param([string]$OfficeRoot,[string]$Language='2052',[switch]$CheckActive)
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot -Parent
$fx = if ([Environment]::Is64BitOperatingSystem) { 'Framework64' } else { 'Framework' }
$csc = Join-Path $env:SystemRoot "Microsoft.NET\$fx\v4.0.30319\csc.exe"
$ext = Join-Path $env:SystemRoot 'assembly\GAC\Extensibility\7.0.3300.0__b03f5f7f11d50a3a\Extensibility.dll'
$sources = foreach ($name in @('Native.cs','Cursors.cs','AddIn.cs')) {
    Join-Path $root "windows\powerpoint\$name"
}
$sources += Join-Path $PSScriptRoot 'PowerPointQA.cs'
$dist = Join-Path $root 'dist'
$exe = Join-Path $dist 'PowerPointQA.exe'
$modules = @()
if ($OfficeRoot) {
    $shared = Join-Path $OfficeRoot 'VFS\ProgramFilesCommonX64\Microsoft Shared\OFFICE16'
    if (![IO.Directory]::Exists($shared)) {
        $shared = Join-Path $OfficeRoot 'VFS\ProgramFilesCommonX86\Microsoft Shared\OFFICE16'
    }
    $modules = @("$OfficeRoot\Office16\$Language\PPINTL.DLL","$OfficeRoot\Office16\OART.DLL",
                 "$shared\MSORES.DLL","$shared\MSO99LRES.DLL","$shared\RICHED20.DLL")
}
& $csc /nologo /target:exe /main:PowerPointQA /warnaserror+ /optimize+ /codepage:65001 /r:System.dll /r:System.Core.dll /r:System.Windows.Forms.dll /r:System.IO.Compression.dll /r:System.Drawing.dll "/r:$ext" "/out:$exe" $sources
if ($LASTEXITCODE -ne 0) { throw 'Could not compile PowerPoint QA' }
$prior = $env:SILK_TEST_ACTIVE
try {
    if ($CheckActive) {
        if (!$OfficeRoot) { throw '-CheckActive also requires -OfficeRoot' }
        $env:SILK_TEST_ACTIVE = '1'
    }
    & $exe $dist $modules
    if ($LASTEXITCODE -ne 0) { throw 'PowerPoint QA failed' }
} finally { $env:SILK_TEST_ACTIVE = $prior }
