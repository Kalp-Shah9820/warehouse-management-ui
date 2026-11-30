import { Route, Routes } from 'react-router';
import { RequireAuth } from './auth/RequireAuth';
import { RequireRole } from './auth/RequireRole';
import { AppShell } from './layout/AppShell';
import { DashboardPage } from './pages/DashboardPage';
import { LoginPage } from './pages/LoginPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { ShuttlePage } from './pages/ShuttlePage';
import { UsersPage } from './pages/UsersPage';
import { WarehousePage } from './pages/WarehousePage';

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={<RequireAuth />}>
        <Route element={<AppShell />}>
          <Route element={<RequireRole permission="viewWarehouse" />}>
            <Route index element={<WarehousePage />} />
          </Route>
          <Route element={<RequireRole permission="viewShuttle" />}>
            <Route path="/shuttle" element={<ShuttlePage />} />
          </Route>
          <Route element={<RequireRole permission="viewDashboard" />}>
            <Route path="/dashboard" element={<DashboardPage />} />
          </Route>
          <Route element={<RequireRole permission="manageUsers" />}>
            <Route path="/users" element={<UsersPage />} />
          </Route>
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>
    </Routes>
  );
}
