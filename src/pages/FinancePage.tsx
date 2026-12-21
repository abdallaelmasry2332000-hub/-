import React, { useMemo, useState } from 'react';
import {
  Plus,
  Printer,
  Trash2,
  Wallet,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import {
  ExpenseCategory,
  FinancialTransaction,
  IncomeCategory,
  PaymentMethod,
  TransactionType,
} from '../types';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_METHODS,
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
  StatTile,
} from '../components/ui/Common';

export const FinancePage: React.FC<{ initialClientId?: string }> = ({ initialClientId }) => {
  const {
    transactions,
    feeAgreements,
    clients,
    cases,
    settings,
    hasPermission,
    saveTransaction,
    deleteTransaction,
    saveFeeAgreement,
    deleteFeeAgreement,
  } = useApp();

  const [tab, setTab] = useState<'overview' | 'income' | 'expense' | 'statements'>(
    initialClientId ? 'statements' : 'overview'
  );
  const [selectedClientId, setSelectedClientId] = useState<string>(initialClientId ?? '');
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [feeModalOpen, setFeeModalOpen] = useState(false);
  const [receiptTx, setReceiptTx] = useState<FinancialTransaction | null>(null);
  const [deleteTxTarget, setDeleteTxTarget] = useState<FinancialTransaction | null>(null);
  const [deleteFeeTarget, setDeleteFeeTarget] = useState<string | null>(null);

  // Transaction form state
  const [txType, setTxType] = useState<TransactionType>('income');
  const [category, setCategory] = useState<IncomeCategory | ExpenseCategory>('أتعاب قضايا');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(todayISO());
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('نقدي');
  const [description, setDescription] = useState('');
  const [clientId, setClientId] = useState(initialClientId ?? '');
  const [caseId, setCaseId] = useState('');

  // Fee agreement form state
  const [feeClientId, setFeeClientId] = useState(initialClientId ?? '');
  const [feeCaseId, setFeeCaseId] = useState('');
  const [feeTitle, setFeeTitle] = useState('');
  const [feeTotal, setFeeTotal] = useState('');
  const [feeNotes, setFeeNotes] = useState('');

  const canAdd = hasPermission('finance_add');
  const today = todayISO();
  const thisMonth = today.slice(0, 7);
  const thisYear = today.slice(0, 4);

  const summary = useMemo(() => {
    const sum = (list: FinancialTransaction[]) => list.reduce((s, t) => s + t.amount, 0);
    const allIncome = transactions.filter((t) => t.type === 'income');
    const allExpense = transactions.filter((t) => t.type === 'expense');

    const dailyIncome = sum(allIncome.filter((t) => t.date === today));
    const monthlyIncome = sum(allIncome.filter((t) => t.date.startsWith(thisMonth)));
    const yearlyIncome = sum(allIncome.filter((t) => t.date.startsWith(thisYear)));
    const totalIncome = sum(allIncome);
    const totalExpense = sum(allExpense);
    const net = totalIncome - totalExpense;

    // Client statements map
    const clientStatements = clients.map((cl) => {
      const agreements = feeAgreements.filter((f) => f.clientId === cl.id);
      const clCases = cases.filter((c) => c.clientId === cl.id);
      const agreed =
        agreements.length > 0
          ? agreements.reduce((s, f) => s + f.totalAmount, 0)
          : clCases.reduce((s, c) => s + (c.agreedFee ?? 0), 0);
      const payments = allIncome.filter((t) => t.clientId === cl.id);
      const paid = sum(payments);
      const remaining = Math.max(0, agreed - paid);
      return {
        client: cl,
        agreed,
        paid,
        remaining,
        payments,
        agreements,
      };
    });

    const totalOutstanding = clientStatements.reduce((s, st) => s + st.remaining, 0);

    return {
      dailyIncome,
      monthlyIncome,
      yearlyIncome,
      totalIncome,
      totalExpense,
      net,
      totalOutstanding,
      clientStatements,
    };
  }, [transactions, feeAgreements, clients, cases, today, thisMonth, thisYear]);

  const openTxModal = (type: TransactionType) => {
    setTxType(type);
    setCategory(type === 'income' ? 'أتعاب قضايا' : 'رسوم قضائية');
    setAmount('');
    setDate(todayISO());
    setPaymentMethod('نقدي');
    setDescription('');
    setClientId(selectedClientId || '');
    setCaseId('');
    setTxModalOpen(true);
  };

  const handleTxSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(amount);
    if (!Number.isFinite(num) || num <= 0) return;
    await saveTransaction({
      type: txType,
      category,
      amount: num,
      date,
      paymentMethod,
      description: description || category,
      clientId: clientId || undefined,
      caseId: caseId || undefined,
    });
    setTxModalOpen(false);
  };

  const openFeeModal = () => {
    setFeeClientId(selectedClientId || clients[0]?.id || '');
    setFeeCaseId('');
    setFeeTitle('');
    setFeeTotal('');
    setFeeNotes('');
    setFeeModalOpen(true);
  };

  const handleFeeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!feeClientId || !feeTitle.trim() || Number(feeTotal) <= 0) return;
    await saveFeeAgreement({
      clientId: feeClientId,
      caseId: feeCaseId || undefined,
      title: feeTitle,
      totalAmount: Number(feeTotal),
      notes: feeNotes.trim() || undefined,
    });
    setFeeModalOpen(false);
  };

  const displayedTransactions = useMemo(() => {
    let list = [...transactions];
    if (tab === 'income') list = list.filter((t) => t.type === 'income');
    if (tab === 'expense') list = list.filter((t) => t.type === 'expense');
    return list.sort((a, b) => b.date.localeCompare(a.date));
  }, [transactions, tab]);

  const activeStatement = summary.clientStatements.find(
    (s) => s.client.id === selectedClientId
  );

  // Printable Receipt View Modal (direct print support)
  if (receiptTx) {
    const cl = clients.find((c) => c.id === receiptTx.clientId);
    const cs = cases.find((c) => c.id === receiptTx.caseId);
    return (
      <div className="space-y-6">
        <div className="no-print flex items-center justify-between">
          <button type="button" onClick={() => setReceiptTx(null)} className={secondaryBtnClass}>
            العودة للحسابات
          </button>
          <button type="button" onClick={() => window.print()} className={goldBtnClass}>
            <Printer className="h-4 w-4" />
            طباعة الإيصال / حفظ PDF
          </button>
        </div>

        <div className="print-surface mx-auto max-w-2xl rounded-xl border border-[#243657] bg-[#0b1220] p-8 text-slate-100">
          <PrintHeader
            settings={settings}
            title={receiptTx.type === 'income' ? 'إيصال استلام نقدية / دفعة أتعاب' : 'سند صرف نقدية'}
            subtitle={`رقم الإيصال: ${receiptTx.receiptNumber}`}
          />
          <div className="no-print mb-6 border-b border-[#1f2e4b] pb-4 text-center">
            <h2 className="text-xl font-bold text-[#ebb13f]">{settings.officeName}</h2>
            <p className="text-xs text-slate-400">
              {settings.advisorName} · {settings.advisorTitle}
            </p>
            <h3 className="mt-3 text-lg font-bold text-white">
              {receiptTx.type === 'income' ? 'إيصال استلام نقدية' : 'سند صرف'}
            </h3>
            <p className="font-mono text-xs text-slate-400">{receiptTx.receiptNumber}</p>
          </div>

          <div className="space-y-3 text-sm">
            <div className="flex justify-between border-b border-[#192640] pb-2">
              <span className="text-slate-400">التاريخ:</span>
              <span className="font-semibold tabular-nums">{formatDate(receiptTx.date, settings.dateFormat)}</span>
            </div>
            <div className="flex justify-between border-b border-[#192640] pb-2">
              <span className="text-slate-400">
                {receiptTx.type === 'income' ? 'وصلنا من السيد / السادة:' : 'يصرف للسيد / الجهة:'}
              </span>
              <span className="font-bold">{cl?.fullName ?? '—'}</span>
            </div>
            {cs && (
              <div className="flex justify-between border-b border-[#192640] pb-2">
                <span className="text-slate-400">القضية:</span>
                <span className="font-mono">
                  {cs.courtCaseNumber}/{cs.year} ({cs.caseType})
                </span>
              </div>
            )}
            <div className="flex justify-between border-b border-[#192640] pb-2">
              <span className="text-slate-400">المبلغ:</span>
              <span className="text-lg font-bold text-[#ebb13f] tabular-nums">
                {formatCurrency(receiptTx.amount, settings.currency)}
              </span>
            </div>
            <div className="flex justify-between border-b border-[#192640] pb-2">
              <span className="text-slate-400">البند:</span>
              <span>{receiptTx.category}</span>
            </div>
            <div className="flex justify-between border-b border-[#192640] pb-2">
              <span className="text-slate-400">طريقة الدفع:</span>
              <span>{receiptTx.paymentMethod}</span>
            </div>
            <div className="pt-2">
              <p className="text-xs text-slate-400">وذلك مقابل:</p>
              <p className="mt-1 rounded-lg border border-[#192640] p-3 text-sm">
                {receiptTx.description}
              </p>
            </div>
          </div>

          <div className="mt-12 grid grid-cols-2 gap-8 pt-6 text-center text-xs">
            <div>
              <p className="font-semibold">توقيع المستلم</p>
              <div className="mx-auto mt-8 h-px w-36 bg-slate-500" />
              <p className="mt-2 text-slate-400">{receiptTx.recordedBy}</p>
            </div>
            <div>
              <p className="font-semibold">ختم المكتب</p>
              <div className="mx-auto mt-8 h-px w-36 bg-slate-500" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PrintHeader settings={settings} title="تقرير الحسابات والأتعاب المالية" />

      <div className="no-print flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-bold text-white">الحسابات والأتعاب المالية</h2>
          <p className="mt-1 text-sm text-slate-400">
            الإيرادات، المصروفات، كشوف حسابات العملاء، وإصدار إيصالات الاستلام ({settings.currency})
          </p>
        </div>
        {canAdd && (
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => openTxModal('expense')} className={secondaryBtnClass}>
              <Plus className="h-4 w-4" />
              تسجيل مصروف
            </button>
            <button type="button" onClick={() => openTxModal('income')} className={goldBtnClass}>
              <Plus className="h-4 w-4" />
              تسجيل إيراد / دفعة
            </button>
          </div>
        )}
      </div>

      {/* Auto-calculated Financial KPIs */}
      <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
        <StatTile label="إيرادات اليوم" value={formatCurrency(summary.dailyIncome, settings.currency)} tone="emerald" />
        <StatTile label="إيرادات الشهر" value={formatCurrency(summary.monthlyIncome, settings.currency)} tone="emerald" />
        <StatTile label="إيرادات السنة" value={formatCurrency(summary.yearlyIncome, settings.currency)} tone="gold" />
        <StatTile label="مستحقات على العملاء" value={formatCurrency(summary.totalOutstanding, settings.currency)} tone="amber" />
        <StatTile label="إجمالي الإيرادات" value={formatCurrency(summary.totalIncome, settings.currency)} tone="emerald" />
        <StatTile label="إجمالي المصروفات" value={formatCurrency(summary.totalExpense, settings.currency)} tone="rose" />
        <StatTile
          label="صافي الحسابات والأرباح"
          value={formatCurrency(summary.net, settings.currency)}
          tone={summary.net >= 0 ? 'gold' : 'rose'}
        />
        <StatTile label="عدد العمليات" value={transactions.length} />
      </div>

      {/* Tabs */}
      <div className="no-print flex flex-wrap gap-1 rounded-xl border border-[#1a2742] bg-[#0b1220] p-1.5">
        {[
          { id: 'overview', label: 'سجل العمليات الكامل' },
          { id: 'income', label: 'الإيرادات' },
          { id: 'expense', label: 'المصروفات' },
          { id: 'statements', label: 'حسابات العملاء وكشف الحساب' },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as typeof tab)}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
              tab === t.id
                ? 'bg-[#d97228] text-white'
                : 'text-slate-300 hover:bg-[#132036] hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'statements' ? (
        <div className="space-y-5">
          <div className="no-print flex flex-wrap items-center justify-between gap-3">
            <select
              value={selectedClientId}
              onChange={(e) => setSelectedClientId(e.target.value)}
              className={`${inputClass} max-w-md`}
            >
              <option value="">كل العملاء (ملخص الأرصدة)</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.fullName} ({c.code})
                </option>
              ))}
            </select>
            <div className="flex gap-2">
              {canAdd && clients.length > 0 && (
                <button type="button" onClick={openFeeModal} className={secondaryBtnClass}>
                  <Plus className="h-4 w-4" />
                  إضافة اتفاق أتعاب
                </button>
              )}
              <button type="button" onClick={() => window.print()} className={secondaryBtnClass}>
                <Printer className="h-4 w-4" />
                طباعة كشف الحساب
              </button>
            </div>
          </div>

          {activeStatement ? (
            <div className="print-surface rounded-xl border border-[#1a2742] bg-[#0b1220] p-6 space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#192640] pb-4">
                <div>
                  <h3 className="text-lg font-bold text-white">{activeStatement.client.fullName}</h3>
                  <p className="text-xs text-slate-400">
                    {activeStatement.client.code} · {activeStatement.client.phone}
                  </p>
                </div>
                <div className="flex gap-6 text-sm tabular-nums">
                  <div>
                    <p className="text-xs text-slate-400">المتفق عليه</p>
                    <p className="font-bold text-white">{formatCurrency(activeStatement.agreed, settings.currency)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-400">المدفوع</p>
                    <p className="font-bold text-emerald-300">{formatCurrency(activeStatement.paid, settings.currency)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-400">المتبقي</p>
                    <p className="font-bold text-amber-300">{formatCurrency(activeStatement.remaining, settings.currency)}</p>
                  </div>
                </div>
              </div>

              {activeStatement.agreements.length > 0 && (
                <div>
                  <h4 className="mb-2 text-sm font-bold text-[#ebb13f]">اتفاقات الأتعاب</h4>
                  <div className="space-y-2">
                    {activeStatement.agreements.map((a) => (
                      <div
                        key={a.id}
                        className="flex items-center justify-between rounded-lg border border-[#192640] bg-[#080f1d] px-4 py-2.5 text-sm"
                      >
                        <div>
                          <p className="font-semibold text-white">{a.title}</p>
                          {a.notes && <p className="text-xs text-slate-400">{a.notes}</p>}
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-bold text-white tabular-nums">
                            {formatCurrency(a.totalAmount, settings.currency)}
                          </span>
                          {canAdd && (
                            <button
                              type="button"
                              onClick={() => setDeleteFeeTarget(a.id)}
                              className="no-print text-rose-400 hover:text-rose-300"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <h4 className="mb-2 text-sm font-bold text-[#ebb13f]">سجل الدفعات</h4>
                {activeStatement.payments.length === 0 ? (
                  <p className="py-4 text-sm text-slate-400">لا توجد دفعات مستلمة بعد.</p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="print-table w-full min-w-[600px] text-right text-sm">
                      <thead>
                        <tr className="border-b border-[#192640] text-xs text-slate-400">
                          <th className="py-2 pl-3">رقم الإيصال</th>
                          <th className="py-2 px-3">التاريخ</th>
                          <th className="py-2 px-3">الطريقة</th>
                          <th className="py-2 px-3">الوصف</th>
                          <th className="py-2 px-3">المبلغ</th>
                          <th className="no-print py-2 pr-3">طباعة</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#152138]">
                        {activeStatement.payments.map((p) => (
                          <tr key={p.id}>
                            <td className="py-2.5 pl-3 font-mono text-xs text-[#ebb13f]">{p.receiptNumber}</td>
                            <td className="py-2.5 px-3 tabular-nums">{formatDate(p.date, settings.dateFormat)}</td>
                            <td className="py-2.5 px-3 text-slate-300">{p.paymentMethod}</td>
                            <td className="py-2.5 px-3 text-slate-300">{p.description}</td>
                            <td className="py-2.5 px-3 font-bold text-emerald-300 tabular-nums">
                              {formatCurrency(p.amount, settings.currency)}
                            </td>
                            <td className="no-print py-2.5 pr-3">
                              <button
                                type="button"
                                onClick={() => setReceiptTx(p)}
                                className="inline-flex items-center gap-1 text-xs font-semibold text-[#ebb13f] hover:underline"
                              >
                                <Printer className="h-3.5 w-3.5" /> إيصال
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="print-surface overflow-x-auto rounded-xl border border-[#1a2742] bg-[#0b1220]">
              <table className="print-table w-full min-w-[720px] text-right text-sm">
                <thead>
                  <tr className="border-b border-[#192640] text-xs text-slate-400">
                    <th className="py-3 pr-5 pl-3">العميل</th>
                    <th className="py-3 px-3">إجمالي الأتعاب</th>
                    <th className="py-3 px-3">المدفوع</th>
                    <th className="py-3 px-3">المتبقي</th>
                    <th className="no-print py-3 pl-5 pr-3">تفاصيل</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#152138]">
                  {summary.clientStatements.map((st) => (
                    <tr key={st.client.id} className="hover:bg-[#101a2e]">
                      <td className="py-3 pr-5 pl-3 font-semibold text-white">{st.client.fullName}</td>
                      <td className="py-3 px-3 tabular-nums">{formatCurrency(st.agreed, settings.currency)}</td>
                      <td className="py-3 px-3 text-emerald-300 tabular-nums">
                        {formatCurrency(st.paid, settings.currency)}
                      </td>
                      <td className="py-3 px-3 font-bold text-amber-300 tabular-nums">
                        {formatCurrency(st.remaining, settings.currency)}
                      </td>
                      <td className="no-print py-3 pl-5 pr-3">
                        <button
                          type="button"
                          onClick={() => setSelectedClientId(st.client.id)}
                          className="text-xs font-semibold text-[#ebb13f] hover:underline"
                        >
                          كشف الحساب
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : displayedTransactions.length === 0 ? (
        <EmptyState
          icon={Wallet}
          title="لا توجد عمليات مالية مسجلة"
          description="سجل الإيرادات وأتعاب القضايا والمصروفات لمتابعة الأرباح وكشوف حسابات العملاء."
          actionLabel={canAdd ? 'تسجيل أول عملية' : undefined}
          onAction={() => openTxModal(tab === 'expense' ? 'expense' : 'income')}
        />
      ) : (
        <div className="print-surface overflow-x-auto rounded-xl border border-[#1a2742] bg-[#0b1220]">
          <table className="print-table w-full min-w-[860px] text-right text-sm">
            <thead>
              <tr className="border-b border-[#192640] text-xs text-slate-400">
                <th className="py-3 pr-5 pl-3">الإيصال</th>
                <th className="py-3 px-3">النوع</th>
                <th className="py-3 px-3">البند</th>
                <th className="py-3 px-3">التاريخ</th>
                <th className="py-3 px-3">العميل / الوصف</th>
                <th className="py-3 px-3">طريقة الدفع</th>
                <th className="py-3 px-3">المبلغ</th>
                <th className="no-print py-3 pl-5 pr-3">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#152138]">
              {displayedTransactions.map((tx) => {
                const cl = clients.find((c) => c.id === tx.clientId);
                return (
                  <tr key={tx.id} className="hover:bg-[#101a2e]">
                    <td className="py-3 pr-5 pl-3 font-mono text-xs text-[#ebb13f] tabular-nums">
                      {tx.receiptNumber}
                    </td>
                    <td className={`py-3 px-3 text-xs font-semibold ${tx.type === 'income' ? 'text-emerald-300' : 'text-rose-400'}`}>
                      {tx.type === 'income' ? 'إيراد' : 'مصروف'}
                    </td>
                    <td className="py-3 px-3 text-slate-200">{tx.category}</td>
                    <td className="py-3 px-3 text-xs tabular-nums text-slate-300">
                      {formatDate(tx.date, settings.dateFormat)}
                    </td>
                    <td className="py-3 px-3">
                      {cl && <p className="font-semibold text-white text-xs">{cl.fullName}</p>}
                      <p className="text-xs text-slate-400 max-w-[260px] truncate">{tx.description}</p>
                    </td>
                    <td className="py-3 px-3 text-xs text-slate-400">{tx.paymentMethod}</td>
                    <td
                      className={`py-3 px-3 font-bold tabular-nums ${
                        tx.type === 'income' ? 'text-emerald-300' : 'text-rose-400'
                      }`}
                    >
                      {formatCurrency(tx.amount, settings.currency)}
                    </td>
                    <td className="no-print py-3 pl-5 pr-3">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setReceiptTx(tx)}
                          className="rounded-lg p-1.5 text-[#ebb13f] hover:bg-[#16233c]"
                          title="إصدار وطباعة إيصال"
                        >
                          <Printer className="h-4 w-4" />
                        </button>
                        {canAdd && (
                          <button
                            type="button"
                            onClick={() => setDeleteTxTarget(tx)}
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

      {/* Transaction Modal */}
      <Modal
        open={txModalOpen}
        onClose={() => setTxModalOpen(false)}
        title={txType === 'income' ? 'تسجيل إيراد / دفعة أتعاب' : 'تسجيل مصروف جديد'}
        size="md"
      >
        <form onSubmit={handleTxSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setTxType('income');
                setCategory('أتعاب قضايا');
              }}
              className={`rounded-lg py-2 text-sm font-semibold ${
                txType === 'income' ? 'bg-emerald-600 text-white' : 'bg-[#0f182a] text-slate-400'
              }`}
            >
              إيراد / دفعة
            </button>
            <button
              type="button"
              onClick={() => {
                setTxType('expense');
                setCategory('رسوم قضائية');
              }}
              className={`rounded-lg py-2 text-sm font-semibold ${
                txType === 'expense' ? 'bg-rose-600 text-white' : 'bg-[#0f182a] text-slate-400'
              }`}
            >
              مصروف
            </button>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className={labelClass}>البند *</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as IncomeCategory | ExpenseCategory)}
                className={inputClass}
              >
                {(txType === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES).map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>المبلغ ({settings.currency}) *</label>
              <input
                type="number"
                min="0.01"
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className={`${inputClass} font-mono`}
                required
              />
            </div>
            <div>
              <label className={labelClass}>التاريخ *</label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className={inputClass}
                required
              />
            </div>
            <div>
              <label className={labelClass}>طريقة الدفع</label>
              <select
                value={paymentMethod}
                onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                className={inputClass}
              >
                {PAYMENT_METHODS.map((m) => (
                  <option key={m} value={m}>
                    {m}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>العميل (اختياري)</label>
              <select value={clientId} onChange={(e) => setClientId(e.target.value)} className={inputClass}>
                <option value="">بدون ربط بعميل</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.fullName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>القضية (اختياري)</label>
              <select value={caseId} onChange={(e) => setCaseId(e.target.value)} className={inputClass}>
                <option value="">بدون ربط بقضية</option>
                {cases.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.courtCaseNumber}/{c.year} ({c.caseType})
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className={labelClass}>وصف العملية *</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="تفاصيل الدفعة أو المصروف..."
              className={inputClass}
              required
            />
          </div>
          <div className="flex justify-end gap-3 border-t border-[#192640] pt-4">
            <button type="button" onClick={() => setTxModalOpen(false)} className={secondaryBtnClass}>
              إلغاء
            </button>
            <button type="submit" className={primaryBtnClass}>
              حفظ العملية
            </button>
          </div>
        </form>
      </Modal>

      {/* Fee Agreement Modal */}
      <Modal
        open={feeModalOpen}
        onClose={() => setFeeModalOpen(false)}
        title="إضافة اتفاق أتعاب للعميل"
        size="md"
      >
        <form onSubmit={handleFeeSubmit} className="space-y-4">
          <div>
            <label className={labelClass}>العميل *</label>
            <select
              value={feeClientId}
              onChange={(e) => setFeeClientId(e.target.value)}
              className={inputClass}
              required
            >
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.fullName}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className={labelClass}>القضية (اختياري)</label>
            <select
              value={feeCaseId}
              onChange={(e) => setFeeCaseId(e.target.value)}
              className={inputClass}
            >
              <option value="">اتفاق عام</option>
              {cases
                .filter((c) => !feeClientId || c.clientId === feeClientId)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.courtCaseNumber}/{c.year} ({c.caseType})
                  </option>
                ))}
            </select>
          </div>
          <div>
            <label className={labelClass}>عنوان الاتفاق *</label>
            <input
              type="text"
              value={feeTitle}
              onChange={(e) => setFeeTitle(e.target.value)}
              placeholder="مثال: أتعاب دعوى مدنية أمام محكمة الجيزة"
              className={inputClass}
              required
            />
          </div>
          <div>
            <label className={labelClass}>إجمالي الأتعاب المتفق عليها ({settings.currency}) *</label>
            <input
              type="number"
              min="1"
              step="0.01"
              value={feeTotal}
              onChange={(e) => setFeeTotal(e.target.value)}
              className={`${inputClass} font-mono`}
              required
            />
          </div>
          <div>
            <label className={labelClass}>ملاحظات وشروط السداد</label>
            <textarea
              rows={2}
              value={feeNotes}
              onChange={(e) => setFeeNotes(e.target.value)}
              className={inputClass}
            />
          </div>
          <div className="flex justify-end gap-3 border-t border-[#192640] pt-4">
            <button type="button" onClick={() => setFeeModalOpen(false)} className={secondaryBtnClass}>
              إلغاء
            </button>
            <button type="submit" className={primaryBtnClass}>
              حفظ الاتفاق
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTxTarget)}
        onClose={() => setDeleteTxTarget(null)}
        onConfirm={() => {
          if (deleteTxTarget) void deleteTransaction(deleteTxTarget.id);
        }}
        title="تأكيد حذف العملية المالية"
        message={
          deleteTxTarget ? `هل أنت متأكد من حذف العملية رقم ${deleteTxTarget.receiptNumber}؟` : ''
        }
      />

      <ConfirmDialog
        open={Boolean(deleteFeeTarget)}
        onClose={() => setDeleteFeeTarget(null)}
        onConfirm={() => {
          if (deleteFeeTarget) void deleteFeeAgreement(deleteFeeTarget);
        }}
        title="تأكيد حذف اتفاق الأتعاب"
        message="هل أنت متأكد من حذف هذا الاتفاق؟"
      />
    </div>
  );
};
