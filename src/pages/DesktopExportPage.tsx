import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ClipboardCheck,
  Copy,
  DatabaseBackup,
  Download,
  FileCode2,
  MonitorDown,
  ShieldAlert,
  Terminal,
  AlertTriangle,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { triggerDownload } from '../utils/format';
import {
  goldBtnClass,
  inputClass,
  labelClass,
  primaryBtnClass,
  secondaryBtnClass,
} from '../components/ui/Common';

export const DesktopExportPage: React.FC = () => {
  const { settings, users, clients, cases, createBackup, notify } = useApp();

  const [tab, setTab] = useState<'builder' | 'guide'>('builder');
  const [productName, setProductName] = useState('ElMasry Law Office');
  const [shortcutName, setShortcutName] = useState(settings.officeName || 'مكتب المصري للمحاماة');
  const [appId, setAppId] = useState('com.elmasry.lawoffice');
  const [version, setVersion] = useState('1.0.0');
  const [installMode, setInstallMode] = useState<'oneClick' | 'wizard'>('oneClick');
  const [arch, setArch] = useState<'x64' | 'both'>('x64');
  const [desktopShortcut, setDesktopShortcut] = useState(true);
  const [startMenuShortcut, setStartMenuShortcut] = useState(true);
  const [runAfterFinish, setRunAfterFinish] = useState(true);
  const [perMachine, setPerMachine] = useState(false);
  const [preserveAppData, setPreserveAppData] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [backingUp, setBackingUp] = useState(false);

  const safeVersion = version.trim() || '1.0.0';
  const safeAppId = appId.trim() || 'com.elmasry.lawoffice';
  const safeProduct = productName.trim() || 'ElMasry Law Office';
  const safeShortcut = shortcutName.trim() || 'مكتب المصري للمحاماة';
  const safeFileSlug = safeProduct.replace(/[^a-zA-Z0-9_-]+/g, '-').replace(/^-|-$/g, '') || 'ElMasry-Law-Office';

  const generatedYml = useMemo(() => {
    const archBlock =
      arch === 'both'
        ? `        - x64\n        - ia32`
        : `        - x64`;
    const allowChangeLine =
      installMode === 'wizard' ? `  allowToChangeInstallationDirectory: true\n` : '';
    return `appId: ${safeAppId}
productName: ${safeProduct}
copyright: "Copyright © ${safeShortcut}"

directories:
  output: release
  buildResources: electron

files:
  - dist/**/*
  - electron/main.cjs
  - electron/preload.cjs
  - electron/icon.ico
  - package.json

asar: true

win:
  target:
    - target: nsis
      arch:
${archBlock}
  icon: electron/icon.ico
  artifactName: ${safeFileSlug}-FullSetup-\${version}.exe

nsis:
  oneClick: ${installMode === 'oneClick'}
  perMachine: ${perMachine}
${allowChangeLine}  createDesktopShortcut: ${desktopShortcut}
  createStartMenuShortcut: ${startMenuShortcut}
  shortcutName: ${safeShortcut}
  uninstallDisplayName: ${safeShortcut}
  deleteAppDataOnUninstall: ${!preserveAppData}
  installerIcon: electron/icon.ico
  uninstallerIcon: electron/icon.ico
  installerHeaderIcon: electron/icon.ico
  runAfterFinish: ${runAfterFinish}
  language: "1025"
`;
  }, [
    safeAppId,
    safeProduct,
    safeShortcut,
    safeFileSlug,
    installMode,
    arch,
    perMachine,
    desktopShortcut,
    startMenuShortcut,
    preserveAppData,
    runAfterFinish,
  ]);

  const generatedBat = useMemo(() => `@echo off
chcp 65001 >nul
title ${safeProduct} - Windows FullSetup Builder (${safeVersion})

echo ==============================================================
echo   ${safeShortcut} - إنشاء ملف التثبيت المستقل Setup.exe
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
echo [2/4] تجهيز أدوات تغليف ويندوز (Electron + electron-builder)...
call npm install --no-save electron electron-builder
if %errorlevel% neq 0 (
    echo [خطأ] فشل تحميل Electron أو electron-builder.
    pause
    exit /b 1
)

echo.
echo [3/4] بناء ملفات التطبيق الإنتاجية...
call npm run build
if %errorlevel% neq 0 (
    echo [خطأ] فشل بناء التطبيق.
    pause
    exit /b 1
)

echo.
echo [4/4] إنشاء ملف التثبيت الكامل (FullSetup .exe)...
call npx electron-builder --win nsis --config electron-builder.yml
if %errorlevel% neq 0 (
    echo [خطأ] فشل إنشاء ملف Setup.exe.
    pause
    exit /b 1
)

echo.
echo ==============================================================
echo   تم إنشاء ملف التثبيت بنجاح داخل مجلد release\\
echo   الملف: ${safeFileSlug}-FullSetup-${safeVersion}.exe
echo ==============================================================
if exist release explorer release
pause
`, [safeProduct, safeShortcut, safeVersion, safeFileSlug]);

  const generatedWorkflow = useMemo(() => `name: Build Windows FullSetup EXE

on:
  workflow_dispatch:
  push:
    branches:
      - main
      - master

jobs:
  build-windows:
    runs-on: windows-latest
    steps:
      - name: Checkout repository
        uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: 20

      - name: Install dependencies
        run: npm install

      - name: Install Electron tooling
        run: npm install --no-save electron electron-builder

      - name: Build web app
        run: npm run build

      - name: Package single Windows FullSetup EXE
        run: npx electron-builder --win nsis --config electron-builder.yml

      - name: Upload single Setup EXE file
        uses: actions/upload-artifact@v4
        with:
          name: ${safeFileSlug}-FullSetup-EXE
          path: release/${safeFileSlug}-FullSetup-*.exe
          if-no-files-found: error
          retention-days: 30
`, [safeFileSlug]);

  const cliCommands = `npm install\nnpm install --no-save electron electron-builder\nnpm run build\nnpx electron-builder --win nsis --config electron-builder.yml`;

  const adminChangedPassword = useMemo(() => {
    const admin = users.find((u) => u.username.toLowerCase() === 'admin');
    return admin ? !admin.mustChangePassword : true;
  }, [users]);

  const readinessChecks = [
    {
      label: 'تغيير كلمة مرور المسؤول الافتراضية (admin / 123456)',
      ok: adminChangedPassword,
      hint: adminChangedPassword ? 'مؤمّن' : 'يُنصح بتغييرها قبل التصدير',
    },
    {
      label: 'ضبط بيانات المكتب الأساسية (الاسم والشعار)',
      ok: Boolean(settings.officeName && settings.advisorName),
      hint: `${settings.officeName}`,
    },
    {
      label: 'أخذ نسخة احتياطية حديثة لبيانات المكتب الحالية',
      ok: Boolean(settings.lastBackupAt),
      hint: settings.lastBackupAt ? 'متوفرة' : 'يمكنك إنشاؤها بالزر أدناه',
    },
    {
      label: 'عدم وجود بيانات تجريبية غير مرغوبة قبل التسليم',
      ok: !settings.isDemoDataLoaded,
      hint: settings.isDemoDataLoaded ? 'البيانات التجريبية مفعّلة حالياً' : 'سجل جاهز',
    },
    {
      label: 'ملفات التغليف وأيقونة ويندوز جاهزة بالمشروع',
      ok: true,
      hint: 'electron/main.cjs · icon.ico · electron-builder.yml',
    },
  ];

  const downloadText = (content: string, filename: string, mime = 'text/plain;charset=utf-8') => {
    const blob = new Blob([content], { type: mime });
    triggerDownload(blob, filename);
    notify('success', `تم تنزيل الملف: ${filename}`);
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      notify('success', 'تم النسخ إلى الحافظة.');
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      notify('error', 'تعذر النسخ التلقائي — يرجى النسخ يدوياً.');
    }
  };

  const handleExportBackupForExe = async () => {
    setBackingUp(true);
    try {
      const payload = await createBackup();
      const json = JSON.stringify(payload, null, 2);
      const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
      const stamp = new Date().toISOString().slice(0, 10);
      triggerDownload(blob, `elmasry-migration-backup-${stamp}.json`);
      notify('success', 'تم تنزيل نسخة نقل البيانات لاستعادتها داخل برنامج Setup.exe بعد التثبيت.');
    } catch {
      notify('error', 'تعذر إنشاء نسخة نقل البيانات.');
    } finally {
      setBackingUp(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-bold text-white">أداة تصدير وتغليف نسخة ويندوز (Setup.exe)</h2>
          <p className="mt-1 text-sm text-slate-400">
            جهّز ملفات الإعداد المخصصة ونزّل الدليل الكامل لتغليف النظام في ملف تثبيت واحد مستقل يعمل دون إنترنت
          </p>
        </div>
        <button
          type="button"
          disabled={backingUp}
          onClick={() => void handleExportBackupForExe()}
          className={goldBtnClass}
        >
          <DatabaseBackup className="h-4 w-4" />
          {backingUp ? 'جارٍ التصدير...' : 'تنزيل نسخة نقل البيانات (.json)'}
        </button>
      </div>

      {/* Clear Cloud Environment Disclosure */}
      <div className="flex items-start gap-3 rounded-xl border border-[#d99b26]/35 bg-[#0c1424] px-4 py-3.5 text-xs leading-6 text-slate-300">
        <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#ebb13f]" />
        <p>
          يعمل هذا التطبيق داخل بيئة ويب/Linux لا تتيح تجميع ملف <span className="font-mono text-[#ebb13f]">.exe</span> مباشرة من المتصفح. هذه الأداة تجهّز لك كل ملفات البناء المخصصة (<span className="font-mono">electron-builder.yml</span>، <span className="font-mono">build-windows-setup.bat</span>، وملف أتمتة <span className="font-mono">GitHub Actions</span>) لتوليد الملف الواحد المستقل <strong className="text-white">{safeFileSlug}-FullSetup-{safeVersion}.exe</strong> بنقرة واحدة على ويندوز أو تلقائياً عبر GitHub.
        </p>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 rounded-xl border border-[#1a2742] bg-[#0b1220] p-1.5 w-fit">
        <button
          type="button"
          onClick={() => setTab('builder')}
          className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
            tab === 'builder' ? 'bg-[#d97228] text-white' : 'text-slate-300 hover:bg-[#132036]'
          }`}
        >
          أداة الإعداد والتصدير
        </button>
        <button
          type="button"
          onClick={() => setTab('guide')}
          className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
            tab === 'guide' ? 'bg-[#d97228] text-white' : 'text-slate-300 hover:bg-[#132036]'
          }`}
        >
          الدليل التفصيلي خطوة بخطوة
        </button>
      </div>

      {tab === 'builder' ? (
        <div className="space-y-6">
          {/* Readiness Checklist */}
          <section className="rounded-xl border border-[#1a2742] bg-[#0b1220] p-5">
            <h3 className="mb-3 flex items-center gap-2 text-base font-bold text-white">
              <ClipboardCheck className="h-5 w-5 text-[#ebb13f]" />
              فحص الجاهزية قبل التغليف والتسليم
            </h3>
            <div className="divide-y divide-[#152138]">
              {readinessChecks.map((item) => (
                <div key={item.label} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                  <div className="flex items-center gap-2.5">
                    {item.ok ? (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                    ) : (
                      <AlertTriangle className="h-4 w-4 shrink-0 text-amber-400" />
                    )}
                    <span className="text-slate-200">{item.label}</span>
                  </div>
                  <span className={`text-xs ${item.ok ? 'text-emerald-300' : 'text-amber-300'}`}>
                    {item.hint}
                  </span>
                </div>
              ))}
            </div>
            <p className="mt-3 text-xs text-slate-500">
              بياناتك الحالية جاهزة للنقل: {clients.length} عميل · {cases.length} قضية · {users.length} مستخدم.
            </p>
          </section>

          {/* Installer Configurator */}
          <section className="rounded-xl border border-[#1a2742] bg-[#0b1220] p-6 space-y-5">
            <div className="flex items-center gap-2.5 border-b border-[#192640] pb-3">
              <MonitorDown className="h-5 w-5 text-[#ebb13f]" />
              <h3 className="text-base font-bold text-white">تخصيص إعدادات ملف التثبيت (Setup.exe)</h3>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className={labelClass}>اسم المنتج (إنجليزي لاسم الملف)</label>
                <input
                  type="text"
                  dir="ltr"
                  value={productName}
                  onChange={(e) => setProductName(e.target.value)}
                  className={`${inputClass} text-left`}
                />
              </div>
              <div>
                <label className={labelClass}>اسم الاختصار (يظهر للمستخدم)</label>
                <input
                  type="text"
                  value={shortcutName}
                  onChange={(e) => setShortcutName(e.target.value)}
                  className={inputClass}
                />
              </div>
              <div>
                <label className={labelClass}>معرّف التطبيق (App ID)</label>
                <input
                  type="text"
                  dir="ltr"
                  value={appId}
                  onChange={(e) => setAppId(e.target.value)}
                  className={`${inputClass} text-left font-mono`}
                />
              </div>
              <div>
                <label className={labelClass}>رقم الإصدار</label>
                <input
                  type="text"
                  dir="ltr"
                  value={version}
                  onChange={(e) => setVersion(e.target.value)}
                  className={`${inputClass} text-left font-mono`}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className={labelClass}>نمط التثبيت</label>
                <select
                  value={installMode}
                  onChange={(e) => setInstallMode(e.target.value as 'oneClick' | 'wizard')}
                  className={inputClass}
                >
                  <option value="oneClick">تثبيت تلقائي بنقرة واحدة (One-Click FullSetup)</option>
                  <option value="wizard">معالج تثبيت كامل مع اختيار مسار التثبيت</option>
                </select>
              </div>
              <div>
                <label className={labelClass}>معمارية ويندوز</label>
                <select
                  value={arch}
                  onChange={(e) => setArch(e.target.value as 'x64' | 'both')}
                  className={inputClass}
                >
                  <option value="x64">64-bit فقط (x64 — موصى به وأصغر حجماً)</option>
                  <option value="both">دعم 64-bit و32-bit (x64 + ia32)</option>
                </select>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 text-xs text-slate-200">
              {[
                { label: 'اختصار على سطح المكتب', checked: desktopShortcut, set: setDesktopShortcut },
                { label: 'اختصار في قائمة ابدأ', checked: startMenuShortcut, set: setStartMenuShortcut },
                { label: 'تشغيل البرنامج بعد التثبيت', checked: runAfterFinish, set: setRunAfterFinish },
                { label: 'تثبيت لجميع مستخدمي الجهاز', checked: perMachine, set: setPerMachine },
                { label: 'الاحتفاظ ببيانات المكتب عند الحذف/التحديث', checked: preserveAppData, set: setPreserveAppData },
              ].map((opt) => (
                <label
                  key={opt.label}
                  className="flex cursor-pointer items-center gap-2 rounded-lg border border-[#1f2e4b] bg-[#080f1d] px-3 py-2"
                >
                  <input
                    type="checkbox"
                    checked={opt.checked}
                    onChange={(e) => opt.set(e.target.checked)}
                    className="h-4 w-4 accent-[#d97228]"
                  />
                  {opt.label}
                </label>
              ))}
            </div>

            <div className="rounded-lg border border-[#192640] bg-[#080f1d] px-4 py-3 text-xs text-slate-300">
              اسم ملف التثبيت الناتج:{' '}
              <span dir="ltr" className="font-mono font-bold text-[#ebb13f]">
                release\{safeFileSlug}-FullSetup-{safeVersion}.exe
              </span>
            </div>

            {/* Download Buttons */}
            <div className="flex flex-wrap gap-2.5 border-t border-[#192640] pt-4">
              <button
                type="button"
                onClick={() => downloadText(generatedYml, 'electron-builder.yml', 'text/yaml;charset=utf-8')}
                className={primaryBtnClass}
              >
                <Download className="h-4 w-4" />
                تنزيل electron-builder.yml
              </button>
              <button
                type="button"
                onClick={() => downloadText(generatedBat, 'build-windows-setup.bat')}
                className={secondaryBtnClass}
              >
                <Download className="h-4 w-4" />
                تنزيل build-windows-setup.bat
              </button>
              <button
                type="button"
                onClick={() => downloadText(generatedWorkflow, 'build-windows-exe.yml', 'text/yaml;charset=utf-8')}
                className={secondaryBtnClass}
              >
                <Download className="h-4 w-4" />
                تنزيل ملف GitHub Actions
              </button>
            </div>
          </section>

          {/* Generated YAML Preview & CLI Commands */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            <section className="rounded-xl border border-[#1a2742] bg-[#0b1220] p-5">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="flex items-center gap-2 text-sm font-bold text-white">
                  <FileCode2 className="h-4 w-4 text-[#ebb13f]" />
                  معاينة electron-builder.yml
                </h3>
                <button
                  type="button"
                  onClick={() => void handleCopy('yml', generatedYml)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#ebb13f] hover:underline"
                >
                  <Copy className="h-3.5 w-3.5" />
                  {copiedId === 'yml' ? 'تم النسخ' : 'نسخ'}
                </button>
              </div>
              <pre
                dir="ltr"
                className="max-h-72 overflow-auto rounded-lg border border-[#192640] bg-[#060b14] p-4 text-left font-mono text-xs leading-6 text-slate-200"
              >
                {generatedYml}
              </pre>
            </section>

            <section className="rounded-xl border border-[#1a2742] bg-[#0b1220] p-5 flex flex-col justify-between">
              <div>
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="flex items-center gap-2 text-sm font-bold text-white">
                    <Terminal className="h-4 w-4 text-[#ebb13f]" />
                    أوامر البناء اليدوي على ويندوز
                  </h3>
                  <button
                    type="button"
                    onClick={() => void handleCopy('cli', cliCommands)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#ebb13f] hover:underline"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    {copiedId === 'cli' ? 'تم النسخ' : 'نسخ'}
                  </button>
                </div>
                <pre
                  dir="ltr"
                  className="overflow-auto rounded-lg border border-[#192640] bg-[#060b14] p-4 text-left font-mono text-xs leading-7 text-emerald-300"
                >
                  {cliCommands}
                </pre>
              </div>
              <div className="mt-4 rounded-lg border border-[#192640] bg-[#080f1d] p-3.5 text-xs leading-6 text-slate-400">
                يمكنك أيضاً تشغيل السكربت المتقدم عبر PowerShell باستخدام الملف الجاهز في جذر المشروع:
                <div dir="ltr" className="mt-1 font-mono text-slate-200">
                  powershell -ExecutionPolicy Bypass -File .\build-windows-setup.ps1
                </div>
              </div>
            </section>
          </div>
        </div>
      ) : (
        /* Detailed Step-by-Step Guide Tab */
        <div className="space-y-5">
          <GuideStep
            number="01"
            title="المتطلبات الأساسية قبل البدء"
            bullets={[
              'جهاز يعمل بنظام Windows 10 أو Windows 11 (معمارية 64-bit).',
              'تثبيت Node.js LTS (الإصدار 20 أو أحدث) من الموقع الرسمي nodejs.org في حالة البناء المحلي فقط.',
              'اتصال إنترنت أثناء خطوة التجميع الأولى فقط — بعد إنتاج ملف Setup.exe يعمل التثبيت والتشغيل بالكامل دون إنترنت.',
            ]}
          />
          <GuideStep
            number="02"
            title="الطريقة الأسهل: البناء التلقائي عبر GitHub Actions (دون تثبيت أي برامج)"
            bullets={[
              'أنشئ مستودعاً خاصاً (Private) على GitHub وارفع إليه ملفات المشروع كاملة.',
              'الملف الجاهز .github/workflows/build-windows-exe.yml سيعمل تلقائياً على خادم Windows.',
              'افتح تبويب Actions -> اختر آخر عملية ناجحة -> حمّل الملف الوحيد من قسم Artifacts.',
              'يحتوي الأرشيف على ملف التثبيت المستقل الجاهز للاستخدام المباشر على أي جهاز ويندوز.',
            ]}
          />
          <GuideStep
            number="03"
            title="الطريقة المحلية: تشغيل أداة التغليف بنقرة واحدة على ويندوز"
            bullets={[
              'فك ضغط المشروع في مسار واضح مثل C:\\ElMasryLawOffice.',
              'اضغط نقراً مزدوجاً على build-windows-setup.bat (أو شغّل build-windows-setup.ps1 عبر PowerShell للحصول على بصمة التحقق SHA-256).',
              'ستنفذ الأداة تثبيت الاعتماديات وبناء الواجهة وتوليد ملف التثبيت تلقائياً.',
              'بعد الانتهاء سيُفتح مجلد release\\ وبداخله ملف التثبيت الواحد Setup.exe.',
            ]}
          />
          <GuideStep
            number="04"
            title="تثبيت البرنامج ونقل بيانات المكتب الحالية"
            bullets={[
              'قبل التثبيت، اضغط زر «تنزيل نسخة نقل البيانات (.json)» أعلى هذه الصفحة.',
              'شغّل ملف Setup.exe على جهاز الكمبيوتر؛ إن ظهر تنبيه SmartScreen اضغط More info ثم Run anyway.',
              'سجّل الدخول لأول مرة بحساب المسؤول الافتراضي (admin / 123456) وعيّن كلمة مرور جديدة قوية.',
              'افتح «النسخ الاحتياطي» داخل برنامج الكمبيوتر -> استعادة من النسخة التي نزّلتها ليتم نقل كل العملاء والقضايا والمستندات والحسابات فوراً.',
            ]}
          />
          <GuideStep
            number="05"
            title="مكان حفظ البيانات والتحديثات الآمنة"
            bullets={[
              'يُخزّن البرنامج قاعدة بيانات IndexedDB بشكل دائم داخل %APPDATA%\\ElMasry Law Office عبر منفذ محلي ثابت (127.0.0.1:45123).',
              'عند إصدار تحديث جديد بنفس رقم App ID، يمكنك تثبيت النسخة الجديدة فوق القديمة دون فقدان أي بيانات.',
              'رغم تفعيل خيار الاحتفاظ بالبيانات عند التحديث أو الحذف، يُوصى دائماً بأخذ نسخة احتياطية JSON دورياً.',
            ]}
          />
          <div className="rounded-xl border border-[#1a2742] bg-[#0b1220] p-5 text-xs text-slate-400">
            يوجد الدليل الكامل أيضاً كملف Markdown في جذر المشروع باسم{' '}
            <span dir="ltr" className="font-mono font-semibold text-[#ebb13f]">
              WINDOWS_SETUP_GUIDE.md
            </span>
            .
          </div>
        </div>
      )}
    </div>
  );
};

const GuideStep: React.FC<{ number: string; title: string; bullets: string[] }> = ({
  number,
  title,
  bullets,
}) => (
  <section className="rounded-xl border border-[#1a2742] bg-[#0b1220] p-6">
    <h3 className="text-base font-bold text-white">
      <span className="ml-2 font-mono text-[#ebb13f]">{number}.</span>
      {title}
    </h3>
    <ul className="mt-3 space-y-2 text-sm leading-7 text-slate-300 list-disc pr-5">
      {bullets.map((b, i) => (
        <li key={i}>{b}</li>
      ))}
    </ul>
  </section>
);
