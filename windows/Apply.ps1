[CmdletBinding()]
param(
 [string]$Theme,
 [int]$Size=0,
 [ValidateSet('Native','Static','Multi')][string]$Mode='Native',
 [switch]$Check,
 [switch]$Restore
)
$ErrorActionPreference='Stop'
$root=Split-Path $PSScriptRoot -Parent
$catalog=Get-Content -LiteralPath (Join-Path $PSScriptRoot 'Catalog.json') -Raw -Encoding UTF8 | ConvertFrom-Json
$single=$catalog.layout -eq 'single'
$schemes=@($catalog.themes)
$sizes=@($catalog.sizes)
if ($catalog.schema -ne 1 -or $catalog.layout -notin @('single','collection') -or !$schemes.Count -or ($single -and $schemes.Count -ne 1)) { throw 'Invalid catalog.' }
foreach($s in $schemes) {
 if ($s.id -cnotmatch '^(Firefly|Cyrene|Frost)-(Center|Pure|Portrait)$' -or $s.number -notmatch '^0[1-8]$') {throw 'Invalid theme.'}
}
if ($sizes.Count -lt 1 -or $catalog.defaultSize -notin $sizes -or @($sizes | Where-Object {$_ -lt 32 -or $_ -gt 128}).Count) {throw 'Invalid sizes.'}
if (!$Size) { $Size=[int]$catalog.defaultSize }
$roles=@('Arrow','Help','AppStarting','Wait','Crosshair','IBeam','NWPen','No','SizeNS','SizeWE','SizeNWSE','SizeNESW','SizeAll','UpArrow','Hand','Pin','Person')
$fileRoles=$roles + @('ZoomIn','ZoomOut')
$fields=$roles + @('', 'Scheme Source')
$sizeFields=@('CursorBaseSize')
$allFields=$fields+$sizeFields
$base=Join-Path $env:LOCALAPPDATA 'AstralCursors\Silk-and-Starlight-V4'
$previous=Join-Path $base 'previous.json'
$previousSize=Join-Path $base 'previous-size.json'
if($Theme -eq 'Check'){ $Check=$true }
if($Theme -eq 'Restore'){ $Restore=$true }
if(!$Theme -and !$Check -and !$Restore){
 Write-Host ''
 Write-Host ('  SILK & STARLIGHT   /   萤晶与花信     '+$Size+' px') -ForegroundColor Cyan
 foreach($s in $schemes){Write-Host ('  '+$s.number+'   '+$s.name+'    '+$s.id)}
 Write-Host ''
 if($single){
  Write-Host ('  A  默认动画      S  静态版      可选尺寸  '+($sizes -join ' / ')+' px')
  Write-Host '  直接输入尺寸应用该档动画，例如 64。输入 S64 应用该档静态版。'
  if($catalog.multi){Write-Host '  M  多尺寸版'}
 }else{
  Write-Host '  输入编号应用动画，编号前加 S 选静态。例  8 / S8'
  if($sizes.Count -gt 1){
   Write-Host ('  尺寸  '+($sizes -join ' / ')+' px。例  8-64 / S8-64')
  }
 }
 Write-Host '  C  只检查文件    R  恢复原指针与尺寸    回车退出'
 $answer=(Read-Host '  请选择').Trim()
 if(!$answer){return}
 if($answer -eq 'C'){ $Check=$true }
 elseif($answer -eq 'R'){ $Restore=$true }
 elseif($single){
  $Theme=$schemes[0].id
  if($answer -eq 'S'){ $Mode='Static' }
  elseif($answer -eq 'M' -and $catalog.multi){$Mode='Multi'}
  elseif($answer -eq 'A' -or $answer -eq $schemes[0].number -or $answer -eq [string][int]$schemes[0].number){$Mode='Native'}
  elseif($answer -match '^(S?)([0-9]{2,3})$'){
   $Size=[int]$Matches[2]; if($Matches[1]){$Mode='Static'}
  }else{throw '请输入可用的模式或尺寸。'}
 }elseif($answer -match '^(S?)0?([1-8])(?:-([0-9]{2,3}))?$'){
  $Theme=$Matches[2]
  if($Matches[1]){$Mode='Static'}
  if($Matches[3]){$Size=[int]$Matches[3]}
 }else{throw '请输入本包中可用的编号。'}
}
if($Size -notin $sizes) { throw '本包没有该尺寸。' }
if($Mode -eq 'Multi' -and (!$single -or !$catalog.multi)){throw '当前安装包不提供多尺寸混合文件。'}

if(-not ('Starlight.Native' -as [type])){
 Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
namespace Starlight {
 public static class Native {
  [DllImport("user32.dll", CharSet=CharSet.Unicode, SetLastError=true)]
  public static extern IntPtr LoadImageW(IntPtr module,string file,uint type,int w,int h,uint flags);
  [DllImport("user32.dll")] public static extern bool DestroyCursor(IntPtr cursor);
  [DllImport("user32.dll")] private static extern IntPtr SetThreadDpiAwarenessContext(IntPtr mode);
  [DllImport("user32.dll")] private static extern uint GetDpiForSystem();
  [DllImport("user32.dll")] private static extern int GetSystemMetricsForDpi(int index,uint dpi);
  [DllImport("user32.dll")] public static extern bool SystemParametersInfoW(uint action,uint param,IntPtr data,uint flags);
  [DllImport("user32.dll")] private static extern bool SetSystemCursor(IntPtr cursor,uint id);
  public static int Metric() {
   try {
    IntPtr old = SetThreadDpiAwarenessContext(new IntPtr(-2));
    try { return GetSystemMetricsForDpi(13,GetDpiForSystem()); }
    finally { if(old!=IntPtr.Zero) SetThreadDpiAwarenessContext(old); }
   } catch(EntryPointNotFoundException) { return 32; }
  }
  // Some Windows builds leave IDC_PERSON unchanged after SPI_SETCURSORS.
  // Load a private cursor. Ownership transfers to Windows on success.
  public static bool ApplyPerson(string path,int w) {
   IntPtr old=IntPtr.Zero;
   try {
    try { old=SetThreadDpiAwarenessContext(new IntPtr(-4)); }
    catch(EntryPointNotFoundException) {}
    IntPtr h=LoadImageW(IntPtr.Zero,path,2,w,w,0x10);
    if(h==IntPtr.Zero)return false;
    if(SetSystemCursor(h,32672))return true;
    DestroyCursor(h);return false;
   } finally {if(old!=IntPtr.Zero)SetThreadDpiAwarenessContext(old);}
  }
 }
}
"@
}

function Get-SilkFiles($Scheme,[int]$Width,[string]$Variant) {
 $folder=$root
 if(!$single){$folder=Join-Path (Join-Path $root 'Cursors') ($Scheme.number+'-'+$Scheme.id)}
 if($Variant -eq 'Multi'){
  $file=Join-Path $PSScriptRoot 'Cursor-Manifest.json'
 }else{
  $folder=Join-Path $folder ([string]$Width+'px')
  $file=Join-Path $folder 'manifest.json'
 }
 $hash=(Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash
 $m=Get-Content -LiteralPath $file -Encoding UTF8 -Raw | ConvertFrom-Json
 if($Variant -eq 'Multi'){
  $m=$m.($Scheme.id)
  if($hash -ne $Scheme.multiHash){throw '旧版清单已改变。'}
 }elseif($m.id -ne $Scheme.id -or $m.width -ne $Width -or $hash -ne $Scheme.hashes.([string]$Width)){throw '指针或尺寸清单不匹配。'}
 $ext='.ani';$digest='sha256'
 if($Variant -eq 'Static'){$folder=Join-Path $folder 'Static';$ext='.cur';$digest='curSha256'}
 return [pscustomobject]@{Folder=$folder;Meta=$m;Hash=$hash;Ext=$ext;Digest=$digest;Width=$Width}
}
function Test-SilkFolder($Files,[string]$Folder) {
 $prop=$Files.Digest
 foreach ($role in $fileRoles) {
  $file=Join-Path $Folder ($role+$Files.Ext)
  $wanted=$Files.Meta.roles.$role.$prop
  if(!$wanted -or (Get-FileHash -LiteralPath $file -Algorithm SHA256).Hash -ne $wanted){throw "文件校验失败  $file"}
  $h=[Starlight.Native]::LoadImageW([IntPtr]::Zero,$file,2,$Files.Width,$Files.Width,0x10)
  if($h -eq [IntPtr]::Zero){throw "Windows 无法读取  $file"}
  [void][Starlight.Native]::DestroyCursor($h)
 }
}

if($Check){
 $count=0
 foreach ($s in $schemes) {
  foreach ($w in $sizes) {
   foreach ($v in @('Native','Static')){
    $files=Get-SilkFiles $s $w $v
    Test-SilkFolder $files $files.Folder
    $count+=$fileRoles.Count
   }
  }
  if($single -and $catalog.multi){
   $files=Get-SilkFiles $s $Size 'Multi'
   Test-SilkFolder $files $files.Folder
   $count+=$fileRoles.Count
  }
  Write-Host ('  OK  '+$s.name+'   '+($sizes -join ' / ')+' px')
 }
 Write-Host ("已核验 $count 个文件，未修改系统。")
 return
}

function Get-SilkSnapshot($Key) {
 $present = $Key.GetValueNames()
 foreach ($name in $allFields) {
  if ($present -contains $name) {
   $kind = $Key.GetValueKind($name).ToString()
   if ($kind -notin @('String','ExpandString','DWord')) { throw "无法备份现有指针值 $name / $kind" }
   $value = $Key.GetValue($name,$null,[Microsoft.Win32.RegistryValueOptions]::DoNotExpandEnvironmentNames)
   [pscustomobject]@{Name=$name; Exists=$true; Kind=$kind; Value=$value}
  } else {
   [pscustomobject]@{Name=$name; Exists=$false; Kind=''; Value=$null}
  }
 }
}
function Test-SilkSnapshot($State,$Names=$allFields) {
 if (@($State).Count -ne $Names.Count) { throw '备份字段数量不正确。' }
 $seen = [System.Collections.Generic.HashSet[string]]::new([StringComparer]::OrdinalIgnoreCase)
 foreach ($entry in $State) {
  if ($entry.Name -isnot [string] -or $entry.Name -notin $Names -or -not $seen.Add($entry.Name)) { throw '备份含有未知或重复的字段。' }
  if ($entry.Exists -isnot [bool]) { throw '备份格式不正确。' }
  if (-not $entry.Exists) { continue }
  if ($entry.Kind -notin @('String','ExpandString','DWord')) { throw '备份类型不正确。' }
  if ($entry.Kind -eq 'DWord') { [void][int]$entry.Value }
  elseif ($entry.Value -isnot [string]) { throw '备份值不正确。' }
 }
}
function Set-SilkSnapshot($Key,$State) {
 if (@($State).Count -eq $fields.Count) { Test-SilkSnapshot $State $fields }
 else { Test-SilkSnapshot $State }
 foreach ($entry in $State) {
  $name = [string]$entry.Name
  if (-not $entry.Exists) { $Key.DeleteValue($name,$false); continue }
  $kind = [Microsoft.Win32.RegistryValueKind]$entry.Kind
  if ($entry.Kind -eq 'DWord') { $value = [int]$entry.Value } else { $value = [string]$entry.Value }
  $Key.SetValue($name,$value,$kind)
 }
}
function Save-SilkBackup([string]$File,$Entries) {
 if ([IO.File]::Exists($File)) { return }
 $json = ConvertTo-Json -InputObject @($Entries) -Depth 4
 $stage = Join-Path $base ([IO.Path]::GetRandomFileName())
 [IO.File]::WriteAllText($stage,$json,[Text.UTF8Encoding]::new($true))
 [IO.File]::Move($stage,$File)
}
function Read-SilkBackup {
 if (-not [IO.File]::Exists($previous)) { throw '没有找到 V4 的备份。可在鼠标属性的指针页选择 Windows 默认方案。' }
 $entries = Get-Content -LiteralPath $previous -Raw -Encoding UTF8 | ConvertFrom-Json
 Test-SilkSnapshot $entries $fields
 if ([IO.File]::Exists($previousSize)) {
  $size = @(Get-Content -LiteralPath $previousSize -Raw -Encoding UTF8 | ConvertFrom-Json)
  Test-SilkSnapshot $size $sizeFields
  $entries = @($entries) + $size
 }
 return $entries
}
function Update-SilkDesktop($Key,[int]$Width) {
 if(![Starlight.Native]::SystemParametersInfoW(0x57,0,[IntPtr]::Zero,2)){throw 'Windows 未能刷新系统指针。'}
 $person=$Key.GetValue('Person')
 if($person -and [IO.File]::Exists($person)){
  if(![Starlight.Native]::ApplyPerson($person,$Width)){Write-Warning 'Windows 未单独刷新人员选择。'}
 }
}
if($Restore){
 $saved=@(Read-SilkBackup)
}else{
 $selection=@($schemes | Where-Object {$_.id -eq $Theme -or $_.number -eq $Theme -or [string][int]$_.number -eq $Theme})
 if($selection.Count -ne 1){throw '未找到本套指针。'}
 $scheme=$selection[0]
 $files=Get-SilkFiles $scheme $Size $Mode
 Test-SilkFolder $files $files.Folder
 $revision=$files.Hash.Substring(0,12)
 $dest=Join-Path (Join-Path (Join-Path $base $revision) $Mode) $scheme.id
 [void][IO.Directory]::CreateDirectory($dest)
 foreach($r in $fileRoles){
  $name=$r+$files.Ext
  $target=Join-Path $dest $name
  if(![IO.File]::Exists($target)){[IO.File]::Copy((Join-Path $files.Folder $name),$target,$false)}
 }
 Test-SilkFolder $files $dest
 # Size is a target in physical pixels. Windows applies a display tier and
 # an accessibility scale of its own, with 32 as the normal base size.
 $metric=[Math]::Max(32,[Starlight.Native]::Metric())
 $baseSize=[Math]::Max(32,[int][Math]::Round(32.0*$Size/$metric))
}

$key=[Microsoft.Win32.Registry]::CurrentUser.OpenSubKey('Control Panel\Cursors',$true)
if(!$key){throw '无法打开当前用户的指针设置。'}
try {
 $before=@(Get-SilkSnapshot $key)
 Test-SilkSnapshot $before
 if(!$Restore){
  Save-SilkBackup $previous @($before | Where-Object { $_.Name -in $fields })
  [void](Read-SilkBackup)
  Save-SilkBackup $previousSize @($before | Where-Object { $_.Name -in $sizeFields })
  [void](Read-SilkBackup)
 }
 try{
  if($Restore){
   Set-SilkSnapshot $key $saved
   Update-SilkDesktop $key 0
  }else{
   foreach($r in $roles){
    $key.SetValue($r,(Join-Path $dest ($r+$files.Ext)),[Microsoft.Win32.RegistryValueKind]::String)
   }
   $key.SetValue('','Silk and Starlight - '+$scheme.id,[Microsoft.Win32.RegistryValueKind]::String)
   $key.SetValue('Scheme Source',1,[Microsoft.Win32.RegistryValueKind]::DWord)
   $key.SetValue('CursorBaseSize',$baseSize,[Microsoft.Win32.RegistryValueKind]::DWord)
   Update-SilkDesktop $key $Size
  }
 }catch{
  Set-SilkSnapshot $key $before
  Update-SilkDesktop $key 0
  throw
 }
 if($Restore){Write-Host '已恢复上次备份的指针和尺寸。' -ForegroundColor Green}
 else{
  $type=switch ($Mode) {'Native' {'动画'} 'Static' {'静态'} 'Multi' {'多尺寸动画'}}
  Write-Host ('已应用 '+$scheme.name+'  '+$Size+' px '+$type) -ForegroundColor Green
  if($Size -lt $metric){Write-Host ('当前显示缩放对应的 Windows 默认指针是 '+$metric+' px，系统可能重新缩放。')}
 }
} finally {
 $key.Dispose()
}
