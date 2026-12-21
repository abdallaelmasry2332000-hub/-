# ==============================================================================
# مكتب المصري للمحاماة - أداة التصدير والتغليف التلقائي لنظام ويندوز (Setup.exe)
# ElMasry Law Office - Automated Windows FullSetup Packaging Tool (PowerShell)
# ==============================================================================
param(
    [switch]$SkipInstall,
    [switch]$OpenOutput = $true
)

$ErrorActionPreference = "Stop"
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8

function Write-Step {
    param([string]$Step, [string]$Message)
    Write-Host ""
    Write-Host "[$Step] $Message" -ForegroundColor Yellow
}

function Write-Ok {
    param([string]$Message)
    Write-Host "  [OK] $Message" -ForegroundColor Green
}

function Write-Fail {
    param([string]$Message)
    Write-Host "  [خطأ] $Message" -ForegroundColor Red
}

Write-Host "==============================================================" -ForegroundColor Cyan
Write-Host "  مكتب المصري للمحاماة - أداة بناء ملف التثبيت Setup.exe" -ForegroundColor Cyan
Write-Host "==============================================================" -ForegroundColor Cyan

# Step 0: Verify we are in project root
if (-not (Test-Path "package.json") -or -not (Test-Path "electron-builder.yml")) {
    Write-Fail "يجب تشغيل هذه الأداة من داخل المجلد الرئيسي للمشروع (بجانب package.json)."
    exit 1
}

# Step 1: Check Node.js & npm
Write-Step "1/5" "التحقق من وجود Node.js و npm..."
if (-not (Get-Command node -ErrorAction SilentlyContinue)) {
    Write-Fail "لم يتم العثور على Node.js. يرجى تثبيت Node.js LTS (الإصدار 20+) من https://nodejs.org"
    exit 1
}
$nodeVer = node -v
$npmVer = npm -v
Write-Ok "Node.js: $nodeVer | npm: $npmVer"

# Check icon.ico exists
if (-not (Test-Path "electron\icon.ico")) {
    Write-Host "  [تنبيه] لم يتم العثور على electron\icon.ico — سيتم استخدام الأيقونة الافتراضية." -ForegroundColor DarkYellow
} else {
    Write-Ok "تم التحقق من أيقونة البرنامج electron\icon.ico"
}

# Step 2: Install project dependencies
if (-not $SkipInstall) {
    Write-Step "2/5" "تثبيت اعتماديات المشروع الأساسية..."
    npm install
    if ($LASTEXITCODE -ne 0) {
        Write-Fail "فشل تثبيت الحزم الأساسية."
        exit 1
    }
    Write-Ok "تم تثبيت اعتماديات المشروع."

    Write-Step "3/5" "تثبيت أدوات التغليف (Electron & electron-builder)..."
    npm install --no-save electron electron-builder
    if ($LASTEXITCODE -ne 0) {
        Write-Fail "فشل تحميل Electron أو electron-builder. تحقق من اتصال الإنترنت."
        exit 1
    }
    Write-Ok "أدوات التغليف جاهزة."
} else {
    Write-Step "2-3/5" "تم تخطي التثبيت بناءً على الخيار -SkipInstall"
}

# Step 4: Build production web assets
Write-Step "4/5" "بناء الملفات الإنتاجية للتطبيق (npm run build)..."
npm run build
if ($LASTEXITCODE -ne 0 -or -not (Test-Path "dist\index.html")) {
    Write-Fail "فشل بناء التطبيق أو لم يتم إنشاء dist\index.html."
    exit 1
}
Write-Ok "تم بناء الملفات الإنتاجية داخل مجلد dist\"

# Step 5: Package Windows NSIS Setup.exe
Write-Step "5/5" "إنشاء ملف التثبيت المستقل Setup.exe..."
npx electron-builder --win nsis --config electron-builder.yml
if ($LASTEXITCODE -ne 0) {
    Write-Fail "فشل إنشاء ملف Setup.exe. راجع رسالة الخطأ أعلاه."
    exit 1
}

$exeFiles = Get-ChildItem -Path "release" -Filter "*.exe" -ErrorAction SilentlyContinue |
    Where-Object { $_.Name -notlike "*__uninstaller*" } |
    Sort-Object LastWriteTime -Descending

if (-not $exeFiles -or $exeFiles.Count -eq 0) {
    Write-Fail "انتهت العملية ولكن لم يُعثر على ملف .exe داخل مجلد release\."
    exit 1
}

$mainExe = $exeFiles[0]
$sizeMB = [math]::Round($mainExe.Length / 1MB, 2)
$hash = (Get-FileHash -Path $mainExe.FullName -Algorithm SHA256).Hash

Write-Host ""
Write-Host "==============================================================" -ForegroundColor Green
Write-Host "  تم إنشاء ملف التثبيت المستقل بنجاح!" -ForegroundColor Green
Write-Host "  المسار: $($mainExe.FullName)" -ForegroundColor White
Write-Host "  الحجم: $sizeMB MB" -ForegroundColor White
Write-Host "  SHA-256: $hash" -ForegroundColor Gray
Write-Host "==============================================================" -ForegroundColor Green

if ($OpenOutput -and (Test-Path "release")) {
    Invoke-Item "release"
}
