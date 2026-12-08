-- ============================================================================
-- Blood Donation Management System - Somaliland
-- Database schema (MySQL 8.0.16 or newer, because CHECK constraints are used)
-- Run this file FIRST, then run seed.sql for demo data.
-- ============================================================================
CREATE DATABASE IF NOT EXISTS blood_donation_somaliland
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE blood_donation_somaliland;

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS activity_logs, notifications, donations, appointments, blood_requests,
  hospital_staff, donors, hospitals, users, cities, regions;
SET FOREIGN_KEY_CHECKS = 1;

-- ---------- Reference data: regions and districts/cities ----------
CREATE TABLE regions (
  id   INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(60) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_regions_name (name)
) ENGINE=InnoDB;

CREATE TABLE cities (
  id        INT UNSIGNED NOT NULL AUTO_INCREMENT,
  region_id INT UNSIGNED NOT NULL,
  name      VARCHAR(80) NOT NULL,
  PRIMARY KEY (id),
  UNIQUE KEY uq_cities_region_name (region_id, name),
  CONSTRAINT fk_cities_region FOREIGN KEY (region_id) REFERENCES regions (id)
) ENGINE=InnoDB;

-- ---------- Users (all four roles log in from this table) ----------
CREATE TABLE users (
  id             INT UNSIGNED NOT NULL AUTO_INCREMENT,
  full_name      VARCHAR(120) NOT NULL,
  email          VARCHAR(150) NOT NULL,
  phone          VARCHAR(20)  NOT NULL,
  password_hash  VARCHAR(255) NOT NULL,
  role           ENUM('super_admin','hospital_admin','hospital_staff','donor') NOT NULL,
  is_active      TINYINT(1) NOT NULL DEFAULT 1,
  preferred_lang ENUM('en','so') NOT NULL DEFAULT 'en',
  last_login_at  DATETIME NULL,
  created_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email),
  KEY idx_users_role (role)
) ENGINE=InnoDB;

-- ---------- Hospitals ----------
CREATE TABLE hospitals (
  id             INT UNSIGNED NOT NULL AUTO_INCREMENT,
  name           VARCHAR(150) NOT NULL,
  license_number VARCHAR(60) NULL,
  region_id      INT UNSIGNED NOT NULL,
  city_id        INT UNSIGNED NOT NULL,
  address        VARCHAR(255) NOT NULL,
  phone          VARCHAR(20)  NOT NULL,
  email          VARCHAR(150) NULL,
  status         ENUM('pending','approved','suspended') NOT NULL DEFAULT 'pending',
  created_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_hospitals_license (license_number),
  KEY idx_hospitals_status (status),
  KEY idx_hospitals_region (region_id, city_id),
  CONSTRAINT fk_hospitals_region FOREIGN KEY (region_id) REFERENCES regions (id),
  CONSTRAINT fk_hospitals_city   FOREIGN KEY (city_id)   REFERENCES cities (id)
) ENGINE=InnoDB;

-- Links hospital users (administrator AND staff) to their hospital
CREATE TABLE hospital_staff (
  id          INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id     INT UNSIGNED NOT NULL,
  hospital_id INT UNSIGNED NOT NULL,
  position    VARCHAR(80) NOT NULL DEFAULT 'Staff',
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_staff_user (user_id),
  KEY idx_staff_hospital (hospital_id),
  CONSTRAINT fk_staff_user     FOREIGN KEY (user_id)     REFERENCES users (id)     ON DELETE CASCADE,
  CONSTRAINT fk_staff_hospital FOREIGN KEY (hospital_id) REFERENCES hospitals (id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------- Donors ----------
-- screening_status is set ONLY by hospital staff after a real medical screening.
-- The system never decides medical eligibility by itself.
CREATE TABLE donors (
  id                      INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id                 INT UNSIGNED NOT NULL,
  gender                  ENUM('male','female') NOT NULL,
  age                     TINYINT UNSIGNED NOT NULL,
  blood_group             ENUM('A+','A-','B+','B-','AB+','AB-','O+','O-') NOT NULL,
  region_id               INT UNSIGNED NOT NULL,
  city_id                 INT UNSIGNED NOT NULL,
  is_available            TINYINT(1) NOT NULL DEFAULT 1,
  screening_status        ENUM('not_screened','cleared','deferred') NOT NULL DEFAULT 'not_screened',
  screened_at             DATETIME NULL,
  screened_by_hospital_id INT UNSIGNED NULL,
  last_donation_date      DATE NULL,
  created_at              DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at              DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_donors_user (user_id),
  KEY idx_donors_search (blood_group, region_id, city_id, is_available),
  KEY idx_donors_screening (screening_status),
  CONSTRAINT chk_donors_age CHECK (age BETWEEN 18 AND 100),
  CONSTRAINT fk_donors_user     FOREIGN KEY (user_id)   REFERENCES users (id)   ON DELETE CASCADE,
  CONSTRAINT fk_donors_region   FOREIGN KEY (region_id) REFERENCES regions (id),
  CONSTRAINT fk_donors_city     FOREIGN KEY (city_id)   REFERENCES cities (id),
  CONSTRAINT fk_donors_screener FOREIGN KEY (screened_by_hospital_id) REFERENCES hospitals (id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ---------- Blood requests ----------
CREATE TABLE blood_requests (
  id              INT UNSIGNED NOT NULL AUTO_INCREMENT,
  hospital_id     INT UNSIGNED NOT NULL,
  requested_by    INT UNSIGNED NOT NULL,
  blood_group     ENUM('A+','A-','B+','B-','AB+','AB-','O+','O-') NOT NULL,
  units_needed    TINYINT UNSIGNED NOT NULL,
  units_fulfilled TINYINT UNSIGNED NOT NULL DEFAULT 0,
  urgency         ENUM('low','medium','high','critical') NOT NULL DEFAULT 'medium',
  needed_by       DATE NULL,
  description     TEXT NULL,
  status          ENUM('pending','approved','in_progress','fulfilled','rejected') NOT NULL DEFAULT 'pending',
  admin_note      VARCHAR(255) NULL,
  created_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at      DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_requests_status (status),
  KEY idx_requests_hospital (hospital_id, status),
  KEY idx_requests_group (blood_group),
  CONSTRAINT chk_requests_units CHECK (units_needed BETWEEN 1 AND 50),
  CONSTRAINT fk_requests_hospital FOREIGN KEY (hospital_id)  REFERENCES hospitals (id) ON DELETE CASCADE,
  CONSTRAINT fk_requests_user     FOREIGN KEY (requested_by) REFERENCES users (id)
) ENGINE=InnoDB;

-- ---------- Appointments ----------
-- "awaiting" says who must answer next (donor or hospital).
CREATE TABLE appointments (
  id           INT UNSIGNED NOT NULL AUTO_INCREMENT,
  hospital_id  INT UNSIGNED NOT NULL,
  donor_id     INT UNSIGNED NOT NULL,
  request_id   INT UNSIGNED NULL,
  type         ENUM('screening','donation') NOT NULL DEFAULT 'donation',
  scheduled_at DATETIME NOT NULL,
  status       ENUM('scheduled','confirmed','rescheduled','cancelled','completed') NOT NULL DEFAULT 'scheduled',
  awaiting     ENUM('donor','hospital') NULL,
  note         VARCHAR(255) NULL,
  created_by   INT UNSIGNED NOT NULL,
  created_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_appt_time (scheduled_at),
  KEY idx_appt_hospital (hospital_id, status),
  KEY idx_appt_donor (donor_id, status),
  CONSTRAINT fk_appt_hospital FOREIGN KEY (hospital_id) REFERENCES hospitals (id) ON DELETE CASCADE,
  CONSTRAINT fk_appt_donor    FOREIGN KEY (donor_id)    REFERENCES donors (id)    ON DELETE CASCADE,
  CONSTRAINT fk_appt_request  FOREIGN KEY (request_id)  REFERENCES blood_requests (id) ON DELETE SET NULL,
  CONSTRAINT fk_appt_creator  FOREIGN KEY (created_by)  REFERENCES users (id)
) ENGINE=InnoDB;

-- ---------- Donations (history) ----------
CREATE TABLE donations (
  id             INT UNSIGNED NOT NULL AUTO_INCREMENT,
  donor_id       INT UNSIGNED NOT NULL,
  hospital_id    INT UNSIGNED NOT NULL,
  request_id     INT UNSIGNED NULL,
  appointment_id INT UNSIGNED NULL,
  donation_date  DATE NOT NULL,
  units          TINYINT UNSIGNED NOT NULL DEFAULT 1,
  notes          VARCHAR(255) NULL,
  recorded_by    INT UNSIGNED NOT NULL,
  created_at     DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_donations_appointment (appointment_id),
  KEY idx_donations_date (donation_date),
  KEY idx_donations_donor (donor_id),
  KEY idx_donations_hospital (hospital_id),
  CONSTRAINT chk_donations_units CHECK (units BETWEEN 1 AND 5),
  CONSTRAINT fk_don_donor    FOREIGN KEY (donor_id)       REFERENCES donors (id)    ON DELETE CASCADE,
  CONSTRAINT fk_don_hospital FOREIGN KEY (hospital_id)    REFERENCES hospitals (id) ON DELETE CASCADE,
  CONSTRAINT fk_don_request  FOREIGN KEY (request_id)     REFERENCES blood_requests (id) ON DELETE SET NULL,
  CONSTRAINT fk_don_appt     FOREIGN KEY (appointment_id) REFERENCES appointments (id)   ON DELETE SET NULL,
  CONSTRAINT fk_don_user     FOREIGN KEY (recorded_by)    REFERENCES users (id)
) ENGINE=InnoDB;

-- ---------- Notifications ----------
CREATE TABLE notifications (
  id           INT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id      INT UNSIGNED NOT NULL,
  type         VARCHAR(40)  NOT NULL,
  title        VARCHAR(150) NOT NULL,
  message      VARCHAR(500) NOT NULL,
  related_type VARCHAR(30) NULL,
  related_id   INT UNSIGNED NULL,
  is_read      TINYINT(1) NOT NULL DEFAULT 0,
  created_at   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_notif_user (user_id, is_read, created_at),
  CONSTRAINT fk_notif_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------- Activity logs (audit trail) ----------
CREATE TABLE activity_logs (
  id          BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id     INT UNSIGNED NULL,
  action      VARCHAR(60)  NOT NULL,
  entity_type VARCHAR(40) NULL,
  entity_id   INT UNSIGNED NULL,
  details     VARCHAR(255) NULL,
  ip_address  VARCHAR(45) NULL,
  created_at  DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_log_created (created_at),
  KEY idx_log_user (user_id),
  KEY idx_log_action (action),
  CONSTRAINT fk_log_user FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE SET NULL
) ENGINE=InnoDB;

-- ---------- Reference data: Somaliland regions and main districts ----------
INSERT INTO regions (name) VALUES
  ('Maroodi Jeex'), ('Awdal'), ('Sahil'), ('Togdheer'), ('Sanaag'), ('Sool');

INSERT INTO cities (region_id, name) VALUES
  ((SELECT id FROM regions WHERE name='Maroodi Jeex'), 'Hargeisa'),
  ((SELECT id FROM regions WHERE name='Maroodi Jeex'), 'Gabiley'),
  ((SELECT id FROM regions WHERE name='Maroodi Jeex'), 'Salaxley'),
  ((SELECT id FROM regions WHERE name='Maroodi Jeex'), 'Baligubadle'),
  ((SELECT id FROM regions WHERE name='Awdal'), 'Borama'),
  ((SELECT id FROM regions WHERE name='Awdal'), 'Baki'),
  ((SELECT id FROM regions WHERE name='Awdal'), 'Lughaya'),
  ((SELECT id FROM regions WHERE name='Awdal'), 'Zeila'),
  ((SELECT id FROM regions WHERE name='Sahil'), 'Berbera'),
  ((SELECT id FROM regions WHERE name='Sahil'), 'Sheikh'),
  ((SELECT id FROM regions WHERE name='Togdheer'), 'Burco'),
  ((SELECT id FROM regions WHERE name='Togdheer'), 'Odweyne'),
  ((SELECT id FROM regions WHERE name='Togdheer'), 'Buuhoodle'),
  ((SELECT id FROM regions WHERE name='Sanaag'), 'Ceerigaabo'),
  ((SELECT id FROM regions WHERE name='Sanaag'), 'Ceel Afweyn'),
  ((SELECT id FROM regions WHERE name='Sanaag'), 'Badhan'),
  ((SELECT id FROM regions WHERE name='Sool'), 'Laascaanood'),
  ((SELECT id FROM regions WHERE name='Sool'), 'Caynabo'),
  ((SELECT id FROM regions WHERE name='Sool'), 'Xudun'),
  ((SELECT id FROM regions WHERE name='Sool'), 'Taleex');
