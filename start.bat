@echo off
chcp 65001 >nul
cd /d "%~dp0"

where python >nul 2>nul
if errorlevel 1 (
  echo [ERROR] python not found in PATH.
  pause
  exit /b 1
)

echo [1/2] building data files ...
python build.py
if errorlevel 1 (
  echo [ERROR] build failed, see messages above.
  pause
  exit /b 1
)

echo.
echo [2/2] starting local server at http://127.0.0.1:8765/
python serve.py
pause
