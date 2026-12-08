const db = require('../config/db');

const User = {
  async findByEmail(email) {
    const [rows] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
    return rows[0] || null;
  },

  // User + hospital info (for hospital admins and staff). Never returns the password hash.
  async loadContext(id) {
    const [rows] = await db.query(
      `SELECT u.id, u.full_name, u.email, u.phone, u.role, u.is_active, u.preferred_lang,
              hs.hospital_id, h.name AS hospital_name, h.status AS hospital_status
         FROM users u
         LEFT JOIN hospital_staff hs ON hs.user_id = u.id
         LEFT JOIN hospitals h ON h.id = hs.hospital_id
        WHERE u.id = ?`,
      [id]
    );
    return rows[0] || null;
  },

  async create(conn, { full_name, email, phone, password_hash, role }) {
    const [r] = await conn.query(
      'INSERT INTO users (full_name, email, phone, password_hash, role) VALUES (?, ?, ?, ?, ?)',
      [full_name, email, phone, password_hash, role]
    );
    return r.insertId;
  },

  async superAdminIds() {
    const [rows] = await db.query("SELECT id FROM users WHERE role = 'super_admin' AND is_active = 1");
    return rows.map((r) => r.id);
  },
};

module.exports = User;
