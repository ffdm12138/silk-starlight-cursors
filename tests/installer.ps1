param(
 [string]$Package=(Join-Path (Split-Path $PSScriptRoot -Parent) 'dist'),
 [switch]$Legacy
)
# Tests use a synthetic registry and replace the native API before running.
# Only the generated package is read. All writes go into a new test folder.
$ErrorActionPreference='Stop'
$repo=Split-Path $PSScriptRoot -Parent
$folder=Join-Path $repo ('private\tests\install-'+[IO.Path]::GetRandomFileName())
[void][IO.Directory]::CreateDirectory($folder)
$global:testData=$folder
$global:testSetup=(Resolve-Path -LiteralPath (Join-Path $Package 'Setup')).Path
$catalog=Get-Content -LiteralPath (Join-Path $global:testSetup 'Catalog.json') -Encoding UTF8 -Raw|ConvertFrom-Json
$one=$catalog.layout -eq 'single'
$first=$catalog.themes | Where-Object {$_.number -eq '08'}
if(!$first -or $catalog.defaultSize -ne 48){throw 'Test the 48 px or full collection, or a single theme 08 build.'}
$script=[IO.File]::ReadAllText((Join-Path $repo 'windows\Apply.ps1'))
$script=$script.Replace('$PSScriptRoot','$global:testSetup').Replace('$env:LOCALAPPDATA','$global:testData')
$script=$script.Replace("Read-Host '  请选择'",'Get-FakeSelection')
$script=$script.Replace("[Microsoft.Win32.Registry]::CurrentUser.OpenSubKey('Control Panel\Cursors',"+'$true)', '$global:fakeRegistry')
$a=$script.IndexOf("if(-not ('Starlight.NativeV2'")
$b=$script.IndexOf('function Get-SilkFiles')
if($a -lt 0 -or $b -le $a){throw 'Installer API block changed'}
$script=$script.Substring(0,$a)+$script.Substring($b)
$script=$script.Replace('[Starlight.NativeV2]::Metric()','$global:metricTest')
$script=$script.Replace('[Starlight.NativeV2]::SystemParametersInfoW(0x57,0,[IntPtr]::Zero,2)','(Update-FakeDesktop)')
$script=$script.Replace('[Starlight.NativeV2]::ReadSystem($roleIds[$r])','(Get-FakeShape $roleIds[$r])')
$script=$script.Replace('[Starlight.NativeV2]::LoadFile($file,$Files.Width,0)','(Read-FakeCursor $file $Files.Width 0)')
$script=$script.Replace('[Starlight.NativeV2]::LoadFile($file,$px,$roleIds[$r])','(Read-FakeCursor $file $px $roleIds[$r])')
$script=$script.Replace('[Starlight.NativeV2]::LoadFile($file,0,$roleIds[$r])','(Read-FakeCursor $file 0 $roleIds[$r])')
if($script -match 'Read-Host|CurrentUser|OpenSubKey|CreateSubKey|Add-Type|DllImport|SetSystemCursor|SystemParametersInfo|Starlight.Native|LOCALAPPDATA'){throw 'Unexpected native access in test copy.'}
# A CMD launched from a PowerShell 7 parent can inherit an incompatible
# PSModulePath. Windows PowerShell must still verify every SHA-256 digest.
if($script -match 'Get-FileHash'){throw 'The installer must verify files even if the hash cmdlet is unavailable.'}
$global:metricTest=32
$global:answerTest=''
function Get-FakeSelection {return $global:answerTest}
$pwsh=Join-Path $folder 'DryRun.ps1'
[IO.File]::WriteAllText($pwsh,$script,[Text.UTF8Encoding]::new($true))
$global:failNext=$false
$global:reloads=0
$global:wrongRole=0
$global:shapes=@{}
$global:idsTest=@{
 Arrow=32512;IBeam=32513;Wait=32514;Crosshair=32515;UpArrow=32516;NWPen=32631
 SizeNWSE=32642;SizeNESW=32643;SizeWE=32644;SizeNS=32645;SizeAll=32646;No=32648
 Hand=32649;AppStarting=32650;Help=32651;Pin=32671;Person=32672
}
function Update-FakeDesktop {
 $global:reloads++
 if($global:failNext){$global:failNext=$false; return $false}
 # Reproduce a desktop that normalizes all files to its current DPI tier.
 foreach($id in $global:idsTest.Values){$global:shapes[$id]=@($global:metricTest,$global:metricTest,0,0)}
 return $true
}
function Get-FakeShape([int]$Id) {
 if(!$global:shapes.ContainsKey($Id)){throw "Unexpected cursor ID $Id"}
 return $global:shapes[$Id]
}
function Read-FakeCursor([string]$Path,[int]$Pixels,[int]$Id) {
 $name=[IO.Path]::GetFileNameWithoutExtension($Path)
 # Check the actual CUR entry in the first frame, including multi-size files.
 $stream=[IO.File]::OpenRead($Path)
 try{
  $bytes=New-Object byte[] 256
  $length=$stream.Read($bytes,0,$bytes.Length)
 }finally{$stream.Dispose()}
 $off=0
 if($Path.EndsWith('.ani')){
  $off=[Text.Encoding]::ASCII.GetString($bytes,0,$length).IndexOf('icon')+8
  if($off -lt 8){throw "Missing first frame $Path"}
 }
 $count=[BitConverter]::ToUInt16($bytes,$off+4)
 $entry=$off+6
 for($i=0;$i -lt $count;$i++){
  if($bytes[$entry] -eq $Pixels){break}
  $entry+=16
 }
 if($i -ge $count){throw "Requested width missing in $Path"}
 $shape=@([int]$bytes[$entry],[int]$bytes[$entry+1],[BitConverter]::ToUInt16($bytes,$entry+4),[BitConverter]::ToUInt16($bytes,$entry+6))
 # Simulate Windows loading a different layer of a mixed animation.
 if($count -gt 1){
  if($Id){throw "The live desktop should load the exact native sibling: $Path"}
  $shape[2]++
 }
 if($Id){
  if($global:idsTest[$name] -ne $Id){throw "Wrong system ID for $name"}
  $global:shapes[$Id]=$shape
  if($global:wrongRole -eq $Id){
   $global:wrongRole=0
   $global:shapes[$Id]=@(($Pixels+1),$Pixels,$shape[2],$shape[3])
  }
 }
 return $shape
}
function Assert-DesktopSize([int]$Pixels){
 foreach($id in $global:idsTest.Values){
  $shape=Get-FakeShape $id
  if($shape[0] -ne $Pixels -or $shape[1] -ne $Pixels -or !$shape[2] -or !$shape[3]){throw "Wrong live size or hotspot: $id / $Pixels"}
 }
}
$global:fakeRegistry=[pscustomobject]@{Data=@{''=@('String','Original');'Arrow'=@('ExpandString','%SystemRoot%\Cursors\example.cur');'IBeam'=@('String','');'Scheme Source'=@('DWord',2);'Unrelated'=@('String','Keep me')}}
$o=$global:fakeRegistry
if ($Legacy) { $o.Data['CursorBaseSize']=@('DWord',40) }
$o | Add-Member ScriptMethod GetValueNames { return @($this.Data.Keys) }
$o | Add-Member ScriptMethod GetValueKind {param($n) return $this.Data[$n][0]}
$o | Add-Member ScriptMethod GetValue {param($n,$nullDefault,$expansion) if($this.Data.ContainsKey($n)){return $this.Data[$n][1]}}
$o | Add-Member ScriptMethod Dispose {}
$o | Add-Member ScriptMethod SetValue {param($n,$value,$kind) $this.Data[$n]=@($kind.ToString(),$value)}
$o | Add-Member ScriptMethod DeleteValue {param($n,$err) $this.Data.Remove($n)}
$backup=Join-Path $folder 'AstralCursors\Silk-and-Starlight-V4\previous.json'
if($Legacy){
 # Pre-existing V4 installation. Preserve the original 19-field backup
 # even though the currently installed scheme is different from it.
 $legacySnapshot=foreach($n in @('Arrow','Help','AppStarting','Wait','Crosshair','IBeam','NWPen','No','SizeNS','SizeWE','SizeNWSE','SizeNESW','SizeAll','UpArrow','Hand','Pin','Person') + @('','Scheme Source')){
  if($o.Data.ContainsKey($n)){
   [pscustomobject]@{Name=$n;Exists=$true;Kind=$o.Data[$n][0];Value=$o.Data[$n][1]}
  }else{
   [pscustomobject]@{Name=$n;Exists=$false;Kind='';Value=$null}
  }
 }
 [void][IO.Directory]::CreateDirectory((Split-Path $backup -Parent))
 $legacySnapshot | ConvertTo-Json -Depth 4 | Set-Content -LiteralPath $backup -Encoding UTF8
 $legacyHash=(Get-FileHash -LiteralPath $backup).Hash
 $o.Data['']=@('String','Pre-existing V4')
}
$global:answerTest=''; & $pwsh *>$null
if($global:reloads -ne 0){throw 'empty action'}
$global:answerTest='C'; & $pwsh *>$null
if($global:reloads -ne 0){throw 'check action'}
$global:answerTest='3'; $caught=$false
try{& $pwsh *>$null}catch{$caught=$true}
if(!$caught -or $global:reloads -ne 0){throw 'unexpected unavailable theme'}
$global:answerTest=if($one){'A'}else{'08'}
& $pwsh *>$null
if($o.Data.Count -ne 21 -or $o.Data[''][1] -notlike '*Frost-Pure' -or $o.Data['Unrelated'][1] -ne 'Keep me'){throw 'initial install'}
if($o.Data['CursorBaseSize'][1] -ne 48 -or $o.Data['Arrow'][1] -notlike '*\Native\Frost-Pure\Arrow.ani' -or $o.Data.ContainsKey('ZoomIn') -or $o.Data.ContainsKey('ZoomOut')){throw 'default size, path or extension leaked'}
$digest=(Get-FileHash -LiteralPath $backup).Hash
if($Legacy -and $digest -ne $legacyHash){throw 'older V4 backup changed'}
$sizeFile=Join-Path (Split-Path $backup -Parent) 'previous-size.json'
$sizeDigest=(Get-FileHash -LiteralPath $sizeFile).Hash
if((Get-Content -LiteralPath $backup -Raw | ConvertFrom-Json).Count -ne 19){throw 'legacy backup layout changed'}
$global:metricTest=48
$global:answerTest=if($one){'S'}else{'S8'}; & $pwsh *>$null
if($o.Data['CursorBaseSize'][1] -ne 32 -or $o.Data['Arrow'][1] -notlike '*\Static\Frost-Pure\Arrow.cur'){throw 'static 150%'}
$global:metricTest=32
if($catalog.sizes -contains 64){
 $global:answerTest=if($one){'S64'}else{'S8-64'}
 & $pwsh *>$null
 if($o.Data.CursorBaseSize[1] -ne 64 -or $o.Data.Arrow[1] -notlike '*\Static\Frost-Pure\Arrow.cur'){throw '64 px static'}
 $global:answerTest=if($one){'64'}else{'8-64'}
 & $pwsh *>$null
 if($o.Data.CursorBaseSize[1] -ne 64 -or $o.Data.Arrow[1] -notlike '*\Native\Frost-Pure\Arrow.ani'){throw '64 px animation'}
}
if($one -and $catalog.multi){
 $global:answerTest='M'; & $pwsh *>$null
 if($o.Data.Arrow[1] -notlike '*\Multi\Frost-Pure\Arrow.ani'){throw 'multi mode'}
 Assert-DesktopSize 48
 $native=Join-Path (Split-Path $o.Data.Arrow[1] -Parent) '48px\Arrow.ani'
 if((Get-FileHash -LiteralPath $native).Hash -ne (Get-FileHash -LiteralPath (Join-Path $Package '48px\Arrow.ani')).Hash){throw 'missing exact multi sibling'}
 $global:failNext=$true
 $caught=$false
 try {& $pwsh -Theme 8 -Size 48 -Mode Static *>$null}catch{$caught=$true}
 if(!$caught -or $o.Data.Arrow[1] -notlike '*\Multi\Frost-Pure\Arrow.ani'){throw 'failed to restore mixed scheme'}
 Assert-DesktopSize 48
 & $pwsh -Theme 8 -Size 60 -Mode Multi *>$null
 Assert-DesktopSize 60
}
# A 150% display must keep 32, 40 and 48 px distinct despite sharing
# the same Windows base-size hint. Test the actual menu commands.
$global:metricTest=48
foreach($w in $catalog.sizes){
 foreach($variant in @('','S')){
  $global:answerTest=if($one){$variant+[string]$w}else{$variant+'8-'+[string]$w}
  & $pwsh *>$null
  Assert-DesktopSize $w
 }
}
$global:metricTest=32
& $pwsh -Theme Frost-Pure -Size 48 -Mode Native *>$null
if($o.Data.CursorBaseSize[1] -ne 48){throw 'explicit 48 px'}
$before=$global:reloads
$global:failNext=$true
$global:metricTest=48
$caught=$false
try {& $pwsh -Theme 8 -Mode Static *>$null}catch{$caught=$true}
if(!$caught -or $global:reloads -ne ($before+2) -or $o.Data.Arrow[1] -notlike '*\Native\Frost-Pure\Arrow.ani' -or $o.Data.CursorBaseSize[1] -ne 48){throw 'failure rollback'}
if((Get-FileHash -LiteralPath $backup).Hash -ne $digest -or (Get-FileHash -LiteralPath $sizeFile).Hash -ne $sizeDigest){throw 'backup overwritten'}
Assert-DesktopSize 48
$global:metricTest=64
$global:wrongRole=32649
$before=$global:reloads
$caught=$false
try {& $pwsh -Theme 8 -Size 48 -Mode Static *>$null}catch{$caught=$_.Exception.Message -like '*Hand*48,48,*49,48,*'}
if(!$caught -or $global:wrongRole -ne 0 -or $global:reloads -ne ($before+2) -or $o.Data.Arrow[1] -notlike '*\Native\Frost-Pure\Arrow.ani'){throw 'silent size mismatch was not rolled back'}
Assert-DesktopSize 48
$global:answerTest='r'; & $pwsh *>$null
if($o.Data.Count -ne (5+[int]$Legacy.IsPresent) -or $o.Data[''][1] -ne 'Original' -or $o.Data['Scheme Source'][1] -ne 2 -or $o.Data['Arrow'][0] -ne 'ExpandString' -or $o.Data['Arrow'][1] -ne '%SystemRoot%\Cursors\example.cur' -or $o.Data['IBeam'][1] -ne ''){throw 'restore mismatch'}
if($Legacy -and $o.Data['CursorBaseSize'][1] -ne 40){throw 'wrong restored size'}
$before=$global:reloads
[IO.File]::WriteAllText($sizeFile,'[{"Name":"Unrelated","Exists":false}]')
$caught=$false
try{& $pwsh -Restore}catch{$caught=$true}
if(!$caught -or $global:reloads -ne $before -or $o.Data.Unrelated[1] -ne 'Keep me'){throw 'bad size backup accepted'}
[IO.File]::WriteAllText($backup,'[]')
$caught=$false
try{& $pwsh -Restore}catch{$caught=$true}
if(!$caught -or $global:reloads -ne $before){throw 'bad backup accepted'}
Write-Host "PASS menu, default size, DPI, static, animation, rollback, restore, backup integrity. Legacy=$Legacy  Single=$one"
