const db = require('../config/db');

// Public: regions with their cities (for registration forms and filters)
exports.regions = async (req, res) => {
  const [regions] = await db.query('SELECT id, name FROM regions ORDER BY name');
  const [cities] = await db.query('SELECT id, region_id, name FROM cities ORDER BY name');
  const data = regions.map((r) => ({ ...r, cities: cities.filter((c) => c.region_id === r.id).map(({ id, name }) => ({ id, name })) }));
  res.json({ success: true, data });
};
