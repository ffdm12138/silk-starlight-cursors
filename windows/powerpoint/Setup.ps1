[CmdletBinding()]
param([Parameter(Mandatory=$true)][ValidateSet('Enable','Pause','Remove','Status','Test')][string]$Action)
$ErrorActionPreference = 'Stop'
$prog = 'SilkStarlight.PptCursors.1'
$clsid = '{1A41485C-A7C6-422A-AE93-D7A2F642EFF2}'
$owner = 'SilkStarlightOwner'
$homeDir = Join-Path $env:LOCALAPPDATA 'AstralCursors\SilkPowerPoint'
$officeKey = "Software\Microsoft\Office\PowerPoint\Addins\$prog"
$classKey = "Software\Classes\CLSID\$clsid"
$progKey = "Software\Classes\$prog"
$roots = @($progKey, $classKey, $officeKey)
$source = @('AddIn.cs','Cursors.cs','Native.cs')
$tools = Join-Path $PSScriptRoot 'Tools.zip'
$view = [Microsoft.Win32.RegistryView]::Registry32
if ([Environment]::Is64BitOperatingSystem) {
    $hklm = [Microsoft.Win32.RegistryKey]::OpenBaseKey('LocalMachine','Registry64')
    try {
        $conf = $hklm.OpenSubKey('SOFTWARE\Microsoft\Office\ClickToRun\Configuration')
        if ($conf) {
            try { $platform = $conf.GetValue('Platform') } finally { $conf.Dispose() }
        }
        if (!$platform) {
            $key = $hklm.OpenSubKey('SOFTWARE\Classes\CLSID\{91493441-5A91-11CF-8700-00AA0060263B}\LocalServer32')
            if ($key) {
                try { if ($key.GetValue('') -notlike '*(x86)*') { $platform = 'x64' } } finally { $key.Dispose() }
            }
        }
        if ($platform -in @('x64','arm64')) { $view = [Microsoft.Win32.RegistryView]::Registry64 }
    } finally { $hklm.Dispose() }
}
$cu = [Microsoft.Win32.RegistryKey]::OpenBaseKey('CurrentUser',$view)

function Get-SilkValue([string]$Path,[string]$Name) {
    $key = $cu.OpenSubKey($Path)
    if ($null -eq $key) { return $null }
    try { return $key.GetValue($Name) } finally { $key.Dispose() }
}
function Assert-SilkOwner {
    foreach ($root in $roots) {
        $key = $cu.OpenSubKey($root)
        if ($null -eq $key) { continue }
        try {
            if ($key.GetValue($owner) -ne $clsid) { throw "检测到同名注册项，已停止并保留原项。 $root" }
        } finally { $key.Dispose() }
    }
}
function Set-SilkKey([string]$Path,[hashtable]$Values) {
    $key = $cu.CreateSubKey($Path)
    try {
        if ($Path -in $roots) { $key.SetValue($owner,$clsid,'String') }
        foreach ($name in $Values.Keys) {
            if ($Values[$name] -is [int]) { $key.SetValue($name,$Values[$name],'DWord') }
            else { $key.SetValue($name,[string]$Values[$name],'String') }
        }
    } finally { $key.Dispose() }
}
function Get-SilkDigest([string]$Path) {
    $stream = [IO.File]::OpenRead($Path)
    try {
        $sha = [Security.Cryptography.SHA256]::Create()
        try { return [BitConverter]::ToString($sha.ComputeHash($stream)).Replace('-','') }
        finally { $sha.Dispose() }
    } finally { $stream.Dispose() }
}
function Get-SilkRevision {
    $expected = [IO.File]::ReadAllText((Join-Path $PSScriptRoot 'Tools.sha256')).Trim()
    if ($expected -notmatch '^[0-9a-f]{64}$' -or (Get-SilkDigest $tools) -ne $expected) {
        throw 'Tools.zip 校验失败。请重新解压完整的 PowerPoint 包。'
    }
    $inputs = $expected
    foreach ($name in $source) { $inputs += Get-SilkDigest (Join-Path $PSScriptRoot $name) }
    $sha = [Security.Cryptography.SHA256]::Create()
    try { return [BitConverter]::ToString($sha.ComputeHash([Text.Encoding]::ASCII.GetBytes($inputs))).Replace('-','').Substring(0,16) }
    finally { $sha.Dispose() }
}
function Build-SilkAddIn([string]$File) {
    $fx = if ([Environment]::Is64BitOperatingSystem) { 'Framework64' } else { 'Framework' }
    $compiler = Join-Path $env:SystemRoot "Microsoft.NET\$fx\v4.0.30319\csc.exe"
    $ext = Join-Path $env:SystemRoot 'assembly\GAC\Extensibility\7.0.3300.0__b03f5f7f11d50a3a\Extensibility.dll'
    if (![IO.File]::Exists($compiler) -or ![IO.File]::Exists($ext)) {
        throw '需要 Windows .NET Framework 4.x 和 Office 的 .NET 可编程性支持 (Extensibility)。'
    }
    $files = foreach ($name in $source) { Join-Path $PSScriptRoot $name }
    & $compiler /nologo /target:library /platform:anycpu /optimize+ /codepage:65001 /r:System.dll /r:System.Windows.Forms.dll /r:System.Core.dll /r:System.IO.Compression.dll "/r:$ext" "/out:$File" $files | Out-Host
    if ($LASTEXITCODE -ne 0 -or ![IO.File]::Exists($File)) { throw '本机编译失败，未启用加载项。' }
    [void][Reflection.AssemblyName]::GetAssemblyName($File)
}
function Assert-SilkFolder([string]$Dir) {
    if ([IO.Directory]::Exists($Dir) -and (([IO.File]::GetAttributes($Dir) -band [IO.FileAttributes]::ReparsePoint) -ne 0)) {
        throw "该目录是重解析点，未操作。 $Dir"
    }
}
function New-SilkInstall([string]$Revision) {
    $dir = Join-Path $homeDir $Revision
    Assert-SilkFolder (Split-Path $homeDir -Parent)
    Assert-SilkFolder $homeDir
    Assert-SilkFolder $dir
    [void][IO.Directory]::CreateDirectory($dir)
    $dll = Join-Path $dir "SilkPpt_$Revision.dll"
    $zip = Join-Path $dir 'Tools.zip'
    if (![IO.File]::Exists($zip)) { [IO.File]::Copy($tools,$zip,$false) }
    if ((Get-SilkDigest $zip) -ne [IO.File]::ReadAllText((Join-Path $PSScriptRoot 'Tools.sha256')).Trim()) {
        throw '已安装图标包与原始校验值不一致，已停止。请先用 R 移除旧版。'
    }
    if (![IO.File]::Exists($dll)) { Build-SilkAddIn $dll }
    return $dll
}
function Register-Silk([string]$Dll,[int]$Behavior) {
    $identity = [Reflection.AssemblyName]::GetAssemblyName($Dll)
    if ($identity.Name -notmatch '^SilkPpt_[A-F0-9]{16}$') { throw '加载项程序集名称无效。' }
    $main = @{Class='SilkStarlight.PowerPoint.AddIn';Assembly=$identity.FullName;RuntimeVersion='v4.0.30319';CodeBase=([uri]$Dll).AbsoluteUri}
    Set-SilkKey $progKey @{''='Silk & Starlight for PowerPoint'}
    Set-SilkKey "$progKey\CLSID" @{''=$clsid}
    Set-SilkKey $classKey @{''='SilkStarlight.PowerPoint.AddIn'}
    Set-SilkKey "$classKey\ProgId" @{''=$prog}
    Set-SilkKey "$classKey\InprocServer32" ($main + @{''='mscoree.dll';ThreadingModel='Both'})
    Set-SilkKey "$classKey\InprocServer32\$($identity.Version)" $main
    Set-SilkKey "$classKey\Implemented Categories\{62C8FE65-4EBB-45E7-B440-6E39B2CDBF29}" @{}
    Set-SilkKey $officeKey @{FriendlyName='Silk & Starlight · PowerPoint';Description='随 Windows 萤晶与花信方案自动切换 PowerPoint 编辑指针';LoadBehavior=$Behavior}
}
function Unregister-Silk {
    Assert-SilkOwner
    foreach ($key in @($officeKey,$classKey,$progKey)) {
        if ((Get-SilkValue $key $owner) -eq $clsid) { $cu.DeleteSubKeyTree($key,$false) }
    }
}
function Get-SilkHost {
    try { return [Runtime.InteropServices.Marshal]::GetActiveObject('PowerPoint.Application') }
    catch [Runtime.InteropServices.COMException] { return $null }
}
function Find-SilkAddIn($HostApp) {
    if ($null -eq $HostApp) { return $null }
    try { return $HostApp.COMAddIns.Item($prog) } catch { return $null }
}
function Get-SilkInfo($Item) {
    try { return $Item.Object.Info } catch { return '' }
}
function Show-SilkStatus($App,$AddIn) {
    $behavior = Get-SilkValue $officeKey 'LoadBehavior'
    $state = if ($null -eq $behavior) { '未安装' } elseif ($behavior -band 2) { '已设置为启动时加载' } else { '已暂停' }
    Write-Host "PowerPoint  $state  /  $view"
    if ($null -eq $App) { Write-Host '当前未连接到桌面版 PowerPoint。'; return }
    if (!$AddIn -or !$AddIn.Connect) { Write-Host '当前 PowerPoint 未加载适配。'; return }
    $info = Get-SilkInfo $AddIn
    if ($info -match '^(\S+) / (\d+) px / (\w+) / (\d+) mappings$') {
        $names = @{
            'Firefly-Center'='01 翠星'; 'Firefly-Pure'='02 青珀翼'; 'Firefly-Portrait'='03 萤火手账'
            'Cyrene-Center'='04 绮星'; 'Cyrene-Pure'='05 琉璃花信'; 'Cyrene-Portrait'='06 记忆小剧场'
            'Frost-Portrait'='07 冰蝶来信'; 'Frost-Pure'='08 霜羽'
        }
        $modes = @{Native='动态';Static='静态';Multi='多尺寸动态'}
        Write-Host ('自动跟随中  {0}  /  {1} px  /  {2}  /  {3} 项映射' -f $names[$Matches[1]],$Matches[2],$modes[$Matches[3]],$Matches[4]) -ForegroundColor Green
    } elseif ($info -eq 'Standby / original PowerPoint cursors') {
        Write-Host '待机。未检测到受支持的本机方案，保留 PowerPoint 原生指针。'
    } elseif ($info) { Write-Warning "加载项状态  $info" }
    else { Write-Warning 'Office 报告已连接，但未读到加载项状态。请按 1 重新启用。' }
    $registered = Get-SilkValue "$classKey\InprocServer32" 'Assembly'
    if ($info -and $AddIn.Object.Build -ne ($registered -split ',')[0]) {
        Write-Warning '本次 PowerPoint 仍在使用旧版，请保存文稿并重新启动 PowerPoint 完成更新。'
    }
}
function Remove-SilkFiles {
    Assert-SilkFolder (Split-Path $homeDir -Parent)
    Assert-SilkFolder $homeDir
    if (![IO.Directory]::Exists($homeDir)) { return }
    $locked = $false
    foreach ($dir in [IO.Directory]::GetDirectories($homeDir)) {
        $rev = [IO.Path]::GetFileName($dir)
        if ($rev -notmatch '^[0-9A-F]{16}$') { continue }
        Assert-SilkFolder $dir
        foreach ($file in @('Tools.zip',"SilkPpt_$rev.dll")) {
            $path = Join-Path $dir $file
            if (![IO.File]::Exists($path)) { continue }
            try { [IO.File]::Delete($path) }
            catch [IO.IOException] { $locked = $true }
            catch [UnauthorizedAccessException] { $locked = $true }
        }
        if (![IO.Directory]::GetFileSystemEntries($dir).Length) { [IO.Directory]::Delete($dir,$false) }
    }
    if ($locked) { Write-Warning '已保留被占用或只读的文件。关闭 PowerPoint 后可再按 R 清理。' }
    if (![IO.Directory]::GetFileSystemEntries($homeDir).Length) { [IO.Directory]::Delete($homeDir,$false) }
}

function Invoke-SilkSetup {
    if ($Action -eq 'Test') {
        $rev = Get-SilkRevision
        $tmp = Join-Path ([IO.Path]::GetTempPath()) ('SilkCheck_' + [guid]::NewGuid().ToString('N') + '.dll')
        try { Build-SilkAddIn $tmp }
        finally { if ([IO.File]::Exists($tmp)) { [IO.File]::Delete($tmp) } }
        Write-Host "校验、编译通过  $rev  /  $view  /  未改动注册信息" -ForegroundColor Green
        return
    }
    Assert-SilkOwner
    $hostApp = Get-SilkHost
    $addin = Find-SilkAddIn $hostApp
    if ($Action -eq 'Status') { Show-SilkStatus $hostApp $addin; return }
    $prior = Get-SilkValue $officeKey 'LoadBehavior'
    $priorCode = Get-SilkValue "$classKey\InprocServer32" 'CodeBase'
    $priorFile = if ($priorCode) { ([uri]$priorCode).LocalPath }
    $running = $null -ne $addin -and $addin.Connect
    if ($Action -in @('Remove','Pause')) {
        if ($running) {
            $addin.Connect = $false
            if ($addin.Connect) { throw 'PowerPoint 尚未释放加载项，请先保存并关闭 PowerPoint 再试。' }
        }
        if ($Action -eq 'Remove') {
            Unregister-Silk
            Remove-SilkFiles
            Write-Host '已移除 PowerPoint 适配并恢复原生指针。' -ForegroundColor Green
        } elseif ($null -ne $prior) {
            Set-SilkKey $officeKey @{LoadBehavior=0}
            Write-Host '已暂停，PowerPoint 使用原生指针。按 1 可重新启用。' -ForegroundColor Green
        } else { Write-Host '尚未安装。' }
        if (!$hostApp -and (Get-Process -Name POWERPNT -ErrorAction SilentlyContinue)) {
            Write-Warning '有无法连接的 PowerPoint 实例，请保存后重启该实例以完成切换。'
        }
        return
    }
    $revision = Get-SilkRevision
    $dll = New-SilkInstall $revision
    try {
        if ($running) { $addin.Connect = $false }
        Register-Silk $dll 3
        if ($hostApp) {
            if (!$addin -or $priorFile -ne $dll) { $hostApp.COMAddIns.Update() }
            $addin = Find-SilkAddIn $hostApp
            if ($addin) {
                # The first Update() may report Connect without activating the
                # class in an already-open PowerPoint automation instance.
                if ($addin.Connect -and !(Get-SilkInfo $addin)) { $addin.Connect = $false }
                if (!$addin.Connect) { $addin.Connect = $true }
                if (!$addin.Connect) { throw 'PowerPoint 未能加载适配。请检查 Office 加载项设置。' }
                $state = Get-SilkInfo $addin
                Set-SilkKey $officeKey @{LoadBehavior=3}
                if ($state -like 'Unavailable*') { throw "加载项初始化失败。 $state" }
            } else { Write-Warning '当前实例没有刷新加载项列表。请保存文稿并重新打开 PowerPoint。' }
        }
        Write-Host "已启用自动跟随  $revision" -ForegroundColor Green
        Show-SilkStatus $hostApp $addin
        if (!$hostApp) { Write-Host '下次启动 PowerPoint 时生效。' }
    } catch {
        $failure = $_
        try {
            if ($addin -and $addin.Connect -and !$running) { $addin.Connect = $false }
            if ($priorFile -and [IO.File]::Exists($priorFile)) {
                Register-Silk $priorFile ([int]$prior)
                if ($running -and $addin -and !$addin.Connect) { $addin.Connect = $true }
            } else { Unregister-Silk }
        } catch { Write-Warning "回退未完成，请按 R 移除适配。 $_" }
        throw $failure
    }
}

try { Invoke-SilkSetup }
catch { Write-Host $_.Exception.Message -ForegroundColor Red; exit 1 }
finally { $cu.Dispose() }
