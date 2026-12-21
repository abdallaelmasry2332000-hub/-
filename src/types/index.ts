export type UserRole =
  | 'admin'
  | 'lawyer'
  | 'accountant'
  | 'staff'
  | 'readonly';

export type PermissionKey =
  | 'clients_view'
  | 'clients_add'
  | 'clients_edit'
  | 'clients_delete'
  | 'cases_view'
  | 'cases_add'
  | 'cases_edit'
  | 'cases_delete'
  | 'hearings_manage'
  | 'documents_manage'
  | 'finance_view'
  | 'finance_add'
  | 'tasks_manage'
  | 'reports_view'
  | 'backup_manage'
  | 'users_manage'
  | 'settings_manage';

export type PermissionsMap = Record<PermissionKey, boolean>;

export interface User {
  id: string;
  username: string;
  fullName: string;
  title: string;
  role: UserRole;
  passwordHash: string;
  salt: string;
  active: boolean;
  mustChangePassword: boolean;
  permissions: PermissionsMap;
  createdAt: string;
  lastLoginAt?: string;
}

export interface Client {
  id: string;
  code: string; // رقم تعريفي تلقائي
  fullName: string;
  nationalId: string;
  phone: string;
  phoneSecondary?: string;
  address: string;
  governorate: string;
  occupation?: string;
  email?: string;
  notes?: string;
  avatarDataUrl?: string;
  registeredAt: string;
  createdAt: string;
  updatedAt: string;
}

export type CaseType =
  | 'جنح'
  | 'جنايات'
  | 'جنح مستأنفة'
  | 'جنايات مستأنفة'
  | 'مدني'
  | 'مدني مستأنف'
  | 'أسرة'
  | 'أحوال شخصية'
  | 'عمال'
  | 'تجاري'
  | 'إداري'
  | 'مجلس دولة'
  | 'تنفيذ'
  | 'نقض'
  | 'قضايا أخرى';

export type CaseStatus =
  | 'جديدة'
  | 'متداولة'
  | 'مؤجلة'
  | 'محجوزة للحكم'
  | 'صدر بها حكم'
  | 'تم الاستئناف'
  | 'تم الطعن بالنقض'
  | 'تم التنفيذ'
  | 'منتهية'
  | 'محفوظة بالأرشيف';

export interface CaseRecord {
  id: string;
  internalNumber: string;
  courtCaseNumber: string;
  year: string;
  clientId: string;
  clientRole: string; // صفة الموكل: مدعي / مدعى عليه / مجني عليه / متهم ...
  opponents: string; // الخصم أو الخصوم
  caseType: CaseType;
  status: CaseStatus;
  court: string;
  circuit: string; // الدائرة
  prosecution?: string; // النيابة المختصة
  policeReportNumber?: string; // رقم المحضر
  registryNumber?: string; // رقم الحصر
  totalNumber?: string; // رقم الكلي
  lawyerName: string;
  filingDate: string; // تاريخ قيد القضية
  startDate: string; // تاريخ بداية العمل عليها
  agreedFee?: number;
  summary?: string;
  createdAt: string;
  updatedAt: string;
}

export type CaseEventKind =
  | 'procedure'
  | 'decision'
  | 'memo'
  | 'note'
  | 'hearing'
  | 'filing'
  | 'judgment';

export interface CaseEvent {
  id: string;
  caseId: string;
  kind: CaseEventKind;
  title: string;
  content: string;
  date: string;
  authorName: string;
  createdAt: string;
}

export interface Hearing {
  id: string;
  caseId: string;
  clientId: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:mm
  court: string;
  circuit: string;
  lawyerName: string;
  preNotes?: string;
  decision?: string;
  nextHearingDate?: string;
  completed: boolean;
  createdAt: string;
  updatedAt: string;
}

export type DocumentCategory =
  | 'بطاقة رقم قومي'
  | 'توكيل'
  | 'صحيفة دعوى'
  | 'محضر شرطة'
  | 'محضر تحقيق'
  | 'تقرير طب شرعي'
  | 'تقرير طبي'
  | 'حكم'
  | 'مذكرة'
  | 'إعلان'
  | 'عقد'
  | 'مستندات أخرى';

export interface DocumentMeta {
  id: string;
  title: string;
  description?: string;
  category: DocumentCategory;
  clientId?: string;
  caseId?: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  uploadedBy: string;
  createdAt: string;
}

export interface DocumentFileBlob {
  id: string;
  dataUrl: string;
}

export type TransactionType = 'income' | 'expense';

export type IncomeCategory =
  | 'أتعاب قضايا'
  | 'مقدم أتعاب'
  | 'دفعات مستلمة'
  | 'استشارات قانونية'
  | 'أتعاب إجراءات'
  | 'إيرادات أخرى';

export type ExpenseCategory =
  | 'إيجار المكتب'
  | 'كهرباء ومياه وإنترنت'
  | 'انتقالات'
  | 'رسوم قضائية'
  | 'مصروفات قضايا'
  | 'رواتب'
  | 'مصروفات إدارية'
  | 'مصروفات أخرى';

export type PaymentMethod = 'نقدي' | 'تحويل بنكي' | 'شيك' | 'إنستاباي' | 'فودافون كاش';

export interface FinancialTransaction {
  id: string;
  receiptNumber: string;
  type: TransactionType;
  category: IncomeCategory | ExpenseCategory;
  amount: number;
  date: string; // YYYY-MM-DD
  paymentMethod: PaymentMethod;
  description: string;
  clientId?: string;
  caseId?: string;
  recordedBy: string;
  createdAt: string;
}

export interface FeeAgreement {
  id: string;
  clientId: string;
  caseId?: string;
  title: string;
  totalAmount: number;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export type TaskPriority = 'عاجل' | 'مرتفع' | 'متوسط' | 'منخفض';
export type TaskStatus = 'جديدة' | 'قيد التنفيذ' | 'مكتملة' | 'متأخرة';

export interface TaskItem {
  id: string;
  title: string;
  description?: string;
  caseId?: string;
  clientId?: string;
  assigneeName: string;
  startDate: string;
  dueDate: string;
  priority: TaskPriority;
  status: TaskStatus;
  createdAt: string;
  updatedAt: string;
}

export interface AuditLog {
  id: string;
  userId: string;
  username: string;
  userFullName: string;
  action: 'إضافة' | 'تعديل' | 'حذف' | 'دخول' | 'خروج' | 'نسخ احتياطي' | 'استعادة' | 'صلاحيات' | 'طباعة';
  entity: string;
  details: string;
  timestamp: string;
}

export interface OfficeSettings {
  id: 'default';
  officeName: string;
  advisorName: string;
  advisorTitle: string;
  tagline: string;
  address: string;
  phone: string;
  email: string;
  logoDataUrl?: string;
  currency: string;
  dateFormat: 'ar-EG' | 'iso';
  alertDays: number[]; // [7, 3, 1, 0]
  autoBackupEnabled: boolean;
  autoBackupIntervalDays: number;
  lastBackupAt?: string;
  lastAutoBackupAt?: string;
  printFooter: string;
  isDemoDataLoaded?: boolean;
}

export interface BackupPayload {
  app: 'elmasry-law-office';
  version: number;
  exportedAt: string;
  exportedBy: string;
  checksum: string;
  data: {
    users: User[];
    clients: Client[];
    cases: CaseRecord[];
    caseEvents: CaseEvent[];
    hearings: Hearing[];
    documents: DocumentMeta[];
    documentFiles: DocumentFileBlob[];
    feeAgreements: FeeAgreement[];
    transactions: FinancialTransaction[];
    tasks: TaskItem[];
    auditLogs: AuditLog[];
    settings: OfficeSettings[];
  };
}

export type AppPage =
  | 'dashboard'
  | 'clients'
  | 'cases'
  | 'hearings'
  | 'documents'
  | 'finance'
  | 'tasks'
  | 'reports'
  | 'backup'
  | 'desktop'
  | 'users'
  | 'settings';
