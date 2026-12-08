const db = require('../config/db');
const svc = require('../services/reportService');

const toMap = (arr) => Object.fromEntries(arr.map((x) => [x.label, x.n]));

exports.get = async (req, res) => {
  const u = req.user;

  if (u.role === 'super_admin') {
    const [[d]] = await db.query('SELECT COUNT(*) AS n FROM donors');
    const [[h]] = await db.query('SELECT COUNT(*) AS n FROM hospitals');
    const [[hp]] = await db.query("SELECT COUNT(*) AS n FROM hospitals WHERE status = 'pending'");
    const status = toMap(await svc.groupCount('blood_requests', 'status', null));
    const [recent] = await db.query(
      `SELECT l.id, l.action, l.details, l.created_at, u.full_name AS user_name FROM activity_logs l
         LEFT JOIN users u ON u.id = l.user_id ORDER BY l.id DESC LIMIT 8`);
    return res.json({ success: true, data: {
      role: u.role,
      totals: {
        donors: d.n, hospitals: h.n, pendingHospitals: hp.n,
        requests: Object.values(status).reduce((a, b) => a + b, 0),
        approved: status.approved || 0, pending: status.pending || 0,
        inProgress: status.in_progress || 0, fulfilled: status.fulfilled || 0, rejected: status.rejected || 0,
      },
      donorsByBloodGroup: await svc.groupCount('donors', 'blood_group', null),
      requestsByBloodGroup: await svc.groupCount('blood_requests', 'blood_group', null),
      monthlyDonations: await svc.monthlyDonations(null),
      recentActivity: recent,
    } });
  }

  if (u.role === 'donor') {
    const [[donor]] = await db.query(
      `SELECT d.id, d.blood_group, d.is_available, d.screening_status, d.last_donation_date, r.name AS region, c.name AS city
         FROM donors d JOIN regions r ON r.id = d.region_id JOIN cities c ON c.id = d.city_id WHERE d.user_id = ?`, [u.id]);
    const [[don]] = await db.query('SELECT COUNT(*) AS n, COALESCE(SUM(units),0) AS units FROM donations WHERE donor_id = ?', [donor.id]);
    const [upcoming] = await db.query(
      `SELECT a.id, a.scheduled_at, a.status, a.type, h.name AS hospital_name FROM appointments a JOIN hospitals h ON h.id = a.hospital_id
        WHERE a.donor_id = ? AND a.status IN ('scheduled','confirmed','rescheduled') AND a.scheduled_at >= NOW() ORDER BY a.scheduled_at LIMIT 5`, [donor.id]);
    const [[openReq]] = await db.query(
      "SELECT COUNT(*) AS n FROM blood_requests WHERE status IN ('approved','in_progress') AND blood_group = ?", [donor.blood_group]);
    const [[unread]] = await db.query('SELECT COUNT(*) AS n FROM notifications WHERE user_id = ? AND is_read = 0', [u.id]);
    return res.json({ success: true, data: {
      role: u.role, donor, donations: { count: don.n, units: Number(don.units) }, upcoming, openRequests: openReq.n, unread: unread.n,
    } });
  }

  // Hospital admin / staff
  const hid = u.hospital_id;
  const status = toMap(await svc.groupCount('blood_requests', 'status', hid));
  const [[appt]] = await db.query(
    "SELECT COUNT(*) AS n FROM appointments WHERE hospital_id = ? AND status IN ('scheduled','confirmed','rescheduled') AND scheduled_at >= NOW()", [hid]);
  const [[month]] = await db.query(
    `SELECT COUNT(*) AS n, COALESCE(SUM(units),0) AS units FROM donations WHERE hospital_id = ? AND donation_date >= DATE_FORMAT(CURDATE(), '%Y-%m-01')`, [hid]);
  const [[waiting]] = await db.query("SELECT COUNT(*) AS n FROM appointments WHERE hospital_id = ? AND awaiting = 'hospital' AND status IN ('scheduled','rescheduled')", [hid]);
  const [recent] = await db.query(
    `SELECT id, blood_group, units_needed, urgency, status, created_at FROM blood_requests WHERE hospital_id = ? ORDER BY created_at DESC LIMIT 5`, [hid]);
  res.json({ success: true, data: {
    role: u.role, hospitalStatus: u.hospital_status,
    totals: {
      requests: Object.values(status).reduce((a, b) => a + b, 0), pending: status.pending || 0, approved: status.approved || 0,
      inProgress: status.in_progress || 0, fulfilled: status.fulfilled || 0, rejected: status.rejected || 0,
      upcomingAppointments: appt.n, awaitingYourAnswer: waiting.n, donationsThisMonth: month.n, unitsThisMonth: Number(month.units),
    },
    requestsByBloodGroup: await svc.groupCount('blood_requests', 'blood_group', hid),
    monthlyDonations: await svc.monthlyDonations(hid),
    recentRequests: recent,
  } });
};
