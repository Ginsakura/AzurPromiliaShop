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

set SRC=%1
if "%SRC%"=="" set SRC=screenshots\tempdir

echo [1/3] parsing %SRC% ...
.venv\Scripts\python.exe tools\shot_parse.py "%SRC%" --csv tools\out\tempdir_draft.csv
if errorlevel 1 goto :err

echo.
echo [2/3] merge report (dry-run) ...
.venv\Scripts\python.exe tools\merge_items.py tools\out\tempdir_draft.csv

echo.
echo [3/3] rebuild page data ...
python build.py

echo.
echo Draft CSV : tools\out\tempdir_draft.csv
echo To write into data\items.csv, run:
echo   .venv\Scripts\python.exe tools\merge_items.py tools\out\tempdir_draft.csv --apply
pause
exit /b 0

:err
echo [ERROR] parse failed, see messages above.
pause
exit /b 1
