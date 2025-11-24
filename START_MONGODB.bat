@echo off
echo ====================================
echo Mental Health Assistant - MongoDB
echo ====================================
echo.

REM Check if MongoDB connection is configured
findstr /C:"<username>" auth_server.py >nul
if %ERRORLEVEL% EQU 0 (
    echo ❌ ERROR: MongoDB connection string not configured!
    echo.
    echo Please follow these steps:
    echo 1. Open MONGODB-SETUP.md for detailed instructions
    echo 2. Create a free MongoDB Atlas account
    echo 3. Get your connection string
    echo 4. Update auth_server.py line 14 with your connection string
    echo.
    pause
    exit /b 1
)

echo Starting Authentication Server...
echo.
start "Auth Server" cmd /k "cd /d %~dp0 && python auth_server.py"

timeout /t 3 /nobreak >nul

echo Starting Web Server...
echo.
start "Web Server" cmd /k "cd /d %~dp0 && python -m http.server 8080"

timeout /t 2 /nobreak >nul

echo.
echo ✅ Servers started!
echo.
echo 🌐 Opening browser...
start http://localhost:8080/login.html

echo.
echo ==================================
echo Servers are running in separate windows
echo Close those windows to stop the servers
echo ==================================
pause
