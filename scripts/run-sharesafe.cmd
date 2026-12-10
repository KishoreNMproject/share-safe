@echo off
setlocal
cd /d "%~dp0"

where java >nul 2>nul
if errorlevel 1 (
    echo ShareSafe requires a Java 21 runtime. Install Java 21 and try again.
    exit /b 1
)

for /f "tokens=3" %%V in ('java -XshowSettings:properties -version 2^>^&1 ^| findstr /C:"java.specification.version"') do set "JAVA_SPEC_VERSION=%%V"
if not "%JAVA_SPEC_VERSION%"=="21" (
    echo ShareSafe requires Java 21. Detected Java specification version: %JAVA_SPEC_VERSION%
    exit /b 1
)

if not exist "%~dp0ShareSafe-1.0.0.jar" (
    echo ShareSafe-1.0.0.jar was not found beside this launcher.
    exit /b 1
)

echo Starting ShareSafe on http://127.0.0.1:8080/
echo Press Ctrl+C in this window to stop ShareSafe.
java -jar "%~dp0ShareSafe-1.0.0.jar"
