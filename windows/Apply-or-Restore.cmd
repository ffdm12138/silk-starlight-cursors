@echo off
setlocal
pushd "%~dp0" || exit /b 1
powershell.exe -NoLogo -NoProfile -File ".\Setup\Apply.ps1"
if errorlevel 1 echo For manual setup open main.cpl and browse the Cursors folder.
popd
pause
