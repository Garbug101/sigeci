// ============================================================
// SIGECI – Layout principal con sidebar formal y sobrio
// ⭐ Registrar nuevos módulos en el menú aquí
// ============================================================
import React, { useState } from 'react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  IconUsers, IconUser, IconHome, IconBuilding, IconClipboard,
  IconMenu, IconLogout,
  IconChevronRight, IconServer,
} from '../components/Icons';

interface NavItem {
  label: string;
  path: string;
  icon: React.ReactNode;
}

interface NavGroup {
  title: string;
  icon: React.ReactNode;
  items: NavItem[];
  roles?: string[];
}

// ⭐ Menú principal – agregar nuevos módulos aquí
const navGroups: NavGroup[] = [
  {
    title: 'Gestión de Personas',
    icon: <IconClipboard className="w-3.5 h-3.5" />,
    items: [
      { label: 'Centro de Día', path: '/centro-de-dia', icon: <IconBuilding className="w-4 h-4" /> },
      { label: 'Hogar',         path: '/hogar',         icon: <IconHome className="w-4 h-4" /> },
    ],
    roles: ['administrador', 'administrativo', 'profesional', 'enfermero', 'cocinero', 'chofer'],
  },
  {
    title: 'RR.HH.',
    icon: <IconUsers className="w-3.5 h-3.5" />,
    items: [
      { label: 'Empleados', path: '/empleados', icon: <IconUser className="w-4 h-4" /> },
    ],
    roles: ['administrador', 'administrativo'],
  },
];

const roleLabels: Record<string, string> = {
  administrador:  'Administrador',
  administrativo: 'Administrativo',
  profesional:    'Profesional',
  enfermero:      'Enfermero/a',
  cocinero:       'Cocinero/a',
  chofer:         'Chofer',
  mantenimiento:  'Mantenimiento',
};

interface MainLayoutProps {
  children: React.ReactNode;
}

export default function MainLayout({ children }: MainLayoutProps) {
  const { user, logout, isUsingMock } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const pathMap: Record<string, string> = {
    '/centro-de-dia': 'Centro de Día',
    '/hogar':         'Hogar',
    '/empleados':     'Empleados',
    '/dashboard':     'Inicio',
  };
  const currentPage = pathMap[location.pathname] || 'SIGECI';

  const visibleGroups = navGroups.filter(
    (g) => !g.roles || (user && g.roles.includes(user.role))
  );

  const Sidebar = () => (
    <div className="flex flex-col h-full">
      {/* Logo institucional — clic lleva al dashboard */}
      <div className="px-5 py-5 border-b border-slate-700">
        <button
          onClick={() => { navigate('/dashboard'); setSidebarOpen(false); }}
          className="flex items-center gap-3 w-full text-left hover:opacity-80 transition-opacity"
        >
          <div className="w-9 h-9 bg-slate-100 rounded flex items-center justify-center flex-shrink-0">
            <span className="text-slate-800 font-black text-base tracking-tight">S</span>
          </div>
          <div>
            <p className="text-white font-bold text-sm tracking-wide">SIGECI</p>
            <p className="text-slate-400 text-xs leading-tight">Gestión Institucional</p>
          </div>
        </button>
      </div>

      {/* Navegación */}
      <nav className="flex-1 overflow-y-auto py-5 px-3 space-y-5">
        {visibleGroups.map((group) => (
          <div key={group.title}>
            {/* Encabezado de grupo */}
            <div className="flex items-center gap-1.5 px-2 mb-1.5">
              <span className="text-slate-500">{group.icon}</span>
              <p className="text-slate-500 text-xs font-semibold uppercase tracking-widest">
                {group.title}
              </p>
            </div>
            {/* Items */}
            {group.items.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-2.5 px-3 py-2 rounded text-sm font-medium transition-all mb-0.5 ${
                    isActive
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-300 hover:bg-slate-700 hover:text-white'
                  }`
                }
              >
                <span className="opacity-70">{item.icon}</span>
                {item.label}
              </NavLink>
            ))}
          </div>
        ))}
      </nav>

      {/* Usuario logueado */}
      {user && (
        <div className="border-t border-slate-700 p-3">
          <div className="bg-slate-700 rounded p-3">
            <div className="flex items-center gap-2.5 mb-2.5">
              <div className="w-8 h-8 bg-slate-500 rounded flex items-center justify-center flex-shrink-0">
                <span className="text-white text-xs font-bold">
                  {user.name.charAt(0).toUpperCase()}
                </span>
              </div>
              <div className="min-w-0">
                <p className="text-white text-sm font-semibold truncate leading-tight">{user.name}</p>
                <p className="text-slate-400 text-xs truncate">{roleLabels[user.role]}</p>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="w-full flex items-center gap-2 text-xs text-slate-400 hover:text-white transition-colors py-1"
            >
              <IconLogout className="w-3.5 h-3.5" />
              Cerrar sesión
            </button>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="flex h-screen bg-gray-50 overflow-hidden">
      {/* Sidebar desktop */}
      <aside className="hidden md:flex md:w-60 md:flex-col bg-slate-800 flex-shrink-0">
        <Sidebar />
      </aside>

      {/* Sidebar mobile overlay */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-40 md:hidden">
          <div className="absolute inset-0 bg-black/60" onClick={() => setSidebarOpen(false)} />
          <aside className="relative w-60 h-full bg-slate-800 flex flex-col z-50">
            <Sidebar />
          </aside>
        </div>
      )}

      {/* Contenido principal */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Topbar */}
        <header className="bg-white border-b border-gray-200 px-4 py-3 flex items-center gap-3 flex-shrink-0">
          {/* Hamburger mobile */}
          <button
            className="md:hidden p-1.5 rounded text-gray-500 hover:bg-gray-100 transition-colors"
            onClick={() => setSidebarOpen(true)}
          >
            <IconMenu className="w-5 h-5" />
          </button>

          {/* Breadcrumb */}
          <div className="flex items-center gap-1.5 text-sm text-gray-400">
            <span className="text-gray-400 text-xs">SIGECI</span>
            <IconChevronRight className="w-3 h-3 text-gray-300" />
            <span className="text-gray-700 font-medium text-xs">{currentPage}</span>
          </div>

          <div className="ml-auto flex items-center gap-3">
            {/* Indicador de conexión */}
            {isUsingMock ? (
              <span className="hidden sm:flex items-center gap-1.5 text-xs text-amber-600 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded">
                <span className="w-1.5 h-1.5 bg-amber-500 rounded-full"></span>
                Modo demo
              </span>
            ) : (
              <span className="hidden sm:flex items-center gap-1.5 text-xs text-emerald-600 bg-emerald-50 border border-emerald-200 px-2.5 py-1 rounded">
                <IconServer className="w-3 h-3" />
                Conectado
              </span>
            )}

            {/* Avatar usuario */}
            {user && (
              <div className="hidden sm:flex items-center gap-2">
                <div className="w-7 h-7 bg-slate-200 rounded flex items-center justify-center">
                  <span className="text-slate-700 text-xs font-bold">
                    {user.name.charAt(0).toUpperCase()}
                  </span>
                </div>
                <span className="text-sm text-gray-600 font-medium hidden lg:block">
                  {user.name}
                </span>
              </div>
            )}
          </div>
        </header>

        {/* Contenido de la página */}
        <main className="flex-1 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
}
