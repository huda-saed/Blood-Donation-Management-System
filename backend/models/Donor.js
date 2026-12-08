const db = require('../config/db');

// Privacy helper: "Amina Sample" -> "Amina S."  (donor names are never shown in full to hospitals)
function maskName(fullName = '') {
  const parts = String(fullName).trim().split(/\s+/);
  if (parts.length < 2) return parts[0] || '';
  return `${parts[0]} ${parts[parts.length - 1][0].toUpperCase()}.`;
}

const Donor = {
  maskName,
  async findByUserId(userId) {
    const [rows] = await db.query('SELECT * FROM donors WHERE user_id = ?', [userId]);
    return rows[0] || null;
  },
  async findById(id) {
    const [rows] = await db.query(
      `SELECT d.*, u.full_name, u.is_active FROM donors d JOIN users u ON u.id = d.user_id WHERE d.id = ?`,
      [id]
    );
    return rows[0] || null;
  },
};

module.exports = Donor;
