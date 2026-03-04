import { useState } from 'react';
import { type Person, type FamilyContact, familyContacts as initialContacts } from '../../store/mockData';
import Badge from '../../shared/components/Badge';
import { Avatar } from '../../shared/components/PhotoUpload';
import { useAuth } from '../../context/AuthContext';
import { formatDate } from '../../utils/dateUtils';
import {
  IconEdit, IconUser, IconUsers, IconHeart, IconDocument,
  IconWarning, IconCheck, IconX, IconPlus, IconPhone, IconLock,
} from '../../shared/components/Icons';
import DocumentsPanel from '../../shared/components/DocumentsPanel';
interface Props {
  person: Person;
  onEdit?: () => void;
  onUpdate: (updated: Person) => void;
}
type Tab = 'personal' | 'familia' | 'salud' | 'documentos';
function cudStatus(expiration: string): 'ok' | 'expiring' | 'expired' {
  const today = new Date();
  const exp   = new Date(expiration);
  const in30  = new Date();
  in30.setDate(today.getDate() + 30);
  if (exp < today) return 'expired';
  if (exp <= in30) return 'expiring';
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
function Row({ label, value }: { label: string; value: string | boolean | null | undefined }) {
  if (value === null || value === undefined || value === '') return null;
  return (
    <div className="flex flex-col sm:flex-row sm:items-start gap-1 sm:gap-4 py-2.5 border-b border-gray-100 last:border-0">
      <span className="text-xs font-medium text-gray-400 uppercase tracking-wide sm:w-44 flex-shrink-0 pt-0.5">
        {label}
      </span>
      <span className="text-sm text-gray-800">
        {typeof value === 'boolean' ? (value ? 'Sí' : 'No') : value}
      </span>
    </div>
  );
}
const HEALTH_ROLES = ['administrador', 'administrativo', 'profesional', 'enfermero'];
const tabs: { id: Tab; label: string; icon: React.ReactNode }[] = [
  { id: 'personal',   label: 'Datos Personales', icon: <IconUser className="w-3.5 h-3.5" />     },
  { id: 'familia',    label: 'Familia',           icon: <IconUsers className="w-3.5 h-3.5" />    },
  { id: 'salud',      label: 'Salud',             icon: <IconHeart className="w-3.5 h-3.5" />    },
  { id: 'documentos', label: 'Documentos',        icon: <IconDocument className="w-3.5 h-3.5" /> },
];
export default function PersonDetail({ person, onEdit, onUpdate }: Props) {
  const { user }    = useAuth();
  const [activeTab, setActiveTab] = useState<Tab>('personal');
  const [contacts, setContacts]   = useState<FamilyContact[]>(
    initialContacts.filter((c) => c.person_id === person.id && c.active)
  );
  const [showContactForm, setShowContactForm] = useState(false);
  const [contactForm, setContactForm] = useState({
    first_name: '', last_name: '', relationship: '', phone: '',
    phone_secondary: '', email: '', dni: '', address: '',
    is_legal_guardian: false, is_primary_contact: false, is_emergency_contact: false, notes: '',
  });
  const canSeeHealth = user && HEALTH_ROLES.includes(user.role);
  const isAdmin      = user && ['administrador', 'administrativo'].includes(user.role);
  const isCD         = person.service_type === 'centro_de_dia';
  const cudSt    = person.cud_expiration ? cudStatus(person.cud_expiration) : 'ok';
  const age      = person.birth_date ? calcAge(person.birth_date) : null;
  const initials = `${person.first_name.charAt(0)}${person.last_name.charAt(0)}`.toUpperCase();
  const avatarColor = isCD ? 'bg-sky-100 text-sky-700' : 'bg-violet-100 text-violet-700';
  const handleAddContact = () => {
    if (!contactForm.first_name || !contactForm.last_name || !contactForm.phone) {
      alert('Nombre, apellido y teléfono son obligatorios');
      return;
    }
    const newContact: FamilyContact = {
      id:                   Date.now(),
      person_id:            person.id,
      relationship:         contactForm.relationship,
      first_name:           contactForm.first_name,
      last_name:            contactForm.last_name,
      dni:                  contactForm.dni,
      phone:                contactForm.phone,
      phone_secondary:      contactForm.phone_secondary,
      email:                contactForm.email,
      address:              contactForm.address,
      is_legal_guardian:    contactForm.is_legal_guardian,
      is_primary_contact:   contactForm.is_primary_contact,
      is_emergency_contact: contactForm.is_emergency_contact,
      notes:                contactForm.notes,
      active:               true,
      created_at:           new Date().toISOString(),
    };
    setContacts((prev) => [...prev, newContact]);
    setShowContactForm(false);
    setContactForm({
      first_name: '', last_name: '', relationship: '', phone: '',
      phone_secondary: '', email: '', dni: '', address: '',
      is_legal_guardian: false, is_primary_contact: false, is_emergency_contact: false, notes: '',
    });
    onUpdate({ ...person, family_contacts: [...(person.family_contacts || []), newContact] });
  };
  const handleRemoveContact = (id: number) => {
    if (!confirm('¿Eliminar este contacto?')) return;
    setContacts((prev) => prev.filter((c) => c.id !== id));
  };
  return (
    <div>
      {/* Cabecera con foto */}
      <div className="flex items-start gap-4 mb-5 pb-5 border-b border-gray-200">
        <Avatar photoUrl={person.photo_url} initials={initials} size="lg" colorClass={avatarColor} />
        <div className="flex-1 min-w-0">
          <h3 className="text-lg font-bold text-gray-900">
            {person.last_name}, {person.first_name}
          </h3>
          {age !== null && (
            <p className="text-sm text-gray-500">{age} años · DNI {person.dni}</p>
          )}
          <div className="flex flex-wrap gap-2 mt-2.5">
            <span className={`text-xs px-2 py-0.5 rounded border font-medium ${
              isCD
                ? 'bg-sky-50 text-sky-700 border-sky-200'
                : 'bg-violet-50 text-violet-700 border-violet-200'
            }`}>
              {isCD ? 'Centro de Día' : 'Hogar con Centro de Día'}
            </span>
            <Badge
              label={
                person.status === 'active'       ? 'Activo'        :
                person.status === 'hospitalized' ? 'Hospitalizado' :
                person.status === 'discharged'   ? 'Egresado'      : 'Inactivo'
              }
              color={
                person.status === 'active'       ? 'green'  :
                person.status === 'hospitalized' ? 'yellow' : 'gray'
              }
              size="md"
            />
            {cudSt === 'expired' && (
              <span className="flex items-center gap-1 text-xs px-2 py-0.5 rounded border bg-red-50 text-red-700 border-red-200 font-medium">
                <IconWarning className="w-3 h-3" /> CUD vencido
              </span>
            )}
            {cudSt === 'expiring' && (
              <span className="flex items-center gap-1 text-xs px-2 py-0.5 rounded border bg-amber-50 text-amber-700 border-amber-200 font-medium">
                <IconWarning className="w-3 h-3" /> CUD por vencer
              </span>
            )}
          </div>
        </div>
        {onEdit && (
          <button
            onClick={onEdit}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded border border-gray-200 text-xs font-medium text-gray-600 hover:bg-gray-50 transition-colors flex-shrink-0"
          >
            <IconEdit className="w-3.5 h-3.5" />
            Editar
          </button>
        )}
      </div>
      {/* Pestañas */}
      <div className="flex border-b border-gray-200 mb-5 overflow-x-auto">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold uppercase tracking-wide whitespace-nowrap border-b-2 transition-colors -mb-px ${
              activeTab === tab.id
                ? 'border-slate-800 text-slate-800'
                : 'border-transparent text-gray-400 hover:text-gray-600 hover:border-gray-300'
            }`}
          >
            {tab.icon}
            {tab.label}
          </button>
        ))}
      </div>
      {/* ── Datos Personales ── */}
      {activeTab === 'personal' && (
        <div>
          <Row label="DNI"                 value={person.dni} />
          <Row label="Fecha de nacimiento" value={formatDate(person.birth_date)} />
          <Row label="Género"              value={person.gender} />
          <Row label="Teléfono"            value={person.phone} />
          <Row label="Domicilio legal"     value={person.address} />
          <Row label="Ciudad"              value={person.city} />
          <Row label="Provincia"           value={person.province} />
          <Row label="Fecha de ingreso"    value={formatDate(person.admission_date)} />
          {person.discharge_date && (
            <>
              <Row label="Fecha de egreso"  value={formatDate(person.discharge_date)} />
              <Row label="Motivo de egreso" value={person.discharge_reason} />
            </>
          )}
          {person.notes && (
            <div className="mt-4 bg-gray-50 border border-gray-200 rounded p-4">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-2">
                Observaciones
              </p>
              <p className="text-sm text-gray-700">{person.notes}</p>
            </div>
          )}
          {isAdmin && person.status === 'active' && (
            <div className="mt-5 pt-5 border-t border-gray-200">
              <button
                onClick={() => {
                  if (confirm(`¿Registrar el egreso de ${person.first_name} ${person.last_name}?`)) {
                    onUpdate({
                      ...person,
                      status: 'discharged',
                      discharge_date: new Date().toISOString().split('T')[0],
                    });
                  }
                }}
                className="text-sm border border-orange-200 text-orange-700 bg-orange-50 hover:bg-orange-100 font-medium px-4 py-2 rounded transition-colors"
              >
                Registrar Egreso
              </button>
            </div>
          )}
        </div>
      )}
      {/* ── Familia ── */}
      {activeTab === 'familia' && (
        <div>
          <div className="flex items-center justify-between mb-4">
            <p className="text-sm font-semibold text-gray-700">
              Contactos familiares y referentes ({contacts.length})
            </p>
            {isAdmin && (
              <button
                onClick={() => setShowContactForm(true)}
                className="inline-flex items-center gap-1 text-xs font-medium px-3 py-1.5 rounded border border-gray-300 text-gray-600 hover:bg-gray-50 transition-colors"
              >
                <IconPlus className="w-3.5 h-3.5" /> Agregar
              </button>
            )}
          </div>
          {contacts.length === 0 ? (
            <div className="text-center py-10 text-gray-400 border border-dashed border-gray-200 rounded">
              <IconUsers className="w-7 h-7 mx-auto mb-2 opacity-40" />
              <p className="text-sm">No hay contactos familiares registrados</p>
            </div>
          ) : (
            <div className="space-y-3">
              {contacts.map((c) => (
                <div key={c.id} className="border border-gray-200 rounded p-4">
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="font-semibold text-gray-900 text-sm">
                          {c.last_name}, {c.first_name}
                        </p>
                        {c.relationship && (
                          <span className="text-xs text-gray-500 bg-gray-100 px-2 py-0.5 rounded capitalize">
                            {c.relationship}
                          </span>
                        )}
                      </div>
                      <div className="space-y-0.5 text-xs text-gray-500">
                        <p className="flex items-center gap-1.5">
                          <IconPhone className="w-3 h-3" /> {c.phone}
                          {c.phone_secondary && ` · ${c.phone_secondary}`}
                        </p>
                        {c.email   && <p>{c.email}</p>}
                        {c.address && <p>{c.address}</p>}
                      </div>
                      {(c.is_legal_guardian || c.is_primary_contact || c.is_emergency_contact) && (
                        <div className="flex flex-wrap gap-1 mt-2">
                          {c.is_legal_guardian    && <Badge label="Tutor legal"        color="purple" />}
                          {c.is_primary_contact   && <Badge label="Contacto principal" color="blue"   />}
                          {c.is_emergency_contact && <Badge label="Emergencia"         color="red"    />}
                        </div>
                      )}
                      {c.notes && (
                        <p className="text-xs text-gray-400 mt-2 italic">{c.notes}</p>
                      )}
                    </div>
                    {isAdmin && (
                      <button
                        onClick={() => handleRemoveContact(c.id)}
                        className="ml-3 p-1 rounded text-gray-300 hover:text-red-500 hover:bg-red-50 transition-colors"
                        title="Eliminar contacto"
                      >
                        <IconX className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
          {showContactForm && (
            <div className="mt-4 border border-gray-200 rounded p-4 bg-gray-50">
              <p className="text-sm font-semibold text-gray-700 mb-4">Nuevo contacto familiar</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mb-3">
                {[
                  { k: 'first_name',      label: 'Nombre *'             },
                  { k: 'last_name',       label: 'Apellido *'           },
                  { k: 'relationship',    label: 'Parentesco'           },
                  { k: 'phone',           label: 'Teléfono *'           },
                  { k: 'phone_secondary', label: 'Teléfono alternativo' },
                  { k: 'email',           label: 'Correo electrónico'   },
                  { k: 'dni',             label: 'DNI'                  },
                  { k: 'address',         label: 'Dirección'            },
                ].map(({ k, label }) => (
                  <div key={k}>
                    <label className="block text-xs font-medium text-gray-600 mb-1 uppercase tracking-wide">
                      {label}
                    </label>
                    <input
                      type="text"
                      value={contactForm[k as keyof typeof contactForm] as string}
                      onChange={(e) => setContactForm((p) => ({ ...p, [k]: e.target.value }))}
                      className="w-full border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-slate-400 bg-white"
                    />
                  </div>
                ))}
              </div>
              <div className="flex flex-wrap gap-4 mb-4">
                {[
                  { key: 'is_legal_guardian',    label: 'Tutor legal'         },
                  { key: 'is_primary_contact',   label: 'Contacto principal'  },
                  { key: 'is_emergency_contact', label: 'Contacto emergencia' },
                ].map(({ key, label }) => (
                  <label key={key} className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={contactForm[key as keyof typeof contactForm] as boolean}
                      onChange={(e) => setContactForm((p) => ({ ...p, [key]: e.target.checked }))}
                      className="rounded border-gray-300"
                    />
                    {label}
                  </label>
                ))}
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setShowContactForm(false)}
                  className="flex-1 border border-gray-300 text-gray-600 py-2 rounded text-sm font-medium hover:bg-gray-100 transition-colors"
                >
                  Cancelar
                </button>
                <button
                  onClick={handleAddContact}
                  className="flex-1 bg-slate-800 hover:bg-slate-900 text-white py-2 rounded text-sm font-semibold transition-colors"
                >
                  Guardar contacto
                </button>
              </div>
            </div>
          )}
        </div>
      )}
      {/* ── Salud ── */}
      {activeTab === 'salud' && (
        <div>
          {!canSeeHealth ? (
            <div className="text-center py-12 text-gray-400 border border-dashed border-gray-200 rounded">
              <IconLock className="w-7 h-7 mx-auto mb-2 opacity-40" />
              <p className="text-sm font-medium text-gray-500">Acceso restringido</p>
              <p className="text-xs text-gray-400 mt-1">
                No cuenta con permisos para ver los datos de salud
              </p>
            </div>
          ) : (
            <div>
              <div className={`flex items-start gap-3 p-4 rounded border mb-5 ${
                cudSt === 'expired'  ? 'bg-red-50 border-red-200'     :
                cudSt === 'expiring' ? 'bg-amber-50 border-amber-200' :
                                      'bg-emerald-50 border-emerald-200'
              }`}>
                <span className={`mt-0.5 flex-shrink-0 ${
                  cudSt === 'expired'  ? 'text-red-500'   :
                  cudSt === 'expiring' ? 'text-amber-500' : 'text-emerald-500'
                }`}>
                  {cudSt === 'ok'
                    ? <IconCheck className="w-4 h-4" />
                    : <IconWarning className="w-4 h-4" />
                  }
                </span>
                <div>
                  <p className={`text-sm font-semibold ${
                    cudSt === 'expired'  ? 'text-red-700'   :
                    cudSt === 'expiring' ? 'text-amber-700' : 'text-emerald-700'
                  }`}>
                    CUD · {person.cud_number || 'Sin número registrado'}
                  </p>
                  <p className={`text-xs mt-0.5 ${
                    cudSt === 'expired'  ? 'text-red-600'   :
                    cudSt === 'expiring' ? 'text-amber-600' : 'text-emerald-600'
                  }`}>
                    Vencimiento: {formatDate(person.cud_expiration)} ·{' '}
                    {cudSt === 'expired'  ? 'VENCIDO'    :
                     cudSt === 'expiring' ? 'Por vencer' : 'Vigente'}
                  </p>
                </div>
              </div>
              <Row label="Diagnóstico"         value={person.diagnosis} />
              <Row label="Obra Social"         value={person.health_insurance} />
              <Row label="Nº de afiliado"      value={person.health_insurance_number} />
              <Row label="Grupo sanguíneo"     value={person.blood_type} />
              <Row label="Alergias"            value={person.allergies} />
              <Row label="Restricciones alim." value={person.dietary_restrictions} />
              <Row label="Movilidad"           value={person.mobility?.replace(/_/g, ' ')} />
              <Row label="Comunicación"        value={person.communication?.replace(/_/g, ' ')} />
            </div>
          )}
        </div>
      )}
      {/* ── Documentos ── */}
      {activeTab === 'documentos' && (
        <div>
          {person.id ? (
            <DocumentsPanel
              entityType="person"
              entityId={person.id}
              canEdit={!!isAdmin}
            />
          ) : (
            <div className="text-center py-8 text-gray-400 text-sm">
              Guardá el registro primero para poder agregar documentos.
            </div>
          )}
        </div>
      )}
    </div>
  );
}