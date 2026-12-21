import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  CheckSquare,
  Edit3,
  Plus,
  Trash2,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { TaskItem, TaskPriority, TaskStatus } from '../types';
import {
  PRIORITY_TEXT_COLOR,
  TASK_PRIORITIES,
  TASK_STATUS_TEXT_COLOR,
  TASK_STATUSES,
} from '../utils/constants';
import { formatDate, todayISO } from '../utils/format';
import {
  ConfirmDialog,
  EmptyState,
  goldBtnClass,
  inputClass,
  labelClass,
  Modal,
  primaryBtnClass,
  secondaryBtnClass,
} from '../components/ui/Common';

export const TasksPage: React.FC = () => {
  const {
    tasks,
    cases,
    clients,
    settings,
    hasPermission,
    saveTask,
    deleteTask,
  } = useApp();

  const [filterStatus, setFilterStatus] = useState<string>('');
  const [filterPriority, setFilterPriority] = useState<string>('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<TaskItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<TaskItem | null>(null);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [caseId, setCaseId] = useState('');
  const [clientId, setClientId] = useState('');
  const [assigneeName, setAssigneeName] = useState(settings.advisorName);
  const [startDate, setStartDate] = useState(todayISO());
  const [dueDate, setDueDate] = useState(todayISO());
  const [priority, setPriority] = useState<TaskPriority>('متوسط');
  const [status, setStatus] = useState<TaskStatus>('جديدة');

  const today = todayISO();
  const canManage = hasPermission('tasks_manage') || hasPermission('cases_edit');

  const effectiveStatus = (t: TaskItem): TaskStatus =>
    t.status !== 'مكتملة' && t.dueDate < today ? 'متأخرة' : t.status;

  const filtered = useMemo(() => {
    return tasks
      .filter((t) => {
        const eff = effectiveStatus(t);
        if (filterStatus && eff !== filterStatus) return false;
        if (filterPriority && t.priority !== filterPriority) return false;
        return true;
      })
      .sort((a, b) => {
        if (a.status === 'مكتملة' && b.status !== 'مكتملة') return 1;
        if (b.status === 'مكتملة' && a.status !== 'مكتملة') return -1;
        return a.dueDate.localeCompare(b.dueDate);
      });
  }, [tasks, filterStatus, filterPriority, today]);

  const openCreate = () => {
    setEditing(null);
    setTitle('');
    setDescription('');
    setCaseId('');
    setClientId('');
    setAssigneeName(settings.advisorName);
    setStartDate(todayISO());
    setDueDate(todayISO());
    setPriority('متوسط');
    setStatus('جديدة');
    setModalOpen(true);
  };

  const openEdit = (t: TaskItem) => {
    setEditing(t);
    setTitle(t.title);
    setDescription(t.description ?? '');
    setCaseId(t.caseId ?? '');
    setClientId(t.clientId ?? '');
    setAssigneeName(t.assigneeName);
    setStartDate(t.startDate);
    setDueDate(t.dueDate);
    setPriority(t.priority);
    setStatus(t.status);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    await saveTask({
      id: editing?.id,
      title,
      description: description.trim() || undefined,
      caseId: caseId || undefined,
      clientId: clientId || undefined,
      assigneeName,
      startDate,
      dueDate,
      priority,
      status,
    });
    setModalOpen(false);
  };

  const toggleComplete = async (t: TaskItem) => {
    await saveTask({
      ...t,
      status: t.status === 'مكتملة' ? 'قيد التنفيذ' : 'مكتملة',
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-bold text-white">المهام والتذكيرات</h2>
          <p className="mt-1 text-sm text-slate-400">
            متابعة المهام اليومية والمتأخرة وربطها بالقضايا والموكلين
          </p>
        </div>
        {canManage && (
          <button type="button" onClick={openCreate} className={goldBtnClass}>
            <Plus className="h-4 w-4" />
            مهمة جديدة
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#1a2742] bg-[#0b1220] p-4 sm:grid-cols-3">
        <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)} className={inputClass}>
          <option value="">كل الحالات</option>
          {TASK_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <select value={filterPriority} onChange={(e) => setFilterPriority(e.target.value)} className={inputClass}>
          <option value="">كل الأولويات</option>
          {TASK_PRIORITIES.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => {
            setFilterStatus('');
            setFilterPriority('');
          }}
          className={secondaryBtnClass}
        >
          عرض كافة المهام ({tasks.length})
        </button>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={CheckSquare}
          title="لا توجد مهام مطابقة"
          description="أضف مهام المكتب اليومية مع تحديد الأولوية وتاريخ الاستحقاق."
          actionLabel={canManage ? 'إضافة أول مهمة' : undefined}
          onAction={openCreate}
        />
      ) : (
        <div className="space-y-3">
          {filtered.map((t) => {
            const eff = effectiveStatus(t);
            const cs = cases.find((c) => c.id === t.caseId);
            const cl = clients.find((c) => c.id === t.clientId);
            const isDone = t.status === 'مكتملة';
            return (
              <div
                key={t.id}
                className={`flex flex-col justify-between gap-4 rounded-xl border border-[#1a2742] bg-[#0b1220] p-4 sm:flex-row sm:items-center ${
                  isDone ? 'opacity-70' : ''
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => void toggleComplete(t)}
                    className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md border transition-colors ${
                      isDone
                        ? 'border-emerald-500 bg-emerald-500/20 text-emerald-300'
                        : 'border-[#2c4268] text-transparent hover:border-[#d99b26]'
                    }`}
                    title={isDone ? 'إعادة فتح المهمة' : 'تحديد كمكتملة'}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                  </button>
                  <div className="min-w-0">
                    <h3 className={`text-sm font-bold ${isDone ? 'line-through text-slate-400' : 'text-white'}`}>
                      {t.title}
                    </h3>
                    {t.description && (
                      <p className="mt-1 text-xs leading-6 text-slate-400">{t.description}</p>
                    )}
                    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
                      <span>المسؤول: {t.assigneeName}</span>
                      <span>· استحقاق: {formatDate(t.dueDate, settings.dateFormat)}</span>
                      {cs && <span>· قضية: {cs.courtCaseNumber}/{cs.year}</span>}
                      {cl && <span>· الموكل: {cl.fullName}</span>}
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-4">
                  <div className="text-right sm:text-left">
                    <p className={`text-xs font-bold ${TASK_STATUS_TEXT_COLOR[eff]}`}>{eff}</p>
                    <p className={`text-[11px] font-medium ${PRIORITY_TEXT_COLOR[t.priority]}`}>
                      أولوية: {t.priority}
                    </p>
                  </div>
                  {canManage && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEdit(t)}
                        className="rounded-lg p-1.5 text-slate-300 hover:bg-[#16233c] hover:text-white"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(t)}
                        className="rounded-lg p-1.5 text-rose-400 hover:bg-rose-500/10"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'تعديل المهمة' : 'إضافة مهمة جديدة'}
        size="md"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className={labelClass}>عنوان المهمة *</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className={inputClass}
              required
            />
          </div>
          <div>
            <label className={labelClass}>وصف المهمة</label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className={inputClass}
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className={labelClass}>القضية المرتبطة</label>
              <select
                value={caseId}
                onChange={(e) => {
                  setCaseId(e.target.value);
                  const found = cases.find((c) => c.id === e.target.value);
                  if (found) setClientId(found.clientId);
                }}
                className={inputClass}
              >
                <option value="">بدون ربط</option>
                {cases.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.courtCaseNumber}/{c.year} ({c.caseType})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>العميل المرتبط</label>
              <select value={clientId} onChange={(e) => setClientId(e.target.value)} className={inputClass}>
                <option value="">بدون ربط</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.fullName}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>الشخص المسؤول</label>
              <input
                type="text"
                value={assigneeName}
                onChange={(e) => setAssigneeName(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>الأولوية</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className={inputClass}
              >
                {TASK_PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>تاريخ البداية</label>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>تاريخ الانتهاء (الاستحقاق)</label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className={inputClass}
              />
            </div>
            <div className="sm:col-span-2">
              <label className={labelClass}>الحالة</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as TaskStatus)}
                className={inputClass}
              >
                {TASK_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-3 border-t border-[#192640] pt-4">
            <button type="button" onClick={() => setModalOpen(false)} className={secondaryBtnClass}>
              إلغاء
            </button>
            <button type="submit" className={primaryBtnClass}>
              حفظ المهمة
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) void deleteTask(deleteTarget.id);
        }}
        title="تأكيد حذف المهمة"
        message={deleteTarget ? `هل أنت متأكد من حذف المهمة "${deleteTarget.title}"؟` : ''}
      />
    </div>
  );
};
