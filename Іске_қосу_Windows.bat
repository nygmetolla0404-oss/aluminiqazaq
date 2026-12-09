@echo off
chcp 65001 >nul
REM AlumLab 3D - Windows. Eki ret basynyz. Python 3 kerek: https://www.python.org/downloads/
cd /d "%~dp0"
echo AlumLab 3D: http://localhost:8765  (terezeni zhappanyz)
start "" "http://localhost:8765/index.html"
python -m http.server 8765 2>nul || py -m http.server 8765
pause
