const db = require('../config/db');

const Hospital = {
  async findById(id) {
    const [rows] = await db.query('SELECT * FROM hospitals WHERE id = ?', [id]);
    return rows[0] || null;
  },
  // All active users (admin + staff) of a hospital
  async userIds(hospitalId) {
    const [rows] = await db.query(
      `SELECT u.id FROM hospital_staff hs JOIN users u ON u.id = hs.user_id
        WHERE hs.hospital_id = ? AND u.is_active = 1`,
      [hospitalId]
    );
    return rows.map((r) => r.id);
  },
};

module.exports = Hospital;
