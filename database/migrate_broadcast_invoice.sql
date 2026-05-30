-- Migration: Tambah tabel Broadcast WA dan Invoice
-- Jalankan ini jika sudah punya database ofms_v2 sebelumnya

USE ofms_v2;

-- WA Broadcast log
CREATE TABLE IF NOT EXISTS wa_broadcasts (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  org_id      INT UNSIGNED NOT NULL,
  created_by  INT UNSIGNED NOT NULL,
  title       VARCHAR(200) NOT NULL,
  message     TEXT NOT NULL,
  recipients  TEXT NOT NULL,
  total_sent  INT NOT NULL DEFAULT 0,
  total_fail  INT NOT NULL DEFAULT 0,
  status      ENUM('sending','done','failed') NOT NULL DEFAULT 'sending',
  sent_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (org_id) REFERENCES organizations(id) ON DELETE CASCADE,
  FOREIGN KEY (created_by) REFERENCES users(id),
  INDEX idx_org (org_id)
);

-- Invoices
CREATE TABLE IF NOT EXISTS invoices (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  org_id          INT UNSIGNED NOT NULL,
  invoice_number  VARCHAR(50) NOT NULL,
  receivable_id   INT UNSIGNED DEFAULT NULL,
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

CREATE TABLE IF NOT EXISTS invoice_items (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  invoice_id  INT UNSIGNED NOT NULL,
  description VARCHAR(255) NOT NULL,
  qty         DECIMAL(10,2) NOT NULL DEFAULT 1,
  unit_price  DECIMAL(15,2) NOT NULL,
  subtotal    DECIMAL(15,2) GENERATED ALWAYS AS (qty * unit_price) STORED,
  FOREIGN KEY (invoice_id) REFERENCES invoices(id) ON DELETE CASCADE
);

SELECT 'Migration selesai!' AS status;
