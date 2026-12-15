@echo off
cd /d "%~dp0"
set "NODE_EXE=node"
where node >nul 2>&1
if errorlevel 1 (
  if exist "C:\Program Files\nodejs\node.exe" (
    set "NODE_EXE=C:\Program Files\nodejs\node.exe"
  ) else (
    echo Khong tim thay Node.js tren may.
    pause
    exit /b 1
  )
)
echo Dang khoi dong Broadleaf Pattern Comparative Demo...
"%NODE_EXE%" server.js --open
if errorlevel 1 (
  echo.
  echo Loi khi chay server demo.
)
pause
