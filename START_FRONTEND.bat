@echo off
echo Starting Rembish Frontend Server...
cd /d "%~dp0client"
echo Current directory: %CD%
echo.
echo Installing dependencies...
npm install
echo.
echo Starting development server...
npm run dev
pause