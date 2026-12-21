import {
  CaseStatus,
  CaseType,
  DocumentCategory,
  ExpenseCategory,
  IncomeCategory,
  OfficeSettings,
  PaymentMethod,
  PermissionKey,
  PermissionsMap,
  TaskPriority,
  TaskStatus,
  UserRole,
} from '../types';

export const DEFAULT_CREST_URL = '/src/assets/images/law_crest_emblem_1797888718708.jpg';
export const LOGIN_BACKDROP_URL = '/src/assets/images/login_law_backdrop_1797888718525.jpg';

export const CASE_TYPES: CaseType[] = [
  'جنح',
  'جنايات',
  'جنح مستأنفة',
  'جنايات مستأنفة',
  'مدني',
  'مدني مستأنف',
  'أسرة',
  'أحوال شخصية',
  'عمال',
  'تجاري',
  'إداري',
  'مجلس دولة',
  'تنفيذ',
  'نقض',
  'قضايا أخرى',
];

export const CASE_STATUSES: CaseStatus[] = [
  'جديدة',
  'متداولة',
  'مؤجلة',
  'محجوزة للحكم',
  'صدر بها حكم',
  'تم الاستئناف',
  'تم الطعن بالنقض',
  'تم التنفيذ',
  'منتهية',
  'محفوظة بالأرشيف',
];

export const ACTIVE_CASE_STATUSES: CaseStatus[] = [
  'جديدة',
  'متداولة',
  'مؤجلة',
  'محجوزة للحكم',
  'تم الاستئناف',
  'تم الطعن بالنقض',
];

export const CLIENT_ROLES: string[] = [
  'مدعي',
  'مدعى عليه',
  'مجني عليه',
  'متهم',
  'مستأنف',
  'مستأنف ضده',
  'طاعن',
  'مطعون ضده',
  'طالب تنفيذ',
  'منفذ ضده',
  'شاكي',
  'مشكو في حقه',
  'مقدم طلب',
];

export const EGYPTIAN_GOVERNORATES: string[] = [
  'القاهرة',
  'الجيزة',
  'الإسكندرية',
  'القليوبية',
  'الدقهلية',
  'الشرقية',
  'الغربية',
  'المنوفية',
  'البحيرة',
  'كفر الشيخ',
  'دمياط',
  'بورسعيد',
  'الإسماعيلية',
  'السويس',
  'الفيوم',
  'بني سويف',
  'المنيا',
  'أسيوط',
  'سوهاج',
  'قنا',
  'الأقصر',
  'أسوان',
  'البحر الأحمر',
  'الوادي الجديد',
  'مطروح',
  'شمال سيناء',
  'جنوب سيناء',
];

export const DOCUMENT_CATEGORIES: DocumentCategory[] = [
  'بطاقة رقم قومي',
  'توكيل',
  'صحيفة دعوى',
  'محضر شرطة',
  'محضر تحقيق',
  'تقرير طب شرعي',
  'تقرير طبي',
  'حكم',
  'مذكرة',
  'إعلان',
  'عقد',
  'مستندات أخرى',
];

export const INCOME_CATEGORIES: IncomeCategory[] = [
  'أتعاب قضايا',
  'مقدم أتعاب',
  'دفعات مستلمة',
  'استشارات قانونية',
  'أتعاب إجراءات',
  'إيرادات أخرى',
];

export const EXPENSE_CATEGORIES: ExpenseCategory[] = [
  'إيجار المكتب',
  'كهرباء ومياه وإنترنت',
  'انتقالات',
  'رسوم قضائية',
  'مصروفات قضايا',
  'رواتب',
  'مصروفات إدارية',
  'مصروفات أخرى',
];

export const PAYMENT_METHODS: PaymentMethod[] = [
  'نقدي',
  'تحويل بنكي',
  'شيك',
  'إنستاباي',
  'فودافون كاش',
];

export const TASK_PRIORITIES: TaskPriority[] = ['عاجل', 'مرتفع', 'متوسط', 'منخفض'];
export const TASK_STATUSES: TaskStatus[] = ['جديدة', 'قيد التنفيذ', 'مكتملة', 'متأخرة'];

export const USER_ROLE_LABELS: Record<UserRole, string> = {
  admin: 'مدير النظام',
  lawyer: 'محامٍ',
  accountant: 'محاسب',
  staff: 'موظف إداري',
  readonly: 'مستخدم للقراءة فقط',
};

export const PERMISSION_LABELS: Record<PermissionKey, string> = {
  clients_view: 'عرض العملاء',
  clients_add: 'إضافة العملاء',
  clients_edit: 'تعديل العملاء',
  clients_delete: 'حذف العملاء',
  cases_view: 'عرض القضايا',
  cases_add: 'إضافة القضايا',
  cases_edit: 'تعديل القضايا',
  cases_delete: 'حذف القضايا',
  hearings_manage: 'إدارة الجلسات والتقويم',
  documents_manage: 'إدارة المستندات والأرشيف',
  finance_view: 'الاطلاع على الحسابات',
  finance_add: 'تسجيل المدفوعات والمصروفات',
  tasks_manage: 'إدارة المهام والتذكيرات',
  reports_view: 'الاطلاع على التقارير',
  backup_manage: 'إدارة النسخ الاحتياطي',
  users_manage: 'إدارة المستخدمين والصلاحيات',
  settings_manage: 'إدارة الإعدادات العامة',
};

export const ALL_PERMISSIONS: PermissionKey[] = Object.keys(PERMISSION_LABELS) as PermissionKey[];

export function getDefaultPermissionsForRole(role: UserRole): PermissionsMap {
  const none: PermissionsMap = {
    clients_view: false,
    clients_add: false,
    clients_edit: false,
    clients_delete: false,
    cases_view: false,
    cases_add: false,
    cases_edit: false,
    cases_delete: false,
    hearings_manage: false,
    documents_manage: false,
    finance_view: false,
    finance_add: false,
    tasks_manage: false,
    reports_view: false,
    backup_manage: false,
    users_manage: false,
    settings_manage: false,
  };

  if (role === 'admin') {
    return Object.fromEntries(ALL_PERMISSIONS.map((k) => [k, true])) as PermissionsMap;
  }
  if (role === 'lawyer') {
    return {
      ...none,
      clients_view: true,
      clients_add: true,
      clients_edit: true,
      cases_view: true,
      cases_add: true,
      cases_edit: true,
      hearings_manage: true,
      documents_manage: true,
      tasks_manage: true,
      reports_view: true,
    };
  }
  if (role === 'accountant') {
    return {
      ...none,
      clients_view: true,
      cases_view: true,
      finance_view: true,
      finance_add: true,
      reports_view: true,
    };
  }
  if (role === 'staff') {
    return {
      ...none,
      clients_view: true,
      clients_add: true,
      cases_view: true,
      hearings_manage: true,
      documents_manage: true,
      tasks_manage: true,
    };
  }
  return {
    ...none,
    clients_view: true,
    cases_view: true,
    reports_view: true,
  };
}

export const DEFAULT_SETTINGS: OfficeSettings = {
  id: 'default',
  officeName: 'مكتب المصري للمحاماة',
  advisorName: 'المستشار عبدالله مصطفى المصري',
  advisorTitle: 'محامٍ ومستشار قانوني',
  tagline: 'منظومة متكاملة لإدارة ملفات العملاء، تنبيهات الجلسات، الحسابات، والتقارير والنسخ الاحتياطي السريع.',
  address: 'جمهورية مصر العربية',
  phone: '',
  email: '',
  logoDataUrl: DEFAULT_CREST_URL,
  currency: 'EGP',
  dateFormat: 'ar-EG',
  alertDays: [7, 3, 1, 0],
  autoBackupEnabled: false,
  autoBackupIntervalDays: 7,
  printFooter: 'مكتب المصري للمحاماة — وثيقة رسمية صادرة من نظام الإدارة القانونية',
  isDemoDataLoaded: false,
};

export const CASE_STATUS_TEXT_COLOR: Record<CaseStatus, string> = {
  'جديدة': 'text-sky-300',
  'متداولة': 'text-emerald-300',
  'مؤجلة': 'text-amber-300',
  'محجوزة للحكم': 'text-orange-300',
  'صدر بها حكم': 'text-yellow-200',
  'تم الاستئناف': 'text-cyan-300',
  'تم الطعن بالنقض': 'text-indigo-300',
  'تم التنفيذ': 'text-emerald-200',
  'منتهية': 'text-slate-400',
  'محفوظة بالأرشيف': 'text-slate-500',
};

export const PRIORITY_TEXT_COLOR: Record<TaskPriority, string> = {
  'عاجل': 'text-rose-400',
  'مرتفع': 'text-orange-400',
  'متوسط': 'text-amber-300',
  'منخفض': 'text-slate-400',
};

export const TASK_STATUS_TEXT_COLOR: Record<TaskStatus, string> = {
  'جديدة': 'text-sky-300',
  'قيد التنفيذ': 'text-amber-300',
  'مكتملة': 'text-emerald-300',
  'متأخرة': 'text-rose-400',
};

export const ALLOWED_DOC_EXTENSIONS = ['pdf', 'jpg', 'jpeg', 'png', 'docx'];
export const MAX_DOC_SIZE_BYTES = 12 * 1024 * 1024; // 12MB per file in IndexedDB
