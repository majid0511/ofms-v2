const { pool } = require('../config/database');
const { writeLog } = require('../utils/auditLog');

exports.getAll = async (req, res) => {
  try {
    const { status, search, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;
    const params = [req.org.id];
    let where = 'WHERE org_id = ?';
    if (status) { where += ' AND status = ?'; params.push(status); }
    if (search) { where += ' AND creditor_name LIKE ?'; params.push(`%${search}%`); }
    const [rows] = await pool.query(`SELECT d.*, u.name AS created_by_name FROM debts d LEFT JOIN users u ON d.user_id = u.id ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`, [...params, parseInt(limit), offset]);
    const [countRows] = await pool.query(`SELECT COUNT(*) as total FROM debts ${where}`, params);
    res.json({ success: true, data: rows, pagination: { total: countRows[0].total, page: parseInt(page), totalPages: Math.ceil(countRows[0].total / limit) } });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

exports.getOne = async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT d.*, u.name AS created_by_name FROM debts d LEFT JOIN users u ON d.user_id = u.id WHERE d.id = ? AND d.org_id = ?', [req.params.id, req.org.id]);
    if (!rows.length) return res.status(404).json({ success: false, message: 'Debt not found' });
    const [payments] = await pool.query('SELECT dp.*, u.name AS paid_by_name FROM debt_payments dp LEFT JOIN users u ON dp.created_by = u.id WHERE dp.debt_id = ? ORDER BY dp.paid_at DESC', [req.params.id]);
    res.json({ success: true, data: { ...rows[0], payments } });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

exports.create = async (req, res) => {
  try {
    const { creditor_name, creditor_contact, total_amount, due_date, description } = req.body;
    const [result] = await pool.query('INSERT INTO debts (org_id, user_id, creditor_name, creditor_contact, total_amount, due_date, description) VALUES (?,?,?,?,?,?,?)',
      [req.org.id, req.user.id, creditor_name, creditor_contact, total_amount, due_date, description]);
    await writeLog({ req, orgId: req.org.id, action: 'CREATE', module: 'debts', targetId: result.insertId, description: `Tambah hutang: ${creditor_name}` });
    res.status(201).json({ success: true, message: 'Debt created', data: { id: result.insertId } });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

exports.update = async (req, res) => {
  try {
    const { creditor_name, creditor_contact, total_amount, due_date, description } = req.body;
    const [ex] = await pool.query('SELECT id FROM debts WHERE id = ? AND org_id = ?', [req.params.id, req.org.id]);
    if (!ex.length) return res.status(404).json({ success: false, message: 'Debt not found' });
    await pool.query('UPDATE debts SET creditor_name=?, creditor_contact=?, total_amount=?, due_date=?, description=? WHERE id=? AND org_id=?',
      [creditor_name, creditor_contact, total_amount, due_date, description, req.params.id, req.org.id]);
    res.json({ success: true, message: 'Debt updated' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

exports.remove = async (req, res) => {
  try {
    const [result] = await pool.query('DELETE FROM debts WHERE id = ? AND org_id = ?', [req.params.id, req.org.id]);
    if (!result.affectedRows) return res.status(404).json({ success: false, message: 'Debt not found' });
    res.json({ success: true, message: 'Debt deleted' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

exports.addPayment = async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const { amount, note, paid_at } = req.body;
    const [debts] = await conn.query('SELECT * FROM debts WHERE id = ? AND org_id = ?', [req.params.id, req.org.id]);
    if (!debts.length) return res.status(404).json({ success: false, message: 'Debt not found' });
    const debt = debts[0];
    const newPaid = parseFloat(debt.paid_amount) + parseFloat(amount);
    const newStatus = newPaid >= parseFloat(debt.total_amount) ? 'paid' : 'installment';
    await conn.query('INSERT INTO debt_payments (debt_id, amount, note, paid_at, created_by) VALUES (?,?,?,?,?)', [debt.id, amount, note, paid_at, req.user.id]);
    await conn.query('UPDATE debts SET paid_amount=?, status=? WHERE id=?', [newPaid, newStatus, debt.id]);
    await conn.commit();
    await writeLog({ req, orgId: req.org.id, action: 'PAYMENT', module: 'debts', targetId: debt.id, description: `Bayar hutang Rp${amount}` });
    // WA Notif
    try {
      const { sendNotif } = require('../utils/waNotif');
      const [orgRows] = await conn.query('SELECT name FROM organizations WHERE id = ?', [req.org.id]);
      await sendNotif({
        orgId: req.org.id, eventType: 'debt.payment', templateKey: 'debt.payment',
        templateData: {
          orgName: orgRows[0]?.name, creditorName: debt.creditor_name,
          amount, remaining: Math.max(0, parseFloat(debt.total_amount) - newPaid),
          status: newStatus, actor: req.user?.name,
        },
        actorWaNumber: req.user?.wa_number,
      });
    } catch (e) { console.error('[WA debt]', e.message); }
    res.json({ success: true, message: 'Payment recorded', data: { new_status: newStatus, paid_amount: newPaid } });
  } catch (err) { await conn.rollback(); res.status(500).json({ success: false, message: err.message }); }
  finally { conn.release(); }
};
