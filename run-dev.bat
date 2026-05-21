@echo off
REM VibeTerminal Development Launcher
REM This script ensures MinGW and Rust/cargo are in PATH before launching the dev server

set "MINGW_PATH=C:\mingw64\mingw64\bin"
set "CARGO_PATH=%USERPROFILE%\.cargo\bin"

REM Prepend MinGW and cargo to PATH
set "PATH=%MINGW_PATH%;%CARGO_PATH%;%PATH%"

echo [VibeTerminal] Launching dev server...
echo [VibeTerminal] MinGW: %MINGW_PATH%
echo [VibeTerminal] Cargo: %CARGO_PATH%
echo.

npm run tauri dev
