const cfg = require('./config/env');
const db = require('./config/db');
const app = require('./app');

(async () => {
  try {
    await db.query('SELECT 1'); // fail early with a clear message if MySQL is not reachable
  } catch (err) {
    console.error('Cannot connect to MySQL:', err.message);
    console.error('Check DB_HOST, DB_USER, DB_PASSWORD and DB_NAME in your .env file, and that database.sql was imported.');
    process.exit(1);
  }
  app.listen(cfg.PORT, () => console.log(`Blood Donation Management System running on http://localhost:${cfg.PORT}`));
})();
