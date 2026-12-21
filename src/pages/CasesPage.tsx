import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Briefcase,
  Clock,
  Edit3,
  Eye,
  Plus,
  Printer,
  Search,
  Trash2,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { AppPage, CaseEventKind, CaseRecord, CaseStatus, CaseType } from '../types';
import {
  CASE_STATUS_TEXT_COLOR,
  CASE_STATUSES,
  CASE_TYPES,
  CLIENT_ROLES,
} from '../utils/constants';
import { formatCurrency, formatDate, todayISO } from '../utils/format';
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

const EVENT_KIND_LABELS: Record<CaseEventKind, string> = {
  filing: 'قيد وإجراء افتتاحي',
  procedure: 'إجراء قانوني',
  hearing: 'جلسة',
  decision: 'قرار صادر',
  memo: 'مذكرة قانونية',
  judgment: 'حكم',
  note: 'ملاحظة داخلية',
};

export const CasesPage: React.FC<{
  initialCaseId?: string;
  initialClientId?: string;
  onNavigate: (page: AppPage, payload?: { clientId?: string; caseId?: string }) => void;
}> = ({ initialCaseId, initialClientId, onNavigate }) => {
  const {
    cases,
    clients,
    caseEvents,
    hearings,
    documents,
    transactions,
    tasks,
    settings,
    currentUser,
    hasPermission,
    saveCase,
    deleteCase,
    saveCaseEvent,
    deleteCaseEvent,
    notify,
  } = useApp();

  const [selectedCaseId, setSelectedCaseId] = useState<string | null>(initialCaseId ?? null);
  const [query, setQuery] = useState('');
  const [filterType, setFilterType] = useState<string>('');
  const [filterStatus, setFilterStatus] = useState<string>('');
  const [filterYear, setFilterYear] = useState<string>('');
  const [filterClient, setFilterClient] = useState<string>(initialClientId ?? '');
  const [filterCourt, setFilterCourt] = useState<string>('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CaseRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CaseRecord | null>(null);
  const [detailTab, setDetailTab] = useState<
    'overview' | 'timeline' | 'hearings' | 'decisions' | 'memos' | 'docs' | 'finance' | 'tasks' | 'notes'
  >('overview');

  // Case form state
  const [courtCaseNumber, setCourtCaseNumber] = useState('');
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [clientId, setClientId] = useState('');
  const [clientRole, setClientRole] = useState('مدعي');
  const [opponents, setOpponents] = useState('');
  const [caseType, setCaseType] = useState<CaseType>('مدني');
  const [status, setStatus] = useState<CaseStatus>('جديدة');
  const [court, setCourt] = useState('');
  const [circuit, setCircuit] = useState('');
  const [prosecution, setProsecution] = useState('');
  const [policeReportNumber, setPoliceReportNumber] = useState('');
  const [registryNumber, setRegistryNumber] = useState('');
  const [totalNumber, setTotalNumber] = useState('');
  const [lawyerName, setLawyerName] = useState(settings.advisorName);
  const [filingDate, setFilingDate] = useState(todayISO());
  const [startDate, setStartDate] = useState(todayISO());
  const [agreedFee, setAgreedFee] = useState('');
  const [summary, setSummary] = useState('');
  const [formError, setFormError] = useState('');

  // Add event / memo / decision / note inline modal
  const [eventModalOpen, setEventModalOpen] = useState(false);
  const [evKind, setEvKind] = useState<CaseEventKind>('procedure');
  const [evTitle, setEvTitle] = useState('');
  const [evContent, setEvContent] = useState('');
  const [evDate, setEvDate] = useState(todayISO());

  const availableYears = useMemo(() => {
    const s = new Set(cases.map((c) => c.year));
    return Array.from(s).sort((a, b) => b.localeCompare(a));
  }, [cases]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return cases
      .filter((c) => {
        if (filterType && c.caseType !== filterType) return false;
        if (filterStatus && c.status !== filterStatus) return false;
        if (filterYear && c.year !== filterYear) return false;
        if (filterClient && c.clientId !== filterClient) return false;
        if (filterCourt && !c.court.toLowerCase().includes(filterCourt.trim().toLowerCase())) return false;
        if (!q) return true;
        const cl = clients.find((x) => x.id === c.clientId);
        return (
          c.internalNumber.toLowerCase().includes(q) ||
          c.courtCaseNumber.toLowerCase().includes(q) ||
          c.opponents.toLowerCase().includes(q) ||
          c.court.toLowerCase().includes(q) ||
          c.lawyerName.toLowerCase().includes(q) ||
          (cl?.fullName.toLowerCase().includes(q) ?? false)
        );
      })
      .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  }, [cases, clients, query, filterType, filterStatus, filterYear, filterClient, filterCourt]);

  const selectedCase = cases.find((c) => c.id === selectedCaseId) ?? null;

  const openCreate = () => {
    if (clients.length === 0) {
      notify('warning', 'يجب إضافة عميل واحد على الأقل قبل إنشاء قضية لربطها به.');
      onNavigate('clients');
      return;
    }
    setEditing(null);
    setCourtCaseNumber('');
    setYear(String(new Date().getFullYear()));
    setClientId(filterClient || clients[0].id);
    setClientRole('مدعي');
    setOpponents('');
    setCaseType('مدني');
    setStatus('جديدة');
    setCourt('');
    setCircuit('');
    setProsecution('');
    setPoliceReportNumber('');
    setRegistryNumber('');
    setTotalNumber('');
    setLawyerName(settings.advisorName);
    setFilingDate(todayISO());
    setStartDate(todayISO());
    setAgreedFee('');
    setSummary('');
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (c: CaseRecord) => {
    setEditing(c);
    setCourtCaseNumber(c.courtCaseNumber);
    setYear(c.year);
    setClientId(c.clientId);
    setClientRole(c.clientRole);
    setOpponents(c.opponents);
    setCaseType(c.caseType);
    setStatus(c.status);
    setCourt(c.court);
    setCircuit(c.circuit);
    setProsecution(c.prosecution ?? '');
    setPoliceReportNumber(c.policeReportNumber ?? '');
    setRegistryNumber(c.registryNumber ?? '');
    setTotalNumber(c.totalNumber ?? '');
    setLawyerName(c.lawyerName);
    setFilingDate(c.filingDate);
    setStartDate(c.startDate);
    setAgreedFee(c.agreedFee ? String(c.agreedFee) : '');
    setSummary(c.summary ?? '');
    setFormError('');
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!clientId) {
      setFormError('يجب اختيار الموكل المرتبط بالقضية.');
      return;
    }
    if (!courtCaseNumber.trim() || !court.trim()) {
      setFormError('يرجى إدخال رقم القضية بالمحكمة واسم المحكمة.');
      return;
    }
    await saveCase({
      id: editing?.id,
      courtCaseNumber,
      year,
      clientId,
      clientRole,
      opponents,
      caseType,
      status,
      court,
      circuit,
      prosecution: prosecution.trim() || undefined,
      policeReportNumber: policeReportNumber.trim() || undefined,
      registryNumber: registryNumber.trim() || undefined,
      totalNumber: totalNumber.trim() || undefined,
      lawyerName,
      filingDate,
      startDate,
      agreedFee: agreedFee ? Number(agreedFee) : undefined,
      summary: summary.trim() || undefined,
    });
    setModalOpen(false);
  };

  const openAddEvent = (kind: CaseEventKind) => {
    setEvKind(kind);
    setEvTitle('');
    setEvContent('');
    setEvDate(todayISO());
    setEventModalOpen(true);
  };

  const handleSaveEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCase || !evTitle.trim()) return;
    await saveCaseEvent({
      caseId: selectedCase.id,
      kind: evKind,
      title: evTitle,
      content: evContent,
      date: evDate,
      authorName: currentUser?.fullName ?? settings.advisorName,
    });
    setEventModalOpen(false);
  };

  // Detailed Case File View (10 Sections + Timeline)
  if (selectedCase) {
    const cl = clients.find((x) => x.id === selectedCase.clientId);
    const allEvents = caseEvents
      .filter((e) => e.caseId === selectedCase.id)
      .sort((a, b) => a.date.localeCompare(b.date));
    const caseHearings = hearings
      .filter((h) => h.caseId === selectedCase.id)
      .sort((a, b) => b.date.localeCompare(a.date));
    const decisions = allEvents.filter(
      (e) => e.kind === 'decision' || e.kind === 'judgment' || e.kind === 'hearing'
    );
    const memos = allEvents.filter((e) => e.kind === 'memo');
    const internalNotes = allEvents.filter((e) => e.kind === 'note');
    const caseDocs = documents.filter((d) => d.caseId === selectedCase.id);
    const casePayments = transactions
      .filter((t) => t.caseId === selectedCase.id)
      .sort((a, b) => b.date.localeCompare(a.date));
    const caseTasks = tasks.filter((t) => t.caseId === selectedCase.id);

    const paidTotal = casePayments
      .filter((t) => t.type === 'income')
      .reduce((s, t) => s + t.amount, 0);
    const expenseTotal = casePayments
      .filter((t) => t.type === 'expense')
      .reduce((s, t) => s + t.amount, 0);

    return (
      <div className="space-y-6">
        <PrintHeader
          settings={settings}
          title={`ملف القضية رقم ${selectedCase.courtCaseNumber} لسنة ${selectedCase.year}`}
          subtitle={`${selectedCase.internalNumber} · ${selectedCase.caseType} · ${selectedCase.court}`}
        />

        <div className="no-print flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setSelectedCaseId(null)}
            className={secondaryBtnClass}
          >
            <ArrowRight className="h-4 w-4" />
            العودة لقائمة القضايا
          </button>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => window.print()} className={secondaryBtnClass}>
              <Printer className="h-4 w-4" />
              طباعة الملف
            </button>
            {hasPermission('cases_edit') && (
              <>
                <button
                  type="button"
                  onClick={() => openAddEvent('procedure')}
                  className={secondaryBtnClass}
                >
                  <Plus className="h-4 w-4" />
                  إجراء جديد
                </button>
                <button type="button" onClick={() => openEdit(selectedCase)} className={goldBtnClass}>
                  <Edit3 className="h-4 w-4" />
                  تعديل القضية
                </button>
              </>
            )}
          </div>
        </div>

        {/* Summary Header */}
        <section className="print-surface rounded-xl border border-[#1a2742] bg-[#0b1220] p-6">
          <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
            <div>
              <p className="font-mono text-xs text-[#ebb13f] tabular-nums">
                {selectedCase.internalNumber} · {selectedCase.caseType}
              </p>
              <h2 className="mt-1 text-2xl font-bold text-white tabular-nums">
                قضية رقم {selectedCase.courtCaseNumber} لسنة {selectedCase.year}
              </h2>
              <p className="mt-1 text-sm text-slate-300">
                {selectedCase.court} · {selectedCase.circuit || 'الدائرة غير محددة'}
              </p>
            </div>
            <div className="text-right md:text-left">
              <p className="text-xs text-slate-400">حالة القضية</p>
              <p className={`mt-1 text-base font-bold ${CASE_STATUS_TEXT_COLOR[selectedCase.status]}`}>
                {selectedCase.status}
              </p>
            </div>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 border-t border-[#192640] pt-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <p className="text-xs text-slate-400">الموكل ({selectedCase.clientRole})</p>
              <button
                type="button"
                onClick={() => cl && onNavigate('clients', { clientId: cl.id })}
                className="mt-0.5 font-semibold text-[#ebb13f] hover:underline"
              >
                {cl?.fullName ?? 'غير مربوط'}
              </button>
            </div>
            <div>
              <p className="text-xs text-slate-400">الخصم / الخصوم</p>
              <p className="mt-0.5 text-slate-200">{selectedCase.opponents || '—'}</p>
            </div>
            <div>
              <p className="text-xs text-slate-400">المحامي المسؤول</p>
              <p className="mt-0.5 text-slate-200">{selectedCase.lawyerName}</p>
            </div>
            <div>
              <p className="text-xs text-slate-400">تاريخ القيد</p>
              <p className="mt-0.5 text-slate-200 tabular-nums">
                {formatDate(selectedCase.filingDate, settings.dateFormat)}
              </p>
            </div>
          </div>
        </section>

        {/* Sub-Tabs covering all 10 required sections + Timeline */}
        <div className="no-print flex flex-wrap gap-1 rounded-xl border border-[#1a2742] bg-[#0b1220] p-1.5">
          {[
            { id: 'overview', label: 'البيانات والأطراف' },
            { id: 'timeline', label: `الخط الزمني (${allEvents.length})` },
            { id: 'hearings', label: `الجلسات (${caseHearings.length})` },
            { id: 'decisions', label: `القرارات (${decisions.length})` },
            { id: 'memos', label: `المذكرات (${memos.length})` },
            { id: 'docs', label: `المستندات (${caseDocs.length})` },
            { id: 'finance', label: `الأتعاب والمدفوعات` },
            { id: 'tasks', label: `المهام (${caseTasks.length})` },
            { id: 'notes', label: `ملاحظات داخلية (${internalNotes.length})` },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setDetailTab(tab.id as typeof detailTab)}
              className={`rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                detailTab === tab.id
                  ? 'bg-[#d97228] text-white'
                  : 'text-slate-300 hover:bg-[#132036] hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <section className="print-surface rounded-xl border border-[#1a2742] bg-[#0b1220] p-6">
          {detailTab === 'overview' && (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              <div className="space-y-3 text-sm">
                <h3 className="border-b border-[#192640] pb-2 text-base font-bold text-white">
                  1. البيانات الأساسية والجهات القضائية
                </h3>
                <DetailRow label="الرقم الداخلي" value={selectedCase.internalNumber} mono />
                <DetailRow label="رقم القضية بالمحكمة" value={`${selectedCase.courtCaseNumber} / ${selectedCase.year}`} mono />
                <DetailRow label="نوع القضية" value={selectedCase.caseType} />
                <DetailRow label="المحكمة" value={selectedCase.court} />
                <DetailRow label="الدائرة" value={selectedCase.circuit || '—'} />
                <DetailRow label="النيابة المختصة" value={selectedCase.prosecution || '—'} />
                <DetailRow label="رقم المحضر" value={selectedCase.policeReportNumber || '—'} mono />
                <DetailRow label="رقم الحصر" value={selectedCase.registryNumber || '—'} mono />
                <DetailRow label="الرقم الكلي" value={selectedCase.totalNumber || '—'} mono />
                <DetailRow label="تاريخ بداية العمل" value={formatDate(selectedCase.startDate, settings.dateFormat)} />
              </div>
              <div className="space-y-3 text-sm">
                <h3 className="border-b border-[#192640] pb-2 text-base font-bold text-white">
                  2. بيانات الموكل والخصوم وموضوع الدعوى
                </h3>
                <DetailRow label="اسم الموكل" value={cl?.fullName ?? '—'} />
                <DetailRow label="هاتف الموكل" value={cl?.phone ?? '—'} mono />
                <DetailRow label="صفة الموكل" value={selectedCase.clientRole} />
                <DetailRow label="الخصم أو الخصوم" value={selectedCase.opponents || '—'} />
                <DetailRow
                  label="الأتعاب المتفق عليها"
                  value={selectedCase.agreedFee ? formatCurrency(selectedCase.agreedFee, settings.currency) : '—'}
                />
                <div className="pt-2">
                  <p className="text-xs text-slate-400">ملخص وموضوع القضية</p>
                  <p className="mt-1.5 whitespace-pre-line rounded-lg border border-[#192640] bg-[#080f1d] p-3 leading-7 text-slate-200">
                    {selectedCase.summary || 'لم يُضف ملخص بعد.'}
                  </p>
                </div>
              </div>
            </div>
          )}

          {detailTab === 'timeline' && (
            <div>
              <div className="mb-5 flex items-center justify-between">
                <h3 className="flex items-center gap-2 text-base font-bold text-white">
                  <Clock className="h-4 w-4 text-[#ebb13f]" />
                  الخط الزمني للقضية (من أول إجراء حتى آخر إجراء)
                </h3>
                {hasPermission('cases_edit') && (
                  <button
                    type="button"
                    onClick={() => openAddEvent('procedure')}
                    className={primaryBtnClass}
                  >
                    <Plus className="h-4 w-4" />
                    إضافة إجراء
                  </button>
                )}
              </div>
              {allEvents.length === 0 ? (
                <p className="py-8 text-center text-sm text-slate-400">لا توجد أحداث مسجلة بعد.</p>
              ) : (
                <div className="relative space-y-4 border-r border-[#243657] pr-6">
                  {allEvents.map((ev) => (
                    <div key={ev.id} className="relative rounded-lg border border-[#192640] bg-[#080f1d] p-4">
                      <span className="absolute -right-[31px] top-5 h-3 w-3 rounded-full border-2 border-[#0b1220] bg-[#d99b26]" />
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <p className="text-xs text-[#ebb13f]">
                            {EVENT_KIND_LABELS[ev.kind]} · {formatDate(ev.date, settings.dateFormat)} · {ev.authorName}
                          </p>
                          <h4 className="mt-1 text-sm font-bold text-white">{ev.title}</h4>
                          {ev.content && (
                            <p className="mt-1.5 whitespace-pre-line text-sm leading-6 text-slate-300">
                              {ev.content}
                            </p>
                          )}
                        </div>
                        {hasPermission('cases_edit') && (
                          <button
                            type="button"
                            onClick={() => void deleteCaseEvent(ev.id)}
                            className="no-print text-slate-500 hover:text-rose-400"
                            title="حذف السجل"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {detailTab === 'hearings' && (
            <div>
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-base font-bold text-white">سجل الجلسات</h3>
                <button
                  type="button"
                  onClick={() => onNavigate('hearings', { caseId: selectedCase.id })}
                  className="no-print text-xs font-semibold text-[#ebb13f] hover:underline"
                >
                  جدولة جلسة جديدة
                </button>
              </div>
              {caseHearings.length === 0 ? (
                <p className="py-6 text-center text-sm text-slate-400">لا توجد جلسات مسجلة لهذه القضية.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="print-table w-full min-w-[600px] text-right text-sm">
                    <thead>
                      <tr className="border-b border-[#192640] text-xs text-slate-400">
                        <th className="py-2 pl-3">التاريخ والوقت</th>
                        <th className="py-2 px-3">المحكمة والدائرة</th>
                        <th className="py-2 px-3">ملاحظات قبل الجلسة</th>
                        <th className="py-2 pr-3">القرار الصادر</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#152138]">
                      {caseHearings.map((h) => (
                        <tr key={h.id}>
                          <td className="py-2.5 pl-3 tabular-nums">
                            {formatDate(h.date, settings.dateFormat)} · {h.time}
                          </td>
                          <td className="py-2.5 px-3 text-slate-300">
                            {h.court} · {h.circuit}
                          </td>
                          <td className="py-2.5 px-3 text-slate-400">{h.preNotes || '—'}</td>
                          <td className="py-2.5 pr-3 text-slate-200">{h.decision || 'لم يصدر بعد'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {(detailTab === 'decisions' || detailTab === 'memos' || detailTab === 'notes') && (
            <EventSectionList
              title={
                detailTab === 'decisions'
                  ? 'القرارات الصادرة والأحكام'
                  : detailTab === 'memos'
                  ? 'المذكرات القانونية'
                  : 'الملاحظات الداخلية'
              }
              items={detailTab === 'decisions' ? decisions : detailTab === 'memos' ? memos : internalNotes}
              canEdit={hasPermission('cases_edit')}
              dateFormat={settings.dateFormat}
              onAdd={() =>
                openAddEvent(
                  detailTab === 'decisions' ? 'decision' : detailTab === 'memos' ? 'memo' : 'note'
                )
              }
              onDelete={(id) => void deleteCaseEvent(id)}
            />
          )}

          {detailTab === 'docs' && (
            <div>
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-base font-bold text-white">المستندات والمرفقات</h3>
                <button
                  type="button"
                  onClick={() => onNavigate('documents', { caseId: selectedCase.id })}
                  className="no-print text-xs font-semibold text-[#ebb13f] hover:underline"
                >
                  رفع / فتح الأرشيف
                </button>
              </div>
              {caseDocs.length === 0 ? (
                <p className="py-6 text-center text-sm text-slate-400">لا توجد مستندات مرتبطة بهذه القضية.</p>
              ) : (
                <ul className="divide-y divide-[#152138] text-sm">
                  {caseDocs.map((d) => (
                    <li key={d.id} className="flex items-center justify-between py-2.5">
                      <div>
                        <p className="font-semibold text-white">{d.title}</p>
                        <p className="text-xs text-slate-400">
                          {d.category} · {d.fileName}
                        </p>
                      </div>
                      <span className="text-xs text-slate-500">
                        {formatDate(d.createdAt, settings.dateFormat)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}

          {detailTab === 'finance' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-lg border border-[#192640] bg-[#080f1d] p-4">
                  <p className="text-xs text-slate-400">الأتعاب المتفق عليها</p>
                  <p className="mt-1 text-lg font-bold text-white tabular-nums">
                    {formatCurrency(selectedCase.agreedFee ?? 0, settings.currency)}
                  </p>
                </div>
                <div className="rounded-lg border border-[#192640] bg-[#080f1d] p-4">
                  <p className="text-xs text-slate-400">المدفوع للقضية</p>
                  <p className="mt-1 text-lg font-bold text-emerald-300 tabular-nums">
                    {formatCurrency(paidTotal, settings.currency)}
                  </p>
                </div>
                <div className="rounded-lg border border-[#192640] bg-[#080f1d] p-4">
                  <p className="text-xs text-slate-400">مصروفات القضية</p>
                  <p className="mt-1 text-lg font-bold text-rose-400 tabular-nums">
                    {formatCurrency(expenseTotal, settings.currency)}
                  </p>
                </div>
              </div>
              {casePayments.length > 0 && (
                <div className="overflow-x-auto">
                  <table className="print-table w-full min-w-[540px] text-right text-sm">
                    <thead>
                      <tr className="border-b border-[#192640] text-xs text-slate-400">
                        <th className="py-2 pl-3">الإيصال</th>
                        <th className="py-2 px-3">النوع</th>
                        <th className="py-2 px-3">التاريخ</th>
                        <th className="py-2 px-3">الوصف</th>
                        <th className="py-2 pr-3">المبلغ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#152138]">
                      {casePayments.map((t) => (
                        <tr key={t.id}>
                          <td className="py-2 pl-3 font-mono text-xs text-[#ebb13f]">{t.receiptNumber}</td>
                          <td className="py-2 px-3 text-xs">{t.type === 'income' ? 'إيراد' : 'مصروف'}</td>
                          <td className="py-2 px-3 tabular-nums">{formatDate(t.date, settings.dateFormat)}</td>
                          <td className="py-2 px-3 text-slate-300">{t.description}</td>
                          <td
                            className={`py-2 pr-3 font-bold tabular-nums ${
                              t.type === 'income' ? 'text-emerald-300' : 'text-rose-400'
                            }`}
                          >
                            {formatCurrency(t.amount, settings.currency)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {detailTab === 'tasks' && (
            <div>
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-base font-bold text-white">المهام المطلوبة للقضية</h3>
                <button
                  type="button"
                  onClick={() => onNavigate('tasks')}
                  className="no-print text-xs font-semibold text-[#ebb13f] hover:underline"
                >
                  إدارة المهام
                </button>
              </div>
              {caseTasks.length === 0 ? (
                <p className="py-6 text-center text-sm text-slate-400">لا توجد مهام مرتبطة بهذه القضية.</p>
              ) : (
                <ul className="divide-y divide-[#152138] text-sm">
                  {caseTasks.map((t) => (
                    <li key={t.id} className="flex items-center justify-between py-2.5">
                      <div>
                        <p className="font-semibold text-white">{t.title}</p>
                        <p className="text-xs text-slate-400">
                          {t.assigneeName} · استحقاق {formatDate(t.dueDate, settings.dateFormat)}
                        </p>
                      </div>
                      <span className="text-xs font-semibold text-[#ebb13f]">{t.status}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </section>

        {/* Add Event Modal */}
        <Modal
          open={eventModalOpen}
          onClose={() => setEventModalOpen(false)}
          title={`إضافة ${EVENT_KIND_LABELS[evKind]}`}
          size="md"
        >
          <form onSubmit={handleSaveEvent} className="space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className={labelClass}>نوع الإجراء</label>
                <select
                  value={evKind}
                  onChange={(e) => setEvKind(e.target.value as CaseEventKind)}
                  className={inputClass}
                >
                  {Object.entries(EVENT_KIND_LABELS).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelClass}>التاريخ</label>
                <input
                  type="date"
                  value={evDate}
                  onChange={(e) => setEvDate(e.target.value)}
                  className={inputClass}
                />
              </div>
            </div>
            <div>
              <label className={labelClass}>العنوان *</label>
              <input
                type="text"
                value={evTitle}
                onChange={(e) => setEvTitle(e.target.value)}
                placeholder="مثال: تقديم مذكرة دفاع أو صدور قرار تأجيل"
                className={inputClass}
                required
              />
            </div>
            <div>
              <label className={labelClass}>التفاصيل</label>
              <textarea
                rows={4}
                value={evContent}
                onChange={(e) => setEvContent(e.target.value)}
                placeholder="اكتب نص القرار أو المذكرة أو تفاصيل الإجراء..."
                className={inputClass}
              />
            </div>
            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => setEventModalOpen(false)} className={secondaryBtnClass}>
                إلغاء
              </button>
              <button type="submit" className={primaryBtnClass}>
                حفظ في ملف القضية
              </button>
            </div>
          </form>
        </Modal>

        {/* Case Edit Modal inside detail view */}
        <Modal
          open={modalOpen}
          onClose={() => setModalOpen(false)}
          title={editing ? 'تعديل بيانات القضية' : 'تسجيل قضية جديدة'}
          size="xl"
        >
          <CaseForm
            {...{
              clients,
              courtCaseNumber,
              setCourtCaseNumber,
              year,
              setYear,
              clientId,
              setClientId,
              clientRole,
              setClientRole,
              opponents,
              setOpponents,
              caseType,
              setCaseType,
              status,
              setStatus,
              court,
              setCourt,
              circuit,
              setCircuit,
              prosecution,
              setProsecution,
              policeReportNumber,
              setPoliceReportNumber,
              registryNumber,
              setRegistryNumber,
              totalNumber,
              setTotalNumber,
              lawyerName,
              setLawyerName,
              filingDate,
              setFilingDate,
              startDate,
              setStartDate,
              agreedFee,
              setAgreedFee,
              summary,
              setSummary,
              formError,
              handleSubmit,
              onCancel: () => setModalOpen(false),
              isEditing: Boolean(editing),
            }}
          />
        </Modal>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-bold text-white">إدارة القضايا</h2>
          <p className="mt-1 text-sm text-slate-400">
            إجمالي القضايا: <span className="font-bold text-white tabular-nums">{cases.length}</span> ·
            النتائج المعروضة: <span className="font-bold text-[#ebb13f] tabular-nums">{filtered.length}</span>
          </p>
        </div>
        {hasPermission('cases_add') && (
          <button type="button" onClick={openCreate} className={goldBtnClass}>
            <Plus className="h-4 w-4" />
            قضية جديدة
          </button>
        )}
      </div>

      {/* Advanced Search & Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#1a2742] bg-[#0b1220] p-4 sm:grid-cols-2 lg:grid-cols-6">
        <div className="relative lg:col-span-2">
          <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="بحث برقم القضية، الموكل، الخصم، المحكمة..."
            className={`${inputClass} pr-10`}
          />
        </div>
        <select value={filterType} onChange={(e) => setFilterType(e.target.value)} className={inputClass}>
          <option value="">كل الأنواع</option>
          {CASE_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
        <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className={inputClass}>
          <option value="">كل الحالات</option>
          {CASE_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select value={filterYear} onChange={(e) => setFilterYear(e.target.value)} className={inputClass}>
          <option value="">كل السنوات</option>
          {availableYears.map((y) => (
            <option key={y} value={y}>
              {y}
            </option>
          ))}
        </select>
        <select value={filterClient} onChange={(e) => setFilterClient(e.target.value)} className={inputClass}>
          <option value="">كل العملاء</option>
          {clients.map((c) => (
            <option key={c.id} value={c.id}>
              {c.fullName}
            </option>
          ))}
        </select>
        <input
          type="text"
          value={filterCourt}
          onChange={(e) => setFilterCourt(e.target.value)}
          placeholder="تصفية حسب المحكمة..."
          className={`${inputClass} sm:col-span-2 lg:col-span-3`}
        />
        <div className="flex items-center justify-end lg:col-span-3">
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setFilterType('');
              setFilterStatus('');
              setFilterYear('');
              setFilterClient('');
              setFilterCourt('');
            }}
            className="text-xs font-semibold text-slate-400 hover:text-[#ebb13f]"
          >
            إعادة ضبط الفلاتر
          </button>
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="لا توجد قضايا مطابقة"
          description="ابدأ بتسجيل أول قضية وربطها بموكل لمتابعة الجلسات والمستندات والخط الزمني."
          actionLabel={hasPermission('cases_add') ? 'تسجيل أول قضية' : undefined}
          onAction={openCreate}
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-[#1a2742] bg-[#0b1220]">
          <table className="w-full min-w-[920px] text-right text-sm">
            <thead>
              <tr className="border-b border-[#192640] text-xs text-slate-400">
                <th className="py-3 pr-5 pl-3 font-medium">الرقم الداخلي</th>
                <th className="py-3 px-3 font-medium">رقم القضية / السنة</th>
                <th className="py-3 px-3 font-medium">الموكل</th>
                <th className="py-3 px-3 font-medium">النوع</th>
                <th className="py-3 px-3 font-medium">المحكمة والدائرة</th>
                <th className="py-3 px-3 font-medium">الحالة</th>
                <th className="py-3 pl-5 pr-3 font-medium">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#152138]">
              {filtered.map((c) => {
                const cl = clients.find((x) => x.id === c.clientId);
                return (
                  <tr key={c.id} className="transition-colors hover:bg-[#101a2e]">
                    <td className="py-3 pr-5 pl-3 font-mono text-xs text-[#ebb13f] tabular-nums">
                      {c.internalNumber}
                    </td>
                    <td className="py-3 px-3 font-mono text-xs font-semibold text-white tabular-nums">
                      {c.courtCaseNumber} / {c.year}
                    </td>
                    <td className="py-3 px-3">
                      <button
                        type="button"
                        onClick={() => setSelectedCaseId(c.id)}
                        className="font-semibold text-white hover:text-[#ebb13f] text-right"
                      >
                        {cl?.fullName ?? 'غير مربوط'}
                      </button>
                      <p className="text-xs text-slate-500">ضد: {c.opponents || '—'}</p>
                    </td>
                    <td className="py-3 px-3 text-slate-300">{c.caseType}</td>
                    <td className="py-3 px-3 text-slate-300">
                      <p>{c.court}</p>
                      <p className="text-xs text-slate-500">{c.circuit}</p>
                    </td>
                    <td className={`py-3 px-3 text-xs font-semibold ${CASE_STATUS_TEXT_COLOR[c.status]}`}>
                      {c.status}
                    </td>
                    <td className="py-3 pl-5 pr-3">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedCaseId(c.id)}
                          className="rounded-lg p-1.5 text-slate-300 hover:bg-[#16233c] hover:text-[#ebb13f]"
                          title="فتح ملف القضية"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        {hasPermission('cases_edit') && (
                          <button
                            type="button"
                            onClick={() => openEdit(c)}
                            className="rounded-lg p-1.5 text-slate-300 hover:bg-[#16233c] hover:text-white"
                            title="تعديل"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                        )}
                        {hasPermission('cases_delete') && (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(c)}
                            className="rounded-lg p-1.5 text-rose-400 hover:bg-rose-500/10"
                            title="حذف"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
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
        title={editing ? 'تعديل بيانات القضية' : 'تسجيل قضية جديدة'}
        size="xl"
      >
        <CaseForm
          {...{
            clients,
            courtCaseNumber,
            setCourtCaseNumber,
            year,
            setYear,
            clientId,
            setClientId,
            clientRole,
            setClientRole,
            opponents,
            setOpponents,
            caseType,
            setCaseType,
            status,
            setStatus,
            court,
            setCourt,
            circuit,
            setCircuit,
            prosecution,
            setProsecution,
            policeReportNumber,
            setPoliceReportNumber,
            registryNumber,
            setRegistryNumber,
            totalNumber,
            setTotalNumber,
            lawyerName,
            setLawyerName,
            filingDate,
            setFilingDate,
            startDate,
            setStartDate,
            agreedFee,
            setAgreedFee,
            summary,
            setSummary,
            formError,
            handleSubmit,
            onCancel: () => setModalOpen(false),
            isEditing: Boolean(editing),
          }}
        />
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) void deleteCase(deleteTarget.id);
        }}
        title="تأكيد حذف القضية"
        message={
          deleteTarget
            ? `هل أنت متأكد من حذف القضية "${deleteTarget.internalNumber}" (${deleteTarget.courtCaseNumber}/${deleteTarget.year})؟`
            : ''
        }
      />
    </div>
  );
};

const DetailRow: React.FC<{ label: string; value: string; mono?: boolean }> = ({
  label,
  value,
  mono,
}) => (
  <div className="flex items-center justify-between gap-4 border-b border-[#141f35] pb-2">
    <span className="text-slate-400">{label}</span>
    <span className={`text-left font-medium text-slate-100 ${mono ? 'font-mono text-xs tabular-nums' : ''}`}>
      {value}
    </span>
  </div>
);

const EventSectionList: React.FC<{
  title: string;
  items: { id: string; title: string; content: string; date: string; authorName: string }[];
  canEdit: boolean;
  dateFormat: 'ar-EG' | 'iso';
  onAdd: () => void;
  onDelete: (id: string) => void;
}> = ({ title, items, canEdit, dateFormat, onAdd, onDelete }) => (
  <div>
    <div className="mb-4 flex items-center justify-between">
      <h3 className="text-base font-bold text-white">{title}</h3>
      {canEdit && (
        <button type="button" onClick={onAdd} className={primaryBtnClass}>
          <Plus className="h-4 w-4" />
          إضافة
        </button>
      )}
    </div>
    {items.length === 0 ? (
      <p className="py-6 text-center text-sm text-slate-400">لا توجد سجلات مضافة في هذا القسم بعد.</p>
    ) : (
      <div className="space-y-3">
        {items.map((ev) => (
          <div key={ev.id} className="rounded-lg border border-[#192640] bg-[#080f1d] p-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h4 className="text-sm font-bold text-white">{ev.title}</h4>
                <p className="mt-0.5 text-xs text-slate-400">
                  {formatDate(ev.date, dateFormat)} · {ev.authorName}
                </p>
              </div>
              {canEdit && (
                <button
                  type="button"
                  onClick={() => onDelete(ev.id)}
                  className="no-print text-slate-500 hover:text-rose-400"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
            {ev.content && (
              <p className="mt-2 whitespace-pre-line text-sm leading-7 text-slate-300">{ev.content}</p>
            )}
          </div>
        ))}
      </div>
    )}
  </div>
);

interface CaseFormProps {
  clients: { id: string; fullName: string; code: string }[];
  courtCaseNumber: string;
  setCourtCaseNumber: (v: string) => void;
  year: string;
  setYear: (v: string) => void;
  clientId: string;
  setClientId: (v: string) => void;
  clientRole: string;
  setClientRole: (v: string) => void;
  opponents: string;
  setOpponents: (v: string) => void;
  caseType: CaseType;
  setCaseType: (v: CaseType) => void;
  status: CaseStatus;
  setStatus: (v: CaseStatus) => void;
  court: string;
  setCourt: (v: string) => void;
  circuit: string;
  setCircuit: (v: string) => void;
  prosecution: string;
  setProsecution: (v: string) => void;
  policeReportNumber: string;
  setPoliceReportNumber: (v: string) => void;
  registryNumber: string;
  setRegistryNumber: (v: string) => void;
  totalNumber: string;
  setTotalNumber: (v: string) => void;
  lawyerName: string;
  setLawyerName: (v: string) => void;
  filingDate: string;
  setFilingDate: (v: string) => void;
  startDate: string;
  setStartDate: (v: string) => void;
  agreedFee: string;
  setAgreedFee: (v: string) => void;
  summary: string;
  setSummary: (v: string) => void;
  formError: string;
  handleSubmit: (e: React.FormEvent) => void;
  onCancel: () => void;
  isEditing: boolean;
}

const CaseForm: React.FC<CaseFormProps> = ({
  clients,
  courtCaseNumber,
  setCourtCaseNumber,
  year,
  setYear,
  clientId,
  setClientId,
  clientRole,
  setClientRole,
  opponents,
  setOpponents,
  caseType,
  setCaseType,
  status,
  setStatus,
  court,
  setCourt,
  circuit,
  setCircuit,
  prosecution,
  setProsecution,
  policeReportNumber,
  setPoliceReportNumber,
  registryNumber,
  setRegistryNumber,
  totalNumber,
  setTotalNumber,
  lawyerName,
  setLawyerName,
  filingDate,
  setFilingDate,
  startDate,
  setStartDate,
  agreedFee,
  setAgreedFee,
  summary,
  setSummary,
  formError,
  handleSubmit,
  onCancel,
  isEditing,
}) => (
  <form onSubmit={handleSubmit} className="space-y-4">
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <div>
        <label className={labelClass}>رقم القضية بالمحكمة *</label>
        <input
          type="text"
          value={courtCaseNumber}
          onChange={(e) => setCourtCaseNumber(e.target.value)}
          placeholder="مثال: 4821"
          className={`${inputClass} font-mono`}
          required
        />
      </div>
      <div>
        <label className={labelClass}>سنة القضية *</label>
        <input
          type="text"
          maxLength={4}
          value={year}
          onChange={(e) => setYear(e.target.value.replace(/\D/g, ''))}
          className={`${inputClass} font-mono`}
          required
        />
      </div>
      <div>
        <label className={labelClass}>نوع القضية *</label>
        <select
          value={caseType}
          onChange={(e) => setCaseType(e.target.value as CaseType)}
          className={inputClass}
        >
          {CASE_TYPES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </div>

      <div className="sm:col-span-2">
        <label className={labelClass}>الموكل (العميل) *</label>
        <select value={clientId} onChange={(e) => setClientId(e.target.value)} className={inputClass} required>
          {clients.map((c) => (
            <option key={c.id} value={c.id}>
              {c.fullName} ({c.code})
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className={labelClass}>صفة الموكل</label>
        <select value={clientRole} onChange={(e) => setClientRole(e.target.value)} className={inputClass}>
          {CLIENT_ROLES.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
      </div>

      <div className="sm:col-span-2">
        <label className={labelClass}>الخصم أو الخصوم</label>
        <input
          type="text"
          value={opponents}
          onChange={(e) => setOpponents(e.target.value)}
          placeholder="أسماء الخصوم..."
          className={inputClass}
        />
      </div>
      <div>
        <label className={labelClass}>حالة القضية</label>
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value as CaseStatus)}
          className={inputClass}
        >
          {CASE_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      <div className="sm:col-span-2">
        <label className={labelClass}>المحكمة *</label>
        <input
          type="text"
          value={court}
          onChange={(e) => setCourt(e.target.value)}
          placeholder="مثال: محكمة جنوب الجيزة الابتدائية"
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
          placeholder="الدائرة الرابعة مدني"
          className={inputClass}
        />
      </div>

      <div>
        <label className={labelClass}>النيابة المختصة</label>
        <input
          type="text"
          value={prosecution}
          onChange={(e) => setProsecution(e.target.value)}
          className={inputClass}
        />
      </div>
      <div>
        <label className={labelClass}>رقم المحضر</label>
        <input
          type="text"
          value={policeReportNumber}
          onChange={(e) => setPoliceReportNumber(e.target.value)}
          className={inputClass}
        />
      </div>
      <div>
        <label className={labelClass}>رقم الحصر</label>
        <input
          type="text"
          value={registryNumber}
          onChange={(e) => setRegistryNumber(e.target.value)}
          className={inputClass}
        />
      </div>

      <div>
        <label className={labelClass}>الرقم الكلي</label>
        <input
          type="text"
          value={totalNumber}
          onChange={(e) => setTotalNumber(e.target.value)}
          className={inputClass}
        />
      </div>
      <div>
        <label className={labelClass}>تاريخ قيد القضية</label>
        <input
          type="date"
          value={filingDate}
          onChange={(e) => setFilingDate(e.target.value)}
          className={inputClass}
        />
      </div>
      <div>
        <label className={labelClass}>تاريخ بداية العمل</label>
        <input
          type="date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
          className={inputClass}
        />
      </div>

      <div className="sm:col-span-2">
        <label className={labelClass}>المحامي المسؤول</label>
        <input
          type="text"
          value={lawyerName}
          onChange={(e) => setLawyerName(e.target.value)}
          className={inputClass}
        />
      </div>
      <div>
        <label className={labelClass}>الأتعاب المتفق عليها (ج.م)</label>
        <input
          type="number"
          min="0"
          step="0.01"
          value={agreedFee}
          onChange={(e) => setAgreedFee(e.target.value)}
          className={`${inputClass} font-mono`}
        />
      </div>

      <div className="sm:col-span-3">
        <label className={labelClass}>ملخص وموضوع الدعوى</label>
        <textarea
          rows={3}
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
          className={inputClass}
        />
      </div>
    </div>

    {formError && (
      <p className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
        {formError}
      </p>
    )}

    <div className="flex justify-end gap-3 border-t border-[#192640] pt-4">
      <button type="button" onClick={onCancel} className={secondaryBtnClass}>
        إلغاء
      </button>
      <button type="submit" className={primaryBtnClass}>
        {isEditing ? 'حفظ التعديلات' : 'تسجيل القضية'}
      </button>
    </div>
  </form>
);
