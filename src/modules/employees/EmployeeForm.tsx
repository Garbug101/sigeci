import { useState } from 'react';
import { toDateInput } from '../../utils/dateUtils';
import PhotoUpload from '../../shared/components/PhotoUpload';
import { uploadPhoto } from '../../services/uploadService';

export interface EmployeeData {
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
}

interface Props {
  initial?: Partial<EmployeeData> & { id?: number } | null;
  onSave: (data: EmployeeData) => void;
  onCancel: () => void;
}

const SITUATIONS = [
  { value: 'administrador',  label: 'Administrador'  },
  { value: 'administrativo', label: 'Administrativo' },
  { value: 'profesional',    label: 'Profesional'    },
  { value: 'enfermero',      label: 'Enfermero'      },
  { value: 'auxiliar',       label: 'Auxiliar'       },
  { value: 'tallerista',     label: 'Tallerista'     },
  { value: 'cocinero',       label: 'Cocinero'       },
  { value: 'chofer',         label: 'Chofer'         },
  { value: 'mantenimiento',  label: 'Mantenimiento'  },
  { value: 'becario',        label: 'Becario'        },
  { value: 'postulante',     label: 'Postulante'     },
];

const EMPLOYMENT_TYPES = [
  { value: 'planta',      label: 'Planta permanente' },
  { value: 'contrato',    label: 'Contrato'          },
  { value: 'monotributo', label: 'Monotributo'       },
  { value: 'ad_honorem',  label: 'Ad honorem'        },
  { value: 'pasante',     label: 'Pasante'           },
  { value: 'becario',     label: 'Becario'           },
  { value: 'postulante',  label: 'Postulante'        },
];

const STATUSES = [
  { value: 'active',     label: 'Activo'     },
  { value: 'inactive',   label: 'Inactivo'   },
  { value: 'licencia',   label: 'Licencia'   },
  { value: 'postulante', label: 'Postulante' },
];

const DEPARTMENTS = [
  'Salud', 'Administración', 'Servicios', 'Educación',
  'Talleres', 'Transporte', 'Mantenimiento', 'Cocina',
];

const GENDERS = [
  { value: 'masculino',  label: 'Masculino'  },
  { value: 'femenino',   label: 'Femenino'   },
  { value: 'no_binario', label: 'No binario' },
  { value: 'otro',       label: 'Otro'       },
];

// Convierte cualquier ruta de foto a URL completa para mostrar en <img>
function toFullUrl(path: string | null | undefined): string {
  if (!path) return '';
  if (path.startsWith('data:')) return path;
  if (path.startsWith('http')) return path;
  if (path.startsWith('/')) return window.location.origin + path;
  return window.location.origin + '/uploads/photos/' + path;
}

function Field({ label, required, children }: {
  label: string; required?: boolean; children: React.ReactNode
}) {
  return (
    <div>
      <label className="block text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">
        {label}{required && <span className="text-red-400 ml-0.5">*</span>}
      </label>
      {children}
    </div>
  );
}

const inputClass  = "w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-slate-400 focus:border-slate-400 bg-white";
const selectClass = inputClass;

export default function EmployeeForm({ initial, onSave, onCancel }: Props) {
  const [saving, setSaving] = useState(false);

  // Estado separado para display y para foto nueva
  const [photoDisplay, setPhotoDisplay] = useState<string>(
    toFullUrl(initial?.photo_url)
  );
  const [photoNew, setPhotoNew] = useState<string>('');

  const [form, setForm] = useState<EmployeeData>({
    first_name:              initial?.first_name              || '',
    last_name:               initial?.last_name               || '',
    dni:                     initial?.dni                     || '',
    birth_date:              toDateInput(initial?.birth_date)  || '',
    gender:                  initial?.gender                  || '',
    address:                 initial?.address                 || '',
    city:                    initial?.city                    || '',
    province:                initial?.province                || '',
    phone:                   initial?.phone                   || '',
    email:                   initial?.email                   || '',
    position:                initial?.position                || '',
    department:              initial?.department              || '',
    hire_date:               toDateInput(initial?.hire_date)   || '',
    employment_type:         initial?.employment_type         || 'planta',
    situation:               initial?.situation               || 'profesional',
    status:                  initial?.status                  || 'active',
    has_system_access:       initial?.has_system_access       || false,
    cuit:                    initial?.cuit                    || '',
    cuil:                    initial?.cuil                    || '',
    health_insurance:        initial?.health_insurance        || '',
    emergency_contact_name:  initial?.emergency_contact_name  || '',
    emergency_contact_phone: initial?.emergency_contact_phone || '',
    notes:                   initial?.notes                   || '',
    photo_url:               initial?.photo_url               || null,
  });

  const set = (field: keyof EmployeeData, value: string | boolean | null) => {
    setForm(prev => ({ ...prev, [field]: value }));
  };

  const handlePhotoChange = (base64: string) => {
    setPhotoDisplay(base64);
    setPhotoNew(base64);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.first_name.trim() || !form.last_name.trim() || !form.dni.trim()) return;
    setSaving(true);
    try {
      let finalPhotoUrl = initial?.photo_url || null;

      // Solo subir si el usuario seleccionó una foto nueva
      if (photoNew && photoNew.startsWith('data:')) {
        const blob = await fetch(photoNew).then(r => r.blob());
        const file = new File([blob], 'photo.jpg', { type: 'image/jpeg' });
        finalPhotoUrl = await uploadPhoto(file);
      }

      onSave({ ...form, photo_url: finalPhotoUrl });
    } finally {
      setSaving(false);
    }
  };

  const initials = form.first_name && form.last_name
    ? `${form.first_name.charAt(0)}${form.last_name.charAt(0)}`.toUpperCase()
    : '?';

  return (
    <form onSubmit={handleSubmit} className="space-y-6">

      {/* ✅ Foto — alineada a la izquierda con leyenda igual que PersonForm */}
      <div className="flex items-center gap-5 pb-5 border-b border-gray-100">
        <div className="flex-shrink-0">
          <PhotoUpload
            value={photoDisplay}
            onChange={handlePhotoChange}
            initials={initials}
            size="lg"
          />
        </div>
        <div>
          <p className="text-sm font-medium text-gray-700">Fotografía</p>
          <p className="text-xs text-gray-400 mt-0.5">
            Pasá el cursor sobre la imagen para cambiarla.<br />
            JPG, PNG o WEBP · Máximo 2 MB
          </p>
        </div>
      </div>

      {/* Situación y tipo */}
      <div>
        <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
          Situación en la institución
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Field label="Situación" required>
            <select
              value={form.situation}
              onChange={e => set('situation', e.target.value)}
              className={selectClass}
              required
            >
              <option value="">Seleccionar...</option>
              {SITUATIONS.map(s => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
          </Field>
          <Field label="Tipo de contrato">
            <select
              value={form.employment_type}
              onChange={e => set('employment_type', e.target.value)}
              className={selectClass}
            >
              {EMPLOYMENT_TYPES.map(t => (
                <option key={t.value} value={t.value}>{t.label}</option>
              ))}
            </select>
          </Field>
          <Field label="Estado">
            <select
              value={form.status}
              onChange={e => set('status', e.target.value)}
              className={selectClass}
            >
              {STATUSES.map(s => (
                <option key={s.value} value={s.value}>{s.label}</option>
              ))}
            </select>
          </Field>
        </div>
      </div>

      {/* Datos personales */}
      <div>
        <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
          Datos personales
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Apellido" required>
            <input
              type="text"
              value={form.last_name}
              onChange={e => set('last_name', e.target.value)}
              className={inputClass}
              required
            />
          </Field>
          <Field label="Nombre" required>
            <input
              type="text"
              value={form.first_name}
              onChange={e => set('first_name', e.target.value)}
              className={inputClass}
              required
            />
          </Field>
          <Field label="DNI" required>
            <input
              type="text"
              value={form.dni}
              onChange={e => set('dni', e.target.value)}
              className={inputClass}
              required
            />
          </Field>
          <Field label="Fecha de nacimiento">
            <input
              type="date"
              value={form.birth_date}
              onChange={e => set('birth_date', e.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label="Género">
            <select
              value={form.gender}
              onChange={e => set('gender', e.target.value)}
              className={selectClass}
            >
              <option value="">Seleccionar...</option>
              {GENDERS.map(g => (
                <option key={g.value} value={g.value}>{g.label}</option>
              ))}
            </select>
          </Field>
          <Field label="CUIL">
            <input
              type="text"
              value={form.cuil}
              onChange={e => set('cuil', e.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label="CUIT">
            <input
              type="text"
              value={form.cuit}
              onChange={e => set('cuit', e.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label="Obra social">
            <input
              type="text"
              value={form.health_insurance}
              onChange={e => set('health_insurance', e.target.value)}
              className={inputClass}
            />
          </Field>
        </div>
      </div>

      {/* Contacto */}
      <div>
        <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
          Contacto
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Teléfono">
            <input
              type="tel"
              value={form.phone}
              onChange={e => set('phone', e.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label="Email">
            <input
              type="email"
              value={form.email}
              onChange={e => set('email', e.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label="Dirección">
            <input
              type="text"
              value={form.address}
              onChange={e => set('address', e.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label="Ciudad">
            <input
              type="text"
              value={form.city}
              onChange={e => set('city', e.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label="Provincia">
            <input
              type="text"
              value={form.province}
              onChange={e => set('province', e.target.value)}
              className={inputClass}
            />
          </Field>
        </div>
      </div>

      {/* Datos laborales */}
      <div>
        <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
          Datos laborales
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Cargo / Profesión">
            <input
              type="text"
              value={form.position}
              onChange={e => set('position', e.target.value)}
              className={inputClass}
              placeholder="Ej: Psicólogo, Enfermero..."
            />
          </Field>
          <Field label="Área / Departamento">
            <select
              value={form.department}
              onChange={e => set('department', e.target.value)}
              className={selectClass}
            >
              <option value="">Seleccionar...</option>
              {DEPARTMENTS.map(d => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </Field>
          <Field label="Fecha de ingreso">
            <input
              type="date"
              value={form.hire_date}
              onChange={e => set('hire_date', e.target.value)}
              className={inputClass}
            />
          </Field>
        </div>
      </div>

      {/* Contacto emergencia */}
      <div>
        <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
          Contacto de emergencia
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Nombre">
            <input
              type="text"
              value={form.emergency_contact_name}
              onChange={e => set('emergency_contact_name', e.target.value)}
              className={inputClass}
            />
          </Field>
          <Field label="Teléfono">
            <input
              type="tel"
              value={form.emergency_contact_phone}
              onChange={e => set('emergency_contact_phone', e.target.value)}
              className={inputClass}
            />
          </Field>
        </div>
      </div>

      {/* Observaciones */}
      <div>
        <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
          Observaciones
        </h3>
        <textarea
          value={form.notes}
          onChange={e => set('notes', e.target.value)}
          rows={3}
          className={inputClass}
          placeholder="Observaciones generales..."
        />
      </div>

      {/* Botones */}
      <div className="flex justify-end gap-3 pt-4 border-t border-gray-100">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 rounded border border-gray-200 text-sm font-medium text-gray-600 hover:bg-gray-50 transition-colors"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2 rounded bg-slate-800 hover:bg-slate-900 text-white text-sm font-medium transition-colors disabled:opacity-50"
        >
          {saving ? 'Guardando...' : initial?.id ? 'Guardar cambios' : 'Guardar'}
        </button>
      </div>
    </form>
  );
}