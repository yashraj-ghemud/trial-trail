@echo off
echo Starting Rembish Backend Server...
cd /d "%~dp0server"
echo Current directory: %CD%
echo.
echo Installing dependencies...
npm install
echo.
echo Generating Prisma client...
npx prisma generate
echo.
echo Pushing database schema...
npx prisma db push
echo.
echo Starting server...
node src/index.js
pause