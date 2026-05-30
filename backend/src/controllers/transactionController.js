// controllers/transactionController.js — Org-scoped

const { pool } = require('../config/database');
const { writeLog } = require('../utils/auditLog');

exports.getAll = async (req, res) => {
  try {
    const { type, category_id, start_date, end_date, search, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;
    const params = [req.org.id];
    let where = 'WHERE t.org_id = ?';

    if (type) { where += ' AND t.type = ?'; params.push(type); }
    if (category_id) { where += ' AND t.category_id = ?'; params.push(category_id); }
    if (start_date) { where += ' AND t.transaction_date >= ?'; params.push(start_date); }
    if (end_date) { where += ' AND t.transaction_date <= ?'; params.push(end_date); }
    if (search) { where += ' AND (t.description LIKE ? OR t.reference_no LIKE ?)'; params.push(`%${search}%`, `%${search}%`); }

    const sql = `SELECT t.*, c.name AS category_name, c.color AS category_color, c.icon AS category_icon,
                        u.name AS created_by_name
                 FROM transactions t
                 LEFT JOIN categories c ON t.category_id = c.id
                 LEFT JOIN users u ON t.user_id = u.id
                 ${where}
                 ORDER BY t.transaction_date DESC, t.created_at DESC
                 LIMIT ? OFFSET ?`;

    const countSql = `SELECT COUNT(*) as total FROM transactions t ${where}`;
    const [rows] = await pool.query(sql, [...params, parseInt(limit), offset]);
    const [countRows] = await pool.query(countSql, params);

    res.json({ success: true, data: rows, pagination: { total: countRows[0].total, page: parseInt(page), limit: parseInt(limit), totalPages: Math.ceil(countRows[0].total / limit) } });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

exports.getOne = async (req, res) => {
  try {
    const [rows] = await pool.query(
      `SELECT t.*, c.name AS category_name, c.color, u.name AS created_by_name
       FROM transactions t LEFT JOIN categories c ON t.category_id = c.id LEFT JOIN users u ON t.user_id = u.id
       WHERE t.id = ? AND t.org_id = ?`, [req.params.id, req.org.id]
    );
    if (!rows.length) return res.status(404).json({ success: false, message: 'Transaction not found' });
    res.json({ success: true, data: rows[0] });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

exports.create = async (req, res) => {
  try {
    const { category_id, type, amount, description, reference_no, transaction_date } = req.body;
    const [cat] = await pool.query('SELECT type FROM categories WHERE id = ? AND org_id = ?', [category_id, req.org.id]);
    if (!cat.length) return res.status(400).json({ success: false, message: 'Category not found' });
    if (cat[0].type !== type) return res.status(400).json({ success: false, message: `Category type must match transaction type` });

    const [result] = await pool.query(
      'INSERT INTO transactions (org_id, user_id, category_id, type, amount, description, reference_no, transaction_date) VALUES (?,?,?,?,?,?,?,?)',
      [req.org.id, req.user.id, category_id, type, amount, description, reference_no, transaction_date]
    );
    await writeLog({ req, orgId: req.org.id, action: 'CREATE', module: 'transactions', targetId: result.insertId, description: `Tambah ${type} Rp${amount}`, newData: req.body });
    // WA Notif
    const [catName] = await pool.query('SELECT name FROM categories WHERE id = ?', [category_id]);
    triggerTransactionNotif(req, req.org.id, req.org.name, {
      type, amount, description, transaction_date: transaction_date,
      category_name: catName[0]?.name
    }).catch(() => {});
    res.status(201).json({ success: true, message: 'Transaction created', data: { id: result.insertId } });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

exports.update = async (req, res) => {
  try {
    const { category_id, type, amount, description, reference_no, transaction_date } = req.body;
    const [existing] = await pool.query('SELECT id FROM transactions WHERE id = ? AND org_id = ?', [req.params.id, req.org.id]);
    if (!existing.length) return res.status(404).json({ success: false, message: 'Transaction not found' });

    await pool.query(
      'UPDATE transactions SET category_id=?, type=?, amount=?, description=?, reference_no=?, transaction_date=? WHERE id=? AND org_id=?',
      [category_id, type, amount, description, reference_no, transaction_date, req.params.id, req.org.id]
    );
    await writeLog({ req, orgId: req.org.id, action: 'UPDATE', module: 'transactions', targetId: req.params.id, newData: req.body });
    res.json({ success: true, message: 'Transaction updated' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

exports.remove = async (req, res) => {
  try {
    const [result] = await pool.query('DELETE FROM transactions WHERE id = ? AND org_id = ?', [req.params.id, req.org.id]);
    if (!result.affectedRows) return res.status(404).json({ success: false, message: 'Transaction not found' });
    await writeLog({ req, orgId: req.org.id, action: 'DELETE', module: 'transactions', targetId: req.params.id });
    res.json({ success: true, message: 'Transaction deleted' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

exports.balance = async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT SUM(CASE WHEN type='income' THEN amount ELSE 0 END) AS total_income,
             SUM(CASE WHEN type='expense' THEN amount ELSE 0 END) AS total_expense,
             SUM(CASE WHEN type='income' THEN amount ELSE -amount END) AS balance
      FROM transactions WHERE org_id = ?`, [req.org.id]);
    const [debtRows] = await pool.query(
      `SELECT SUM(remaining_amount) AS remaining_debt FROM debts WHERE org_id = ? AND status != 'paid'`, [req.org.id]);
    const [recvRows] = await pool.query(
      `SELECT SUM(remaining_amount) AS remaining_receivable FROM receivables WHERE org_id = ? AND status != 'paid'`, [req.org.id]);
    res.json({ success: true, data: { ...rows[0], remaining_debt: debtRows[0].remaining_debt || 0, remaining_receivable: recvRows[0].remaining_receivable || 0 } });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

exports.monthlySummary = async (req, res) => {
  try {
    const { year = new Date().getFullYear() } = req.query;
    const [rows] = await pool.query(`
      SELECT MONTH(transaction_date) AS month,
             SUM(CASE WHEN type='income' THEN amount ELSE 0 END) AS total_income,
             SUM(CASE WHEN type='expense' THEN amount ELSE 0 END) AS total_expense
      FROM transactions WHERE org_id = ? AND YEAR(transaction_date) = ?
      GROUP BY MONTH(transaction_date) ORDER BY month`, [req.org.id, year]);
    res.json({ success: true, data: rows });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

// WA notif helper (lazy import to avoid circular)
async function triggerTransactionNotif(req, orgId, orgName, data) {
  try {
    const { sendNotif } = require('../utils/waNotif');
    await sendNotif({
      orgId,
      eventType: 'transaction.created',
      templateKey: 'transaction.created',
      templateData: {
        orgName,
        type: data.type,
        amount: data.amount,
        category: data.category_name || data.category_id,
        description: data.description,
        actor: req.user?.name || 'Sistem',
        date: new Date(data.transaction_date).toLocaleDateString('id-ID'),
      },
      actorWaNumber: req.user?.wa_number,
    });
  } catch (e) { console.error('[WA txn]', e.message); }
}
exports._triggerNotif = triggerTransactionNotif;
