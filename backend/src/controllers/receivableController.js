const { pool } = require('../config/database');
const { writeLog } = require('../utils/auditLog');

exports.getAll = async (req, res) => {
  try {
    const { status, search, page = 1, limit = 20 } = req.query;
    const offset = (page - 1) * limit;
    const params = [req.org.id];
    let where = 'WHERE org_id = ?';
    if (status) { where += ' AND status = ?'; params.push(status); }
    if (search) { where += ' AND debtor_name LIKE ?'; params.push(`%${search}%`); }
    const [rows] = await pool.query(`SELECT r.*, u.name AS created_by_name FROM receivables r LEFT JOIN users u ON r.user_id = u.id ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`, [...params, parseInt(limit), offset]);
    const [countRows] = await pool.query(`SELECT COUNT(*) as total FROM receivables ${where}`, params);
    res.json({ success: true, data: rows, pagination: { total: countRows[0].total, page: parseInt(page), totalPages: Math.ceil(countRows[0].total / limit) } });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

exports.getOne = async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT r.*, u.name AS created_by_name FROM receivables r LEFT JOIN users u ON r.user_id = u.id WHERE r.id = ? AND r.org_id = ?', [req.params.id, req.org.id]);
    if (!rows.length) return res.status(404).json({ success: false, message: 'Receivable not found' });
    const [payments] = await pool.query('SELECT rp.*, u.name AS paid_by_name FROM receivable_payments rp LEFT JOIN users u ON rp.created_by = u.id WHERE rp.receivable_id = ? ORDER BY rp.paid_at DESC', [req.params.id]);
    res.json({ success: true, data: { ...rows[0], payments } });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

exports.create = async (req, res) => {
  try {
    const { debtor_name, debtor_contact, total_amount, due_date, description } = req.body;
    const [result] = await pool.query('INSERT INTO receivables (org_id, user_id, debtor_name, debtor_contact, total_amount, due_date, description) VALUES (?,?,?,?,?,?,?)',
      [req.org.id, req.user.id, debtor_name, debtor_contact, total_amount, due_date, description]);
    await writeLog({ req, orgId: req.org.id, action: 'CREATE', module: 'receivables', targetId: result.insertId, description: `Tambah piutang: ${debtor_name}` });
    res.status(201).json({ success: true, message: 'Receivable created', data: { id: result.insertId } });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

exports.update = async (req, res) => {
  try {
    const { debtor_name, debtor_contact, total_amount, due_date, description } = req.body;
    const [ex] = await pool.query('SELECT id FROM receivables WHERE id = ? AND org_id = ?', [req.params.id, req.org.id]);
    if (!ex.length) return res.status(404).json({ success: false, message: 'Receivable not found' });
    await pool.query('UPDATE receivables SET debtor_name=?, debtor_contact=?, total_amount=?, due_date=?, description=? WHERE id=? AND org_id=?',
      [debtor_name, debtor_contact, total_amount, due_date, description, req.params.id, req.org.id]);
    res.json({ success: true, message: 'Receivable updated' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

exports.remove = async (req, res) => {
  try {
    const [result] = await pool.query('DELETE FROM receivables WHERE id = ? AND org_id = ?', [req.params.id, req.org.id]);
    if (!result.affectedRows) return res.status(404).json({ success: false, message: 'Receivable not found' });
    res.json({ success: true, message: 'Receivable deleted' });
  } catch (err) { res.status(500).json({ success: false, message: err.message }); }
};

exports.addPayment = async (req, res) => {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    const { amount, note, paid_at } = req.body;
    const [recvs] = await conn.query('SELECT * FROM receivables WHERE id = ? AND org_id = ?', [req.params.id, req.org.id]);
    if (!recvs.length) return res.status(404).json({ success: false, message: 'Receivable not found' });
    const recv = recvs[0];
    const newPaid = parseFloat(recv.paid_amount) + parseFloat(amount);
    const newStatus = newPaid >= parseFloat(recv.total_amount) ? 'paid' : 'installment';
    await conn.query('INSERT INTO receivable_payments (receivable_id, amount, note, paid_at, created_by) VALUES (?,?,?,?,?)', [recv.id, amount, note, paid_at, req.user.id]);
    await conn.query('UPDATE receivables SET paid_amount=?, status=? WHERE id=?', [newPaid, newStatus, recv.id]);
    await conn.commit();
    // WA Notif
    try {
      const { sendNotif } = require('../utils/waNotif');
      const [orgRows] = await conn.query('SELECT name FROM organizations WHERE id = ?', [req.org.id]);
      await sendNotif({
        orgId: req.org.id, eventType: 'receivable.payment', templateKey: 'receivable.payment',
        templateData: {
          orgName: orgRows[0]?.name, debtorName: recv.debtor_name,
          amount, remaining: Math.max(0, parseFloat(recv.total_amount) - newPaid),
          status: newStatus, actor: req.user?.name,
        },
        actorWaNumber: req.user?.wa_number,
      });
    } catch (e) { console.error('[WA recv]', e.message); }
    res.json({ success: true, message: 'Payment recorded', data: { new_status: newStatus, paid_amount: newPaid } });
  } catch (err) { await conn.rollback(); res.status(500).json({ success: false, message: err.message }); }
  finally { conn.release(); }
};
