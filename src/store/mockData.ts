// ============================================================
// SIGECI – Datos de prueba (mock store)
// Simula la base de datos en memoria para el frontend standalone
// ============================================================

export type Role =
  | 'administrador'
  | 'administrativo'
  | 'profesional'
  | 'enfermero'
  | 'cocinero'
  | 'chofer'
  | 'mantenimiento';

export interface User {
  id: number;
  email: string;
  password: string;
  name: string;
  role: Role;
  active: boolean;
  last_login: string | null;
  created_at: string;
}

export interface Employee {
  id: number;
  first_name: string;
  last_name: string;
  dni: string;
  photo_url: string | null;
  birth_date: string;
  gender: string;
  address: string;
  city: string;
  province: string;
  phone: string;
  email: string;
  position: string;
  department: string;
  hire_date: string | null;
  employment_type: 'planta' | 'contrato' | 'monotributo' | 'aspirante';
  status: 'active' | 'inactive' | 'aspirante' | 'licencia';
  has_system_access: boolean;
  cuit: string;
  cuil: string;
  health_insurance: string;
  emergency_contact_name: string;
  emergency_contact_phone: string;
  notes: string;
  active: boolean;
  created_at: string;
  updated_at: string;
}

export interface FamilyContact {
  id: number;
  person_id: number;
  relationship: string;
  first_name: string;
  last_name: string;
  dni: string;
  phone: string;
  phone_secondary: string;
  email: string;
  address: string;
  is_legal_guardian: boolean;
  is_primary_contact: boolean;
  is_emergency_contact: boolean;
  notes: string;
  active: boolean;
  created_at: string;
}

export interface Person {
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
  photo_url: string;
  service_type: 'centro_de_dia' | 'hogar_con_centro_de_dia';
  admission_date: string;
  discharge_date: string | null;
  discharge_reason: string | null;
  cud_number: string;
  cud_expiration: string;
  diagnosis: string;
  health_insurance: string;
  health_insurance_number: string;
  blood_type: string;
  allergies: string;
  dietary_restrictions: string;
  mobility: 'independiente' | 'asistida' | 'silla_de_ruedas' | 'cama';
  communication: 'verbal' | 'no_verbal' | 'limitada' | 'signos';
  status: 'active' | 'inactive' | 'discharged' | 'hospitalized';
  notes: string;
  active: boolean;
  created_at: string;
  updated_at: string;
  family_contacts?: FamilyContact[];
}

// ── Usuarios ──────────────────────────────────────────────
export const users: User[] = [
  {
    id: 1,
    email: 'admin@sigeci.com',
    password: 'Admin123!',
    name: 'Administrador SIGECI',
    role: 'administrador',
    active: true,
    last_login: null,
    created_at: '2024-01-01T00:00:00Z',
  },
  {
    id: 2,
    email: 'administrativo@sigeci.com',
    password: 'Admin123!',
    name: 'María González',
    role: 'administrativo',
    active: true,
    last_login: null,
    created_at: '2024-01-15T00:00:00Z',
  },
  {
    id: 3,
    email: 'profesional@sigeci.com',
    password: 'Admin123!',
    name: 'Dr. Carlos Ramírez',
    role: 'profesional',
    active: true,
    last_login: null,
    created_at: '2024-02-01T00:00:00Z',
  },
  {
    id: 4,
    email: 'enfermero@sigeci.com',
    password: 'Admin123!',
    name: 'Laura Martínez',
    role: 'enfermero',
    active: true,
    last_login: null,
    created_at: '2024-02-10T00:00:00Z',
  },
];

// ── Empleados ─────────────────────────────────────────────
export const employees: Employee[] = [
  {
    id: 1,
    first_name: 'María',
    last_name: 'González',
    dni: '28456123',
    photo_url: '',
    birth_date: '1985-03-15',
    gender: 'femenino',
    address: 'Av. Corrientes 1234',
    city: 'Buenos Aires',
    province: 'Buenos Aires',
    phone: '011-4567-8901',
    email: 'administrativo@sigeci.com',
    position: 'Administrativa',
    department: 'administración',
    hire_date: '2020-03-01',
    employment_type: 'planta',
    status: 'active',
    has_system_access: true,
    cuit: '27-28456123-4',
    cuil: '27-28456123-4',
    health_insurance: 'OSDE',
    emergency_contact_name: 'Pedro González',
    emergency_contact_phone: '011-4567-0000',
    notes: '',
    active: true,
    created_at: '2020-03-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z',
  },
  {
    id: 2,
    first_name: 'Carlos',
    last_name: 'Ramírez',
    dni: '31234567',
    photo_url: '',
    birth_date: '1978-07-22',
    gender: 'masculino',
    address: 'Calle Rivadavia 456',
    city: 'Buenos Aires',
    province: 'Buenos Aires',
    phone: '011-5678-9012',
    email: 'profesional@sigeci.com',
    position: 'Psicólogo',
    department: 'salud',
    hire_date: '2019-06-15',
    employment_type: 'contrato',
    status: 'active',
    has_system_access: true,
    cuit: '20-31234567-8',
    cuil: '20-31234567-8',
    health_insurance: 'Swiss Medical',
    emergency_contact_name: 'Ana Ramírez',
    emergency_contact_phone: '011-5678-0000',
    notes: 'Especialista en discapacidad intelectual',
    active: true,
    created_at: '2019-06-15T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z',
  },
  {
    id: 3,
    first_name: 'Laura',
    last_name: 'Martínez',
    dni: '35678901',
    photo_url: '',
    birth_date: '1990-11-08',
    gender: 'femenino',
    address: 'Calle Mitre 789',
    city: 'Lanús',
    province: 'Buenos Aires',
    phone: '011-6789-0123',
    email: 'enfermero@sigeci.com',
    position: 'Enfermera',
    department: 'salud',
    hire_date: '2021-01-10',
    employment_type: 'planta',
    status: 'active',
    has_system_access: true,
    cuit: '27-35678901-2',
    cuil: '27-35678901-2',
    health_insurance: 'IOMA',
    emergency_contact_name: 'Juan Martínez',
    emergency_contact_phone: '011-6789-0000',
    notes: '',
    active: true,
    created_at: '2021-01-10T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z',
  },
  {
    id: 4,
    first_name: 'Roberto',
    last_name: 'Sánchez',
    dni: '29876543',
    photo_url: '',
    birth_date: '1975-04-30',
    gender: 'masculino',
    address: 'Av. San Martín 321',
    city: 'Lomas de Zamora',
    province: 'Buenos Aires',
    phone: '011-7890-1234',
    email: 'rsanchez@gmail.com',
    position: 'Cocinero',
    department: 'servicios',
    hire_date: '2018-09-01',
    employment_type: 'planta',
    status: 'active',
    has_system_access: false,
    cuit: '20-29876543-6',
    cuil: '20-29876543-6',
    health_insurance: 'OSDE',
    emergency_contact_name: 'Elena Sánchez',
    emergency_contact_phone: '011-7890-0000',
    notes: '',
    active: true,
    created_at: '2018-09-01T00:00:00Z',
    updated_at: '2024-01-01T00:00:00Z',
  },
  {
    id: 5,
    first_name: 'Diana',
    last_name: 'López',
    dni: '40123456',
    photo_url: '',
    birth_date: '1995-08-14',
    gender: 'femenino',
    address: 'Calle Florida 654',
    city: 'Quilmes',
    province: 'Buenos Aires',
    phone: '011-8901-2345',
    email: 'diana.lopez@gmail.com',
    position: 'Terapeuta Ocupacional',
    department: 'salud',
    hire_date: null,
    employment_type: 'aspirante',
    status: 'aspirante',
    has_system_access: false,
    cuit: '',
    cuil: '27-40123456-5',
    health_insurance: 'IOMA',
    emergency_contact_name: 'Jorge López',
    emergency_contact_phone: '011-8901-0000',
    notes: 'Presentó CV en febrero 2024. Buena entrevista.',
    active: true,
    created_at: '2024-02-15T00:00:00Z',
    updated_at: '2024-02-15T00:00:00Z',
  },
  {
    id: 6,
    first_name: 'Marcos',
    last_name: 'Fernández',
    dni: '38765432',
    photo_url: '',
    birth_date: '1993-12-01',
    gender: 'masculino',
    address: 'Av. Pavón 987',
    city: 'Avellaneda',
    province: 'Buenos Aires',
    phone: '011-9012-3456',
    email: 'marcos.f@gmail.com',
    position: 'Psicopedagogo',
    department: 'salud',
    hire_date: null,
    employment_type: 'aspirante',
    status: 'aspirante',
    has_system_access: false,
    cuit: '',
    cuil: '20-38765432-1',
    health_insurance: '',
    emergency_contact_name: 'Rosa Fernández',
    emergency_contact_phone: '011-9012-0000',
    notes: 'Recién egresado. Interesado en el área de discapacidad.',
    active: true,
    created_at: '2024-03-10T00:00:00Z',
    updated_at: '2024-03-10T00:00:00Z',
  },
  {
    id: 7,
    first_name: 'Alejandro',
    last_name: 'Torres',
    dni: '27654321',
    photo_url: '',
    birth_date: '1973-05-20',
    gender: 'masculino',
    address: 'Calle Belgrano 111',
    city: 'Buenos Aires',
    province: 'Buenos Aires',
    phone: '011-3456-7890',
    email: 'atorres@sigeci.com',
    position: 'Chofer',
    department: 'transporte',
    hire_date: '2017-04-01',
    employment_type: 'planta',
    status: 'licencia',
    has_system_access: false,
    cuit: '20-27654321-9',
    cuil: '20-27654321-9',
    health_insurance: 'OSDE',
    emergency_contact_name: 'Carmen Torres',
    emergency_contact_phone: '011-3456-0000',
    notes: 'En licencia médica desde mayo 2024',
    active: true,
    created_at: '2017-04-01T00:00:00Z',
    updated_at: '2024-05-01T00:00:00Z',
  },
];

// ── Contactos familiares ───────────────────────────────────
export const familyContacts: FamilyContact[] = [
  {
    id: 1,
    person_id: 1,
    relationship: 'madre',
    first_name: 'Rosa',
    last_name: 'Pérez',
    dni: '18234567',
    phone: '011-4444-5555',
    phone_secondary: '',
    email: 'rosa.perez@gmail.com',
    address: 'Av. San Juan 456, CABA',
    is_legal_guardian: true,
    is_primary_contact: true,
    is_emergency_contact: true,
    notes: 'Viene a buscar a Juan todos los viernes',
    active: true,
    created_at: '2022-03-01T00:00:00Z',
  },
  {
    id: 2,
    person_id: 1,
    relationship: 'padre',
    first_name: 'Juan',
    last_name: 'Pérez',
    dni: '17345678',
    phone: '011-4444-6666',
    phone_secondary: '15-5555-6666',
    email: '',
    address: 'Av. San Juan 456, CABA',
    is_legal_guardian: false,
    is_primary_contact: false,
    is_emergency_contact: true,
    notes: '',
    active: true,
    created_at: '2022-03-01T00:00:00Z',
  },
  {
    id: 3,
    person_id: 2,
    relationship: 'tutor',
    first_name: 'Silvia',
    last_name: 'Gómez',
    dni: '22345678',
    phone: '011-5555-6666',
    phone_secondary: '',
    email: 'silvia.gomez@hotmail.com',
    address: 'Calle Corrientes 789, CABA',
    is_legal_guardian: true,
    is_primary_contact: true,
    is_emergency_contact: true,
    notes: 'Tutora legal designada por juzgado',
    active: true,
    created_at: '2021-06-15T00:00:00Z',
  },
  {
    id: 4,
    person_id: 3,
    relationship: 'hermana',
    first_name: 'Patricia',
    last_name: 'Rojas',
    dni: '30123456',
    phone: '011-6666-7777',
    phone_secondary: '15-6666-7777',
    email: 'patricia.rojas@gmail.com',
    address: 'Calle Mitre 234, Lanús',
    is_legal_guardian: false,
    is_primary_contact: true,
    is_emergency_contact: true,
    notes: '',
    active: true,
    created_at: '2023-01-20T00:00:00Z',
  },
];

// ── Personas (Concurrentes y Residentes) ───────────────────
export const persons: Person[] = [
  {
    id: 1,
    first_name: 'Juan',
    last_name: 'Pérez',
    dni: '45123456',
    birth_date: '2000-05-12',
    gender: 'masculino',
    address: 'Av. San Juan 456',
    city: 'Buenos Aires',
    province: 'Buenos Aires',
    phone: '011-4444-5555',
    photo_url: '',
    service_type: 'centro_de_dia',
    admission_date: '2022-03-01',
    discharge_date: null,
    discharge_reason: null,
    cud_number: 'CUD-2022-00123',
    cud_expiration: '2025-12-31',
    diagnosis: 'Síndrome de Down - Discapacidad intelectual moderada',
    health_insurance: 'OSDE',
    health_insurance_number: '4512300',
    blood_type: 'A+',
    allergies: 'Ninguna conocida',
    dietary_restrictions: 'Sin gluten (intolerancia leve)',
    mobility: 'independiente',
    communication: 'verbal',
    status: 'active',
    notes: 'Muy participativo en talleres de arte',
    active: true,
    created_at: '2022-03-01T00:00:00Z',
    updated_at: '2024-01-15T00:00:00Z',
  },
  {
    id: 2,
    first_name: 'Ana',
    last_name: 'García',
    dni: '46234567',
    birth_date: '1998-09-25',
    gender: 'femenino',
    address: 'Calle Corrientes 789',
    city: 'Buenos Aires',
    province: 'Buenos Aires',
    phone: '',
    photo_url: '',
    service_type: 'hogar_con_centro_de_dia',
    admission_date: '2021-06-15',
    discharge_date: null,
    discharge_reason: null,
    cud_number: 'CUD-2021-00456',
    cud_expiration: '2024-06-30',
    diagnosis: 'Trastorno del Espectro Autista - Nivel 2',
    health_insurance: 'IOMA',
    health_insurance_number: '7823400',
    blood_type: 'O-',
    allergies: 'Alergia a la penicilina',
    dietary_restrictions: 'Sin mariscos',
    mobility: 'independiente',
    communication: 'limitada',
    status: 'active',
    notes: 'CUD VENCIDO - requiere renovación urgente',
    active: true,
    created_at: '2021-06-15T00:00:00Z',
    updated_at: '2024-01-20T00:00:00Z',
  },
  {
    id: 3,
    first_name: 'Miguel',
    last_name: 'Rojas',
    dni: '44567890',
    birth_date: '2002-01-30',
    gender: 'masculino',
    address: 'Calle Mitre 234',
    city: 'Lanús',
    province: 'Buenos Aires',
    phone: '011-6666-7777',
    photo_url: '',
    service_type: 'centro_de_dia',
    admission_date: '2023-01-20',
    discharge_date: null,
    discharge_reason: null,
    cud_number: 'CUD-2023-00789',
    cud_expiration: '2026-01-31',
    diagnosis: 'Parálisis Cerebral - Espástica dipléjica',
    health_insurance: 'Swiss Medical',
    health_insurance_number: '3367800',
    blood_type: 'B+',
    allergies: 'Alergia al látex',
    dietary_restrictions: 'Dieta blanda',
    mobility: 'silla_de_ruedas',
    communication: 'verbal',
    status: 'active',
    notes: 'Usa silla de ruedas motorizada. Muy inteligente.',
    active: true,
    created_at: '2023-01-20T00:00:00Z',
    updated_at: '2024-02-10T00:00:00Z',
  },
  {
    id: 4,
    first_name: 'Valentina',
    last_name: 'Moreno',
    dni: '47890123',
    birth_date: '1995-07-18',
    gender: 'femenino',
    address: 'Av. Libertad 567',
    city: 'Avellaneda',
    province: 'Buenos Aires',
    phone: '',
    photo_url: '',
    service_type: 'hogar_con_centro_de_dia',
    admission_date: '2020-08-10',
    discharge_date: null,
    discharge_reason: null,
    cud_number: 'CUD-2020-00321',
    cud_expiration: '2025-02-28',
    diagnosis: 'Discapacidad intelectual severa - Síndrome de Rett',
    health_insurance: 'Medicus',
    health_insurance_number: '8834500',
    blood_type: 'AB+',
    allergies: 'Sin alergias conocidas',
    dietary_restrictions: 'Dieta triturada - disfagia',
    mobility: 'asistida',
    communication: 'no_verbal',
    status: 'active',
    notes: 'Requiere asistencia total en actividades de la vida diaria',
    active: true,
    created_at: '2020-08-10T00:00:00Z',
    updated_at: '2024-03-01T00:00:00Z',
  },
  {
    id: 5,
    first_name: 'Lucas',
    last_name: 'Fernández',
    dni: '48901234',
    birth_date: '2005-03-22',
    gender: 'masculino',
    address: 'Calle Belgrano 890',
    city: 'Quilmes',
    province: 'Buenos Aires',
    phone: '011-7777-8888',
    photo_url: '',
    service_type: 'centro_de_dia',
    admission_date: '2023-09-05',
    discharge_date: null,
    discharge_reason: null,
    cud_number: 'CUD-2023-01100',
    cud_expiration: '2025-03-15',
    diagnosis: 'TDAH severo - Trastorno del procesamiento sensorial',
    health_insurance: 'OSDE',
    health_insurance_number: '9945100',
    blood_type: 'O+',
    allergies: 'Ninguna',
    dietary_restrictions: 'Sin colorantes artificiales',
    mobility: 'independiente',
    communication: 'verbal',
    status: 'active',
    notes: 'Asiste martes, miércoles y jueves',
    active: true,
    created_at: '2023-09-05T00:00:00Z',
    updated_at: '2024-04-01T00:00:00Z',
  },
  {
    id: 6,
    first_name: 'Sofía',
    last_name: 'Acosta',
    dni: '43210987',
    birth_date: '1999-11-03',
    gender: 'femenino',
    address: 'Av. Hipólito Yrigoyen 1234',
    city: 'Lomas de Zamora',
    province: 'Buenos Aires',
    phone: '',
    photo_url: '',
    service_type: 'hogar_con_centro_de_dia',
    admission_date: '2019-04-20',
    discharge_date: null,
    discharge_reason: null,
    cud_number: 'CUD-2019-00234',
    cud_expiration: '2026-04-30',
    diagnosis: 'Síndrome de Williams - Discapacidad intelectual leve',
    health_insurance: 'IOMA',
    health_insurance_number: '6623400',
    blood_type: 'A-',
    allergies: 'Sin alergias',
    dietary_restrictions: 'Dieta hipocalórica',
    mobility: 'independiente',
    communication: 'verbal',
    status: 'active',
    notes: 'Excelente sociabilidad. Le gusta la música.',
    active: true,
    created_at: '2019-04-20T00:00:00Z',
    updated_at: '2024-05-10T00:00:00Z',
  },
];
