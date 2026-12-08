const db = require('../config/db');
const PDFDocument = require('pdfkit');
const ExcelJS = require('exceljs');
const Donor = require('../models/Donor');

const hospitalIdFor = (user) => (user.role === 'super_admin' ? null : user.hospital_id);

function lastMonths(n = 12) {
  const out = []; const d = new Date();
  d.setDate(1);
  for (let i = n - 1; i >= 0; i--) {
    const x = new Date(d.getFullYear(), d.getMonth() - i, 1);
    out.push(`${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}`);
  }
  return out;
}

async function monthlyDonations(hid) {
  const months = lastMonths(12);
  const p = [`${months[0]}-01`]; let extra = '';
  if (hid) { extra = ' AND hospital_id = ?'; p.push(hid); }
  const [rows] = await db.query(
    `SELECT DATE_FORMAT(donation_date, '%Y-%m') AS month, COUNT(*) AS donations, SUM(units) AS units
       FROM donations WHERE donation_date >= ?${extra} GROUP BY DATE_FORMAT(donation_date, '%Y-%m')`, p);
  const map = Object.fromEntries(rows.map((r) => [r.month, r]));
  return months.map((m) => ({ month: m, donations: Number(map[m]?.donations || 0), units: Number(map[m]?.units || 0) }));
}

async function groupCount(table, column, hid) {
  const where = hid ? ' WHERE hospital_id = ?' : '';
  const [rows] = await db.query(`SELECT ${column} AS label, COUNT(*) AS n FROM ${table}${where} GROUP BY ${column}`, hid ? [hid] : []);
  return rows.map((r) => ({ label: r.label, n: Number(r.n) }));
}

async function donationHistory(hid, limit = 50) {
  const where = hid ? 'WHERE dn.hospital_id = ?' : '';
  const [rows] = await db.query(
    `SELECT dn.id, dn.donation_date, dn.units, d.blood_group, h.name AS hospital_name, u.full_name AS donor_full_name
       FROM donations dn JOIN donors d ON d.id = dn.donor_id JOIN users u ON u.id = d.user_id JOIN hospitals h ON h.id = dn.hospital_id
       ${where} ORDER BY dn.donation_date DESC, dn.id DESC LIMIT ?`, hid ? [hid, limit] : [limit]);
  return rows.map(({ donor_full_name, ...r }) => ({ ...r, donor_name: Donor.maskName(donor_full_name) }));
}

async function hospitalStats() {
  const [rows] = await db.query(
    `SELECT h.id, h.name, h.status,
            (SELECT COUNT(*) FROM blood_requests br WHERE br.hospital_id = h.id) AS requests,
            (SELECT COUNT(*) FROM blood_requests br WHERE br.hospital_id = h.id AND br.status = 'fulfilled') AS fulfilled,
            (SELECT COUNT(*) FROM donations dn WHERE dn.hospital_id = h.id) AS donations
       FROM hospitals h ORDER BY h.name`);
  return rows.map((r) => ({ ...r, requests: Number(r.requests), fulfilled: Number(r.fulfilled), donations: Number(r.donations) }));
}

async function summary(user) {
  const hid = hospitalIdFor(user);
  const data = {
    monthlyDonations: await monthlyDonations(hid),
    requestsByStatus: await groupCount('blood_requests', 'status', hid),
    requestsByUrgency: await groupCount('blood_requests', 'urgency', hid),
    requestsByBloodGroup: await groupCount('blood_requests', 'blood_group', hid),
    donationHistory: await donationHistory(hid, 50),
  };
  if (user.role === 'super_admin') {
    data.donorsByBloodGroup = await groupCount('donors', 'blood_group', null);
    data.hospitalStats = await hospitalStats();
  }
  return data;
}

// ---------- Export (PDF / Excel) ----------
async function exportData(report, user) {
  const hid = hospitalIdFor(user);
  if (report === 'donations') {
    const rows = await donationHistory(hid, 5000);
    return { title: 'Donation History', columns: [
      { header: 'ID', key: 'id', width: 8 }, { header: 'Date', key: 'donation_date', width: 14 }, { header: 'Donor', key: 'donor_name', width: 20 },
      { header: 'Blood Group', key: 'blood_group', width: 12 }, { header: 'Units', key: 'units', width: 8 }, { header: 'Hospital', key: 'hospital_name', width: 30 },
    ], rows };
  }
  if (report === 'requests') {
    const [rows] = await db.query(
      `SELECT br.id, h.name AS hospital_name, br.blood_group, br.units_needed, br.units_fulfilled, br.urgency, br.status, br.needed_by, br.created_at
         FROM blood_requests br JOIN hospitals h ON h.id = br.hospital_id ${hid ? 'WHERE br.hospital_id = ?' : ''} ORDER BY br.created_at DESC LIMIT 5000`, hid ? [hid] : []);
    return { title: 'Blood Requests', columns: [
      { header: 'ID', key: 'id', width: 8 }, { header: 'Hospital', key: 'hospital_name', width: 30 }, { header: 'Blood Group', key: 'blood_group', width: 12 },
      { header: 'Needed', key: 'units_needed', width: 9 }, { header: 'Fulfilled', key: 'units_fulfilled', width: 10 }, { header: 'Urgency', key: 'urgency', width: 11 },
      { header: 'Status', key: 'status', width: 13 }, { header: 'Needed By', key: 'needed_by', width: 13 }, { header: 'Created', key: 'created_at', width: 20 },
    ], rows };
  }
  if (user.role !== 'super_admin') return null; // the next two reports are for the Super Admin only
  if (report === 'hospitals') {
    const rows = await hospitalStats();
    return { title: 'Hospital Statistics', columns: [
      { header: 'ID', key: 'id', width: 8 }, { header: 'Hospital', key: 'name', width: 34 }, { header: 'Status', key: 'status', width: 12 },
      { header: 'Requests', key: 'requests', width: 11 }, { header: 'Fulfilled', key: 'fulfilled', width: 11 }, { header: 'Donations', key: 'donations', width: 11 },
    ], rows };
  }
  if (report === 'donors') {
    // Summary only: no email, no phone. Names are shortened.
    const [rows] = await db.query(
      `SELECT d.id, u.full_name, d.blood_group, d.gender, r.name AS region, c.name AS city, d.is_available, d.screening_status
         FROM donors d JOIN users u ON u.id = d.user_id JOIN regions r ON r.id = d.region_id JOIN cities c ON c.id = d.city_id ORDER BY d.id`);
    return { title: 'Registered Donors (summary)', columns: [
      { header: 'ID', key: 'id', width: 8 }, { header: 'Donor', key: 'donor_name', width: 20 }, { header: 'Blood Group', key: 'blood_group', width: 12 },
      { header: 'Gender', key: 'gender', width: 10 }, { header: 'Region', key: 'region', width: 16 }, { header: 'City', key: 'city', width: 16 },
      { header: 'Available', key: 'available', width: 10 }, { header: 'Screening', key: 'screening_status', width: 14 },
    ], rows: rows.map((r) => ({ ...r, donor_name: Donor.maskName(r.full_name), available: r.is_available ? 'Yes' : 'No' })) };
  }
  return null;
}

function writePdf(res, data, filename, generatedBy) {
  const doc = new PDFDocument({ margin: 36, size: 'A4', layout: 'landscape' });
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}.pdf"`);
  doc.pipe(res);
  doc.fontSize(17).fillColor('#8B0000').text('Blood Donation Management System - Somaliland');
  doc.moveDown(0.2).fontSize(13).fillColor('#222222').text(data.title);
  doc.fontSize(9).fillColor('#666666').text(`Generated: ${new Date().toISOString().slice(0, 16).replace('T', ' ')} by ${generatedBy}`);
  doc.moveDown(0.8);

  const left = doc.page.margins.left;
  const usable = doc.page.width - left - doc.page.margins.right;
  const totalW = data.columns.reduce((s, c) => s + c.width, 0);
  const widths = data.columns.map((c) => (c.width / totalW) * usable);

  const header = () => {
    const y = doc.y;
    doc.rect(left, y, usable, 20).fill('#8B0000');
    let x = left;
    doc.fillColor('#FFFFFF').fontSize(9);
    data.columns.forEach((c, i) => { doc.text(c.header, x + 4, y + 6, { width: widths[i] - 8, lineBreak: false }); x += widths[i]; });
    doc.y = y + 24;
  };
  header();
  doc.fontSize(8.5);
  data.rows.forEach((row, idx) => {
    const cells = data.columns.map((c) => String(row[c.key] ?? ''));
    const h = Math.max(...cells.map((t, i) => doc.heightOfString(t, { width: widths[i] - 8 }))) + 8;
    if (doc.y + h > doc.page.height - doc.page.margins.bottom) { doc.addPage(); header(); doc.fontSize(8.5); }
    const y = doc.y;
    if (idx % 2 === 0) doc.rect(left, y, usable, h).fill('#F5F5F5');
    let x = left; doc.fillColor('#222222');
    cells.forEach((t, i) => { doc.text(t, x + 4, y + 4, { width: widths[i] - 8 }); x += widths[i]; });
    doc.y = y + h;
  });
  if (!data.rows.length) doc.fillColor('#666666').text('No records found.');
  doc.end();
}

async function writeXlsx(res, data, filename) {
  const wb = new ExcelJS.Workbook();
  wb.creator = 'Blood Donation Management System - Somaliland';
  const ws = wb.addWorksheet(data.title.slice(0, 30));
  ws.columns = data.columns;
  ws.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  ws.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF8B0000' } };
  data.rows.forEach((r) => ws.addRow(r));
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}.xlsx"`);
  await wb.xlsx.write(res);
  res.end();
}

module.exports = { summary, exportData, writePdf, writeXlsx, monthlyDonations, groupCount, hospitalIdFor };
