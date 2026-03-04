// ============================================================
// SIGECI – Página de Usuarios del Sistema
// Conectada al backend real. Soporta empleado/pasante/becario/aspirante.
// La edición sincroniza con el legajo del empleado.
// ============================================================
import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../../context/AuthContext';
import { usersService, type UserFromAPI, type CreateUserData, type UpdateUserData } from '../../services/usersService';
import { employeesService, type EmployeeFromAPI } from '../../services/employeesService';
import Modal from '../../shared/components/Modal';
import Badge from '../../shared/components/Badge';
import { IconPlus, IconEdit, IconSearch, IconShield, IconRefresh } from '../../shared/components/Icons';

// ── Tipos y constantes ────────────────────────────────────────
const ROLES = [
  { value: 'administrador',  label: 'Administrador' },
  { value: 'administrativo', label: 'Administrativo' },
  { value: 'profesional',    label: 'Profesional' },
  { value: 'enfermero',      label: 'Enfermero/a' },
  { value: 'cocinero',       label: 'Cocinero/a' },
  { value: 'chofer',         label: 'Chofer' },
  { value: 'mantenimiento',  label: 'Mantenimiento' },
];

const EMPLOYMENT_TYPE_LABELS: Record<string, string> = {
  planta:      'Empleado (Planta)',
  contrato:    'Empleado (Contrato)',
  monotributo: 'Empleado (Monotributo)',
  pasante:     'Pasante',
  becario:     'Becario',
  aspirante:   'Aspirante',
};

const EMPLOYMENT_TYPE_COLORS: Record<string, 'green' | 'blue' | 'purple' | 'yellow' | 'gray'> = {
  planta:      'green',
  contrato:    'green',
  monotributo: 'green',
  pasante:     'blue',
  becario:     'purple',
  aspirante:   'yellow',
};

function getRoleLabel(role: string) {
  return ROLES.find(r => r.value === role)?.label ?? role;
}

function Avatar({ name, photo }: { name: string; photo?: string | null }) {
  if (photo && photo.startsWith('data:')) {
    return <img src={photo} alt={name} className="w-9 h-9 rounded-full object-cover border border-slate-200" />;
  }
  const initials = name.split(' ').map(p => p[0]).join('').toUpperCase().slice(0, 2);
  return (
    <div className="w-9 h-9 rounded-full bg-slate-700 flex items-center justify-center text-white text-xs font-semibold flex-shrink-0">
      {initials}
    </div>
  );
}

// ── Formulario de usuario ─────────────────────────────────────
interface UserFormData {
  name: string;
  email: string;
  role: string;
  password: string;
  employee_id: string;
}

const emptyForm: UserFormData = {
  name: '', email: '', role: 'administrativo', password: '', employee_id: '',
};

function UserForm({
  initial,
  employees,
  onSave,
  onCancel,
  loading,
  error,
  isEdit,
}: {
  initial: UserFormData;
  employees: EmployeeFromAPI[];
  onSave: (d: UserFormData) => void;
  onCancel: () => void;
  loading: boolean;
  error: string;
  isEdit: boolean;
}) {
  const [form, setForm] = useState<UserFormData>(initial);

  useEffect(() => { setForm(initial); }, [initial]);

  const set = (field: keyof UserFormData, value: string) =>
    setForm(prev => ({ ...prev, [field]: value }));

  // Al elegir empleado, auto-rellenar nombre y email
  const handleEmployeeChange = (empId: string) => {
    set('employee_id', empId);
    if (empId) {
      const emp = employees.find(e => String(e.id) === empId);
      if (emp) {
        setForm(prev => ({
          ...prev,
          employee_id: empId,
          name:  prev.name  || `${emp.first_name} ${emp.last_name}`,
          email: prev.email || emp.email || '',
        }));
      }
    }
  };

  return (
    <form onSubmit={e => { e.preventDefault(); onSave(form); }} className="space-y-4">
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-3 py-2 rounded text-sm">{error}</div>
      )}

      {/* Vincular a empleado */}
      <div>
        <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1">
          Vincular a Empleado / Pasante / Becario
        </label>
        <select
          value={form.employee_id}
          onChange={e => handleEmployeeChange(e.target.value)}
          className="w-full border border-slate-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-400 bg-white"
        >
          <option value="">— Sin vinculación (usuario independiente) —</option>
          {employees.map(emp => (
            <option key={emp.id} value={String(emp.id)}>
              {emp.last_name}, {emp.first_name} — {emp.position}
              {emp.employment_type ? ` (${EMPLOYMENT_TYPE_LABELS[emp.employment_type] || emp.employment_type})` : ''}
            </option>
          ))}
        </select>
        <p className="text-xs text-slate-400 mt-1">
          Los aspirantes no pueden tener usuario del sistema.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Nombre */}
        <div>
          <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1">
            Nombre completo <span className="text-red-500">*</span>
          </label>
          <input
            required
            value={form.name}
            onChange={e => set('name', e.target.value)}
            className="w-full border border-slate-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-400"
            placeholder="Nombre y apellido"
          />
        </div>

        {/* Email */}
        <div>
          <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1">
            Email <span className="text-red-500">*</span>
          </label>
          <input
            required
            type="email"
            value={form.email}
            onChange={e => set('email', e.target.value)}
            className="w-full border border-slate-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-400"
            placeholder="usuario@institución.org"
          />
        </div>

        {/* Rol */}
        <div>
          <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1">
            Rol en el sistema <span className="text-red-500">*</span>
          </label>
          <select
            required
            value={form.role}
            onChange={e => set('role', e.target.value)}
            className="w-full border border-slate-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-400 bg-white"
          >
            {ROLES.map(r => (
              <option key={r.value} value={r.value}>{r.label}</option>
            ))}
          </select>
        </div>

        {/* Contraseña */}
        <div>
          <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1">
            Contraseña {isEdit ? '(dejar en blanco para no cambiar)' : <span className="text-red-500">*</span>}
          </label>
          <input
            required={!isEdit}
            type="password"
            value={form.password}
            onChange={e => set('password', e.target.value)}
            className="w-full border border-slate-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-400"
            placeholder={isEdit ? '••••••••' : 'Mínimo 8 caracteres'}
            minLength={isEdit ? undefined : 8}
          />
        </div>
      </div>

      <div className="flex justify-end gap-3 pt-2 border-t border-slate-100">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 text-sm border border-slate-300 rounded text-slate-600 hover:bg-slate-50"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={loading}
          className="px-4 py-2 text-sm bg-slate-800 text-white rounded hover:bg-slate-700 disabled:opacity-50"
        >
          {loading ? 'Guardando...' : isEdit ? 'Actualizar usuario' : 'Crear usuario'}
        </button>
      </div>
    </form>
  );
}

// ── Página principal ──────────────────────────────────────────
export default function UsersPage() {
  const { user: me } = useAuth();

  const [users,     setUsers]     = useState<UserFromAPI[]>([]);
  const [employees, setEmployees] = useState<EmployeeFromAPI[]>([]);
  const [loading,   setLoading]   = useState(true);
  const [error,     setError]     = useState('');

  // Filtros
  const [search,    setSearch]    = useState('');
  const [roleFilter,setRoleFilter]= useState('');

  // Modales
  const [showModal, setShowModal] = useState(false);
  const [editing,   setEditing]   = useState<UserFromAPI | null>(null);
  const [formError, setFormError] = useState('');
  const [saving,    setSaving]    = useState(false);

  // Cargar usuarios y empleados disponibles
  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [usersRes, empRes] = await Promise.all([
        usersService.list({ search, role: roleFilter }),
        employeesService.list({ limit: 200 }),
      ]);
      if (usersRes.success && usersRes.data) setUsers(usersRes.data);
      else setError(usersRes.message || 'Error al cargar usuarios');

      // Solo empleados, pasantes y becarios pueden tener usuario
      if (empRes.success && empRes.data) {
        setEmployees(
          (empRes.data as EmployeeFromAPI[]).filter(
            e => e.employment_type !== 'aspirante'
          )
        );
      }
    } catch {
      setError('No se pudo conectar al servidor');
    } finally {
      setLoading(false);
    }
  }, [search, roleFilter]);

  useEffect(() => { loadData(); }, [loadData]);

  // Abrir formulario nuevo
  const handleNew = () => {
    setEditing(null);
    setFormError('');
    setShowModal(true);
  };

  // Abrir formulario edición
  const handleEdit = (u: UserFromAPI) => {
    setEditing(u);
    setFormError('');
    setShowModal(true);
  };

  // Guardar
  const handleSave = async (form: UserFormData) => {
    setSaving(true);
    setFormError('');
    try {
      if (editing) {
        // Edición
        const data: UpdateUserData = {
          name:  form.name,
          email: form.email,
          role:  form.role,
          employee_id: form.employee_id ? parseInt(form.employee_id) : null,
        };
        if (form.password) data.password = form.password;
        const res = await usersService.update(editing.id, data);
        if (res.success) {
          setShowModal(false);
          loadData();
        } else {
          setFormError(res.message || 'Error al actualizar');
        }
      } else {
        // Crear
        const data: CreateUserData = {
          name:  form.name,
          email: form.email,
          role:  form.role,
          password: form.password,
          employee_id: form.employee_id ? parseInt(form.employee_id) : null,
        };
        const res = await usersService.create(data);
        if (res.success) {
          setShowModal(false);
          loadData();
        } else {
          setFormError(res.message || 'Error al crear usuario');
        }
      }
    } catch {
      setFormError('Error de conexión con el servidor');
    } finally {
      setSaving(false);
    }
  };

  // Activar / desactivar
  const handleToggle = async (u: UserFromAPI) => {
    if (u.id === me?.id) return;
    const action = u.active ? 'desactivar' : 'activar';
    if (!confirm(`¿Confirma ${action} al usuario "${u.name}"?`)) return;
    try {
      const res = await usersService.toggleStatus(u.id, !u.active);
      if (res.success) loadData();
      else alert(res.message || 'Error al cambiar estado');
    } catch {
      alert('Error de conexión');
    }
  };

  // Formulario inicial
  const getInitialForm = (): UserFormData => {
    if (!editing) return emptyForm;
    return {
      name:        editing.name,
      email:       editing.email,
      role:        editing.role,
      password:    '',
      employee_id: editing.employee_id ? String(editing.employee_id) : '',
    };
  };

  // Filtro local por búsqueda (complementa el filtro del backend)
  const filtered = users.filter(u => {
    if (!search) return true;
    const q = search.toLowerCase();
    return u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
  });

  return (
    <div className="p-6 max-w-6xl mx-auto">

      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-xl font-semibold text-slate-800">Usuarios del Sistema</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Gestión de acceso al sistema SIGECI
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={loadData}
            className="p-2 border border-slate-300 rounded text-slate-500 hover:bg-slate-50"
            title="Actualizar"
          >
            <IconRefresh className="w-4 h-4" />
          </button>
          {me?.role === 'administrador' && (
            <button
              onClick={handleNew}
              className="flex items-center gap-2 px-4 py-2 bg-slate-800 text-white rounded text-sm hover:bg-slate-700"
            >
              <IconPlus className="w-4 h-4" />
              Nuevo usuario
            </button>
          )}
        </div>
      </div>

      {/* Filtros */}
      <div className="flex flex-col sm:flex-row gap-3 mb-5">
        <div className="relative flex-1">
          <IconSearch className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Buscar por nombre o email..."
            className="w-full pl-9 pr-3 py-2 border border-slate-300 rounded text-sm focus:outline-none focus:ring-2 focus:ring-slate-400"
          />
        </div>
        <select
          value={roleFilter}
          onChange={e => setRoleFilter(e.target.value)}
          className="border border-slate-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-slate-400 bg-white"
        >
          <option value="">Todos los roles</option>
          {ROLES.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
        </select>
      </div>

      {/* Error global */}
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4 text-sm">{error}</div>
      )}

      {/* Tabla */}
      {loading ? (
        <div className="text-center py-12 text-slate-400 text-sm">Cargando usuarios...</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-12 text-slate-400 text-sm">No se encontraron usuarios</div>
      ) : (
        <div className="bg-white border border-slate-200 rounded overflow-hidden">

          {/* Desktop — tabla */}
          <table className="w-full hidden md:table">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Usuario</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Rol</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Tipo / Cargo</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Último acceso</th>
                <th className="text-left px-4 py-3 text-xs font-semibold text-slate-500 uppercase tracking-wide">Estado</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.map(u => (
                <tr key={u.id} className={`hover:bg-slate-50 ${!u.active ? 'opacity-50' : ''}`}>
                  {/* Usuario */}
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <Avatar name={u.name} photo={u.photo_url} />
                      <div>
                        <p className="text-sm font-medium text-slate-800">
                          {u.name}
                          {u.id === me?.id && (
                            <span className="ml-2 text-xs text-slate-400">(yo)</span>
                          )}
                        </p>
                        <p className="text-xs text-slate-400">{u.email}</p>
                      </div>
                    </div>
                  </td>
                  {/* Rol */}
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-1.5 text-sm text-slate-600">
                      <IconShield className="w-3.5 h-3.5 text-slate-400" />
                      {getRoleLabel(u.role)}
                    </div>
                  </td>
                  {/* Tipo de empleo / cargo */}
                  <td className="px-4 py-3">
                    {u.employment_type ? (
                      <div className="space-y-0.5">
                        <Badge
                          label={EMPLOYMENT_TYPE_LABELS[u.employment_type] || u.employment_type}
                          color={EMPLOYMENT_TYPE_COLORS[u.employment_type] || 'gray'}
                        />
                        {u.position && (
                          <p className="text-xs text-slate-400">{u.position}</p>
                        )}
                      </div>
                    ) : (
                      <span className="text-xs text-slate-400">Sin vinculación</span>
                    )}
                  </td>
                  {/* Último acceso */}
                  <td className="px-4 py-3 text-xs text-slate-400">
                    {u.last_login
                      ? new Date(u.last_login).toLocaleString('es-AR', {
                          day: '2-digit', month: '2-digit', year: 'numeric',
                          hour: '2-digit', minute: '2-digit',
                        })
                      : 'Nunca'}
                  </td>
                  {/* Estado */}
                  <td className="px-4 py-3">
                    <Badge
                      label={u.active ? 'Activo' : 'Inactivo'}
                      color={u.active ? 'green' : 'gray'}
                    />
                  </td>
                  {/* Acciones */}
                  <td className="px-4 py-3">
                    {me?.role === 'administrador' && (
                      <div className="flex items-center gap-2 justify-end">
                        <button
                          onClick={() => handleEdit(u)}
                          className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded"
                          title="Editar"
                        >
                          <IconEdit className="w-4 h-4" />
                        </button>
                        {u.id !== me?.id && (
                          <button
                            onClick={() => handleToggle(u)}
                            className={`text-xs px-2 py-1 rounded border ${
                              u.active
                                ? 'border-red-200 text-red-600 hover:bg-red-50'
                                : 'border-green-200 text-green-600 hover:bg-green-50'
                            }`}
                          >
                            {u.active ? 'Desactivar' : 'Activar'}
                          </button>
                        )}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Mobile — tarjetas */}
          <div className="md:hidden divide-y divide-slate-100">
            {filtered.map(u => (
              <div key={u.id} className={`p-4 ${!u.active ? 'opacity-50' : ''}`}>
                <div className="flex items-start gap-3">
                  <Avatar name={u.name} photo={u.photo_url} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-medium text-slate-800">{u.name}</p>
                        <p className="text-xs text-slate-400">{u.email}</p>
                      </div>
                      <Badge label={u.active ? 'Activo' : 'Inactivo'} color={u.active ? 'green' : 'gray'} />
                    </div>
                    <div className="flex flex-wrap gap-2 mt-2">
                      <span className="text-xs text-slate-500">{getRoleLabel(u.role)}</span>
                      {u.employment_type && (
                        <Badge
                          label={EMPLOYMENT_TYPE_LABELS[u.employment_type] || u.employment_type}
                          color={EMPLOYMENT_TYPE_COLORS[u.employment_type] || 'gray'}
                        />
                      )}
                    </div>
                    {me?.role === 'administrador' && (
                      <div className="flex gap-2 mt-3">
                        <button
                          onClick={() => handleEdit(u)}
                          className="text-xs px-3 py-1 border border-slate-300 rounded text-slate-600 hover:bg-slate-50"
                        >
                          Editar
                        </button>
                        {u.id !== me?.id && (
                          <button
                            onClick={() => handleToggle(u)}
                            className={`text-xs px-3 py-1 rounded border ${
                              u.active
                                ? 'border-red-200 text-red-600 hover:bg-red-50'
                                : 'border-green-200 text-green-600 hover:bg-green-50'
                            }`}
                          >
                            {u.active ? 'Desactivar' : 'Activar'}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Contador */}
      {!loading && (
        <p className="text-xs text-slate-400 mt-3">
          {filtered.length} usuario{filtered.length !== 1 ? 's' : ''} encontrado{filtered.length !== 1 ? 's' : ''}
        </p>
      )}

      {/* Modal crear / editar */}
      <Modal
        open={showModal}
        onClose={() => setShowModal(false)}
        title={editing ? `Editar usuario: ${editing.name}` : 'Nuevo usuario del sistema'}
        size="lg"
      >
        <UserForm
          initial={getInitialForm()}
          employees={employees}
          onSave={handleSave}
          onCancel={() => setShowModal(false)}
          loading={saving}
          error={formError}
          isEdit={!!editing}
        />
      </Modal>
    </div>
  );
}
