@echo off
chcp 65001 >nul
cd /d "%~dp0"

if not exist ".venv\Scripts\python.exe" (
  echo [ERROR] .venv not found. Run:
  echo   python -m venv .venv
  echo   .venv\Scripts\python.exe -m pip install -r requirements-tools.txt
  pause
  exit /b 1
)

echo Parsing screenshots\*.png ...
.venv\Scripts\python.exe tools\shot_parse.py screenshots\*.png --compare --csv tools\out\bag_draft.csv
echo.
echo Draft CSV: tools\out\bag_draft.csv
pause
