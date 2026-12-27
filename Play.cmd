@echo off
setlocal
pushd "%~dp0"
title GamesBoard
for %%P in ("py -3" python py) do (
  %%~P -c "import sys;sys.exit(sys.version_info < (3,10))" >nul 2>&1
  if not errorlevel 1 (
    echo Opening GamesBoard...
    %%~P app.py
    if errorlevel 1 pause
    popd
    exit /b
  )
)
echo GamesBoard needs Python 3.10 or newer for phones.
echo Install Python from python.org or open index.html for offline play.
popd
pause
