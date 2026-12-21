import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  Info,
  Scale,
  WifiOff,
  X,
  XCircle,
} from 'lucide-react';
import { usePWAInstall } from '../../hooks/usePWAInstall';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';
import { DEFAULT_CREST_URL } from '../../utils/constants';
import { OfficeSettings } from '../../types';

export const BrandCrest: React.FC<{
  logoUrl?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  className?: string;
}> = ({ logoUrl, size = 'md', className = '' }) => {
  const [imgError, setImgError] = useState(false);
  const dim = {
    sm: 'h-9 w-9',
    md: 'h-12 w-12',
    lg: 'h-20 w-20',
    xl: 'h-24 w-24',
  }[size];

  const src = logoUrl || DEFAULT_CREST_URL;

  if (imgError) {
    return (
      <div
        className={`${dim} ${className} flex shrink-0 items-center justify-center rounded-full border border-[#d99b26]/50 bg-[#0b1220] text-[#ebb13f]`}
      >
        <Scale className="h-1/2 w-1/2" />
      </div>
    );
  }

  return (
    <img
      src={src}
      alt="شعار مكتب المصري للمحاماة"
      referrerPolicy="no-referrer"
      onError={() => setImgError(true)}
      className={`${dim} ${className} shrink-0 rounded-full border border-[#d99b26]/40 object-cover bg-[#060b14]`}
    />
  );
};

export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  children: React.ReactNode;
}> = ({ open, onClose, title, subtitle, size = 'lg', children }) => {
  if (!open) return null;
  const maxW = {
    sm: 'max-w-md',
    md: 'max-w-xl',
    lg: 'max-w-2xl',
    xl: 'max-w-4xl',
    '2xl': 'max-w-6xl',
  }[size];

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`relative flex max-h-[92vh] w-full ${maxW} flex-col rounded-xl border border-[#1f2e4b] bg-[#0b1220] text-slate-100 shadow-2xl`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#192640] px-6 py-4">
          <div className="min-w-0">
            <h3 className="text-lg font-bold text-white">{title}</h3>
            {subtitle && <p className="mt-0.5 text-sm text-slate-400">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-slate-400 transition-colors hover:bg-[#16223a] hover:text-white focus-visible:outline-2 focus-visible:outline-[#d99b26]"
            aria-label="إغلاق"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="overflow-y-auto px-6 py-5">{children}</div>
      </div>
    </div>
  );
};

export const ConfirmDialog: React.FC<{
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
}> = ({ open, onClose, onConfirm, title, message, confirmLabel = 'تأكيد الحذف', danger = true }) => {
  if (!open) return null;
  return (
    <Modal open={open} onClose={onClose} title={title} size="sm">
      <div className="space-y-5">
        <div className="flex items-start gap-3 text-slate-300">
          <AlertTriangle className={`mt-0.5 h-5 w-5 shrink-0 ${danger ? 'text-rose-400' : 'text-amber-400'}`} />
          <p className="text-sm leading-7">{message}</p>
        </div>
        <div className="flex items-center justify-end gap-3 border-t border-[#192640] pt-4">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#243657] px-4 py-2 text-sm font-medium text-slate-300 transition-colors hover:bg-[#142036] hover:text-white whitespace-nowrap shrink-0"
          >
            إلغاء
          </button>
          <button
            type="button"
            onClick={() => {
              onConfirm();
              onClose();
            }}
            className={`rounded-lg px-4 py-2 text-sm font-semibold text-white transition-colors whitespace-nowrap shrink-0 ${
              danger
                ? 'bg-rose-600 hover:bg-rose-500'
                : 'bg-[#d97228] hover:bg-[#c05d18]'
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </Modal>
  );
};

export interface ToastMessage {
  id: string;
  kind: 'success' | 'error' | 'warning' | 'info';
  text: string;
}

export const ToastContainer: React.FC<{
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}> = ({ toasts, onDismiss }) => {
  if (toasts.length === 0) return null;
  return (
    <div className="no-print fixed bottom-5 left-5 z-[60] flex max-w-md flex-col gap-2.5">
      {toasts.map((toast) => {
        const meta = {
          success: { icon: CheckCircle2, border: 'border-emerald-500/40', iconColor: 'text-emerald-400' },
          error: { icon: XCircle, border: 'border-rose-500/40', iconColor: 'text-rose-400' },
          warning: { icon: AlertTriangle, border: 'border-amber-500/40', iconColor: 'text-amber-400' },
          info: { icon: Info, border: 'border-[#d99b26]/40', iconColor: 'text-[#ebb13f]' },
        }[toast.kind];
        const Icon = meta.icon;
        return (
          <div
            key={toast.id}
            className={`flex items-start gap-3 rounded-lg border ${meta.border} bg-[#0e1729] px-4 py-3 text-sm text-slate-100 shadow-xl`}
            role="status"
          >
            <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${meta.iconColor}`} />
            <p className="flex-1 leading-6">{toast.text}</p>
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              className="text-slate-400 hover:text-white"
              aria-label="إغلاق التنبيه"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};

export const EmptyState: React.FC<{
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}> = ({ icon: Icon, title, description, actionLabel, onAction }) => (
  <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#1e2e4a] bg-[#0a111f] px-6 py-12 text-center">
    <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[#121e33] text-[#d99b26]">
      <Icon className="h-6 w-6" />
    </div>
    <h4 className="text-base font-semibold text-white">{title}</h4>
    <p className="mt-1 max-w-md text-sm text-slate-400">{description}</p>
    {actionLabel && onAction && (
      <button
        type="button"
        onClick={onAction}
        className="mt-5 rounded-lg bg-[#d97228] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#c05d18] whitespace-nowrap shrink-0"
      >
        {actionLabel}
      </button>
    )}
  </div>
);

export const StatTile: React.FC<{
  label: string;
  value: string | number;
  subtext?: string;
  tone?: 'default' | 'gold' | 'emerald' | 'amber' | 'rose';
  onClick?: () => void;
}> = ({ label, value, subtext, tone = 'default', onClick }) => {
  const valueTone = {
    default: 'text-white',
    gold: 'text-[#ebb13f]',
    emerald: 'text-emerald-300',
    amber: 'text-amber-300',
    rose: 'text-rose-400',
  }[tone];

  const interactiveClass = onClick
    ? 'cursor-pointer transition-colors hover:border-[#d99b26]/50 hover:bg-[#0f192d]'
    : '';

  return (
    <div
      onClick={onClick}
      className={`rounded-xl border border-[#1a2742] bg-[#0b1220] px-5 py-4 ${interactiveClass}`}
    >
      <p className="text-xs font-medium text-slate-400">{label}</p>
      <p className={`mt-2 text-2xl font-bold tabular-nums ${valueTone}`}>{value}</p>
      {subtext && <p className="mt-1 text-xs text-slate-500">{subtext}</p>}
    </div>
  );
};

export const PWAInstallButton: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`flex items-center gap-2 rounded-lg border border-[#d99b26]/50 bg-[#d99b26]/10 text-[#ebb13f] transition-colors hover:bg-[#d99b26]/20 whitespace-nowrap shrink-0 ${
          compact ? 'px-3 py-1.5 text-xs font-semibold' : 'px-4 py-2 text-sm font-semibold'
        }`}
      >
        <Download className="h-4 w-4" />
        تثبيت التطبيق
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className={`flex items-center gap-2 rounded-lg border border-[#d99b26]/40 text-[#ebb13f] transition-colors hover:bg-[#d99b26]/15 whitespace-nowrap shrink-0 ${
            compact ? 'px-3 py-1.5 text-xs font-medium' : 'px-4 py-2 text-sm font-medium'
          }`}
        >
          <Download className="h-4 w-4" />
          تثبيت على iOS
        </button>
        <Modal
          open={showIOSGuide}
          onClose={() => setShowIOSGuide(false)}
          title="تثبيت التطبيق على iPhone / iPad"
          size="sm"
        >
          <div className="space-y-3 text-sm leading-7 text-slate-300">
            <p>1. اضغط على زر <strong>مشاركة (Share)</strong> في شريط متصفح Safari.</p>
            <p>2. مرر للأسفل واختر <strong>إضافة إلى الشاشة الرئيسية (Add to Home Screen)</strong>.</p>
            <p>3. اضغط <strong>إضافة</strong> ليظهر تطبيق مكتب المصري للمحاماة على جهازك ويعمل دون إنترنت.</p>
          </div>
          <div className="mt-5 flex justify-end">
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="rounded-lg bg-[#d97228] px-4 py-2 text-sm font-semibold text-white hover:bg-[#c05d18]"
            >
              إغلاق
            </button>
          </div>
        </Modal>
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;
  return (
    <div className="no-print fixed bottom-4 right-4 z-50 flex items-center gap-2 rounded-lg border border-amber-500/50 bg-[#1a1408] px-3.5 py-2 text-xs font-semibold text-amber-200 shadow-lg">
      <WifiOff className="h-4 w-4 text-amber-400" />
      وضع عدم الاتصال — يتم العمل محلياً وحفظ البيانات على جهازك
    </div>
  );
};

export const PrintHeader: React.FC<{
  settings: OfficeSettings;
  title: string;
  subtitle?: string;
}> = ({ settings, title, subtitle }) => (
  <div className="print-only mb-6 hidden border-b-2 border-[#0f172a] pb-4 text-[#0f172a]">
    <div className="flex items-center justify-between gap-4">
      <div className="flex items-center gap-3">
        <img
          src={settings.logoDataUrl || DEFAULT_CREST_URL}
          alt={settings.officeName}
          className="h-14 w-14 rounded-full border border-amber-600/60 object-cover"
        />
        <div>
          <h1 className="text-xl font-bold text-slate-900">{settings.officeName}</h1>
          <p className="text-xs text-slate-600">
            {settings.advisorName} · {settings.advisorTitle}
          </p>
        </div>
      </div>
      <div className="text-left text-xs text-slate-600">
        {settings.phone && <p>{settings.phone}</p>}
        {settings.address && <p>{settings.address}</p>}
        <p>تاريخ الطباعة: {new Date().toLocaleDateString('ar-EG')}</p>
      </div>
    </div>
    <div className="mt-4 text-center">
      <h2 className="text-lg font-bold text-slate-900">{title}</h2>
      {subtitle && <p className="mt-0.5 text-xs text-slate-600">{subtitle}</p>}
    </div>
  </div>
);

export const inputClass =
  'w-full rounded-lg border border-[#22324f] bg-[#070d18] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 transition-colors focus:border-[#d99b26] focus:outline-none focus:ring-1 focus:ring-[#d99b26]/50';

export const labelClass = 'mb-1.5 block text-xs font-medium text-slate-300';

export const primaryBtnClass =
  'inline-flex items-center justify-center gap-2 rounded-lg bg-[#d97228] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#c05d18] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ebb13f] disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shrink-0';

export const goldBtnClass =
  'inline-flex items-center justify-center gap-2 rounded-lg bg-[#d99b26] px-4 py-2.5 text-sm font-bold text-[#060b14] transition-colors hover:bg-[#ebb13f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#ebb13f] disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shrink-0';

export const secondaryBtnClass =
  'inline-flex items-center justify-center gap-2 rounded-lg border border-[#243657] bg-[#0f182a] px-4 py-2.5 text-sm font-medium text-slate-200 transition-colors hover:border-[#374f7a] hover:bg-[#16233b] hover:text-white disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shrink-0';
