import { useState } from 'react';
import { toDateInput } from '../../utils/dateUtils';
import { type Person } from '../../store/mockData';
import PhotoUpload from '../../shared/components/PhotoUpload';
import { uploadPhoto } from '../../services/uploadService';

interface Props {
  initial: Person | null;
  serviceType: 'centro_de_dia' | 'hogar_con_centro_de_dia';
  onSave: (data: Partial<Person>) => void;
  onCancel: () => void;
}

const genders              = ['masculino', 'femenino', 'no_binario', 'prefiero_no_decir'];
const bloodTypes           = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const mobilityOptions      = ['independiente', 'asistida', 'silla_de_ruedas', 'cama'];
const communicationOptions = ['verbal', 'no_verbal', 'limitada', 'signos'];

// Convierte cualquier ruta de foto a URL completa para mostrar en <img>
function toFullUrl(path: string | null | undefined): string {
  if (!path) return '';
  if (path.startsWith('data:')) return path;           // base64
  if (path.startsWith('http')) return path;             // URL completa
  if (path.startsWith('/')) return window.location.origin + path; // ruta relativa
  return window.location.origin + '/uploads/photos/' + path;
}

export default function PersonForm({ initial, serviceType, onSave, onCancel }: Props) {
  // Guardamos la URL completa para mostrar el preview
  const [photoDisplay, setPhotoDisplay] = useState<string>(
    toFullUrl(initial?.photo_url)
  );
  // Guardamos la foto nueva en base64 solo cuando el usuario selecciona una nueva
  const [photoNew, setPhotoNew] = useState<string>('');

  const [form, setForm] = useState({
    first_name:              initial?.first_name              || '',
    last_name:               initial?.last_name               || '',
    dni:                     initial?.dni                     || '',
    birth_date:              toDateInput(initial?.birth_date)  || '',
    gender:                  initial?.gender                  || '',
    address:                 initial?.address                 || '',
    city:                    initial?.city                    || '',
    province:                initial?.province                || '',
    phone:                   initial?.phone                   || '',
    admission_date:          toDateInput(initial?.admission_date) || new Date().toISOString().split('T')[0],
    cud_number:              initial?.cud_number              || '',
    cud_expiration:          toDateInput(initial?.cud_expiration) || '',
    diagnosis:               initial?.diagnosis               || '',
    health_insurance:        initial?.health_insurance        || '',
    health_insurance_number: initial?.health_insurance_number || '',
    blood_type:              initial?.blood_type              || '',
    allergies:               initial?.allergies               || '',
    dietary_restrictions:    initial?.dietary_restrictions    || '',
    mobility:                initial?.mobility                || 'independiente',
    communication:           initial?.communication           || 'verbal',
    notes:                   initial?.notes                   || '',
  });

  const [error,  setError]  = useState('');
  const [saving, setSaving] = useState(false);

  const set = (field: string, value: string) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  // Cuando el usuario selecciona una foto nueva
  const handlePhotoChange = (base64: string) => {
    setPhotoDisplay(base64); // mostrar preview
    setPhotoNew(base64);     // marcar como foto nueva a subir
  };

  const handleSubmit = async () => {
    if (!form.first_name || !form.last_name || !form.dni || !form.birth_date || !form.admission_date) {
      setError('Nombre, apellido, DNI, fecha de nacimiento y fecha de ingreso son obligatorios.');
      return;
    }
    setError('');
    setSaving(true);
    try {
      let finalPhotoUrl = initial?.photo_url || '';

      // Solo subir si el usuario seleccionó una foto nueva
      if (photoNew && photoNew.startsWith('data:')) {
        const blob = await fetch(photoNew).then(r => r.blob());
        const file = new File([blob], 'photo.jpg', { type: 'image/jpeg' });
        finalPhotoUrl = await uploadPhoto(file);
      }

      onSave({
        ...form,
        photo_url:     finalPhotoUrl,
        service_type:  serviceType,
        mobility:      form.mobility      as Person['mobility'],
        communication: form.communication as Person['communication'],
      });
    } finally {
      setSaving(false);
    }
  };

  const initials = form.first_name && form.last_name
    ? `${form.first_name.charAt(0)}${form.last_name.charAt(0)}`.toUpperCase()
    : '?';

  const isCD = serviceType === 'centro_de_dia';

  const inp = (label: string, key: string, type = 'text', placeholder = '') => (
    <div>
      <label className="block text-xs font-medium text-gray-600 mb-1 uppercase tracking-wide">{label}</label>
      <input
        type={type}
        value={form[key as keyof typeof form] as string}
        onChange={(e) => set(key, e.target.value)}
        placeholder={placeholder}
        className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-slate-400 focus:border-slate-400 bg-white"
      />
    </div>
  );

  const sel = (label: string, key: string, options: string[]) => (
    <div>
      <label className="block text-xs font-medium text-gray-600 mb-1 uppercase tracking-wide">{label}</label>
      <select
        value={form[key as keyof typeof form] as string}
        onChange={(e) => set(key, e.target.value)}
        className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-slate-400 bg-white"
      >
        <option value="">Seleccionar...</option>
        {options.map((o) => (
          <option key={o} value={o}>
            {o.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())}
          </option>
        ))}
      </select>
    </div>
  );

  return (
    <div className="space-y-6">

      {/* Foto de perfil */}
      <div className="flex items-center gap-5 pb-5 border-b border-gray-100">
        <div className="relative">
          <PhotoUpload
            value={photoDisplay}
            onChange={handlePhotoChange}
            initials={initials}
            size="lg"
          />
          <span className={`absolute -bottom-1 -right-1 text-xs font-semibold px-1.5 py-0.5 rounded border ${
            isCD
              ? 'bg-sky-50 text-sky-700 border-sky-200'
              : 'bg-violet-50 text-violet-700 border-violet-200'
          }`}>
            {isCD ? 'CD' : 'HCD'}
          </span>
        </div>
        <div>
          <p className="text-sm font-medium text-gray-700">Fotografía</p>
          <p className="text-xs text-gray-400 mt-0.5">
            Pasá el cursor sobre la imagen para cambiarla.<br />
            JPG, PNG o WEBP · Máximo 2 MB
          </p>
          <p className={`text-xs font-medium mt-1 ${isCD ? 'text-sky-600' : 'text-violet-600'}`}>
            {isCD ? 'Centro de Día' : 'Hogar con Centro de Día'}
          </p>
        </div>
      </div>

      {/* Datos personales */}
      <div>
        <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">Datos Personales</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {inp('Nombre *',              'first_name',    'text', 'Nombre')}
          {inp('Apellido *',            'last_name',     'text', 'Apellido')}
          {inp('DNI *',                 'dni',           'text', 'Número de documento')}
          {inp('Fecha de nacimiento *', 'birth_date',    'date')}
          {sel('Género',                'gender',        genders)}
          {inp('Teléfono',              'phone',         'text', '011-0000-0000')}
          {inp('Dirección',             'address',       'text', 'Calle y número')}
          {inp('Ciudad',                'city',          'text', 'Ciudad')}
          {inp('Provincia',             'province',      'text', 'Provincia')}
          {inp('Fecha de ingreso *',    'admission_date','date')}
        </div>
      </div>

      {/* CUD y Obra Social */}
      <div>
        <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">CUD y Cobertura Médica</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {inp('N° CUD',              'cud_number',              'text', 'CUD-2024-00000')}
          {inp('Vencimiento CUD',     'cud_expiration',          'date')}
          {inp('Obra Social',         'health_insurance',        'text', 'OSDE, IOMA...')}
          {inp('N° de Afiliado',      'health_insurance_number', 'text', 'Número de afiliado')}
          {sel('Grupo Sanguíneo',     'blood_type',              bloodTypes)}
        </div>
      </div>

      {/* Salud */}
      <div>
        <h3 className="text-xs font-bold text-gray-500 uppercase tracking-wider mb-3">Salud y Funcionamiento</h3>
        <div className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1 uppercase tracking-wide">Diagnóstico principal</label>
            <textarea
              value={form.diagnosis}
              onChange={(e) => set('diagnosis', e.target.value)}
              rows={2}
              className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-slate-400 resize-none"
              placeholder="Diagnóstico principal..."
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {inp('Alergias',                   'allergies',            'text', 'Alergias conocidas')}
            {inp('Restricciones alimentarias', 'dietary_restrictions', 'text', 'Sin gluten, sin lactosa...')}
            {sel('Movilidad',                  'mobility',             mobilityOptions)}
            {sel('Comunicación',               'communication',        communicationOptions)}
          </div>
        </div>
      </div>

      {/* Notas */}
      <div>
        <label className="block text-xs font-bold text-gray-500 mb-1 uppercase tracking-wider">Observaciones</label>
        <textarea
          value={form.notes}
          onChange={(e) => set('notes', e.target.value)}
          rows={3}
          className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-slate-400 resize-none"
          placeholder="Información adicional relevante..."
        />
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded px-4 py-3 text-sm">
          {error}
        </div>
      )}

      <div className="flex gap-3 pt-2 border-t border-gray-100">
        <button
          onClick={onCancel}
          className="flex-1 border border-gray-300 text-gray-700 py-2.5 rounded text-sm font-medium hover:bg-gray-50 transition-colors"
        >
          Cancelar
        </button>
        <button
          onClick={handleSubmit}
          disabled={saving}
          className="flex-1 bg-slate-800 hover:bg-slate-900 text-white py-2.5 rounded text-sm font-semibold transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
        >
          {saving ? 'Guardando...' : initial ? 'Guardar Cambios' : 'Crear'}
        </button>
      </div>
    </div>
  );
}