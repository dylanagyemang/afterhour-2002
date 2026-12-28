@echo off
cd /d "%~dp0"
where py >nul 2>nul
if not errorlevel 1 goto usepy
where python >nul 2>nul
if not errorlevel 1 goto usepython
echo Python is required. Install Python from python.org, then run this again.
pause
exit /b 1
:usepy
echo Open http://localhost:8000 in your browser. Keep this window open.
start "" http://localhost:8000/
py -m http.server 8000 --bind 127.0.0.1
goto done
:usepython
echo Open http://localhost:8000 in your browser. Keep this window open.
start "" http://localhost:8000/
python -m http.server 8000 --bind 127.0.0.1
:done
pause
