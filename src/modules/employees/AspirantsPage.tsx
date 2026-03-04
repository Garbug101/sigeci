import { useState, useEffect, useCallback } from 'react';
import { formatDate } from '../../utils/dateUtils';
import { employeesService } from '../../services/employeesService';
import { resolvePhotoUrl } from '../../services/uploadService';
import { Avatar } from '../../shared/components/PhotoUpload';
import Badge from '../../shared/components/Badge';
import Modal from '../../shared/components/Modal';
import EmployeeForm, { type EmployeeData } from './EmployeeForm';
import EmployeeDetail from './EmployeeDetail';
import { useAuth } from '../../context/AuthContext';
import {
  IconSearch, IconPlus, IconEye, IconEdit,
  IconUser, IconCalendar, IconRefresh, IconBriefcase,
} from '../../shared/components/Icons';

interface Employee {
  id: number;
  first_name: string;
  last_name: string;
  dni: string;
  birth_date: string;
  gender: string;
  address: string;
  city: string;
  province: string;
  phone: string;
  email: string;
  position: string;
  department: string;
  hire_date: string;
  employment_type: string;
  situation: string;
  status: string;
  has_system_access: boolean;
  cuit: string;
  cuil: string;
  health_insurance: string;
  emergency_contact_name: string;
  emergency_contact_phone: string;
  notes: string;
  photo_url: string | null;
  active: boolean;
  created_at: string;
  updated_at: string;
}

const SITUATION_LABELS: Record<string, string> = {
  administrador:  'Administrador',
  administrativo: 'Administrativo',
  profesional:    'Profesional',
  enfermero:      'Enfermero',
  auxiliar:       'Auxiliar',
  tallerista:     'Tallerista',
  cocinero:       'Cocinero',
  chofer:         'Chofer',
  mantenimiento:  'Mantenimiento',
  becario:        'Becario',
  postulante:     'Postulante',
};

const STATUS_MAP: Record<string, { label: string; color: 'green'|'yellow'|'gray'|'blue' }> = {
  active:     { label: 'Activo',     color: 'green'  },
  inactive:   { label: 'Inactivo',   color: 'gray'   },
  licencia:   { label: 'Licencia',   color: 'yellow' },
  postulante: { label: 'Postulante', color: 'blue'   },
};

function employeeToFormData(e: Employee): EmployeeData & { id: number } {
  return {
    id:                      e.id,
    first_name:              e.first_name              || '',
    last_name:               e.last_name               || '',
    dni:                     e.dni                     || '',
    birth_date:              e.birth_date              || '',
    gender:                  e.gender                  || '',
    address:                 e.address                 || '',
    city:                    e.city                    || '',
    province:                e.province                || '',
    phone:                   e.phone                   || '',
    email:                   e.email                   || '',
    position:                e.position                || '',
    department:              e.department              || '',
    hire_date:               e.hire_date               || '',
    employment_type:         e.employment_type         || 'planta',
    situation:               e.situation               || 'profesional',
    status:                  e.status                  || 'active',
    has_system_access:       e.has_system_access       || false,
    cuit:                    e.cuit                    || '',
    cuil:                    e.cuil                    || '',
    health_insurance:        e.health_insurance        || '',
    emergency_contact_name:  e.emergency_contact_name  || '',
    emergency_contact_phone: e.emergency_contact_phone || '',
    notes:                   e.notes                   || '',
    photo_url:               e.photo_url               || null,
  };
}

const MANAGE_ROLES = ['administrador', 'administrativo'];

export default function EmployeesPage() {
  const { user } = useAuth();
  const [list,      setList]      = useState<Employee[]>([]);
  const [loading,   setLoading]   = useState(true);
  const [error,     setError]     = useState('');
  const [search,    setSearch]    = useState('');
  const [situation, setSituation] = useState('');
  const [status,    setStatus]    = useState('active');
  const [showForm,  setShowForm]  = useState(false);
  const [editEmp,   setEditEmp]   = useState<Employee | null>(null);
  const [viewEmp,   setViewEmp]   = useState<Employee | null>(null);

  const canEdit = user && MANAGE_ROLES.includes(user.role);

  const loadEmployees = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await employeesService.list({
        // Solo enviar si tienen valor real
        status:    status    && status    !== 'all' ? status    : undefined,
        situation: situation && situation !== 'all' ? situation : undefined,
        search:    search?.trim() || undefined,
        limit:     200,
      });
      if (res.success && res.data) {
        setList(res.data);
      } else {
        throw new Error(res.message || 'Error al cargar');
      }
    } catch (e: any) {
      setError(e.message || 'Error al cargar empleados');
      setList([]);
    } finally {
      setLoading(false);
    }
  }, [status, situation, search]);

  useEffect(() => { loadEmployees(); }, [loadEmployees]);

  const handleSave = async (data: EmployeeData) => {
    try {
      if (editEmp) {
        const res = await employeesService.update(editEmp.id, data);
        if (res.success) await loadEmployees();
        else throw new Error(res.message);
      } else {
        const res = await employeesService.create(data);
        if (res.success) await loadEmployees();
        else throw new Error(res.message);
      }
      setShowForm(false);
      setEditEmp(null);
    } catch (e: any) {
      alert('Error al guardar: ' + (e.message || 'Error desconocido'));
    }
  };

  const openEdit = (e: Employee) => {
    setEditEmp(e);
    setShowForm(true);
    setViewEmp(null);
  };

  const filtered = list.filter(e => {
    if (!search) return true;
    const s = search.toLowerCase();
    return (
      e.first_name?.toLowerCase().includes(s) ||
      e.last_name?.toLowerCase().includes(s)  ||
      e.dni?.includes(s)
    );
  });

  return (
    <div className="p-5 sm:p-7 max-w-7xl mx-auto">

      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-5 border-b border-gray-200">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Recursos Humanos</h1>
          <p className="text-gray-500 text-sm mt-0.5">
            {filtered.length} persona{filtered.length !== 1 ? 's' : ''} encontrada{filtered.length !== 1 ? 's' : ''}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={loadEmployees}
            className="p-2 rounded border border-gray-200 text-gray-500 hover:bg-gray-50 transition-colors"
            title="Actualizar"
          >
            <IconRefresh className="w-4 h-4" />
          </button>
          {canEdit && (
            <button
              onClick={() => { setEditEmp(null); setShowForm(true); }}
              className="inline-flex items-center gap-2 bg-slate-800 hover:bg-slate-900 text-white px-4 py-2 rounded text-sm font-medium transition-colors"
            >
              <IconPlus className="w-4 h-4" />
              Agregar
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="mb-4 bg-red-50 border border-red-200 text-red-700 rounded px-4 py-3 text-sm flex justify-between">
          <span>{error}</span>
          <button onClick={() => setError('')} className="text-red-400 hover:text-red-600 ml-4">✕</button>
        </div>
      )}

      {/* Filtros */}
      <div className="flex flex-col sm:flex-row gap-3 mb-5">
        <div className="relative flex-1 sm:max-w-xs">
          <IconSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Buscar por nombre o DNI..."
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full border border-gray-300 rounded pl-9 pr-4 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-slate-400 bg-white"
          />
        </div>
        <select
          value={situation}
          onChange={e => setSituation(e.target.value)}
          className="border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-slate-400 bg-white text-gray-700"
        >
          <option value="">Todas las situaciones</option>
          {Object.entries(SITUATION_LABELS).map(([v, l]) => (
            <option key={v} value={v}>{l}</option>
          ))}
        </select>
        <select
          value={status}
          onChange={e => setStatus(e.target.value)}
          className="border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-slate-400 bg-white text-gray-700"
        >
          <option value="all">Todos los estados</option>
          <option value="active">Activos</option>
          <option value="inactive">Inactivos</option>
          <option value="licencia">Licencia</option>
          <option value="postulante">Postulante</option>
        </select>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-20 text-gray-400">
          <div className="text-center">
            <div className="w-8 h-8 border-2 border-slate-300 border-t-slate-600 rounded-full animate-spin mx-auto mb-3" />
            <p className="text-sm">Cargando...</p>
          </div>
        </div>
      ) : (
        <>
          {/* Tabla desktop */}
          <div className="hidden lg:block bg-white border border-gray-200 rounded overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Persona</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Situación</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Cargo</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Ingreso</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Estado</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map(e => {
                  const badge    = STATUS_MAP[e.status] || { label: e.status, color: 'gray' as const };
                  const sitLabel = SITUATION_LABELS[e.situation] || e.situation || '—';
                  const initials = `${e.first_name?.charAt(0)||''}${e.last_name?.charAt(0)||''}`.toUpperCase();
                  const photoUrl = resolvePhotoUrl(e.photo_url || '');
                  return (
                    <tr key={e.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <Avatar photoUrl={photoUrl} initials={initials} size="sm" colorClass="bg-slate-100 text-slate-700" />
                          <div>
                            <p className="font-medium text-gray-900">{e.last_name}, {e.first_name}</p>
                            <p className="text-xs text-gray-400">DNI {e.dni}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="text-xs font-medium px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-100">
                          {sitLabel}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-xs text-gray-500">{e.position || '—'}</td>
                      <td className="px-4 py-3 text-xs text-gray-500">{formatDate(e.hire_date)}</td>
                      <td className="px-4 py-3"><Badge label={badge.label} color={badge.color} /></td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1 justify-end">
                          <button
                            onClick={() => setViewEmp(e)}
                            className="p-1.5 rounded text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors"
                            title="Ver ficha"
                          >
                            <IconEye className="w-4 h-4" />
                          </button>
                          {canEdit && (
                            <button
                              onClick={() => openEdit(e)}
                              className="p-1.5 rounded text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors"
                              title="Editar"
                            >
                              <IconEdit className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
                {filtered.length === 0 && (
                  <tr>
                    <td colSpan={6} className="text-center py-14 text-gray-400">
                      <IconUser className="w-8 h-8 mx-auto mb-2 opacity-30" />
                      <p className="text-sm">No se encontraron empleados</p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Cards mobile */}
          <div className="lg:hidden space-y-3">
            {filtered.map(e => {
              const badge    = STATUS_MAP[e.status] || { label: e.status, color: 'gray' as const };
              const sitLabel = SITUATION_LABELS[e.situation] || e.situation || '—';
              const initials = `${e.first_name?.charAt(0)||''}${e.last_name?.charAt(0)||''}`.toUpperCase();
              const photoUrl = resolvePhotoUrl(e.photo_url || '');
              return (
                <div key={e.id} className="bg-white border border-gray-200 rounded p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <Avatar photoUrl={photoUrl} initials={initials} size="md" colorClass="bg-slate-100 text-slate-700" />
                      <div>
                        <p className="font-semibold text-gray-900 text-sm">{e.last_name}, {e.first_name}</p>
                        <p className="text-xs text-gray-400">DNI {e.dni}</p>
                      </div>
                    </div>
                    <Badge label={badge.label} color={badge.color} />
                  </div>
                  <div className="grid grid-cols-2 gap-1 text-xs text-gray-500 mb-3">
                    <span className="flex items-center gap-1">
                      <IconBriefcase className="w-3 h-3" /> {sitLabel}
                    </span>
                    <span className="flex items-center gap-1">
                      <IconCalendar className="w-3 h-3" /> {formatDate(e.hire_date)}
                    </span>
                  </div>
                  <div className="flex gap-2 pt-3 border-t border-gray-100">
                    <button
                      onClick={() => setViewEmp(e)}
                      className="flex-1 flex items-center justify-center gap-1 text-xs font-medium py-1.5 rounded border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors"
                    >
                      <IconEye className="w-3.5 h-3.5" /> Ver ficha
                    </button>
                    {canEdit && (
                      <button
                        onClick={() => openEdit(e)}
                        className="flex-1 flex items-center justify-center gap-1 text-xs font-medium py-1.5 rounded border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors"
                      >
                        <IconEdit className="w-3.5 h-3.5" /> Editar
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
            {filtered.length === 0 && (
              <div className="text-center py-14 text-gray-400">
                <IconUser className="w-8 h-8 mx-auto mb-2 opacity-30" />
                <p className="text-sm">No se encontraron empleados</p>
              </div>
            )}
          </div>
        </>
      )}

      {/* Modal formulario */}
      {canEdit && (
        <Modal
          open={showForm}
          onClose={() => { setShowForm(false); setEditEmp(null); }}
          title={editEmp ? 'Editar empleado' : 'Nuevo empleado'}
          size="xl"
        >
          <EmployeeForm
            initial={editEmp ? employeeToFormData(editEmp) : null}
            onSave={handleSave}
            onCancel={() => { setShowForm(false); setEditEmp(null); }}
          />
        </Modal>
      )}

      {/* Modal detalle */}
      <Modal
        open={!!viewEmp}
        onClose={() => setViewEmp(null)}
        title="Ficha de empleado"
        size="xl"
      >
        {viewEmp && (
          <EmployeeDetail
            employee={{ ...employeeToFormData(viewEmp), id: viewEmp.id }}
            onEdit={canEdit ? () => openEdit(viewEmp) : undefined}
          />
        )}
      </Modal>
    </div>
  );
}