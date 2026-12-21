import React, { useState } from 'react';
import { Database, Save, ShieldAlert, Trash2 } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { readFileAsDataUrl } from '../utils/format';
import {
  BrandCrest,
  ConfirmDialog,
  goldBtnClass,
  inputClass,
  labelClass,
  PWAInstallButton,
  secondaryBtnClass,
} from '../components/ui/Common';

export const SettingsPage: React.FC = () => {
  const { settings, saveSettings, loadDemo, clearData } = useApp();

  const [officeName, setOfficeName] = useState(settings.officeName);
  const [advisorName, setAdvisorName] = useState(settings.advisorName);
  const [advisorTitle, setAdvisorTitle] = useState(settings.advisorTitle);
  const [tagline, setTagline] = useState(settings.tagline);
  const [address, setAddress] = useState(settings.address);
  const [phone, setPhone] = useState(settings.phone);
  const [email, setEmail] = useState(settings.email);
  const [logoDataUrl, setLogoDataUrl] = useState(settings.logoDataUrl);
  const [currency, setCurrency] = useState(settings.currency);
  const [dateFormat, setDateFormat] = useState<'ar-EG' | 'iso'>(settings.dateFormat);
  const [alertDays, setAlertDays] = useState<number[]>(settings.alertDays);
  const [printFooter, setPrintFooter] = useState(settings.printFooter);
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);

  const handleLogoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !file.type.startsWith('image/')) return;
    const url = await readFileAsDataUrl(file);
    setLogoDataUrl(url);
  };

  const toggleAlertDay = (day: number) => {
    setAlertDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day].sort((a, b) => b - a)
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await saveSettings({
      officeName: officeName.trim(),
      advisorName: advisorName.trim(),
      advisorTitle: advisorTitle.trim(),
      tagline: tagline.trim(),
      address: address.trim(),
      phone: phone.trim(),
      email: email.trim(),
      logoDataUrl,
      currency,
      dateFormat,
      alertDays,
      printFooter: printFooter.trim(),
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-white">الإعدادات العامة للمكتب</h2>
          <p className="mt-1 text-sm text-slate-400">
            تخصيص بيانات المكتب، الشعار، العملة، تنسيق التاريخ، التنبيهات، وإعدادات الطباعة
          </p>
        </div>
        <PWAInstallButton />
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        <section className="rounded-xl border border-[#1a2742] bg-[#0b1220] p-6 space-y-5">
          <h3 className="border-b border-[#192640] pb-2 text-base font-bold text-white">
            الهوية والبيانات الأساسية
          </h3>
          <div className="flex flex-col gap-5 sm:flex-row sm:items-center">
            <BrandCrest logoUrl={logoDataUrl} size="lg" />
            <div>
              <label className={labelClass}>شعار المكتب</label>
              <input
                type="file"
                accept="image/*"
                onChange={handleLogoUpload}
                className="text-xs text-slate-300 file:ml-3 file:rounded-lg file:border-0 file:bg-[#1a2742] file:px-3 file:py-2 file:text-xs file:font-semibold file:text-slate-100 hover:file:bg-[#243657]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className={labelClass}>اسم المكتب</label>
              <input type="text" value={officeName} onChange={(e) => setOfficeName(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>اسم المسؤول</label>
              <input type="text" value={advisorName} onChange={(e) => setAdvisorName(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>الصفة المهنية</label>
              <input type="text" value={advisorTitle} onChange={(e) => setAdvisorTitle(e.target.value)} className={inputClass} />
            </div>
            <div>
              <label className={labelClass}>رقم الهاتف</label>
              <input type="text" dir="ltr" value={phone} onChange={(e) => setPhone(e.target.value)} className={`${inputClass} text-left font-mono`} />
            </div>
            <div>
              <label className={labelClass}>البريد الإلكتروني</label>
              <input type="email" dir="ltr" value={email} onChange={(e) => setEmail(e.target.value)} className={`${inputClass} text-left`} />
            </div>
            <div>
              <label className={labelClass}>عنوان المكتب</label>
              <input type="text" value={address} onChange={(e) => setAddress(e.target.value)} className={inputClass} />
            </div>
            <div className="sm:col-span-2">
              <label className={labelClass}>العبارة التعريفية بشاشة الدخول</label>
              <input type="text" value={tagline} onChange={(e) => setTagline(e.target.value)} className={inputClass} />
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-[#1a2742] bg-[#0b1220] p-6 space-y-5">
          <h3 className="border-b border-[#192640] pb-2 text-base font-bold text-white">
            العملة، التاريخ، التنبيهات، والطباعة
          </h3>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className={labelClass}>العملة الافتراضية</label>
              <select value={currency} onChange={(e) => setCurrency(e.target.value)} className={inputClass}>
                <option value="EGP">الجنيه المصري (EGP)</option>
                <option value="USD">الدولار الأمريكي (USD)</option>
                <option value="SAR">الريال السعودي (SAR)</option>
              </select>
            </div>
            <div>
              <label className={labelClass}>تنسيق التاريخ</label>
              <select
                value={dateFormat}
                onChange={(e) => setDateFormat(e.target.value as 'ar-EG' | 'iso')}
                className={inputClass}
              >
                <option value="ar-EG">عربي تفصيلي (مثال: 21 ديسمبر 2026)</option>
                <option value="iso">رقمي قياسي (YYYY-MM-DD)</option>
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className={labelClass}>مواعيد تنبيهات الجلسات التلقائية</label>
              <div className="flex flex-wrap gap-3 text-xs text-slate-200">
                {[
                  { d: 7, label: 'قبل الجلسة بـ 7 أيام' },
                  { d: 3, label: 'قبل الجلسة بـ 3 أيام' },
                  { d: 1, label: 'قبل الجلسة بيوم' },
                  { d: 0, label: 'في يوم الجلسة' },
                ].map((opt) => (
                  <label
                    key={opt.d}
                    className="flex items-center gap-2 rounded-lg border border-[#1f2e4b] bg-[#080f1d] px-3 py-2 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={alertDays.includes(opt.d)}
                      onChange={() => toggleAlertDay(opt.d)}
                      className="h-4 w-4 accent-[#d97228]"
                    />
                    {opt.label}
                  </label>
                ))}
              </div>
            </div>
            <div className="sm:col-span-2">
              <label className={labelClass}>تذييل التقارير والمطبوعات</label>
              <input
                type="text"
                value={printFooter}
                onChange={(e) => setPrintFooter(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          <div className="flex justify-end border-t border-[#192640] pt-4">
            <button type="submit" className={goldBtnClass}>
              <Save className="h-4 w-4" />
              حفظ الإعدادات
            </button>
          </div>
        </section>
      </form>

      {/* Optional Demo Data & Reset Section */}
      <section className="rounded-xl border border-[#1a2742] bg-[#0b1220] p-6 space-y-4">
        <h3 className="flex items-center gap-2 text-base font-bold text-white">
          <Database className="h-4 w-4 text-[#ebb13f]" />
          إدارة البيانات التجريبية للاختبار
        </h3>
        <p className="text-sm text-slate-400">
          البيانات التجريبية منفصلة تماماً عن الاستخدام الفعلي. يمكنك تحميلها لاختبار التقارير والجلسات أو تفريغ كافة سجلات العمل للبدء بسجل نظيف.
        </p>
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={() => void loadDemo()} className={secondaryBtnClass}>
            تحميل بيانات تجريبية للاختبار
          </button>
          <button
            type="button"
            onClick={() => setClearConfirmOpen(true)}
            className="inline-flex items-center gap-2 rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-sm font-semibold text-rose-300 hover:bg-rose-500/20"
          >
            <Trash2 className="h-4 w-4" />
            تفريغ سجلات العمل (الاحتفاظ بالمستخدمين)
          </button>
        </div>
      </section>

      {/* Transparent Local DB Security Disclosure */}
      <section className="flex items-start gap-3 rounded-xl border border-[#1a2742] bg-[#09101d] p-5 text-xs leading-6 text-slate-400">
        <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#d99b26]" />
        <div>
          <p className="font-bold text-slate-200">ملاحظة الأمان والخصوصية</p>
          <p className="mt-1">
            تُحفظ كافة بيانات هذا النظام محلياً داخل قاعدة بيانات IndexedDB في متصفحك لتوفير عمل سريع ودائم دون إنترنت. لا تمثل شاشة تسجيل الدخول المحلية بديلاً عن التشفير السحابي أو حماية نظام التشغيل؛ لذا يُوصى بتأمين جهاز الكمبيوتر/الهاتف بكلمة مرور وإنشاء نسخ احتياطية دورية وحفظها في مكان آمن.
          </p>
        </div>
      </section>

      <ConfirmDialog
        open={clearConfirmOpen}
        onClose={() => setClearConfirmOpen(false)}
        onConfirm={() => void clearData()}
        title="تأكيد تفريغ سجلات العمل"
        message="سيتم حذف جميع العملاء والقضايا والجلسات والمستندات والحسابات والمهام، مع الاحتفاظ بحسابات المستخدمين والإعدادات العامة. يُنصح بأخذ نسخة احتياطية أولاً."
        confirmLabel="نعم، تفريغ السجلات"
      />
    </div>
  );
};
