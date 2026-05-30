-- ============================================
-- OFMS v2 — Multi-Organization Finance System
-- MySQL Schema
-- ============================================

CREATE DATABASE IF NOT EXISTS ofms_v2 CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE ofms_v2;

-- ============================================
-- USERS (platform-level)
-- ============================================
CREATE TABLE users (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name          VARCHAR(100) NOT NULL,
  email         VARCHAR(150) NOT NULL UNIQUE,
  password      VARCHAR(255) NOT NULL,
  avatar        VARCHAR(255) DEFAULT NULL,
  is_active     TINYINT(1) NOT NULL DEFAULT 1,
  is_super_admin TINYINT(1) NOT NULL DEFAULT 0,
  created_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- ============================================
-- ORGANIZATIONS
-- ============================================
CREATE TABLE organizations (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(150) NOT NULL,
  slug        VARCHAR(100) NOT NULL UNIQUE,
  description TEXT DEFAULT NULL,
  logo        VARCHAR(255) DEFAULT NULL,
  currency    VARCHAR(10) NOT NULL DEFAULT 'IDR',
  is_active   TINYINT(1) NOT NULL DEFAULT 1,
  created_by  INT UNSIGNED NOT NULL,
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (created_by) REFERENCES users(id)
);

-- ============================================
-- ORGANIZATION MEMBERS (role per org)
-- role: owner | admin | treasurer | member | viewer
-- ============================================
CREATE TABLE org_members (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  org_id      INT UNSIGNED NOT NULL,
  user_id     INT UNSIGNED NOT NULL,
  role        ENUM('owner','admin','treasurer','member','viewer') NOT NULL DEFAULT 'member',
  joined_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  invited_by  INT UNSIGNED DEFAULT NULL,
  UNIQUE KEY uq_org_user (org_id, user_id),
  FOREIGN KEY (org_id) REFERENCES organizations(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (invited_by) REFERENCES users(id)
);

-- ============================================
-- INVITATIONS
-- ============================================
CREATE TABLE invitations (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  org_id      INT UNSIGNED NOT NULL,
  email       VARCHAR(150) NOT NULL,
  role        ENUM('admin','treasurer','member','viewer') NOT NULL DEFAULT 'member',
  token       VARCHAR(100) NOT NULL UNIQUE,
  invited_by  INT UNSIGNED NOT NULL,
  expires_at  TIMESTAMP NOT NULL,
  accepted_at TIMESTAMP NULL DEFAULT NULL,
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (org_id) REFERENCES organizations(id) ON DELETE CASCADE,
  FOREIGN KEY (invited_by) REFERENCES users(id)
);

-- ============================================
-- CATEGORIES (scoped per org)
-- ============================================
CREATE TABLE categories (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  org_id      INT UNSIGNED NOT NULL,
  name        VARCHAR(100) NOT NULL,
  type        ENUM('income','expense') NOT NULL,
  color       VARCHAR(7) DEFAULT '#6366f1',
  icon        VARCHAR(50) DEFAULT 'tag',
  description TEXT DEFAULT NULL,
  created_by  INT UNSIGNED NOT NULL,
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (org_id) REFERENCES organizations(id) ON DELETE CASCADE,
  FOREIGN KEY (created_by) REFERENCES users(id)
);

-- ============================================
-- TRANSACTIONS (scoped per org)
-- ============================================
CREATE TABLE transactions (
  id               INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  org_id           INT UNSIGNED NOT NULL,
  user_id          INT UNSIGNED NOT NULL,
  category_id      INT UNSIGNED NOT NULL,
  type             ENUM('income','expense') NOT NULL,
  amount           DECIMAL(15,2) NOT NULL,
  description      TEXT DEFAULT NULL,
  reference_no     VARCHAR(100) DEFAULT NULL,
  transaction_date DATE NOT NULL,
  created_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (org_id) REFERENCES organizations(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT,
  INDEX idx_org_type (org_id, type),
  INDEX idx_org_date (org_id, transaction_date)
);

-- ============================================
-- DEBTS (scoped per org)
-- ============================================
CREATE TABLE debts (
  id               INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  org_id           INT UNSIGNED NOT NULL,
  user_id          INT UNSIGNED NOT NULL,
  creditor_name    VARCHAR(150) NOT NULL,
  creditor_contact VARCHAR(100) DEFAULT NULL,
  total_amount     DECIMAL(15,2) NOT NULL,
  paid_amount      DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  remaining_amount DECIMAL(15,2) GENERATED ALWAYS AS (total_amount - paid_amount) STORED,
  status           ENUM('unpaid','installment','paid') NOT NULL DEFAULT 'unpaid',
  due_date         DATE DEFAULT NULL,
  description      TEXT DEFAULT NULL,
  created_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (org_id) REFERENCES organizations(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id),
  INDEX idx_org_status (org_id, status)
);

-- ============================================
-- DEBT PAYMENTS
-- ============================================
CREATE TABLE debt_payments (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  debt_id    INT UNSIGNED NOT NULL,
  amount     DECIMAL(15,2) NOT NULL,
  note       TEXT DEFAULT NULL,
  paid_at    DATE NOT NULL,
  created_by INT UNSIGNED NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (debt_id) REFERENCES debts(id) ON DELETE CASCADE,
  FOREIGN KEY (created_by) REFERENCES users(id)
);

-- ============================================
-- RECEIVABLES (scoped per org)
-- ============================================
CREATE TABLE receivables (
  id               INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  org_id           INT UNSIGNED NOT NULL,
  user_id          INT UNSIGNED NOT NULL,
  debtor_name      VARCHAR(150) NOT NULL,
  debtor_contact   VARCHAR(100) DEFAULT NULL,
  total_amount     DECIMAL(15,2) NOT NULL,
  paid_amount      DECIMAL(15,2) NOT NULL DEFAULT 0.00,
  remaining_amount DECIMAL(15,2) GENERATED ALWAYS AS (total_amount - paid_amount) STORED,
  status           ENUM('unpaid','installment','paid') NOT NULL DEFAULT 'unpaid',
  due_date         DATE DEFAULT NULL,
  description      TEXT DEFAULT NULL,
  created_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at       TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (org_id) REFERENCES organizations(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id),
  INDEX idx_org_status (org_id, status)
);

-- ============================================
-- RECEIVABLE PAYMENTS
-- ============================================
CREATE TABLE receivable_payments (
  id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  receivable_id INT UNSIGNED NOT NULL,
  amount       DECIMAL(15,2) NOT NULL,
  note         TEXT DEFAULT NULL,
  paid_at      DATE NOT NULL,
  created_by   INT UNSIGNED NOT NULL,
  created_at   TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (receivable_id) REFERENCES receivables(id) ON DELETE CASCADE,
  FOREIGN KEY (created_by) REFERENCES users(id)
);

-- ============================================
-- AUDIT LOGS (scoped per org)
-- ============================================
CREATE TABLE audit_logs (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  org_id      INT UNSIGNED DEFAULT NULL,
  user_id     INT UNSIGNED DEFAULT NULL,
  action      VARCHAR(50) NOT NULL,
  module      VARCHAR(50) NOT NULL,
  target_id   INT UNSIGNED DEFAULT NULL,
  description TEXT DEFAULT NULL,
  old_data    JSON DEFAULT NULL,
  new_data    JSON DEFAULT NULL,
  ip_address  VARCHAR(45) DEFAULT NULL,
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (org_id) REFERENCES organizations(id) ON DELETE SET NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_org (org_id),
  INDEX idx_user (user_id)
);

-- ============================================
-- BUDGET PLANS (bonus feature per org)
-- ============================================
CREATE TABLE budgets (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  org_id      INT UNSIGNED NOT NULL,
  category_id INT UNSIGNED NOT NULL,
  amount      DECIMAL(15,2) NOT NULL,
  period      ENUM('monthly','quarterly','yearly') NOT NULL DEFAULT 'monthly',
  year        SMALLINT NOT NULL,
  month       TINYINT DEFAULT NULL,
  created_by  INT UNSIGNED NOT NULL,
  created_at  TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (org_id) REFERENCES organizations(id) ON DELETE CASCADE,
  FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE,
  FOREIGN KEY (created_by) REFERENCES users(id)
);

-- ============================================
-- SEED: Default super admin
-- password: Admin@1234
-- ============================================
INSERT INTO users (name, email, password, is_super_admin) VALUES
('Super Admin', 'superadmin@ofms.id', '$2b$10$rQJK2F7YnqJEFkD3VzLlkOH5G3v4oaJyBfFuRH5g1bJ5fNVkT1.Oy', 1);

-- ============================================
-- WA NOTIFICATION SETTINGS (per org)
-- ============================================
CREATE TABLE wa_settings (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  org_id          INT UNSIGNED NOT NULL UNIQUE,
  -- Fonnte/WA Gateway config
  api_key         VARCHAR(255) DEFAULT NULL   COMMENT 'Fonnte API key or WA gateway token',
  sender_number   VARCHAR(20) DEFAULT NULL    COMMENT 'WA number used as sender (e.g. 6281234567890)',
  gateway_type    ENUM('fonnte','wablas','whacenter','custom') DEFAULT 'fonnte',
  custom_endpoint VARCHAR(500) DEFAULT NULL   COMMENT 'For custom gateway only',
  -- Notification toggles
  notif_transaction     TINYINT(1) NOT NULL DEFAULT 1  COMMENT 'Transaksi baru',
  notif_debt_payment    TINYINT(1) NOT NULL DEFAULT 1  COMMENT 'Pembayaran hutang',
  notif_recv_payment    TINYINT(1) NOT NULL DEFAULT 1  COMMENT 'Pembayaran piutang',
  notif_member_join     TINYINT(1) NOT NULL DEFAULT 1  COMMENT 'Anggota baru bergabung',
  notif_due_reminder    TINYINT(1) NOT NULL DEFAULT 1  COMMENT 'Reminder jatuh tempo (H-3, H-1, H)',
  notif_role_change     TINYINT(1) NOT NULL DEFAULT 0  COMMENT 'Perubahan role anggota',
  -- Recipient config: comma-separated WA numbers of org admins/owner
  recipient_numbers VARCHAR(1000) DEFAULT NULL  COMMENT 'Default recipients (comma-separated), e.g. 6281234,628567',
  notify_actor      TINYINT(1) NOT NULL DEFAULT 0  COMMENT 'Kirim juga ke user yang melakukan aksi',
  is_active         TINYINT(1) NOT NULL DEFAULT 0,
  created_at        TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at        TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (org_id) REFERENCES organizations(id) ON DELETE CASCADE
);

-- ============================================
-- WA NOTIFICATION LOG
-- ============================================
CREATE TABLE wa_logs (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  org_id          INT UNSIGNED DEFAULT NULL,
  event_type      VARCHAR(50) NOT NULL    COMMENT 'transaction.created, debt.payment, etc.',
  recipients      TEXT NOT NULL           COMMENT 'Comma-separated numbers actually sent to',
  message         TEXT NOT NULL,
  status          ENUM('sent','failed','skipped') NOT NULL DEFAULT 'sent',
  error_message   TEXT DEFAULT NULL,
  gateway_response TEXT DEFAULT NULL,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (org_id) REFERENCES organizations(id) ON DELETE SET NULL,
  INDEX idx_org_event (org_id, event_type),
  INDEX idx_created (created_at)
);

-- ============================================
-- USER WA NUMBER (profile)
-- ============================================
ALTER TABLE users ADD COLUMN wa_number VARCHAR(20) DEFAULT NULL COMMENT 'e.g. 6281234567890' AFTER avatar;

-- ============================================
-- WA BROADCAST LOG
-- ============================================
CREATE TABLE wa_broadcasts (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  org_id      INT UNSIGNED NOT NULL,
  created_by  INT UNSIGNED NOT NULL,
  title       VARCHAR(200) NOT NULL,
  message     TEXT NOT NULL,
  recipients  TEXT NOT NULL     COMMENT 'JSON array of {name, number}',
  total_sent  INT NOT NULL DEFAULT 0,
  total_fail  INT NOT NULL DEFAULT 0,
  status      ENUM('sending','done','failed') NOT NULL DEFAULT 'sending',
  sent_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (org_id) REFERENCES organizations(id) ON DELETE CASCADE,
  FOREIGN KEY (created_by) REFERENCES users(id),
  INDEX idx_org (org_id)
);

-- ============================================
-- INVOICES
-- ============================================
CREATE TABLE invoices (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  org_id          INT UNSIGNED NOT NULL,
  invoice_number  VARCHAR(50) NOT NULL,
  receivable_id   INT UNSIGNED DEFAULT NULL  COMMENT 'Link ke piutang (opsional)',
  client_name     VARCHAR(150) NOT NULL,
  client_email    VARCHAR(150) DEFAULT NULL,
  client_address  TEXT DEFAULT NULL,
  client_phone    VARCHAR(30) DEFAULT NULL,
  issue_date      DATE NOT NULL,
  due_date        DATE DEFAULT NULL,
  status          ENUM('draft','sent','paid','cancelled') NOT NULL DEFAULT 'draft',
  notes           TEXT DEFAULT NULL,
  created_by      INT UNSIGNED NOT NULL,
  created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (org_id) REFERENCES organizations(id) ON DELETE CASCADE,
  FOREIGN KEY (receivable_id) REFERENCES receivables(id) ON DELETE SET NULL,
  FOREIGN KEY (created_by) REFERENCES users(id),
  UNIQUE KEY uq_invoice_number (org_id, invoice_number),
  INDEX idx_org_status (org_id, status)
);

CREATE TABLE invoice_items (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  invoice_id  INT UNSIGNED NOT NULL,
  description VARCHAR(255) NOT NULL,
  qty         DECIMAL(10,2) NOT NULL DEFAULT 1,
  unit_price  DECIMAL(15,2) NOT NULL,
  subtotal    DECIMAL(15,2) GENERATED ALWAYS AS (qty * unit_price) STORED,
  FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE CASCADE
);
