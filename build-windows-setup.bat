@echo off
chcp 65001 >nul
title ElMasry Law Office - Automatic Windows FullSetup Builder

echo ==============================================================
echo   مكتب المصري للمحاماة - إنشاء ملف التثبيت التلقائي (.exe)
echo ==============================================================
echo.

where node >nul 2>nul
if %errorlevel% neq 0 (
    echo [خطأ] لم يتم العثور على Node.js على هذا الجهاز.
    echo يرجى تحميل وتثبيت Node.js LTS من: https://nodejs.org
    pause
    exit /b 1
)

echo [1/4] تثبيت حزم المشروع الأساسية...
call npm install
if %errorlevel% neq 0 (
    echo [خطأ] فشل تثبيت الحزم الأساسية.
    pause
    exit /b 1
)

echo.
echo [2/4] تجهيز أدوات بناء نسخة الكمبيوتر (Electron)...
call npm install --no-save electron electron-builder
if %errorlevel% neq 0 (
    echo [خطأ] فشل تحميل Electron أو electron-builder.
    pause
    exit /b 1
)

echo.
echo [3/4] بناء ملفات التطبيق...
call npm run build
if %errorlevel% neq 0 (
    echo [خطأ] فشل بناء التطبيق.
    pause
    exit /b 1
)

echo.
echo [4/4] إنشاء ملف التثبيت الكامل للويندوز (FullSetup .exe)...
call npx electron-builder --win nsis --config electron-builder.yml
if %errorlevel% neq 0 (
    echo [خطأ] فشل إنشاء ملف Setup.exe.
    pause
    exit /b 1
)

echo.
echo ==============================================================
echo   تم إنشاء ملف التثبيت بنجاح!
echo   ستجد الملف داخل المجلد: release\
echo ==============================================================
if exist release explorer release
pause
