const { pool } = require('../config/database');
const { writeLog } = require('../utils/auditLog');

exports.getAll = async (req, res) => {
  try {
    const { type } = req.query;
    let sql = 'SELECT * FROM categories WHERE org_id = ?';
    const params = [req.org.id];
    if (type) { sql += ' AND type = ?'; params.push(type); }
    sql += ' ORDER BY type, name';
    const [rows] = await pool.query(sql, params);
    res.json({ success: true, data: rows });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

exports.create = async (req, res) => {
  try {
    const { name, type, color, icon, description } = req.body;
    const [result] = await pool.query(
      'INSERT INTO categories (org_id, name, type, color, icon, description, created_by) VALUES (?,?,?,?,?,?,?)',
      [req.org.id, name, type, color || '#6366f1', icon || 'tag', description, req.user.id]
    );
    await writeLog({ req, orgId: req.org.id, action: 'CREATE', module: 'categories', targetId: result.insertId, description: `Tambah kategori: ${name}` });
    res.status(201).json({ success: true, message: 'Category created', data: { id: result.insertId } });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

exports.update = async (req, res) => {
  try {
    const { name, color, icon, description } = req.body;
    const [existing] = await pool.query('SELECT id FROM categories WHERE id = ? AND org_id = ?', [req.params.id, req.org.id]);
    if (!existing.length) return res.status(404).json({ success: false, message: 'Category not found' });
    await pool.query('UPDATE categories SET name=?, color=?, icon=?, description=? WHERE id=? AND org_id=?',
      [name, color, icon, description, req.params.id, req.org.id]);
    res.json({ success: true, message: 'Category updated' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

exports.remove = async (req, res) => {
  try {
    const [txn] = await pool.query('SELECT COUNT(*) as c FROM transactions WHERE category_id = ?', [req.params.id]);
    if (txn[0].c > 0) return res.status(400).json({ success: false, message: 'Category in use by transactions' });
    await pool.query('DELETE FROM categories WHERE id = ? AND org_id = ?', [req.params.id, req.org.id]);
    res.json({ success: true, message: 'Category deleted' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};
