// ============================================================
// SIGECI – Persons Model
// Queries SQL para persons, family_contacts, person_documents
// ============================================================
import pool from '../../config/database.js';

export class PersonsModel {

  /** Listar personas con filtros */
  static async findAll({ service_type = '', status = '', search = '', page = 1, limit = 20 } = {}) {
    const offset     = (page - 1) * limit;
    const conditions = ['p.active = true'];
    const params     = [];
    let   idx        = 1;

    if (service_type) {
      conditions.push(`p.service_type = $${idx}`);
      params.push(service_type);
      idx++;
    }
    if (status) {
      conditions.push(`p.status = $${idx}`);
      params.push(status);
      idx++;
    }
    if (search) {
      conditions.push(`(p.first_name ILIKE $${idx} OR p.last_name ILIKE $${idx} OR p.dni ILIKE $${idx})`);
      params.push(`%${search}%`);
      idx++;
    }

    const where = conditions.join(' AND ');

    const countResult = await pool.query(
      `SELECT COUNT(*) FROM persons p WHERE ${where}`,
      params
    );
    const total = parseInt(countResult.rows[0].count);

    const result = await pool.query(
      `SELECT
         p.id, p.first_name, p.last_name, p.dni,
         p.birth_date,
         EXTRACT(YEAR FROM AGE(NOW(), p.birth_date))::INTEGER AS age,
         p.gender, p.address, p.city, p.province, p.phone, p.photo_url,
         p.service_type, p.admission_date, p.discharge_date,
         p.cud_number, p.cud_expiration,
         p.health_insurance, p.health_insurance_number,
         p.mobility, p.communication, p.status,
         p.active, p.created_at, p.updated_at,
         CASE
           WHEN p.cud_expiration IS NULL THEN 'sin_cud'
           WHEN p.cud_expiration < NOW() THEN 'vencido'
           WHEN p.cud_expiration < NOW() + INTERVAL '30 days' THEN 'por_vencer'
           ELSE 'vigente'
         END AS cud_status
       FROM persons p
       WHERE ${where}
       ORDER BY p.last_name ASC, p.first_name ASC
       LIMIT $${idx} OFFSET $${idx + 1}`,
      [...params, limit, offset]
    );

    return {
      data: result.rows,
      pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  /** Buscar persona por ID (con datos de salud completos + familiares) */
  static async findById(id, includeContacts = true) {
    const result = await pool.query(
      `SELECT
         p.*,
         EXTRACT(YEAR FROM AGE(NOW(), p.birth_date))::INTEGER AS age,
         CASE
           WHEN p.cud_expiration IS NULL THEN 'sin_cud'
           WHEN p.cud_expiration < NOW() THEN 'vencido'
           WHEN p.cud_expiration < NOW() + INTERVAL '30 days' THEN 'por_vencer'
           ELSE 'vigente'
         END AS cud_status
       FROM persons p
       WHERE p.id = $1 AND p.active = true`,
      [id]
    );
    if (!result.rows[0]) return null;

    const person = result.rows[0];

    if (includeContacts) {
      const contacts = await pool.query(
        `SELECT * FROM family_contacts WHERE person_id = $1 AND active = true ORDER BY is_primary_contact DESC, created_at ASC`,
        [id]
      );
      person.family_contacts = contacts.rows;
    }

    return person;
  }

  /** Crear persona */
  static async create(data) {
    const {
      first_name, last_name, dni, birth_date, gender,
      address, city, province, phone, photo_url,
      service_type, admission_date,
      cud_number, cud_expiration,
      diagnosis, health_insurance, health_insurance_number,
      blood_type, allergies, dietary_restrictions,
      mobility, communication, notes,
    } = data;

    const result = await pool.query(
      `INSERT INTO persons (
         first_name, last_name, dni, birth_date, gender,
         address, city, province, phone, photo_url,
         service_type, admission_date,
         cud_number, cud_expiration,
         diagnosis, health_insurance, health_insurance_number,
         blood_type, allergies, dietary_restrictions,
         mobility, communication, notes,
         status, active
       ) VALUES (
         $1,$2,$3,$4,$5,$6,$7,$8,$9,$10,
         $11,$12,$13,$14,$15,$16,$17,$18,$19,$20,
         $21,$22,$23,'active',true
       ) RETURNING *`,
      [
        first_name, last_name, dni, birth_date, gender || null,
        address || null, city || null, province || null, phone || null, photo_url || null,
        service_type, admission_date,
        cud_number || null, cud_expiration || null,
        diagnosis || null, health_insurance || null, health_insurance_number || null,
        blood_type || null, allergies || null, dietary_restrictions || null,
        mobility || 'independiente', communication || 'verbal', notes || null,
      ]
    );
    return result.rows[0];
  }

  /** Actualizar persona */
  static async update(id, data) {
    const allowed = [
      'first_name','last_name','birth_date','gender',
      'address','city','province','phone','photo_url',
      'admission_date','cud_number','cud_expiration',
      'diagnosis','health_insurance','health_insurance_number',
      'blood_type','allergies','dietary_restrictions',
      'mobility','communication','status','notes',
    ];

    const fields = [];
    const values = [];
    let idx = 1;

    for (const key of allowed) {
      if (data[key] !== undefined) {
        fields.push(`${key} = $${idx}`);
        values.push(data[key] || null);
        idx++;
      }
    }

    if (fields.length === 0) return null;

    values.push(id);
    const result = await pool.query(
      `UPDATE persons SET ${fields.join(', ')}, updated_at = NOW()
       WHERE id = $${idx} AND active = true
       RETURNING *`,
      values
    );
    return result.rows[0] || null;
  }

  /** Registrar egreso */
  static async discharge(id, { discharge_date, discharge_reason }) {
    const result = await pool.query(
      `UPDATE persons
       SET status = 'discharged', discharge_date = $1, discharge_reason = $2, updated_at = NOW()
       WHERE id = $3 AND active = true
       RETURNING *`,
      [discharge_date, discharge_reason || null, id]
    );
    return result.rows[0] || null;
  }

  /** Soft delete */
  static async softDelete(id) {
    const result = await pool.query(
      `UPDATE persons SET active = false, updated_at = NOW() WHERE id = $1 RETURNING id`,
      [id]
    );
    return result.rows[0] || null;
  }

  /** Verificar DNI único */
  static async dniExists(dni, excludeId = null) {
    const result = await pool.query(
      `SELECT id FROM persons WHERE dni = $1 AND active = true ${excludeId ? 'AND id != $2' : ''}`,
      excludeId ? [dni, excludeId] : [dni]
    );
    return result.rows.length > 0;
  }

  // ── Family Contacts ──────────────────────────────────────

  static async getContacts(personId) {
    const result = await pool.query(
      `SELECT * FROM family_contacts WHERE person_id = $1 AND active = true ORDER BY is_primary_contact DESC, created_at ASC`,
      [personId]
    );
    return result.rows;
  }

  static async createContact(personId, data) {
    const {
      relationship, first_name, last_name, dni, phone,
      phone_secondary, email, address,
      is_legal_guardian, is_primary_contact, is_emergency_contact, notes,
    } = data;

    const result = await pool.query(
      `INSERT INTO family_contacts (
         person_id, relationship, first_name, last_name, dni, phone,
         phone_secondary, email, address,
         is_legal_guardian, is_primary_contact, is_emergency_contact, notes, active
       ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13, true)
       RETURNING *`,
      [
        personId, relationship, first_name, last_name,
        dni || null, phone, phone_secondary || null, email || null, address || null,
        is_legal_guardian || false, is_primary_contact || false, is_emergency_contact || false,
        notes || null,
      ]
    );
    return result.rows[0];
  }

  static async updateContact(contactId, personId, data) {
    const allowed = [
      'relationship','first_name','last_name','dni','phone',
      'phone_secondary','email','address',
      'is_legal_guardian','is_primary_contact','is_emergency_contact','notes',
    ];

    const fields = [];
    const values = [];
    let idx = 1;

    for (const key of allowed) {
      if (data[key] !== undefined) {
        fields.push(`${key} = $${idx}`);
        values.push(data[key]);
        idx++;
      }
    }

    if (fields.length === 0) return null;

    values.push(contactId, personId);
    const result = await pool.query(
      `UPDATE family_contacts SET ${fields.join(', ')}, updated_at = NOW()
       WHERE id = $${idx} AND person_id = $${idx + 1} AND active = true
       RETURNING *`,
      values
    );
    return result.rows[0] || null;
  }

  static async softDeleteContact(contactId, personId) {
    const result = await pool.query(
      `UPDATE family_contacts SET active = false, updated_at = NOW()
       WHERE id = $1 AND person_id = $2 AND active = true
       RETURNING id`,
      [contactId, personId]
    );
    return result.rows[0] || null;
  }
}
