import { useState, useEffect, useCallback } from 'react';
import { formatDate } from '../../utils/dateUtils';
import { persons as mockPersons, type Person } from '../../store/mockData';
import Badge from '../../shared/components/Badge';
import Modal from '../../shared/components/Modal';
import PersonForm from './PersonForm';
import PersonDetail from './PersonDetail';
import { Avatar } from '../../shared/components/PhotoUpload';
import { useAuth } from '../../context/AuthContext';
import { personsService, type PersonFromAPI } from '../../services/personsService';
import { resolvePhotoUrl } from '../../services/uploadService';
import {
  IconSearch, IconPlus, IconEye, IconEdit,
  IconWarning, IconUser, IconCalendar, IconHeart, IconRefresh,
} from '../../shared/components/Icons';

interface Props {
  serviceType: 'centro_de_dia' | 'hogar_con_centro_de_dia';
}

const statusBadge = (status: string): { label: string; color: 'green' | 'yellow' | 'red' | 'blue' | 'orange' | 'gray' } => {
  const map: Record<string, { label: string; color: 'green' | 'yellow' | 'red' | 'blue' | 'orange' | 'gray' }> = {
    active:       { label: 'Activo',        color: 'green'  },
    inactive:     { label: 'Inactivo',      color: 'gray'   },
    discharged:   { label: 'Egresado',      color: 'orange' },
    hospitalized: { label: 'Hospitalizado', color: 'yellow' },
  };
  return map[status] || { label: status, color: 'gray' };
};

function cudStatus(expiration: string): 'ok' | 'expiring' | 'expired' {
  const today = new Date();
  const exp   = new Date(expiration);
  const in30  = new Date();
  in30.setDate(today.getDate() + 30);
  if (exp < today)  return 'expired';
  if (exp <= in30)  return 'expiring';
  return 'ok';
}

function calcAge(birthDate: string): number {
  const today = new Date();
  const birth = new Date(birthDate);
  let age = today.getFullYear() - birth.getFullYear();
  const m = today.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && today.getDate() < birth.getDate())) age--;
  return age;
}

function apiToPerson(p: PersonFromAPI): Person {
  return {
    id:                      p.id,
    photo_url:               p.photo_url || '',
    first_name:              p.first_name,
    last_name:               p.last_name,
    dni:                     p.dni,
    birth_date:              p.birth_date,
    gender:                  p.gender || '',
    address:                 p.address || '',
    city:                    p.city || '',
    province:                p.province || '',
    phone:                   p.phone || '',
    service_type:            p.service_type,
    admission_date:          p.admission_date,
    discharge_date:          p.discharge_date,
    discharge_reason:        p.discharge_reason,
    cud_number:              p.cud_number || '',
    cud_expiration:          p.cud_expiration || '',
    diagnosis:               p.diagnosis || '',
    health_insurance:        p.health_insurance || '',
    health_insurance_number: p.health_insurance_number || '',
    blood_type:              p.blood_type || '',
    allergies:               p.allergies || '',
    dietary_restrictions:    p.dietary_restrictions || '',
    mobility:                (p.mobility as Person['mobility'])    || 'independiente',
    communication:           (p.communication as Person['communication']) || 'verbal',
    status:                  p.status as Person['status'],
    notes:                   p.notes || '',
    active:                  p.active,
    created_at:              p.created_at,
    updated_at:              p.updated_at,
    family_contacts:         [],
  };
}

const LIMITED_ROLES = ['cocinero', 'chofer'];
const HEALTH_ROLES  = ['administrador', 'administrativo', 'profesional', 'enfermero'];

export default function PersonsListPage({ serviceType }: Props) {
  const { user } = useAuth();
  const [list,         setList]         = useState<Person[]>([]);
  const [loading,      setLoading]      = useState(true);
  const [usingMock,    setUsingMock]    = useState(false);
  const [search,       setSearch]       = useState('');
  const [statusFilter, setStatusFilter] = useState('active');
  const [showForm,     setShowForm]     = useState(false);
  const [editPerson,   setEditPerson]   = useState<Person | null>(null);
  const [viewPerson,   setViewPerson]   = useState<Person | null>(null);
  const [error,        setError]        = useState('');

  const isLimited = user && LIMITED_ROLES.includes(user.role);
  const canEdit   = user && HEALTH_ROLES.includes(user.role);
  const isCD      = serviceType === 'centro_de_dia';
  const label     = isCD ? 'Centro de Día' : 'Hogar';
  const avatarColor = isCD ? 'bg-sky-100 text-sky-700' : 'bg-violet-100 text-violet-700';

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await personsService.list({
        service_type: serviceType,
        status: statusFilter !== 'all' ? statusFilter : undefined,
        search: search || undefined,
      });
      if (res.success && res.data) {
        setList(res.data.map(apiToPerson));
        setUsingMock(false);
      } else {
        throw new Error(res.message || 'Error al cargar datos');
      }
    } catch {
      setList(
        mockPersons
          .filter(p => p.service_type === serviceType)
          .filter(p => statusFilter === 'all' || p.status === statusFilter)
      );
      setUsingMock(true);
    } finally {
      setLoading(false);
    }
  }, [serviceType, statusFilter, search]);

  useEffect(() => { loadData(); }, [loadData]);

  const handleSave = async (data: Partial<Person>) => {
    if (usingMock) {
      if (editPerson) {
        setList(prev => prev.map(p =>
          p.id === editPerson.id ? { ...p, ...data, updated_at: new Date().toISOString() } : p
        ));
        if (viewPerson?.id === editPerson.id) setViewPerson(prev => prev ? { ...prev, ...data } : null);
      } else {
        const np: Person = {
          id: Date.now(), active: true,
          photo_url: data.photo_url || '', first_name: data.first_name || '',
          last_name: data.last_name || '', dni: data.dni || '',
          birth_date: data.birth_date || '', gender: data.gender || '',
          address: data.address || '', city: data.city || '', province: data.province || '',
          phone: data.phone || '', service_type: serviceType,
          admission_date: data.admission_date || new Date().toISOString().split('T')[0],
          discharge_date: null, discharge_reason: null,
          cud_number: data.cud_number || '', cud_expiration: data.cud_expiration || '',
          diagnosis: data.diagnosis || '', health_insurance: data.health_insurance || '',
          health_insurance_number: data.health_insurance_number || '',
          blood_type: data.blood_type || '', allergies: data.allergies || '',
          dietary_restrictions: data.dietary_restrictions || '',
          mobility: data.mobility || 'independiente', communication: data.communication || 'verbal',
          status: 'active', notes: data.notes || '',
          created_at: new Date().toISOString(), updated_at: new Date().toISOString(),
          family_contacts: [],
        };
        setList(prev => [...prev, np]);
      }
    } else {
      try {
        if (editPerson) {
          const { family_contacts: _fc, ...dataWithoutContacts } = data;
          const res = await personsService.update(editPerson.id, {
            ...dataWithoutContacts,
            service_type: serviceType,
          });
          if (res.success && res.data) {
            const updated = apiToPerson(res.data);
            setList(prev => prev.map(p => p.id === updated.id ? updated : p));
            if (viewPerson?.id === updated.id) setViewPerson(updated);
          }
        } else {
          const { family_contacts: _fc2, ...createData } = data;
          const res = await personsService.create({ ...createData, service_type: serviceType });
          if (res.success && res.data) {
            await loadData();
          }
        }
      } catch {
        setError('Error al guardar. Verificá la conexión con el servidor.');
        return;
      }
    }
    setShowForm(false);
    setEditPerson(null);
  };

  const filtered = usingMock
    ? list.filter(p => {
        const matchSearch =
          p.first_name.toLowerCase().includes(search.toLowerCase()) ||
          p.last_name.toLowerCase().includes(search.toLowerCase())  ||
          p.dni.includes(search);
        return matchSearch && p.active;
      })
    : list;

  const openEdit = (p: Person) => {
    setEditPerson(p);
    setShowForm(true);
    setViewPerson(null);
  };

  return (
    <div className="p-5 sm:p-7 max-w-7xl mx-auto">

      {/* Encabezado */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-5 border-b border-gray-200">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className={`text-xs font-semibold px-2 py-0.5 rounded border ${
              isCD
                ? 'bg-sky-50 text-sky-700 border-sky-200'
                : 'bg-violet-50 text-violet-700 border-violet-200'
            }`}>
              {isCD ? 'Centro de Día' : 'Hogar con Centro de Día'}
            </span>
            {usingMock && (
              <span className="text-xs font-medium px-2 py-0.5 rounded border bg-amber-50 text-amber-700 border-amber-200">
                Modo demo
              </span>
            )}
          </div>
          <h1 className="text-xl font-bold text-gray-900">{label}</h1>
          <p className="text-gray-500 text-sm mt-0.5">
            {isCD
              ? 'Personas que asisten durante el día y regresan a su domicilio'
              : 'Personas que residen de forma permanente en la institución'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={loadData}
            className="p-2 rounded border border-gray-200 text-gray-500 hover:bg-gray-50 transition-colors"
            title="Actualizar"
          >
            <IconRefresh className="w-4 h-4" />
          </button>
          {canEdit && (
            <button
              onClick={() => { setEditPerson(null); setShowForm(true); }}
              className="inline-flex items-center gap-2 bg-slate-800 hover:bg-slate-900 text-white px-4 py-2 rounded text-sm font-medium transition-colors"
            >
              <IconPlus className="w-4 h-4" />
              Agregar persona
            </button>
          )}
        </div>
      </div>

      {error && (
        <div className="mb-4 bg-red-50 border border-red-200 text-red-700 rounded px-4 py-3 text-sm flex items-center justify-between">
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
            onChange={(e) => setSearch(e.target.value)}
            className="w-full border border-gray-300 rounded pl-9 pr-4 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-slate-400 focus:border-slate-400 bg-white"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-slate-400 bg-white text-gray-700"
        >
          <option value="all">Todos los estados</option>
          <option value="active">Activos</option>
          <option value="inactive">Inactivos</option>
          <option value="hospitalized">Hospitalizados</option>
          <option value="discharged">Egresados</option>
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
          <p className="text-xs text-gray-400 mb-4 uppercase tracking-wide">
            {filtered.length} persona{filtered.length !== 1 ? 's' : ''} encontrada{filtered.length !== 1 ? 's' : ''}
          </p>

          {/* Tabla desktop */}
          <div className="hidden lg:block bg-white border border-gray-200 rounded overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-200">
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Persona</th>
                  {!isLimited && (
                    <>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Obra Social</th>
                      <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Ingreso</th>
                    </>
                  )}
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">CUD</th>
                  <th className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Estado</th>
                  <th className="px-4 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {filtered.map((p) => {
                  const cudSt    = p.cud_expiration ? cudStatus(p.cud_expiration) : 'ok';
                  const badge    = statusBadge(p.status);
                  const age      = p.birth_date ? calcAge(p.birth_date) : null;
                  const initials = `${p.first_name.charAt(0)}${p.last_name.charAt(0)}`.toUpperCase();
                  const photoUrl = resolvePhotoUrl(p.photo_url);
                  return (
                    <tr
                      key={p.id}
                      className={`hover:bg-gray-50 transition-colors ${cudSt === 'expired' ? 'bg-red-50/30' : ''}`}
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <Avatar photoUrl={photoUrl} initials={initials} size="sm" colorClass={avatarColor} />
                          <div>
                            <p className="font-medium text-gray-900">{p.last_name}, {p.first_name}</p>
                            <p className="text-xs text-gray-400">
                              DNI {p.dni}{age !== null ? ` · ${age} años` : ''}
                            </p>
                          </div>
                        </div>
                      </td>
                      {!isLimited && (
                        <>
                          <td className="px-4 py-3 text-xs text-gray-500">{p.health_insurance || '—'}</td>
                          <td className="px-4 py-3 text-xs text-gray-500">{formatDate(p.admission_date)}</td>
                        </>
                      )}
                      <td className="px-4 py-3">
                        {p.cud_expiration ? (
                          <span className={`flex items-center gap-1 text-xs font-medium ${
                            cudSt === 'expired'  ? 'text-red-600'   :
                            cudSt === 'expiring' ? 'text-amber-600' : 'text-emerald-600'
                          }`}>
                            {cudSt !== 'ok' && <IconWarning className="w-3.5 h-3.5" />}
                            {cudSt === 'expired'  ? 'Vencido'    :
                             cudSt === 'expiring' ? 'Por vencer' : 'Vigente'}
                          </span>
                        ) : (
                          <span className="text-xs text-gray-400">Sin CUD</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <Badge label={badge.label} color={badge.color} />
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1 justify-end">
                          <button
                            onClick={() => setViewPerson(p)}
                            className="p-1.5 rounded text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors"
                            title="Ver ficha"
                          >
                            <IconEye className="w-4 h-4" />
                          </button>
                          {canEdit && (
                            <button
                              onClick={() => openEdit(p)}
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
                      <p className="text-sm">No se encontraron personas en este servicio</p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Tarjetas mobile */}
          <div className="lg:hidden space-y-3">
            {filtered.map((p) => {
              const cudSt    = p.cud_expiration ? cudStatus(p.cud_expiration) : 'ok';
              const badge    = statusBadge(p.status);
              const age      = p.birth_date ? calcAge(p.birth_date) : null;
              const initials = `${p.first_name.charAt(0)}${p.last_name.charAt(0)}`.toUpperCase();
              const photoUrl = resolvePhotoUrl(p.photo_url);
              return (
                <div
                  key={p.id}
                  className={`bg-white border rounded p-4 ${
                    cudSt === 'expired'  ? 'border-red-200'   :
                    cudSt === 'expiring' ? 'border-amber-200' : 'border-gray-200'
                  }`}
                >
                  {cudSt !== 'ok' && (
                    <div className={`flex items-center gap-1.5 text-xs font-medium mb-3 ${
                      cudSt === 'expired' ? 'text-red-600' : 'text-amber-600'
                    }`}>
                      <IconWarning className="w-3.5 h-3.5" />
                      CUD {cudSt === 'expired' ? 'vencido' : 'por vencer'} · {formatDate(p.cud_expiration)}
                    </div>
                  )}
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <Avatar photoUrl={photoUrl} initials={initials} size="md" colorClass={avatarColor} />
                      <div>
                        <p className="font-semibold text-gray-900 text-sm">{p.last_name}, {p.first_name}</p>
                        <p className="text-xs text-gray-400">{age !== null ? `${age} años` : ''} · DNI {p.dni}</p>
                      </div>
                    </div>
                    <Badge label={badge.label} color={badge.color} />
                  </div>
                  {!isLimited && (
                    <div className="grid grid-cols-2 gap-1 text-xs text-gray-500 mb-3">
                      <span className="flex items-center gap-1"><IconHeart className="w-3 h-3" /> {p.health_insurance || '—'}</span>
                      <span className="flex items-center gap-1"><IconCalendar className="w-3 h-3" /> {formatDate(p.admission_date)}</span>
                    </div>
                  )}
                  <div className="flex gap-2 pt-3 border-t border-gray-100">
                    <button
                      onClick={() => setViewPerson(p)}
                      className="flex-1 flex items-center justify-center gap-1 text-xs font-medium py-1.5 rounded border border-gray-200 text-gray-600 hover:bg-gray-50 transition-colors"
                    >
                      <IconEye className="w-3.5 h-3.5" /> Ver ficha
                    </button>
                    {canEdit && (
                      <button
                        onClick={() => openEdit(p)}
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
                <p className="text-sm">No se encontraron personas en este servicio</p>
              </div>
            )}
          </div>
        </>
      )}

      {/* Modal formulario */}
      {canEdit && (
        <Modal
          open={showForm}
          onClose={() => { setShowForm(false); setEditPerson(null); }}
          title={editPerson ? `Editar registro` : `Nuevo registro — ${label}`}
          size="xl"
        >
          <PersonForm
            initial={editPerson}
            serviceType={serviceType}
            onSave={handleSave}
            onCancel={() => { setShowForm(false); setEditPerson(null); }}
          />
        </Modal>
      )}

      {/* Modal detalle */}
      <Modal
        open={!!viewPerson}
        onClose={() => setViewPerson(null)}
        title={`Ficha — ${label}`}
        size="xl"
      >
        {viewPerson && (
          <PersonDetail
            person={viewPerson}
            onEdit={canEdit ? () => openEdit(viewPerson) : undefined}
            onUpdate={(updated) => {
              setList(prev => prev.map(p => p.id === updated.id ? updated : p));
              setViewPerson(updated);
            }}
          />
        )}
      </Modal>
    </div>
  );
}