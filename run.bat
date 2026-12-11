@echo off
chcp 65001 >nul
where python >nul 2>nul || (echo Установите Python 3.9+ с python.org & pause & exit /b)
python -m pip install -r requirements.txt
if not exist data\f1.db python build_db.py
start "" http://127.0.0.1:5000
python app.py
pause
