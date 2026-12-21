import React, { useMemo } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  AlertTriangle,
  ArrowLeft,
  CalendarDays,
  Database,
  Plus,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { AppPage } from '../types';
import { ACTIVE_CASE_STATUSES, PRIORITY_TEXT_COLOR } from '../utils/constants';
import {
  daysUntil,
  formatCurrency,
  formatDate,
  formatDateTime,
  getHearingAlertLabel,
  getStartAndEndOfWeek,
  todayISO,
} from '../utils/format';
import { goldBtnClass, secondaryBtnClass, StatTile } from '../components/ui/Common';

const CHART_COLORS = ['#d99b26', '#d97228', '#38bdf8', '#10b981', '#818cf8', '#f59e0b', '#94a3b8'];

export const DashboardPage: React.FC<{
  onNavigate: (page: AppPage, payload?: { clientId?: string; caseId?: string }) => void;
}> = ({ onNavigate }) => {
  const {
    clients,
    cases,
    hearings,
    transactions,
    tasks,
    auditLogs,
    caseEvents,
    settings,
    hasPermission,
    loadDemo,
  } = useApp();

  const today = todayISO();
  const week = getStartAndEndOfWeek(today);

  const metrics = useMemo(() => {
    const totalCases = cases.length;
    const activeCases = cases.filter((c) => ACTIVE_CASE_STATUSES.includes(c.status)).length;
    const postponedCases = cases.filter((c) => c.status === 'مؤجلة').length;
    const judgedCases = cases.filter((c) => c.status === 'صدر بها حكم').length;
    const totalClients = clients.length;
    const todayHearings = hearings.filter((h) => h.date === today);
    const weekHearings = hearings.filter((h) => h.date >= week.start && h.date <= week.end);
    const pendingTasks = tasks.filter((t) => t.status !== 'مكتملة').length;

    const totalIncome = transactions
      .filter((t) => t.type === 'income')
      .reduce((acc, t) => acc + t.amount, 0);
    const totalExpense = transactions
      .filter((t) => t.type === 'expense')
      .reduce((acc, t) => acc + t.amount, 0);
    const netBalance = totalIncome - totalExpense;

    return {
      totalCases,
      activeCases,
      postponedCases,
      judgedCases,
      totalClients,
      todayHearings,
      weekHearings,
      pendingTasks,
      totalIncome,
      totalExpense,
      netBalance,
    };
  }, [cases, clients, hearings, tasks, transactions, today, week.start, week.end]);

  const upcomingAlerts = useMemo(() => {
    return hearings
      .filter((h) => !h.completed && daysUntil(h.date) >= 0 && daysUntil(h.date) <= 7)
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(0, 6);
  }, [hearings]);

  const urgentTasks = useMemo(() => {
    return tasks
      .filter((t) => t.status !== 'مكتملة' && (t.dueDate <= today || t.status === 'متأخرة'))
      .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
      .slice(0, 6);
  }, [tasks, today]);

  const monthlyFinanceData = useMemo(() => {
    const map = new Map<string, { month: string; إيرادات: number; مصروفات: number }>();
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = new Intl.DateTimeFormat('ar-EG', { month: 'short' }).format(d);
      map.set(key, { month: label, إيرادات: 0, مصروفات: 0 });
    }
    transactions.forEach((tx) => {
      const key = tx.date.slice(0, 7);
      const bucket = map.get(key);
      if (bucket) {
        if (tx.type === 'income') bucket.إيرادات += tx.amount;
        else bucket.مصروفات += tx.amount;
      }
    });
    return Array.from(map.values());
  }, [transactions]);

  const casesByTypeData = useMemo(() => {
    const counts = new Map<string, number>();
    cases.forEach((c) => counts.set(c.caseType, (counts.get(c.caseType) ?? 0) + 1));
    return Array.from(counts.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 6);
  }, [cases]);

  const casesByStatusData = useMemo(() => {
    const counts = new Map<string, number>();
    cases.forEach((c) => counts.set(c.status, (counts.get(c.status) ?? 0) + 1));
    return Array.from(counts.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
  }, [cases]);

  const getLatestDecision = (caseId: string) => {
    const evs = caseEvents
      .filter((e) => e.caseId === caseId && (e.kind === 'decision' || e.kind === 'hearing' || e.kind === 'judgment'))
      .sort((a, b) => b.date.localeCompare(a.date));
    if (evs.length > 0) return evs[0].title;
    const prevHearings = hearings
      .filter((h) => h.caseId === caseId && h.decision)
      .sort((a, b) => b.date.localeCompare(a.date));
    return prevHearings[0]?.decision ?? 'لا يوجد قرار مسجل';
  };

  const isDatabaseEmpty = clients.length === 0 && cases.length === 0 && transactions.length === 0;
  const canFinance = hasPermission('finance_view');

  return (
    <div className="space-y-6">
      {/* Header Welcome Strip */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h2 className="text-2xl font-bold text-white">ملخص المكتب اليومي</h2>
          <p className="mt-1 text-sm text-slate-400">
            متابعة شاملة للقضايا، الجلسات، المهام، والمؤشرات المالية الفورية
            {settings.isDemoDataLoaded ? ' · يعرض بيانات تجريبية للاختبار' : ''}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {hasPermission('clients_add') && (
            <button
              type="button"
              onClick={() => onNavigate('clients')}
              className={secondaryBtnClass}
            >
              <Plus className="h-4 w-4" />
              إدارة العملاء
            </button>
          )}
          {hasPermission('cases_add') && (
            <button
              type="button"
              onClick={() => onNavigate('cases')}
              className={goldBtnClass}
            >
              <Plus className="h-4 w-4" />
              قضية جديدة
            </button>
          )}
        </div>
      </div>

      {/* Empty Database Welcome Card */}
      {isDatabaseEmpty && (
        <div className="flex flex-col items-start justify-between gap-4 rounded-xl border border-[#d99b26]/35 bg-[#0c1424] p-6 sm:flex-row sm:items-center">
          <div className="flex items-start gap-3">
            <Database className="mt-1 h-5 w-5 shrink-0 text-[#ebb13f]" />
            <div>
              <h3 className="text-base font-bold text-white">قاعدة البيانات جاهزة للاستخدام الفعلي</h3>
              <p className="mt-1 text-sm text-slate-400">
                النظام خالٍ من البيانات الوهمية. ابدأ بإضافة أول عميل وقضية، أو يمكنك تحميل بيانات تجريبية منفصلة لاستكشاف واختبار كافة الوظائف والتقارير.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={loadDemo}
            className="rounded-lg border border-[#d99b26]/50 bg-[#d99b26]/15 px-4 py-2 text-sm font-semibold text-[#ebb13f] transition-colors hover:bg-[#d99b26]/25 whitespace-nowrap shrink-0"
          >
            تحميل بيانات تجريبية للاختبار
          </button>
        </div>
      )}

      {/* KPI Grid — All 11 Required Metrics */}
      <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 lg:grid-cols-4">
        <StatTile label="إجمالي عدد القضايا" value={metrics.totalCases} onClick={() => onNavigate('cases')} />
        <StatTile label="القضايا النشطة" value={metrics.activeCases} tone="emerald" onClick={() => onNavigate('cases')} />
        <StatTile label="القضايا المؤجلة" value={metrics.postponedCases} tone="amber" onClick={() => onNavigate('cases')} />
        <StatTile label="صدر بها حكم" value={metrics.judgedCases} tone="gold" onClick={() => onNavigate('cases')} />
        <StatTile label="إجمالي العملاء" value={metrics.totalClients} onClick={() => onNavigate('clients')} />
        <StatTile label="جلسات اليوم" value={metrics.todayHearings.length} tone={metrics.todayHearings.length > 0 ? 'amber' : 'default'} onClick={() => onNavigate('hearings')} />
        <StatTile label="جلسات الأسبوع" value={metrics.weekHearings.length} onClick={() => onNavigate('hearings')} />
        <StatTile label="المهام المطلوب تنفيذها" value={metrics.pendingTasks} tone={urgentTasks.length > 0 ? 'rose' : 'default'} onClick={() => onNavigate('tasks')} />
      </div>

      {canFinance && (
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
          <StatTile
            label="إجمالي الإيرادات"
            value={formatCurrency(metrics.totalIncome, settings.currency)}
            tone="emerald"
            onClick={() => onNavigate('finance')}
          />
          <StatTile
            label="إجمالي المصروفات"
            value={formatCurrency(metrics.totalExpense, settings.currency)}
            tone="rose"
            onClick={() => onNavigate('finance')}
          />
          <StatTile
            label="صافي الحسابات"
            value={formatCurrency(metrics.netBalance, settings.currency)}
            tone={metrics.netBalance >= 0 ? 'gold' : 'rose'}
            onClick={() => onNavigate('finance')}
          />
        </div>
      )}

      {/* Today's Hearings Table */}
      <section className="rounded-xl border border-[#1a2742] bg-[#0b1220] p-5">
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <CalendarDays className="h-5 w-5 text-[#ebb13f]" />
            <h3 className="text-base font-bold text-white">جلسات اليوم</h3>
            <span className="text-xs text-slate-400 tabular-nums">
              · {metrics.todayHearings.length} جلسة
            </span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('hearings')}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#ebb13f] hover:underline"
          >
            التقويم الكامل
            <ArrowLeft className="h-3.5 w-3.5" />
          </button>
        </div>

        {metrics.todayHearings.length === 0 ? (
          <p className="rounded-lg border border-dashed border-[#1e2e4a] py-8 text-center text-sm text-slate-400">
            لا توجد جلسات مجدولة لتاريخ اليوم ({formatDate(today, settings.dateFormat)}).
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[780px] text-right text-sm">
              <thead>
                <tr className="border-b border-[#192640] text-xs text-slate-400">
                  <th className="py-2.5 pl-3 font-medium">الموكل</th>
                  <th className="py-2.5 px-3 font-medium">رقم القضية</th>
                  <th className="py-2.5 px-3 font-medium">النوع</th>
                  <th className="py-2.5 px-3 font-medium">المحكمة والدائرة</th>
                  <th className="py-2.5 px-3 font-medium">الموعد</th>
                  <th className="py-2.5 px-3 font-medium">المحامي المسؤول</th>
                  <th className="py-2.5 pr-3 font-medium">آخر قرار</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#152138]">
                {metrics.todayHearings.map((h) => {
                  const cs = cases.find((c) => c.id === h.caseId);
                  const cl = clients.find((c) => c.id === h.clientId);
                  return (
                    <tr
                      key={h.id}
                      onClick={() => cs && onNavigate('cases', { caseId: cs.id })}
                      className="cursor-pointer transition-colors hover:bg-[#101a2e]"
                    >
                      <td className="py-3 pl-3 font-semibold text-white">{cl?.fullName ?? '—'}</td>
                      <td className="py-3 px-3 font-mono text-xs text-[#ebb13f] tabular-nums">
                        {cs ? `${cs.courtCaseNumber}/${cs.year}` : '—'}
                      </td>
                      <td className="py-3 px-3 text-slate-300">{cs?.caseType ?? '—'}</td>
                      <td className="py-3 px-3 text-slate-300">
                        {h.court} · <span className="text-slate-400">{h.circuit}</span>
                      </td>
                      <td className="py-3 px-3 font-mono text-xs text-slate-200 tabular-nums">{h.time}</td>
                      <td className="py-3 px-3 text-slate-300">{h.lawyerName}</td>
                      <td className="py-3 pr-3 text-xs text-slate-400 max-w-[220px] truncate">
                        {getLatestDecision(h.caseId)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Alerts & Overdue Tasks Split */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <section className="rounded-xl border border-[#1a2742] bg-[#0b1220] p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="text-base font-bold text-white">تنبيهات الجلسات القادمة (خلال 7 أيام)</h3>
            <button
              type="button"
              onClick={() => onNavigate('hearings')}
              className="text-xs font-semibold text-[#ebb13f] hover:underline"
            >
              عرض الكل
            </button>
          </div>
          {upcomingAlerts.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-400">لا توجد جلسات قريبة خلال الأيام السبعة القادمة.</p>
          ) : (
            <div className="divide-y divide-[#152138]">
              {upcomingAlerts.map((h) => {
                const cs = cases.find((c) => c.id === h.caseId);
                const cl = clients.find((c) => c.id === h.clientId);
                const alert = getHearingAlertLabel(h.date);
                return (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => onNavigate('hearings')}
                    className="flex w-full items-center justify-between gap-3 py-3 text-right transition-colors hover:bg-[#101a2e]/70 px-1 rounded"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-white">
                        {cl?.fullName ?? '—'} · {cs ? `${cs.courtCaseNumber}/${cs.year}` : ''}
                      </p>
                      <p className="truncate text-xs text-slate-400">
                        {h.court} · {formatDate(h.date, settings.dateFormat)} · {h.time}
                      </p>
                    </div>
                    {alert && (
                      <span
                        className={`shrink-0 text-xs font-bold whitespace-nowrap ${
                          alert.urgent ? 'text-amber-300' : 'text-sky-300'
                        }`}
                      >
                        {alert.label}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </section>

        <section className="rounded-xl border border-[#1a2742] bg-[#0b1220] p-5">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="flex items-center gap-2 text-base font-bold text-white">
              {urgentTasks.length > 0 && <AlertTriangle className="h-4 w-4 text-rose-400" />}
              المهام المستحقة اليوم والمتأخرة
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('tasks')}
              className="text-xs font-semibold text-[#ebb13f] hover:underline"
            >
              عرض الكل
            </button>
          </div>
          {urgentTasks.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-400">لا توجد مهام متأخرة أو مستحقة اليوم.</p>
          ) : (
            <div className="divide-y divide-[#152138]">
              {urgentTasks.map((t) => {
                const isOverdue = t.dueDate < today;
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => onNavigate('tasks')}
                    className="flex w-full items-center justify-between gap-3 py-3 text-right transition-colors hover:bg-[#101a2e]/70 px-1 rounded"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-white">{t.title}</p>
                      <p className="text-xs text-slate-400">
                        {t.assigneeName} · استحقاق {formatDate(t.dueDate, settings.dateFormat)}
                      </p>
                    </div>
                    <div className="shrink-0 text-left text-xs">
                      <span className={`block font-bold ${isOverdue ? 'text-rose-400' : 'text-amber-300'}`}>
                        {isOverdue ? 'متأخرة' : 'اليوم'}
                      </span>
                      <span className={`block text-[11px] ${PRIORITY_TEXT_COLOR[t.priority]}`}>
                        {t.priority}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {canFinance && (
          <section className="rounded-xl border border-[#1a2742] bg-[#0b1220] p-5 lg:col-span-7">
            <h3 className="mb-4 text-base font-bold text-white">الإيرادات والمصروفات (آخر 6 أشهر)</h3>
            <div className="h-[280px] w-full" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyFinanceData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1a2742" vertical={false} />
                  <XAxis dataKey="month" stroke="#94a3b8" fontSize={12} />
                  <YAxis stroke="#94a3b8" fontSize={11} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#0e1729',
                      border: '1px solid #243657',
                      borderRadius: '8px',
                      color: '#f8fafc',
                      fontSize: '12px',
                    }}
                  />
                  <Bar dataKey="إيرادات" fill="#d99b26" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="مصروفات" fill="#d97228" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>
        )}

        <section
          className={`rounded-xl border border-[#1a2742] bg-[#0b1220] p-5 ${
            canFinance ? 'lg:col-span-5' : 'lg:col-span-12'
          }`}
        >
          <h3 className="mb-4 text-base font-bold text-white">توزيع القضايا حسب النوع</h3>
          {casesByTypeData.length === 0 ? (
            <p className="flex h-[240px] items-center justify-center text-sm text-slate-400">
              ستظهر الإحصائيات عند إضافة قضايا.
            </p>
          ) : (
            <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-2">
              <div className="h-[240px] w-full" dir="ltr">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={casesByTypeData}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={52}
                      outerRadius={82}
                      paddingAngle={2}
                    >
                      {casesByTypeData.map((_, idx) => (
                        <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#0e1729',
                        border: '1px solid #243657',
                        borderRadius: '8px',
                        color: '#f8fafc',
                        fontSize: '12px',
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-2 text-xs">
                {casesByTypeData.map((entry, idx) => (
                  <div key={entry.name} className="flex items-center justify-between gap-2">
                    <span className="flex items-center gap-2 text-slate-300">
                      <span
                        className="h-2.5 w-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] }}
                      />
                      {entry.name}
                    </span>
                    <span className="font-bold text-white tabular-nums">{entry.value}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>

      {/* Cases by Status & Recent Activities */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <section className="rounded-xl border border-[#1a2742] bg-[#0b1220] p-5 lg:col-span-5">
          <h3 className="mb-4 text-base font-bold text-white">توزيع القضايا حسب الحالة</h3>
          {casesByStatusData.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-400">لا توجد قضايا مسجلة بعد.</p>
          ) : (
            <div className="space-y-3">
              {casesByStatusData.map((st) => {
                const pct = cases.length > 0 ? Math.round((st.value / cases.length) * 100) : 0;
                return (
                  <div key={st.name}>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="text-slate-300">{st.name}</span>
                      <span className="font-semibold text-white tabular-nums">
                        {st.value} · {pct}%
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[#132036]">
                      <div
                        className="h-full rounded-full bg-[#d99b26]"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="rounded-xl border border-[#1a2742] bg-[#0b1220] p-5 lg:col-span-7">
          <h3 className="mb-4 text-base font-bold text-white">آخر النشاطات</h3>
          {auditLogs.length === 0 ? (
            <p className="py-6 text-center text-sm text-slate-400">لم تُسجل نشاطات بعد.</p>
          ) : (
            <div className="divide-y divide-[#152138]">
              {auditLogs.slice(0, 7).map((log) => (
                <div key={log.id} className="flex flex-col justify-between gap-1 py-2.5 sm:flex-row sm:items-center">
                  <div className="min-w-0">
                    <p className="truncate text-sm text-slate-200">{log.details}</p>
                    <p className="text-xs text-slate-500">
                      {log.userFullName} · {log.entity} · {log.action}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs text-slate-400 tabular-nums">
                    {formatDateTime(log.timestamp)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
