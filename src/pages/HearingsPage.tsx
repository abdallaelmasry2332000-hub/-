import React, { useMemo, useState } from 'react';
import {
  CalendarDays,
  CheckCircle2,
  Edit3,
  Plus,
  Printer,
  Trash2,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { AppPage, Hearing } from '../types';
import {
  daysUntil,
  formatDate,
  getHearingAlertLabel,
  getStartAndEndOfWeek,
  todayISO,
} from '../utils/format';
import {
  ConfirmDialog,
  EmptyState,
  goldBtnClass,
  inputClass,
  labelClass,
  Modal,
  primaryBtnClass,
  PrintHeader,
  secondaryBtnClass,
} from '../components/ui/Common';

type ViewMode = 'day' | 'week' | 'month' | 'upcoming';

export const HearingsPage: React.FC<{
  initialCaseId?: string;
  onNavigate: (page: AppPage, payload?: { caseId?: string }) => void;
}> = ({ initialCaseId, onNavigate }) => {
  const {
    hearings,
    cases,
    clients,
    settings,
    hasPermission,
    saveHearing,
    deleteHearing,
    notify,
  } = useApp();

  const [viewMode, setViewMode] = useState<ViewMode>('upcoming');
  const [anchorDate, setAnchorDate] = useState(todayISO());
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Hearing | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Hearing | null>(null);

  // Form state
  const [caseId, setCaseId] = useState('');
  const [date, setDate] = useState(todayISO());
  const [time, setTime] = useState('09:30');
  const [court, setCourt] = useState('');
  const [circuit, setCircuit] = useState('');
  const [lawyerName, setLawyerName] = useState(settings.advisorName);
  const [preNotes, setPreNotes] = useState('');
  const [decision, setDecision] = useState('');
  const [nextHearingDate, setNextHearingDate] = useState('');
  const [completed, setCompleted] = useState(false);
  const [autoScheduleNext, setAutoScheduleNext] = useState(true);

  const weekRange = useMemo(() => getStartAndEndOfWeek(anchorDate), [anchorDate]);
  const monthPrefix = anchorDate.slice(0, 7);

  const filtered = useMemo(() => {
    let list = [...hearings];
    if (viewMode === 'day') {
      list = list.filter((h) => h.date === anchorDate);
    } else if (viewMode === 'week') {
      list = list.filter((h) => h.date >= weekRange.start && h.date <= weekRange.end);
    } else if (viewMode === 'month') {
      list = list.filter((h) => h.date.startsWith(monthPrefix));
    } else {
      list = list.filter((h) => h.date >= todayISO());
    }
    return list.sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));
  }, [hearings, viewMode, anchorDate, weekRange.start, weekRange.end, monthPrefix]);

  // Build calendar grid for Month view
  const monthDays = useMemo(() => {
    const [yStr, mStr] = monthPrefix.split('-');
    const y = Number(yStr);
    const m = Number(mStr) - 1;
    const first = new Date(y, m, 1);
    const last = new Date(y, m + 1, 0);
    const startOffset = (first.getDay() + 1) % 7; // Saturday = 0
    const cells: { iso: string | null; day: number | null }[] = [];
    for (let i = 0; i < startOffset; i++) cells.push({ iso: null, day: null });
    for (let d = 1; d <= last.getDate(); d++) {
      const iso = `${yStr}-${mStr}-${String(d).padStart(2, '0')}`;
      cells.push({ iso, day: d });
    }
    return cells;
  }, [monthPrefix]);

  const openCreate = (presetDate?: string) => {
    if (cases.length === 0) {
      notify('warning', 'يرجى تسجيل قضية أولاً لجدولة جلسة مرتبطة بها.');
      onNavigate('cases');
      return;
    }
    const defaultCase = cases.find((c) => c.id === initialCaseId) ?? cases[0];
    setEditing(null);
    setCaseId(defaultCase.id);
    setDate(presetDate ?? anchorDate);
    setTime('09:30');
    setCourt(defaultCase.court);
    setCircuit(defaultCase.circuit);
    setLawyerName(defaultCase.lawyerName || settings.advisorName);
    setPreNotes('');
    setDecision('');
    setNextHearingDate('');
    setCompleted(false);
    setAutoScheduleNext(true);
    setModalOpen(true);
  };

  const openEdit = (h: Hearing) => {
    setEditing(h);
    setCaseId(h.caseId);
    setDate(h.date);
    setTime(h.time);
    setCourt(h.court);
    setCircuit(h.circuit);
    setLawyerName(h.lawyerName);
    setPreNotes(h.preNotes ?? '');
    setDecision(h.decision ?? '');
    setNextHearingDate(h.nextHearingDate ?? '');
    setCompleted(h.completed);
    setAutoScheduleNext(!h.nextHearingDate);
    setModalOpen(true);
  };

  const handleCaseSelect = (nextCaseId: string) => {
    setCaseId(nextCaseId);
    const cs = cases.find((c) => c.id === nextCaseId);
    if (cs) {
      setCourt(cs.court);
      setCircuit(cs.circuit);
      setLawyerName(cs.lawyerName || settings.advisorName);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cs = cases.find((c) => c.id === caseId);
    if (!cs) return;
    await saveHearing(
      {
        id: editing?.id,
        caseId: cs.id,
        clientId: cs.clientId,
        date,
        time,
        court,
        circuit,
        lawyerName,
        preNotes: preNotes.trim() || undefined,
        decision: decision.trim() || undefined,
        nextHearingDate: nextHearingDate || undefined,
        completed: completed || Boolean(decision.trim()),
      },
      Boolean(nextHearingDate && autoScheduleNext)
    );
    setModalOpen(false);
  };

  const viewTitleMap: Record<ViewMode, string> = {
    day: `جدول جلسات يوم ${formatDate(anchorDate, settings.dateFormat)}`,
    week: `جدول جلسات الأسبوع (${formatDate(weekRange.start, 'iso')} إلى ${formatDate(weekRange.end, 'iso')})`,
    month: `جدول جلسات شهر ${monthPrefix}`,
    upcoming: 'قائمة الجلسات القادمة',
  };

  const canManage = hasPermission('hearings_manage');

  return (
    <div className="space-y-6">
      <PrintHeader settings={settings} title={viewTitleMap[viewMode]} />

      <div className="no-print flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-bold text-white">إدارة الجلسات والتقويم القانوني</h2>
          <p className="mt-1 text-sm text-slate-400">
            تنبيهات تلقائية قبل الجلسة بـ 7 أيام و3 أيام ويوم وفي يوم الجلسة
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => window.print()} className={secondaryBtnClass}>
            <Printer className="h-4 w-4" />
            طباعة الجدول
          </button>
          {canManage && (
            <button type="button" onClick={() => openCreate()} className={goldBtnClass}>
              <Plus className="h-4 w-4" />
              جدولة جلسة
            </button>
          )}
        </div>
      </div>

      {/* View Switcher & Date Anchor */}
      <div className="no-print flex flex-col justify-between gap-3 rounded-xl border border-[#1a2742] bg-[#0b1220] p-3 sm:flex-row sm:items-center">
        <div className="flex flex-wrap gap-1">
          {[
            { id: 'upcoming', label: 'القادمة' },
            { id: 'day', label: 'عرض يومي' },
            { id: 'week', label: 'عرض أسبوعي' },
            { id: 'month', label: 'عرض شهري' },
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setViewMode(m.id as ViewMode)}
              className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                viewMode === m.id
                  ? 'bg-[#d97228] text-white'
                  : 'text-slate-300 hover:bg-[#132036] hover:text-white'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <input
            type={viewMode === 'month' ? 'month' : 'date'}
            value={viewMode === 'month' ? monthPrefix : anchorDate}
            onChange={(e) => {
              const val = e.target.value;
              setAnchorDate(viewMode === 'month' ? `${val}-01` : val);
            }}
            className="rounded-lg border border-[#22324f] bg-[#070d18] px-3 py-1.5 text-xs text-slate-100 focus:border-[#d99b26] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => setAnchorDate(todayISO())}
            className="rounded-lg border border-[#243657] px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-[#132036]"
          >
            اليوم
          </button>
        </div>
      </div>

      {/* Month Visual Calendar Grid */}
      {viewMode === 'month' && (
        <section className="no-print overflow-x-auto rounded-xl border border-[#1a2742] bg-[#0b1220] p-4">
          <div className="grid min-w-[680px] grid-cols-7 gap-2 text-center text-xs font-semibold text-slate-400 mb-2">
            {['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'].map((d) => (
              <div key={d} className="py-1.5">
                {d}
              </div>
            ))}
          </div>
          <div className="grid min-w-[680px] grid-cols-7 gap-2">
            {monthDays.map((cell, idx) => {
              if (!cell.iso) {
                return <div key={idx} className="min-h-[88px] rounded-lg bg-[#080f1c]/40" />;
              }
              const dayHearings = hearings.filter((h) => h.date === cell.iso);
              const isToday = cell.iso === todayISO();
              return (
                <div
                  key={cell.iso}
                  onClick={() => {
                    setAnchorDate(cell.iso!);
                    if (canManage) openCreate(cell.iso!);
                  }}
                  className={`min-h-[88px] cursor-pointer rounded-lg border p-2 transition-colors ${
                    isToday
                      ? 'border-[#d99b26] bg-[#d99b26]/8'
                      : 'border-[#16223a] bg-[#080f1c] hover:border-[#2c426b]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className={`text-xs font-bold tabular-nums ${isToday ? 'text-[#ebb13f]' : 'text-slate-300'}`}>
                      {cell.day}
                    </span>
                    {dayHearings.length > 0 && (
                      <span className="text-[10px] font-bold text-amber-300 tabular-nums">
                        {dayHearings.length} جلسة
                      </span>
                    )}
                  </div>
                  <div className="mt-1.5 space-y-1">
                    {dayHearings.slice(0, 2).map((h) => {
                      const cs = cases.find((c) => c.id === h.caseId);
                      return (
                        <button
                          key={h.id}
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openEdit(h);
                          }}
                          className="block w-full truncate rounded bg-[#142038] px-1.5 py-0.5 text-right text-[10px] text-slate-200 hover:bg-[#d97228]/30"
                        >
                          {h.time} · {cs ? `${cs.courtCaseNumber}/${cs.year}` : h.court}
                        </button>
                      );
                    })}
                    {dayHearings.length > 2 && (
                      <p className="text-[10px] text-slate-500">+{dayHearings.length - 2} أخرى</p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* List / Table of Filtered Hearings */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={CalendarDays}
          title="لا توجد جلسات في هذه الفترة"
          description="يمكنك تغيير الفترة الزمنية أو جدولة جلسة جديدة."
          actionLabel={canManage ? 'جدولة جلسة جديدة' : undefined}
          onAction={() => openCreate()}
        />
      ) : (
        <div className="print-surface overflow-x-auto rounded-xl border border-[#1a2742] bg-[#0b1220]">
          <table className="print-table w-full min-w-[900px] text-right text-sm">
            <thead>
              <tr className="border-b border-[#192640] text-xs text-slate-400">
                <th className="py-3 pr-5 pl-3 font-medium">التاريخ والوقت</th>
                <th className="py-3 px-3 font-medium">التنبيه</th>
                <th className="py-3 px-3 font-medium">القضية</th>
                <th className="py-3 px-3 font-medium">الموكل</th>
                <th className="py-3 px-3 font-medium">المحكمة والدائرة</th>
                <th className="py-3 px-3 font-medium">المحامي المكلف</th>
                <th className="py-3 px-3 font-medium">القرار الصادر / ملاحظات</th>
                <th className="no-print py-3 pl-5 pr-3 font-medium">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#152138]">
              {filtered.map((h) => {
                const cs = cases.find((c) => c.id === h.caseId);
                const cl = clients.find((c) => c.id === h.clientId);
                const alert = !h.completed ? getHearingAlertLabel(h.date) : null;
                const passed = daysUntil(h.date) < 0 && !h.completed;
                return (
                  <tr key={h.id} className="transition-colors hover:bg-[#101a2e]">
                    <td className="py-3 pr-5 pl-3 tabular-nums">
                      <p className="font-semibold text-white">{formatDate(h.date, settings.dateFormat)}</p>
                      <p className="font-mono text-xs text-slate-400">{h.time}</p>
                    </td>
                    <td className="py-3 px-3 text-xs font-semibold whitespace-nowrap">
                      {h.completed ? (
                        <span className="inline-flex items-center gap-1 text-emerald-300">
                          <CheckCircle2 className="h-3.5 w-3.5" /> منتهية
                        </span>
                      ) : alert ? (
                        <span className={alert.urgent ? 'text-amber-300' : 'text-sky-300'}>
                          {alert.label}
                        </span>
                      ) : passed ? (
                        <span className="text-rose-400">بانتظار تسجيل القرار</span>
                      ) : (
                        <span className="text-slate-500">مجدولة</span>
                      )}
                    </td>
                    <td className="py-3 px-3 font-mono text-xs text-[#ebb13f] tabular-nums">
                      {cs ? (
                        <button
                          type="button"
                          onClick={() => onNavigate('cases', { caseId: cs.id })}
                          className="hover:underline"
                        >
                          {cs.courtCaseNumber}/{cs.year}
                        </button>
                      ) : (
                        '—'
                      )}
                    </td>
                    <td className="py-3 px-3 font-medium text-white">{cl?.fullName ?? '—'}</td>
                    <td className="py-3 px-3 text-slate-300">
                      <p>{h.court}</p>
                      <p className="text-xs text-slate-500">{h.circuit}</p>
                    </td>
                    <td className="py-3 px-3 text-slate-300">{h.lawyerName}</td>
                    <td className="py-3 px-3 text-xs text-slate-400 max-w-[240px]">
                      {h.decision ? (
                        <span className="text-slate-200">{h.decision}</span>
                      ) : (
                        h.preNotes || '—'
                      )}
                    </td>
                    <td className="no-print py-3 pl-5 pr-3">
                      {canManage && (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEdit(h)}
                            className="rounded-lg p-1.5 text-slate-300 hover:bg-[#16233c] hover:text-[#ebb13f]"
                            title="تعديل / تسجيل قرار"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(h)}
                            className="rounded-lg p-1.5 text-rose-400 hover:bg-rose-500/10"
                            title="حذف"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'تحديث الجلسة وتسجيل القرار' : 'جدولة جلسة جديدة'}
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className={labelClass}>القضية *</label>
              <select
                value={caseId}
                onChange={(e) => handleCaseSelect(e.target.value)}
                className={inputClass}
                required
              >
                {cases.map((c) => {
                  const cl = clients.find((x) => x.id === c.clientId);
                  return (
                    <option key={c.id} value={c.id}>
                      {c.courtCaseNumber}/{c.year} — {cl?.fullName ?? ''} ({c.caseType})
                    </option>
                  );
                })}
              </select>
            </div>
            <div>
              <label className={labelClass}>تاريخ الجلسة *</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className={inputClass}
                required
              />
            </div>
            <div>
              <label className={labelClass}>وقت الجلسة</label>
              <input
                type="time"
                value={time}
                onChange={(e) => setTime(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>المحكمة *</label>
              <input
                type="text"
                value={court}
                onChange={(e) => setCourt(e.target.value)}
                className={inputClass}
                required
              />
            </div>
            <div>
              <label className={labelClass}>الدائرة</label>
              <input
                type="text"
                value={circuit}
                onChange={(e) => setCircuit(e.target.value)}
                className={inputClass}
              />
            </div>
            <div className="sm:col-span-2">
              <label className={labelClass}>المحامي المكلف بالحضور</label>
              <input
                type="text"
                value={lawyerName}
                onChange={(e) => setLawyerName(e.target.value)}
                className={inputClass}
              />
            </div>
            <div className="sm:col-span-2">
              <label className={labelClass}>ملاحظات ما قبل الجلسة</label>
              <textarea
                rows={2}
                value={preNotes}
                onChange={(e) => setPreNotes(e.target.value)}
                placeholder="مستندات مطلوبة أو طلبات الجلسة..."
                className={inputClass}
              />
            </div>
            <div className="sm:col-span-2">
              <label className={labelClass}>القرار الصادر بالجلسة</label>
              <textarea
                rows={2}
                value={decision}
                onChange={(e) => setDecision(e.target.value)}
                placeholder="يُسجل تلقائياً أيضاً في الخط الزمني للقضية..."
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>تاريخ الجلسة القادمة (إن تأجلت)</label>
              <input
                type="date"
                value={nextHearingDate}
                onChange={(e) => setNextHearingDate(e.target.value)}
                className={inputClass}
              />
            </div>
            <div className="flex flex-col justify-end gap-2 pb-1 text-xs text-slate-300">
              {nextHearingDate && (
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={autoScheduleNext}
                    onChange={(e) => setAutoScheduleNext(e.target.checked)}
                    className="h-4 w-4 accent-[#d97228]"
                  />
                  إنشاء الجلسة القادمة تلقائياً بالتقويم
                </label>
              )}
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={completed}
                  onChange={(e) => setCompleted(e.target.checked)}
                  className="h-4 w-4 accent-[#d97228]"
                />
                تمت الجلسة (مكتملة)
              </label>
            </div>
          </div>
          <div className="flex justify-end gap-3 border-t border-[#192640] pt-4">
            <button type="button" onClick={() => setModalOpen(false)} className={secondaryBtnClass}>
              إلغاء
            </button>
            <button type="submit" className={primaryBtnClass}>
              حفظ الجلسة
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) void deleteHearing(deleteTarget.id);
        }}
        title="تأكيد حذف الجلسة"
        message={deleteTarget ? `هل أنت متأكد من حذف جلسة يوم ${deleteTarget.date}؟` : ''}
      />
    </div>
  );
};
