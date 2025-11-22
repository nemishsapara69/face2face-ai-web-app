@echo off
echo Starting Face2Face Backend Server...
cd /d "%~dp0"
call face2face_env310\Scripts\activate.bat
cd web-ui\backend
python main.py
pause
