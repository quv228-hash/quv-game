@echo off
cd /d "%~dp0"
"%ProgramFiles%\nodejs\node.exe" server\newRoom.js http://10.149.133.130:8080/
if errorlevel 1 pause
