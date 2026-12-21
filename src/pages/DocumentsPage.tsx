import React, { useMemo, useState } from 'react';
import {
  Download,
  Eye,
  FileText,
  FolderArchive,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { useApp } from '../contexts/AppContext';
import { DocumentCategory, DocumentMeta } from '../types';
import {
  ALLOWED_DOC_EXTENSIONS,
  DOCUMENT_CATEGORIES,
  MAX_DOC_SIZE_BYTES,
} from '../utils/constants';
import {
  formatDate,
  formatFileSize,
  readFileAsDataUrl,
} from '../utils/format';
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

export const DocumentsPage: React.FC<{
  initialClientId?: string;
  initialCaseId?: string;
}> = ({ initialClientId, initialCaseId }) => {
  const {
    documents,
    clients,
    cases,
    settings,
    hasPermission,
    saveDocument,
    getDocumentFileDataUrl,
    deleteDocument,
    notify,
  } = useApp();

  const [query, setQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState<string>('');
  const [filterClient, setFilterClient] = useState<string>(initialClientId ?? '');
  const [filterCase, setFilterCase] = useState<string>(initialCaseId ?? '');

  const [uploadOpen, setUploadOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<DocumentCategory>('توكيل');
  const [clientId, setClientId] = useState(initialClientId ?? '');
  const [caseId, setCaseId] = useState(initialCaseId ?? '');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [formError, setFormError] = useState('');
  const [uploading, setUploading] = useState(false);

  const [previewDoc, setPreviewDoc] = useState<DocumentMeta | null>(null);
  const [previewDataUrl, setPreviewDataUrl] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<DocumentMeta | null>(null);

  const canManage = hasPermission('documents_manage');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return documents
      .filter((d) => {
        if (filterCategory && d.category !== filterCategory) return false;
        if (filterClient && d.clientId !== filterClient) return false;
        if (filterCase && d.caseId !== filterCase) return false;
        if (!q) return true;
        return (
          d.title.toLowerCase().includes(q) ||
          d.fileName.toLowerCase().includes(q) ||
          d.category.toLowerCase().includes(q) ||
          (d.description ?? '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [documents, query, filterCategory, filterClient, filterCase]);

  const openUpload = () => {
    setTitle('');
    setDescription('');
    setCategory('توكيل');
    setClientId(filterClient || '');
    setCaseId(filterCase || '');
    setSelectedFile(null);
    setFormError('');
    setUploadOpen(true);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormError('');
    const file = e.target.files?.[0];
    if (!file) return;
    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
    if (!ALLOWED_DOC_EXTENSIONS.includes(ext)) {
      setFormError(`امتداد غير مدعوم. الامتدادات المسموحة: ${ALLOWED_DOC_EXTENSIONS.join(', ').toUpperCase()}`);
      setSelectedFile(null);
      return;
    }
    if (file.size > MAX_DOC_SIZE_BYTES) {
      setFormError('حجم الملف يتجاوز الحد الأقصى (12 ميجابايت).');
      setSelectedFile(null);
      return;
    }
    setSelectedFile(file);
    if (!title.trim()) {
      setTitle(file.name.replace(/\.[^.]+$/, ''));
    }
  };

  const handleUploadSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!selectedFile) {
      setFormError('يرجى اختيار ملف لرفعه.');
      return;
    }
    if (!title.trim()) {
      setFormError('يرجى إدخال اسم المستند.');
      return;
    }
    setUploading(true);
    try {
      const dataUrl = await readFileAsDataUrl(selectedFile);
      await saveDocument(
        {
          title,
          description: description.trim() || undefined,
          category,
          clientId: clientId || undefined,
          caseId: caseId || undefined,
          fileName: selectedFile.name,
          mimeType: selectedFile.type || 'application/octet-stream',
          fileSize: selectedFile.size,
        },
        dataUrl
      );
      setUploadOpen(false);
    } catch {
      setFormError('حدث خطأ أثناء حفظ الملف في قاعدة البيانات المحلية.');
    } finally {
      setUploading(false);
    }
  };

  const handlePreview = async (doc: DocumentMeta) => {
    const url = await getDocumentFileDataUrl(doc.id);
    if (!url) {
      notify('error', 'تعذر العثور على محتوى الملف داخل الأرشيف.');
      return;
    }
    setPreviewDoc(doc);
    setPreviewDataUrl(url);
  };

  const handleDownload = async (doc: DocumentMeta) => {
    const url = await getDocumentFileDataUrl(doc.id);
    if (!url) {
      notify('error', 'تعذر تنزيل الملف.');
      return;
    }
    const a = document.createElement('a');
    a.href = url;
    a.download = doc.fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-bold text-white">المستندات والأرشيف الإلكتروني</h2>
          <p className="mt-1 text-sm text-slate-400">
            حفظ محلي دائم بصيغ PDF, JPG, JPEG, PNG, DOCX · إجمالي الملفات:{' '}
            <span className="font-bold text-white tabular-nums">{documents.length}</span>
          </p>
        </div>
        {canManage && (
          <button type="button" onClick={openUpload} className={goldBtnClass}>
            <Upload className="h-4 w-4" />
            رفع مستند جديد
          </button>
        )}
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#1a2742] bg-[#0b1220] p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="relative">
          <Search className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="بحث باسم المستند أو التصنيف..."
            className={`${inputClass} pr-10`}
          />
        </div>
        <select value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)} className={inputClass}>
          <option value="">كل التصنيفات</option>
          {DOCUMENT_CATEGORIES.map((c) => (
            <option key={c} value={c}>
              {c}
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
        <select value={filterCase} onChange={(e) => setFilterCase(e.target.value)} className={inputClass}>
          <option value="">كل القضايا</option>
          {cases.map((c) => (
            <option key={c.id} value={c.id}>
              {c.courtCaseNumber}/{c.year} ({c.caseType})
            </option>
          ))}
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={FolderArchive}
          title="الأرشيف خالٍ من المستندات المطابقة"
          description="ارفع صور البطاقات، التوكيلات، صحف الدعاوى، المحاضر، الأحكام، والمذكرات لربطها بالعملاء والقضايا."
          actionLabel={canManage ? 'رفع أول مستند' : undefined}
          onAction={openUpload}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((doc) => {
            const cl = clients.find((c) => c.id === doc.clientId);
            const cs = cases.find((c) => c.id === doc.caseId);
            return (
              <div
                key={doc.id}
                className="flex flex-col justify-between rounded-xl border border-[#1a2742] bg-[#0b1220] p-4"
              >
                <div>
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[#121f36] text-[#ebb13f]">
                      <FileText className="h-5 w-5" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-medium text-[#ebb13f]">{doc.category}</p>
                      <h3 className="truncate text-sm font-bold text-white">{doc.title}</h3>
                      <p className="truncate text-xs text-slate-500" dir="ltr">
                        {doc.fileName}
                      </p>
                    </div>
                  </div>
                  {doc.description && (
                    <p className="mt-3 line-clamp-2 text-xs leading-6 text-slate-400">
                      {doc.description}
                    </p>
                  )}
                  <div className="mt-3 space-y-1 border-t border-[#16223a] pt-3 text-xs text-slate-400">
                    {cl && <p>العميل: {cl.fullName}</p>}
                    {cs && (
                      <p>
                        القضية: {cs.courtCaseNumber}/{cs.year}
                      </p>
                    )}
                    <p className="tabular-nums">
                      {formatFileSize(doc.fileSize)} · {formatDate(doc.createdAt, settings.dateFormat)}
                    </p>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between border-t border-[#16223a] pt-3">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handlePreview(doc)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#132036] px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-[#1b2d4d]"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      معاينة
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDownload(doc)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[#243657] px-3 py-1.5 text-xs font-medium text-slate-300 hover:bg-[#132036]"
                    >
                      <Download className="h-3.5 w-3.5" />
                      تنزيل
                    </button>
                  </div>
                  {canManage && (
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(doc)}
                      className="rounded-lg p-1.5 text-rose-400 hover:bg-rose-500/10"
                      title="حذف المستند"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Upload Modal */}
      <Modal
        open={uploadOpen}
        onClose={() => setUploadOpen(false)}
        title="رفع مستند إلى الأرشيف الإلكتروني"
        size="md"
      >
        <form onSubmit={handleUploadSubmit} className="space-y-4">
          <div>
            <label className={labelClass}>اختر الملف (PDF, JPG, JPEG, PNG, DOCX) *</label>
            <input
              type="file"
              accept=".pdf,.jpg,.jpeg,.png,.docx"
              onChange={handleFileChange}
              className="block w-full rounded-lg border border-dashed border-[#2c4268] bg-[#070d18] p-4 text-xs text-slate-300 file:ml-3 file:rounded-lg file:border-0 file:bg-[#d97228] file:px-4 file:py-2 file:text-xs file:font-semibold file:text-white hover:file:bg-[#c05d18]"
              required
            />
          </div>
          <div>
            <label className={labelClass}>اسم المستند *</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="مثال: توكيل عام قضايا — أحمد محمد"
              className={inputClass}
              required
            />
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className={labelClass}>التصنيف</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as DocumentCategory)}
                className={inputClass}
              >
                {DOCUMENT_CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={labelClass}>ربط بعميل</label>
              <select value={clientId} onChange={(e) => setClientId(e.target.value)} className={inputClass}>
                <option value="">بدون ربط</option>
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.fullName}
                  </option>
                ))}
              </select>
            </div>
            <div className="sm:col-span-2">
              <label className={labelClass}>ربط بقضية</label>
              <select
                value={caseId}
                onChange={(e) => {
                  setCaseId(e.target.value);
                  const cs = cases.find((c) => c.id === e.target.value);
                  if (cs && !clientId) setClientId(cs.clientId);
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
          </div>
          <div>
            <label className={labelClass}>وصف المستند</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className={inputClass}
            />
          </div>
          {formError && (
            <p className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-3 py-2 text-xs text-rose-300">
              {formError}
            </p>
          )}
          <div className="flex justify-end gap-3 border-t border-[#192640] pt-4">
            <button type="button" onClick={() => setUploadOpen(false)} className={secondaryBtnClass}>
              إلغاء
            </button>
            <button type="submit" disabled={uploading} className={primaryBtnClass}>
              {uploading ? 'جارٍ الحفظ...' : 'حفظ في الأرشيف'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Preview Modal */}
      <Modal
        open={Boolean(previewDoc)}
        onClose={() => {
          setPreviewDoc(null);
          setPreviewDataUrl(null);
        }}
        title={previewDoc?.title ?? 'معاينة المستند'}
        subtitle={previewDoc ? `${previewDoc.category} · ${previewDoc.fileName}` : undefined}
        size="2xl"
      >
        {previewDoc && previewDataUrl && (
          <div className="space-y-4">
            {previewDoc.mimeType.startsWith('image/') ? (
              <div className="flex justify-center rounded-lg bg-[#060b14] p-3">
                <img
                  src={previewDataUrl}
                  alt={previewDoc.title}
                  className="max-h-[70vh] rounded object-contain"
                />
              </div>
            ) : previewDoc.mimeType === 'application/pdf' ||
              previewDoc.fileName.toLowerCase().endsWith('.pdf') ? (
              <iframe
                src={previewDataUrl}
                title={previewDoc.title}
                className="h-[72vh] w-full rounded-lg border border-[#1a2742] bg-white"
              />
            ) : (
              <div className="rounded-lg border border-[#1a2742] bg-[#080f1d] py-12 text-center">
                <FileText className="mx-auto mb-3 h-10 w-10 text-[#ebb13f]" />
                <p className="text-sm text-slate-300">
                  المعاينة المباشرة داخل المتصفح متاحة لملفات الصور وPDF فقط.
                </p>
                <button
                  type="button"
                  onClick={() => void handleDownload(previewDoc)}
                  className={`${primaryBtnClass} mt-4`}
                >
                  <Download className="h-4 w-4" />
                  تنزيل ملف {previewDoc.fileName}
                </button>
              </div>
            )}
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) void deleteDocument(deleteTarget.id);
        }}
        title="تأكيد حذف المستند"
        message={deleteTarget ? `هل أنت متأكد من حذف المستند "${deleteTarget.title}" من الأرشيف نهائياً؟` : ''}
      />
    </div>
  );
};
