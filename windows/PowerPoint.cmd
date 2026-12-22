@echo off
setlocal EnableExtensions DisableDelayedExpansion
pushd "%~dp0" || exit /b 1
set "mode="
set "menu="
if /I "%~1"=="1" set "mode=Enable"
if /I "%~1"=="2" set "mode=Pause"
if /I "%~1"=="C" set "mode=Status"
if /I "%~1"=="R" set "mode=Remove"
if /I "%~1"=="T" set "mode=Test"
if defined mode goto run
if not "%~1"=="" goto usage
for /F "tokens=2 delims=:" %%P in ('chcp') do set "oldcp=%%P"
chcp 65001 >nul
set "menu=1"
:menu
echo.
echo    萤晶与花信   /   PowerPoint 指针
echo.
echo    1   安装或启用     自动跟随当前主题、尺寸和动静态
echo    2   暂停适配       回到 PowerPoint 原生指针
echo    C   检查状态       查看加载情况和当前主题
echo    R   移除适配       注销加载项，恢复 PowerPoint 默认
echo    T   检查安装包     校验素材并试编译，不注册
echo    Q   退出
echo.
echo    这里只设置 PowerPoint，不会更改 Windows 指针方案。
echo.
choice /N /C 12CRTQ /M "请选择 [1/2/C/R/T/Q]  "
if errorlevel 6 goto done
if errorlevel 5 (set "mode=Test") else if errorlevel 4 (set "mode=Remove") else if errorlevel 3 (set "mode=Status") else if errorlevel 2 (set "mode=Pause") else if errorlevel 1 (set "mode=Enable") else goto done
:run
"%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe" -NoLogo -NoProfile -NonInteractive -STA -File ".\PowerPoint\Setup.ps1" -Action %mode%
set "result=%errorlevel%"
if defined menu goto menu
popd
exit /b %result%
:usage
echo PowerPoint.cmd [1 / 2 / C / R / T]
popd
exit /b 2
:done
if defined oldcp chcp %oldcp% >nul
popd
exit /b 0
