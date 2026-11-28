@echo off
setlocal
pushd "%~dp0" || exit /b 1

where node.exe >nul 2>&1
if errorlevel 1 goto missing_node
where npm.cmd >nul 2>&1
if errorlevel 1 goto missing_node

if exist "node_modules\.bin\vite.cmd" goto build
call npm.cmd ci
if errorlevel 1 goto failed

:build
call npm.cmd run build:html
if errorlevel 1 goto failed
popd
exit /b 0

:missing_node
echo Install Node.js 22.18 or later with npm before running this file.
popd
exit /b 1

:failed
set "build_result=%ERRORLEVEL%"
popd
exit /b %build_result%
