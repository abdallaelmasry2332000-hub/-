import React, { useState } from 'react';
import { Scale } from 'lucide-react';
import { AppProvider, useApp } from './contexts/AppContext';
import { AppPage } from './types';
import { Layout } from './components/Layout';
import { LoginPage } from './pages/LoginPage';
import { DashboardPage } from './pages/DashboardPage';
import { ClientsPage } from './pages/ClientsPage';
import { CasesPage } from './pages/CasesPage';
import { HearingsPage } from './pages/HearingsPage';
import { DocumentsPage } from './pages/DocumentsPage';
import { FinancePage } from './pages/FinancePage';
import { TasksPage } from './pages/TasksPage';
import { ReportsPage } from './pages/ReportsPage';
import { BackupPage } from './pages/BackupPage';
import { DesktopExportPage } from './pages/DesktopExportPage';
import { UsersPage } from './pages/UsersPage';
import { SettingsPage } from './pages/SettingsPage';

interface NavPayload {
  clientId?: string;
  caseId?: string;
}

const AppShell: React.FC = () => {
  const { ready, currentUser, hasPermission } = useApp();
  const [activePage, setActivePage] = useState<AppPage>('dashboard');
  const [navPayload, setNavPayload] = useState<NavPayload>({});
  const [navVersion, setNavVersion] = useState(0);

  const navigate = (page: AppPage, payload?: NavPayload) => {
    setActivePage(page);
    setNavPayload(payload ?? {});
    setNavVersion((v) => v + 1);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (!ready) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#060b14] text-slate-200">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full border border-[#d99b26]/40 bg-[#0b1220] text-[#ebb13f]">
          <Scale className="h-7 w-7" />
        </div>
        <p className="text-sm font-semibold">جارٍ تجهيز مكتب المصري للمحاماة...</p>
      </div>
    );
  }

  if (!currentUser) {
    return <LoginPage />;
  }

  const renderPage = () => {
    if (activePage === 'clients' && !hasPermission('clients_view')) {
      return <AccessDenied />;
    }
    if (activePage === 'cases' && !hasPermission('cases_view')) {
      return <AccessDenied />;
    }
    if (activePage === 'finance' && !hasPermission('finance_view')) {
      return <AccessDenied />;
    }
    if (activePage === 'reports' && !hasPermission('reports_view')) {
      return <AccessDenied />;
    }
    if (activePage === 'backup' && !hasPermission('backup_manage')) {
      return <AccessDenied />;
    }
    if (activePage === 'desktop' && !hasPermission('backup_manage')) {
      return <AccessDenied />;
    }
    if (activePage === 'users' && !hasPermission('users_manage')) {
      return <AccessDenied />;
    }
    if (activePage === 'settings' && !hasPermission('settings_manage')) {
      return <AccessDenied />;
    }

    switch (activePage) {
      case 'dashboard':
        return <DashboardPage onNavigate={navigate} />;
      case 'clients':
        return (
          <ClientsPage
            key={`clients_${navVersion}`}
            initialClientId={navPayload.clientId}
            onNavigate={navigate}
          />
        );
      case 'cases':
        return (
          <CasesPage
            key={`cases_${navVersion}`}
            initialCaseId={navPayload.caseId}
            initialClientId={navPayload.clientId}
            onNavigate={navigate}
          />
        );
      case 'hearings':
        return (
          <HearingsPage
            key={`hearings_${navVersion}`}
            initialCaseId={navPayload.caseId}
            onNavigate={navigate}
          />
        );
      case 'documents':
        return (
          <DocumentsPage
            key={`docs_${navVersion}`}
            initialClientId={navPayload.clientId}
            initialCaseId={navPayload.caseId}
          />
        );
      case 'finance':
        return <FinancePage key={`finance_${navVersion}`} initialClientId={navPayload.clientId} />;
      case 'tasks':
        return <TasksPage />;
      case 'reports':
        return <ReportsPage />;
      case 'backup':
        return <BackupPage />;
      case 'desktop':
        return <DesktopExportPage />;
      case 'users':
        return <UsersPage />;
      case 'settings':
        return <SettingsPage />;
      default:
        return <DashboardPage onNavigate={navigate} />;
    }
  };

  return (
    <Layout activePage={activePage} onNavigate={(p) => navigate(p)}>
      {renderPage()}
    </Layout>
  );
};

const AccessDenied: React.FC = () => (
  <div className="rounded-xl border border-rose-500/30 bg-[#0b1220] p-10 text-center">
    <h2 className="text-lg font-bold text-rose-300">غير مصرح لك بالوصول إلى هذا القسم</h2>
    <p className="mt-2 text-sm text-slate-400">
      يرجى التواصل مع مدير النظام لتعديل صلاحيات حسابك إن لزم الأمر.
    </p>
  </div>
);

export default function App() {
  return (
    <AppProvider>
      <AppShell />
    </AppProvider>
  );
}
