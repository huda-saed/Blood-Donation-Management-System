// Shared validation rules (express-validator). The server validates EVERYTHING again,
// even if the browser already checked it.
const { body, param, query } = require('express-validator');

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];

const name = (f, label = 'Name') => body(f).trim().isLength({ min: 3, max: 120 }).withMessage(`${label} must be 3-120 characters.`);
const email = (f = 'email') => body(f).trim().toLowerCase().isEmail().withMessage('Enter a valid email address.').isLength({ max: 150 });
const phone = (f = 'phone') => body(f).trim().matches(/^\+?[0-9 ()-]{7,20}$/).withMessage('Enter a valid phone number.');
const password = (f = 'password') => body(f)
  .isString().isLength({ min: 8, max: 72 }).withMessage('Password must be 8-72 characters.')
  .matches(/[A-Za-z]/).withMessage('Password must contain a letter.')
  .matches(/\d/).withMessage('Password must contain a number.');
const id = (f, where = body) => where(f).isInt({ min: 1 }).withMessage(`${f} is invalid.`).toInt();
const bloodGroup = (f = 'blood_group') => body(f).isIn(BLOOD_GROUPS).withMessage('Choose a valid blood group.');
const text = (f, max, label = f) => body(f).optional({ values: 'falsy' }).trim().isLength({ max }).withMessage(`${label} is too long (max ${max}).`);

const donorFields = [
  body('gender').isIn(['male', 'female']).withMessage('Choose gender.'),
  body('age').isInt({ min: 18, max: 100 }).withMessage('Age must be between 18 and 100.').toInt(),
  id('region_id'), id('city_id'),
];

module.exports = { body, param, query, BLOOD_GROUPS, name, email, phone, password, id, bloodGroup, text, donorFields };
