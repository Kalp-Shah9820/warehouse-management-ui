import { Route, Routes } from 'react-router';
import { AppShell } from './layout/AppShell';
import { NotFoundPage } from './pages/NotFoundPage';
import { WarehousePage } from './pages/WarehousePage';

export function App() {
  return (
    <Routes>
      {/* Signing in is not built yet, so there is no user. */}
      <Route element={<AppShell user={null} onLogout={() => {}} />}>
        <Route index element={<WarehousePage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
