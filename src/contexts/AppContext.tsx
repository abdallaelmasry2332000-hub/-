import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  clearBusinessData,
  deleteRecord,
  exportFullBackup,
  FullSnapshot,
  getRecord,
  loadSnapshot,
  putRecord,
  restoreFullBackup,
} from '../db/database';
import { loadOptionalDemoData } from '../db/demoData';
import {
  AuditLog,
  BackupPayload,
  CaseEvent,
  CaseRecord,
  Client,
  DocumentFileBlob,
  DocumentMeta,
  FeeAgreement,
  FinancialTransaction,
  Hearing,
  OfficeSettings,
  PermissionKey,
  TaskItem,
  User,
} from '../types';
import { DEFAULT_SETTINGS } from '../utils/constants';
import { generateId, generateSalt, hashPassword, verifyPassword } from '../utils/crypto';
import { todayISO } from '../utils/format';
import { ToastContainer, ToastMessage } from '../components/ui/Common';

const SESSION_KEY = 'elmasry_active_user_id';

interface AppContextValue {
  ready: boolean;
  currentUser: User | null;
  users: User[];
  clients: Client[];
  cases: CaseRecord[];
  caseEvents: CaseEvent[];
  hearings: Hearing[];
  documents: DocumentMeta[];
  feeAgreements: FeeAgreement[];
  transactions: FinancialTransaction[];
  tasks: TaskItem[];
  auditLogs: AuditLog[];
  settings: OfficeSettings;
  refresh: () => Promise<void>;
  notify: (kind: ToastMessage['kind'], text: string) => void;
  hasPermission: (key: PermissionKey) => boolean;
  login: (username: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  logout: () => void;
  changeOwnPassword: (newPassword: string) => Promise<void>;
  logAction: (action: AuditLog['action'], entity: string, details: string) => Promise<void>;

  // Clients
  saveClient: (client: Omit<Client, 'id' | 'code' | 'createdAt' | 'updatedAt'> & { id?: string; code?: string }) => Promise<Client>;
  deleteClient: (id: string) => Promise<void>;

  // Cases & Events
  saveCase: (record: Omit<CaseRecord, 'id' | 'internalNumber' | 'createdAt' | 'updatedAt'> & { id?: string; internalNumber?: string }) => Promise<CaseRecord>;
  deleteCase: (id: string) => Promise<void>;
  saveCaseEvent: (event: Omit<CaseEvent, 'id' | 'createdAt'> & { id?: string }) => Promise<CaseEvent>;
  deleteCaseEvent: (id: string) => Promise<void>;

  // Hearings
  saveHearing: (hearing: Omit<Hearing, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }, createNextHearing?: boolean) => Promise<Hearing>;
  deleteHearing: (id: string) => Promise<void>;

  // Documents
  saveDocument: (meta: Omit<DocumentMeta, 'id' | 'createdAt' | 'uploadedBy'> & { id?: string }, dataUrl?: string) => Promise<DocumentMeta>;
  getDocumentFileDataUrl: (id: string) => Promise<string | null>;
  deleteDocument: (id: string) => Promise<void>;

  // Finance
  saveFeeAgreement: (agreement: Omit<FeeAgreement, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => Promise<FeeAgreement>;
  deleteFeeAgreement: (id: string) => Promise<void>;
  saveTransaction: (tx: Omit<FinancialTransaction, 'id' | 'receiptNumber' | 'createdAt' | 'recordedBy'> & { id?: string; receiptNumber?: string }) => Promise<FinancialTransaction>;
  deleteTransaction: (id: string) => Promise<void>;

  // Tasks
  saveTask: (task: Omit<TaskItem, 'id' | 'createdAt' | 'updatedAt'> & { id?: string }) => Promise<TaskItem>;
  deleteTask: (id: string) => Promise<void>;

  // Users
  saveUser: (user: {
    id?: string;
    username: string;
    fullName: string;
    title: string;
    role: User['role'];
    active: boolean;
    permissions: User['permissions'];
    newPassword?: string;
    mustChangePassword?: boolean;
  }) => Promise<{ ok: boolean; error?: string }>;
  deleteUser: (id: string) => Promise<{ ok: boolean; error?: string }>;

  // Settings & Backup
  saveSettings: (next: Partial<OfficeSettings>) => Promise<void>;
  createBackup: () => Promise<BackupPayload>;
  restoreBackup: (payload: BackupPayload) => Promise<void>;
  loadDemo: () => Promise<void>;
  clearData: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [ready, setReady] = useState(false);
  const [snapshot, setSnapshot] = useState<FullSnapshot>({
    users: [],
    clients: [],
    cases: [],
    caseEvents: [],
    hearings: [],
    documents: [],
    feeAgreements: [],
    transactions: [],
    tasks: [],
    auditLogs: [],
    settings: DEFAULT_SETTINGS,
  });
  const [currentUserId, setCurrentUserId] = useState<string | null>(() =>
    sessionStorage.getItem(SESSION_KEY)
  );
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const notify = useCallback((kind: ToastMessage['kind'], text: string) => {
    const id = generateId('toast');
    setToasts((prev) => [...prev.slice(-3), { id, kind, text }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const refresh = useCallback(async () => {
    try {
      const data = await loadSnapshot();
      setSnapshot(data);
    } catch (err) {
      console.error('Failed to load IndexedDB snapshot', err);
      notify('error', 'تعذر تحميل البيانات المحلية من قاعدة البيانات.');
    } finally {
      setReady(true);
    }
  }, [notify]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const currentUser = snapshot.users.find((u) => u.id === currentUserId && u.active) ?? null;

  useEffect(() => {
    if (ready && currentUserId && !currentUser) {
      setCurrentUserId(null);
      sessionStorage.removeItem(SESSION_KEY);
    }
  }, [ready, currentUserId, currentUser]);

  const hasPermission = useCallback(
    (key: PermissionKey): boolean => {
      if (!currentUser) return false;
      if (currentUser.role === 'admin') return true;
      return Boolean(currentUser.permissions[key]);
    },
    [currentUser]
  );

  const logAction = useCallback(
    async (
      action: AuditLog['action'],
      entity: string,
      details: string,
      actorOverride?: User
    ) => {
      const actor = actorOverride ?? currentUser;
      const entry: AuditLog = {
        id: generateId('log'),
        userId: actor?.id ?? 'system',
        username: actor?.username ?? 'system',
        userFullName: actor?.fullName ?? 'النظام',
        action,
        entity,
        details,
        timestamp: new Date().toISOString(),
      };
      await putRecord('auditLogs', entry);
    },
    [currentUser]
  );

  const login = async (username: string, password: string) => {
    const cleanUser = username.trim().toLowerCase();
    const found = snapshot.users.find((u) => u.username.toLowerCase() === cleanUser);
    if (!found) {
      return { ok: false, error: 'اسم المستخدم أو كلمة المرور غير صحيحة.' };
    }
    if (!found.active) {
      return { ok: false, error: 'تم تعطيل هذا الحساب. يرجى التواصل مع مدير النظام.' };
    }
    const valid = await verifyPassword(password, found.salt, found.passwordHash);
    if (!valid) {
      return { ok: false, error: 'اسم المستخدم أو كلمة المرور غير صحيحة.' };
    }
    const updatedUser: User = { ...found, lastLoginAt: new Date().toISOString() };
    await putRecord('users', updatedUser);
    await logAction('دخول', 'المصادقة', `تسجيل دخول المستخدم ${found.fullName}`, updatedUser);
    setCurrentUserId(found.id);
    sessionStorage.setItem(SESSION_KEY, found.id);
    await refresh();
    return { ok: true };
  };

  const logout = () => {
    if (currentUser) {
      void logAction('خروج', 'المصادقة', `تسجيل خروج المستخدم ${currentUser.fullName}`).then(refresh);
    }
    setCurrentUserId(null);
    sessionStorage.removeItem(SESSION_KEY);
  };

  const changeOwnPassword = async (newPassword: string) => {
    if (!currentUser) return;
    const salt = generateSalt();
    const passwordHash = await hashPassword(newPassword, salt);
    const updated: User = {
      ...currentUser,
      salt,
      passwordHash,
      mustChangePassword: false,
    };
    await putRecord('users', updated);
    await logAction('تعديل', 'المستخدمون', 'تغيير كلمة المرور للحساب الحالي', updated);
    await refresh();
    notify('success', 'تم تحديث كلمة المرور بنجاح.');
  };

  // Clients
  const saveClient: AppContextValue['saveClient'] = async (input) => {
    const now = new Date().toISOString();
    const existing = input.id ? snapshot.clients.find((c) => c.id === input.id) : undefined;
    const nextNumber = snapshot.clients.length + 1;
    const client: Client = {
      id: existing?.id ?? generateId('cli'),
      code: existing?.code ?? input.code ?? `CL-${String(1000 + nextNumber)}`,
      fullName: input.fullName.trim(),
      nationalId: input.nationalId.trim(),
      phone: input.phone.trim(),
      phoneSecondary: input.phoneSecondary?.trim() || '',
      address: input.address.trim(),
      governorate: input.governorate,
      occupation: input.occupation?.trim() || '',
      email: input.email?.trim() || '',
      notes: input.notes?.trim() || '',
      avatarDataUrl: input.avatarDataUrl ?? existing?.avatarDataUrl,
      registeredAt: input.registeredAt || existing?.registeredAt || todayISO(),
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };
    await putRecord('clients', client);
    await logAction(
      existing ? 'تعديل' : 'إضافة',
      'العملاء',
      `${existing ? 'تعديل' : 'إضافة'} ملف العميل: ${client.fullName} (${client.code})`
    );
    await refresh();
    notify('success', existing ? 'تم تحديث بيانات العميل.' : 'تم إضافة العميل بنجاح.');
    return client;
  };

  const deleteClient = async (id: string) => {
    const target = snapshot.clients.find((c) => c.id === id);
    await deleteRecord('clients', id);
    if (target) {
      await logAction('حذف', 'العملاء', `حذف العميل: ${target.fullName} (${target.code})`);
    }
    await refresh();
    notify('success', 'تم حذف العميل من النظام.');
  };

  // Cases
  const saveCase: AppContextValue['saveCase'] = async (input) => {
    const now = new Date().toISOString();
    const existing = input.id ? snapshot.cases.find((c) => c.id === input.id) : undefined;
    const year = input.year.trim() || String(new Date().getFullYear());
    const seq = String(snapshot.cases.length + 1).padStart(3, '0');
    const record: CaseRecord = {
      ...input,
      id: existing?.id ?? generateId('case'),
      internalNumber: existing?.internalNumber ?? input.internalNumber ?? `ELM-${year}-${seq}`,
      year,
      courtCaseNumber: input.courtCaseNumber.trim(),
      opponents: input.opponents.trim(),
      court: input.court.trim(),
      circuit: input.circuit.trim(),
      lawyerName: input.lawyerName.trim(),
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };
    await putRecord('cases', record);

    if (!existing) {
      const filingEvent: CaseEvent = {
        id: generateId('ev'),
        caseId: record.id,
        kind: 'filing',
        title: 'فتح ملف القضية وتسجيلها بالنظام',
        content: `تم تسجيل القضية رقم ${record.courtCaseNumber}/${record.year} (${record.caseType}) أمام ${record.court}.`,
        date: record.filingDate || todayISO(),
        authorName: currentUser?.fullName ?? record.lawyerName,
        createdAt: now,
      };
      await putRecord('caseEvents', filingEvent);
    }

    await logAction(
      existing ? 'تعديل' : 'إضافة',
      'القضايا',
      `${existing ? 'تعديل' : 'إضافة'} قضية ${record.internalNumber} (${record.courtCaseNumber}/${record.year})`
    );
    await refresh();
    notify('success', existing ? 'تم تحديث بيانات القضية.' : 'تم تسجيل القضية بنجاح.');
    return record;
  };

  const deleteCase = async (id: string) => {
    const target = snapshot.cases.find((c) => c.id === id);
    await deleteRecord('cases', id);
    for (const ev of snapshot.caseEvents.filter((e) => e.caseId === id)) {
      await deleteRecord('caseEvents', ev.id);
    }
    if (target) {
      await logAction('حذف', 'القضايا', `حذف القضية: ${target.internalNumber} (${target.courtCaseNumber}/${target.year})`);
    }
    await refresh();
    notify('success', 'تم حذف القضية.');
  };

  const saveCaseEvent: AppContextValue['saveCaseEvent'] = async (input) => {
    const now = new Date().toISOString();
    const event: CaseEvent = {
      id: input.id ?? generateId('ev'),
      caseId: input.caseId,
      kind: input.kind,
      title: input.title.trim(),
      content: input.content.trim(),
      date: input.date || todayISO(),
      authorName: input.authorName || currentUser?.fullName || snapshot.settings.advisorName,
      createdAt: now,
    };
    await putRecord('caseEvents', event);
    await logAction('إضافة', 'ملف القضية', `تسجيل ${event.title} في سجل القضية`);
    await refresh();
    notify('success', 'تمت إضافة الإجراء إلى الخط الزمني للقضية.');
    return event;
  };

  const deleteCaseEvent = async (id: string) => {
    await deleteRecord('caseEvents', id);
    await refresh();
    notify('success', 'تم حذف السجل.');
  };

  // Hearings
  const saveHearing: AppContextValue['saveHearing'] = async (input, createNextHearing = false) => {
    const now = new Date().toISOString();
    const existing = input.id ? snapshot.hearings.find((h) => h.id === input.id) : undefined;
    const hearing: Hearing = {
      ...input,
      id: existing?.id ?? generateId('hear'),
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };
    await putRecord('hearings', hearing);

    if (hearing.decision && hearing.decision.trim()) {
      const ev: CaseEvent = {
        id: generateId('ev'),
        caseId: hearing.caseId,
        kind: 'hearing',
        title: `قرار جلسة ${hearing.date}`,
        content: hearing.decision.trim() + (hearing.nextHearingDate ? ` — الجلسة القادمة: ${hearing.nextHearingDate}` : ''),
        date: hearing.date,
        authorName: currentUser?.fullName ?? hearing.lawyerName,
        createdAt: now,
      };
      await putRecord('caseEvents', ev);
    }

    if (createNextHearing && hearing.nextHearingDate) {
      const next: Hearing = {
        id: generateId('hear'),
        caseId: hearing.caseId,
        clientId: hearing.clientId,
        date: hearing.nextHearingDate,
        time: hearing.time,
        court: hearing.court,
        circuit: hearing.circuit,
        lawyerName: hearing.lawyerName,
        preNotes: `جلسة متابعة مؤجلة من جلسة ${hearing.date}`,
        completed: false,
        createdAt: now,
        updatedAt: now,
      };
      await putRecord('hearings', next);
    }

    await logAction(
      existing ? 'تعديل' : 'إضافة',
      'الجلسات',
      `${existing ? 'تحديث' : 'جدولة'} جلسة بتاريخ ${hearing.date} (${hearing.court})`
    );
    await refresh();
    notify('success', existing ? 'تم تحديث بيانات الجلسة.' : 'تمت إضافة الجلسة إلى التقويم.');
    return hearing;
  };

  const deleteHearing = async (id: string) => {
    const target = snapshot.hearings.find((h) => h.id === id);
    await deleteRecord('hearings', id);
    if (target) {
      await logAction('حذف', 'الجلسات', `حذف جلسة بتاريخ ${target.date}`);
    }
    await refresh();
    notify('success', 'تم حذف الجلسة.');
  };

  // Documents
  const saveDocument: AppContextValue['saveDocument'] = async (input, dataUrl) => {
    const now = new Date().toISOString();
    const id = input.id ?? generateId('doc');
    const existing = input.id ? snapshot.documents.find((d) => d.id === input.id) : undefined;
    const meta: DocumentMeta = {
      ...input,
      id,
      title: input.title.trim(),
      uploadedBy: existing?.uploadedBy ?? currentUser?.fullName ?? 'النظام',
      createdAt: existing?.createdAt ?? now,
    };
    await putRecord('documents', meta);
    if (dataUrl) {
      const blob: DocumentFileBlob = { id, dataUrl };
      await putRecord('documentFiles', blob);
    }
    await logAction(
      existing ? 'تعديل' : 'إضافة',
      'المستندات',
      `${existing ? 'تعديل' : 'رفع'} مستند: ${meta.title} (${meta.category})`
    );
    await refresh();
    notify('success', existing ? 'تم تحديث بيانات المستند.' : 'تم حفظ المستند في الأرشيف الإلكتروني.');
    return meta;
  };

  const getDocumentFileDataUrl = async (id: string): Promise<string | null> => {
    const blob = await getRecord<DocumentFileBlob>('documentFiles', id);
    return blob?.dataUrl ?? null;
  };

  const deleteDocument = async (id: string) => {
    const target = snapshot.documents.find((d) => d.id === id);
    await deleteRecord('documents', id);
    await deleteRecord('documentFiles', id);
    if (target) {
      await logAction('حذف', 'المستندات', `حذف المستند: ${target.title}`);
    }
    await refresh();
    notify('success', 'تم حذف المستند من الأرشيف.');
  };

  // Finance
  const saveFeeAgreement: AppContextValue['saveFeeAgreement'] = async (input) => {
    const now = new Date().toISOString();
    const existing = input.id ? snapshot.feeAgreements.find((f) => f.id === input.id) : undefined;
    const agreement: FeeAgreement = {
      ...input,
      id: existing?.id ?? generateId('fee'),
      title: input.title.trim(),
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };
    await putRecord('feeAgreements', agreement);
    await logAction(
      existing ? 'تعديل' : 'إضافة',
      'الأتعاب',
      `${existing ? 'تعديل' : 'إضافة'} اتفاق أتعاب بقيمة ${agreement.totalAmount}`
    );
    await refresh();
    notify('success', 'تم حفظ اتفاق الأتعاب بنجاح.');
    return agreement;
  };

  const deleteFeeAgreement = async (id: string) => {
    await deleteRecord('feeAgreements', id);
    await refresh();
    notify('success', 'تم حذف اتفاق الأتعاب.');
  };

  const saveTransaction: AppContextValue['saveTransaction'] = async (input) => {
    const now = new Date().toISOString();
    const existing = input.id ? snapshot.transactions.find((t) => t.id === input.id) : undefined;
    const year = new Date().getFullYear();
    const prefix = input.type === 'income' ? 'RCP' : 'EXP';
    const seq = String(snapshot.transactions.filter((t) => t.type === input.type).length + 1).padStart(3, '0');
    const tx: FinancialTransaction = {
      ...input,
      id: existing?.id ?? generateId('tx'),
      receiptNumber: existing?.receiptNumber ?? input.receiptNumber ?? `${prefix}-${year}-${seq}`,
      amount: Number(input.amount) || 0,
      description: input.description.trim(),
      recordedBy: existing?.recordedBy ?? currentUser?.fullName ?? 'النظام',
      createdAt: existing?.createdAt ?? now,
    };
    await putRecord('transactions', tx);
    await logAction(
      existing ? 'تعديل' : 'إضافة',
      'الحسابات',
      `${tx.type === 'income' ? 'إيراد' : 'مصروف'} بقيمة ${tx.amount} (${tx.category}) — ${tx.receiptNumber}`
    );
    await refresh();
    notify('success', existing ? 'تم تعديل العملية المالية.' : 'تم تسجيل العملية المالية بنجاح.');
    return tx;
  };

  const deleteTransaction = async (id: string) => {
    const target = snapshot.transactions.find((t) => t.id === id);
    await deleteRecord('transactions', id);
    if (target) {
      await logAction('حذف', 'الحسابات', `حذف عملية مالية ${target.receiptNumber} (${target.amount})`);
    }
    await refresh();
    notify('success', 'تم حذف العملية المالية.');
  };

  // Tasks
  const saveTask: AppContextValue['saveTask'] = async (input) => {
    const now = new Date().toISOString();
    const existing = input.id ? snapshot.tasks.find((t) => t.id === input.id) : undefined;
    const task: TaskItem = {
      ...input,
      id: existing?.id ?? generateId('task'),
      title: input.title.trim(),
      createdAt: existing?.createdAt ?? now,
      updatedAt: now,
    };
    await putRecord('tasks', task);
    await logAction(
      existing ? 'تعديل' : 'إضافة',
      'المهام',
      `${existing ? 'تحديث' : 'إضافة'} مهمة: ${task.title}`
    );
    await refresh();
    notify('success', existing ? 'تم تحديث المهمة.' : 'تمت إضافة المهمة.');
    return task;
  };

  const deleteTask = async (id: string) => {
    const target = snapshot.tasks.find((t) => t.id === id);
    await deleteRecord('tasks', id);
    if (target) {
      await logAction('حذف', 'المهام', `حذف المهمة: ${target.title}`);
    }
    await refresh();
    notify('success', 'تم حذف المهمة.');
  };

  // Users
  const saveUser: AppContextValue['saveUser'] = async (input) => {
    const cleanUsername = input.username.trim().toLowerCase();
    if (!cleanUsername) {
      return { ok: false, error: 'اسم المستخدم مطلوب.' };
    }
    const existing = input.id ? snapshot.users.find((u) => u.id === input.id) : undefined;
    const duplicate = snapshot.users.find(
      (u) => u.username.toLowerCase() === cleanUsername && u.id !== existing?.id
    );
    if (duplicate) {
      return { ok: false, error: 'اسم المستخدم مستخدم بالفعل.' };
    }

    let salt = existing?.salt ?? '';
    let passwordHash = existing?.passwordHash ?? '';
    if (!existing && !input.newPassword) {
      return { ok: false, error: 'كلمة المرور مطلوبة عند إنشاء مستخدم جديد.' };
    }
    if (input.newPassword && input.newPassword.trim()) {
      salt = generateSalt();
      passwordHash = await hashPassword(input.newPassword.trim(), salt);
    }

    const user: User = {
      id: existing?.id ?? generateId('usr'),
      username: cleanUsername,
      fullName: input.fullName.trim(),
      title: input.title.trim(),
      role: input.role,
      active: input.active,
      permissions: input.permissions,
      salt,
      passwordHash,
      mustChangePassword: input.mustChangePassword ?? existing?.mustChangePassword ?? false,
      createdAt: existing?.createdAt ?? new Date().toISOString(),
      lastLoginAt: existing?.lastLoginAt,
    };

    await putRecord('users', user);
    await logAction(
      existing ? 'صلاحيات' : 'إضافة',
      'المستخدمون',
      `${existing ? 'تحديث بيانات وصلاحيات' : 'إضافة'} المستخدم: ${user.fullName} (${user.username})`
    );
    await refresh();
    notify('success', existing ? 'تم تحديث المستخدم وصلاحياته.' : 'تم إنشاء المستخدم بنجاح.');
    return { ok: true };
  };

  const deleteUser = async (id: string) => {
    if (id === currentUser?.id) {
      return { ok: false, error: 'لا يمكنك حذف حسابك أثناء تسجيل الدخول به.' };
    }
    const admins = snapshot.users.filter((u) => u.role === 'admin' && u.active);
    const target = snapshot.users.find((u) => u.id === id);
    if (target?.role === 'admin' && admins.length <= 1) {
      return { ok: false, error: 'يجب الإبقاء على مدير نظام واحد على الأقل.' };
    }
    await deleteRecord('users', id);
    if (target) {
      await logAction('حذف', 'المستخدمون', `حذف المستخدم: ${target.fullName}`);
    }
    await refresh();
    notify('success', 'تم حذف المستخدم.');
    return { ok: true };
  };

  // Settings & Backup
  const saveSettings = async (next: Partial<OfficeSettings>) => {
    const merged: OfficeSettings = { ...snapshot.settings, ...next, id: 'default' };
    await putRecord('settings', merged);
    await logAction('تعديل', 'الإعدادات', 'تحديث إعدادات المكتب العامة');
    await refresh();
    notify('success', 'تم حفظ الإعدادات بنجاح.');
  };

  const createBackup = async () => {
    const payload = await exportFullBackup(currentUser?.fullName ?? 'النظام');
    const merged: OfficeSettings = {
      ...snapshot.settings,
      lastBackupAt: payload.exportedAt,
      id: 'default',
    };
    await putRecord('settings', merged);
    await logAction('نسخ احتياطي', 'النظام', `إنشاء نسخة احتياطية كاملة (${payload.data.clients.length} عميل، ${payload.data.cases.length} قضية)`);
    await refresh();
    return payload;
  };

  const restoreBackup = async (payload: BackupPayload) => {
    await restoreFullBackup(payload);
    await logAction('استعادة', 'النظام', `استعادة نسخة احتياطية بتاريخ ${payload.exportedAt}`);
    await refresh();
    notify('success', 'تمت استعادة البيانات بنجاح والتحقق من سلامتها.');
  };

  const loadDemo = async () => {
    await loadOptionalDemoData();
    await logAction('إضافة', 'النظام', 'تحميل بيانات تجريبية منفصلة للاختبار');
    await refresh();
    notify('info', 'تم تحميل بيانات تجريبية للاختبار. يمكنك حذفها في أي وقت من الإعدادات.');
  };

  const clearData = async () => {
    await clearBusinessData(true);
    await logAction('حذف', 'النظام', 'مسح بيانات العمل (العملاء/القضايا/الجلسات/الحسابات/المستندات)');
    await refresh();
    notify('success', 'تم تفريغ سجلات العمل مع الاحتفاظ بالمستخدمين والإعدادات.');
  };

  return (
    <AppContext.Provider
      value={{
        ready,
        currentUser,
        users: snapshot.users,
        clients: snapshot.clients,
        cases: snapshot.cases,
        caseEvents: snapshot.caseEvents,
        hearings: snapshot.hearings,
        documents: snapshot.documents,
        feeAgreements: snapshot.feeAgreements,
        transactions: snapshot.transactions,
        tasks: snapshot.tasks,
        auditLogs: snapshot.auditLogs,
        settings: snapshot.settings,
        refresh,
        notify,
        hasPermission,
        login,
        logout,
        changeOwnPassword,
        logAction,
        saveClient,
        deleteClient,
        saveCase,
        deleteCase,
        saveCaseEvent,
        deleteCaseEvent,
        saveHearing,
        deleteHearing,
        saveDocument,
        getDocumentFileDataUrl,
        deleteDocument,
        saveFeeAgreement,
        deleteFeeAgreement,
        saveTransaction,
        deleteTransaction,
        saveTask,
        deleteTask,
        saveUser,
        deleteUser,
        saveSettings,
        createBackup,
        restoreBackup,
        loadDemo,
        clearData,
      }}
    >
      {children}
      <ToastContainer
        toasts={toasts}
        onDismiss={(id) => setToasts((prev) => prev.filter((t) => t.id !== id))}
      />
    </AppContext.Provider>
  );
};

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
