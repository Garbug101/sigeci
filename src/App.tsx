// ============================================================
// SIGECI – Entry point con router principal
// ⭐ Registrar nuevas rutas aquí
// ============================================================
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import MainLayout from './shared/layouts/MainLayout';

// ── Módulo Auth ──────────────────────────────────────────────
import LoginPage    from './modules/auth/LoginPage';
import DashboardPage from './modules/auth/DashboardPage';

// ── Módulo Employees (RRHH) ──────────────────────────────────
import EmployeesPage from './modules/employees/EmployeesPage';

// ── Módulo Persons ───────────────────────────────────────────
import PersonsListPage from './modules/persons/PersonsListPage';

// Componente de ruta protegida
function ProtectedRoute({ children, roles }: { children: React.ReactNode; roles?: string[] }) {
  const { isAuthenticated, user } = useAuth();

  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (roles && user && !roles.includes(user.role)) return <Navigate to="/dashboard" replace />;

  return <>{children}</>;
}

// Rutas que requieren autenticación con Layout
function AppRoutes() {
  const { isAuthenticated } = useAuth();

  if (!isAuthenticated) {
    return (
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="*"      element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  return (
    <MainLayout>
      <Routes>
        {/* Dashboard */}
        <Route path="/dashboard" element={<DashboardPage />} />

        {/* ── Gestión de Personas ─────────────────────────────── */}
        <Route
          path="/centro-de-dia"
          element={
            <ProtectedRoute roles={['administrador','administrativo','profesional','enfermero','cocinero','chofer']}>
              <PersonsListPage serviceType="centro_de_dia" />
            </ProtectedRoute>
          }
        />
        <Route
          path="/hogar"
          element={
            <ProtectedRoute roles={['administrador','administrativo','profesional','enfermero','cocinero','chofer']}>
              <PersonsListPage serviceType="hogar_con_centro_de_dia" />
            </ProtectedRoute>
          }
        />

        {/* ── RR.HH. ──────────────────────────────────────────── */}
        <Route
          path="/empleados"
          element={
            <ProtectedRoute roles={['administrador','administrativo']}>
              <EmployeesPage />
            </ProtectedRoute>
          }
        />

        {/* Redirects */}
        <Route path="/"        element={<Navigate to="/dashboard" replace />} />
        <Route path="/login"   element={<Navigate to="/dashboard" replace />} />
        <Route path="*"        element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </MainLayout>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    </BrowserRouter>
  );
}
