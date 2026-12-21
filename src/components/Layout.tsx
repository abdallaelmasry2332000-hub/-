import React, { useMemo, useState } from 'react';
import {
  Bell,
  Briefcase,
  CalendarDays,
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  DatabaseBackup,
  FileBarChart2,
  FolderArchive,
  LayoutDashboard,
  LogOut,
  Menu,
  MonitorDown,
  Settings,
  ShieldCheck,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { AppPage, PermissionKey } from '../types';
import { USER_ROLE_LABELS } from '../utils/constants';
import { daysUntil, formatDate, getHearingAlertLabel, todayISO } from '../utils/format';
import { BrandCrest, inputClass, labelClass, Modal, OfflineIndicator, PWAInstallButton } from './ui/Common';

interface NavItem {
  id: AppPage;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  permission?: PermissionKey;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'dashboard', label: 'لوحة التحكم', icon: LayoutDashboard },
  { id: 'clients', label: 'العملاء', icon: Users, permission: 'clients_view' },
  { id: 'cases', label: 'القضايا', icon: Briefcase, permission: 'cases_view' },
  { id: 'hearings', label: 'الجلسات والتقويم', icon: CalendarDays, permission: 'cases_view' },
  { id: 'documents', label: 'المستندات والأرشيف', icon: FolderArchive, permission: 'cases_view' },
  { id: 'finance', label: 'الحسابات والأتعاب', icon: Wallet, permission: 'finance_view' },
  { id: 'tasks', label: 'المهام والتذكيرات', icon: CheckSquare },
  { id: 'reports', label: 'التقارير', icon: FileBarChart2, permission: 'reports_view' },
  { id: 'backup', label: 'النسخ الاحتياطي', icon: DatabaseBackup, permission: 'backup_manage' },
  { id: 'desktop', label: 'نسخة ويندوز (EXE)', icon: MonitorDown, permission: 'backup_manage' },
  { id: 'users', label: 'المستخدمون والصلاحيات', icon: ShieldCheck, permission: 'users_manage' },
  { id: 'settings', label: 'الإعدادات العامة', icon: Settings, permission: 'settings_manage' },
];

export const Layout: React.FC<{
  activePage: AppPage;
  onNavigate: (page: AppPage) => void;
  children: React.ReactNode;
}> = ({ activePage, onNavigate, children }) => {
  const { currentUser, logout, settings, hasPermission, hearings, tasks, cases, clients, changeOwnPassword } =
    useApp();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  // Forced password change on first login
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');
  const [passError, setPassError] = useState('');

  const visibleNav = NAV_ITEMS.filter(
    (item) => !item.permission || hasPermission(item.permission)
  );

  const notifications = useMemo(() => {
    const items: { id: string; title: string; subtitle: string; page: AppPage; urgent: boolean }[] = [];
    const today = todayISO();

    hearings
      .filter((h) => !h.completed)
      .forEach((h) => {
        const alert = getHearingAlertLabel(h.date);
        if (alert && settings.alertDays.some((d) => alert.days <= d)) {
          const c = cases.find((cs) => cs.id === h.caseId);
          const cl = clients.find((cli) => cli.id === h.clientId);
          items.push({
            id: `h_${h.id}`,
            title: `${alert.label}: ${c ? `${c.courtCaseNumber}/${c.year}` : 'قضية'}`,
            subtitle: `${cl?.fullName ?? ''} · ${h.court} · ${h.time}`,
            page: 'hearings',
            urgent: alert.urgent,
          });
        }
      });

    tasks
      .filter((t) => t.status !== 'مكتملة')
      .forEach((t) => {
        const d = daysUntil(t.dueDate);
        if (d < 0) {
          items.push({
            id: `t_${t.id}`,
            title: `مهمة متأخرة: ${t.title}`,
            subtitle: `تاريخ الاستحقاق: ${formatDate(t.dueDate, settings.dateFormat)}`,
            page: 'tasks',
            urgent: true,
          });
        } else if (t.dueDate === today) {
          items.push({
            id: `t_${t.id}`,
            title: `مهمة مستحقة اليوم: ${t.title}`,
            subtitle: `الأولوية: ${t.priority}`,
            page: 'tasks',
            urgent: true,
          });
        }
      });

    return items.sort((a, b) => Number(b.urgent) - Number(a.urgent)).slice(0, 12);
  }, [hearings, tasks, cases, clients, settings.alertDays, settings.dateFormat]);

  const activeTitle = NAV_ITEMS.find((n) => n.id === activePage)?.label ?? 'لوحة التحكم';
  const todayLabel = new Intl.DateTimeFormat('ar-EG', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(new Date());

  const handleForcedPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPassError('');
    if (newPass.trim().length < 6) {
      setPassError('يجب ألا تقل كلمة المرور الجديدة عن 6 أحرف أو أرقام.');
      return;
    }
    if (newPass === '123456') {
      setPassError('يرجى اختيار كلمة مرور مختلفة عن كلمة المرور الافتراضية.');
      return;
    }
    if (newPass !== confirmPass) {
      setPassError('كلمتا المرور غير متطابقتين.');
      return;
    }
    await changeOwnPassword(newPass.trim());
    setNewPass('');
    setConfirmPass('');
  };

  const renderSidebarContent = (isMobile = false) => (
    <div className="flex h-full flex-col">
      <div className="flex items-center justify-between gap-2 border-b border-[#16223a] px-4 py-4">
        <div className="flex min-w-0 items-center gap-3">
          <BrandCrest logoUrl={settings.logoDataUrl} size="sm" />
          {(!collapsed || isMobile) && (
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-white">{settings.officeName}</p>
              <p className="truncate text-xs text-[#d99b26]">{settings.advisorTitle}</p>
            </div>
          )}
        </div>
        {isMobile ? (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-[#16233c] hover:text-white"
            aria-label="إغلاق القائمة"
          >
            <X className="h-5 w-5" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            className="hidden h-7 w-7 shrink-0 items-center justify-center rounded-md border border-[#1d2d4a] text-slate-400 transition-colors hover:bg-[#132036] hover:text-white lg:flex"
            aria-label={collapsed ? 'توسيع القائمة الجانبية' : 'طي القائمة الجانبية'}
            title={collapsed ? 'توسيع القائمة' : 'طي القائمة'}
          >
            {collapsed ? <ChevronLeft className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
          </button>
        )}
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label="التنقل الرئيسي">
        {visibleNav.map((item) => {
          const Icon = item.icon;
          const active = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onNavigate(item.id);
                setMobileOpen(false);
              }}
              title={collapsed && !isMobile ? item.label : undefined}
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors whitespace-nowrap ${
                active
                  ? 'bg-[#d97228]/18 text-[#ebb13f] ring-1 ring-[#d99b26]/35'
                  : 'text-slate-300 hover:bg-[#111c30] hover:text-white'
              } ${collapsed && !isMobile ? 'justify-center px-2' : ''}`}
            >
              <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-[#ebb13f]' : 'text-slate-400'}`} />
              {(!collapsed || isMobile) && <span className="truncate">{item.label}</span>}
            </button>
          );
        })}
      </nav>

      <div className="border-t border-[#16223a] p-3">
        {(!collapsed || isMobile) && currentUser && (
          <div className="mb-2.5 px-2">
            <p className="truncate text-xs font-semibold text-white">{currentUser.fullName}</p>
            <p className="truncate text-xs text-slate-400">{USER_ROLE_LABELS[currentUser.role]}</p>
          </div>
        )}
        <button
          type="button"
          onClick={logout}
          className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-rose-300 transition-colors hover:bg-rose-500/10 hover:text-rose-200 whitespace-nowrap ${
            collapsed && !isMobile ? 'justify-center px-2' : ''
          }`}
          title="تسجيل الخروج"
        >
          <LogOut className="h-4 w-4 shrink-0" />
          {(!collapsed || isMobile) && <span>تسجيل الخروج</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[#060b14] text-slate-100">
      {/* Desktop Sidebar */}
      <aside
        className={`no-print sticky top-0 hidden h-screen shrink-0 border-l border-[#16223a] bg-[#080f1c] transition-[width] duration-200 lg:block ${
          collapsed ? 'w-[72px]' : 'w-[258px]'
        }`}
      >
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileOpen && (
        <div
          className="no-print fixed inset-0 z-50 bg-black/70 lg:hidden"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setMobileOpen(false);
          }}
        >
          <aside className="h-full w-[272px] border-l border-[#16223a] bg-[#080f1c] shadow-2xl">
            {renderSidebarContent(true)}
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="no-print sticky top-0 z-30 flex items-center justify-between gap-4 border-b border-[#16223a] bg-[#080f1c]/95 px-4 py-3.5 backdrop-blur sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#1d2c48] text-slate-300 hover:bg-[#132036] hover:text-white lg:hidden"
              aria-label="فتح القائمة"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-base font-bold text-white sm:text-lg">{activeTitle}</h1>
              <p className="hidden text-xs text-slate-400 sm:block">{todayLabel}</p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2.5 sm:gap-3">
            <div className="hidden sm:block">
              <PWAInstallButton compact />
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => setNotifOpen((o) => !o)}
                className="relative flex h-9 w-9 items-center justify-center rounded-lg border border-[#1d2c48] bg-[#0c1526] text-slate-200 transition-colors hover:border-[#d99b26]/50 hover:text-[#ebb13f]"
                aria-label="التنبيهات والإشعارات"
              >
                <Bell className="h-4 w-4" />
                {notifications.length > 0 && (
                  <span className="absolute -left-1 -top-1 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#d97228] px-1 text-[10px] font-bold text-white tabular-nums">
                    {notifications.length}
                  </span>
                )}
              </button>

              {notifOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setNotifOpen(false)} />
                  <div className="absolute left-0 top-12 z-50 w-80 max-w-[calc(100vw-2rem)] rounded-xl border border-[#223250] bg-[#0b1220] p-3 shadow-2xl">
                    <div className="mb-2 flex items-center justify-between border-b border-[#192640] pb-2">
                      <span className="text-sm font-bold text-white">التنبيهات القانونية</span>
                      <span className="text-xs text-slate-400 tabular-nums">
                        {notifications.length} تنبيه
                      </span>
                    </div>
                    {notifications.length === 0 ? (
                      <p className="py-6 text-center text-xs text-slate-400">
                        لا توجد تنبيهات جلسات أو مهام متأخرة حالياً.
                      </p>
                    ) : (
                      <div className="max-h-72 space-y-1.5 overflow-y-auto">
                        {notifications.map((n) => (
                          <button
                            key={n.id}
                            type="button"
                            onClick={() => {
                              onNavigate(n.page);
                              setNotifOpen(false);
                            }}
                            className="w-full rounded-lg border border-transparent bg-[#0f182a] px-3 py-2 text-right transition-colors hover:border-[#d99b26]/40 hover:bg-[#132036]"
                          >
                            <p
                              className={`text-xs font-semibold ${
                                n.urgent ? 'text-amber-300' : 'text-slate-200'
                              }`}
                            >
                              {n.title}
                            </p>
                            <p className="mt-0.5 text-[11px] text-slate-400">{n.subtitle}</p>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>

            {currentUser && (
              <div className="hidden border-r border-[#1a2742] pr-3 text-right md:block">
                <p className="text-xs font-semibold text-white">{currentUser.fullName}</p>
                <p className="text-[11px] text-slate-400">{USER_ROLE_LABELS[currentUser.role]}</p>
              </div>
            )}
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 sm:px-6 lg:px-8">
          {children}
        </main>
      </div>

      {/* Forced Password Change Modal on First Admin Login */}
      <Modal
        open={Boolean(currentUser?.mustChangePassword)}
        onClose={() => {}}
        title="تغيير كلمة المرور الافتراضية إلزامياً"
        subtitle="لأسباب أمنية، يرجى تغيير كلمة المرور الافتراضية قبل متابعة استخدام النظام."
        size="sm"
      >
        <form onSubmit={handleForcedPasswordSubmit} className="space-y-4">
          <div>
            <label className={labelClass}>كلمة المرور الجديدة</label>
            <input
              type="password"
              dir="ltr"
              value={newPass}
              onChange={(e) => setNewPass(e.target.value)}
              placeholder="6 أحرف أو أرقام على الأقل"
              className={`${inputClass} text-left`}
              required
            />
          </div>
          <div>
            <label className={labelClass}>تأكيد كلمة المرور الجديدة</label>
            <input
              type="password"
              dir="ltr"
              value={confirmPass}
              onChange={(e) => setConfirmPass(e.target.value)}
              placeholder="أعد كتابة كلمة المرور"
              className={`${inputClass} text-left`}
              required
            />
          </div>
          {passError && (
            <p className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
              {passError}
            </p>
          )}
          <div className="flex items-center justify-between pt-2">
            <button
              type="button"
              onClick={logout}
              className="text-xs text-slate-400 hover:text-white"
            >
              تسجيل الخروج
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#d97228] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#c05d18]"
            >
              حفظ كلمة المرور الجديدة
            </button>
          </div>
        </form>
      </Modal>

      <OfflineIndicator />
    </div>
  );
};
