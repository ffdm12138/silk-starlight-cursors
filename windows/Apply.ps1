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
# The registry names and the matching Windows system cursor IDs.
$roleIds=[ordered]@{
 Arrow=32512; Help=32651; AppStarting=32650; Wait=32514; Crosshair=32515
 IBeam=32513; NWPen=32631; No=32648; SizeNS=32645; SizeWE=32644
 SizeNWSE=32642; SizeNESW=32643; SizeAll=32646; UpArrow=32516
 Hand=32649; Pin=32671; Person=32672
}
$roles=@($roleIds.Keys)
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
  if($catalog.multi){Write-Host '  M  多尺寸兼容版，当前会话使用所选尺寸的原生帧'}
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

if(-not ('Starlight.NativeV2' -as [type])){
 Add-Type -TypeDefinition @"
using System;
using System.ComponentModel;
using System.Runtime.InteropServices;
namespace Starlight {
 public static class NativeV2 {
  [StructLayout(LayoutKind.Sequential)]
  struct IconInfo {
   public int isIcon, x, y;
   public IntPtr mask, color;
  }
  [StructLayout(LayoutKind.Sequential)]
  struct Bitmap {
   public int type, width, height, stride;
   public ushort planes, depth;
   public IntPtr bits;
  }
  [DllImport("user32.dll", CharSet=CharSet.Unicode, SetLastError=true)]
  static extern IntPtr LoadImageW(IntPtr module,string file,uint type,int w,int h,uint flags);
  [DllImport("user32.dll", SetLastError=true)] static extern IntPtr LoadCursorW(IntPtr module,IntPtr id);
  [DllImport("user32.dll", SetLastError=true)] static extern bool GetIconInfo(IntPtr h,out IconInfo info);
  [DllImport("gdi32.dll", SetLastError=true)] static extern int GetObjectW(IntPtr image,int length,out Bitmap data);
  [DllImport("gdi32.dll")] static extern bool DeleteObject(IntPtr image);
  [DllImport("user32.dll")] static extern bool DestroyCursor(IntPtr cursor);
  [DllImport("user32.dll")] static extern IntPtr SetThreadDpiAwarenessContext(IntPtr mode);
  [DllImport("user32.dll")] static extern uint GetDpiForSystem();
  [DllImport("user32.dll")] static extern int GetSystemMetricsForDpi(int index,uint dpi);
  [DllImport("user32.dll")] public static extern bool SystemParametersInfoW(uint action,uint param,IntPtr data,uint flags);
  [DllImport("user32.dll", SetLastError=true)] static extern bool SetSystemCursor(IntPtr cursor,uint id);
  public static int Metric() {
   try {
    IntPtr old = SetThreadDpiAwarenessContext(new IntPtr(-2));
    try { return GetSystemMetricsForDpi(13,GetDpiForSystem()); }
    finally { if(old!=IntPtr.Zero) SetThreadDpiAwarenessContext(old); }
   } catch(EntryPointNotFoundException) { return 32; }
  }
  static IntPtr UseDisplayDpi() {
   try {
    IntPtr old=SetThreadDpiAwarenessContext(new IntPtr(-4));
    return old!=IntPtr.Zero ? old : SetThreadDpiAwarenessContext(new IntPtr(-2));
   } catch(EntryPointNotFoundException) { return IntPtr.Zero; }
  }
  static int[] Geometry(IntPtr cursor) {
   IconInfo info;
   if(cursor==IntPtr.Zero || !GetIconInfo(cursor,out info)) throw new Win32Exception();
   try {
    Bitmap bm;
    bool mono=info.color==IntPtr.Zero;
    if(GetObjectW(mono ? info.mask : info.color,Marshal.SizeOf(typeof(Bitmap)),out bm)==0)
     throw new Win32Exception();
    return new int[] {bm.width,mono ? bm.height/2 : bm.height,info.x,info.y};
   } finally {
    if(info.color!=IntPtr.Zero) DeleteObject(info.color);
    if(info.mask!=IntPtr.Zero) DeleteObject(info.mask);
   }
  }
  public static int[] ReadSystem(int id) {
   IntPtr old=UseDisplayDpi();
   try {
    // Shared handle. Only the bitmaps returned by GetIconInfo are ours.
    return Geometry(LoadCursorW(IntPtr.Zero,new IntPtr(id)));
   } finally { if(old!=IntPtr.Zero) SetThreadDpiAwarenessContext(old); }
  }
  public static int[] LoadFile(string path,int w,uint id) {
   IntPtr old=UseDisplayDpi(), h=IntPtr.Zero;
   try {
    // IMAGE_CURSOR, LR_LOADFROMFILE. No shared handle or default-size flags.
    h=LoadImageW(IntPtr.Zero,path,2,w,w,0x10);
    int[] size=Geometry(h);
    if(id!=0) {
     if(!SetSystemCursor(h,id)) throw new Win32Exception();
     h=IntPtr.Zero; // Windows took ownership on success.
    }
    return size;
   } finally {
    if(h!=IntPtr.Zero) DestroyCursor(h);
    if(old!=IntPtr.Zero) SetThreadDpiAwarenessContext(old);
   }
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
 $hash=Get-SilkDigest $file
 $m=Get-Content -LiteralPath $file -Encoding UTF8 -Raw | ConvertFrom-Json
 if($Variant -eq 'Multi'){
  $m=$m.($Scheme.id)
  if($hash -ne $Scheme.multiHash){throw '旧版清单已改变。'}
  $Width=[int]$m.sizes[0]
 }elseif($m.id -ne $Scheme.id -or $m.width -ne $Width -or $hash -ne $Scheme.hashes.([string]$Width)){throw '指针或尺寸清单不匹配。'}
 $ext='.ani';$digest='sha256'
 if($Variant -eq 'Static'){$folder=Join-Path $folder 'Static';$ext='.cur';$digest='curSha256'}
 return [pscustomobject]@{Folder=$folder;Meta=$m;Hash=$hash;Ext=$ext;Digest=$digest;Width=$Width;Mixed=($Variant -eq 'Multi')}
}
function Get-SilkDigest([string]$Path) {
 # Windows PowerShell can inherit another host's module search path when
 # launched from a CMD file. Use the runtime directly for file integrity.
 $sha=[System.Security.Cryptography.SHA256]::Create()
 try {
  $inputFile=[IO.File]::OpenRead($Path)
  try { return [BitConverter]::ToString($sha.ComputeHash($inputFile)).Replace('-','') }
  finally { $inputFile.Dispose() }
 } finally { $sha.Dispose() }
}
function Test-SilkMixedHeader([string]$File,$Widths,$Hotspots) {
 # LoadImageW can pick the next larger image even when a matching size
 # is present. Verify the actual CUR table in this SHA-checked legacy ANI.
 $reader=[IO.BinaryReader]::new([IO.File]::OpenRead($File))
 try {
  $reader.BaseStream.Position=68
  if([Text.Encoding]::ASCII.GetString($reader.ReadBytes(4)) -cne 'icon'){throw "缺少首帧  $File"}
  [void]$reader.ReadUInt32()
  if($reader.ReadUInt16() -ne 0 -or $reader.ReadUInt16() -ne 2 -or $reader.ReadUInt16() -ne $Widths.Count){throw "多尺寸目录无效  $File"}
  foreach($px in $Widths){
   $w=$reader.ReadByte()
   $h=$reader.ReadByte()
   [void]$reader.ReadUInt16()
   $x=$reader.ReadUInt16()
   $y=$reader.ReadUInt16()
   $hot=$Hotspots.([string]$px)
   if(!$hot -or $w -ne $px -or $h -ne $px -or $x -ne $hot[0] -or $y -ne $hot[1]){throw "混合帧尺寸或点击位置不匹配  $File  $px px"}
   [void]$reader.ReadUInt32()
   [void]$reader.ReadUInt32()
  }
 } finally { $reader.Dispose() }
}
function Test-SilkFolder($Files,[string]$Folder) {
 $prop=$Files.Digest
 foreach ($role in $fileRoles) {
  $file=Join-Path $Folder ($role+$Files.Ext)
  $wanted=$Files.Meta.roles.$role.$prop
  if(!$wanted -or (Get-SilkDigest $file) -ne $wanted){throw "文件校验失败  $file"}
  $actual=[Starlight.NativeV2]::LoadFile($file,$Files.Width,0)
  $spec=$Files.Meta.roles.$role
  $hot=$spec.hotspot
  if($Files.Mixed){ Test-SilkMixedHeader $file $Files.Meta.sizes $spec.hotspots }
  if($actual[0] -ne $Files.Width -or $actual[1] -ne $Files.Width -or
     (!$Files.Mixed -and (!$hot -or $actual[2] -ne $hot[0] -or $actual[3] -ne $hot[1]))){
   throw ("文件尺寸或点击位置不匹配  {0}  预期 {1} px ({2})  实际 {3}" -f $file,$Files.Width,($hot -join ','),($actual -join ','))
  }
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
function Get-SilkActiveWidths($Key) {
 # SPI_SETCURSORS may normalize an earlier custom scheme too. Remember
 # its real per-role widths so an unsuccessful switch can put it back.
 $widths=@{}
 foreach($r in $roles){
  $path=$Key.GetValue($r)
  if($path -and $path.StartsWith($base+'\',[StringComparison]::OrdinalIgnoreCase) -and [IO.File]::Exists($path)){
   $widths[$r]=[Starlight.NativeV2]::ReadSystem($roleIds[$r])[0]
  }
 }
 return $widths
}
function Update-SilkDesktop($Key,[int]$Width,$PriorWidths=@{}) {
 if(![Starlight.NativeV2]::SystemParametersInfoW(0x57,0,[IntPtr]::Zero,2)){throw 'Windows 未能刷新系统指针。'}
 # A registry refresh can map every source file to the same DPI tier.
 # Apply all 17 roles from their private files at the requested pixel size.
 $expected=@{}
 foreach($r in $roles){
  $file=$Key.GetValue($r)
  if($Width -gt 0){ $px=$Width }
  elseif($PriorWidths.ContainsKey($r)){ $px=$PriorWidths[$r] }
  elseif($r -eq 'Person' -and $file -and [IO.File]::Exists($file)){
   # The original, non-Silk scheme may rely on the file's default size.
   try { [void][Starlight.NativeV2]::LoadFile($file,0,$roleIds[$r]) }
   catch { Write-Warning 'Windows 未单独刷新人员选择。' }
   continue
  }else{continue}
  # Preserve the mixed file for other DPI contexts. Pin the running
  # session to the separately verified native-size sibling, including
  # rollback to a previous mixed scheme. Older backups have no sibling.
  if($file.StartsWith($base+'\',[StringComparison]::OrdinalIgnoreCase) -and $file -like '*\Multi\*\*.ani'){
   $layer=Join-Path (Split-Path $file -Parent) ([string]$px+'px\'+$r+'.ani')
   if($Width -gt 0 -or [IO.File]::Exists($layer)){ $file=$layer }
  }
  $expected[$r]=[Starlight.NativeV2]::LoadFile($file,$px,$roleIds[$r])
  if($expected[$r][0] -ne $px -or $expected[$r][1] -ne $px){throw "无法按 $px px 载入 $r"}
 }
 foreach($r in $expected.Keys){
  $live=[Starlight.NativeV2]::ReadSystem($roleIds[$r])
  if(($live -join ',') -ne ($expected[$r] -join ',')){
   throw ("Windows 指针尺寸或点击位置不符  {0}  预期 {1}  实际 {2}" -f $r,($expected[$r] -join ','),($live -join ','))
  }
 }
}
function Copy-SilkSelection($Files,[string]$Dest) {
 [void][IO.Directory]::CreateDirectory($Dest)
 foreach($r in $fileRoles){
  $name=$r+$Files.Ext
  $target=Join-Path $Dest $name
  if(![IO.File]::Exists($target)){[IO.File]::Copy((Join-Path $Files.Folder $name),$target,$false)}
 }
 Test-SilkFolder $Files $Dest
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
 if($files.Mixed){
  $native=Get-SilkFiles $scheme $Size 'Native'
  Test-SilkFolder $native $native.Folder
  $revision+='-'+$native.Hash.Substring(0,12)
 }
 $dest=Join-Path (Join-Path (Join-Path $base $revision) $Mode) $scheme.id
 Copy-SilkSelection $files $dest
 if($files.Mixed){ Copy-SilkSelection $native (Join-Path $dest ([string]$Size+'px')) }
 # Keep a Windows base-size hint for the saved scheme. It is not the
 # actual pixel width loaded into the running desktop.
 $metric=[Math]::Max(32,[Starlight.NativeV2]::Metric())
 $baseSize=[Math]::Max(32,[int][Math]::Round(32.0*$Size/$metric))
}

$key=[Microsoft.Win32.Registry]::CurrentUser.OpenSubKey('Control Panel\Cursors',$true)
if(!$key){throw '无法打开当前用户的指针设置。'}
try {
 $before=@(Get-SilkSnapshot $key)
 Test-SilkSnapshot $before
 $priorWidths=Get-SilkActiveWidths $key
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
  Update-SilkDesktop $key 0 $priorWidths
  throw
 }
 if($Restore){Write-Host '已恢复上次备份的指针和尺寸。' -ForegroundColor Green}
 else{
  $type=switch ($Mode) {'Native' {'动画'} 'Static' {'静态'} 'Multi' {'多尺寸动画'}}
  Write-Host ('已应用并核验 '+$roles.Count+' 个系统指针  '+$scheme.name+'  '+$Size+' px '+$type) -ForegroundColor Green
 }
} finally {
 $key.Dispose()
}
