@echo off
setlocal
cd /d "%~dp0"
title GamesBoard - Home network
for %%P in (python py) do (
  %%P -c "import sys;sys.exit(sys.version_info < (3,10))" >nul 2>&1
  if not errorlevel 1 (
    %%P server.py --open
    if errorlevel 1 pause
    exit /b
  )
)
echo GamesBoard needs Python 3.10 or newer for phones.
echo Install Python from python.org or open index.html for offline play.
pause
