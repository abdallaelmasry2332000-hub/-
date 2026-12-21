import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  DatabaseBackup,
  Download,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { BackupValidationResult, validateBackupJson } from '../db/database';
import { formatDateTime, triggerDownload } from '../utils/format';
import {
  goldBtnClass,
  inputClass,
  labelClass,
  primaryBtnClass,
  secondaryBtnClass,
} from '../components/ui/Common';

export const BackupPage: React.FC = () => {
  const {
    clients,
    cases,
    hearings,
    documents,
    transactions,
    tasks,
    users,
    settings,
    createBackup,
    restoreBackup,
    saveSettings,
    notify,
  } = useApp();

  const [busy, setBusy] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);
  const [validation, setValidation] = useState<BackupValidationResult | null>(null);
  const [pendingFileName, setPendingFileName] = useState('');

  const handleDownloadBackup = async () => {
    setBusy(true);
    setStatusMessage(null);
    try {
      const payload = await createBackup();
      const json = JSON.stringify(payload, null, 2);
      const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
      const stamp = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-');
      triggerDownload(blob, `elmasry-law-backup-${stamp}.json`);
      setStatusMessage({
        kind: 'success',
        text: `تم إنشاء وتنزيل النسخة الاحتياطية الكاملة بنجاح (${payload.data.clients.length} عميل، ${payload.data.cases.length} قضية، ${payload.data.documents.length} مستند).`,
      });
      notify('success', 'تم تنزيل النسخة الاحتياطية على جهازك.');
    } catch {
      setStatusMessage({
        kind: 'error',
        text: 'حدث خطأ أثناء إنشاء النسخة الاحتياطية.',
      });
      notify('error', 'فشل إنشاء النسخة الاحتياطية.');
    } finally {
      setBusy(false);
    }
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setStatusMessage(null);
    setValidation(null);
    const file = e.target.files?.[0];
    if (!file) return;
    setPendingFileName(file.name);
    try {
      const text = await file.text();
      const result = await validateBackupJson(text);
      setValidation(result);
      if (!result.valid) {
        setStatusMessage({ kind: 'error', text: result.error || 'ملف النسخة الاحتياطية غير صالح.' });
      }
    } catch {
      setStatusMessage({ kind: 'error', text: 'تعذر قراءة الملف المختار.' });
    }
    e.target.value = '';
  };

  const handleConfirmRestore = async () => {
    if (!validation?.valid || !validation.payload) return;
    setBusy(true);
    setStatusMessage(null);
    try {
      await restoreBackup(validation.payload);
      setValidation(null);
      setPendingFileName('');
      setStatusMessage({
        kind: 'success',
        text: 'تمت استعادة كافة البيانات والعلاقات والمرفقات بنجاح بعد التحقق الكامل من سلامة النسخة.',
      });
    } catch {
      setStatusMessage({
        kind: 'error',
        text: 'فشلت عملية الاستعادة. بقيت بياناتك الحالية كما هي دون تغيير.',
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-white">النسخ الاحتياطي واستعادة البيانات</h2>
        <p className="mt-1 text-sm text-slate-400">
          حماية كاملة لبيانات العملاء، القضايا، الجلسات، المستندات، الحسابات، المهام، المستخدمين والإعدادات
        </p>
      </div>

      {/* Current DB Summary */}
      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4 lg:grid-cols-7">
        {[
          { label: 'العملاء', val: clients.length },
          { label: 'القضايا', val: cases.length },
          { label: 'الجلسات', val: hearings.length },
          { label: 'المستندات', val: documents.length },
          { label: 'الحسابات', val: transactions.length },
          { label: 'المهام', val: tasks.length },
          { label: 'المستخدمون', val: users.length },
        ].map((item) => (
          <div key={item.label} className="rounded-xl border border-[#1a2742] bg-[#0b1220] p-3.5 text-center">
            <p className="text-xs text-slate-400">{item.label}</p>
            <p className="mt-1 text-xl font-bold text-white tabular-nums">{item.val}</p>
          </div>
        ))}
      </div>

      {statusMessage && (
        <div
          className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm ${
            statusMessage.kind === 'success'
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
              : 'border-rose-500/40 bg-rose-500/10 text-rose-200'
          }`}
        >
          {statusMessage.kind === 'success' ? (
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-400" />
          ) : (
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
          )}
          <p>{statusMessage.text}</p>
        </div>
      )}

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        {/* Export Card */}
        <section className="rounded-xl border border-[#1a2742] bg-[#0b1220] p-6 space-y-5">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#d99b26]/15 text-[#ebb13f]">
              <DatabaseBackup className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white">إنشاء نسخة احتياطية كاملة</h3>
              <p className="mt-1 text-sm text-slate-400">
                يتم تصدير جميع الجداول والمستندات المرفوعة بصيغة JSON موقعة برمز تحقق (SHA-256 Checksum) لضمان سلامتها عند الاستعادة.
              </p>
            </div>
          </div>

          <div className="rounded-lg border border-[#192640] bg-[#080f1d] p-4 text-sm">
            <p className="text-xs text-slate-400">تاريخ آخر نسخة احتياطية</p>
            <p className="mt-1 font-bold text-[#ebb13f] tabular-nums">
              {settings.lastBackupAt ? formatDateTime(settings.lastBackupAt) : 'لم يتم إنشاء نسخة احتياطية بعد'}
            </p>
          </div>

          <button
            type="button"
            disabled={busy}
            onClick={() => void handleDownloadBackup()}
            className={`${goldBtnClass} w-full`}
          >
            <Download className="h-4 w-4" />
            {busy ? 'جارٍ تجهيز النسخة...' : 'إنشاء وتنزيل النسخة الاحتياطية الآن'}
          </button>

          {/* Auto backup reminder config */}
          <div className="border-t border-[#192640] pt-4 space-y-3">
            <label className="flex items-center gap-2.5 text-sm text-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.autoBackupEnabled}
                onChange={(e) => void saveSettings({ autoBackupEnabled: e.target.checked })}
                className="h-4 w-4 accent-[#d97228]"
              />
              تفعيل تذكير النسخ الاحتياطي التلقائي الدوري
            </label>
            {settings.autoBackupEnabled && (
              <div className="max-w-xs">
                <label className={labelClass}>كل كم يوم؟</label>
                <input
                  type="number"
                  min={1}
                  max={90}
                  value={settings.autoBackupIntervalDays}
                  onChange={(e) =>
                    void saveSettings({
                      autoBackupIntervalDays: Math.max(1, Number(e.target.value) || 7),
                    })
                  }
                  className={`${inputClass} font-mono`}
                />
              </div>
            )}
          </div>
        </section>

        {/* Restore Card */}
        <section className="rounded-xl border border-[#1a2742] bg-[#0b1220] p-6 space-y-5">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-[#d97228]/15 text-[#d97228]">
              <Upload className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white">استعادة البيانات من نسخة سابقة</h3>
              <p className="mt-1 text-sm text-slate-400">
                يتم فحص بنية الملف والتحقق من بصمة السلامة (Checksum) بالكامل قبل المساس بأي سجل حالي داخل قاعدة البيانات.
              </p>
            </div>
          </div>

          <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-[#2b4066] bg-[#080f1d] px-4 py-8 text-center transition-colors hover:border-[#d99b26]/60">
            <ShieldCheck className="mb-2 h-8 w-8 text-[#d99b26]" />
            <span className="text-sm font-semibold text-white">اختر ملف النسخة الاحتياطية (.json)</span>
            <span className="mt-1 text-xs text-slate-400">
              لن تُحذف البيانات الحالية قبل التأكد من صحة الملف بنسبة 100%
            </span>
            <input type="file" accept=".json,application/json" onChange={handleFileSelect} className="hidden" />
          </label>

          {validation?.valid && validation.counts && validation.payload && (
            <div className="space-y-4 rounded-xl border border-emerald-500/40 bg-emerald-500/8 p-4">
              <div>
                <p className="text-sm font-bold text-emerald-300">تم التحقق من سلامة الملف بنجاح ✓</p>
                <p className="mt-0.5 text-xs text-slate-300">
                  {pendingFileName} · صادر بتاريخ {formatDateTime(validation.payload.exportedAt)}
                </p>
              </div>
              <div className="grid grid-cols-3 gap-2 text-xs text-slate-200 tabular-nums">
                <span>العملاء: {validation.counts.clients}</span>
                <span>القضايا: {validation.counts.cases}</span>
                <span>الجلسات: {validation.counts.hearings}</span>
                <span>المستندات: {validation.counts.documents}</span>
                <span>الحسابات: {validation.counts.transactions}</span>
                <span>المهام: {validation.counts.tasks}</span>
              </div>
              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setValidation(null);
                    setPendingFileName('');
                  }}
                  className={secondaryBtnClass}
                >
                  إلغاء
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleConfirmRestore()}
                  className={primaryBtnClass}
                >
                  تأكيد الاستعادة الكاملة
                </button>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
