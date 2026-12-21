@echo off
rem PETXANTE - arranque local con doble clic.
cd /d "%~dp0"
echo PETXANTE - servidor local en http://localhost:8787
start "" http://localhost:8787
python servidor.py
pause
