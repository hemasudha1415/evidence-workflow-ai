
import { Routes, Route, Navigate, Outlet } from 'react-router-dom';

import { RoleProvider, useRole } from './context/RoleContext.jsx';

import LoginPage from './pages/LoginPage.jsx';
import AppLayout from './layout/AppLayout.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import CasesPage from './pages/CasesPage.jsx';
import CaseDetailsPage from './pages/CaseDetailsPage.jsx';
import EvidenceDetailsPage from './pages/EvidenceDetailsPage.jsx';
import AnomaliesPage from './pages/AnomaliesPage.jsx';
import WorkflowsPage from './pages/WorkflowsPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';

function RequireAuth() {
  const { authLoading, isAuthenticated } = useRole();

  if (authLoading) {
    return <p style={{ padding: 24 }}>Checking your session...</p>;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  return <Outlet />;
}

export default function App() {
  return (
    <RoleProvider>
      <Routes>
        <Route path="/login" element={<LoginPage />} />

        <Route element={<RequireAuth />}>
          <Route element={<AppLayout />}>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/cases" element={<CasesPage />} />
            <Route path="/cases/:caseId" element={<CaseDetailsPage />} />
            <Route
              path="/evidence/:evidenceId"
              element={<EvidenceDetailsPage />}
            />
            <Route path="/anomalies" element={<AnomaliesPage />} />
            <Route path="/workflows" element={<WorkflowsPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Route>
      </Routes>
    </RoleProvider>
  );
}
