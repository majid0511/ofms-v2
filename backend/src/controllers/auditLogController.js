const { pool } = require('../config/database');

exports.getAll = async (req, res) => {
  try {
    const { module, action, page = 1, limit = 50 } = req.query;
    const offset = (page - 1) * limit;
    const params = [req.org.id];
    let where = 'WHERE a.org_id = ?';
    if (module) { where += ' AND a.module = ?'; params.push(module); }
    if (action) { where += ' AND a.action = ?'; params.push(action); }
    const [rows] = await pool.query(`SELECT a.*, u.name AS user_name FROM audit_logs a LEFT JOIN users u ON a.user_id = u.id ${where} ORDER BY a.created_at DESC LIMIT ? OFFSET ?`, [...params, parseInt(limit), offset]);
    const [count] = await pool.query(`SELECT COUNT(*) as total FROM audit_logs a ${where}`, params);
    res.json({ success: true, data: rows, pagination: { total: count[0].total, page: parseInt(page), totalPages: Math.ceil(count[0].total / limit) } });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

exports.getOne = async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT a.*, u.name AS user_name FROM audit_logs a LEFT JOIN users u ON a.user_id = u.id WHERE a.id = ? AND a.org_id = ?', [req.params.id, req.org.id]);
    if (!rows.length) return res.status(404).json({ success: false, message: 'Log not found' });
    res.json({ success: true, data: rows[0] });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

exports.stats = async (req, res) => {
  try {
    const [byModule] = await pool.query('SELECT module, COUNT(*) as count FROM audit_logs WHERE org_id = ? GROUP BY module', [req.org.id]);
    const [byAction] = await pool.query('SELECT action, COUNT(*) as count FROM audit_logs WHERE org_id = ? GROUP BY action', [req.org.id]);
    const [byUser] = await pool.query('SELECT u.name, COUNT(*) as count FROM audit_logs a LEFT JOIN users u ON a.user_id = u.id WHERE a.org_id = ? GROUP BY a.user_id ORDER BY count DESC LIMIT 10', [req.org.id]);
    res.json({ success: true, data: { byModule, byAction, byUser } });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

exports.clear = async (req, res) => {
  try {
    const [result] = await pool.query('DELETE FROM audit_logs WHERE org_id = ?', [req.org.id]);
    res.json({ success: true, message: `Cleared ${result.affectedRows} logs` });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};
