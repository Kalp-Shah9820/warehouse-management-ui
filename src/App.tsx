import Typography from '@mui/material/Typography';
import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router';
import { RequireAuth } from './auth/RequireAuth';
import { RequireRole } from './auth/RequireRole';
import { AppShell } from './layout/AppShell';
import { LoginPage } from './pages/LoginPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { ShuttlePage } from './pages/ShuttlePage';
import { UsersPage } from './pages/UsersPage';
import { WarehousePage } from './pages/WarehousePage';

// Loaded when it is first opened: its chart library is more than a third of the whole app, and
// technicians never need it.
const DashboardPage = lazy(() =>
  import('./pages/DashboardPage').then((module) => ({ default: module.DashboardPage })),
);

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
            <Route
              path="/dashboard"
              element={
                <Suspense fallback={<Typography role="status">Loading…</Typography>}>
                  <DashboardPage />
                </Suspense>
              }
            />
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
