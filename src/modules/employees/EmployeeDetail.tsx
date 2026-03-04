import { useState } from 'react';
import { formatDate } from '../../utils/dateUtils';
import DocumentsPanel from '../../shared/components/DocumentsPanel';
import { Avatar } from '../../shared/components/PhotoUpload';
import { resolvePhotoUrl } from '../../services/uploadService';
import Badge from '../../shared/components/Badge';
import {
  IconEdit, IconUser, IconPhone, IconMail,
  IconLocation, IconBriefcase,
} from '../../shared/components/Icons';
interface Props {
  employee: {
    id: number;
    first_name: string;
    last_name: string;
    dni?: string;
    birth_date?: string;
    gender?: string;
    address?: string;
    city?: string;
    province?: string;
    phone?: string;
    email?: string;
    position?: string;
    department?: string;
    hire_date?: string;
    employment_type?: string;
    situation?: string;
    status?: string;
    cuil?: string;
    cuit?: string;
    health_insurance?: string;
    emergency_contact_name?: string;
    emergency_contact_phone?: string;
    notes?: string;
    photo_url?: string;
    active?: boolean;
    created_at?: string;
  };
  onEdit?: () => void;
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
const EMPLOYMENT_LABELS: Record<string, string> = {
  planta:      'Planta permanente',
  contrato:    'Contrato',
  monotributo: 'Monotributo',
  ad_honorem:  'Ad honorem',
  pasante:     'Pasante',
  becario:     'Becario',
  postulante:  'Postulante',
};
const STATUS_MAP: Record<string, { label: string; color: 'green' | 'yellow' | 'gray' | 'blue' }> = {
  active:     { label: 'Activo',     color: 'green'  },
  inactive:   { label: 'Inactivo',   color: 'gray'   },
  licencia:   { label: 'Licencia',   color: 'yellow' },
  postulante: { label: 'Postulante', color: 'blue'   },
};
type Tab = 'datos' | 'documentos';
function Field({ label, value }: { label: string; value?: string | null }) {
  return (
    <div>
      <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-0.5">{label}</p>
      <p className="text-sm text-gray-800">{value || '—'}</p>
    </div>
  );
}
export default function EmployeeDetail({ employee, onEdit }: Props) {
  const [tab, setTab] = useState<Tab>('datos');
  const initials = `${employee.first_name?.charAt(0) || ''}${employee.last_name?.charAt(0) || ''}`.toUpperCase();
  const photoUrl = resolvePhotoUrl(employee.photo_url || '');
  const badge    = STATUS_MAP[employee.status || 'active'] || { label: employee.status || '', color: 'gray' as const };
  const sitLabel = SITUATION_LABELS[employee.situation || ''] || employee.situation || '—';
  const empLabel = EMPLOYMENT_LABELS[employee.employment_type || ''] || employee.employment_type || '—';
  const TABS: { id: Tab; label: string }[] = [
    { id: 'datos',      label: 'Datos Personales' },
    { id: 'documentos', label: 'Documentos'       },
  ];
  return (
    <div>
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 mb-6 pb-5 border-b border-gray-200">
        <Avatar
          photoUrl={photoUrl}
          initials={initials}
          size="lg"
          colorClass="bg-slate-100 text-slate-700"
        />
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <h2 className="text-lg font-bold text-gray-900">
              {employee.last_name}, {employee.first_name}
            </h2>
            <Badge label={badge.label} color={badge.color} />
          </div>
          <div className="flex flex-wrap gap-2 text-xs">
            {employee.situation && (
              <span className="px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-100 font-medium">
                {sitLabel}
              </span>
            )}
            {employee.employment_type && (
              <span className="px-2 py-0.5 rounded-full bg-gray-100 text-gray-600 border border-gray-200">
                {empLabel}
              </span>
            )}
            {employee.position && (
              <span className="px-2 py-0.5 rounded-full bg-gray-100 text-gray-600 border border-gray-200">
                {employee.position}
              </span>
            )}
          </div>
        </div>
        {onEdit && (
          <button
            onClick={onEdit}
            className="inline-flex items-center gap-2 px-4 py-2 rounded border border-gray-200 text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
          >
            <IconEdit className="w-4 h-4" />
            Editar
          </button>
        )}
      </div>
      {/* Pestañas */}
      <div className="flex border-b border-gray-200 mb-6">
        {TABS.map(t => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
              tab === t.id
                ? 'border-slate-800 text-slate-800'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>
      {/* Datos Personales */}
      {tab === 'datos' && (
        <div className="space-y-6">
          <div>
            <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-2">
              <IconUser className="w-3.5 h-3.5" /> Datos personales
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              <Field label="DNI"              value={employee.dni} />
              <Field label="Fecha nacimiento" value={formatDate(employee.birth_date)} />
              <Field label="Género"           value={employee.gender} />
              <Field label="CUIL"             value={employee.cuil} />
              <Field label="CUIT"             value={employee.cuit} />
              <Field label="Obra social"      value={employee.health_insurance} />
            </div>
          </div>
          <div>
            <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-2">
              <IconPhone className="w-3.5 h-3.5" /> Contacto
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              <Field label="Teléfono" value={employee.phone} />
              <Field label="Email"    value={employee.email} />
            </div>
          </div>
          <div>
            <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-2">
              <IconLocation className="w-3.5 h-3.5" /> Domicilio
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              <Field label="Dirección" value={employee.address} />
              <Field label="Ciudad"    value={employee.city} />
              <Field label="Provincia" value={employee.province} />
            </div>
          </div>
          <div>
            <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-2">
              <IconBriefcase className="w-3.5 h-3.5" /> Datos laborales
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              <Field label="Cargo"            value={employee.position} />
              <Field label="Área"             value={employee.department} />
              <Field label="Fecha de ingreso" value={formatDate(employee.hire_date)} />
              <Field label="Tipo contrato"    value={empLabel} />
              <Field label="Situación"        value={sitLabel} />
            </div>
          </div>
          {(employee.emergency_contact_name || employee.emergency_contact_phone) && (
            <div>
              <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3 flex items-center gap-2">
                <IconPhone className="w-3.5 h-3.5" /> Contacto de emergencia
              </h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                <Field label="Nombre"   value={employee.emergency_contact_name} />
                <Field label="Teléfono" value={employee.emergency_contact_phone} />
              </div>
            </div>
          )}
          {employee.email && (
            <div>
              <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2 flex items-center gap-2">
                <IconMail className="w-3.5 h-3.5" /> Correo electrónico
              </h3>
              <a
                href={`mailto:${employee.email}`}
                className="text-sm text-slate-700 hover:underline"
              >
                {employee.email}
              </a>
            </div>
          )}
          {employee.notes && (
            <div>
              <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
                Observaciones
              </h3>
              <p className="text-sm text-gray-700 bg-gray-50 rounded p-3 border border-gray-100">
                {employee.notes}
              </p>
            </div>
          )}
          <div className="pt-2 border-t border-gray-100">
            <p className="text-xs text-gray-400">
              Legajo #{employee.id} · Registrado el {formatDate(employee.created_at)}
            </p>
          </div>
        </div>
      )}
      {/* Documentos */}
      {tab === 'documentos' && (
        <DocumentsPanel
          entityType="employee"
          entityId={employee.id}
        />
      )}
    </div>
  );
}