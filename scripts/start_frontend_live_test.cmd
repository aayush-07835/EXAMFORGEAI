@echo off
cd /d "%~dp0..\frontend"
call npm.cmd run dev -- --host localhost --port 3001 --strictPort
pause
