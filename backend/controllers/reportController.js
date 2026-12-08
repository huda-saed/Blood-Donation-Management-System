const { AppError } = require('../middleware/errorHandler');
const { log } = require('../services/activityService');
const svc = require('../services/reportService');

exports.summary = async (req, res) => {
  res.json({ success: true, data: await svc.summary(req.user) });
};

exports.export = async (req, res) => {
  const format = req.query.format === 'xlsx' ? 'xlsx' : 'pdf';
  const data = await svc.exportData(req.params.report, req.user);
  if (!data) throw new AppError('This report is not available for your role.', 404);
  const filename = `${req.params.report}-${new Date().toISOString().slice(0, 10)}`;
  await log(req, 'report_export', 'report', null, `${req.params.report} ${format}`);
  if (format === 'pdf') return svc.writePdf(res, data, filename, req.user.full_name);
  return svc.writeXlsx(res, data, filename);
};
