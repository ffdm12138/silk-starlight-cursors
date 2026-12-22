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
$a=$script.IndexOf("if(-not ('Starlight.Native'")
$b=$script.IndexOf('function Get-SilkFiles')
if($a -lt 0 -or $b -le $a){throw 'Installer API block changed'}
$script=$script.Substring(0,$a)+$script.Substring($b)
$script=$script.Replace('[Starlight.Native]::Metric()','$global:metricTest')
$script=$script.Replace('[Starlight.Native]::SystemParametersInfoW(0x57,0,[IntPtr]::Zero,2)','(Update-FakeDesktop)')
$script=$script.Replace('[Starlight.Native]::ApplyPerson($person,$Width)','$true')
$script=$script.Replace('[Starlight.Native]::LoadImageW([IntPtr]::Zero,$file,2,$Files.Width,$Files.Width,0x10)','[IntPtr]1')
$script=$script.Replace('[void][Starlight.Native]::DestroyCursor($h)','')
if($script -match 'Read-Host|CurrentUser|OpenSubKey|CreateSubKey|Add-Type|DllImport|SetSystemCursor|SystemParametersInfo|Starlight.Native|LOCALAPPDATA'){throw 'Unexpected native access in test copy.'}
$global:metricTest=32
$global:answerTest=''
function Get-FakeSelection {return $global:answerTest}
$pwsh=Join-Path $folder 'DryRun.ps1'
[IO.File]::WriteAllText($pwsh,$script,[Text.UTF8Encoding]::new($true))
$global:failNext=$false
$global:reloads=0
function Update-FakeDesktop {
 $global:reloads++
 if($global:failNext){$global:failNext=$false; return $false}
 return $true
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
}
& $pwsh -Theme Frost-Pure -Size 48 -Mode Native *>$null
if($o.Data.CursorBaseSize[1] -ne 48){throw 'explicit 48 px'}
$before=$global:reloads
$global:failNext=$true
$global:metricTest=48
$caught=$false
try {& $pwsh -Theme 8 -Mode Static *>$null}catch{$caught=$true}
if(!$caught -or $global:reloads -ne ($before+2) -or $o.Data.Arrow[1] -notlike '*\Native\Frost-Pure\Arrow.ani' -or $o.Data.CursorBaseSize[1] -ne 48){throw 'failure rollback'}
if((Get-FileHash -LiteralPath $backup).Hash -ne $digest -or (Get-FileHash -LiteralPath $sizeFile).Hash -ne $sizeDigest){throw 'backup overwritten'}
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
