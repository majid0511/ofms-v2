const { pool } = require('../config/database');

exports.writeLog = async ({ req, orgId, action, module, targetId, description, oldData, newData }) => {
  try {
    await pool.query(
      `INSERT INTO audit_logs (org_id, user_id, action, module, target_id, description, old_data, new_data, ip_address)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        orgId ?? null,
        req?.user?.id ?? null,
        action, module,
        targetId ?? null,
        description ?? null,
        oldData ? JSON.stringify(oldData) : null,
        newData ? JSON.stringify(newData) : null,
        req?.ip ?? null,
      ]
    );
  } catch (e) {
    console.error('Audit log error:', e.message);
  }
};
