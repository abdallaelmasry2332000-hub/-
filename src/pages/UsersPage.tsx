import React, { useMemo, useState } from 'react';
import {
  Edit3,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { PermissionKey, PermissionsMap, User, UserRole } from '../types';
import {
  ALL_PERMISSIONS,
  getDefaultPermissionsForRole,
  PERMISSION_LABELS,
  USER_ROLE_LABELS,
} from '../utils/constants';
import { formatDateTime } from '../utils/format';
import {
  ConfirmDialog,
  goldBtnClass,
  inputClass,
  labelClass,
  Modal,
  primaryBtnClass,
  secondaryBtnClass,
} from '../components/ui/Common';

export const UsersPage: React.FC = () => {
  const { users, auditLogs, currentUser, saveUser, deleteUser, notify } = useApp();

  const [tab, setTab] = useState<'users' | 'audit'>('users');
  const [auditQuery, setAuditQuery] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<User | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<User | null>(null);

  const [username, setUsername] = useState('');
  const [fullName, setFullName] = useState('');
  const [title, setTitle] = useState('');
  const [role, setRole] = useState<UserRole>('lawyer');
  const [active, setActive] = useState(true);
  const [newPassword, setNewPassword] = useState('');
  const [permissions, setPermissions] = useState<PermissionsMap>(getDefaultPermissionsForRole('lawyer'));
  const [formError, setFormError] = useState('');

  const openCreate = () => {
    setEditing(null);
    setUsername('');
    setFullName('');
    setTitle('');
    setRole('lawyer');
    setActive(true);
    setNewPassword('');
    setPermissions(getDefaultPermissionsForRole('lawyer'));
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (u: User) => {
    setEditing(u);
    setUsername(u.username);
    setFullName(u.fullName);
    setTitle(u.title);
    setRole(u.role);
    setActive(u.active);
    setNewPassword('');
    setPermissions({ ...u.permissions });
    setFormError('');
    setModalOpen(true);
  };

  const handleRoleChange = (nextRole: UserRole) => {
    setRole(nextRole);
    setPermissions(getDefaultPermissionsForRole(nextRole));
  };

  const togglePerm = (key: PermissionKey) => {
    setPermissions((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const res = await saveUser({
      id: editing?.id,
      username,
      fullName,
      title,
      role,
      active,
      permissions,
      newPassword: newPassword.trim() || undefined,
    });
    if (!res.ok) {
      setFormError(res.error || 'تعذر حفظ المستخدم.');
      return;
    }
    setModalOpen(false);
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    const res = await deleteUser(deleteTarget.id);
    if (!res.ok) notify('error', res.error || 'تعذر حذف المستخدم.');
  };

  const filteredLogs = useMemo(() => {
    const q = auditQuery.trim().toLowerCase();
    if (!q) return auditLogs.slice(0, 150);
    return auditLogs
      .filter(
        (l) =>
          l.details.toLowerCase().includes(q) ||
          l.userFullName.toLowerCase().includes(q) ||
          l.entity.toLowerCase().includes(q) ||
          l.action.toLowerCase().includes(q)
      )
      .slice(0, 150);
  }, [auditLogs, auditQuery]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-bold text-white">المستخدمون والصلاحيات وسجل النشاطات</h2>
          <p className="mt-1 text-sm text-slate-400">
            إدارة حسابات فريق العمل وتحديد الصلاحيات التفصيلية لكل مستخدم
          </p>
        </div>
        {tab === 'users' && (
          <button type="button" onClick={openCreate} className={goldBtnClass}>
            <Plus className="h-4 w-4" />
            مستخدم جديد
          </button>
        )}
      </div>

      <div className="flex gap-1 rounded-xl border border-[#1a2742] bg-[#0b1220] p-1.5 w-fit">
        <button
          type="button"
          onClick={() => setTab('users')}
          className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
            tab === 'users' ? 'bg-[#d97228] text-white' : 'text-slate-300 hover:bg-[#132036]'
          }`}
        >
          المستخدمون ({users.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('audit')}
          className={`rounded-lg px-4 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
            tab === 'audit' ? 'bg-[#d97228] text-white' : 'text-slate-300 hover:bg-[#132036]'
          }`}
        >
          سجل النشاطات ({auditLogs.length})
        </button>
      </div>

      {tab === 'users' ? (
        <div className="overflow-x-auto rounded-xl border border-[#1a2742] bg-[#0b1220]">
          <table className="w-full min-w-[780px] text-right text-sm">
            <thead>
              <tr className="border-b border-[#192640] text-xs text-slate-400">
                <th className="py-3 pr-5 pl-3">الاسم والصفة</th>
                <th className="py-3 px-3">اسم المستخدم</th>
                <th className="py-3 px-3">الدور</th>
                <th className="py-3 px-3">الحالة</th>
                <th className="py-3 px-3">آخر دخول</th>
                <th className="py-3 pl-5 pr-3">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#152138]">
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-[#101a2e]">
                  <td className="py-3 pr-5 pl-3">
                    <p className="font-semibold text-white">{u.fullName}</p>
                    <p className="text-xs text-slate-400">{u.title || '—'}</p>
                  </td>
                  <td className="py-3 px-3 font-mono text-xs text-[#ebb13f]" dir="ltr">
                    {u.username}
                  </td>
                  <td className="py-3 px-3 text-slate-300">{USER_ROLE_LABELS[u.role]}</td>
                  <td className={`py-3 px-3 text-xs font-semibold ${u.active ? 'text-emerald-300' : 'text-rose-400'}`}>
                    {u.active ? 'نشط' : 'معطّل'}
                  </td>
                  <td className="py-3 px-3 text-xs text-slate-400 tabular-nums">
                    {u.lastLoginAt ? formatDateTime(u.lastLoginAt) : 'لم يسجل بعد'}
                  </td>
                  <td className="py-3 pl-5 pr-3">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => openEdit(u)}
                        className="rounded-lg p-1.5 text-slate-300 hover:bg-[#16233c] hover:text-[#ebb13f]"
                        title="تعديل والصلاحيات"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      {u.id !== currentUser?.id && (
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(u)}
                          className="rounded-lg p-1.5 text-rose-400 hover:bg-rose-500/10"
                          title="حذف"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="relative">
            <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={auditQuery}
              onChange={(e) => setAuditQuery(e.target.value)}
              placeholder="ابحث في سجل النشاطات باسم المستخدم أو القسم أو نوع العملية..."
              className={`${inputClass} pr-10`}
            />
          </div>
          <div className="overflow-x-auto rounded-xl border border-[#1a2742] bg-[#0b1220]">
            <table className="w-full min-w-[720px] text-right text-sm">
              <thead>
                <tr className="border-b border-[#192640] text-xs text-slate-400">
                  <th className="py-3 pr-5 pl-3">التاريخ والوقت</th>
                  <th className="py-3 px-3">المستخدم</th>
                  <th className="py-3 px-3">العملية</th>
                  <th className="py-3 px-3">القسم</th>
                  <th className="py-3 pl-5 pr-3">التفاصيل</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#152138]">
                {filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-[#101a2e]">
                    <td className="py-2.5 pr-5 pl-3 text-xs text-slate-400 tabular-nums whitespace-nowrap">
                      {formatDateTime(log.timestamp)}
                    </td>
                    <td className="py-2.5 px-3 font-medium text-white">{log.userFullName}</td>
                    <td className="py-2.5 px-3 text-xs font-semibold text-[#ebb13f]">{log.action}</td>
                    <td className="py-2.5 px-3 text-xs text-slate-300">{log.entity}</td>
                    <td className="py-2.5 pl-5 pr-3 text-xs text-slate-300">{log.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'تعديل المستخدم والصلاحيات' : 'إضافة مستخدم جديد'}
        size="xl"
      >
        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className={labelClass}>الاسم الكامل *</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className={inputClass}
                required
              />
            </div>
            <div>
              <label className={labelClass}>المسمى الوظيفي</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="محامٍ بالاستئناف / محاسب..."
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>اسم المستخدم للدخول *</label>
              <input
                type="text"
                dir="ltr"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className={`${inputClass} text-left font-mono`}
                required
              />
            </div>
            <div>
              <label className={labelClass}>
                {editing ? 'كلمة مرور جديدة (اتركه فارغاً للإبقاء عليها)' : 'كلمة المرور *'}
              </label>
              <input
                type="password"
                dir="ltr"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className={`${inputClass} text-left`}
                required={!editing}
              />
            </div>
            <div>
              <label className={labelClass}>الدور الوظيفي</label>
              <select
                value={role}
                onChange={(e) => handleRoleChange(e.target.value as UserRole)}
                className={inputClass}
              >
                {(Object.keys(USER_ROLE_LABELS) as UserRole[]).map((r) => (
                  <option key={r} value={r}>
                    {USER_ROLE_LABELS[r]}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex items-end pb-2">
              <label className="flex items-center gap-2 text-sm text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={active}
                  onChange={(e) => setActive(e.target.checked)}
                  className="h-4 w-4 accent-[#d97228]"
                />
                الحساب نشط (مسموح له بالدخول)
              </label>
            </div>
          </div>

          <div className="border-t border-[#192640] pt-4">
            <h4 className="mb-3 flex items-center gap-2 text-sm font-bold text-[#ebb13f]">
              <ShieldCheck className="h-4 w-4" />
              الصلاحيات التفصيلية
            </h4>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {ALL_PERMISSIONS.map((perm) => (
                <label
                  key={perm}
                  className="flex items-center gap-2 rounded-lg border border-[#192640] bg-[#080f1d] px-3 py-2 text-xs text-slate-200 cursor-pointer hover:border-[#2e4670]"
                >
                  <input
                    type="checkbox"
                    checked={role === 'admin' || permissions[perm]}
                    disabled={role === 'admin'}
                    onChange={() => togglePerm(perm)}
                    className="h-4 w-4 accent-[#d97228]"
                  />
                  {PERMISSION_LABELS[perm]}
                </label>
              ))}
            </div>
          </div>

          {formError && (
            <p className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
              {formError}
            </p>
          )}

          <div className="flex justify-end gap-3 border-t border-[#192640] pt-4">
            <button type="button" onClick={() => setModalOpen(false)} className={secondaryBtnClass}>
              إلغاء
            </button>
            <button type="submit" className={primaryBtnClass}>
              حفظ المستخدم
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => void handleDeleteConfirm()}
        title="تأكيد حذف المستخدم"
        message={deleteTarget ? `هل أنت متأكد من حذف حساب "${deleteTarget.fullName}"؟` : ''}
      />
    </div>
  );
};
