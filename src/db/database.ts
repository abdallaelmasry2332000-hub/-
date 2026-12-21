import { IDBPDatabase, openDB } from 'idb';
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
  TaskItem,
  User,
} from '../types';
import { DEFAULT_SETTINGS, getDefaultPermissionsForRole } from '../utils/constants';
import { computeChecksum, generateSalt, hashPassword } from '../utils/crypto';

const DB_NAME = 'elmasry-law-office-db';
const DB_VERSION = 1;

export type StoreName =
  | 'users'
  | 'clients'
  | 'cases'
  | 'caseEvents'
  | 'hearings'
  | 'documents'
  | 'documentFiles'
  | 'feeAgreements'
  | 'transactions'
  | 'tasks'
  | 'auditLogs'
  | 'settings';

export const ALL_STORES: StoreName[] = [
  'users',
  'clients',
  'cases',
  'caseEvents',
  'hearings',
  'documents',
  'documentFiles',
  'feeAgreements',
  'transactions',
  'tasks',
  'auditLogs',
  'settings',
];

let dbPromise: Promise<IDBPDatabase> | null = null;

export function getDB(): Promise<IDBPDatabase> {
  if (!dbPromise) {
    dbPromise = openDB(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('users')) {
          db.createObjectStore('users', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('clients')) {
          db.createObjectStore('clients', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('cases')) {
          db.createObjectStore('cases', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('caseEvents')) {
          db.createObjectStore('caseEvents', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('hearings')) {
          db.createObjectStore('hearings', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('documents')) {
          db.createObjectStore('documents', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('documentFiles')) {
          db.createObjectStore('documentFiles', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('feeAgreements')) {
          db.createObjectStore('feeAgreements', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('transactions')) {
          db.createObjectStore('transactions', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('tasks')) {
          db.createObjectStore('tasks', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('auditLogs')) {
          db.createObjectStore('auditLogs', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('settings')) {
          db.createObjectStore('settings', { keyPath: 'id' });
        }
      },
    });
  }
  return dbPromise;
}

export async function ensureSeeded(): Promise<void> {
  const db = await getDB();

  const users = (await db.getAll('users')) as User[];
  if (users.length === 0) {
    const salt = generateSalt();
    const passwordHash = await hashPassword('123456', salt);
    const defaultAdmin: User = {
      id: 'user_admin',
      username: 'admin',
      fullName: 'المستشار عبدالله مصطفى المصري',
      title: 'مدير المكتب — محامٍ ومستشار قانوني',
      role: 'admin',
      passwordHash,
      salt,
      active: true,
      mustChangePassword: true,
      permissions: getDefaultPermissionsForRole('admin'),
      createdAt: new Date().toISOString(),
    };
    await db.put('users', defaultAdmin);
  }

  const settings = (await db.get('settings', 'default')) as OfficeSettings | undefined;
  if (!settings) {
    await db.put('settings', DEFAULT_SETTINGS);
  }
}

export async function getAllRecords<T>(store: StoreName): Promise<T[]> {
  const db = await getDB();
  return (await db.getAll(store)) as T[];
}

export async function getRecord<T>(store: StoreName, id: string): Promise<T | undefined> {
  const db = await getDB();
  return (await db.get(store, id)) as T | undefined;
}

export async function putRecord<T>(store: StoreName, value: T): Promise<void> {
  const db = await getDB();
  await db.put(store, value);
}

export async function deleteRecord(store: StoreName, id: string): Promise<void> {
  const db = await getDB();
  await db.delete(store, id);
}

export interface FullSnapshot {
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
}

export async function loadSnapshot(): Promise<FullSnapshot> {
  await ensureSeeded();
  const db = await getDB();
  const [
    users,
    clients,
    cases,
    caseEvents,
    hearings,
    documents,
    feeAgreements,
    transactions,
    tasks,
    auditLogs,
    settingsList,
  ] = await Promise.all([
    db.getAll('users') as Promise<User[]>,
    db.getAll('clients') as Promise<Client[]>,
    db.getAll('cases') as Promise<CaseRecord[]>,
    db.getAll('caseEvents') as Promise<CaseEvent[]>,
    db.getAll('hearings') as Promise<Hearing[]>,
    db.getAll('documents') as Promise<DocumentMeta[]>,
    db.getAll('feeAgreements') as Promise<FeeAgreement[]>,
    db.getAll('transactions') as Promise<FinancialTransaction[]>,
    db.getAll('tasks') as Promise<TaskItem[]>,
    db.getAll('auditLogs') as Promise<AuditLog[]>,
    db.getAll('settings') as Promise<OfficeSettings[]>,
  ]);

  const settings = settingsList.find((s) => s.id === 'default') ?? DEFAULT_SETTINGS;

  return {
    users,
    clients,
    cases,
    caseEvents,
    hearings,
    documents,
    feeAgreements,
    transactions,
    tasks,
    auditLogs: auditLogs.sort((a, b) => b.timestamp.localeCompare(a.timestamp)),
    settings,
  };
}

export async function exportFullBackup(exportedBy: string): Promise<BackupPayload> {
  const db = await getDB();
  const data = {
    users: (await db.getAll('users')) as User[],
    clients: (await db.getAll('clients')) as Client[],
    cases: (await db.getAll('cases')) as CaseRecord[],
    caseEvents: (await db.getAll('caseEvents')) as CaseEvent[],
    hearings: (await db.getAll('hearings')) as Hearing[],
    documents: (await db.getAll('documents')) as DocumentMeta[],
    documentFiles: (await db.getAll('documentFiles')) as DocumentFileBlob[],
    feeAgreements: (await db.getAll('feeAgreements')) as FeeAgreement[],
    transactions: (await db.getAll('transactions')) as FinancialTransaction[],
    tasks: (await db.getAll('tasks')) as TaskItem[],
    auditLogs: (await db.getAll('auditLogs')) as AuditLog[],
    settings: (await db.getAll('settings')) as OfficeSettings[],
  };

  const checksum = await computeChecksum(JSON.stringify(data));
  return {
    app: 'elmasry-law-office',
    version: 1,
    exportedAt: new Date().toISOString(),
    exportedBy,
    checksum,
    data,
  };
}

export interface BackupValidationResult {
  valid: boolean;
  error?: string;
  payload?: BackupPayload;
  counts?: {
    clients: number;
    cases: number;
    hearings: number;
    documents: number;
    transactions: number;
    tasks: number;
    users: number;
  };
}

export async function validateBackupJson(rawText: string): Promise<BackupValidationResult> {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { valid: false, error: 'الملف المرفوع ليس ملف JSON صالحاً.' };
  }

  if (!parsed || typeof parsed !== 'object') {
    return { valid: false, error: 'بنية ملف النسخة الاحتياطية غير صحيحة.' };
  }

  const candidate = parsed as Partial<BackupPayload>;
  if (candidate.app !== 'elmasry-law-office' || !candidate.data || typeof candidate.data !== 'object') {
    return { valid: false, error: 'هذا الملف ليس نسخة احتياطية خاصة بنظام مكتب المصري للمحاماة.' };
  }

  const requiredArrays: (keyof BackupPayload['data'])[] = [
    'users',
    'clients',
    'cases',
    'caseEvents',
    'hearings',
    'documents',
    'documentFiles',
    'feeAgreements',
    'transactions',
    'tasks',
    'auditLogs',
    'settings',
  ];

  for (const key of requiredArrays) {
    if (!Array.isArray(candidate.data[key])) {
      return { valid: false, error: `ملف النسخة الاحتياطية غير مكتمل (القسم المفقود: ${key}).` };
    }
  }

  if (candidate.data.users.length === 0) {
    return { valid: false, error: 'النسخة الاحتياطية لا تحتوي على أي مستخدمين، تم إلغاء الاستعادة لحماية الدخول.' };
  }

  const computed = await computeChecksum(JSON.stringify(candidate.data));
  if (candidate.checksum && candidate.checksum !== computed) {
    return {
      valid: false,
      error: 'فشل التحقق من سلامة الملف (Checksum mismatch) — قد يكون الملف تالفاً أو تم تعديله يدوياً.',
    };
  }

  const d = candidate.data;
  return {
    valid: true,
    payload: candidate as BackupPayload,
    counts: {
      clients: d.clients.length,
      cases: d.cases.length,
      hearings: d.hearings.length,
      documents: d.documents.length,
      transactions: d.transactions.length,
      tasks: d.tasks.length,
      users: d.users.length,
    },
  };
}

/**
 * Atomically restores a validated backup payload inside a single readwrite IndexedDB transaction.
 * Existing data is never cleared unless validation passed and all puts succeed within the same tx.
 */
export async function restoreFullBackup(payload: BackupPayload): Promise<void> {
  const db = await getDB();
  const tx = db.transaction(ALL_STORES, 'readwrite');
  try {
    for (const storeName of ALL_STORES) {
      const store = tx.objectStore(storeName);
      await store.clear();
      const rows = payload.data[storeName] ?? [];
      for (const item of rows) {
        await store.put(item);
      }
    }
    await tx.done;
  } catch (err) {
    try {
      tx.abort();
    } catch {
      // ignore if already aborted
    }
    throw err;
  }
}

export async function clearBusinessData(keepSettings = true): Promise<void> {
  const db = await getDB();
  const businessStores: StoreName[] = [
    'clients',
    'cases',
    'caseEvents',
    'hearings',
    'documents',
    'documentFiles',
    'feeAgreements',
    'transactions',
    'tasks',
  ];
  const tx = db.transaction([...businessStores, 'settings'], 'readwrite');
  for (const store of businessStores) {
    await tx.objectStore(store).clear();
  }
  if (keepSettings) {
    const current = (await tx.objectStore('settings').get('default')) as OfficeSettings | undefined;
    if (current) {
      await tx.objectStore('settings').put({ ...current, isDemoDataLoaded: false });
    }
  }
  await tx.done;
}
