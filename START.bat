@echo off
echo ========================================
echo  Mental Health Assistant - Startup
echo ========================================
echo.
echo Starting Authentication Server (Port 5000)...
echo.

cd /d "%~dp0"
start "Auth Server" cmd /k "python auth_server.py"

timeout /t 3 /nobreak > nul

echo.
echo Starting Web Server (Port 8080)...
echo.
start "Web Server" cmd /k "python -m http.server 8080"

timeout /t 2 /nobreak > nul

echo.
echo Opening Browser...
echo.
start chrome http://localhost:8080/login.html

echo.
echo ========================================
echo  Servers Started Successfully!
echo ========================================
echo.
echo  Auth Server: http://localhost:5000
echo  Web Server:  http://localhost:8080
echo  Browser:     Opening login page...
echo.
echo  Press any key to close this window
echo  (Servers will keep running)
echo ========================================
pause > nul
