@echo off
setlocal EnableExtensions
title Publish Badminton Score Keeper
set "REPO_URL=https://github.com/ApurboPodder/Badminton-score-keeper.git"
set "SOURCE_DIR=%~dp0"
set "WORK_DIR=%TEMP%\badminton-score-keeper-publish-%RANDOM%-%RANDOM%"
where git >nul 2>nul
if errorlevel 1 goto :nogit
set "CLONE_TRY=0"
:clone_again
set /a CLONE_TRY=CLONE_TRY+1
echo Cloning repository, attempt %CLONE_TRY% of 3...
git clone "%REPO_URL%" "%WORK_DIR%"
if not errorlevel 1 goto :clone_done
if exist "%WORK_DIR%" rmdir /s /q "%WORK_DIR%"
if %CLONE_TRY% GEQ 3 goto :network_failed
timeout /t 3 /nobreak >nul
goto :clone_again
:clone_done
copy /y "%SOURCE_DIR%index.html" "%WORK_DIR%\index.html" >nul
if errorlevel 1 goto :copy_failed
copy /y "%SOURCE_DIR%app.js" "%WORK_DIR%\app.js" >nul
if errorlevel 1 goto :copy_failed
copy /y "%SOURCE_DIR%style.css" "%WORK_DIR%\style.css" >nul
if errorlevel 1 goto :copy_failed
copy /y "%SOURCE_DIR%sw.js" "%WORK_DIR%\sw.js" >nul
if errorlevel 1 goto :copy_failed
copy /y "%SOURCE_DIR%manifest.webmanifest" "%WORK_DIR%\manifest.webmanifest" >nul
if errorlevel 1 goto :copy_failed
copy /y "%SOURCE_DIR%icon.svg" "%WORK_DIR%\icon.svg" >nul
if errorlevel 1 goto :copy_failed
copy /y "%SOURCE_DIR%.gitignore" "%WORK_DIR%\.gitignore" >nul
if errorlevel 1 goto :copy_failed
pushd "%WORK_DIR%"
if errorlevel 1 goto :copy_failed
git add -A
if errorlevel 1 goto :git_failed
git rm --cached --ignore-unmatch publish.bat >nul 2>nul
git diff --cached --quiet
if not errorlevel 1 goto :no_changes
set "COMMIT_MSG=Update badminton score keeper"
set /p "COMMIT_MSG=Commit message [Update badminton score keeper]: "
if not defined COMMIT_MSG set "COMMIT_MSG=Update badminton score keeper"
git commit -m "%COMMIT_MSG%"
if errorlevel 1 goto :git_failed
git push origin HEAD
if errorlevel 1 goto :git_failed
popd
echo Publish complete.
pause
exit /b 0
:no_changes
popd
echo No changes to publish.
pause
exit /b 0
:nogit
echo Git was not found. Install Git for Windows and ensure git.exe is on PATH.
pause
exit /b 1
:copy_failed
echo Could not copy the app files. Check that all app files are in this folder.
goto :end_fail
:git_failed
popd
echo Git add, commit, or push failed. Review the Git error above.
goto :end_fail
:network_failed
echo Git could not reach GitHub after 3 attempts. Check internet, DNS, VPN, or proxy.
:end_fail
echo Temporary folder: %WORK_DIR%
pause
exit /b 1
