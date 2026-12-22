-- =========================================================
-- DATABASE CALMMIND
-- Impor file ini lewat phpMyAdmin (tab "Import") di XAMPP.
-- File ini membuat database `calmmind`, semua tabel, dan data awal.
-- PERINGATAN: mengimpor ulang akan MENGHAPUS data lama di database ini.
-- =========================================================

SET NAMES utf8mb4;

DROP DATABASE IF EXISTS calmmind;
CREATE DATABASE calmmind CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE calmmind;

SET time_zone = '+00:00';

-- ---------------------------------------------------------
-- AKUN (User, Mitra, Admin)
-- ---------------------------------------------------------
CREATE TABLE users (
  id            VARCHAR(64)  NOT NULL PRIMARY KEY,
  name          VARCHAR(120) NOT NULL,
  email         VARCHAR(160) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  role          ENUM('user','mitra','admin') NOT NULL DEFAULT 'user',
  phone         VARCHAR(30)  NOT NULL DEFAULT '',
  gender        VARCHAR(30)  NOT NULL DEFAULT '',
  birth_date    VARCHAR(10)  NOT NULL DEFAULT '',
  bio           TEXT         NULL,
  photo         MEDIUMTEXT   NULL,
  status        VARCHAR(20)  NOT NULL DEFAULT 'Aktif',
  created_at    DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    DATETIME     NULL ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB;

-- Token login (dikirim frontend di header Authorization: Bearer ...)
CREATE TABLE auth_tokens (
  token_hash CHAR(64)    NOT NULL PRIMARY KEY,
  user_id    VARCHAR(64) NOT NULL,
  expires_at DATETIME    NOT NULL,
  created_at DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

-- Kode verifikasi Lupa Password
CREATE TABLE password_resets (
  email       VARCHAR(160) NOT NULL PRIMARY KEY,
  code_hash   VARCHAR(255) NOT NULL,
  reset_token CHAR(64)     NULL,
  expires_at  DATETIME     NOT NULL
) ENGINE=InnoDB;

-- ---------------------------------------------------------
-- KONSELOR / MITRA
-- ---------------------------------------------------------
CREATE TABLE counselors (
  id             VARCHAR(64)  NOT NULL PRIMARY KEY,
  user_id        VARCHAR(64)  NULL,
  name           VARCHAR(120) NOT NULL,
  email          VARCHAR(160) NOT NULL UNIQUE,
  specialization VARCHAR(120) NOT NULL DEFAULT 'Konselor',
  phone          VARCHAR(30)  NOT NULL DEFAULT '-',
  status         VARCHAR(20)  NOT NULL DEFAULT 'Aktif',
  experience     VARCHAR(80)  NOT NULL DEFAULT '',
  rating         VARCHAR(10)  NOT NULL DEFAULT '',
  sessions       VARCHAR(40)  NOT NULL DEFAULT '',
  price          INT          NOT NULL DEFAULT 50000,
  description    TEXT         NULL,
  available_days JSON         NULL,
  gender         VARCHAR(30)  NOT NULL DEFAULT '',
  education      VARCHAR(160) NOT NULL DEFAULT '',
  biography      TEXT         NULL,
  photo          MEDIUMTEXT   NULL,
  created_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB;

-- Jadwal milik Mitra (sesi konsultasi dan waktu ketersediaan)
CREATE TABLE mitra_schedules (
  id              VARCHAR(64)  NOT NULL PRIMARY KEY,
  mitra_email     VARCHAR(160) NOT NULL,
  consultation_id VARCHAR(64)  NULL,
  title           VARCHAR(160) NOT NULL,
  date            DATE         NOT NULL,
  start_time      VARCHAR(5)   NOT NULL,
  end_time        VARCHAR(5)   NOT NULL,
  type            VARCHAR(30)  NOT NULL DEFAULT 'Ketersediaan',
  status          VARCHAR(30)  NOT NULL DEFAULT 'Tersedia',
  note            TEXT         NULL,
  INDEX (mitra_email)
) ENGINE=InnoDB;

-- ---------------------------------------------------------
-- KONSULTASI (reguler dan Konsultasi Khusus) + CHAT
-- ---------------------------------------------------------
CREATE TABLE consultations (
  id               VARCHAR(64)  NOT NULL PRIMARY KEY,
  user_id          VARCHAR(64)  NULL,
  user_email       VARCHAR(160) NOT NULL,
  user_name        VARCHAR(120) NOT NULL,
  counselor_id     VARCHAR(160) NOT NULL DEFAULT '',
  counselor_email  VARCHAR(160) NOT NULL,
  counselor_name   VARCHAR(120) NOT NULL,
  specialty        VARCHAR(120) NOT NULL DEFAULT '',
  category         VARCHAR(20)  NOT NULL DEFAULT 'Reguler',
  service_id       VARCHAR(64)  NULL,
  service_name     VARCHAR(120) NULL,
  service_duration VARCHAR(120) NULL,
  date             DATE         NOT NULL,
  time             VARCHAR(5)   NOT NULL,
  method           VARCHAR(40)  NOT NULL,
  topic            VARCHAR(160) NOT NULL,
  description      TEXT         NULL,
  screening        JSON         NULL,
  counselor_percent INT         NULL,
  base_price       INT          NULL,
  discount         INT          NULL,
  price            INT          NOT NULL DEFAULT 0,
  uses_quota       TINYINT(1)   NOT NULL DEFAULT 0,
  subscription_id  VARCHAR(64)  NULL,
  payment_method   VARCHAR(60)  NULL,
  payment_status   VARCHAR(30)  NULL,
  status           VARCHAR(30)  NOT NULL DEFAULT 'Menunggu Konfirmasi',
  counselor_note   TEXT         NULL,
  hidden_by_user   TINYINT(1)   NOT NULL DEFAULT 0,
  package_id       VARCHAR(64)  NULL,
  package_sessions INT          NULL,
  session_number   INT          NULL,
  created_at       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX (user_email),
  INDEX (counselor_email),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE chat_messages (
  id              VARCHAR(64)  NOT NULL PRIMARY KEY,
  consultation_id VARCHAR(64)  NOT NULL,
  sender_role     VARCHAR(10)  NOT NULL,
  sender_name     VARCHAR(120) NOT NULL,
  text            TEXT         NOT NULL,
  edited          TINYINT(1)   NOT NULL DEFAULT 0,
  created_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (consultation_id) REFERENCES consultations(id) ON DELETE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------
-- LANGGANAN
-- ---------------------------------------------------------
CREATE TABLE plans (
  id            VARCHAR(64)  NOT NULL PRIMARY KEY,
  name          VARCHAR(120) NOT NULL,
  price         INT          NOT NULL DEFAULT 0,
  period_months INT          NOT NULL DEFAULT 1,
  period_label  VARCHAR(30)  NOT NULL DEFAULT '/bulan',
  description   TEXT         NULL,
  features      JSON         NULL,
  session_quota INT          NOT NULL DEFAULT 0,
  discount      INT          NOT NULL DEFAULT 0,
  recommended   TINYINT(1)   NOT NULL DEFAULT 0,
  active        TINYINT(1)   NOT NULL DEFAULT 1,
  sort_order    INT          NOT NULL DEFAULT 0
) ENGINE=InnoDB;

CREATE TABLE special_services (
  id          VARCHAR(64)  NOT NULL PRIMARY KEY,
  name        VARCHAR(120) NOT NULL,
  method      VARCHAR(40)  NOT NULL,
  duration    VARCHAR(120) NOT NULL,
  price       INT          NOT NULL DEFAULT 0,
  description TEXT         NULL,
  icon        VARCHAR(10)  NOT NULL DEFAULT '',
  session_count INT        NOT NULL DEFAULT 1,
  active      TINYINT(1)   NOT NULL DEFAULT 1,
  sort_order  INT          NOT NULL DEFAULT 0
) ENGINE=InnoDB;

CREATE TABLE subscriptions (
  id             VARCHAR(64)  NOT NULL PRIMARY KEY,
  user_id        VARCHAR(64)  NULL,
  user_email     VARCHAR(160) NOT NULL,
  user_name      VARCHAR(120) NOT NULL,
  plan_id        VARCHAR(64)  NOT NULL,
  plan_name      VARCHAR(120) NOT NULL,
  price          INT          NOT NULL DEFAULT 0,
  period_label   VARCHAR(30)  NOT NULL DEFAULT '',
  session_quota  INT          NOT NULL DEFAULT 0,
  discount       INT          NOT NULL DEFAULT 0,
  quota_used     INT          NOT NULL DEFAULT 0,
  start_date     DATE         NOT NULL,
  end_date       DATE         NOT NULL,
  payment_method VARCHAR(60)  NOT NULL DEFAULT '',
  auto_renew     TINYINT(1)   NOT NULL DEFAULT 1,
  status         VARCHAR(30)  NOT NULL DEFAULT 'Aktif',
  replaced_at    DATE         NULL,
  upgrade_credit INT          NOT NULL DEFAULT 0,
  hidden_by_user TINYINT(1)   NOT NULL DEFAULT 0,
  created_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX (user_email),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB;

-- Tagihan Midtrans. Struktur yang sama dibuat otomatis oleh lib/payments.php
-- untuk database yang diimpor sebelum fitur ini ada.
CREATE TABLE payments (
  id              VARCHAR(50)  NOT NULL PRIMARY KEY,
  user_id         VARCHAR(64)  NOT NULL,
  type            VARCHAR(20)  NOT NULL,
  reference_id    VARCHAR(64)  NULL,
  item_name       VARCHAR(160) NOT NULL,
  amount          INT          NOT NULL,
  status          VARCHAR(30)  NOT NULL DEFAULT 'Menunggu Pembayaran',
  payment_method  VARCHAR(60)  NULL,
  payload         JSON         NULL,
  counselor_email VARCHAR(160) NULL,
  slot_date       DATE         NULL,
  slot_time       VARCHAR(5)   NULL,
  snap_token      VARCHAR(100) NULL,
  expires_at      DATETIME     NOT NULL,
  paid_at         DATETIME     NULL,
  created_at      DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  service_fee       INT          NOT NULL DEFAULT 0,
  counselor_percent INT          NOT NULL DEFAULT 70,
  gateway_percent   DECIMAL(4,2) NOT NULL DEFAULT 2,
  refunded_at       DATETIME     NULL,
  INDEX (user_id),
  INDEX (counselor_email, slot_date)
) ENGINE=InnoDB;

-- ---------------------------------------------------------
-- PROGRAM INSTANSI (konseling untuk perusahaan dan sekolah)
-- Struktur yang sama dibuat otomatis oleh lib/organizations.php
-- untuk database yang diimpor sebelum fitur ini ada.
-- ---------------------------------------------------------
CREATE TABLE organizations (
  id               VARCHAR(64)  NOT NULL PRIMARY KEY,
  owner_id         VARCHAR(64)  NOT NULL,
  name             VARCHAR(160) NOT NULL,
  type             VARCHAR(20)  NOT NULL,
  city             VARCHAR(80)  NOT NULL DEFAULT '',
  pic_title        VARCHAR(80)  NOT NULL DEFAULT '',
  pic_phone        VARCHAR(30)  NOT NULL DEFAULT '',
  people_count     INT          NOT NULL DEFAULT 0,
  guardian_consent TINYINT(1)   NOT NULL DEFAULT 0,
  status           VARCHAR(30)  NOT NULL DEFAULT 'Menunggu Verifikasi',
  admin_note       VARCHAR(300) NOT NULL DEFAULT '',
  join_code        VARCHAR(12)  NOT NULL UNIQUE,
  session_limit    INT          NOT NULL DEFAULT 3,
  created_at       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX (owner_id)
) ENGINE=InnoDB;

CREATE TABLE organization_members (
  id        VARCHAR(64) NOT NULL PRIMARY KEY,
  org_id    VARCHAR(64) NOT NULL,
  user_id   VARCHAR(64) NOT NULL,
  unit      VARCHAR(80) NOT NULL DEFAULT '',
  status    VARCHAR(20) NOT NULL DEFAULT 'Aktif',
  joined_at DATETIME    NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY (org_id, user_id),
  INDEX (user_id)
) ENGINE=InnoDB;

CREATE TABLE organization_programs (
  id             VARCHAR(64)  NOT NULL PRIMARY KEY,
  org_id         VARCHAR(64)  NOT NULL,
  package_id     VARCHAR(64)  NOT NULL,
  package_name   VARCHAR(120) NOT NULL,
  price          INT          NOT NULL DEFAULT 0,
  session_quota  INT          NOT NULL,
  member_limit   INT          NOT NULL,
  start_date     DATE         NOT NULL,
  end_date       DATE         NOT NULL,
  payment_method VARCHAR(60)  NOT NULL DEFAULT '',
  status         VARCHAR(20)  NOT NULL DEFAULT 'Aktif',
  created_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX (org_id)
) ENGINE=InnoDB;

CREATE TABLE organization_sessions (
  consultation_id VARCHAR(64) NOT NULL PRIMARY KEY,
  org_id          VARCHAR(64) NOT NULL,
  program_id      VARCHAR(64) NOT NULL,
  user_id         VARCHAR(64) NOT NULL,
  INDEX (org_id),
  INDEX (program_id)
) ENGINE=InnoDB;

CREATE TABLE organization_packages (
  id            VARCHAR(64)  NOT NULL PRIMARY KEY,
  name          VARCHAR(120) NOT NULL,
  type          VARCHAR(20)  NOT NULL,
  price         INT          NOT NULL,
  session_quota INT          NOT NULL,
  member_limit  INT          NOT NULL,
  period_months INT          NOT NULL,
  description   VARCHAR(300) NOT NULL DEFAULT '',
  active        TINYINT(1)   NOT NULL DEFAULT 1
) ENGINE=InnoDB;

-- ---------------------------------------------------------
-- ARTIKEL
-- ---------------------------------------------------------
CREATE TABLE articles (
  id       VARCHAR(64)  NOT NULL PRIMARY KEY,
  title    VARCHAR(200) NOT NULL,
  category VARCHAR(80)  NOT NULL DEFAULT 'Kesehatan Mental',
  author   VARCHAR(120) NOT NULL DEFAULT 'Tim CalmMind',
  status   VARCHAR(20)  NOT NULL DEFAULT 'Draft',
  date     DATE         NULL,
  excerpt  TEXT         NULL,
  content  MEDIUMTEXT   NULL,
  video_url VARCHAR(255) NOT NULL DEFAULT '', -- tautan YouTube untuk video edukasi
  author_id VARCHAR(64)  NOT NULL DEFAULT ''  -- diisi untuk artikel tulisan Mitra
) ENGINE=InnoDB;

CREATE TABLE article_bookmarks (
  user_id    VARCHAR(64) NOT NULL,
  article_id VARCHAR(64) NOT NULL,
  PRIMARY KEY (user_id, article_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------
-- MOOD TRACKER & SELF ASSESSMENT
-- ---------------------------------------------------------
CREATE TABLE mood_entries (
  id         VARCHAR(64) NOT NULL PRIMARY KEY,
  user_id    VARCHAR(64) NOT NULL,
  mood       VARCHAR(30) NOT NULL,
  note       TEXT        NULL,
  created_at DATETIME    NOT NULL,
  test_type  VARCHAR(20) NOT NULL DEFAULT '', -- stress, depresi, burnout, kesepian; kosong = tes versi lama
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE self_assessments (
  id         VARCHAR(64) NOT NULL PRIMARY KEY,
  user_id    VARCHAR(64) NOT NULL,
  score      INT         NOT NULL,
  category   VARCHAR(80) NOT NULL,
  answers    JSON        NULL,
  note       TEXT        NULL,
  created_at DATETIME    NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------
-- KEUANGAN
-- Struktur yang sama dibuat otomatis oleh lib/finance.php
-- untuk database yang diimpor sebelum fitur ini ada.
-- ---------------------------------------------------------
-- Pencairan penghasilan Mitra
CREATE TABLE finance_payouts (
  id             VARCHAR(64)  NOT NULL PRIMARY KEY,
  mitra_id       VARCHAR(64)  NOT NULL,
  mitra_name     VARCHAR(120) NOT NULL,
  mitra_email    VARCHAR(160) NOT NULL,
  amount         INT          NOT NULL,
  bank_name      VARCHAR(60)  NOT NULL,
  account_number VARCHAR(40)  NOT NULL,
  account_name   VARCHAR(120) NOT NULL,
  status         VARCHAR(20)  NOT NULL DEFAULT 'Menunggu',
  note           VARCHAR(300) NOT NULL DEFAULT '',
  created_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  processed_at   DATETIME     NULL,
  INDEX (mitra_id)
) ENGINE=InnoDB;

-- Kas di luar Midtrans: tiket seminar dan biaya operasional
CREATE TABLE finance_entries (
  id         VARCHAR(64)  NOT NULL PRIMARY KEY,
  kind       VARCHAR(20)  NOT NULL,
  category   VARCHAR(60)  NOT NULL,
  amount     INT          NOT NULL,
  date       DATE         NOT NULL,
  note       VARCHAR(300) NOT NULL DEFAULT '',
  created_at DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX (date)
) ENGINE=InnoDB;

-- Tarif (satu baris, diisi otomatis oleh lib/finance.php)
CREATE TABLE finance_settings (
  id                 INT          NOT NULL PRIMARY KEY,
  counselor_percent  INT          NOT NULL DEFAULT 70,
  service_fee        INT          NOT NULL DEFAULT 2000,
  registration_fee   INT          NOT NULL DEFAULT 50000,
  gateway_percent    DECIMAL(4,2) NOT NULL DEFAULT 2,
  registration_since DATETIME     NOT NULL
) ENGINE=InnoDB;

-- ---------------------------------------------------------
-- COMMUNITY
-- ---------------------------------------------------------
CREATE TABLE community_posts (
  id          VARCHAR(64)  NOT NULL PRIMARY KEY,
  user_id     VARCHAR(64)  NULL,
  author      VARCHAR(120) NOT NULL,
  initials    VARCHAR(4)   NOT NULL DEFAULT '',
  category    VARCHAR(60)  NOT NULL,
  time        VARCHAR(40)  NOT NULL,
  content     TEXT         NOT NULL,
  base_likes  INT          NOT NULL DEFAULT 0,
  comments    JSON         NULL,
  created_at  DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE community_likes (
  post_id VARCHAR(64) NOT NULL,
  user_id VARCHAR(64) NOT NULL,
  PRIMARY KEY (post_id, user_id),
  FOREIGN KEY (post_id) REFERENCES community_posts(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE ON UPDATE CASCADE
) ENGINE=InnoDB;

CREATE TABLE community_reports (
  id               VARCHAR(64)  NOT NULL PRIMARY KEY,
  user_id          VARCHAR(64)  NULL,
  target_id        VARCHAR(64)  NOT NULL,
  post_id          VARCHAR(64)  NULL,
  target_type      VARCHAR(20)  NOT NULL,
  reported_author  VARCHAR(120) NOT NULL DEFAULT '',
  reported_content TEXT         NULL,
  reporter         VARCHAR(120) NOT NULL,
  reason           VARCHAR(120) NOT NULL,
  details          TEXT         NULL,
  status           VARCHAR(20)  NOT NULL DEFAULT 'Menunggu',
  created_at       DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL ON UPDATE CASCADE
) ENGINE=InnoDB;

-- ---------------------------------------------------------
-- PENGINGAT USER
-- Struktur yang sama dibuat otomatis oleh lib/reminders.php
-- untuk database yang diimpor sebelum fitur ini ada.
-- ---------------------------------------------------------
CREATE TABLE reminder_settings (
  user_id  VARCHAR(64) NOT NULL PRIMARY KEY,
  settings TEXT        NOT NULL
) ENGINE=InnoDB;

CREATE TABLE reminder_reads (
  user_id      VARCHAR(64)  NOT NULL,
  reminder_key VARCHAR(160) NOT NULL,
  read_at      DATETIME     NOT NULL,
  PRIMARY KEY (user_id, reminder_key)
) ENGINE=InnoDB;

-- =========================================================
-- DATA AWAL
-- Password akun demo:
--   Admin : admin@calmmind.com / Admin123!
--   User  : budi@calmmind.com  / User123!  (juga alya, rizky, dinda, maya, bima @example.com)
--   Mitra : nadia@calmmind.com / Mitra123! (juga raka, anisa, dimas @calmmind.com)
-- =========================================================

INSERT INTO users (id, name, email, password_hash, role, phone, status) VALUES
('ADM-1', 'Admin CalmMind', 'admin@calmmind.com', '$2y$10$xGuQqiZ8bYimY4zGYgYvNeoepCkO0b8fQIutkwFfqjZ362lwOtwxm', 'admin', '-', 'Aktif'),
('CM-1', 'Budi Santoso', 'budi@calmmind.com', '$2y$10$ztucw9rD6XIxDPeaR9Zmhes3tGyiUqh/TUcEZBycx5O8eUCvMomdC', 'user', '081234567800', 'Aktif'),
('CM-2', 'Alya Putri', 'alya@example.com', '$2y$10$ztucw9rD6XIxDPeaR9Zmhes3tGyiUqh/TUcEZBycx5O8eUCvMomdC', 'user', '081234567801', 'Aktif'),
('CM-3', 'Rizky Pratama', 'rizky@example.com', '$2y$10$ztucw9rD6XIxDPeaR9Zmhes3tGyiUqh/TUcEZBycx5O8eUCvMomdC', 'user', '081234567802', 'Aktif'),
('CM-4', 'Dinda Safitri', 'dinda@example.com', '$2y$10$ztucw9rD6XIxDPeaR9Zmhes3tGyiUqh/TUcEZBycx5O8eUCvMomdC', 'user', '081234567803', 'Nonaktif'),
('CM-5', 'Maya Putri', 'maya@example.com', '$2y$10$ztucw9rD6XIxDPeaR9Zmhes3tGyiUqh/TUcEZBycx5O8eUCvMomdC', 'user', '081234567804', 'Aktif'),
('CM-6', 'Bima Aditya', 'bima@example.com', '$2y$10$ztucw9rD6XIxDPeaR9Zmhes3tGyiUqh/TUcEZBycx5O8eUCvMomdC', 'user', '081234567805', 'Aktif'),
('MT-1', 'Dr. Nadia Putri', 'nadia@calmmind.com', '$2y$10$ACWvgwgs9r9xByvmzXEfL.MGY.mIRlqLveXMotfPWUrdOpcyWB0lm', 'mitra', '081234567811', 'Aktif'),
('MT-2', 'Psikolog Raka Pratama', 'raka@calmmind.com', '$2y$10$ACWvgwgs9r9xByvmzXEfL.MGY.mIRlqLveXMotfPWUrdOpcyWB0lm', 'mitra', '081234567812', 'Aktif'),
('MT-3', 'Psikolog Anisa Rahma', 'anisa@calmmind.com', '$2y$10$ACWvgwgs9r9xByvmzXEfL.MGY.mIRlqLveXMotfPWUrdOpcyWB0lm', 'mitra', '081234567813', 'Aktif'),
('MT-4', 'Psikolog Dimas Saputra', 'dimas@calmmind.com', '$2y$10$ACWvgwgs9r9xByvmzXEfL.MGY.mIRlqLveXMotfPWUrdOpcyWB0lm', 'mitra', '081234567814', 'Aktif');

INSERT INTO counselors (id, user_id, name, email, specialization, phone, status, experience, rating, sessions, price, description, available_days, education) VALUES
('1', 'MT-1', 'Dr. Nadia Putri', 'nadia@calmmind.com', 'Psikolog Klinis', '081234567811', 'Aktif', '5 tahun pengalaman', '4.9', '120+ sesi', 75000,
 'Berfokus pada pendampingan pengelolaan stres, kecemasan, pengembangan diri, dan kesejahteraan emosional.',
 '["Senin","Selasa","Rabu","Kamis","Jumat"]', 'S2 Psikologi Profesi'),
('2', 'MT-2', 'Psikolog Raka Pratama', 'raka@calmmind.com', 'Psikolog Klinis', '081234567812', 'Aktif', '4 tahun pengalaman', '4.8', '100+ sesi', 65000,
 'Memiliki fokus pendampingan pada manajemen emosi, masalah akademik, relasi sosial, dan adaptasi kehidupan.',
 '["Senin","Rabu","Kamis","Jumat","Sabtu"]', 'S2 Psikologi Profesi'),
('3', 'MT-3', 'Psikolog Anisa Rahma', 'anisa@calmmind.com', 'Konselor Keluarga', '081234567813', 'Aktif', '6 tahun pengalaman', '4.9', '150+ sesi', 80000,
 'Berfokus pada komunikasi interpersonal, hubungan keluarga, hubungan sosial, dan pengembangan kepercayaan diri.',
 '["Selasa","Rabu","Kamis","Sabtu"]', 'S2 Psikologi Profesi'),
('4', 'MT-4', 'Psikolog Dimas Saputra', 'dimas@calmmind.com', 'Konselor Remaja', '081234567814', 'Nonaktif', '3 tahun pengalaman', '4.7', '80+ sesi', 60000,
 'Mendampingi remaja dan dewasa muda dalam menghadapi tantangan pendidikan, pertemanan, dan pengembangan diri.',
 '["Senin","Selasa","Jumat","Sabtu"]', 'S1 Psikologi');

INSERT INTO consultations (id, user_id, user_email, user_name, counselor_id, counselor_email, counselor_name, specialty, date, time, method, topic, description, price, status, created_at) VALUES
('KNS001', 'CM-2', 'alya@example.com', 'Alya Putri', 'nadia@calmmind.com', 'nadia@calmmind.com', 'Dr. Nadia Putri', 'Psikolog Klinis', '2027-01-12', '10:00', 'Video Call', 'Konsultasi Kecemasan', 'Saya sering merasa cemas ketika menghadapi tugas kuliah.', 75000, 'Menunggu Konfirmasi', '2026-12-10 08:00:00'),
('KNS002', 'CM-3', 'rizky@example.com', 'Rizky Pratama', 'nadia@calmmind.com', 'nadia@calmmind.com', 'Dr. Nadia Putri', 'Psikolog Klinis', '2027-01-12', '13:00', 'Video Call', 'Pengembangan Diri', 'Ingin berdiskusi mengenai kepercayaan diri.', 75000, 'Dikonfirmasi', '2026-12-11 08:00:00'),
('KNS003', 'CM-4', 'dinda@example.com', 'Dinda Safitri', 'nadia@calmmind.com', 'nadia@calmmind.com', 'Dr. Nadia Putri', 'Psikolog Klinis', '2027-01-13', '09:00', 'Chat', 'Stres Akademik', 'Mengalami tekanan karena tugas dan kegiatan organisasi.', 75000, 'Menunggu Konfirmasi', '2026-12-12 08:00:00'),
('KNS004', 'CM-5', 'maya@example.com', 'Maya Putri', 'nadia@calmmind.com', 'nadia@calmmind.com', 'Dr. Nadia Putri', 'Psikolog Klinis', '2026-12-10', '15:00', 'Video Call', 'Manajemen Emosi', 'Ingin belajar mengelola emosi sehari-hari.', 75000, 'Selesai', '2026-12-01 08:00:00'),
('KNS005', 'CM-6', 'bima@example.com', 'Bima Aditya', 'nadia@calmmind.com', 'nadia@calmmind.com', 'Dr. Nadia Putri', 'Psikolog Klinis', '2026-12-11', '11:00', 'Voice Call', 'Konsultasi Kecemasan', 'Meminta jadwal konsultasi di luar waktu layanan.', 75000, 'Ditolak', '2026-12-02 08:00:00');

INSERT INTO chat_messages (id, consultation_id, sender_role, sender_name, text, created_at) VALUES
('MSG-1', 'KNS002', 'mitra', 'Dr. Nadia Putri', 'Halo Rizky, terima kasih sudah membuat jadwal. Sampai bertemu di sesi kita ya.', '2026-12-11 09:00:00');

INSERT INTO mitra_schedules (id, mitra_email, consultation_id, title, date, start_time, end_time, type, status, note) VALUES
('1', 'nadia@calmmind.com', 'KNS002', 'Konsultasi Rizky Pratama', '2027-01-12', '13:00', '14:00', 'Konsultasi', 'Terjadwal', 'Pengembangan Diri'),
('2', 'nadia@calmmind.com', NULL, 'Waktu tersedia', '2027-01-14', '10:00', '12:00', 'Ketersediaan', 'Tersedia', 'Slot konsultasi terbuka');

INSERT INTO plans (id, name, price, period_months, period_label, description, features, session_quota, discount, recommended, active, sort_order) VALUES
('free', 'CalmMind Basic', 0, 0, 'selamanya', 'Mulai mengenali diri dengan fitur dasar.',
 '["Mood Tracker dan Self Assessment","Artikel edukasi kesehatan mental","Community Support"]', 0, 0, 0, 1, 1),
('grow', 'CalmMind Grow', 49000, 1, '/bulan', 'Untuk kamu yang ingin rutin didampingi.',
 '["Semua fitur Basic","1 sesi Chat Konsultasi Khusus setiap periode","Diskon 10% Konsultasi Khusus","Latihan relaksasi dan jurnal terpandu"]', 1, 10, 0, 1, 2),
('thrive', 'CalmMind Thrive', 150000, 3, '/3 bulan', 'Pendampingan lebih lengkap dan hemat.',
 '["Semua fitur Grow","3 sesi Konsultasi Khusus setiap periode","Diskon 20% Konsultasi Khusus","Prioritas jadwal dengan psikolog"]', 3, 20, 1, 1, 3);

INSERT INTO special_services (id, name, method, duration, price, description, icon, session_count, active, sort_order) VALUES
('chat-3d', 'Chat Intensif', 'Chat', 'Chat 3 hari dengan psikolog', 99000, 'Bercerita lewat pesan teks kapan pun selama 3 hari. Cocok bila kamu lebih nyaman menulis.', '✉', 1, 1, 1),
('voice-45', 'Voice Call', 'Voice Call', 'Panggilan suara 45 menit', 120000, 'Bicara langsung tanpa kamera. Nyaman untuk kamu yang ingin tetap privat.', '☏', 1, 1, 2),
('video-60', 'Video Call', 'Video Call', 'Tatap muka online 60 menit', 150000, 'Sesi tatap muka online agar psikolog bisa memahami ceritamu lebih utuh.', '▶', 1, 1, 3),
('video-pack-4', 'Paket Pemulihan 4 Sesi', 'Video Call', '4 sesi video call, 60 menit', 520000, 'Pendampingan berkelanjutan dengan psikolog yang sama. Sesi pertama dijadwalkan sekarang, sisanya bisa kamu atur kapan saja.', '✦', 4, 1, 4);

INSERT INTO organization_packages (id, name, type, price, session_quota, member_limit, period_months, description) VALUES
('sekolah-peduli', 'Sekolah Peduli', 'Sekolah', 1250000, 10, 50, 6, 'Untuk memulai layanan konseling online di satu angkatan atau beberapa kelas.'),
('sekolah-sehat', 'Sekolah Sehat Mental', 'Sekolah', 2875000, 25, 200, 6, 'Untuk mendampingi siswa satu sekolah selama satu semester.'),
('tim-sehat', 'Tim Sehat', 'Perusahaan', 1400000, 10, 25, 3, 'Untuk tim kecil yang ingin mencoba program konseling karyawan.'),
('perusahaan-sejahtera', 'Perusahaan Sejahtera', 'Perusahaan', 3900000, 30, 100, 6, 'Untuk program kesehatan mental karyawan yang berjalan rutin.');

INSERT INTO articles (id, title, category, author, status, date, excerpt, content) VALUES
('1', 'Mengenal Kesehatan Mental dan Pentingnya Menjaganya', 'Kesehatan Mental', 'Tim Edukasi CalmMind', 'Terbit', '2026-11-01',
 'Memahami kesehatan mental merupakan langkah awal untuk mengenali kebutuhan diri dan menjaga kesejahteraan emosional.',
 'Kesehatan mental merupakan bagian penting dari kesejahteraan seseorang. Kesehatan mental berkaitan dengan cara kita berpikir, merasakan, mengambil keputusan, menghadapi tekanan, dan menjalin hubungan dengan orang lain.\nMenjaga kesehatan mental dapat dimulai dari langkah sederhana, seperti mengenali emosi, menjaga pola istirahat, melakukan aktivitas yang disukai, membangun hubungan yang suportif, serta mencari bantuan ketika diperlukan.\nSetiap orang memiliki pengalaman yang berbeda. Karena itu, hindari membandingkan perjalanan diri sendiri dengan orang lain. Berikan ruang bagi diri untuk beristirahat dan berkembang.'),
('2', 'Cara Mengelola Stres di Tengah Kesibukan Kuliah', 'Manajemen Stres', 'Tim Edukasi CalmMind', 'Terbit', '2026-11-03',
 'Tugas, ujian, dan kegiatan organisasi dapat terasa berat. Kenali beberapa kebiasaan sederhana untuk membantu mengelola stres.',
 'Kesibukan kuliah dapat menghadirkan berbagai tekanan, mulai dari tugas, ujian, kegiatan organisasi, hingga tuntutan pribadi. Stres merupakan respons yang dapat muncul ketika seseorang menghadapi situasi yang dirasa menantang.\nCobalah membagi tugas besar menjadi beberapa langkah kecil. Susun prioritas yang realistis, sisihkan waktu istirahat, dan komunikasikan kebutuhanmu kepada orang yang dipercaya.\nJika stres terasa terus-menerus atau mengganggu aktivitas sehari-hari, pertimbangkan untuk berbicara dengan tenaga profesional.'),
('3', 'Belajar Menerima Diri dan Membangun Kepercayaan Diri', 'Pengembangan Diri', 'Tim Edukasi CalmMind', 'Terbit', '2026-11-05',
 'Penerimaan diri membantu kita memahami kelebihan dan kekurangan tanpa harus terus-menerus membandingkan diri.',
 'Penerimaan diri adalah proses memahami diri secara lebih utuh, termasuk kelebihan, keterbatasan, dan pengalaman yang telah dilalui.\nMulailah dengan berbicara kepada diri sendiri secara lebih ramah. Hargai kemajuan kecil, tetapkan tujuan yang realistis, dan ingat bahwa setiap orang memiliki proses perkembangan yang berbeda.\nKepercayaan diri tidak harus muncul sekaligus. Ia dapat dibangun melalui pengalaman, latihan, dan dukungan yang sehat.'),
('4', 'Pentingnya Memiliki Lingkungan Pertemanan yang Suportif', 'Relasi Sosial', 'Tim Edukasi CalmMind', 'Terbit', '2026-11-07',
 'Hubungan yang saling menghargai dan mendukung dapat menjadi salah satu sumber kekuatan ketika menghadapi masa sulit.',
 'Lingkungan pertemanan yang suportif memberikan ruang bagi seseorang untuk didengar, dihargai, dan menjadi diri sendiri.\nPertemanan yang sehat dibangun melalui komunikasi terbuka, rasa saling menghormati, batasan yang jelas, dan kepedulian dua arah.\nKamu tidak harus menceritakan semua hal kepada setiap orang. Pilih orang yang kamu percaya dan tetap jaga batasan pribadi.'),
('5', 'Pentingnya Istirahat dan Tidur yang Cukup', 'Gaya Hidup Sehat', 'Tim CalmMind', 'Draft', '2026-11-10',
 'Istirahat dan tidur yang cukup mendukung konsentrasi, suasana hati, dan aktivitas sehari-hari.',
 'Istirahat dan tidur yang cukup mendukung konsentrasi, suasana hati, dan aktivitas sehari-hari. Buat rutinitas tidur yang konsisten sesuai kebutuhan tubuh.');

INSERT INTO mood_entries (id, user_id, mood, note, created_at) VALUES
('1', 'CM-1', 'Senang', 'Hari ini presentasi berjalan lancar.', '2026-12-19 12:00:00'),
('2', 'CM-1', 'Biasa saja', 'Cukup lelah setelah kuliah.', '2026-12-20 12:00:00');

INSERT INTO community_posts (id, user_id, author, initials, category, time, content, base_likes, comments, created_at) VALUES
('POST001', 'CM-2', 'Alya Putri', 'AP', 'Pengembangan Diri', 'Cerita komunitas',
 'Akhir-akhir ini aku sedang belajar untuk tidak terlalu keras pada diri sendiri. Ternyata memberikan waktu untuk beristirahat juga merupakan bentuk menghargai diri sendiri. Semangat untuk kita semua! 💜',
 12, '[{"id":"C001","userId":"MT-1","author":"Nadia","content":"Setuju sekali! Jangan lupa apresiasi diri sendiri.","replies":[]}]', '2026-12-01 08:00:00'),
('POST002', 'CM-3', 'Rizky Pratama', 'RP', 'Kesehatan Mental', 'Cerita komunitas',
 'Minggu ini cukup melelahkan karena banyak tugas. Aku mencoba membuat daftar prioritas agar semuanya terasa lebih teratur. Ternyata membagi pekerjaan menjadi bagian kecil cukup membantu.',
 8, '[]', '2026-12-02 08:00:00'),
('POST003', 'CM-4', 'Dinda Safitri', 'DS', 'Dukungan', 'Cerita komunitas',
 'Untuk siapa pun yang sedang berjuang hari ini, kamu tidak harus menyelesaikan semuanya sekaligus. Satu langkah kecil tetap merupakan kemajuan. 🌷',
 20, '[{"id":"C002","userId":"CM-5","author":"Maya","content":"Terima kasih sudah mengingatkan hal ini.","replies":[]},{"id":"C003","userId":"CM-6","author":"Bima","content":"Semangat semuanya!","replies":[]}]', '2026-12-03 08:00:00');
