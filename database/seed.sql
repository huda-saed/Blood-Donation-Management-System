-- ============================================================================
-- DEMO DATA ONLY - every name, email and phone number below is made up.
-- Run AFTER database.sql.   Password of ALL demo accounts:  Demo@12345
-- (stored as a bcrypt hash, never as plain text). Delete these accounts before real use.
-- ============================================================================
USE blood_donation_somaliland;

-- users: 1 super admin, 2-3 hospital admins, 4-5 hospital staff, 6-13 donors
INSERT INTO users (id, full_name, email, phone, password_hash, role) VALUES
 (1,  'System Administrator',      'admin@demo.bdms.test',        '+252630000001', '$2b$10$B3Chlik8n.ZJJypw73TGg.KdZZJ8U3Pb7TyYN0Oa3zRY397ykXBjW', 'super_admin'),
 (2,  'Demo Admin Hargeisa',       'hospital1@demo.bdms.test',    '+252630000002', '$2b$10$B3Chlik8n.ZJJypw73TGg.KdZZJ8U3Pb7TyYN0Oa3zRY397ykXBjW', 'hospital_admin'),
 (3,  'Demo Admin Burco',          'hospital2@demo.bdms.test',    '+252630000003', '$2b$10$B3Chlik8n.ZJJypw73TGg.KdZZJ8U3Pb7TyYN0Oa3zRY397ykXBjW', 'hospital_admin'),
 (4,  'Demo Staff Hargeisa',       'staff1@demo.bdms.test',       '+252630000004', '$2b$10$B3Chlik8n.ZJJypw73TGg.KdZZJ8U3Pb7TyYN0Oa3zRY397ykXBjW', 'hospital_staff'),
 (5,  'Demo Staff Burco',          'staff2@demo.bdms.test',       '+252630000005', '$2b$10$B3Chlik8n.ZJJypw73TGg.KdZZJ8U3Pb7TyYN0Oa3zRY397ykXBjW', 'hospital_staff'),
 (6,  'Amina Sample',              'donor1@demo.bdms.test',       '+252630000011', '$2b$10$B3Chlik8n.ZJJypw73TGg.KdZZJ8U3Pb7TyYN0Oa3zRY397ykXBjW', 'donor'),
 (7,  'Abdi Sample',               'donor2@demo.bdms.test',       '+252630000012', '$2b$10$B3Chlik8n.ZJJypw73TGg.KdZZJ8U3Pb7TyYN0Oa3zRY397ykXBjW', 'donor'),
 (8,  'Hodan Sample',              'donor3@demo.bdms.test',       '+252630000013', '$2b$10$B3Chlik8n.ZJJypw73TGg.KdZZJ8U3Pb7TyYN0Oa3zRY397ykXBjW', 'donor'),
 (9,  'Mohamed Sample',            'donor4@demo.bdms.test',       '+252630000014', '$2b$10$B3Chlik8n.ZJJypw73TGg.KdZZJ8U3Pb7TyYN0Oa3zRY397ykXBjW', 'donor'),
 (10, 'Fadumo Sample',             'donor5@demo.bdms.test',       '+252630000015', '$2b$10$B3Chlik8n.ZJJypw73TGg.KdZZJ8U3Pb7TyYN0Oa3zRY397ykXBjW', 'donor'),
 (11, 'Yusuf Sample',              'donor6@demo.bdms.test',       '+252630000016', '$2b$10$B3Chlik8n.ZJJypw73TGg.KdZZJ8U3Pb7TyYN0Oa3zRY397ykXBjW', 'donor'),
 (12, 'Ladan Sample',              'donor7@demo.bdms.test',       '+252630000017', '$2b$10$B3Chlik8n.ZJJypw73TGg.KdZZJ8U3Pb7TyYN0Oa3zRY397ykXBjW', 'donor'),
 (13, 'Ismail Sample',             'donor8@demo.bdms.test',       '+252630000018', '$2b$10$B3Chlik8n.ZJJypw73TGg.KdZZJ8U3Pb7TyYN0Oa3zRY397ykXBjW', 'donor');

INSERT INTO hospitals (id, name, license_number, region_id, city_id, address, phone, email, status) VALUES
 (1, 'Demo Hargeisa Hospital', 'DEMO-LIC-0001',
     (SELECT id FROM regions WHERE name='Maroodi Jeex'), (SELECT id FROM cities WHERE name='Hargeisa'),
     'Demo Street 1, Hargeisa', '+252630100001', 'info1@demo.bdms.test', 'approved'),
 (2, 'Demo Burco Hospital', 'DEMO-LIC-0002',
     (SELECT id FROM regions WHERE name='Togdheer'), (SELECT id FROM cities WHERE name='Burco'),
     'Demo Street 2, Burco', '+252630100002', 'info2@demo.bdms.test', 'approved');

INSERT INTO hospital_staff (user_id, hospital_id, position) VALUES
 (2, 1, 'Hospital Administrator'), (4, 1, 'Blood Bank Staff'),
 (3, 2, 'Hospital Administrator'), (5, 2, 'Blood Bank Staff');

INSERT INTO donors (id, user_id, gender, age, blood_group, region_id, city_id, is_available, screening_status, screened_at, screened_by_hospital_id, last_donation_date) VALUES
 (1, 6,  'female', 27, 'O+',  (SELECT id FROM regions WHERE name='Maroodi Jeex'), (SELECT id FROM cities WHERE name='Hargeisa'),   1, 'cleared',      '2026-06-10 10:00:00', 1, '2026-09-15'),
 (2, 7,  'male',   34, 'A+',  (SELECT id FROM regions WHERE name='Maroodi Jeex'), (SELECT id FROM cities WHERE name='Hargeisa'),   1, 'cleared',      '2026-06-12 11:00:00', 1, '2026-06-12'),
 (3, 8,  'female', 22, 'B+',  (SELECT id FROM regions WHERE name='Maroodi Jeex'), (SELECT id FROM cities WHERE name='Gabiley'),    1, 'not_screened', NULL, NULL, NULL),
 (4, 9,  'male',   41, 'O-',  (SELECT id FROM regions WHERE name='Togdheer'),     (SELECT id FROM cities WHERE name='Burco'),      1, 'cleared',      '2026-07-02 09:30:00', 2, '2026-07-02'),
 (5, 10, 'female', 30, 'AB+', (SELECT id FROM regions WHERE name='Awdal'),        (SELECT id FROM cities WHERE name='Borama'),     0, 'cleared',      '2026-05-20 14:00:00', 1, '2026-05-20'),
 (6, 11, 'male',   26, 'A-',  (SELECT id FROM regions WHERE name='Sahil'),        (SELECT id FROM cities WHERE name='Berbera'),    1, 'not_screened', NULL, NULL, NULL),
 (7, 12, 'female', 38, 'B-',  (SELECT id FROM regions WHERE name='Sanaag'),       (SELECT id FROM cities WHERE name='Ceerigaabo'), 1, 'deferred',     '2026-08-01 10:00:00', 2, NULL),
 (8, 13, 'male',   29, 'O+',  (SELECT id FROM regions WHERE name='Sool'),         (SELECT id FROM cities WHERE name='Laascaanood'),1, 'cleared',      '2026-08-18 12:00:00', 2, '2026-08-18');

INSERT INTO blood_requests (id, hospital_id, requested_by, blood_group, units_needed, units_fulfilled, urgency, needed_by, description, status, admin_note, created_at) VALUES
 (1, 1, 2, 'O+',  4, 1, 'high',     '2026-12-10', 'Demo request: surgery planned next week.',             'in_progress', NULL, '2026-11-20 09:00:00'),
 (2, 1, 4, 'A+',  2, 0, 'medium',   '2026-12-15', 'Demo request: routine stock refill.',                  'approved',    NULL, '2026-11-25 10:30:00'),
 (3, 2, 3, 'O-',  3, 0, 'critical', '2026-12-05', 'Demo request: emergency case.',                        'pending',     NULL, '2026-12-02 08:15:00'),
 (4, 2, 5, 'B+',  2, 2, 'low',      '2026-11-15', 'Demo request: completed example.',                     'fulfilled',   NULL, '2026-10-30 13:00:00'),
 (5, 1, 2, 'AB-', 1, 0, 'medium',   NULL,         'Demo request: rejected example.',                      'rejected',    'Duplicate of another request.', '2026-11-10 15:45:00'),
 (6, 1, 2, 'B+',  3, 0, 'high',     '2026-12-12', 'Demo request: waiting for approval.',                  'pending',     NULL, '2026-12-03 07:50:00');

INSERT INTO appointments (id, hospital_id, donor_id, request_id, type, scheduled_at, status, awaiting, note, created_by) VALUES
 (1, 1, 1, 1, 'donation',  '2026-12-08 10:00:00', 'scheduled', 'donor',    'Please bring a valid ID.', 2),
 (2, 1, 2, 2, 'donation',  '2026-12-09 11:30:00', 'confirmed', NULL,       NULL, 4),
 (3, 1, 3, NULL, 'screening', '2026-12-10 09:00:00', 'scheduled', 'hospital', 'Donor asked for a screening visit.', 8),
 (4, 2, 4, NULL, 'donation',  '2026-12-11 14:00:00', 'rescheduled', 'donor', 'Moved by hospital.', 3);

INSERT INTO donations (donor_id, hospital_id, request_id, donation_date, units, notes, recorded_by) VALUES
 (1, 1, 1, '2026-09-15', 1, 'Demo record', 4),
 (2, 1, NULL, '2026-06-12', 1, 'Demo record', 4),
 (4, 2, NULL, '2026-07-02', 1, 'Demo record', 5),
 (5, 1, NULL, '2026-05-20', 1, 'Demo record', 2),
 (8, 2, 4, '2026-08-18', 1, 'Demo record', 5),
 (1, 1, NULL, '2026-03-10', 1, 'Demo record', 4),
 (4, 2, 4, '2026-11-02', 1, 'Demo record', 5),
 (8, 2, 4, '2026-11-05', 1, 'Demo record', 5);

INSERT INTO notifications (user_id, type, title, message, related_type, related_id, is_read) VALUES
 (6, 'blood_request', 'Blood needed: O+', 'Demo Hargeisa Hospital needs O+ blood. Open Appointments to book a visit.', 'request', 1, 0),
 (6, 'appointment',   'Appointment invitation', 'Demo Hargeisa Hospital invited you for 2026-12-08 10:00. Please confirm or reschedule.', 'appointment', 1, 0),
 (2, 'request_update','Request update', 'Your blood request #1 is now In Progress.', 'request', 1, 1),
 (3, 'request_new',   'Request submitted', 'Your blood request #3 was submitted and is waiting for approval.', 'request', 3, 0),
 (1, 'request_new',   'New blood request', 'Demo Burco Hospital submitted an urgent O- request.', 'request', 3, 0);

INSERT INTO activity_logs (user_id, action, entity_type, entity_id, details, ip_address) VALUES
 (1, 'login', 'user', 1, 'Demo log entry', '127.0.0.1'),
 (2, 'request_create', 'blood_request', 1, 'Demo log entry', '127.0.0.1'),
 (1, 'request_approved', 'blood_request', 1, 'Demo log entry', '127.0.0.1'),
 (3, 'request_create', 'blood_request', 3, 'Demo log entry', '127.0.0.1'),
 (6, 'login', 'user', 6, 'Demo log entry', '127.0.0.1');
