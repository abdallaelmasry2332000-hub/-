import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Download,
  Edit3,
  Eye,
  Plus,
  Printer,
  Search,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { AppPage, Client } from '../types';
import { CASE_STATUS_TEXT_COLOR, EGYPTIAN_GOVERNORATES } from '../utils/constants';
import {
  exportRowsToCSV,
  exportRowsToExcel,
  formatCurrency,
  formatDate,
  isValidNationalId,
  isValidPhone,
  readFileAsDataUrl,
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

export const ClientsPage: React.FC<{
  initialClientId?: string;
  onNavigate: (page: AppPage, payload?: { caseId?: string; clientId?: string }) => void;
}> = ({ initialClientId, onNavigate }) => {
  const {
    clients,
    cases,
    hearings,
    documents,
    feeAgreements,
    transactions,
    settings,
    hasPermission,
    saveClient,
    deleteClient,
    notify,
  } = useApp();

  const [query, setQuery] = useState('');
  const [selectedClientId, setSelectedClientId] = useState<string | null>(initialClientId ?? null);
  const [detailTab, setDetailTab] = useState<'cases' | 'docs' | 'hearings' | 'finance' | 'notes'>('cases');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Client | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Client | null>(null);

  // Form state
  const [fullName, setFullName] = useState('');
  const [nationalId, setNationalId] = useState('');
  const [phone, setPhone] = useState('');
  const [phoneSecondary, setPhoneSecondary] = useState('');
  const [address, setAddress] = useState('');
  const [governorate, setGovernorate] = useState('القاهرة');
  const [occupation, setOccupation] = useState('');
  const [email, setEmail] = useState('');
  const [registeredAt, setRegisteredAt] = useState(todayISO());
  const [notes, setNotes] = useState('');
  const [avatarDataUrl, setAvatarDataUrl] = useState<string | undefined>();
  const [formError, setFormError] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [...clients].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return clients.filter(
      (c) =>
        c.fullName.toLowerCase().includes(q) ||
        c.nationalId.includes(q) ||
        c.phone.includes(q) ||
        (c.phoneSecondary ?? '').includes(q) ||
        c.code.toLowerCase().includes(q)
    );
  }, [clients, query]);

  const selectedClient = clients.find((c) => c.id === selectedClientId) ?? null;

  const openCreate = () => {
    setEditing(null);
    setFullName('');
    setNationalId('');
    setPhone('');
    setPhoneSecondary('');
    setAddress('');
    setGovernorate('القاهرة');
    setOccupation('');
    setEmail('');
    setRegisteredAt(todayISO());
    setNotes('');
    setAvatarDataUrl(undefined);
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (c: Client) => {
    setEditing(c);
    setFullName(c.fullName);
    setNationalId(c.nationalId);
    setPhone(c.phone);
    setPhoneSecondary(c.phoneSecondary ?? '');
    setAddress(c.address);
    setGovernorate(c.governorate);
    setOccupation(c.occupation ?? '');
    setEmail(c.email ?? '');
    setRegisteredAt(c.registeredAt);
    setNotes(c.notes ?? '');
    setAvatarDataUrl(c.avatarDataUrl);
    setFormError('');
    setModalOpen(true);
  };

  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setFormError('يرجى اختيار ملف صورة صالح.');
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setFormError('حجم الصورة يجب ألا يتجاوز 2 ميجابايت.');
      return;
    }
    const url = await readFileAsDataUrl(file);
    setAvatarDataUrl(url);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (fullName.trim().length < 3) {
      setFormError('يرجى إدخال اسم العميل الرباعي.');
      return;
    }
    if (nationalId.trim() && !isValidNationalId(nationalId)) {
      setFormError('الرقم القومي المصري يجب أن يتكون من 14 رقماً.');
      return;
    }
    if (!isValidPhone(phone)) {
      setFormError('يرجى إدخال رقم هاتف أساسي صحيح.');
      return;
    }
    const saved = await saveClient({
      id: editing?.id,
      fullName,
      nationalId,
      phone,
      phoneSecondary,
      address,
      governorate,
      occupation,
      email,
      registeredAt,
      notes,
      avatarDataUrl,
    });
    setModalOpen(false);
    if (selectedClientId === saved.id) setSelectedClientId(saved.id);
  };

  const handleExport = (mode: 'excel' | 'csv') => {
    const rows = filtered.map((c) => ({
      'الكود': c.code,
      'الاسم رباعي': c.fullName,
      'الرقم القومي': c.nationalId,
      'الهاتف الأساسي': c.phone,
      'هاتف إضافي': c.phoneSecondary ?? '',
      'المحافظة': c.governorate,
      'العنوان': c.address,
      'المهنة': c.occupation ?? '',
      'البريد الإلكتروني': c.email ?? '',
      'تاريخ التسجيل': c.registeredAt,
    }));
    if (rows.length === 0) {
      notify('warning', 'لا توجد بيانات عملاء للتصدير.');
      return;
    }
    if (mode === 'excel') exportRowsToExcel(rows, 'العملاء', 'سجل_العملاء_مكتب_المصري.xlsx');
    else exportRowsToCSV(rows, 'سجل_العملاء_مكتب_المصري.csv');
    notify('success', `تم تصدير ${rows.length} عميل بنجاح.`);
  };

  // Standalone Client Profile View
  if (selectedClient) {
    const clientCases = cases.filter((c) => c.clientId === selectedClient.id);
    const clientDocs = documents.filter((d) => d.clientId === selectedClient.id);
    const clientHearings = hearings
      .filter((h) => h.clientId === selectedClient.id)
      .sort((a, b) => b.date.localeCompare(a.date));
    const clientFees = feeAgreements.filter((f) => f.clientId === selectedClient.id);
    const clientPayments = transactions
      .filter((t) => t.clientId === selectedClient.id && t.type === 'income')
      .sort((a, b) => b.date.localeCompare(a.date));

    const totalAgreed =
      clientFees.length > 0
        ? clientFees.reduce((s, f) => s + f.totalAmount, 0)
        : clientCases.reduce((s, c) => s + (c.agreedFee ?? 0), 0);
    const totalPaid = clientPayments.reduce((s, p) => s + p.amount, 0);
    const remaining = totalAgreed - totalPaid;

    return (
      <div className="space-y-6">
        <PrintHeader
          settings={settings}
          title={`ملف العميل: ${selectedClient.fullName}`}
          subtitle={`الكود: ${selectedClient.code} · الرقم القومي: ${selectedClient.nationalId || '—'}`}
        />

        <div className="no-print flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setSelectedClientId(null)}
            className={secondaryBtnClass}
          >
            <ArrowRight className="h-4 w-4" />
            العودة لقائمة العملاء
          </button>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => window.print()} className={secondaryBtnClass}>
              <Printer className="h-4 w-4" />
              طباعة ملف العميل
            </button>
            {hasPermission('clients_edit') && (
              <button type="button" onClick={() => openEdit(selectedClient)} className={goldBtnClass}>
                <Edit3 className="h-4 w-4" />
                تعديل البيانات
              </button>
            )}
          </div>
        </div>

        {/* Client Header Summary Card */}
        <section className="print-surface rounded-xl border border-[#1a2742] bg-[#0b1220] p-6">
          <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
            <div className="flex items-center gap-4">
              {selectedClient.avatarDataUrl ? (
                <img
                  src={selectedClient.avatarDataUrl}
                  alt={selectedClient.fullName}
                  className="h-16 w-16 rounded-full border border-[#d99b26]/50 object-cover"
                />
              ) : (
                <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full border border-[#d99b26]/40 bg-[#121e33] text-xl font-bold text-[#ebb13f]">
                  {selectedClient.fullName.charAt(0)}
                </div>
              )}
              <div>
                <p className="font-mono text-xs text-[#ebb13f] tabular-nums">{selectedClient.code}</p>
                <h2 className="text-xl font-bold text-white">{selectedClient.fullName}</h2>
                <p className="mt-1 text-xs text-slate-400">
                  {selectedClient.governorate} · {selectedClient.occupation || 'المهنة غير محددة'} · تاريخ التسجيل{' '}
                  {formatDate(selectedClient.registeredAt, settings.dateFormat)}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-4 border-t border-[#192640] pt-4 text-center md:border-t-0 md:border-r md:pt-0 md:pr-6">
              <div>
                <p className="text-xs text-slate-400">إجمالي الأتعاب</p>
                <p className="mt-1 text-sm font-bold text-white tabular-nums">
                  {formatCurrency(totalAgreed, settings.currency)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">المدفوع</p>
                <p className="mt-1 text-sm font-bold text-emerald-300 tabular-nums">
                  {formatCurrency(totalPaid, settings.currency)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-400">المتبقي</p>
                <p className="mt-1 text-sm font-bold text-amber-300 tabular-nums">
                  {formatCurrency(remaining, settings.currency)}
                </p>
              </div>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-4 border-t border-[#192640] pt-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <p className="text-xs text-slate-400">الرقم القومي</p>
              <p className="mt-0.5 font-mono text-slate-200 tabular-nums" dir="ltr">
                {selectedClient.nationalId || '—'}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-400">الهاتف الأساسي / الإضافي</p>
              <p className="mt-0.5 font-mono text-slate-200 tabular-nums" dir="ltr">
                {selectedClient.phone}
                {selectedClient.phoneSecondary ? ` / ${selectedClient.phoneSecondary}` : ''}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-400">البريد الإلكتروني</p>
              <p className="mt-0.5 text-slate-200" dir="ltr">
                {selectedClient.email || '—'}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-400">العنوان التفصيلي</p>
              <p className="mt-0.5 text-slate-200">{selectedClient.address || '—'}</p>
            </div>
          </div>
        </section>

        {/* Tabs */}
        <div className="no-print flex flex-wrap gap-1 rounded-xl border border-[#1a2742] bg-[#0b1220] p-1.5">
          {[
            { id: 'cases', label: `القضايا (${clientCases.length})` },
            { id: 'docs', label: `المستندات (${clientDocs.length})` },
            { id: 'hearings', label: `الجلسات (${clientHearings.length})` },
            { id: 'finance', label: `المدفوعات والحساب (${clientPayments.length})` },
            { id: 'notes', label: 'الملاحظات' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setDetailTab(tab.id as typeof detailTab)}
              className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                detailTab === tab.id
                  ? 'bg-[#d97228] text-white'
                  : 'text-slate-300 hover:bg-[#132036] hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tab Body */}
        <section className="print-surface rounded-xl border border-[#1a2742] bg-[#0b1220] p-5">
          {detailTab === 'cases' && (
            <div>
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-base font-bold text-white">قضايا العميل</h3>
                <button
                  type="button"
                  onClick={() => onNavigate('cases', { clientId: selectedClient.id })}
                  className="no-print text-xs font-semibold text-[#ebb13f] hover:underline"
                >
                  فتح إدارة القضايا
                </button>
              </div>
              {clientCases.length === 0 ? (
                <p className="py-6 text-center text-sm text-slate-400">لا توجد قضايا مرتبطة بهذا العميل.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="print-table w-full min-w-[640px] text-right text-sm">
                    <thead>
                      <tr className="border-b border-[#192640] text-xs text-slate-400">
                        <th className="py-2 pl-3">الرقم الداخلي</th>
                        <th className="py-2 px-3">رقم المحكمة</th>
                        <th className="py-2 px-3">النوع</th>
                        <th className="py-2 px-3">المحكمة</th>
                        <th className="py-2 px-3">الحالة</th>
                        <th className="no-print py-2 pr-3">فتح</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#152138]">
                      {clientCases.map((c) => (
                        <tr key={c.id} className="hover:bg-[#101a2e]">
                          <td className="py-2.5 pl-3 font-mono text-xs text-[#ebb13f]">{c.internalNumber}</td>
                          <td className="py-2.5 px-3 font-mono text-xs tabular-nums">
                            {c.courtCaseNumber}/{c.year}
                          </td>
                          <td className="py-2.5 px-3 text-slate-300">{c.caseType}</td>
                          <td className="py-2.5 px-3 text-slate-300">{c.court}</td>
                          <td className={`py-2.5 px-3 text-xs font-semibold ${CASE_STATUS_TEXT_COLOR[c.status]}`}>
                            {c.status}
                          </td>
                          <td className="no-print py-2.5 pr-3">
                            <button
                              type="button"
                              onClick={() => onNavigate('cases', { caseId: c.id })}
                              className="text-xs font-semibold text-[#ebb13f] hover:underline"
                            >
                              عرض الملف
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {detailTab === 'docs' && (
            <div>
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-base font-bold text-white">مستندات العميل</h3>
                <button
                  type="button"
                  onClick={() => onNavigate('documents', { clientId: selectedClient.id })}
                  className="no-print text-xs font-semibold text-[#ebb13f] hover:underline"
                >
                  إدارة الأرشيف
                </button>
              </div>
              {clientDocs.length === 0 ? (
                <p className="py-6 text-center text-sm text-slate-400">لا توجد مستندات مرفوعة لهذا العميل.</p>
              ) : (
                <ul className="divide-y divide-[#152138] text-sm">
                  {clientDocs.map((d) => (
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

          {detailTab === 'hearings' && (
            <div>
              <h3 className="mb-3 text-base font-bold text-white">سجل جلسات العميل</h3>
              {clientHearings.length === 0 ? (
                <p className="py-6 text-center text-sm text-slate-400">لا توجد جلسات مسجلة لهذا العميل.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="print-table w-full min-w-[600px] text-right text-sm">
                    <thead>
                      <tr className="border-b border-[#192640] text-xs text-slate-400">
                        <th className="py-2 pl-3">التاريخ</th>
                        <th className="py-2 px-3">الوقت</th>
                        <th className="py-2 px-3">المحكمة والدائرة</th>
                        <th className="py-2 pr-3">القرار</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#152138]">
                      {clientHearings.map((h) => (
                        <tr key={h.id}>
                          <td className="py-2.5 pl-3 tabular-nums">{formatDate(h.date, settings.dateFormat)}</td>
                          <td className="py-2.5 px-3 font-mono text-xs tabular-nums">{h.time}</td>
                          <td className="py-2.5 px-3 text-slate-300">
                            {h.court} · {h.circuit}
                          </td>
                          <td className="py-2.5 pr-3 text-slate-400">{h.decision || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {detailTab === 'finance' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-bold text-white">كشف الحساب والمدفوعات</h3>
                <button
                  type="button"
                  onClick={() => onNavigate('finance', { clientId: selectedClient.id })}
                  className="no-print text-xs font-semibold text-[#ebb13f] hover:underline"
                >
                  تسجيل دفعة / إصدار إيصال
                </button>
              </div>
              {clientPayments.length === 0 ? (
                <p className="py-6 text-center text-sm text-slate-400">لا توجد مدفوعات مسجلة لهذا العميل بعد.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="print-table w-full min-w-[600px] text-right text-sm">
                    <thead>
                      <tr className="border-b border-[#192640] text-xs text-slate-400">
                        <th className="py-2 pl-3">رقم الإيصال</th>
                        <th className="py-2 px-3">التاريخ</th>
                        <th className="py-2 px-3">الوصف</th>
                        <th className="py-2 px-3">طريقة الدفع</th>
                        <th className="py-2 pr-3">المبلغ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#152138]">
                      {clientPayments.map((p) => (
                        <tr key={p.id}>
                          <td className="py-2.5 pl-3 font-mono text-xs text-[#ebb13f]">{p.receiptNumber}</td>
                          <td className="py-2.5 px-3 tabular-nums">{formatDate(p.date, settings.dateFormat)}</td>
                          <td className="py-2.5 px-3 text-slate-300">{p.description}</td>
                          <td className="py-2.5 px-3 text-slate-400">{p.paymentMethod}</td>
                          <td className="py-2.5 pr-3 font-bold text-emerald-300 tabular-nums">
                            {formatCurrency(p.amount, settings.currency)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {detailTab === 'notes' && (
            <div>
              <h3 className="mb-3 text-base font-bold text-white">ملاحظات عامة حول العميل</h3>
              <p className="whitespace-pre-line text-sm leading-7 text-slate-300">
                {selectedClient.notes || 'لا توجد ملاحظات مسجلة.'}
              </p>
            </div>
          )}
        </section>

        {/* Edit Client Modal available inside detail view */}
        <Modal
          open={modalOpen}
          onClose={() => setModalOpen(false)}
          title={editing ? 'تعديل بيانات العميل' : 'إضافة عميل جديد'}
          size="lg"
        >
          <ClientForm
            {...{
              fullName,
              setFullName,
              nationalId,
              setNationalId,
              phone,
              setPhone,
              phoneSecondary,
              setPhoneSecondary,
              address,
              setAddress,
              governorate,
              setGovernorate,
              occupation,
              setOccupation,
              email,
              setEmail,
              registeredAt,
              setRegisteredAt,
              notes,
              setNotes,
              avatarDataUrl,
              handleAvatarChange,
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
          <h2 className="text-2xl font-bold text-white">إدارة العملاء</h2>
          <p className="mt-1 text-sm text-slate-400">
            إجمالي العملاء المسجلين: <span className="font-bold text-white tabular-nums">{clients.length}</span>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => handleExport('excel')} className={secondaryBtnClass}>
            <Download className="h-4 w-4" />
            تصدير Excel
          </button>
          <button type="button" onClick={() => handleExport('csv')} className={secondaryBtnClass}>
            CSV
          </button>
          {hasPermission('clients_add') && (
            <button type="button" onClick={openCreate} className={goldBtnClass}>
              <UserPlus className="h-4 w-4" />
              عميل جديد
            </button>
          )}
        </div>
      </div>

      {/* Search bar */}
      <div className="relative">
        <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="ابحث بالاسم الرباعي، الرقم القومي، رقم الهاتف، أو كود العميل..."
          className={`${inputClass} pr-10`}
        />
      </div>

      {/* Clients Table */}
      {filtered.length === 0 ? (
        <EmptyState
          icon={Users}
          title={query ? 'لا توجد نتائج مطابقة للبحث' : 'لا يوجد عملاء مسجلون بعد'}
          description={
            query
              ? 'جرب البحث بكلمة مختلفة أو امسح مربع البحث.'
              : 'ابدأ بإضافة أول ملف عميل لربطه بالقضايا والجلسات والمستندات والحسابات.'
          }
          actionLabel={!query && hasPermission('clients_add') ? 'إضافة أول عميل' : undefined}
          onAction={openCreate}
        />
      ) : (
        <div className="overflow-x-auto rounded-xl border border-[#1a2742] bg-[#0b1220]">
          <table className="w-full min-w-[820px] text-right text-sm">
            <thead>
              <tr className="border-b border-[#192640] text-xs text-slate-400">
                <th className="py-3 pr-5 pl-3 font-medium">الكود</th>
                <th className="py-3 px-3 font-medium">الاسم رباعي</th>
                <th className="py-3 px-3 font-medium">الرقم القومي</th>
                <th className="py-3 px-3 font-medium">الهاتف</th>
                <th className="py-3 px-3 font-medium">المحافظة</th>
                <th className="py-3 px-3 font-medium">القضايا</th>
                <th className="py-3 pl-5 pr-3 font-medium">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#152138]">
              {filtered.map((client) => {
                const count = cases.filter((c) => c.clientId === client.id).length;
                return (
                  <tr key={client.id} className="transition-colors hover:bg-[#101a2e]">
                    <td className="py-3 pr-5 pl-3 font-mono text-xs text-[#ebb13f] tabular-nums">
                      {client.code}
                    </td>
                    <td className="py-3 px-3">
                      <button
                        type="button"
                        onClick={() => setSelectedClientId(client.id)}
                        className="font-semibold text-white hover:text-[#ebb13f] text-right"
                      >
                        {client.fullName}
                      </button>
                      {client.occupation && (
                        <p className="text-xs text-slate-500">{client.occupation}</p>
                      )}
                    </td>
                    <td className="py-3 px-3 font-mono text-xs text-slate-300 tabular-nums" dir="ltr">
                      {client.nationalId || '—'}
                    </td>
                    <td className="py-3 px-3 font-mono text-xs text-slate-200 tabular-nums" dir="ltr">
                      {client.phone}
                    </td>
                    <td className="py-3 px-3 text-slate-300">{client.governorate}</td>
                    <td className="py-3 px-3 font-semibold text-white tabular-nums">{count}</td>
                    <td className="py-3 pl-5 pr-3">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedClientId(client.id)}
                          className="rounded-lg p-1.5 text-slate-300 hover:bg-[#16233c] hover:text-[#ebb13f]"
                          title="عرض ملف العميل"
                        >
                          <Eye className="h-4 w-4" />
                        </button>
                        {hasPermission('clients_edit') && (
                          <button
                            type="button"
                            onClick={() => openEdit(client)}
                            className="rounded-lg p-1.5 text-slate-300 hover:bg-[#16233c] hover:text-white"
                            title="تعديل"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>
                        )}
                        {hasPermission('clients_delete') && (
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(client)}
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
        title={editing ? 'تعديل بيانات العميل' : 'إضافة عميل جديد'}
        subtitle="أدخل البيانات بدقة لسهولة البحث وربط القضايا والمستندات."
        size="lg"
      >
        <ClientForm
          {...{
            fullName,
            setFullName,
            nationalId,
            setNationalId,
            phone,
            setPhone,
            phoneSecondary,
            setPhoneSecondary,
            address,
            setAddress,
            governorate,
            setGovernorate,
            occupation,
            setOccupation,
            email,
            setEmail,
            registeredAt,
            setRegisteredAt,
            notes,
            setNotes,
            avatarDataUrl,
            handleAvatarChange,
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
          if (deleteTarget) void deleteClient(deleteTarget.id);
        }}
        title="تأكيد حذف العميل"
        message={
          deleteTarget
            ? `هل أنت متأكد من حذف العميل "${deleteTarget.fullName}"؟ لن تُحذف القضايا المرتبطة به تلقائياً لكنها ستفقد الربط بالاسم.`
            : ''
        }
      />
    </div>
  );
};

interface ClientFormProps {
  fullName: string;
  setFullName: (v: string) => void;
  nationalId: string;
  setNationalId: (v: string) => void;
  phone: string;
  setPhone: (v: string) => void;
  phoneSecondary: string;
  setPhoneSecondary: (v: string) => void;
  address: string;
  setAddress: (v: string) => void;
  governorate: string;
  setGovernorate: (v: string) => void;
  occupation: string;
  setOccupation: (v: string) => void;
  email: string;
  setEmail: (v: string) => void;
  registeredAt: string;
  setRegisteredAt: (v: string) => void;
  notes: string;
  setNotes: (v: string) => void;
  avatarDataUrl?: string;
  handleAvatarChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  formError: string;
  handleSubmit: (e: React.FormEvent) => void;
  onCancel: () => void;
  isEditing: boolean;
}

const ClientForm: React.FC<ClientFormProps> = ({
  fullName,
  setFullName,
  nationalId,
  setNationalId,
  phone,
  setPhone,
  phoneSecondary,
  setPhoneSecondary,
  address,
  setAddress,
  governorate,
  setGovernorate,
  occupation,
  setOccupation,
  email,
  setEmail,
  registeredAt,
  setRegisteredAt,
  notes,
  setNotes,
  avatarDataUrl,
  handleAvatarChange,
  formError,
  handleSubmit,
  onCancel,
  isEditing,
}) => (
  <form onSubmit={handleSubmit} className="space-y-4">
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <div className="sm:col-span-2">
        <label className={labelClass}>الاسم رباعي *</label>
        <input
          type="text"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          placeholder="مثال: أحمد محمد علي حسن"
          className={inputClass}
          required
        />
      </div>
      <div>
        <label className={labelClass}>الرقم القومي (14 رقماً)</label>
        <input
          type="text"
          dir="ltr"
          maxLength={14}
          value={nationalId}
          onChange={(e) => setNationalId(e.target.value.replace(/\D/g, ''))}
          placeholder="29001010101234"
          className={`${inputClass} text-left font-mono`}
        />
      </div>
      <div>
        <label className={labelClass}>تاريخ تسجيل العميل</label>
        <input
          type="date"
          value={registeredAt}
          onChange={(e) => setRegisteredAt(e.target.value)}
          className={inputClass}
        />
      </div>
      <div>
        <label className={labelClass}>رقم الهاتف الأساسي *</label>
        <input
          type="tel"
          dir="ltr"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="01001234567"
          className={`${inputClass} text-left font-mono`}
          required
        />
      </div>
      <div>
        <label className={labelClass}>رقم هاتف إضافي</label>
        <input
          type="tel"
          dir="ltr"
          value={phoneSecondary}
          onChange={(e) => setPhoneSecondary(e.target.value)}
          placeholder="01201234567"
          className={`${inputClass} text-left font-mono`}
        />
      </div>
      <div>
        <label className={labelClass}>المحافظة</label>
        <select
          value={governorate}
          onChange={(e) => setGovernorate(e.target.value)}
          className={inputClass}
        >
          {EGYPTIAN_GOVERNORATES.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className={labelClass}>المهنة</label>
        <input
          type="text"
          value={occupation}
          onChange={(e) => setOccupation(e.target.value)}
          placeholder="مهندس / تاجر / شركة..."
          className={inputClass}
        />
      </div>
      <div className="sm:col-span-2">
        <label className={labelClass}>العنوان بالتفصيل</label>
        <input
          type="text"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          placeholder="الشارع، رقم العقار، المنطقة..."
          className={inputClass}
        />
      </div>
      <div>
        <label className={labelClass}>البريد الإلكتروني</label>
        <input
          type="email"
          dir="ltr"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="name@example.com"
          className={`${inputClass} text-left`}
        />
      </div>
      <div>
        <label className={labelClass}>صورة العميل (اختياري)</label>
        <div className="flex items-center gap-3">
          {avatarDataUrl && (
            <img src={avatarDataUrl} alt="" className="h-10 w-10 rounded-full object-cover" />
          )}
          <input
            type="file"
            accept="image/*"
            onChange={handleAvatarChange}
            className="text-xs text-slate-400 file:ml-2 file:rounded-md file:border-0 file:bg-[#1a2742] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-slate-200 hover:file:bg-[#243657]"
          />
        </div>
      </div>
      <div className="sm:col-span-2">
        <label className={labelClass}>ملاحظات عامة</label>
        <textarea
          rows={3}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder="أي ملاحظات هامة خاصة بالتعامل مع العميل..."
          className={inputClass}
        />
      </div>
    </div>

    {formError && (
      <p className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
        {formError}
      </p>
    )}

    <div className="flex items-center justify-end gap-3 border-t border-[#192640] pt-4">
      <button type="button" onClick={onCancel} className={secondaryBtnClass}>
        إلغاء
      </button>
      <button type="submit" className={primaryBtnClass}>
        <Plus className="h-4 w-4" />
        {isEditing ? 'حفظ التعديلات' : 'إضافة العميل'}
      </button>
    </div>
  </form>
);
