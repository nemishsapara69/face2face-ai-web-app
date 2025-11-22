@echo off
echo ========================================
echo   Face2Face Application Launcher
echo ========================================
echo.
echo Starting Backend Server...
start "Face2Face Backend" cmd /k "cd /d "%~dp0" && call face2face_env310\Scripts\activate.bat && cd web-ui\backend && python main.py"

echo Waiting 5 seconds for backend to initialize...
timeout /t 5 /nobreak >nul

echo Starting Frontend...
start "Face2Face Frontend" cmd /k "cd /d "%~dp0web-ui\frontend" && npm start"

echo.
echo ========================================
echo   Application Started!
echo ========================================
echo   Backend:  http://localhost:8000
echo   Frontend: http://localhost:3000
echo ========================================
echo.
echo Press any key to exit launcher...
pause >nul
