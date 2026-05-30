import { useRef, useState } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { OrgProvider, useOrg } from './context/OrgContext';
import MainLayout from './layouts/MainLayout';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import TransactionsPage from './pages/TransactionsPage';
import DebtsPage from './pages/DebtsPage';
import ReceivablesPage from './pages/ReceivablesPage';
import ReportsPage from './pages/ReportsPage';
import CategoriesPage from './pages/CategoriesPage';
import MembersPage from './pages/MembersPage';
import AuditLogPage from './pages/AuditLogPage';
import OrganizationsPage from './pages/OrganizationsPage';
import NewOrgPage from './pages/NewOrgPage';
import OrgSettingsPage from './pages/OrgSettingsPage';
import WaSettingsPage from './pages/WaSettingsPage';
import BroadcastPage from './pages/BroadcastPage';
import InvoicePage from './pages/InvoicePage';
import ProfilePage from './pages/ProfilePage';

function ProtectedRoute({ children }) {
  const token = localStorage.getItem('ofms_token');
  if (!token) return <Navigate to="/login" replace />;
  return children;
}

// Inner component that can access OrgContext to wire login → org list
function AuthWrapper({ children }) {
  const { setOrgs, switchOrg } = useOrg();

  const handleOrgsLoaded = (orgs) => {
    setOrgs(orgs);
    if (orgs.length > 0) switchOrg(orgs[0]);
  };

  return (
    <AuthProvider onOrgsLoaded={handleOrgsLoaded}>
      {children}
    </AuthProvider>
  );
}

export default function App() {
  return (
    <OrgProvider>
      <AuthWrapper>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/" element={<ProtectedRoute><MainLayout /></ProtectedRoute>}>
            <Route index element={<DashboardPage />} />
            <Route path="transactions" element={<TransactionsPage />} />
            <Route path="debts" element={<DebtsPage />} />
            <Route path="receivables" element={<ReceivablesPage />} />
            <Route path="reports" element={<ReportsPage />} />
            <Route path="categories" element={<CategoriesPage />} />
            <Route path="members" element={<MembersPage />} />
            <Route path="audit-logs" element={<AuditLogPage />} />
            <Route path="organizations" element={<OrganizationsPage />} />
            <Route path="organizations/new" element={<NewOrgPage />} />
            <Route path="org-settings" element={<OrgSettingsPage />} />
            <Route path="wa-settings" element={<WaSettingsPage />} />
            <Route path="broadcast" element={<BroadcastPage />} />
            <Route path="invoices" element={<InvoicePage />} />
            <Route path="profile" element={<ProfilePage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthWrapper>
    </OrgProvider>
  );
}
