@echo off
echo ========================================
echo     REMBISSH SMART REIMBURSEMENT SYSTEM
echo ========================================
echo.
echo Starting Backend Server...
cd /d "%~dp0server"
start "Backend Server" cmd /k "npm run dev"
echo.
echo Backend Server starting on http://localhost:5000
echo.
echo Starting Frontend Server...
cd /d "%~dp0client"
start "Frontend Server" cmd /k "npm run dev"
echo.
echo Frontend Server starting on http://localhost:5173
echo.
echo ========================================
echo     SYSTEM STARTING UP...
echo ========================================
echo.
echo Backend: http://localhost:5000
echo Frontend: http://localhost:5173
echo Health Check: http://localhost:5000/api/health
echo.
echo Default Login Credentials:
echo Admin: admin@rembish.com / admin123
echo Manager: manager@rembish.com / manager123
echo Employee: employee@rembish.com / employee123
echo.
echo Press any key to open the application...
pause > nul
start http://localhost:5173
echo.
echo SYSTEM READY! 🚀
pause