const mysql = require('mysql2/promise');
const { DB } = require('./env');

// dateStrings: dates come back as plain text ("2026-12-03 10:00:00"), so no time zone surprises.
const pool = mysql.createPool({
  ...DB,
  waitForConnections: true,
  connectionLimit: 10,
  charset: 'utf8mb4',
  dateStrings: true,
});

// Run several queries as one transaction (all succeed or all are undone).
pool.withTransaction = async function withTransaction(fn) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const result = await fn(conn);
    await conn.commit();
    return result;
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
};

module.exports = pool;
