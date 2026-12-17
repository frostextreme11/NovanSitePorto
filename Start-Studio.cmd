@echo off
cd /d "%~dp0"
echo Studio preview - keep this window open while browsing.
echo http://127.0.0.1:4173/studio/
node preview.mjs
if errorlevel 1 pause
