import React, { useMemo, useState } from 'react';
import { Download, FileBarChart2, Printer } from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { ACTIVE_CASE_STATUSES, CASE_STATUSES, CASE_TYPES } from '../utils/constants';
import {
  exportRowsToCSV,
  exportRowsToExcel,
  formatCurrency,
  formatDate,
} from '../utils/format';
import {
  goldBtnClass,
  inputClass,
  labelClass,
  PrintHeader,
  secondaryBtnClass,
} from '../components/ui/Common';

type ReportKind =
  | 'all_cases'
  | 'cases_by_type'
  | 'cases_by_court'
  | 'active_vs_closed'
  | 'hearings'
  | 'clients'
  | 'finance'
  | 'client_balances'
  | 'tasks';

const REPORT_LIST: { id: ReportKind; label: string }[] = [
  { id: 'all_cases', label: 'تقرير جميع القضايا' },
  { id: 'cases_by_type', label: 'القضايا حسب النوع' },
  { id: 'cases_by_court', label: 'القضايا حسب المحكمة' },
  { id: 'active_vs_closed', label: 'القضايا النشطة والمنتهية' },
  { id: 'hearings', label: 'تقرير الجلسات' },
  { id: 'clients', label: 'تقرير العملاء' },
  { id: 'finance', label: 'تقرير الإيرادات والمصروفات' },
  { id: 'client_balances', label: 'تقرير حسابات العملاء' },
  { id: 'tasks', label: 'تقرير المهام' },
];

export const ReportsPage: React.FC = () => {
  const {
    clients,
    cases,
    hearings,
    transactions,
    feeAgreements,
    tasks,
    settings,
    notify,
    logAction,
  } = useApp();

  const [report, setReport] = useState<ReportKind>('all_cases');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [filterType, setFilterType] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [filterCourt, setFilterCourt] = useState('');
  const [filterClient, setFilterClient] = useState('');

  const { rows, summaryText } = useMemo(() => {
    const inDateRange = (d?: string) => {
      if (!d) return true;
      const clean = d.slice(0, 10);
      if (dateFrom && clean < dateFrom) return false;
      if (dateTo && clean > dateTo) return false;
      return true;
    };

    const filteredCases = cases.filter((c) => {
      if (filterType && c.caseType !== filterType) return false;
      if (filterStatus && c.status !== filterStatus) return false;
      if (filterCourt && !c.court.toLowerCase().includes(filterCourt.trim().toLowerCase())) return false;
      if (filterClient && c.clientId !== filterClient) return false;
      return inDateRange(c.filingDate);
    });

    if (report === 'all_cases' || report === 'active_vs_closed') {
      const data = filteredCases.map((c) => ({
        'الرقم الداخلي': c.internalNumber,
        'رقم القضية': `${c.courtCaseNumber}/${c.year}`,
        'الموكل': clients.find((x) => x.id === c.clientId)?.fullName ?? '—',
        'الخصم': c.opponents,
        'النوع': c.caseType,
        'المحكمة': c.court,
        'الحالة': c.status,
        'التصنيف': ACTIVE_CASE_STATUSES.includes(c.status) ? 'نشطة' : 'منتهية/محكوم فيها',
        'المحامي': c.lawyerName,
        'تاريخ القيد': c.filingDate,
      }));
      const activeCount = filteredCases.filter((c) => ACTIVE_CASE_STATUSES.includes(c.status)).length;
      return {
        rows: data,
        summaryText: `إجمالي: ${filteredCases.length} قضية · نشطة: ${activeCount} · منتهية/أخرى: ${filteredCases.length - activeCount}`,
      };
    }

    if (report === 'cases_by_type') {
      const map = new Map<string, number>();
      filteredCases.forEach((c) => map.set(c.caseType, (map.get(c.caseType) ?? 0) + 1));
      const data = Array.from(map.entries())
        .sort((a, b) => b[1] - a[1])
        .map(([type, count]) => ({
          'نوع القضية': type,
          'عدد القضايا': count,
          'النسبة %': filteredCases.length ? Math.round((count / filteredCases.length) * 100) : 0,
        }));
      return { rows: data, summaryText: `إجمالي القضايا المصنفة: ${filteredCases.length}` };
    }

    if (report === 'cases_by_court') {
      const map = new Map<string, number>();
      filteredCases.forEach((c) => map.set(c.court, (map.get(c.court) ?? 0) + 1));
      const data = Array.from(map.entries())
        .sort((a, b) => b[1] - a[1])
        .map(([court, count]) => ({
          'المحكمة': court,
          'عدد القضايا': count,
        }));
      return { rows: data, summaryText: `عدد المحاكم: ${data.length} · إجمالي القضايا: ${filteredCases.length}` };
    }

    if (report === 'hearings') {
      const list = hearings.filter((h) => {
        if (filterClient && h.clientId !== filterClient) return false;
        if (filterCourt && !h.court.toLowerCase().includes(filterCourt.trim().toLowerCase())) return false;
        return inDateRange(h.date);
      });
      const data = list
        .sort((a, b) => a.date.localeCompare(b.date))
        .map((h) => {
          const cs = cases.find((c) => c.id === h.caseId);
          return {
            'التاريخ': h.date,
            'الوقت': h.time,
            'القضية': cs ? `${cs.courtCaseNumber}/${cs.year}` : '—',
            'الموكل': clients.find((x) => x.id === h.clientId)?.fullName ?? '—',
            'المحكمة': h.court,
            'الدائرة': h.circuit,
            'المحامي': h.lawyerName,
            'القرار': h.decision ?? 'لم يصدر',
            'الحالة': h.completed ? 'منتهية' : 'قادمة',
          };
        });
      return { rows: data, summaryText: `إجمالي الجلسات: ${data.length}` };
    }

    if (report === 'clients') {
      const list = clients.filter((cl) => {
        if (filterClient && cl.id !== filterClient) return false;
        return inDateRange(cl.registeredAt);
      });
      const data = list.map((cl) => ({
        'الكود': cl.code,
        'الاسم رباعي': cl.fullName,
        'الرقم القومي': cl.nationalId,
        'الهاتف': cl.phone,
        'المحافظة': cl.governorate,
        'المهنة': cl.occupation ?? '',
        'عدد القضايا': cases.filter((c) => c.clientId === cl.id).length,
        'تاريخ التسجيل': cl.registeredAt,
      }));
      return { rows: data, summaryText: `إجمالي العملاء: ${data.length}` };
    }

    if (report === 'finance') {
      const list = transactions.filter((t) => {
        if (filterClient && t.clientId !== filterClient) return false;
        return inDateRange(t.date);
      });
      const income = list.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
      const expense = list.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
      const data = list
        .sort((a, b) => b.date.localeCompare(a.date))
        .map((t) => ({
          'رقم الإيصال': t.receiptNumber,
          'النوع': t.type === 'income' ? 'إيراد' : 'مصروف',
          'البند': t.category,
          'العميل': clients.find((x) => x.id === t.clientId)?.fullName ?? '—',
          'التاريخ': t.date,
          'طريقة الدفع': t.paymentMethod,
          'المبلغ': t.amount,
          'الوصف': t.description,
        }));
      return {
        rows: data,
        summaryText: `الإيرادات: ${formatCurrency(income, settings.currency)} · المصروفات: ${formatCurrency(expense, settings.currency)} · الصافي: ${formatCurrency(income - expense, settings.currency)}`,
      };
    }

    if (report === 'client_balances') {
      const list = filterClient ? clients.filter((c) => c.id === filterClient) : clients;
      let totalDue = 0;
      const data = list.map((cl) => {
        const ag = feeAgreements.filter((f) => f.clientId === cl.id);
        const clCases = cases.filter((c) => c.clientId === cl.id);
        const agreed =
          ag.length > 0
            ? ag.reduce((s, f) => s + f.totalAmount, 0)
            : clCases.reduce((s, c) => s + (c.agreedFee ?? 0), 0);
        const paid = transactions
          .filter((t) => t.type === 'income' && t.clientId === cl.id)
          .reduce((s, t) => s + t.amount, 0);
        const remaining = Math.max(0, agreed - paid);
        totalDue += remaining;
        return {
          'الكود': cl.code,
          'العميل': cl.fullName,
          'الهاتف': cl.phone,
          'إجمالي الأتعاب': agreed,
          'المدفوع': paid,
          'المتبقي': remaining,
        };
      });
      return {
        rows: data,
        summaryText: `إجمالي المبالغ المستحقة على العملاء: ${formatCurrency(totalDue, settings.currency)}`,
      };
    }

    // tasks
    const list = tasks.filter((t) => {
      if (filterClient && t.clientId !== filterClient) return false;
      return inDateRange(t.dueDate);
    });
    const data = list.map((t) => ({
      'المهمة': t.title,
      'المسؤول': t.assigneeName,
      'الأولوية': t.priority,
      'الحالة': t.status,
      'تاريخ البداية': t.startDate,
      'تاريخ الاستحقاق': t.dueDate,
      'العميل': clients.find((x) => x.id === t.clientId)?.fullName ?? '—',
    }));
    return { rows: data, summaryText: `إجمالي المهام: ${data.length}` };
  }, [
    report,
    clients,
    cases,
    hearings,
    transactions,
    feeAgreements,
    tasks,
    dateFrom,
    dateTo,
    filterType,
    filterStatus,
    filterCourt,
    filterClient,
    settings.currency,
  ]);

  const activeLabel = REPORT_LIST.find((r) => r.id === report)?.label ?? '';
  const columns = rows.length > 0 ? Object.keys(rows[0]) : [];

  const handlePrint = async () => {
    await logAction('طباعة', 'التقارير', `طباعة / تصدير PDF: ${activeLabel}`);
    window.print();
  };

  const handleExcel = () => {
    if (rows.length === 0) {
      notify('warning', 'لا توجد بيانات لتصديرها.');
      return;
    }
    exportRowsToExcel(rows, activeLabel, `${activeLabel}_مكتب_المصري.xlsx`);
    notify('success', 'تم تصدير التقرير بصيغة Excel بنجاح.');
  };

  const handleCSV = () => {
    if (rows.length === 0) {
      notify('warning', 'لا توجد بيانات لتصديرها.');
      return;
    }
    exportRowsToCSV(rows, `${activeLabel}_مكتب_المصري.csv`);
    notify('success', 'تم تصدير التقرير بصيغة CSV بنجاح.');
  };

  return (
    <div className="space-y-6">
      <PrintHeader
        settings={settings}
        title={activeLabel}
        subtitle={`${summaryText}${dateFrom || dateTo ? ` · الفترة: ${dateFrom || 'البداية'} إلى ${dateTo || 'اليوم'}` : ''}`}
      />

      <div className="no-print flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-bold text-white">مركز التقارير والإحصائيات</h2>
          <p className="mt-1 text-sm text-slate-400">
            طباعة رسمية وتصدير PDF / Excel / CSV بشعار مكتب المصري للمحاماة
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={handleCSV} className={secondaryBtnClass}>
            <Download className="h-4 w-4" />
            CSV
          </button>
          <button type="button" onClick={handleExcel} className={secondaryBtnClass}>
            <Download className="h-4 w-4" />
            Excel
          </button>
          <button type="button" onClick={() => void handlePrint()} className={goldBtnClass}>
            <Printer className="h-4 w-4" />
            طباعة / PDF
          </button>
        </div>
      </div>

      {/* Report Selector */}
      <div className="no-print flex flex-wrap gap-2">
        {REPORT_LIST.map((r) => (
          <button
            key={r.id}
            type="button"
            onClick={() => setReport(r.id)}
            className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              report === r.id
                ? 'bg-[#d97228] text-white'
                : 'border border-[#1f2e4b] bg-[#0b1220] text-slate-300 hover:border-[#d99b26]/50 hover:text-white'
            }`}
          >
            {r.label}
          </button>
        ))}
      </div>

      {/* Filters */}
      <div className="no-print grid grid-cols-1 gap-3 rounded-xl border border-[#1a2742] bg-[#0b1220] p-4 sm:grid-cols-2 lg:grid-cols-6">
        <div>
          <label className={labelClass}>من تاريخ</label>
          <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>إلى تاريخ</label>
          <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className={inputClass} />
        </div>
        <div>
          <label className={labelClass}>نوع القضية</label>
          <select value={filterType} onChange={(e) => setFilterType(e.target.value)} className={inputClass}>
            <option value="">الكل</option>
            {CASE_TYPES.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className={labelClass}>الحالة</label>
          <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className={inputClass}>
            <option value="">الكل</option>
            {CASE_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className={labelClass}>المحكمة</label>
          <input
            type="text"
            value={filterCourt}
            onChange={(e) => setFilterCourt(e.target.value)}
            placeholder="تصفية بالمحكمة"
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>العميل</label>
          <select value={filterClient} onChange={(e) => setFilterClient(e.target.value)} className={inputClass}>
            <option value="">الكل</option>
            {clients.map((c) => (
              <option key={c.id} value={c.id}>
                {c.fullName}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Report Table */}
      <section className="print-surface rounded-xl border border-[#1a2742] bg-[#0b1220] p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-[#192640] pb-3">
          <div className="flex items-center gap-2">
            <FileBarChart2 className="no-print h-5 w-5 text-[#ebb13f]" />
            <h3 className="text-base font-bold text-white">{activeLabel}</h3>
          </div>
          <p className="text-xs font-medium text-[#ebb13f] tabular-nums">{summaryText}</p>
        </div>

        {rows.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-400">
            لا توجد بيانات مطابقة للفلاتر المحددة في هذا التقرير.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="print-table w-full min-w-[700px] text-right text-sm">
              <thead>
                <tr className="border-b border-[#192640] text-xs text-slate-400">
                  {columns.map((col) => (
                    <th key={col} className="py-2.5 px-3 font-medium whitespace-nowrap">
                      {col}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#152138]">
                {rows.map((row, idx) => (
                  <tr key={idx} className="hover:bg-[#101a2e]">
                    {columns.map((col) => {
                      const val = (row as Record<string, string | number>)[col];
                      const isDateCol = col.includes('تاريخ');
                      return (
                        <td key={col} className="py-2.5 px-3 text-slate-200 tabular-nums">
                          {isDateCol && typeof val === 'string'
                            ? formatDate(val, settings.dateFormat)
                            : String(val ?? '—')}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <p className="print-only mt-8 hidden border-t border-slate-300 pt-3 text-center text-xs text-slate-500">
          {settings.printFooter}
        </p>
      </section>
    </div>
  );
};
