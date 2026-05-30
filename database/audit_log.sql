-- Tambahkan tabel audit_logs ke database ofms_db
-- Jalankan: mysql -u root -p ofms_db < database/audit_log.sql

USE ofms_db;

CREATE TABLE IF NOT EXISTS audit_logs (
  id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id INT UNSIGNED DEFAULT NULL,
  user_name VARCHAR(100) DEFAULT NULL,
  action VARCHAR(50) NOT NULL,        -- CREATE, UPDATE, DELETE, LOGIN, LOGOUT
  module VARCHAR(50) NOT NULL,        -- transactions, debts, receivables, users, auth
  target_id INT UNSIGNED DEFAULT NULL, -- ID record yang diubah
  description TEXT DEFAULT NULL,       -- Deskripsi detail aksi
  old_data JSON DEFAULT NULL,          -- Data sebelum diubah
  new_data JSON DEFAULT NULL,          -- Data setelah diubah
  ip_address VARCHAR(45) DEFAULT NULL,
  user_agent VARCHAR(255) DEFAULT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_user (user_id),
  INDEX idx_module (module),
  INDEX idx_action (action),
  INDEX idx_created (created_at)
);
