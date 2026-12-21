import React, { useState } from 'react';
import { Eye, EyeOff, KeyRound, Lock, ShieldAlert, User as UserIcon } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { LOGIN_BACKDROP_URL } from '../utils/constants';
import { BrandCrest, inputClass, labelClass, PWAInstallButton } from '../components/ui/Common';

export const LoginPage: React.FC = () => {
  const { login, settings } = useApp();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!username.trim() || !password) {
      setError('يرجى إدخال اسم المستخدم وكلمة المرور.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await login(username, password);
      if (!res.ok) {
        setError(res.error || 'تعذر تسجيل الدخول.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleDevQuickLogin = async () => {
    setError('');
    setUsername('admin');
    setPassword('123456');
    setSubmitting(true);
    try {
      const res = await login('admin', '123456');
      if (!res.ok) {
        setError(res.error || 'تم تغيير كلمة مرور المسؤول الافتراضية بالفعل.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="grid min-h-screen grid-cols-1 bg-[#060b14] text-slate-100 lg:grid-cols-12">
      {/* Right Visual Identity Panel (RTL start) */}
      <div className="relative flex flex-col justify-between overflow-hidden border-b border-[#192640] px-8 py-10 lg:col-span-6 lg:border-b-0 lg:border-l lg:px-14 lg:py-12">
        <img
          src={LOGIN_BACKDROP_URL}
          alt="مقر مكتب المصري للمحاماة"
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover opacity-35"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#060b14] via-[#060b14]/75 to-[#060b14]/80" />

        <div className="relative z-10 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <BrandCrest logoUrl={settings.logoDataUrl} size="sm" />
            <span className="text-sm font-semibold text-[#ebb13f]">{settings.officeName}</span>
          </div>
          <PWAInstallButton compact />
        </div>

        <div className="relative z-10 my-10 max-w-xl lg:my-0">
          <BrandCrest logoUrl={settings.logoDataUrl} size="xl" className="mb-6 shadow-2xl" />
          <h1 className="text-3xl font-extrabold leading-tight text-white [text-wrap:balance] sm:text-4xl">
            {settings.officeName}
          </h1>
          <p className="mt-2 text-base font-medium text-[#ebb13f]">
            {settings.advisorName} · {settings.advisorTitle}
          </p>
          <p className="mt-5 text-base leading-8 text-slate-300">
            {settings.tagline}
          </p>

          <div className="mt-8 grid grid-cols-3 gap-6 border-t border-[#d99b26]/25 pt-6 text-sm">
            <div>
              <p className="font-bold text-white">ملفات القضايا</p>
              <p className="mt-1 text-xs text-slate-400">خط زمني وجلسات</p>
            </div>
            <div>
              <p className="font-bold text-white">الأرشيف والحسابات</p>
              <p className="mt-1 text-xs text-slate-400">إيصالات وكشوف عملاء</p>
            </div>
            <div>
              <p className="font-bold text-white">يعمل دون إنترنت</p>
              <p className="mt-1 text-xs text-slate-400">نسخ احتياطي فوري</p>
            </div>
          </div>
        </div>

        <div className="relative z-10 text-xs text-slate-400">
          Egyptian Law Office Management · نظام الإدارة القانونية المتكامل
        </div>
      </div>

      {/* Left Login Form Panel */}
      <div className="flex flex-col items-center justify-center px-6 py-12 lg:col-span-6 lg:px-14">
        <div className="w-full max-w-md">
          <div className="rounded-2xl border border-[#1a2742] bg-[#0b1220] p-8 shadow-2xl">
            <div className="mb-7">
              <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-lg bg-[#d99b26]/12 text-[#ebb13f]">
                <Lock className="h-5 w-5" />
              </div>
              <h2 className="text-2xl font-bold text-white">تسجيل الدخول</h2>
              <p className="mt-1.5 text-sm text-slate-400">
                أدخل بيانات حسابك للوصول إلى لوحة إدارة المكتب
              </p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5" noValidate>
              <div>
                <label htmlFor="login-username" className={labelClass}>
                  اسم المستخدم
                </label>
                <div className="relative">
                  <UserIcon className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <input
                    id="login-username"
                    type="text"
                    dir="ltr"
                    autoComplete="username"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="admin"
                    className={`${inputClass} pr-10 text-left`}
                    required
                  />
                </div>
              </div>

              <div>
                <label htmlFor="login-password" className={labelClass}>
                  كلمة المرور
                </label>
                <div className="relative">
                  <KeyRound className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    dir="ltr"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••"
                    className={`${inputClass} pl-11 pr-10 text-left`}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 transition-colors hover:text-[#ebb13f]"
                    aria-label={showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {error && (
                <div
                  role="alert"
                  className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-300"
                >
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-lg bg-[#d97228] px-4 py-3 text-sm font-bold text-white transition-colors hover:bg-[#c05d18] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ebb13f] disabled:opacity-60"
              >
                {submitting ? 'جارٍ التحقق...' : 'تسجيل الدخول'}
              </button>
            </form>

            {import.meta.env.DEV && (
              <div className="mt-5 border-t border-[#192640] pt-5">
                <button
                  type="button"
                  onClick={handleDevQuickLogin}
                  disabled={submitting}
                  className="w-full rounded-lg border border-[#d99b26]/40 bg-[#d99b26]/10 px-4 py-2.5 text-sm font-semibold text-[#ebb13f] transition-colors hover:bg-[#d99b26]/20"
                >
                  دخول سريع للمسؤول (وضع التطوير فقط)
                </button>
                <p className="mt-2 text-center text-xs text-slate-500">
                  الحساب الافتراضي: <span dir="ltr" className="font-mono text-slate-400">admin / 123456</span>
                </p>
              </div>
            )}
          </div>

          {/* Transparent security notice for local IndexedDB storage */}
          <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#1a2742] bg-[#09101d] px-4 py-3 text-xs leading-6 text-slate-400">
            <ShieldAlert className="mt-1 h-4 w-4 shrink-0 text-[#d99b26]" />
            <p>
              تنبيه أمني: يعمل هذا النظام حالياً بقاعدة بيانات محلية (IndexedDB) داخل المتصفح لدعم العمل دون إنترنت. لحماية البيانات الحساسة يُنصح بتأمين الجهاز بكلمة مرور، وتغيير كلمة مرور المسؤول الافتراضية فوراً، وأخذ نسخ احتياطية دورية منتظمة.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
